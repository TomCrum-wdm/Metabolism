// GPU Multiphase Geological & Thermodynamic Fluid Solver (Water + Magma + Steam + Pressure)
// Architecture:
//   1. Hybrid Eulerian-Lagrangian MPM / PIC Solver in WGSL Compute (up to 65,536 particles + 40^3 Grid)
//   2. Phases:
//      - FluidPhase.Water (0): incompressible liquid (Tait EOS), cools magma, boils into Steam above T_boil(P)
//      - FluidPhase.Magma (1): silicate melt with Arrhenius viscosity η(T), radiative cooling, blackbody glow,
//        thermal quenching into Basalt crust below ~910 K
//      - FluidPhase.Steam (2): compressible vapor (Ideal Gas EOS), high upward buoyancy, condenses back to Water
//   3. Zero-Readback GPU Terrain Collision & Coupling:
//      - Reads GpuVoxelPipeline density StorageBuffer for exact collision + normal reflection
//      - Writes pore pressure, fluid enthalpy, and hydraulic shear straight back into GpuVoxelPipeline.fluidCouplingAttr
//   4. Zero-Readback InstancedMesh Renderer reading posPhase / velTemp / thermo GPU StorageBuffers directly

import * as THREE from 'three/webgpu';
import {
  Fn,
  If,
  abs,
  atomicAdd,
  atomicMax,
  atomicStore,
  attribute,
  clamp as tslClamp,
  color,
  dot,
  exp,
  float,
  floor,
  fract,
  instanceIndex,
  int,
  length,
  log,
  max,
  min,
  mix,
  select,
  sin,
  smoothstep,
  sqrt,
  storage,
  uint,
  uniform,
  varying,
  vec3,
  vec4,
} from 'three/tsl';
import type ComputeNode from 'three/src/nodes/gpgpu/ComputeNode.js';
import { VoxelPlanet } from './voxelPlanet';
import { GpuVoxelPipeline } from './gpuVoxelPipeline';
import { DEFAULT_FLUID_RENDER_STYLE, FluidRenderStyle } from './renderStyle';

export enum FluidPhase {
  Water = 0,
  Magma = 1,
  Steam = 2,
}

export const MAX_GPU_FLUID_PARTICLES = 65536;
export const FLUID_GRID_AXIS = 40;
export const FLUID_GRID_TOTAL = FLUID_GRID_AXIS * FLUID_GRID_AXIS * FLUID_GRID_AXIS; // 64,000
export const FLUID_GRID_STRIDE = 8; // mass, water, magma, steam, temp, momX, momY, momZ
export const FEEDBACK_BIN_AXIS = 8;
export const FEEDBACK_BIN_TOTAL = FEEDBACK_BIN_AXIS * FEEDBACK_BIN_AXIS * FEEDBACK_BIN_AXIS; // 512
export const FLUID_COUNTERS_LEN = 8;
export const FLUID_FEEDBACK_SOLIDIFY_OFFSET = FLUID_COUNTERS_LEN;
export const FLUID_FEEDBACK_EROSION_OFFSET = FLUID_COUNTERS_LEN + FEEDBACK_BIN_TOTAL;
export const FLUID_COUNTERS_FEEDBACK_TOTAL = FLUID_COUNTERS_LEN + FEEDBACK_BIN_TOTAL * 2;

export const GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS = {
  clearGrid: 4,
  p2g: 3,
  gridThermoPass: 3,
  g2pAdvect: 7,
  fluidToVoxel: 3,
} as const;

export interface GpuFluidCpuSnapshot {
  activeCount: number;
  positions: Float32Array;
  velocities: Float32Array;
  phases?: Uint8Array;
  temperaturesK?: Float32Array;
}

/**
 * Aligns active GPU particle slot span to WebGPU workgroup size (64) without allocating
 * wasted threads across empty tail slots in the 65,536-particle pool.
 */
export function computeAdaptiveFluidDispatchCount(
  activeSlotSpan: number,
  maxParticles = MAX_GPU_FLUID_PARTICLES,
): number {
  if (!Number.isFinite(activeSlotSpan) || activeSlotSpan <= 0) return 0;
  const clamped = Math.min(maxParticles, Math.ceil(activeSlotSpan));
  return Math.min(maxParticles, Math.ceil(clamped / 64) * 64);
}

export interface GpuMultiphaseFluidTelemetry {
  readonly enabled: boolean;
  readonly active: boolean;
  readonly totalActiveParticles: number;
  readonly waterCount: number;
  readonly magmaCount: number;
  readonly steamCount: number;
  readonly peakPressureAtm: number;
  readonly peakTempK: number;
  readonly lastDispatchMs: number;
  readonly vramBytes: number;
}

export interface GeoFeedbackEvent {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly kind: 'solidify_basalt' | 'hydraulic_erode';
  readonly intensity: number;
}

/**
 * Pure reference silicate magma viscosity (Pa*s normalized damping factor) following Arrhenius law:
 * η(T) increases sharply as melt cools from 1550 K toward solidus ~910 K.
 */
export function evaluateArrheniusMagmaViscosity(tempK: number): number {
  const safeT = Math.max(700, Math.min(2400, tempK));
  const etaRef = 0.35; // fluid basalt at 1450 K
  const activationNorm = 6200.0; // E_a / R equivalent for smooth sandbox timescale
  const exponent = Math.max(-2.5, Math.min(4.8, activationNorm * (1.0 / safeT - 1.0 / 1450.0)));
  return Math.max(0.12, Math.min(28.0, etaRef * Math.exp(exponent)));
}

/**
 * Clausius-Clapeyron boiling temperature (K) for H2O vs ambient/hydrostatic pressure (atm).
 */
export function computeBoilingPointK(pressureAtm: number): number {
  const safeP = Math.max(0.04, Math.min(350.0, pressureAtm));
  const denom = Math.max(0.42, 1.0 - 0.088 * Math.log(safeP));
  return Math.max(274.0, Math.min(647.0, 373.15 / denom));
}

/**
 * Unified multiphase Equation-of-State pressure in atm:
 * combines Tait liquid compression (Water/Magma) + Ideal-Gas steam expansion + ambient surface pressure.
 */
export function computeMultiphaseCellPressureAtm(
  massDensityNorm: number,
  waterFrac: number,
  magmaFrac: number,
  steamFrac: number,
  tempK: number,
  surfaceAtm: number,
): number {
  const safeSurf = Math.max(0.02, surfaceAtm);
  const liquidFrac = Math.max(0, waterFrac + magmaFrac);
  const taitStiffness = waterFrac * 36.0 + magmaFrac * 88.0;
  const overDens = Math.min(4.0, Math.max(0, massDensityNorm - 0.35));
  const liquidP = liquidFrac * taitStiffness * overDens;
  const steamGasP = steamFrac * Math.max(0.2, massDensityNorm) * (Math.max(200, tempK) / 373.15) * 4.8;
  const thermalMagmaP = magmaFrac * Math.max(0, tempK - 950) * 0.085;
  return Math.max(safeSurf * 0.25, safeSurf + liquidP + steamGasP + thermalMagmaP);
}

/**
 * Maps magma/melt temperature (K) to blackbody radiation RGB.
 */
export function evaluateMagmaBlackbodyColor(tempK: number): [number, number, number] {
  if (tempK <= 780) return [0.18, 0.16, 0.18];
  const tNorm = Math.max(0, Math.min(1, (tempK - 780) / 980));
  if (tNorm < 0.35) {
    const u = tNorm / 0.35;
    return [0.28 + 0.62 * u, 0.09 + 0.08 * u, 0.04];
  }
  if (tNorm < 0.72) {
    const u = (tNorm - 0.35) / 0.37;
    return [0.9 + 0.1 * u, 0.17 + 0.44 * u, 0.04 + 0.07 * u];
  }
  const u = (tNorm - 0.72) / 0.28;
  return [1.0, 0.61 + 0.36 * u, 0.11 + 0.62 * u];
}

export class GpuMultiphaseFluidSolver {
  public readonly maxParticles: number;
  public readonly gridAxis = FLUID_GRID_AXIS;
  public readonly gridTotal = FLUID_GRID_TOTAL;
  public readonly worldHalf: number;
  public readonly gridStep: number;
  public readonly baseRadius: number;

  // Particle StorageInstancedBuffers (SoA vec4s for compute + vertex stepMode='instance')
  // state = 0 (inactive), 1 (Water), 2 (Magma), 3 (Steam)
  public readonly posPhaseAttr: THREE.StorageInstancedBufferAttribute;
  // vec4(vx, vy, vz, tempK)
  public readonly velTempAttr: THREE.StorageInstancedBufferAttribute;
  // vec4(pressAtm, viscosity, ageSec, erosionWork)
  public readonly thermoAttr: THREE.StorageInstancedBufferAttribute;

  // Read-only particle nodes for shader + compute passes
  public readonly posPhaseReadNode;
  public readonly velTempReadNode;
  public readonly thermoReadNode;

  // Interleaved Eulerian Atomic Fixed-Point PIC Grid Buffer (i32, stride 8 per cell:
  // [0]=mass, [1]=water, [2]=magma, [3]=steam, [4]=temp, [5]=momX, [6]=momY, [7]=momZ)
  private readonly gridAccumAttr: THREE.StorageBufferAttribute;

  // Resolved Grid Float vec4 Buffers
  // vec4(avgVx, avgVy, avgVz, avgTempK)
  public readonly gridVelTempAttr: THREE.StorageBufferAttribute;
  // vec4(pressAtm, densityNorm, magmaFrac, steamFrac)
  public readonly gridPressPhaseAttr: THREE.StorageBufferAttribute;

  // Combined Atomic Telemetry Counters [0..7] & 8^3 Solidify/Erosion Feedback Bins [8..1031]
  private readonly countersFeedbackAttr: THREE.StorageBufferAttribute;

  // Optional fallback density buffer if voxelPipeline is absent
  private readonly fallbackDensityAttr: THREE.StorageBufferAttribute | null = null;
  private readonly voxelPipeline: GpuVoxelPipeline | null;

  // Uniforms
  private readonly uDt = uniform(0.016);
  private readonly uPlanetRadius = uniform(13.0);
  private readonly uSurfaceAtm = uniform(1.0);
  private readonly uGravityScale = uniform(1.0);
  private readonly uPressureScale = uniform(1.0);
  private readonly uAmbientTempK = uniform(292.0);
  private readonly uParticleSize = uniform(0.24);
  private readonly uFluidGeoCoupling = uniform(1.0);
  private readonly uCutawayActive = uniform(0.0);
  private readonly uWaterVolumeScale = uniform(1.0);
  private readonly uRunWater = uniform(1.0);
  private readonly uRunMagma = uniform(1.0);
  private readonly uRunSteam = uniform(1.0);
  private readonly uFluidRenderStyle = uniform(0.0); // 0=hybrid, 1=eulerian, 2=ssfr, 3=metaball, 4=spheres, 5=polyhedra
  private readonly uFluidSmoothScale = uniform(1.0);
  private readonly uSsfrBlurRadius = uniform(3.0);
  private readonly uHasWaterSurfaceMesh = uniform(0.0);
  private readonly uSsfrActive = uniform(0.0);

  // Interactive GPU force & tool uniforms (xyz = pos/vel, w = radius/power/flag)
  private readonly uDrainCenterRad = uniform(new THREE.Vector4(0, 0, 0, -1));
  private readonly uImpulseCenterRad = uniform(new THREE.Vector4(0, 0, 0, -1));
  private readonly uImpulseParams = uniform(new THREE.Vector4(0, 0, 0, 0));
  private readonly uImpulseAxis = uniform(new THREE.Vector4(0, 1, 0, 0));
  private readonly uTractorTargetRad = uniform(new THREE.Vector4(0, 0, 0, -1));
  private readonly uTractorVelPower = uniform(new THREE.Vector4(0, 0, 0, 0));

  // Compute Nodes
  private readonly clearGridNode: ComputeNode;
  private readonly p2gNode: ComputeNode;
  private readonly gridThermoPassNode: ComputeNode;
  private readonly g2pAdvectNode: ComputeNode;
  private readonly fluidToVoxelNode: ComputeNode | null = null;

  // Zero-Readback Instanced Particle Mesh + SSFR Proxy Mesh
  private readonly smoothSphereGeo: THREE.BufferGeometry;
  private readonly polyGeo: THREE.BufferGeometry;
  public readonly particleMesh: THREE.InstancedMesh;
  public readonly particleMaterial: THREE.MeshStandardNodeMaterial;
  public readonly ssfrProxyMesh: THREE.InstancedMesh;
  public readonly ssfrProxyMaterial: THREE.MeshBasicNodeMaterial;
  private currentRenderStyle: FluidRenderStyle = DEFAULT_FLUID_RENDER_STYLE;

  // Throttled liquid surface readback snapshot for hybrid_surface / eulerian_mesh / metaball waterMesh
  private readonly surfaceSnapshotPosPhase: Float32Array;
  private readonly surfaceSnapshotVelTemp: Float32Array;
  private surfaceSnapshotCount = 0;
  private surfaceSnapshotVersion = 0;
  private surfaceReadbackInFlight = false;
  private lastSurfaceReadbackAtMs = -1000;
  public readonly surfaceReadbackCooldownMs = 32;

  // Ring-buffer CPU write cursor for injecting bursts into GPU buffer cleanly
  private writeCursor = 0;
  private particleCountHint = 0;
  private activeSlotCeiling = 0;
  private prevActiveSlotCeiling = 0;
  private prevFluidGeoCoupled = false;
  private lastCouplingAtMs = -1000;
  public readonly couplingIntervalMs = 16;
  public didCouplingDispatchLastStep = false;
  private readonly pendingRanges: Array<[number, number]> = [];

  // Telemetry & Async Geo Feedback Readback State
  public gpuHealthy = true;
  private consecutiveDispatchErrors = 0;
  public readonly errorFaultThreshold = 5;
  private readbackInFlight = false;
  private lastReadbackAtMs = -1000;
  public readonly readbackCooldownMs = 45;
  private fluidStepDispatchCount = 0;
  private couplingDispatchCount = 0;
  private skippedCouplingCount = 0;
  private readbackCount = 0;
  public liveTotalParticles = 0;
  public liveWaterCount = 0;
  public liveMagmaCount = 0;
  public liveSteamCount = 0;
  public livePeakPressureAtm = 1.0;
  public livePeakTempK = 295.0;
  public lastDispatchMs = 0;

  private readonly pendingGeoEvents: GeoFeedbackEvent[] = [];

  constructor(
    planet: VoxelPlanet,
    voxelPipeline: GpuVoxelPipeline | null = null,
    maxParticles = MAX_GPU_FLUID_PARTICLES,
  ) {
    this.maxParticles = maxParticles;
    this.voxelPipeline = voxelPipeline;
    this.baseRadius = planet.baseRadius;
    this.worldHalf = planet.worldHalf * 1.12;
    this.gridStep = (this.worldHalf * 2) / Math.max(1, this.gridAxis - 1);
    this.uPlanetRadius.value = planet.baseRadius;
    this.uParticleSize.value = Math.max(0.01, 0.265 * (planet.baseRadius / 13.0));

    this.posPhaseAttr = new THREE.StorageInstancedBufferAttribute(new Float32Array(maxParticles * 4), 4);
    this.velTempAttr = new THREE.StorageInstancedBufferAttribute(new Float32Array(maxParticles * 4), 4);
    this.thermoAttr = new THREE.StorageInstancedBufferAttribute(new Float32Array(maxParticles * 4), 4);
    this.surfaceSnapshotPosPhase = new Float32Array(maxParticles * 4);
    this.surfaceSnapshotVelTemp = new Float32Array(maxParticles * 4);

    const N = this.gridTotal;
    this.gridAccumAttr = new THREE.StorageBufferAttribute(new Int32Array(N * FLUID_GRID_STRIDE), 1);

    this.gridVelTempAttr = new THREE.StorageBufferAttribute(new Float32Array(N * 4), 4);
    this.gridPressPhaseAttr = new THREE.StorageBufferAttribute(new Float32Array(N * 4), 4);

    this.countersFeedbackAttr = new THREE.StorageBufferAttribute(
      new Uint32Array(FLUID_COUNTERS_FEEDBACK_TOTAL),
      1,
    );

    // Storage nodes (consolidated so every compute shader binds <= 7 storage buffers, under WebGPU baseline 8)
    this.posPhaseReadNode = storage(this.posPhaseAttr, 'vec4', maxParticles).toReadOnly();
    const posPhaseWrite = storage(this.posPhaseAttr, 'vec4', maxParticles);
    this.velTempReadNode = storage(this.velTempAttr, 'vec4', maxParticles).toReadOnly();
    const velTempWrite = storage(this.velTempAttr, 'vec4', maxParticles);
    this.thermoReadNode = storage(this.thermoAttr, 'vec4', maxParticles).toReadOnly();
    const thermoWrite = storage(this.thermoAttr, 'vec4', maxParticles);

    const gridAccumAtomic = storage(this.gridAccumAttr, 'int', N * FLUID_GRID_STRIDE).toAtomic();
    const gridAccumRead = storage(this.gridAccumAttr, 'int', N * FLUID_GRID_STRIDE).toReadOnly();

    const gridVelTempWrite = storage(this.gridVelTempAttr, 'vec4', N);
    const gridVelTempRead = storage(this.gridVelTempAttr, 'vec4', N).toReadOnly();
    const gridPressPhaseWrite = storage(this.gridPressPhaseAttr, 'vec4', N);
    const gridPressPhaseRead = storage(this.gridPressPhaseAttr, 'vec4', N).toReadOnly();

    const countersFeedbackAtomic = storage(
      this.countersFeedbackAttr,
      'uint',
      FLUID_COUNTERS_FEEDBACK_TOTAL,
    ).toAtomic();

    // Terrain SDF source (shared zero-readback GPU voxel pipeline or fallback)
    const terrainAxis = voxelPipeline ? voxelPipeline.axisSize : planet.gridN;
    const terrainHalf = voxelPipeline ? voxelPipeline.worldHalf : planet.worldHalf;
    const terrainVoxelSize = voxelPipeline ? voxelPipeline.voxelSize : planet.voxelSize;
    if (!voxelPipeline) {
      this.fallbackDensityAttr = new THREE.StorageBufferAttribute(new Float32Array(planet.density), 1);
    }
    const terrainDensityRead = voxelPipeline
      ? voxelPipeline.densityReadNode
      : storage(this.fallbackDensityAttr!, 'float', planet.density.length).toReadOnly();

    const gAxisU = uint(this.gridAxis);
    const gSqU = uint(this.gridAxis * this.gridAxis);
    const gStrideU = uint(FLUID_GRID_STRIDE);
    const gMaxF = float(this.gridAxis - 1);
    const gHalfF = float(this.worldHalf);
    const gInvStepF = float(1.0 / this.gridStep);
    const gStepF = float(this.gridStep);

    const tAxisU = uint(terrainAxis);
    const tSqU = uint(terrainAxis * terrainAxis);
    const tMaxF = float(terrainAxis - 1);
    const tHalfF = float(terrainHalf);
    const tInvStepF = float(1.0 / terrainVoxelSize);

    const fbAxisU = uint(FEEDBACK_BIN_AXIS);
    const fbSqU = uint(FEEDBACK_BIN_AXIS * FEEDBACK_BIN_AXIS);
    const fbMaxF = float(FEEDBACK_BIN_AXIS - 1);

    // Compute Pass 0: Clear Eulerian Grid + Reset Combined Counters & Geo-Feedback Bins (4 storage buffers)
    this.clearGridNode = Fn(() => {
      const idx = instanceIndex;
      const gBase = idx.mul(gStrideU);
      atomicStore(gridAccumAtomic.element(gBase), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(1))), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(2))), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(3))), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(4))), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(5))), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(6))), int(0));
      atomicStore(gridAccumAtomic.element(gBase.add(uint(7))), int(0));
      gridVelTempWrite.element(idx).assign(vec4(0.0, 0.0, 0.0, 290.0));
      gridPressPhaseWrite.element(idx).assign(vec4(this.uSurfaceAtm, 0.0, 0.0, 0.0));
      If(idx.lessThan(uint(FLUID_COUNTERS_FEEDBACK_TOTAL)), () => {
        atomicStore(countersFeedbackAtomic.element(idx), uint(0));
      });
    })().compute(N, [64]).setName('GpuFluidClearGrid');

    // Compute Pass 1: Particle-to-Grid (P2G) Atomic Fixed-Point Deposition (3 storage buffers)
    this.p2gNode = Fn(() => {
      const idx = instanceIndex;
      const posSt = this.posPhaseReadNode.element(idx);
      const state = posSt.w;
      If(state.greaterThan(0.5), () => {
        const vt = this.velTempReadNode.element(idx);
        const px = posSt.x;
        const py = posSt.y;
        const pz = posSt.z;
        const gx = uint(tslClamp(floor(px.add(gHalfF).mul(gInvStepF).add(0.5)), 0.0, gMaxF));
        const gy = uint(tslClamp(floor(py.add(gHalfF).mul(gInvStepF).add(0.5)), 0.0, gMaxF));
        const gz = uint(tslClamp(floor(pz.add(gHalfF).mul(gInvStepF).add(0.5)), 0.0, gMaxF));
        const cell = gx.add(gy.mul(gAxisU)).add(gz.mul(gSqU));
        const gBase = cell.mul(gStrideU);

        const isWater = state.lessThan(1.5);
        const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
        const isSteam = state.greaterThanEqual(2.5);

        // Relative particle mass by phase (Water=1.0, Magma=2.7, Steam=0.12)
        const massFp = select(isMagma, int(2700), select(isSteam, int(120), int(1000)));
        atomicAdd(gridAccumAtomic.element(gBase), massFp);
        If(isWater, () => {
          atomicAdd(gridAccumAtomic.element(gBase.add(uint(1))), int(1000));
        }).ElseIf(isMagma, () => {
          atomicAdd(gridAccumAtomic.element(gBase.add(uint(2))), int(1000));
        }).Else(() => {
          atomicAdd(gridAccumAtomic.element(gBase.add(uint(3))), int(1000));
        });

        // Overflow-safe fixed-point accumulation even if all 65k particles share a single grid cell
        const tempFp = int(tslClamp(vt.w.mul(4.0), 200.0, 12000.0));
        atomicAdd(gridAccumAtomic.element(gBase.add(uint(4))), tempFp);
        atomicAdd(gridAccumAtomic.element(gBase.add(uint(5))), int(tslClamp(vt.x.mul(256.0), -24000.0, 24000.0)));
        atomicAdd(gridAccumAtomic.element(gBase.add(uint(6))), int(tslClamp(vt.y.mul(256.0), -24000.0, 24000.0)));
        atomicAdd(gridAccumAtomic.element(gBase.add(uint(7))), int(tslClamp(vt.z.mul(256.0), -24000.0, 24000.0)));
      });
    })().compute(maxParticles, [64]).setName('GpuFluidP2G');

    // Compute Pass 2: Grid Thermodynamic EOS & Multiphase Pressure Solve (3 storage buffers)
    this.gridThermoPassNode = Fn(() => {
      const idx = instanceIndex;
      const gBase = idx.mul(gStrideU);
      const mInt = gridAccumRead.element(gBase);
      If(mInt.greaterThan(int(0)), () => {
        const wInt = gridAccumRead.element(gBase.add(uint(1)));
        const mgInt = gridAccumRead.element(gBase.add(uint(2)));
        const stInt = gridAccumRead.element(gBase.add(uint(3)));
        const countUnits = max(float(wInt.add(mgInt).add(stInt)).div(1000.0), float(1.0));

        const waterFrac = float(wInt).div(1000.0).div(countUnits);
        const magmaFrac = float(mgInt).div(1000.0).div(countUnits);
        const steamFrac = float(stInt).div(1000.0).div(countUnits);

        const avgTempK = tslClamp(
          float(gridAccumRead.element(gBase.add(uint(4)))).div(countUnits.mul(4.0)),
          float(180.0),
          float(2600.0),
        );
        const avgVx = float(gridAccumRead.element(gBase.add(uint(5)))).div(countUnits.mul(256.0));
        const avgVy = float(gridAccumRead.element(gBase.add(uint(6)))).div(countUnits.mul(256.0));
        const avgVz = float(gridAccumRead.element(gBase.add(uint(7)))).div(countUnits.mul(256.0));

        // Normalized density against thin fluid baseline (~4.2 particles/cell) so poured streams & lakes spread laterally
        const massNorm = float(mInt).div(4200.0);
        const liqFrac = max(float(0.0), waterFrac.add(magmaFrac));
        const taitStiff = waterFrac.mul(36.0).add(magmaFrac.mul(88.0));
        const overDens = min(float(4.0), max(float(0.0), massNorm.sub(0.35)));
        const liquidP = liqFrac.mul(taitStiff).mul(overDens);
        const steamP = steamFrac.mul(max(massNorm, float(0.2))).mul(avgTempK.div(373.15)).mul(4.8);
        const magmaThermalP = magmaFrac.mul(max(float(0.0), avgTempK.sub(950.0))).mul(0.085);

        // Phreatic flash overpressure when Magma & Water share the same Eulerian cell!
        const quenchSpike = min(waterFrac, magmaFrac).mul(145.0);
        const totalP = max(
          this.uSurfaceAtm.mul(0.25),
          this.uSurfaceAtm.add(liquidP.add(steamP).add(magmaThermalP).add(quenchSpike).mul(this.uPressureScale)),
        );

        gridVelTempWrite.element(idx).assign(vec4(avgVx, avgVy, avgVz, avgTempK));
        gridPressPhaseWrite.element(idx).assign(vec4(totalP, massNorm, magmaFrac, steamFrac));
      });
    })().compute(N, [64]).setName('GpuFluidGridThermoPass');

    // Compute Pass 3: G2P Pressure Gradient Forces, Arrhenius Viscosity, Phase Transition & Trilinear Terrain Collision (7 storage buffers)
    const sampleGridIndex = (wx: unknown, wy: unknown, wz: unknown) => {
      const gx = uint(tslClamp(floor(float(wx as number).add(gHalfF).mul(gInvStepF).add(0.5)), 0.0, gMaxF));
      const gy = uint(tslClamp(floor(float(wy as number).add(gHalfF).mul(gInvStepF).add(0.5)), 0.0, gMaxF));
      const gz = uint(tslClamp(floor(float(wz as number).add(gHalfF).mul(gInvStepF).add(0.5)), 0.0, gMaxF));
      return gx.add(gy.mul(gAxisU)).add(gz.mul(gSqU));
    };

    const sampleTerrainDensityAtIdx = (tx: unknown, ty: unknown, tz: unknown) => {
      const clampedX = uint(tslClamp(float(tx as number), 0.0, tMaxF));
      const clampedY = uint(tslClamp(float(ty as number), 0.0, tMaxF));
      const clampedZ = uint(tslClamp(float(tz as number), 0.0, tMaxF));
      return terrainDensityRead.element(clampedX.add(clampedY.mul(tAxisU)).add(clampedZ.mul(tSqU)));
    };

    this.g2pAdvectNode = Fn(() => {
      const idx = instanceIndex;
      // Read from writable storage views to avoid WebGPU read+write buffer aliasing in the same pass
      const posSt = posPhaseWrite.element(idx);
      const state = posSt.w.toVar('pState');

      If(state.greaterThan(0.5), () => {
        const vt = velTempWrite.element(idx);
        const th = thermoWrite.element(idx);
        const px = posSt.x.toVar('px');
        const py = posSt.y.toVar('py');
        const pz = posSt.z.toVar('pz');
        const vx = vt.x.toVar('vx');
        const vy = vt.y.toVar('vy');
        const vz = vt.z.toVar('vz');
        const tempK = vt.w.toVar('tempK');
        const ageSec = th.z.add(this.uDt).toVar('ageSec');

        const drained = float(0.0).toVar('drainedFlag');
        If(this.uDrainCenterRad.w.greaterThan(0.0), () => {
          const dVec = vec3(px, py, pz).sub(this.uDrainCenterRad.xyz);
          If(length(dVec).lessThanEqual(this.uDrainCenterRad.w), () => {
            state.assign(float(0.0));
            drained.assign(float(1.0));
            posPhaseWrite.element(idx).assign(vec4(px, py, pz, float(0.0)));
          });
        });

        If(drained.lessThan(0.5), () => {
        const isWater = state.lessThan(1.5);
        const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
        const isSteam = state.greaterThanEqual(2.5);
        const phaseRun = select(
          isWater,
          this.uRunWater,
          select(isMagma, this.uRunMagma, this.uRunSteam),
        ).greaterThan(0.5);
        const outPress = float(th.x).toVar('outPress');

        If(phaseRun, () => {
        // 1. Sample Eulerian cell & 6-neighbor Pressure Gradient Force (-∇P / ρ)
        const cIdx = sampleGridIndex(px, py, pz);
        const gridVT = gridVelTempRead.element(cIdx);
        const gridPP = gridPressPhaseRead.element(cIdx);
        const cellP = gridPP.x;
        const cellMagmaF = gridPP.z;
        const cellSteamF = gridPP.w;

        const pXp = gridPressPhaseRead.element(sampleGridIndex(px.add(gStepF), py, pz)).x;
        const pXn = gridPressPhaseRead.element(sampleGridIndex(px.sub(gStepF), py, pz)).x;
        const pYp = gridPressPhaseRead.element(sampleGridIndex(px, py.add(gStepF), pz)).x;
        const pYn = gridPressPhaseRead.element(sampleGridIndex(px, py.sub(gStepF), pz)).x;
        const pZp = gridPressPhaseRead.element(sampleGridIndex(px, py, pz.add(gStepF))).x;
        const pZn = gridPressPhaseRead.element(sampleGridIndex(px, py, pz.sub(gStepF))).x;

        const inv2H = float(0.5).div(max(gStepF, float(0.01)));
        const gradPx = pXp.sub(pXn).mul(inv2H);
        const gradPy = pYp.sub(pYn).mul(inv2H);
        const gradPz = pZp.sub(pZn).mul(inv2H);

        const rhoPhase = select(isMagma, float(2.75), select(isSteam, float(0.32), float(1.0)));
        const scale = max(this.uPlanetRadius.div(13.0), float(0.01));
        const pressAccelScale = float(0.28).mul(scale).div(rhoPhase);

        // 2. Spherical Newtonian Gravity + Steam Thermal Buoyancy
        const r = max(length(vec3(px, py, pz)), float(0.05));
        const rRatio = r.div(max(this.uPlanetRadius, float(0.1)));
        const invR = float(1.0).div(r);
        const radX = px.mul(invR);
        const radY = py.mul(invR);
        const radZ = pz.mul(invR);

        const gBase = float(9.81).mul(max(this.uGravityScale, float(0.05))).mul(
          select(rRatio.greaterThan(1.0), float(1.0).div(rRatio.mul(rRatio)), rRatio),
        );
        // Steam experiences upward thermal buoyancy relative to ambient atmosphere
        const buoyFactor = select(
          isSteam,
          float(-0.75).sub(tslClamp(tempK.sub(360.0).div(420.0), 0.0, 1.4)),
          float(1.0),
        );

        const ax = radX.mul(gBase.negate().mul(buoyFactor)).sub(gradPx.mul(pressAccelScale));
        const ay = radY.mul(gBase.negate().mul(buoyFactor)).sub(gradPy.mul(pressAccelScale));
        const az = radZ.mul(gBase.negate().mul(buoyFactor)).sub(gradPz.mul(pressAccelScale));

        vx.addAssign(ax.mul(this.uDt));
        vy.addAssign(ay.mul(this.uDt));
        vz.addAssign(az.mul(this.uDt));

        // 3. PIC Velocity Blend + Arrhenius Magma Viscosity Damping
        const picBlend = select(isMagma, float(0.22), select(isSteam, float(0.14), float(0.16)));
        vx.assign(mix(vx, gridVT.x, picBlend));
        vy.assign(mix(vy, gridVT.y, picBlend));
        vz.assign(mix(vz, gridVT.z, picBlend));

        // Arrhenius viscosity η(T) for magma
        const safeTM = tslClamp(tempK, float(700.0), float(2400.0));
        const arrhExp = tslClamp(float(6200.0).mul(float(1.0).div(safeTM).sub(float(1.0 / 1450.0))), float(-2.5), float(4.8));
        const etaMagma = tslClamp(float(0.35).mul(exp(arrhExp)), float(0.12), float(28.0));
        const dampRate = select(isMagma, etaMagma.mul(0.85), select(isSteam, float(0.72), float(0.18)));
        const dampMul = exp(dampRate.negate().mul(this.uDt));
        vx.mulAssign(dampMul);
        vy.mulAssign(dampMul);
        vz.mulAssign(dampMul);

        // Interactive GPU radial impulse / explosion / swirl vortex force
        If(this.uImpulseCenterRad.w.greaterThan(0.0), () => {
          const off = vec3(px, py, pz).sub(this.uImpulseCenterRad.xyz);
          const dist = length(off);
          If(dist.lessThan(this.uImpulseCenterRad.w), () => {
            const falloff = float(1.0).sub(dist.div(this.uImpulseCenterRad.w));
            const safeD = max(dist, float(1e-4));
            const radDir = select(dist.greaterThan(1e-4), off.div(safeD), this.uImpulseAxis.xyz);
            const radialVel = this.uImpulseParams.x.mul(falloff);
            vx.addAssign(radDir.x.mul(radialVel));
            vy.addAssign(radDir.y.mul(radialVel));
            vz.addAssign(radDir.z.mul(radialVel));
            const outLift = this.uImpulseParams.y.mul(falloff);
            vx.addAssign(this.uImpulseAxis.x.mul(outLift));
            vy.addAssign(this.uImpulseAxis.y.mul(outLift));
            vz.addAssign(this.uImpulseAxis.z.mul(outLift));
            const sx = this.uImpulseAxis.y.mul(off.z).sub(this.uImpulseAxis.z.mul(off.y));
            const sy = this.uImpulseAxis.z.mul(off.x).sub(this.uImpulseAxis.x.mul(off.z));
            const sz = this.uImpulseAxis.x.mul(off.y).sub(this.uImpulseAxis.y.mul(off.x));
            const sLen = length(vec3(sx, sy, sz));
            If(sLen.greaterThan(1e-4).and(abs(this.uImpulseParams.z).greaterThan(1e-4)), () => {
              const tangVel = this.uImpulseParams.z.mul(falloff).div(sLen);
              vx.addAssign(sx.mul(tangVel));
              vy.addAssign(sy.mul(tangVel));
              vz.addAssign(sz.mul(tangVel));
            });
          });
        });

        // Interactive GPU tractor beam spring capture & entrainment
        If(this.uTractorTargetRad.w.greaterThan(0.0), () => {
          const toTgt = this.uTractorTargetRad.xyz.sub(vec3(px, py, pz));
          const tDist = length(toTgt);
          If(tDist.lessThan(this.uTractorTargetRad.w.mul(1.25)), () => {
            const pullWeight = tslClamp(
              float(1.0).sub(tDist.div(this.uTractorTargetRad.w.mul(1.25))).mul(1.15),
              float(0.12),
              float(1.0),
            );
            const power = max(this.uTractorVelPower.w, float(0.25));
            const kSpring = float(14.0).mul(power).mul(pullWeight);
            const dampDrag = float(6.0).mul(pullWeight);
            vx.addAssign(
              radX.mul(gBase.mul(pullWeight))
                .add(toTgt.x.mul(kSpring))
                .add(this.uTractorVelPower.x.sub(vx).mul(dampDrag))
                .mul(this.uDt),
            );
            vy.addAssign(
              radY.mul(gBase.mul(pullWeight))
                .add(toTgt.y.mul(kSpring))
                .add(this.uTractorVelPower.y.sub(vy).mul(dampDrag))
                .mul(this.uDt),
            );
            vz.addAssign(
              radZ.mul(gBase.mul(pullWeight))
                .add(toTgt.z.mul(kSpring))
                .add(this.uTractorVelPower.z.sub(vz).mul(dampDrag))
                .mul(this.uDt),
            );
          });
        });

        // Clamp speed
        const maxSpd = float(22.0).mul(sqrt(scale));
        const spd = length(vec3(vx, vy, vz));
        If(spd.greaterThan(maxSpd), () => {
          const k = maxSpd.div(spd);
          vx.mulAssign(k);
          vy.mulAssign(k);
          vz.mulAssign(k);
        });

        // 4. Advect & Collide with GPU Voxel Terrain Density Field
        px.addAssign(vx.mul(this.uDt));
        py.addAssign(vy.mul(this.uDt));
        pz.addAssign(vz.mul(this.uDt));

        // Atmospheric escape outer boundary
        const rNew = length(vec3(px, py, pz));
        const outerR = this.uPlanetRadius.mul(1.48);
        If(rNew.greaterThan(outerR), () => {
          If(isSteam, () => {
            // Vapor diffuses at upper atmosphere and cools into rain droplets
            tempK.assign(float(282.0));
            state.assign(float(1.0));
            const s = outerR.mul(0.95).div(rNew);
            px.mulAssign(s);
            py.mulAssign(s);
            pz.mulAssign(s);
            vx.mulAssign(0.25);
            vy.mulAssign(0.25);
            vz.mulAssign(0.25);
          }).Else(() => {
            const s = outerR.div(rNew);
            px.mulAssign(s);
            py.mulAssign(s);
            pz.mulAssign(s);
            vx.mulAssign(0.5);
            vy.mulAssign(0.5);
            vz.mulAssign(0.5);
          });
        });

        // Exact Trilinear GPU Terrain SDF + Analytic Sub-Voxel Outward Normal (matches VoxelPlanet.sampleDensity)
        const gxF = tslClamp(px.add(tHalfF).mul(tInvStepF), float(0.0), tMaxF.sub(1.001));
        const gyF = tslClamp(py.add(tHalfF).mul(tInvStepF), float(0.0), tMaxF.sub(1.001));
        const gzF = tslClamp(pz.add(tHalfF).mul(tInvStepF), float(0.0), tMaxF.sub(1.001));
        const tx0F = floor(gxF);
        const ty0F = floor(gyF);
        const tz0F = floor(gzF);
        const tx0 = uint(tx0F);
        const ty0 = uint(ty0F);
        const tz0 = uint(tz0F);
        const tx1 = uint(min(tx0F.add(1.0), tMaxF));
        const ty1 = uint(min(ty0F.add(1.0), tMaxF));
        const tz1 = uint(min(tz0F.add(1.0), tMaxF));
        const fx = gxF.sub(tx0F);
        const fy = gyF.sub(ty0F);
        const fz = gzF.sub(tz0F);

        const c000 = sampleTerrainDensityAtIdx(tx0, ty0, tz0);
        const c100 = sampleTerrainDensityAtIdx(tx1, ty0, tz0);
        const c010 = sampleTerrainDensityAtIdx(tx0, ty1, tz0);
        const c110 = sampleTerrainDensityAtIdx(tx1, ty1, tz0);
        const c001 = sampleTerrainDensityAtIdx(tx0, ty0, tz1);
        const c101 = sampleTerrainDensityAtIdx(tx1, ty0, tz1);
        const c011 = sampleTerrainDensityAtIdx(tx0, ty1, tz1);
        const c111 = sampleTerrainDensityAtIdx(tx1, ty1, tz1);

        const x00 = mix(c000, c100, fx);
        const x10 = mix(c010, c110, fx);
        const x01 = mix(c001, c101, fx);
        const x11 = mix(c011, c111, fx);
        const y0 = mix(x00, x10, fy);
        const y1 = mix(x01, x11, fy);
        const dHere = mix(y0, y1, fz);

        const margin = float(0.14).mul(scale);
        const erosionWork = float(0.0).toVar('erosionW');

        If(dHere.greaterThan(margin.negate()), () => {
          // Outward normal (-∇density) points from positive (rock) to negative (air)
          const gxN = mix(mix(c000.sub(c100), c010.sub(c110), fy), mix(c001.sub(c101), c011.sub(c111), fy), fz);
          const gyN = mix(mix(c000.sub(c010), c100.sub(c110), fx), mix(c001.sub(c011), c101.sub(c111), fx), fz);
          const gzN = y0.sub(y1);
          const nLen = length(vec3(gxN, gyN, gzN));
          const safeLen = max(nLen, float(1e-4));
          const nx = select(nLen.greaterThan(1e-4), gxN.div(safeLen), radX);
          const ny = select(nLen.greaterThan(1e-4), gyN.div(safeLen), radY);
          const nz = select(nLen.greaterThan(1e-4), gzN.div(safeLen), radZ);

          const pen = dHere.add(margin);
          px.addAssign(nx.mul(pen));
          py.addAssign(ny.mul(pen));
          pz.addAssign(nz.mul(pen));

          const vn = vx.mul(nx).add(vy.mul(ny)).add(vz.mul(nz));
          If(vn.lessThan(0.0), () => {
            const rest = select(isMagma, float(0.04), float(0.12));
            vx.subAssign(nx.mul(vn.mul(float(1.0).add(rest))));
            vy.subAssign(ny.mul(vn.mul(float(1.0).add(rest))));
            vz.subAssign(nz.mul(vn.mul(float(1.0).add(rest))));
            const slipDrag = select(isMagma, float(0.84), float(0.955));
            vx.mulAssign(slipDrag);
            vy.mulAssign(slipDrag);
            vz.mulAssign(slipDrag);
          });

          // High-speed pressurized water causes hydraulic shear erosion work
          If(isWater.and(spd.greaterThan(float(3.2).mul(sqrt(scale))).or(cellP.greaterThan(18.0))), () => {
            erosionWork.assign(tslClamp(spd.mul(0.25).add(cellP.mul(0.03)), 0.0, 4.0));
          });
        });

        // 5. Multiphase Heat Exchange & Thermodynamic Phase Transitions
        // Exchange enthalpy toward cell mix + radiative/atmospheric relaxation
        const gridTemp = gridVT.w;
        tempK.assign(mix(tempK, gridTemp, tslClamp(this.uDt.mul(2.4), 0.02, 0.45)));
        // Magma cools via blackbody radiation + water quenching if water shares cell
        const quenchCool = select(
          isMagma,
          float(26.0).add(float(1.0).sub(cellMagmaF).mul(95.0)),
          select(isSteam, float(18.0), float(2.5)),
        );
        tempK.assign(mix(tempK, this.uAmbientTempK, tslClamp(this.uDt.mul(quenchCool).div(900.0), 0.0, 0.25)));

        // Water + Steam Clausius-Clapeyron boiling & condensation
        const safeP = tslClamp(cellP, float(0.04), float(350.0));
        const tBoil = float(373.15).div(max(float(0.42), float(1.0).sub(float(0.088).mul(log(safeP)))));

        If(
          isWater
            .and(this.uRunSteam.greaterThan(0.5))
            .and(tempK.greaterThan(tBoil).or(cellMagmaF.greaterThan(0.22).and(ageSec.greaterThan(0.12)))),
          () => {
            // Phreatic flash to steam!
            state.assign(float(3.0));
            tempK.assign(max(tempK, tBoil.add(25.0)));
            vx.addAssign(radX.mul(float(3.2).mul(sqrt(scale))));
            vy.addAssign(radY.mul(float(3.2).mul(sqrt(scale))));
            vz.addAssign(radZ.mul(float(3.2).mul(sqrt(scale))));
          },
        ).ElseIf(
          isSteam
            .and(this.uRunWater.greaterThan(0.5))
            .and(tempK.lessThan(tBoil.sub(12.0)).or(ageSec.greaterThan(11.0).and(cellSteamF.greaterThan(0.6)))),
          () => {
            // Condense back to liquid raindrop
            state.assign(float(1.0));
            ageSec.assign(0.0);
          },
        );

        // Feedback bin index (8x8x8)
        const bx = uint(tslClamp(floor(px.add(gHalfF).div(gHalfF.mul(2.0)).mul(fbMaxF).add(0.5)), 0.0, fbMaxF));
        const by = uint(tslClamp(floor(py.add(gHalfF).div(gHalfF.mul(2.0)).mul(fbMaxF).add(0.5)), 0.0, fbMaxF));
        const bz = uint(tslClamp(floor(pz.add(gHalfF).div(gHalfF.mul(2.0)).mul(fbMaxF).add(0.5)), 0.0, fbMaxF));
        const binIdx = bx.add(by.mul(fbAxisU)).add(bz.mul(fbSqU));

        // Magma solidifies into Basalt crust below ~910 K once slowed down!
        If(isMagma.and(tempK.lessThan(910.0)).and(ageSec.greaterThan(1.4)).and(dHere.greaterThan(margin.mul(-2.8))), () => {
          atomicAdd(countersFeedbackAtomic.element(binIdx.add(uint(FLUID_FEEDBACK_SOLIDIFY_OFFSET))), uint(1));
          atomicAdd(countersFeedbackAtomic.element(uint(6)), uint(1));
          state.assign(float(0.0)); // Consumed into solid basalt rock!
        });

        If(erosionWork.greaterThan(0.85), () => {
          atomicAdd(countersFeedbackAtomic.element(binIdx.add(uint(FLUID_FEEDBACK_EROSION_OFFSET))), uint(1));
          atomicAdd(countersFeedbackAtomic.element(uint(7)), uint(1));
        });

        // Write updated particle state
        outPress.assign(cellP);
        posPhaseWrite.element(idx).assign(vec4(px, py, pz, state));
        velTempWrite.element(idx).assign(vec4(vx, vy, vz, tempK));
        const visOut = select(isMagma, etaMagma, select(isSteam, float(0.02), float(0.18)));
        thermoWrite.element(idx).assign(vec4(cellP, visOut, ageSec, erosionWork));
        });

        // Reduction telemetry counters (zero-CPU-sort exact counts)
        If(state.greaterThan(0.5), () => {
          atomicAdd(countersFeedbackAtomic.element(uint(5)), uint(1));
          If(state.lessThan(1.5), () => {
            atomicAdd(countersFeedbackAtomic.element(uint(0)), uint(1));
          }).ElseIf(state.lessThan(2.5), () => {
            atomicAdd(countersFeedbackAtomic.element(uint(1)), uint(1));
          }).Else(() => {
            atomicAdd(countersFeedbackAtomic.element(uint(2)), uint(1));
          });
          atomicMax(countersFeedbackAtomic.element(uint(3)), uint(tslClamp(outPress.mul(100.0), 0.0, 400000000.0)));
          atomicMax(countersFeedbackAtomic.element(uint(4)), uint(tslClamp(tempK.mul(10.0), 0.0, 1000000.0)));
        });
        });
      });
    })().compute(maxParticles, [64]).setName('GpuFluidG2PAdvect');

    // Compute Pass 4 (Optional Direct GPU-to-GPU Voxel Coupling):
    // Transfers Eulerian fluid pore pressure, enthalpy, & shear straight into GpuVoxelPipeline.fluidCouplingAttr
    if (voxelPipeline) {
      const vN = voxelPipeline.totalVoxels;
      const vAxisU = uint(voxelPipeline.axisSize);
      const vSqU = uint(voxelPipeline.axisSize * voxelPipeline.axisSize);
      const vStepF = float(voxelPipeline.voxelSize);
      const vHalfF = float(voxelPipeline.worldHalf);
      const fluidCouplingWrite = storage(voxelPipeline.fluidCouplingAttr, 'vec4', vN);

      this.fluidToVoxelNode = Fn(() => {
        const idx = instanceIndex;
        If(this.uFluidGeoCoupling.greaterThan(0.5), () => {
          const iz = idx.div(vSqU);
          const rem = idx.sub(iz.mul(vSqU));
          const iy = rem.div(vAxisU);
          const ix = rem.sub(iy.mul(vAxisU));

          const wx = float(ix).mul(vStepF).sub(vHalfF);
          const wy = float(iy).mul(vStepF).sub(vHalfF);
          const wz = float(iz).mul(vStepF).sub(vHalfF);

          const cIdx = sampleGridIndex(wx, wy, wz);
          const gPP = gridPressPhaseRead.element(cIdx);
          const gVT = gridVelTempRead.element(cIdx);

          const hasFluid = gPP.y.greaterThan(0.05);
          const poreP = select(hasFluid, max(float(0.0), gPP.x.sub(this.uSurfaceAtm)), float(0.0));
          const heatK = select(hasFluid, gVT.w, float(0.0));
          const shear = select(hasFluid, length(gVT.xyz).mul(gPP.y).mul(0.25), float(0.0));
          const phaseMarker = gPP.z.mul(2.0).add(gPP.w);
          fluidCouplingWrite.element(idx).assign(vec4(poreP, heatK, shear, phaseMarker));
        }).Else(() => {
          fluidCouplingWrite.element(idx).assign(vec4(0.0, 0.0, 0.0, 0.0));
        });
      })().compute(vN, [64]).setName('GpuFluidToVoxelCoupling');
    }

    // Zero-Readback GPU Instanced Multiphase Fluid Renderer
    // Provide both smooth spheres (default for splashes & smooth particle mode) and low-poly icosahedra (explicit polyhedra mode).
    this.smoothSphereGeo = new THREE.SphereGeometry(1.0, 12, 8);
    this.polyGeo = new THREE.IcosahedronGeometry(1.0, 0);
    for (const g of [this.smoothSphereGeo, this.polyGeo]) {
      g.setAttribute('aFluidPosPhase', this.posPhaseAttr);
      g.setAttribute('aFluidVelTemp', this.velTempAttr);
      g.setAttribute('aFluidThermo', this.thermoAttr);
    }

    const posPhaseAttrNode = attribute('aFluidPosPhase', 'vec4');
    const velTempAttrNode = attribute('aFluidVelTemp', 'vec4');
    const thermoAttrNode = attribute('aFluidThermo', 'vec4');
    const vPosPhase = varying(posPhaseAttrNode, 'vGpuFluidPosPhase');
    const vVelTemp = varying(velTempAttrNode, 'vGpuFluidVelTemp');
    const vThermo = varying(thermoAttrNode, 'vGpuFluidThermo');

    const mat = new THREE.MeshStandardNodeMaterial();
    mat.transparent = true;

    mat.positionNode = Fn(() => {
      const posSt = posPhaseAttrNode;
      const vt = velTempAttrNode;
      const state = posSt.w;
      const inCutaway = this.uCutawayActive.greaterThan(0.5)
        .and(posSt.x.greaterThan(0.0))
        .and(posSt.y.greaterThan(0.0))
        .and(posSt.z.greaterThan(0.0));
      const isWater = state.lessThan(1.5);
      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      const isSteam = state.greaterThanEqual(2.5);

      const keepHash = fract(sin(float(instanceIndex).mul(12.9898).add(78.233)).mul(43758.5453));
      const volFrac = tslClamp(this.uWaterVolumeScale, float(0.0), float(1.0));
      const volKeep = isWater.not().or(keepHash.lessThanEqual(volFrac.add(0.001)).and(volFrac.greaterThan(0.001)));

      const speedSq = dot(vt.xyz, vt.xyz);
      const calmThreshSq = max(float(0.06), float(1.55).mul(this.uPlanetRadius.div(13.0)));
      const isHybridOrEulerian = this.uFluidRenderStyle.lessThan(1.5);
      const isSsfr = this.uFluidRenderStyle.greaterThanEqual(1.5).and(this.uFluidRenderStyle.lessThan(2.5)).and(this.uSsfrActive.greaterThan(0.5));
      const isMetaball = this.uFluidRenderStyle.greaterThanEqual(2.5).and(this.uFluidRenderStyle.lessThan(3.5));

      const suppressCalmWater = isHybridOrEulerian
        .and(this.uHasWaterSurfaceMesh.greaterThan(0.5))
        .and(isWater)
        .and(speedSq.lessThan(calmThreshSq));
      const suppressLiquidForSsfr = isSsfr.and(isSteam.not());
      const suppressLiquidForMetaball = isMetaball
        .and(this.uHasWaterSurfaceMesh.greaterThan(0.5))
        .and(isSteam.not())
        .and(speedSq.lessThan(calmThreshSq.mul(2.4)));

      const active = state.greaterThan(0.5)
        .and(inCutaway.not())
        .and(volKeep)
        .and(suppressCalmWater.not())
        .and(suppressLiquidForSsfr.not())
        .and(suppressLiquidForMetaball.not());

      const smoothNorm = tslClamp(this.uFluidSmoothScale.sub(0.5).div(1.5), 0.0, 1.0);
      const smoothSizeMult = mix(float(0.86), float(1.32), smoothNorm);
      const volScaleUp = mix(float(1.0), float(1.38), tslClamp(this.uWaterVolumeScale.sub(1.0), float(0.0), float(1.5)));
      const phaseScale = select(isMagma, float(1.24), select(isSteam, float(1.42), float(1.18).mul(volScaleUp)));
      const rad = select(active, this.uParticleSize.mul(phaseScale).mul(smoothSizeMult), float(0.0));
      return attribute('position', 'vec3').mul(rad).add(posSt.xyz);
    })();

    mat.colorNode = Fn(() => {
      const posSt = vPosPhase;
      const vt = vVelTemp;
      const th = vThermo;
      const state = posSt.w;
      const tempK = vt.w;
      const pressAtm = th.x;

      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      const isSteam = state.greaterThanEqual(2.5);

      // Water: deep cobalt-cyan + white pressure foam
      const foam = tslClamp(pressAtm.sub(3.0).div(28.0), 0.0, 0.65);
      const waterCol = mix(color(0x0ea5e9), color(0xe0f2fe), foam);

      // Magma: physical blackbody incandescence (basalt crust -> crimson -> orange -> incandescent yellow)
      const tNorm = tslClamp(tempK.sub(780.0).div(980.0), 0.0, 1.0);
      let magmaCol = mix(color(0x2a1f24), color(0xb91c1c), smoothstep(0.0, 0.35, tNorm));
      magmaCol = mix(magmaCol, color(0xf97316), smoothstep(0.35, 0.72, tNorm));
      magmaCol = mix(magmaCol, color(0xfef08a), smoothstep(0.72, 1.0, tNorm));

      // Steam: warm silvery-white pressurized vapor plume
      const steamCol = mix(color(0xcbd5e1), color(0xf8fafc), tslClamp(tempK.sub(370.0).div(300.0), 0.0, 1.0));

      return select(isMagma, magmaCol, select(isSteam, steamCol, waterCol));
    })();

    mat.emissiveNode = Fn(() => {
      const posSt = vPosPhase;
      const vt = vVelTemp;
      const state = posSt.w;
      const tempK = vt.w;
      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      const isSteam = state.greaterThanEqual(2.5);

      const tNorm = tslClamp(tempK.sub(780.0).div(980.0), 0.0, 1.0);
      const glowRgb = mix(color(0x991b1b), color(0xfef08a), tNorm).mul(float(0.6).add(tNorm.mul(2.1)));
      const waterGlow = color(0x0284c7).mul(0.22);
      const steamGlow = color(0x94a3b8).mul(0.22);
      return select(isMagma, glowRgb, select(isSteam, steamGlow, waterGlow));
    })();

    mat.roughnessNode = Fn(() => {
      const state = vPosPhase.w;
      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      const isSteam = state.greaterThanEqual(2.5);
      return select(isMagma, float(0.45), select(isSteam, float(0.92), float(0.08)));
    })();

    mat.opacityNode = Fn(() => {
      const state = vPosPhase.w;
      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      const isSteam = state.greaterThanEqual(2.5);
      return select(state.lessThan(0.5), float(0.0), select(isMagma, float(0.98), select(isSteam, float(0.38), float(0.92))));
    })();

    this.particleMaterial = mat;
    this.particleMesh = new THREE.InstancedMesh(this.smoothSphereGeo, mat, maxParticles);
    const pmArr = this.particleMesh.instanceMatrix.array as Float32Array;
    for (let i = 0; i < maxParticles; i++) {
      const b = i * 16;
      pmArr[b] = 1;
      pmArr[b + 5] = 1;
      pmArr[b + 10] = 1;
      pmArr[b + 15] = 1;
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    this.particleMesh.frustumCulled = false;
    this.particleMesh.castShadow = false;
    this.particleMesh.receiveShadow = false;
    this.particleMesh.count = 0;
    this.particleMesh.visible = false;

    // SSFR Screen-Space Fluid Rendering Depth + Phase Proxy InstancedMesh
    // Renders water & magma particles as inflated smooth spheres into a dedicated screen pass for bilateral smoothing.
    const ssfrMat = new THREE.MeshBasicNodeMaterial();
    ssfrMat.transparent = false;
    ssfrMat.depthWrite = true;
    ssfrMat.depthTest = true;

    ssfrMat.positionNode = Fn(() => {
      const posSt = posPhaseAttrNode;
      const state = posSt.w;
      const inCutaway = this.uCutawayActive.greaterThan(0.5)
        .and(posSt.x.greaterThan(0.0))
        .and(posSt.y.greaterThan(0.0))
        .and(posSt.z.greaterThan(0.0));
      const isWater = state.lessThan(1.5);
      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      const isSteam = state.greaterThanEqual(2.5);
      const keepHash = fract(sin(float(instanceIndex).mul(12.9898).add(78.233)).mul(43758.5453));
      const volFrac = tslClamp(this.uWaterVolumeScale, float(0.0), float(1.0));
      const volKeep = isWater.not().or(keepHash.lessThanEqual(volFrac.add(0.001)).and(volFrac.greaterThan(0.001)));
      const active = state.greaterThan(0.5).and(isSteam.not()).and(inCutaway.not()).and(volKeep);

      const smoothNorm = tslClamp(this.uFluidSmoothScale.sub(0.5).div(1.5), 0.0, 1.0);
      const blurBoost = tslClamp(this.uSsfrBlurRadius.sub(3.0).mul(0.11), -0.22, 0.55);
      const ssfrInflate = mix(float(1.18), float(2.05), smoothNorm).add(blurBoost);
      const phaseScale = select(isMagma, float(1.32), float(1.25));
      const rad = select(active, this.uParticleSize.mul(phaseScale).mul(ssfrInflate), float(0.0));
      return attribute('position', 'vec3').mul(rad).add(posSt.xyz);
    })();

    ssfrMat.colorNode = mat.colorNode;

    ssfrMat.opacityNode = Fn(() => {
      const state = vPosPhase.w;
      const isMagma = state.greaterThanEqual(1.5).and(state.lessThan(2.5));
      return select(state.lessThan(0.5), float(0.0), select(isMagma, float(1.0), float(0.85)));
    })();

    this.ssfrProxyMaterial = ssfrMat;
    this.ssfrProxyMesh = new THREE.InstancedMesh(this.smoothSphereGeo, ssfrMat, maxParticles);
    const spArr = this.ssfrProxyMesh.instanceMatrix.array as Float32Array;
    spArr.set(pmArr);
    this.ssfrProxyMesh.instanceMatrix.needsUpdate = true;
    this.ssfrProxyMesh.frustumCulled = false;
    this.ssfrProxyMesh.castShadow = false;
    this.ssfrProxyMesh.receiveShadow = false;
    this.ssfrProxyMesh.count = 0;
    this.ssfrProxyMesh.visible = false;
  }

  public syncTerrainFallbackIfNeeded(planet: VoxelPlanet): void {
    if (!this.fallbackDensityAttr) return;
    const arr = this.fallbackDensityAttr.array as Float32Array;
    if (arr.length === planet.density.length) {
      arr.set(planet.density);
      this.fallbackDensityAttr.needsUpdate = true;
    }
  }

  private recordPendingRange(startSlot: number, endSlot: number): void {
    if (endSlot <= startSlot) return;
    this.pendingRanges.push([startSlot, endSlot]);
    this.pendingRanges.sort((a, b) => a[0] - b[0]);
    const merged: Array<[number, number]> = [];
    for (const seg of this.pendingRanges) {
      const last = merged[merged.length - 1];
      if (!last || seg[0] > last[1]) {
        merged.push([seg[0], seg[1]]);
      } else {
        last[1] = Math.max(last[1], seg[1]);
      }
    }
    this.pendingRanges.length = 0;
    this.pendingRanges.push(...merged);

    for (const attr of [this.posPhaseAttr, this.velTempAttr, this.thermoAttr]) {
      attr.clearUpdateRanges();
      for (const [s, e] of merged) {
        attr.addUpdateRange(s * 4, (e - s) * 4);
      }
      attr.needsUpdate = true;
    }
  }

  public getActiveSlotCeiling(): number {
    return this.activeSlotCeiling;
  }

  public getComputePassStorageBufferCounts(): Record<string, number> {
    const counts: Record<string, number> = {
      clearGrid: GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS.clearGrid,
      p2g: GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS.p2g,
      gridThermoPass: GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS.gridThermoPass,
      g2pAdvect: GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS.g2pAdvect,
    };
    if (this.fluidToVoxelNode) {
      counts.fluidToVoxel = GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS.fluidToVoxel;
    }
    return counts;
  }

  public setFluidRenderStyle(
    style: FluidRenderStyle,
    smoothScale = 1.0,
    ssfrBlurRadius = 3,
  ): void {
    this.currentRenderStyle = style;
    const styleCode =
      style === 'eulerian_mesh'
        ? 1.0
        : style === 'ssfr'
          ? 2.0
          : style === 'metaball'
            ? 3.0
            : style === 'spheres'
              ? 4.0
              : style === 'polyhedra'
                ? 5.0
                : 0.0;
    this.uFluidRenderStyle.value = styleCode;
    this.uFluidSmoothScale.value = Math.max(0.5, Math.min(2.0, smoothScale));
    this.uSsfrBlurRadius.value = Math.max(1, Math.min(8, Math.round(ssfrBlurRadius)));
    const targetGeo = style === 'polyhedra' ? this.polyGeo : this.smoothSphereGeo;
    if (this.particleMesh.geometry !== targetGeo) {
      this.particleMesh.geometry = targetGeo;
    }
  }

  public getFluidRenderStyle(): FluidRenderStyle {
    return this.currentRenderStyle;
  }

  public setSurfaceMeshActive(hasWaterMesh: boolean): void {
    this.uHasWaterSurfaceMesh.value = hasWaterMesh ? 1.0 : 0.0;
  }

  public setSsfrPipelineActive(active: boolean): void {
    this.uSsfrActive.value = active ? 1.0 : 0.0;
  }

  private syncLocalSurfaceSnapshotFromCpu(): void {
    const ceiling = Math.min(this.activeSlotCeiling, this.maxParticles);
    if (ceiling <= 0) {
      this.surfaceSnapshotCount = 0;
      this.surfaceSnapshotVersion++;
      return;
    }
    const posArr = this.posPhaseAttr.array as Float32Array;
    const vtArr = this.velTempAttr.array as Float32Array;
    const len4 = ceiling * 4;
    this.surfaceSnapshotPosPhase.set(posArr.subarray(0, len4));
    this.surfaceSnapshotVelTemp.set(vtArr.subarray(0, len4));
    this.surfaceSnapshotCount = ceiling;
    this.surfaceSnapshotVersion++;
  }

  public getCachedSurfaceSnapshot(): {
    activeCount: number;
    posPhase: Float32Array;
    velTemp: Float32Array;
    version: number;
  } {
    return {
      activeCount: this.surfaceSnapshotCount,
      posPhase: this.surfaceSnapshotPosPhase,
      velTemp: this.surfaceSnapshotVelTemp,
      version: this.surfaceSnapshotVersion,
    };
  }

  public scheduleSurfaceReadback(renderer: THREE.WebGPURenderer): void {
    if (!this.gpuHealthy || this.surfaceReadbackInFlight || this.activeSlotCeiling <= 0) return;
    const now = performance.now();
    if (now - this.lastSurfaceReadbackAtMs < this.surfaceReadbackCooldownMs) return;
    this.surfaceReadbackInFlight = true;
    this.lastSurfaceReadbackAtMs = now;
    const ceiling = Math.min(this.activeSlotCeiling, this.maxParticles);
    const copyLen = ceiling * 4;

    void Promise.all([
      renderer.getArrayBufferAsync(this.posPhaseAttr),
      renderer.getArrayBufferAsync(this.velTempAttr),
    ])
      .then(([posBuf, vtBuf]) => {
        const pF = new Float32Array(posBuf);
        const vF = new Float32Array(vtBuf);
        const limit = Math.min(copyLen, pF.length, vF.length, this.surfaceSnapshotPosPhase.length);
        this.surfaceSnapshotPosPhase.set(pF.subarray(0, limit));
        this.surfaceSnapshotVelTemp.set(vF.subarray(0, limit));
        this.surfaceSnapshotCount = Math.floor(limit / 4);
        this.surfaceSnapshotVersion++;
      })
      .catch(() => {
        // Ignore readback cancellations during device reset or dispose
      })
      .finally(() => {
        this.surfaceReadbackInFlight = false;
      });
  }

  public clear(): void {
    this.prevActiveSlotCeiling = Math.max(this.prevActiveSlotCeiling, this.activeSlotCeiling);
    (this.posPhaseAttr.array as Float32Array).fill(0);
    (this.velTempAttr.array as Float32Array).fill(0);
    (this.thermoAttr.array as Float32Array).fill(0);
    this.posPhaseAttr.clearUpdateRanges();
    this.velTempAttr.clearUpdateRanges();
    this.thermoAttr.clearUpdateRanges();
    this.posPhaseAttr.needsUpdate = true;
    this.velTempAttr.needsUpdate = true;
    this.thermoAttr.needsUpdate = true;
    this.pendingRanges.length = 0;
    this.writeCursor = 0;
    this.particleCountHint = 0;
    this.activeSlotCeiling = 0;
    this.particleMesh.count = 0;
    this.ssfrProxyMesh.count = 0;
    this.surfaceSnapshotCount = 0;
    this.surfaceSnapshotVersion++;
    this.uHasWaterSurfaceMesh.value = 0.0;
    this.liveTotalParticles = 0;
    this.liveWaterCount = 0;
    this.liveMagmaCount = 0;
    this.liveSteamCount = 0;
    this.livePeakPressureAtm = 1.0;
    this.livePeakTempK = 289.0;
    this.pendingGeoEvents.length = 0;
    this.uDrainCenterRad.value.set(0, 0, 0, -1);
    this.uImpulseCenterRad.value.set(0, 0, 0, -1);
    this.uTractorTargetRad.value.set(0, 0, 0, -1);
    this.uWaterVolumeScale.value = 1.0;
  }

  /**
   * Emits a burst of Water, Magma, or Steam particles directly into GPU StorageBuffers
   * using surgical updateRanges so GPU-evolved positions of prior particles are never overwritten.
   */
  public emitBurst(
    wx: number,
    wy: number,
    wz: number,
    nx: number,
    ny: number,
    nz: number,
    phase: FluidPhase,
    count: number,
    spreadRadius: number,
    speed: number,
    tempK: number,
  ): number {
    if (count <= 0) return 0;
    const posArr = this.posPhaseAttr.array as Float32Array;
    const vtArr = this.velTempAttr.array as Float32Array;
    const thArr = this.thermoAttr.array as Float32Array;

    const stateCode = phase === FluidPhase.Water ? 1.0 : phase === FluidPhase.Magma ? 2.0 : 3.0;
    const visc = phase === FluidPhase.Magma ? evaluateArrheniusMagmaViscosity(tempK) : phase === FluidPhase.Steam ? 0.02 : 0.18;
    const scale = Math.max(0.01, this.baseRadius / 13.0);

    const startSlot = this.writeCursor;
    let spawned = 0;
    for (let k = 0; k < count; k++) {
      const slot = this.writeCursor;
      this.writeCursor = (this.writeCursor + 1) % this.maxParticles;
      this.particleCountHint = Math.min(this.maxParticles, this.particleCountHint + 1);
      this.activeSlotCeiling = Math.max(this.activeSlotCeiling, slot + 1);

      const jx = (Math.random() - 0.5) * spreadRadius * 1.1;
      const jy = (Math.random() - 0.5) * spreadRadius * 1.1;
      const jz = (Math.random() - 0.5) * spreadRadius * 1.1;

      const s4 = slot * 4;
      posArr[s4 + 0] = wx + nx * 0.25 * scale + jx;
      posArr[s4 + 1] = wy + ny * 0.25 * scale + jy;
      posArr[s4 + 2] = wz + nz * 0.25 * scale + jz;
      posArr[s4 + 3] = stateCode;

      const spraySpd = speed * (0.45 + Math.random() * 0.8);
      vtArr[s4 + 0] = nx * spraySpd + (Math.random() - 0.5) * spraySpd * 0.65;
      vtArr[s4 + 1] = ny * spraySpd + (Math.random() - 0.5) * spraySpd * 0.65;
      vtArr[s4 + 2] = nz * spraySpd + (Math.random() - 0.5) * spraySpd * 0.65;
      vtArr[s4 + 3] = tempK + (Math.random() - 0.5) * 30;

      thArr[s4 + 0] = Number(this.uSurfaceAtm.value) || 1.0;
      thArr[s4 + 1] = visc;
      thArr[s4 + 2] = 0.0;
      thArr[s4 + 3] = 0.0;

      spawned++;
    }

    if (this.prevActiveSlotCeiling > 0) {
      const zeroEnd = Math.min(
        this.maxParticles,
        computeAdaptiveFluidDispatchCount(this.prevActiveSlotCeiling, this.maxParticles),
      );
      this.prevActiveSlotCeiling = 0;
      this.recordPendingRange(0, zeroEnd);
    }

    if (spawned >= this.maxParticles) {
      this.recordPendingRange(0, this.maxParticles);
    } else if (startSlot + spawned <= this.maxParticles) {
      this.recordPendingRange(startSlot, startSlot + spawned);
    } else {
      const firstLen = this.maxParticles - startSlot;
      const rem = spawned - firstLen;
      this.recordPendingRange(startSlot, this.maxParticles);
      this.recordPendingRange(0, rem);
    }

    this.particleMesh.count = this.activeSlotCeiling;
    this.ssfrProxyMesh.count = this.activeSlotCeiling;
    this.syncLocalSurfaceSnapshotFromCpu();
    this.liveTotalParticles = Math.min(this.maxParticles, this.liveTotalParticles + spawned);
    if (phase === FluidPhase.Water) {
      this.liveWaterCount = Math.min(this.maxParticles, this.liveWaterCount + spawned);
    } else if (phase === FluidPhase.Magma) {
      this.liveMagmaCount = Math.min(this.maxParticles, this.liveMagmaCount + spawned);
    } else {
      this.liveSteamCount = Math.min(this.maxParticles, this.liveSteamCount + spawned);
    }
    return spawned;
  }

  public drainWithinRadius(cx: number, cy: number, cz: number, radius: number): void {
    if (radius <= 0) return;
    this.uDrainCenterRad.value.set(cx, cy, cz, radius);
  }

  public applyRadialImpulse(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    radialSpeed: number,
    outwardLift = 0,
  ): void {
    if (radius <= 0) return;
    const len = Math.hypot(cx, cy, cz) || 1;
    this.uImpulseCenterRad.value.set(cx, cy, cz, radius);
    this.uImpulseParams.value.set(radialSpeed, outwardLift, 0, 0);
    this.uImpulseAxis.value.set(cx / len, cy / len, cz / len, 0);
  }

  public applySwirlVortex(
    cx: number,
    cy: number,
    cz: number,
    ax: number,
    ay: number,
    az: number,
    radius: number,
    swirlSpeed: number,
    upwardLift = 0,
  ): void {
    if (radius <= 0) return;
    const len = Math.hypot(ax, ay, az) || 1;
    this.uImpulseCenterRad.value.set(cx, cy, cz, radius);
    this.uImpulseParams.value.set(0, upwardLift, swirlSpeed, 0);
    this.uImpulseAxis.value.set(ax / len, ay / len, az / len, 0);
  }

  public setTractorField(field: {
    targetX: number;
    targetY: number;
    targetZ: number;
    dragVelX: number;
    dragVelY: number;
    dragVelZ: number;
    radius: number;
    beamPower: number;
  } | null): void {
    if (!field || field.radius <= 0) {
      this.uTractorTargetRad.value.set(0, 0, 0, -1);
      this.uTractorVelPower.value.set(0, 0, 0, 0);
      return;
    }
    this.uTractorTargetRad.value.set(field.targetX, field.targetY, field.targetZ, field.radius);
    this.uTractorVelPower.value.set(field.dragVelX, field.dragVelY, field.dragVelZ, field.beamPower);
  }

  public setVolumeScale(scale: number): void {
    this.uWaterVolumeScale.value = Math.max(0, Math.min(2.5, scale));
  }

  /**
   * Seeds liquid crater lakes directly into GPU multiphase StorageBuffers at planet spawn.
   */
  public seedLakesFromPlanet(planet: VoxelPlanet): void {
    this.clear();
    const fill = planet.seedConfig.waterFill;
    if (fill <= 0.02 || planet.lakeBasinCenters.length === 0) return;

    const radScale = Math.max(0.01, planet.baseRadius / 13.0);
    let seed = (planet.seedConfig.seed ^ 331997) >>> 0;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const rawBasins = planet.lakeBasinCenters;
    const qualifyingBasins = rawBasins.filter(([bx, by, bz]) => {
      const bLen = Math.hypot(bx, by, bz) || 1;
      const rCenter = planet.findSurfaceRadiusAlongRay(bx / bLen, by / bLen, bz / bLen);
      return rCenter <= planet.baseRadius + 0.15 * radScale;
    });
    const activeBasins = qualifyingBasins.length > 0 ? qualifyingBasins : rawBasins.slice(0, 3);
    const totalTarget = Math.min(2600, Math.round(1800 * fill));
    const perBasin = Math.min(720, Math.max(120, Math.round(totalTarget / Math.max(1, activeBasins.length))));
    const posArr = this.posPhaseAttr.array as Float32Array;
    const vtArr = this.velTempAttr.array as Float32Array;
    const thArr = this.thermoAttr.array as Float32Array;

    for (const [bx, by, bz] of activeBasins) {
      const bLen = Math.hypot(bx, by, bz) || 1;
      const nx = bx / bLen;
      const ny = by / bLen;
      const nz = bz / bLen;
      const centerSurfR = planet.findSurfaceRadiusAlongRay(nx, ny, nz);
      const ax = Math.abs(ny) < 0.9 ? 0 : 1;
      const ay = Math.abs(ny) < 0.9 ? 1 : 0;
      let tx = ay * nz;
      let ty = -ax * nz;
      let tz = ax * ny - ay * nx;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;
      const ux = ny * tz - nz * ty;
      const uy = nz * tx - nx * tz;
      const uz = nx * ty - ny * tx;

      let placed = 0;
      let attempts = 0;
      const maxAttempts = perBasin * 3;
      while (placed < perBasin && attempts < maxAttempts) {
        attempts++;
        const ang = rand() * Math.PI * 2;
        const rad = Math.sqrt(rand()) * 2.25 * radScale;
        const dx = nx + (tx * Math.cos(ang) + ux * Math.sin(ang)) * (rad / Math.max(0.1, planet.baseRadius));
        const dy = ny + (ty * Math.cos(ang) + uy * Math.sin(ang)) * (rad / Math.max(0.1, planet.baseRadius));
        const dz = nz + (tz * Math.cos(ang) + uz * Math.sin(ang)) * (rad / Math.max(0.1, planet.baseRadius));
        const dLen = Math.hypot(dx, dy, dz) || 1;
        const rSurf = planet.findSurfaceRadiusAlongRay(dx / dLen, dy / dLen, dz / dLen);
        if (rSurf > centerSurfR + 0.85 * radScale && attempts < perBasin * 2) {
          continue;
        }
        const spawnR = rSurf + (0.12 + rand() * 0.28) * radScale;

        const slot = this.writeCursor;
        this.writeCursor = (this.writeCursor + 1) % this.maxParticles;
        this.particleCountHint = Math.min(this.maxParticles, this.particleCountHint + 1);
        this.activeSlotCeiling = Math.max(this.activeSlotCeiling, slot + 1);

        const s4 = slot * 4;
        posArr[s4 + 0] = (dx / dLen) * spawnR;
        posArr[s4 + 1] = (dy / dLen) * spawnR;
        posArr[s4 + 2] = (dz / dLen) * spawnR;
        posArr[s4 + 3] = 1.0; // Water

        vtArr[s4 + 0] = 0;
        vtArr[s4 + 1] = 0;
        vtArr[s4 + 2] = 0;
        vtArr[s4 + 3] = 289.0;

        thArr[s4 + 0] = 1.0;
        thArr[s4 + 1] = 0.18;
        thArr[s4 + 2] = 0;
        thArr[s4 + 3] = 0;
        placed++;
      }
    }

    const uploadMax = Math.max(
      this.prevActiveSlotCeiling,
      computeAdaptiveFluidDispatchCount(this.activeSlotCeiling, this.maxParticles),
    );
    this.prevActiveSlotCeiling = 0;
    this.particleMesh.count = this.activeSlotCeiling;
    this.ssfrProxyMesh.count = this.activeSlotCeiling;
    this.recordPendingRange(0, uploadMax);
    this.syncLocalSurfaceSnapshotFromCpu();
    this.liveTotalParticles = this.activeSlotCeiling;
    this.liveWaterCount = this.activeSlotCeiling;
  }

  /**
   * Imports a saved or CPU FluidSnapshot into GPU multiphase StorageBuffers.
   */
  public importFromCpuSnapshot(snap: GpuFluidCpuSnapshot): number {
    this.clear();
    const n = Math.min(snap.activeCount || 0, this.maxParticles);
    if (n <= 0) {
      return 0;
    }

    const posArr = this.posPhaseAttr.array as Float32Array;
    const vtArr = this.velTempAttr.array as Float32Array;
    const thArr = this.thermoAttr.array as Float32Array;
    let wCnt = 0;
    let mCnt = 0;
    let sCnt = 0;

    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const i4 = i * 4;
      const ph = snap.phases ? (snap.phases[i] as FluidPhase) : FluidPhase.Water;
      const stateCode = ph === FluidPhase.Magma ? 2.0 : ph === FluidPhase.Steam ? 3.0 : 1.0;
      const defaultTemp = ph === FluidPhase.Magma ? 1450 : ph === FluidPhase.Steam ? 425 : 289;
      const tK = snap.temperaturesK ? (snap.temperaturesK[i] ?? defaultTemp) : defaultTemp;

      posArr[i4 + 0] = snap.positions[i3] ?? 0;
      posArr[i4 + 1] = snap.positions[i3 + 1] ?? 0;
      posArr[i4 + 2] = snap.positions[i3 + 2] ?? 0;
      posArr[i4 + 3] = stateCode;

      vtArr[i4 + 0] = snap.velocities[i3] ?? 0;
      vtArr[i4 + 1] = snap.velocities[i3 + 1] ?? 0;
      vtArr[i4 + 2] = snap.velocities[i3 + 2] ?? 0;
      vtArr[i4 + 3] = tK;

      thArr[i4 + 0] = Number(this.uSurfaceAtm.value) || 1.0;
      thArr[i4 + 1] =
        ph === FluidPhase.Magma ? evaluateArrheniusMagmaViscosity(tK) : ph === FluidPhase.Steam ? 0.02 : 0.18;
      thArr[i4 + 2] = 0.0;
      thArr[i4 + 3] = 0.0;

      if (ph === FluidPhase.Magma) mCnt++;
      else if (ph === FluidPhase.Steam) sCnt++;
      else wCnt++;
    }

    this.writeCursor = n % this.maxParticles;
    this.particleCountHint = n;
    this.activeSlotCeiling = n;
    const uploadMax = Math.max(
      this.prevActiveSlotCeiling,
      computeAdaptiveFluidDispatchCount(n, this.maxParticles),
    );
    this.prevActiveSlotCeiling = 0;
    this.particleMesh.count = n;
    this.ssfrProxyMesh.count = n;
    this.recordPendingRange(0, uploadMax);
    this.syncLocalSurfaceSnapshotFromCpu();
    this.liveTotalParticles = n;
    this.liveWaterCount = wCnt;
    this.liveMagmaCount = mCnt;
    this.liveSteamCount = sCnt;
    return n;
  }

  /**
   * Exports active GPU particle slots (CPU-backed initial/emitted coordinates, capped for save compatibility).
   */
  public exportCpuSnapshot(maxExportCount = 2200): GpuFluidCpuSnapshot {
    const posArr = this.posPhaseAttr.array as Float32Array;
    const vtArr = this.velTempAttr.array as Float32Array;
    const ceiling = Math.min(this.activeSlotCeiling, this.maxParticles);
    const picked: number[] = [];
    for (let i = 0; i < ceiling; i++) {
      if ((posArr[i * 4 + 3] ?? 0) > 0.5) {
        picked.push(i);
        if (picked.length >= maxExportCount) break;
      }
    }
    const n = picked.length;
    const positions = new Float32Array(n * 3);
    const velocities = new Float32Array(n * 3);
    const phases = new Uint8Array(n);
    const temperaturesK = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const i4 = picked[k] * 4;
      const k3 = k * 3;
      positions[k3 + 0] = posArr[i4 + 0];
      positions[k3 + 1] = posArr[i4 + 1];
      positions[k3 + 2] = posArr[i4 + 2];
      velocities[k3 + 0] = vtArr[i4 + 0];
      velocities[k3 + 1] = vtArr[i4 + 1];
      velocities[k3 + 2] = vtArr[i4 + 2];
      const st = posArr[i4 + 3];
      phases[k] = st >= 2.5 ? FluidPhase.Steam : st >= 1.5 ? FluidPhase.Magma : FluidPhase.Water;
      temperaturesK[k] = vtArr[i4 + 3];
    }
    return { activeCount: n, positions, velocities, phases, temperaturesK };
  }

  public preSettle(renderer: THREE.WebGPURenderer, steps = 12): void {
    if (!this.gpuHealthy || this.activeSlotCeiling === 0 || steps <= 0) return;
    const prevCoupling = this.uFluidGeoCoupling.value;
    this.uFluidGeoCoupling.value = 0.0;
    try {
      for (let i = 0; i < steps; i++) {
        this.dispatchStep(renderer, 0.02, i === steps - 1);
      }
    } finally {
      this.uFluidGeoCoupling.value = prevCoupling;
    }
  }

  public syncUniforms(params: {
    planetRadius: number;
    surfaceAtm: number;
    gravityScale: number;
    pressureScale: number;
    ambientTempK: number;
    fluidGeoCoupling: boolean;
    cutawayActive: boolean;
    runWater?: boolean;
    runMagma?: boolean;
    runSteam?: boolean;
  }): void {
    this.uPlanetRadius.value = params.planetRadius;
    this.uSurfaceAtm.value = Math.max(0.02, params.surfaceAtm);
    this.uGravityScale.value = Math.max(0.05, params.gravityScale);
    this.uPressureScale.value = Math.max(0.1, params.pressureScale);
    this.uAmbientTempK.value = Math.max(150, params.ambientTempK);
    this.uFluidGeoCoupling.value = params.fluidGeoCoupling ? 1.0 : 0.0;
    this.uCutawayActive.value = params.cutawayActive ? 1.0 : 0.0;
    this.uRunWater.value = (params.runWater ?? true) ? 1.0 : 0.0;
    this.uRunMagma.value = (params.runMagma ?? true) ? 1.0 : 0.0;
    this.uRunSteam.value = (params.runSteam ?? true) ? 1.0 : 0.0;
    this.uParticleSize.value = Math.max(0.01, 0.265 * (params.planetRadius / 13.0));
  }

  public getPerformanceCounters(): {
    fluidStepDispatchCount: number;
    couplingDispatchCount: number;
    skippedCouplingCount: number;
    readbackCount: number;
  } {
    return {
      fluidStepDispatchCount: this.fluidStepDispatchCount,
      couplingDispatchCount: this.couplingDispatchCount,
      skippedCouplingCount: this.skippedCouplingCount,
      readbackCount: this.readbackCount,
    };
  }

  public resetFault(): void {
    this.consecutiveDispatchErrors = 0;
    this.gpuHealthy = true;
  }

  /**
   * Executes one-shot GPU drain / counter recount when simulation stepping is paused.
   */
  public flushPendingToolMutations(renderer: THREE.WebGPURenderer): void {
    if (!this.gpuHealthy || this.uDrainCenterRad.value.w <= 0) return;
    const dispatchCount = computeAdaptiveFluidDispatchCount(this.activeSlotCeiling, this.maxParticles);
    if (dispatchCount === 0) {
      this.uDrainCenterRad.value.w = -1;
      return;
    }
    const prevW = this.uRunWater.value;
    const prevM = this.uRunMagma.value;
    const prevS = this.uRunSteam.value;
    this.uRunWater.value = 0.0;
    this.uRunMagma.value = 0.0;
    this.uRunSteam.value = 0.0;
    (this.g2pAdvectNode as unknown as { count: number }).count = dispatchCount;
    this.particleMesh.count = this.activeSlotCeiling;
    this.ssfrProxyMesh.count = this.activeSlotCeiling;
    try {
      renderer.compute([this.clearGridNode, this.g2pAdvectNode]);
      this.consecutiveDispatchErrors = 0;
      this.uDrainCenterRad.value.w = -1;
      if (this.pendingRanges.length > 0) {
        this.pendingRanges.length = 0;
        this.posPhaseAttr.clearUpdateRanges();
        this.velTempAttr.clearUpdateRanges();
        this.thermoAttr.clearUpdateRanges();
      }
      this.scheduleReadback(renderer);
    } catch {
      this.consecutiveDispatchErrors++;
      if (this.consecutiveDispatchErrors >= this.errorFaultThreshold) {
        this.gpuHealthy = false;
      }
    } finally {
      this.uRunWater.value = prevW;
      this.uRunMagma.value = prevM;
      this.uRunSteam.value = prevS;
    }
  }

  public dispatchStep(renderer: THREE.WebGPURenderer, dtSec: number, allowReadback = true): void {
    if (!this.gpuHealthy) {
      this.particleMesh.visible = false;
      this.ssfrProxyMesh.visible = false;
      this.didCouplingDispatchLastStep = false;
      this.lastDispatchMs = 0;
      return;
    }
    const anyPhaseEnabled =
      (Number(this.uRunWater.value) || 0) > 0.5 ||
      (Number(this.uRunMagma.value) || 0) > 0.5 ||
      (Number(this.uRunSteam.value) || 0) > 0.5;
    const dispatchCount = computeAdaptiveFluidDispatchCount(this.activeSlotCeiling, this.maxParticles);
    if (dispatchCount === 0 || !anyPhaseEnabled) {
      this.particleMesh.count = this.activeSlotCeiling;
      this.ssfrProxyMesh.count = this.activeSlotCeiling;
      if (dispatchCount > 0 && this.uDrainCenterRad.value.w > 0) {
        this.flushPendingToolMutations(renderer);
      }
      this.didCouplingDispatchLastStep = false;
      this.lastDispatchMs = 0;
      return;
    }
    const t0 = performance.now();
    this.uDt.value = Math.max(0.002, Math.min(0.04, dtSec));

    (this.p2gNode as unknown as { count: number }).count = dispatchCount;
    (this.g2pAdvectNode as unknown as { count: number }).count = dispatchCount;
    this.particleMesh.count = this.activeSlotCeiling;
    this.ssfrProxyMesh.count = this.activeSlotCeiling;

    const passes: ComputeNode[] = [
      this.clearGridNode,
      this.p2gNode,
      this.gridThermoPassNode,
      this.g2pAdvectNode,
    ];
    const couplingOn = (Number(this.uFluidGeoCoupling.value) || 0) > 0.5;
    let ranCoupling = false;
    if (this.fluidToVoxelNode) {
      if (!couplingOn && this.prevFluidGeoCoupled) {
        // Flush zeros once when coupling is switched off
        passes.push(this.fluidToVoxelNode);
        this.prevFluidGeoCoupled = false;
        ranCoupling = true;
      } else if (
        couplingOn &&
        (!this.prevFluidGeoCoupled || (t0 - this.lastCouplingAtMs) >= this.couplingIntervalMs)
      ) {
        passes.push(this.fluidToVoxelNode);
        this.prevFluidGeoCoupled = true;
        this.lastCouplingAtMs = t0;
        ranCoupling = true;
      } else if (couplingOn) {
        this.skippedCouplingCount++;
      }
    }
    this.didCouplingDispatchLastStep = ranCoupling;
    if (ranCoupling) {
      this.couplingDispatchCount++;
    }

    try {
      renderer.compute(passes);
      this.consecutiveDispatchErrors = 0;
      this.fluidStepDispatchCount++;
      if (this.pendingRanges.length > 0) {
        this.pendingRanges.length = 0;
        this.posPhaseAttr.clearUpdateRanges();
        this.velTempAttr.clearUpdateRanges();
        this.thermoAttr.clearUpdateRanges();
      }
      // Clear one-shot pulse uniforms after the compute pass consumes them
      this.uDrainCenterRad.value.w = -1;
      this.uImpulseCenterRad.value.w = -1;
      this.lastDispatchMs = performance.now() - t0;
      if (allowReadback) {
        this.scheduleReadback(renderer);
      }
    } catch {
      this.consecutiveDispatchErrors++;
      if (this.consecutiveDispatchErrors >= this.errorFaultThreshold) {
        this.gpuHealthy = false;
      }
      this.didCouplingDispatchLastStep = false;
    }
  }

  private scheduleReadback(renderer: THREE.WebGPURenderer): void {
    if (this.readbackInFlight) return;
    const now = performance.now();
    if (now - this.lastReadbackAtMs < this.readbackCooldownMs) return;
    this.readbackInFlight = true;
    this.lastReadbackAtMs = now;
    this.readbackCount++;

    void renderer
      .getArrayBufferAsync(this.countersFeedbackAttr)
      .then((buf) => {
        const c = new Uint32Array(buf);
        this.liveWaterCount = c[0] ?? 0;
        this.liveMagmaCount = c[1] ?? 0;
        this.liveSteamCount = c[2] ?? 0;
        this.livePeakPressureAtm = Math.max(0.2, (c[3] ?? 100) / 100.0);
        this.livePeakTempK = Math.max(200.0, (c[4] ?? 2900) / 10.0);
        this.liveTotalParticles = c[5] ?? 0;
        const hasSol = (c[6] ?? 0) > 0;
        const hasEro = (c[7] ?? 0) > 0;

        if (!hasSol && !hasEro) return;

        const stepBin = (this.worldHalf * 2) / Math.max(1, FEEDBACK_BIN_AXIS - 1);
        const sq = FEEDBACK_BIN_AXIS * FEEDBACK_BIN_AXIS;
        for (let bz = 0; bz < FEEDBACK_BIN_AXIS; bz++) {
          for (let by = 0; by < FEEDBACK_BIN_AXIS; by++) {
            for (let bx = 0; bx < FEEDBACK_BIN_AXIS; bx++) {
              if (this.pendingGeoEvents.length >= 24) break;
              const bIdx = bx + by * FEEDBACK_BIN_AXIS + bz * sq;
              const wx = -this.worldHalf + bx * stepBin;
              const wy = -this.worldHalf + by * stepBin;
              const wz = -this.worldHalf + bz * stepBin;
              const sCount = hasSol ? (c[FLUID_FEEDBACK_SOLIDIFY_OFFSET + bIdx] ?? 0) : 0;
              if (sCount >= 2) {
                this.pendingGeoEvents.push({
                  x: wx,
                  y: wy,
                  z: wz,
                  kind: 'solidify_basalt',
                  intensity: Math.min(2.5, sCount * 0.28),
                });
              }
              const eCount = hasEro ? (c[FLUID_FEEDBACK_EROSION_OFFSET + bIdx] ?? 0) : 0;
              if (eCount >= 4) {
                this.pendingGeoEvents.push({
                  x: wx,
                  y: wy,
                  z: wz,
                  kind: 'hydraulic_erode',
                  intensity: Math.min(1.6, eCount * 0.12),
                });
              }
            }
          }
        }
      })
      .catch(() => {
        // Ignore gracefully during resize/dispose
      })
      .finally(() => {
        this.readbackInFlight = false;
      });
  }

  public drainGeoFeedbackEvents(): GeoFeedbackEvent[] {
    if (this.pendingGeoEvents.length === 0) return [];
    const copy = this.pendingGeoEvents.slice();
    this.pendingGeoEvents.length = 0;
    return copy;
  }

  public getTelemetry(enabled: boolean): GpuMultiphaseFluidTelemetry {
    const vramBytes =
      this.posPhaseAttr.array.byteLength +
      this.velTempAttr.array.byteLength +
      this.thermoAttr.array.byteLength +
      this.gridAccumAttr.array.byteLength +
      this.gridVelTempAttr.array.byteLength +
      this.gridPressPhaseAttr.array.byteLength +
      this.countersFeedbackAttr.array.byteLength;
    return {
      enabled,
      active: enabled && this.gpuHealthy && this.particleMesh.visible,
      totalActiveParticles: this.liveTotalParticles,
      waterCount: this.liveWaterCount,
      magmaCount: this.liveMagmaCount,
      steamCount: this.liveSteamCount,
      peakPressureAtm: this.livePeakPressureAtm,
      peakTempK: this.livePeakTempK,
      lastDispatchMs: this.lastDispatchMs,
      vramBytes,
    };
  }

  public dispose(): void {
    this.smoothSphereGeo.dispose();
    this.polyGeo.dispose();
    this.particleMaterial.dispose();
    this.ssfrProxyMaterial.dispose();
  }
}
