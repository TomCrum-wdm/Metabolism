import {
  computeGravityVector,
  PlanetaryGravityParams,
  Vec3Like,
} from './gravity';
import {
  CORNER_OFFSETS,
  EDGE_TABLE,
  EDGE_VERTEX_PAIRS,
  TRI_TABLE,
} from './marchingCubesTables';
import { VoxelPlanet } from './voxelPlanet';
import {
  computeRayPointDistanceSq,
  computeTractorSpringForce,
  evaluateStretchedAnchorPoint,
  TractorForceParams,
  TractorForceResult,
  TractorRayPickResult,
} from './tractorBeam';
import {
  extractMarchingTetrahedraCube,
  extractSurfaceNetsRegion,
} from './isosurfaceAlgorithms';
import {
  computeBoilingPointK,
  evaluateArrheniusMagmaViscosity,
  evaluateMagmaBlackbodyColor,
  FluidPhase,
} from './gpuMultiphaseFluid';
import type { SmoothMeshAlgorithm } from './renderStyle';

export const MAX_FLUID_PARTICLES = 2200;
export { FluidPhase };

const WATER_CELLS = 48;
const WATER_N = WATER_CELLS + 1; // 49
const BASE_WATER_HALF = 18.0;

// Normalized SPH smoothing length (world h = 1.15 * (R0 / 13.0))
const HASH_TABLE_SIZE = 8192; // power of 2

export interface WaterMeshData {
  positions: Float32Array;
  normals: Float32Array;
  vertexCount: number;
  colors?: Float32Array;
}

export interface LiquidSurfaceOptions {
  mode?: 'hybrid_surface' | 'eulerian_mesh' | 'metaball';
  smoothAlgo?: SmoothMeshAlgorithm;
  smoothScale?: number;
  relaxation?: number;
  isoLevel?: number;
}

export interface LiquidSurfaceParticleSource {
  activeCount: number;
  px?: Float32Array;
  py?: Float32Array;
  pz?: Float32Array;
  phase?: Uint8Array;
  temperatureK?: Float32Array;
  posPhase?: Float32Array;
  velTemp?: Float32Array;
}

export interface FluidSnapshot {
  activeCount: number;
  positions: Float32Array;
  velocities: Float32Array;
  phases?: Uint8Array;
  temperaturesK?: Float32Array;
}

export interface ActiveFluidTractorField {
  anchorX: number;
  anchorY: number;
  anchorZ: number;
  targetX: number;
  targetY: number;
  targetZ: number;
  dragVelX: number;
  dragVelY: number;
  dragVelZ: number;
  radius: number;
  beamPower: number;
  stretchStrength?: number;
}

export interface FluidPhaseRunMask {
  runWater?: boolean;
  runMagma?: boolean;
  runSteam?: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export class FluidSim {
  public readonly maxParticles = MAX_FLUID_PARTICLES;
  public activeCount = 0;

  // Structure-of-Arrays (SoA) for cache-friendly, zero-GC physics
  public readonly px = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly py = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly pz = new Float32Array(MAX_FLUID_PARTICLES);

  public readonly vx = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly vy = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly vz = new Float32Array(MAX_FLUID_PARTICLES);

  public readonly fx = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly fy = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly fz = new Float32Array(MAX_FLUID_PARTICLES);

  public readonly rho = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly press = new Float32Array(MAX_FLUID_PARTICLES);

  // Multiphase Thermodynamic State (0=Water, 1=Magma, 2=Steam)
  public readonly phase = new Uint8Array(MAX_FLUID_PARTICLES);
  public readonly temperatureK = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly pressureAtm = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly particleVisc = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly ageSec = new Float32Array(MAX_FLUID_PARTICLES);

  public waterCount = 0;
  public magmaCount = 0;
  public steamCount = 0;
  public peakPressureAtm = 1.0;
  public peakTempK = 289.0;
  public readonly solidifiedSites: Array<{ x: number; y: number; z: number; tempK: number }> = [];
  public readonly erosionSites: Array<{ x: number; y: number; z: number; pressureAtm: number }> = [];

  // Spatial hash linked list arrays (zero allocation per step)
  private readonly head = new Int32Array(HASH_TABLE_SIZE);
  private readonly next = new Int32Array(MAX_FLUID_PARTICLES);

  // SPH kernel constants (h = 1.15m)
  private readonly h = 1.15;
  private readonly h2 = 1.15 * 1.15;
  private readonly poly6Coeff: number;
  private readonly spikyGradCoeff: number;
  private readonly viscLapCoeff: number;
  private readonly restDensity = 1.35;
  private readonly stiffness = 14.0;
  private readonly viscosity = 0.22;
  private readonly mass = 1.0;

  // Water Marching Cubes scalar field & multiphase weights
  private readonly waterField = new Float32Array(WATER_N * WATER_N * WATER_N);
  private readonly magmaWeightField = new Float32Array(WATER_N * WATER_N * WATER_N);
  private readonly magmaTempField = new Float32Array(WATER_N * WATER_N * WATER_N);
  private readonly cornerDensity = new Float32Array(8);
  private readonly cornerPos = new Float32Array(24);
  private readonly edgeVerts = new Float32Array(36);
  private readonly scratchPos = new Float32Array(220000 * 3);
  private readonly scratchNorm = new Float32Array(220000 * 3);
  private readonly scratchCol = new Float32Array(220000 * 3);

  // Splash & multiphase droplet buffer (fast Water + all active Magma/Steam particles)
  public readonly splashPositions = new Float32Array(MAX_FLUID_PARTICLES * 3);
  public readonly splashVelocities = new Float32Array(MAX_FLUID_PARTICLES * 3);
  public readonly splashColors = new Float32Array(MAX_FLUID_PARTICLES * 3);
  public readonly splashPhases = new Uint8Array(MAX_FLUID_PARTICLES);
  public splashCount = 0;

  // Dynamic water Marching Cubes bounds scaled to planet radius
  private currentWaterHalf = BASE_WATER_HALF;
  private currentWaterVoxel = (BASE_WATER_HALF * 2) / WATER_CELLS;

  // Tractor beam per-particle capture state (zero allocation)
  public readonly tractorFactor = new Float32Array(MAX_FLUID_PARTICLES);
  public readonly tractorStretchU = new Float32Array(MAX_FLUID_PARTICLES);
  public tractorCapturedCount = 0;
  public tractorTotalBeamForceN = 0;
  public tractorTotalGravityWeightN = 0;
  public tractorAvgLoadRatio = 0;
  public tractorPeakSpeedMs = 0;

  private readonly tempGrav: Vec3Like = { x: 0, y: 0, z: 0 };
  private readonly tempNormal: [number, number, number] = [0, 0, 0];
  private readonly tempStretchTarget: Vec3Like = { x: 0, y: 0, z: 0 };
  private readonly tempRayPick: TractorRayPickResult = { hit: false, t: 0, distSq: 0 };
  private readonly tempTractorParams: TractorForceParams = {
    planetRadius: 13.0,
    beamPower: 1.5,
    gravityCompFactor: 0.45,
    maxAccelG: 5.5,
    massKg: 1.0,
  };
  private readonly tempTractorResult: TractorForceResult = {
    fx: 0,
    fy: 0,
    fz: 0,
    beamForceN: 0,
    gravityWeightN: 0,
    localGravityMs2: 0,
    loadRatio: 0,
    saturated: false,
  };

  constructor() {
    const h = this.h;
    this.poly6Coeff = 315.0 / (64.0 * Math.PI * Math.pow(h, 9));
    this.spikyGradCoeff = -45.0 / (Math.PI * Math.pow(h, 6));
    this.viscLapCoeff = 45.0 / (Math.PI * Math.pow(h, 6));
  }

  public clear(): void {
    this.activeCount = 0;
    this.splashCount = 0;
    this.waterCount = 0;
    this.magmaCount = 0;
    this.steamCount = 0;
    this.peakPressureAtm = 1.0;
    this.peakTempK = 289.0;
    this.solidifiedSites.length = 0;
    this.erosionSites.length = 0;
    this.releaseTractorCapture();
  }

  public drainWithinRadius(cx: number, cy: number, cz: number, radius: number): number {
    const rSq = radius * radius;
    let removed = 0;
    let write = 0;
    for (let i = 0; i < this.activeCount; i++) {
      const dx = this.px[i] - cx;
      const dy = this.py[i] - cy;
      const dz = this.pz[i] - cz;
      if (dx * dx + dy * dy + dz * dz <= rSq) {
        removed++;
        continue;
      }
      if (write !== i) {
        this.px[write] = this.px[i];
        this.py[write] = this.py[i];
        this.pz[write] = this.pz[i];
        this.vx[write] = this.vx[i];
        this.vy[write] = this.vy[i];
        this.vz[write] = this.vz[i];
        this.rho[write] = this.rho[i];
        this.press[write] = this.press[i];
        this.phase[write] = this.phase[i];
        this.temperatureK[write] = this.temperatureK[i];
        this.pressureAtm[write] = this.pressureAtm[i];
        this.particleVisc[write] = this.particleVisc[i];
        this.ageSec[write] = this.ageSec[i];
        this.tractorFactor[write] = this.tractorFactor[i];
        this.tractorStretchU[write] = this.tractorStretchU[i];
      }
      write++;
    }
    this.activeCount = write;
    return removed;
  }

  public releaseTractorCapture(): void {
    this.tractorFactor.fill(0);
    this.tractorStretchU.fill(0);
    this.tractorCapturedCount = 0;
    this.tractorTotalBeamForceN = 0;
    this.tractorTotalGravityWeightN = 0;
    this.tractorAvgLoadRatio = 0;
    this.tractorPeakSpeedMs = 0;
  }

  public findClosestParticleToRay(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    maxRadius: number,
  ): { index: number; x: number; y: number; z: number; distSq: number; rayT: number } | null {
    const maxSq = maxRadius * maxRadius;
    let bestIdx = -1;
    let bestScore = Infinity;
    let bestDistSq = Infinity;
    let bestT = Infinity;
    for (let i = 0; i < this.activeCount; i++) {
      computeRayPointDistanceSq(
        ox,
        oy,
        oz,
        dx,
        dy,
        dz,
        this.px[i],
        this.py[i],
        this.pz[i],
        this.tempRayPick,
      );
      if (this.tempRayPick.distSq <= maxSq) {
        // Favor close lateral match and front-facing nearest surface
        const score = this.tempRayPick.distSq + this.tempRayPick.t * 0.015;
        if (score < bestScore) {
          bestScore = score;
          bestDistSq = this.tempRayPick.distSq;
          bestT = this.tempRayPick.t;
          bestIdx = i;
        }
      }
    }
    if (bestIdx === -1) return null;
    return {
      index: bestIdx,
      x: this.px[bestIdx],
      y: this.py[bestIdx],
      z: this.pz[bestIdx],
      distSq: bestDistSq,
      rayT: bestT,
    };
  }

  /**
   * Captures SPH particles within radius around (cx, cy, cz) and assigns coherent
   * tidal stretch fractions tractorStretchU in [0, 1] along stretchAxis so dragging
   * elongates water into continuous plumes instead of collapsing to a single dot.
   */
  public captureParticlesForTractor(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    stretchAxisX = 0,
    stretchAxisY = 1,
    stretchAxisZ = 0,
    maxCapture = 320,
  ): number {
    this.releaseTractorCapture();
    if (this.activeCount === 0 || radius <= 1e-6) return 0;

    const rSq = radius * radius;
    let count = 0;
    let minProj = Infinity;
    let maxProj = -Infinity;

    for (let i = 0; i < this.activeCount; i++) {
      const dx = this.px[i] - cx;
      const dy = this.py[i] - cy;
      const dz = this.pz[i] - cz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > rSq) continue;
      if (count >= maxCapture) break;
      const dist = Math.sqrt(dSq);
      const w = 0.55 + 0.45 * (1 - dist / radius);
      this.tractorFactor[i] = w;
      const proj = dx * stretchAxisX + dy * stretchAxisY + dz * stretchAxisZ;
      this.tractorStretchU[i] = proj;
      if (proj < minProj) minProj = proj;
      if (proj > maxProj) maxProj = proj;
      count++;
    }

    const span = maxProj - minProj;
    for (let i = 0; i < this.activeCount; i++) {
      if (this.tractorFactor[i] > 0) {
        if (span > 1e-4) {
          this.tractorStretchU[i] = clamp((this.tractorStretchU[i] - minProj) / span, 0, 1);
        } else {
          this.tractorStretchU[i] = 0.7;
        }
      }
    }

    this.tractorCapturedCount = count;
    return count;
  }

  /**
   * Entrains nearby uncaptured fluid particles along an active tractor drag path so
   * sweeping across a lake lifts a continuous tidal stream.
   */
  public entrainParticlesNearTractor(
    tx: number,
    ty: number,
    tz: number,
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    radius: number,
    maxCapture = 360,
  ): number {
    if (this.activeCount === 0 || this.tractorCapturedCount >= maxCapture) {
      return this.tractorCapturedCount;
    }
    const rSq = radius * radius;
    const sx = tx - anchorX;
    const sy = ty - anchorY;
    const sz = tz - anchorZ;
    const sLenSq = sx * sx + sy * sy + sz * sz;

    for (let i = 0; i < this.activeCount; i++) {
      if (this.tractorFactor[i] > 0) continue;
      const dx = this.px[i] - tx;
      const dy = this.py[i] - ty;
      const dz = this.pz[i] - tz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > rSq) continue;
      const dist = Math.sqrt(dSq);
      this.tractorFactor[i] = 0.5 + 0.5 * (1 - dist / radius);
      if (sLenSq > 1e-4) {
        const u = ((this.px[i] - anchorX) * sx + (this.py[i] - anchorY) * sy + (this.pz[i] - anchorZ) * sz) / sLenSq;
        this.tractorStretchU[i] = clamp(u, 0.15, 1.0);
      } else {
        this.tractorStretchU[i] = 0.85;
      }
      this.tractorCapturedCount++;
      if (this.tractorCapturedCount >= maxCapture) break;
    }
    return this.tractorCapturedCount;
  }

  public applyRadialImpulse(
    cx: number,
    cy: number,
    cz: number,
    radius: number,
    impulseVel: number,
    upwardLift = 0,
  ): number {
    const rSq = radius * radius;
    let affected = 0;
    for (let i = 0; i < this.activeCount; i++) {
      const dx = this.px[i] - cx;
      const dy = this.py[i] - cy;
      const dz = this.pz[i] - cz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > rSq) continue;
      const dist = Math.sqrt(dSq);
      const falloff = 1 - dist / Math.max(radius, 1e-4);
      const invD = dist > 1e-4 ? 1 / dist : 0;
      this.vx[i] += dx * invD * impulseVel * falloff;
      this.vy[i] += dy * invD * impulseVel * falloff;
      this.vz[i] += dz * invD * impulseVel * falloff;
      if (upwardLift !== 0) {
        const pr = Math.hypot(this.px[i], this.py[i], this.pz[i]) || 1;
        this.vx[i] += (this.px[i] / pr) * upwardLift * falloff;
        this.vy[i] += (this.py[i] / pr) * upwardLift * falloff;
        this.vz[i] += (this.pz[i] / pr) * upwardLift * falloff;
      }
      affected++;
    }
    return affected;
  }

  public applySwirlVortex(
    cx: number,
    cy: number,
    cz: number,
    ax: number,
    ay: number,
    az: number,
    radius: number,
    swirlVel: number,
    liftVel: number,
  ): number {
    const rSq = radius * radius;
    let affected = 0;
    for (let i = 0; i < this.activeCount; i++) {
      const dx = this.px[i] - cx;
      const dy = this.py[i] - cy;
      const dz = this.pz[i] - cz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > rSq) continue;
      const dist = Math.sqrt(dSq);
      const falloff = 1 - dist / Math.max(radius, 1e-4);
      // Tangent swirl = axis x offset
      const sx = ay * dz - az * dy;
      const sy = az * dx - ax * dz;
      const sz = ax * dy - ay * dx;
      const sLen = Math.hypot(sx, sy, sz) || 1;
      // Gently pull inward + spin + lift skyward
      const invD = dist > 1e-4 ? 1 / dist : 0;
      this.vx[i] += ((sx / sLen) * swirlVel + ax * liftVel - dx * invD * swirlVel * 0.25) * falloff;
      this.vy[i] += ((sy / sLen) * swirlVel + ay * liftVel - dy * invD * swirlVel * 0.25) * falloff;
      this.vz[i] += ((sz / sLen) * swirlVel + az * liftVel - dz * invD * swirlVel * 0.25) * falloff;
      affected++;
    }
    return affected;
  }

  public spawnMultiphaseParticle(
    x: number,
    y: number,
    z: number,
    vx = 0,
    vy = 0,
    vz = 0,
    phase: FluidPhase = FluidPhase.Water,
    tempK?: number,
  ): boolean {
    if (this.activeCount >= MAX_FLUID_PARTICLES) return false;
    const i = this.activeCount++;
    const resolvedT =
      tempK ??
      (phase === FluidPhase.Magma ? 1450 : phase === FluidPhase.Steam ? 425 : 289);
    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.vx[i] = vx;
    this.vy[i] = vy;
    this.vz[i] = vz;
    this.rho[i] = phase === FluidPhase.Magma ? this.restDensity * 1.9 : phase === FluidPhase.Steam ? this.restDensity * 0.35 : this.restDensity;
    this.press[i] = 0;
    this.phase[i] = phase;
    this.temperatureK[i] = resolvedT;
    this.pressureAtm[i] = 1.0;
    this.particleVisc[i] =
      phase === FluidPhase.Magma
        ? evaluateArrheniusMagmaViscosity(resolvedT)
        : phase === FluidPhase.Steam
          ? 0.04
          : this.viscosity;
    this.ageSec[i] = 0;
    this.tractorFactor[i] = 0;
    this.tractorStretchU[i] = 0;
    return true;
  }

  public spawnParticle(
    x: number,
    y: number,
    z: number,
    vx = 0,
    vy = 0,
    vz = 0,
  ): boolean {
    return this.spawnMultiphaseParticle(x, y, z, vx, vy, vz, FluidPhase.Water, 289);
  }

  /**
   * Seeds natural crater lakes inside the planet's carved basins so fluid exists at spawn.
   */
  public seedInitialLakes(planet: VoxelPlanet): void {
    this.clear();
    const fill = planet.seedConfig.waterFill;
    if (fill <= 0.02) return;

    const basins = planet.lakeBasinCenters;
    if (basins.length === 0) return;

    const targets = [200, 150, 130, 110, 100];
    let seed = (planet.seedConfig.seed ^ 918273) >>> 0;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const radScale = planet.baseRadius / 13.0;
    const qualifying = basins.filter(([bx, by, bz]) => {
      const bLen = Math.hypot(bx, by, bz) || 1;
      const rCenter = planet.findSurfaceRadiusAlongRay(bx / bLen, by / bLen, bz / bLen);
      return rCenter <= planet.baseRadius + 0.15 * radScale;
    });
    const activeBasins = qualifying.length > 0 ? qualifying : basins.slice(0, 3);
    const totalTarget = Math.min(MAX_FLUID_PARTICLES - 200, Math.round(690 * fill));
    const perBasin = Math.max(90, Math.round(totalTarget / Math.max(1, activeBasins.length)));

    for (let b = 0; b < activeBasins.length; b++) {
      const [bx, by, bz] = activeBasins[b];
      const bLen = Math.hypot(bx, by, bz) || 1;
      const nx = bx / bLen;
      const ny = by / bLen;
      const nz = bz / bLen;
      const centerSurfR = planet.findSurfaceRadiusAlongRay(nx, ny, nz);

      // Tangent vectors around basin normal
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
        const rad = Math.sqrt(rand()) * 2.1 * radScale;
        const dx = nx + (tx * Math.cos(ang) + ux * Math.sin(ang)) * (rad / planet.baseRadius);
        const dy = ny + (ty * Math.cos(ang) + uy * Math.sin(ang)) * (rad / planet.baseRadius);
        const dz = nz + (tz * Math.cos(ang) + uz * Math.sin(ang)) * (rad / planet.baseRadius);
        const dLen = Math.hypot(dx, dy, dz) || 1;
        const rSurf = planet.findSurfaceRadiusAlongRay(
          dx / dLen,
          dy / dLen,
          dz / dLen,
        );
        if (rSurf > centerSurfR + 0.85 * radScale && attempts < perBasin * 2) {
          continue;
        }
        const spawnR = rSurf + (0.12 + rand() * 0.22) * radScale;
        this.spawnParticle(
          (dx / dLen) * spawnR,
          (dy / dLen) * spawnR,
          (dz / dLen) * spawnR,
          0,
          0,
          0,
        );
        placed++;
      }
    }

    // Pre-settle lakes into hydrostatic equilibrium inside crater basins
    const settleParams: PlanetaryGravityParams = {
      referenceRadius: planet.baseRadius,
      surfaceGravity: 9.81,
    };
    for (let s = 0; s < 48; s++) {
      this.step(1 / 60, planet, settleParams, 2);
    }
    // Damp residual settling velocity so lakes begin serene
    for (let i = 0; i < this.activeCount; i++) {
      this.vx[i] *= 0.05;
      this.vy[i] *= 0.05;
      this.vz[i] *= 0.05;
    }
  }

  /**
   * Non-blocking time-sliced version of seedInitialLakes for responsive progress bars.
   */
  public async seedInitialLakesAsync(
    planet: VoxelPlanet,
    onProgress?: (fraction: number, detail: string) => void,
    shouldAbort?: () => boolean,
    options?: { skipCpuSettle?: boolean },
  ): Promise<boolean> {
    this.clear();
    const fill = planet.seedConfig.waterFill;
    if (fill <= 0.02) {
      onProgress?.(1, '无水体生成');
      return true;
    }

    const basins = planet.lakeBasinCenters;
    if (basins.length === 0) {
      onProgress?.(1, '未检测到洼地');
      return true;
    }

    const targets = [200, 150, 130, 110, 100];
    let seed = (planet.seedConfig.seed ^ 918273) >>> 0;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const radScale = planet.baseRadius / 13.0;
    const qualifying = basins.filter(([bx, by, bz]) => {
      const bLen = Math.hypot(bx, by, bz) || 1;
      const rCenter = planet.findSurfaceRadiusAlongRay(bx / bLen, by / bLen, bz / bLen);
      return rCenter <= planet.baseRadius + 0.15 * radScale;
    });
    const activeBasins = qualifying.length > 0 ? qualifying : basins.slice(0, 3);
    const totalTarget = Math.min(MAX_FLUID_PARTICLES - 200, Math.round(690 * fill));
    const perBasin = Math.max(90, Math.round(totalTarget / Math.max(1, activeBasins.length)));

    for (let b = 0; b < activeBasins.length; b++) {
      const [bx, by, bz] = activeBasins[b];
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
        const rad = Math.sqrt(rand()) * 2.1 * radScale;
        const dx = nx + (tx * Math.cos(ang) + ux * Math.sin(ang)) * (rad / planet.baseRadius);
        const dy = ny + (ty * Math.cos(ang) + uy * Math.sin(ang)) * (rad / planet.baseRadius);
        const dz = nz + (tz * Math.cos(ang) + uz * Math.sin(ang)) * (rad / planet.baseRadius);
        const dLen = Math.hypot(dx, dy, dz) || 1;
        const rSurf = planet.findSurfaceRadiusAlongRay(
          dx / dLen,
          dy / dLen,
          dz / dLen,
        );
        if (rSurf > centerSurfR + 0.85 * radScale && attempts < perBasin * 2) {
          continue;
        }
        const spawnR = rSurf + (0.12 + rand() * 0.22) * radScale;
        this.spawnParticle(
          (dx / dLen) * spawnR,
          (dy / dLen) * spawnR,
          (dz / dLen) * spawnR,
          0,
          0,
          0,
        );
        placed++;
      }
    }

    if (options?.skipCpuSettle) {
      onProgress?.(1, 'GPU 流体蓄水池初始化就绪');
      return true;
    }

    const settleParams: PlanetaryGravityParams = {
      referenceRadius: planet.baseRadius,
      surfaceGravity: 9.81,
    };
    const totalSteps = 48;
    let sliceStart = performance.now();

    for (let s = 0; s < totalSteps; s++) {
      if (shouldAbort?.()) return false;
      this.step(1 / 60, planet, settleParams, 2);

      if (performance.now() - sliceStart >= 8 || s === totalSteps - 1) {
        onProgress?.(
          (s + 1) / totalSteps,
          `SPH 流体静水压平衡 ${s + 1}/${totalSteps}`,
        );
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (shouldAbort?.()) return false;
        sliceStart = performance.now();
      }
    }

    for (let i = 0; i < this.activeCount; i++) {
      this.vx[i] *= 0.05;
      this.vy[i] *= 0.05;
      this.vz[i] *= 0.05;
    }
    return true;
  }

  public exportState(): FluidSnapshot {
    const n = this.activeCount;
    const n3 = n * 3;
    const positions = new Float32Array(n3);
    const velocities = new Float32Array(n3);
    const phases = new Uint8Array(n);
    const temperaturesK = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      positions[i3] = this.px[i];
      positions[i3 + 1] = this.py[i];
      positions[i3 + 2] = this.pz[i];
      velocities[i3] = this.vx[i];
      velocities[i3 + 1] = this.vy[i];
      velocities[i3 + 2] = this.vz[i];
      phases[i] = this.phase[i];
      temperaturesK[i] = this.temperatureK[i];
    }
    return {
      activeCount: n,
      positions,
      velocities,
      phases,
      temperaturesK,
    };
  }

  public importState(snap: FluidSnapshot): void {
    this.clear();
    const n = Math.min(snap.activeCount, MAX_FLUID_PARTICLES);
    for (let i = 0; i < n; i++) {
      const i3 = i * 3;
      const ph = snap.phases ? (snap.phases[i] as FluidPhase) : FluidPhase.Water;
      const tK = snap.temperaturesK ? snap.temperaturesK[i] : undefined;
      this.spawnMultiphaseParticle(
        snap.positions[i3] ?? 0,
        snap.positions[i3 + 1] ?? 0,
        snap.positions[i3 + 2] ?? 0,
        snap.velocities[i3] ?? 0,
        snap.velocities[i3 + 1] ?? 0,
        snap.velocities[i3 + 2] ?? 0,
        ph,
        tK,
      );
    }
  }

  /**
   * Adjusts active SPH water particle count cleanly toward `targetCount` for dynamic
   * Director waterVolume keyframing (expanding lakes/oceans via atmospheric rainfall or draining).
   * Returns true if particle count changed so water mesh can be rebuilt.
   */
  public setTargetParticleCount(
    planet: VoxelPlanet,
    targetCountRaw: number,
    seedHint = 1,
  ): boolean {
    const targetCount = Math.max(0, Math.min(MAX_FLUID_PARTICLES, Math.round(targetCountRaw)));
    if (targetCount === this.activeCount) return false;

    if (targetCount < this.activeCount) {
      this.activeCount = targetCount;
      if (this.tractorCapturedCount > 0) {
        let cap = 0;
        for (let i = 0; i < this.activeCount; i++) {
          if (this.tractorFactor[i] > 0) cap++;
        }
        this.tractorCapturedCount = cap;
      }
      return true;
    }

    const toAdd = targetCount - this.activeCount;
    const basins = planet.lakeBasinCenters;
    const radScale = Math.max(planet.baseRadius / 13.0, 0.01);
    let seed = ((planet.seedConfig.seed ^ (seedHint * 2654435761)) >>> 0) || 1337;
    const rand = () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let k = 0; k < toAdd; k++) {
      let nx = 0;
      let ny = 1;
      let nz = 0;
      if (basins.length > 0 && k % 3 !== 2) {
        const [bx, by, bz] = basins[k % basins.length];
        const bLen = Math.hypot(bx, by, bz) || 1;
        const bnx = bx / bLen;
        const bny = by / bLen;
        const bnz = bz / bLen;
        const ax = Math.abs(bny) < 0.9 ? 0 : 1;
        const ay = Math.abs(bny) < 0.9 ? 1 : 0;
        let tx = ay * bnz;
        let ty = -ax * bnz;
        let tz = ax * bny - ay * bnx;
        const tLen = Math.hypot(tx, ty, tz) || 1;
        tx /= tLen;
        ty /= tLen;
        tz /= tLen;
        const ux = bny * tz - bnz * ty;
        const uy = bnz * tx - bnx * tz;
        const uz = bnx * ty - bny * tx;

        const ang = rand() * Math.PI * 2;
        const spread = (1.6 + rand() * 3.4) * radScale;
        const dx = bnx + (tx * Math.cos(ang) + ux * Math.sin(ang)) * (spread / planet.baseRadius);
        const dy = bny + (ty * Math.cos(ang) + uy * Math.sin(ang)) * (spread / planet.baseRadius);
        const dz = bnz + (tz * Math.cos(ang) + uz * Math.sin(ang)) * (spread / planet.baseRadius);
        const dLen = Math.hypot(dx, dy, dz) || 1;
        nx = dx / dLen;
        ny = dy / dLen;
        nz = dz / dLen;
      } else {
        const u = rand() * 2 - 1;
        const phi = rand() * Math.PI * 2;
        const s = Math.sqrt(Math.max(0, 1 - u * u));
        nx = s * Math.cos(phi);
        ny = u;
        nz = s * Math.sin(phi);
      }
      const rSurf = planet.findSurfaceRadiusAlongRay(nx, ny, nz);
      const spawnR = rSurf + (0.14 + rand() * 0.25) * radScale;
      this.spawnParticle(nx * spawnR, ny * spawnR, nz * spawnR, 0, 0, 0);
    }

    const settleParams: PlanetaryGravityParams = {
      referenceRadius: planet.baseRadius,
      surfaceGravity: 9.81,
    };
    const settleSteps = toAdd > 80 ? 6 : 2;
    for (let s = 0; s < settleSteps; s++) {
      this.step(1 / 60, planet, settleParams, 1);
    }
    return true;
  }

  public emitMultiphaseStream(
    wx: number,
    wy: number,
    wz: number,
    nx: number,
    ny: number,
    nz: number,
    phase: FluidPhase,
    count: number,
    spreadRadius: number,
    scale = 1.0,
    speed = 1.5,
    tempK?: number,
  ): number {
    const safeScale = Math.max(scale, 0.01);
    const velJitter = 1.0 * Math.sqrt(safeScale) * Math.max(0.25, speed);
    const normalOffset = (phase === FluidPhase.Magma ? 0.55 : 0.8) * safeScale;
    const resolvedT =
      tempK ?? (phase === FluidPhase.Magma ? 1450 : phase === FluidPhase.Steam ? 425 : 289);
    let spawned = 0;
    for (let k = 0; k < count; k++) {
      const jx = (Math.random() - 0.5) * spreadRadius * 0.85;
      const jy = (Math.random() - 0.5) * spreadRadius * 0.85;
      const jz = (Math.random() - 0.5) * spreadRadius * 0.85;
      const px = wx + nx * normalOffset + jx;
      const py = wy + ny * normalOffset + jy;
      const pz = wz + nz * normalOffset + jz;
      const vx = nx * velJitter * 0.7 + (Math.random() - 0.5) * velJitter;
      const vy = ny * velJitter * 0.7 + (Math.random() - 0.5) * velJitter;
      const vz = nz * velJitter * 0.7 + (Math.random() - 0.5) * velJitter;
      if (this.activeCount >= MAX_FLUID_PARTICLES) {
        const idx = Math.floor(Math.random() * Math.min(240, MAX_FLUID_PARTICLES));
        this.px[idx] = px;
        this.py[idx] = py;
        this.pz[idx] = pz;
        this.vx[idx] = vx;
        this.vy[idx] = vy;
        this.vz[idx] = vz;
        this.phase[idx] = phase;
        this.temperatureK[idx] = resolvedT;
        this.ageSec[idx] = 0;
        spawned++;
        continue;
      }
      if (this.spawnMultiphaseParticle(px, py, pz, vx, vy, vz, phase, resolvedT)) {
        spawned++;
      }
    }
    return spawned;
  }

  /**
   * Emits a stream of water particles from a brush location (with slight radial jitter).
   */
  public emitStream(
    wx: number,
    wy: number,
    wz: number,
    nx: number,
    ny: number,
    nz: number,
    count: number,
    spreadRadius: number,
    scale = 1.0,
  ): number {
    return this.emitMultiphaseStream(
      wx,
      wy,
      wz,
      nx,
      ny,
      nz,
      FluidPhase.Water,
      count,
      spreadRadius,
      scale,
      1.0,
      289,
    );
  }

  private hashCell(cx: number, cy: number, cz: number): number {
    const h =
      (Math.imul(cx, 73856093) ^
        Math.imul(cy, 19349663) ^
        Math.imul(cz, 83492791)) &
      (HASH_TABLE_SIZE - 1);
    return h;
  }

  /**
   * Advances physics-based SPH fluid simulation by dt seconds (substepped for stability).
   */
  public step(
    dt: number,
    planet: VoxelPlanet,
    gravityParams: PlanetaryGravityParams,
    substeps = 2,
    tractorField?: ActiveFluidTractorField | null,
    phaseMask?: FluidPhaseRunMask,
  ): void {
    const n = this.activeCount;
    if (n === 0) {
      this.splashCount = 0;
      this.tractorTotalBeamForceN = 0;
      this.tractorTotalGravityWeightN = 0;
      this.tractorAvgLoadRatio = 0;
      this.tractorPeakSpeedMs = 0;
      return;
    }

    const runWater = phaseMask?.runWater ?? true;
    const runMagma = phaseMask?.runMagma ?? true;
    const runSteam = phaseMask?.runSteam ?? true;
    if (!runWater && !runMagma && !runSteam) {
      return;
    }
    const isPhaseActive = (ph: number): boolean =>
      ph === FluidPhase.Water ? runWater : ph === FluidPhase.Magma ? runMagma : runSteam;

    const clampedDt = Math.min(dt, 0.04);
    const hStep = clampedDt / substeps;
    const h = this.h;
    const h2 = this.h2;

    const scale = Math.max(planet.baseRadius / 13.0, 0.005);
    const invScale = 1 / scale;
    const sqrtScale = Math.sqrt(scale);
    const hashCell = h * scale;
    const invHash = 1 / hashCell;

    const hasTractor = Boolean(tractorField && this.tractorCapturedCount > 0);
    if (hasTractor && tractorField) {
      this.tempTractorParams.planetRadius = planet.baseRadius;
      this.tempTractorParams.beamPower = tractorField.beamPower;
      this.tempTractorParams.gravityCompFactor = 0.44;
      this.tempTractorParams.maxAccelG = 5.6;
      this.tempTractorParams.massKg = 1.0;
    }

    let sumForceN = 0;
    let sumWeightN = 0;
    let sumLoadRatio = 0;
    let capturedTelemetrySamples = 0;

    for (let sub = 0; sub < substeps; sub++) {
      // 1. Rebuild spatial hash grid
      this.head.fill(-1);
      for (let i = 0; i < n; i++) {
        const cx = Math.floor(this.px[i] * invHash);
        const cy = Math.floor(this.py[i] * invHash);
        const cz = Math.floor(this.pz[i] * invHash);
        const bucket = this.hashCell(cx, cy, cz);
        this.next[i] = this.head[bucket];
        this.head[bucket] = i;
      }

      // 2. Compute SPH density & pressure in scale-normalized coordinates (Poly6 kernel)
      for (let i = 0; i < n; i++) {
        const xi = this.px[i];
        const yi = this.py[i];
        const zi = this.pz[i];
        const cx = Math.floor(xi * invHash);
        const cy = Math.floor(yi * invHash);
        const cz = Math.floor(zi * invHash);

        let density = this.mass * this.poly6Coeff * Math.pow(h2, 3);

        for (let dz = -1; dz <= 1; dz++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const bucket = this.hashCell(cx + dx, cy + dy, cz + dz);
              let j = this.head[bucket];
              while (j !== -1) {
                if (j !== i) {
                  const rx = (xi - this.px[j]) * invScale;
                  const ry = (yi - this.py[j]) * invScale;
                  const rz = (zi - this.pz[j]) * invScale;
                  const r2 = rx * rx + ry * ry + rz * rz;
                  if (r2 < h2) {
                    const diff = h2 - r2;
                    density += this.mass * this.poly6Coeff * diff * diff * diff;
                  }
                }
                j = this.next[j];
              }
            }
          }
        }

        this.rho[i] = density;
        const ph = this.phase[i];
        const tK = this.temperatureK[i] || 289;
        const phaseRest =
          ph === FluidPhase.Magma
            ? this.restDensity * 1.75
            : ph === FluidPhase.Steam
              ? this.restDensity * 0.25
              : this.restDensity;
        const phaseStiff =
          ph === FluidPhase.Magma
            ? this.stiffness * 2.1
            : ph === FluidPhase.Steam
              ? this.stiffness * 1.45
              : this.stiffness;
        const steamThermBoost =
          ph === FluidPhase.Steam ? Math.max(0, (tK - 365) * 0.08) : 0;
        const pSph = Math.max(0, phaseStiff * (density - phaseRest) + steamThermBoost);
        this.press[i] = pSph;
        this.pressureAtm[i] =
          1.0 + pSph * 0.42 + (ph === FluidPhase.Magma ? Math.max(0, tK - 950) * 0.03 : 0);
        this.particleVisc[i] =
          ph === FluidPhase.Magma
            ? evaluateArrheniusMagmaViscosity(tK)
            : ph === FluidPhase.Steam
              ? 0.03
              : this.viscosity;
      }

      // 3. Compute pressure gradient, viscosity, thermal conduction & Newtonian radial gravity
      for (let i = 0; i < n; i++) {
        if (!isPhaseActive(this.phase[i])) continue;
        const xi = this.px[i];
        const yi = this.py[i];
        const zi = this.pz[i];
        const vxi = this.vx[i];
        const vyi = this.vy[i];
        const vzi = this.vz[i];
        const rhoi = Math.max(this.rho[i], 0.25);
        const pi = this.press[i];
        const visci = this.particleVisc[i] || this.viscosity;
        const ti = this.temperatureK[i] || 289;

        const cx = Math.floor(xi * invHash);
        const cy = Math.floor(yi * invHash);
        const cz = Math.floor(zi * invHash);

        let fpx = 0;
        let fpy = 0;
        let fpz = 0;
        let dTempSum = 0;
        let neighCount = 0;

        for (let dz = -1; dz <= 1; dz++) {
          for (let dy = -1; dy <= 1; dy++) {
            for (let dx = -1; dx <= 1; dx++) {
              const bucket = this.hashCell(cx + dx, cy + dy, cz + dz);
              let j = this.head[bucket];
              while (j !== -1) {
                if (j !== i) {
                  const rx = (xi - this.px[j]) * invScale;
                  const ry = (yi - this.py[j]) * invScale;
                  const rz = (zi - this.pz[j]) * invScale;
                  const r2 = rx * rx + ry * ry + rz * rz;
                  if (r2 < h2 && r2 > 1e-8) {
                    const r = Math.sqrt(r2);
                    const hr = h - r;
                    const rhoj = Math.max(this.rho[j], 0.25);

                    const pScalar =
                      (-this.mass *
                        ((pi + this.press[j]) / (2.0 * rhoj)) *
                        this.spikyGradCoeff *
                        hr *
                        hr) /
                      r;
                    fpx += rx * pScalar;
                    fpy += ry * pScalar;
                    fpz += rz * pScalar;

                    const viscEff = Math.min(2.6, 0.5 * (visci + (this.particleVisc[j] || this.viscosity)));
                    const vScalar =
                      (viscEff * this.mass * this.viscLapCoeff * hr) / rhoj;
                    fpx += (this.vx[j] - vxi) * invScale * vScalar;
                    fpy += (this.vy[j] - vyi) * invScale * vScalar;
                    fpz += (this.vz[j] - vzi) * invScale * vScalar;

                    dTempSum += (this.temperatureK[j] || 289) - ti;
                    neighCount++;
                  }
                }
                j = this.next[j];
              }
            }
          }
        }

        // Radial Newtonian gravity at particle position + Steam buoyancy
        computeGravityVector(xi, yi, zi, gravityParams, this.tempGrav);
        const ph = this.phase[i];
        const buoyMul =
          ph === FluidPhase.Steam
            ? -0.68 - clamp((ti - 365) / 420, 0, 1.1)
            : 1.0;
        let accX = (fpx / rhoi) * scale + this.tempGrav.x * buoyMul;
        let accY = (fpy / rhoi) * scale + this.tempGrav.y * buoyMul;
        let accZ = (fpz / rhoi) * scale + this.tempGrav.z * buoyMul;

        if (sub === substeps - 1 && neighCount > 0) {
          this.temperatureK[i] = clamp(ti + (dTempSum / neighCount) * clamp(clampedDt * 2.2, 0.02, 0.45), 180, 2600);
        }

        if (hasTractor && tractorField && this.tractorFactor[i] > 0) {
          evaluateStretchedAnchorPoint(
            tractorField.anchorX,
            tractorField.anchorY,
            tractorField.anchorZ,
            tractorField.targetX,
            tractorField.targetY,
            tractorField.targetZ,
            this.tractorStretchU[i],
            tractorField.stretchStrength ?? 0.68,
            this.tempStretchTarget,
          );
          computeTractorSpringForce(
            xi,
            yi,
            zi,
            vxi,
            vyi,
            vzi,
            this.tempStretchTarget.x,
            this.tempStretchTarget.y,
            this.tempStretchTarget.z,
            tractorField.dragVelX,
            tractorField.dragVelY,
            tractorField.dragVelZ,
            gravityParams,
            this.tempTractorParams,
            this.tractorFactor[i],
            this.tempTractorResult,
          );
          accX += this.tempTractorResult.fx;
          accY += this.tempTractorResult.fy;
          accZ += this.tempTractorResult.fz;

          if (sub === substeps - 1) {
            sumForceN += this.tempTractorResult.beamForceN;
            sumWeightN += this.tempTractorResult.gravityWeightN;
            sumLoadRatio += this.tempTractorResult.loadRatio;
            capturedTelemetrySamples++;
          }
        }

        this.fx[i] = accX;
        this.fy[i] = accY;
        this.fz[i] = accZ;
      }

      // 4. Integrate velocity & position, then collide with live Marching Cubes terrain SDF
      const maxSpeed = (hasTractor ? 28.0 : 16.0) * sqrtScale;
      const boundaryR = (hasTractor ? 24.0 : 18.2) * scale;
      const particleMargin = 0.24 * scale;
      for (let i = 0; i < n; i++) {
        const ph = this.phase[i];
        if (!isPhaseActive(ph)) continue;
        let nvx = this.vx[i] + this.fx[i] * hStep;
        let nvy = this.vy[i] + this.fy[i] * hStep;
        let nvz = this.vz[i] + this.fz[i] * hStep;

        if (ph === FluidPhase.Magma) {
          const damp = Math.exp(-Math.min(8.0, (this.particleVisc[i] || 0.35) * 0.45) * hStep);
          nvx *= damp;
          nvy *= damp;
          nvz *= damp;
        }

        const spd = Math.hypot(nvx, nvy, nvz);
        if (spd > maxSpeed) {
          const s = maxSpeed / spd;
          nvx *= s;
          nvy *= s;
          nvz *= s;
        }

        let npx = this.px[i] + nvx * hStep;
        let npy = this.py[i] + nvy * hStep;
        let npz = this.pz[i] + nvz * hStep;

        const r = Math.hypot(npx, npy, npz);
        if (r > boundaryR) {
          const s = boundaryR / r;
          npx *= s;
          npy *= s;
          npz *= s;
          nvx *= 0.6;
          nvy *= 0.6;
          nvz *= 0.6;
          if (ph === FluidPhase.Steam) {
            this.phase[i] = FluidPhase.Water;
            this.temperatureK[i] = 285;
          }
        }

        const d = planet.sampleDensityAndNormal(npx, npy, npz, this.tempNormal, true);
        if (d > -particleMargin) {
          const penetration = d + particleMargin;
          const nx = this.tempNormal[0];
          const ny = this.tempNormal[1];
          const nz = this.tempNormal[2];

          npx += nx * penetration;
          npy += ny * penetration;
          npz += nz * penetration;

          const vn = nvx * nx + nvy * ny + nvz * nz;
          if (vn < 0) {
            const restitution = ph === FluidPhase.Magma ? 0.04 : 0.12;
            nvx -= (1 + restitution) * vn * nx;
            nvy -= (1 + restitution) * vn * ny;
            nvz -= (1 + restitution) * vn * nz;
            const slip = ph === FluidPhase.Magma ? 0.86 : 0.965;
            nvx *= slip;
            nvy *= slip;
            nvz *= slip;
          }

          if (
            sub === substeps - 1 &&
            ph === FluidPhase.Water &&
            (this.pressureAtm[i] > 18.0 || spd > 3.6 * sqrtScale) &&
            this.erosionSites.length < 16
          ) {
            this.erosionSites.push({
              x: npx,
              y: npy,
              z: npz,
              pressureAtm: this.pressureAtm[i],
            });
          }
        }

        this.px[i] = npx;
        this.py[i] = npy;
        this.pz[i] = npz;
        this.vx[i] = nvx * 0.996;
        this.vy[i] = nvy * 0.996;
        this.vz[i] = nvz * 0.996;
      }
    }

    // Thermodynamics relaxation, Clausius-Clapeyron boiling/condensation & magma solidification
    let writeIdx = 0;
    let wCnt = 0;
    let mCnt = 0;
    let stCnt = 0;
    let maxP = 1.0;
    let maxT = 289.0;

    for (let i = 0; i < n; i++) {
      let ph = this.phase[i] as FluidPhase;
      let tK = this.temperatureK[i] || 289;
      const pAtm = Math.max(0.2, this.pressureAtm[i] || 1.0);

      if (isPhaseActive(ph)) {
        this.ageSec[i] += clampedDt;
        const tBoil = computeBoilingPointK(pAtm);

        // Ambient thermal relaxation
        const coolKPerSec = ph === FluidPhase.Magma ? 65.0 : ph === FluidPhase.Steam ? 14.0 : 4.5;
        tK = clamp(tK + (290 - tK) * clamp((coolKPerSec * clampedDt) / 900, 0, 0.25), 180, 2600);

        if (ph === FluidPhase.Water && runSteam && tK >= tBoil) {
          ph = FluidPhase.Steam;
          const pr = Math.hypot(this.px[i], this.py[i], this.pz[i]) || 1;
          this.vx[i] += (this.px[i] / pr) * 2.8 * sqrtScale;
          this.vy[i] += (this.py[i] / pr) * 2.8 * sqrtScale;
          this.vz[i] += (this.pz[i] / pr) * 2.8 * sqrtScale;
        } else if (ph === FluidPhase.Steam && runWater && (tK < tBoil - 10 || this.ageSec[i] > 10.5)) {
          ph = FluidPhase.Water;
          this.ageSec[i] = 0;
        }

        if (
          ph === FluidPhase.Magma &&
          tK < 910 &&
          this.ageSec[i] > 1.2 &&
          this.solidifiedSites.length < 24
        ) {
          this.solidifiedSites.push({
            x: this.px[i],
            y: this.py[i],
            z: this.pz[i],
            tempK: tK,
          });
          continue; // solidified into basalt crust
        }
      }

      this.phase[i] = ph;
      this.temperatureK[i] = tK;
      if (ph === FluidPhase.Water) wCnt++;
      else if (ph === FluidPhase.Magma) mCnt++;
      else stCnt++;
      if (pAtm > maxP) maxP = pAtm;
      if (tK > maxT) maxT = tK;

      if (writeIdx !== i) {
        this.px[writeIdx] = this.px[i];
        this.py[writeIdx] = this.py[i];
        this.pz[writeIdx] = this.pz[i];
        this.vx[writeIdx] = this.vx[i];
        this.vy[writeIdx] = this.vy[i];
        this.vz[writeIdx] = this.vz[i];
        this.rho[writeIdx] = this.rho[i];
        this.press[writeIdx] = this.press[i];
        this.phase[writeIdx] = this.phase[i];
        this.temperatureK[writeIdx] = this.temperatureK[i];
        this.pressureAtm[writeIdx] = this.pressureAtm[i];
        this.particleVisc[writeIdx] = this.particleVisc[i];
        this.ageSec[writeIdx] = this.ageSec[i];
        this.tractorFactor[writeIdx] = this.tractorFactor[i];
        this.tractorStretchU[writeIdx] = this.tractorStretchU[i];
      }
      writeIdx++;
    }
    this.activeCount = writeIdx;
    if (this.tractorCapturedCount > 0 && writeIdx < n) {
      let cap = 0;
      for (let i = 0; i < writeIdx; i++) {
        if (this.tractorFactor[i] > 0) cap++;
      }
      this.tractorCapturedCount = cap;
    }
    this.waterCount = wCnt;
    this.magmaCount = mCnt;
    this.steamCount = stCnt;
    this.peakPressureAtm = maxP;
    this.peakTempK = maxT;

    if (hasTractor && capturedTelemetrySamples > 0) {
      this.tractorTotalBeamForceN = sumForceN;
      this.tractorTotalGravityWeightN = sumWeightN;
      this.tractorAvgLoadRatio = sumLoadRatio / capturedTelemetrySamples;
    } else {
      this.tractorTotalBeamForceN = 0;
      this.tractorTotalGravityWeightN = 0;
      this.tractorAvgLoadRatio = 0;
    }

    // Update splash & multiphase particle list
    const splashThreshold = 1.35 * sqrtScale;
    let sc = 0;
    let peakSpd = 0;
    for (let i = 0; i < this.activeCount; i++) {
      const ph = this.phase[i] as FluidPhase;
      const spd = Math.hypot(this.vx[i], this.vy[i], this.vz[i]);
      if (this.tractorFactor[i] > 0 && spd > peakSpd) {
        peakSpd = spd;
      }
      if (ph !== FluidPhase.Water || spd > splashThreshold || this.rho[i] < this.restDensity * 1.15) {
        const s3 = sc * 3;
        this.splashPositions[s3] = this.px[i];
        this.splashPositions[s3 + 1] = this.py[i];
        this.splashPositions[s3 + 2] = this.pz[i];
        this.splashVelocities[s3] = this.vx[i];
        this.splashVelocities[s3 + 1] = this.vy[i];
        this.splashVelocities[s3 + 2] = this.vz[i];
        this.splashPhases[sc] = ph;
        if (ph === FluidPhase.Magma) {
          const [r, g, b] = evaluateMagmaBlackbodyColor(this.temperatureK[i]);
          this.splashColors[s3] = r;
          this.splashColors[s3 + 1] = g;
          this.splashColors[s3 + 2] = b;
        } else if (ph === FluidPhase.Steam) {
          this.splashColors[s3] = 0.85;
          this.splashColors[s3 + 1] = 0.91;
          this.splashColors[s3 + 2] = 0.98;
        } else {
          this.splashColors[s3] = 0.49;
          this.splashColors[s3 + 1] = 0.83;
          this.splashColors[s3 + 2] = 0.99;
        }
        sc++;
      }
    }
    this.tractorPeakSpeedMs = peakSpd;
    this.splashCount = sc;
  }

  private waterFieldIndex(ix: number, iy: number, iz: number): number {
    return ix + iy * WATER_N + iz * WATER_N * WATER_N;
  }

  private sampleWaterField(wx: number, wy: number, wz: number): number {
    const waterHalf = this.currentWaterHalf;
    const waterVoxel = this.currentWaterVoxel;
    const gx = (wx + waterHalf) / waterVoxel;
    const gy = (wy + waterHalf) / waterVoxel;
    const gz = (wz + waterHalf) / waterVoxel;
    if (
      gx < 0 ||
      gy < 0 ||
      gz < 0 ||
      gx >= WATER_CELLS ||
      gy >= WATER_CELLS ||
      gz >= WATER_CELLS
    ) {
      return -1.0;
    }
    const ix = Math.floor(gx);
    const iy = Math.floor(gy);
    const iz = Math.floor(gz);
    const fx = gx - ix;
    const fy = gy - iy;
    const fz = gz - iz;
    const sY = WATER_N;
    const sZ = WATER_N * WATER_N;
    const base = ix + iy * sY + iz * sZ;
    const c000 = this.waterField[base];
    const c100 = this.waterField[base + 1];
    const c010 = this.waterField[base + sY];
    const c110 = this.waterField[base + sY + 1];
    const c001 = this.waterField[base + sZ];
    const c101 = this.waterField[base + sZ + 1];
    const c011 = this.waterField[base + sZ + sY];
    const c111 = this.waterField[base + sZ + sY + 1];

    const x00 = c000 + (c100 - c000) * fx;
    const x10 = c010 + (c110 - c010) * fx;
    const x01 = c001 + (c101 - c001) * fx;
    const x11 = c011 + (c111 - c011) * fx;
    const y0 = x00 + (x10 - x00) * fy;
    const y1 = x01 + (x11 - x01) * fy;
    return y0 + (y1 - y0) * fz;
  }

  public sampleWaterAt(wx: number, wy: number, wz: number): number {
    return this.sampleWaterField(wx, wy, wz);
  }

  private sampleWaterFieldNormal(wx: number, wy: number, wz: number, out: [number, number, number]): void {
    const eps = this.currentWaterVoxel * 0.7;
    let nx =
      this.sampleWaterField(wx - eps, wy, wz) -
      this.sampleWaterField(wx + eps, wy, wz);
    let ny =
      this.sampleWaterField(wx, wy - eps, wz) -
      this.sampleWaterField(wx, wy + eps, wz);
    let nz =
      this.sampleWaterField(wx, wy, wz - eps) -
      this.sampleWaterField(wx, wy, wz + eps);
    const nLen = Math.hypot(nx, ny, nz);
    if (nLen > 1e-5) {
      out[0] = nx / nLen;
      out[1] = ny / nLen;
      out[2] = nz / nLen;
    } else {
      const rLen = Math.hypot(wx, wy, wz) || 1;
      out[0] = wx / rLen;
      out[1] = wy / rLen;
      out[2] = wz / rLen;
    }
  }

  private sampleLiquidColorAtWorld(wx: number, wy: number, wz: number): [number, number, number] {
    const waterHalf = this.currentWaterHalf;
    const waterVoxel = this.currentWaterVoxel;
    const gx = clamp((wx + waterHalf) / waterVoxel, 0, WATER_CELLS - 0.001);
    const gy = clamp((wy + waterHalf) / waterVoxel, 0, WATER_CELLS - 0.001);
    const gz = clamp((wz + waterHalf) / waterVoxel, 0, WATER_CELLS - 0.001);
    const ix = clamp(Math.round(gx), 0, WATER_CELLS);
    const iy = clamp(Math.round(gy), 0, WATER_CELLS);
    const iz = clamp(Math.round(gz), 0, WATER_CELLS);
    const idx = ix + iy * WATER_N + iz * WATER_N * WATER_N;
    const magW = this.magmaWeightField[idx];
    const totalW = Math.max(1e-4, this.waterField[idx] + 0.24);
    const magFrac = clamp(magW / totalW, 0, 1);
    if (magFrac <= 0.05) {
      return [0.09, 0.56, 0.84];
    }
    const avgTemp = magW > 1e-5 ? this.magmaTempField[idx] / magW : 1350;
    const [mr, mg, mb] = evaluateMagmaBlackbodyColor(avgTemp);
    const wr = 0.09;
    const wg = 0.56;
    const wb = 0.84;
    const t = smoothstep01(magFrac);
    return [wr + (mr - wr) * t, wg + (mg - wg) * t, wb + (mb - wb) * t];
  }

  /**
   * Splats SPH or GPU MPM fluid particles onto a scale-invariant 3D scalar field and extracts
   * a continuous smooth liquid mesh (MC / Surface Nets / MT) or blocky water cubes.
   */
  public extractWaterSurface(
    planet: VoxelPlanet,
    blocky = false,
    options?: LiquidSurfaceOptions,
  ): WaterMeshData {
    return this.extractLiquidSurfaceFromParticles(
      planet,
      {
        activeCount: this.activeCount,
        px: this.px,
        py: this.py,
        pz: this.pz,
        phase: this.phase,
        temperatureK: this.temperatureK,
      },
      blocky,
      options,
    );
  }

  public extractLiquidSurfaceFromParticles(
    planet: VoxelPlanet,
    src: LiquidSurfaceParticleSource,
    blocky = false,
    options?: LiquidSurfaceOptions,
  ): WaterMeshData {
    const n = src.activeCount;
    const mode = options?.mode ?? 'hybrid_surface';
    const smoothAlgo: SmoothMeshAlgorithm = options?.smoothAlgo ?? 'marching_cubes';
    const smoothScale = clamp(options?.smoothScale ?? 1.0, 0.5, 2.0);
    const iso = clamp(options?.isoLevel ?? 0.0, -0.22, 0.25);
    const relax = clamp(options?.relaxation ?? (mode === 'metaball' ? 0.16 : 0.12), 0.0, 0.5);

    if (n <= 0) {
      return {
        positions: new Float32Array(0),
        normals: new Float32Array(0),
        vertexCount: 0,
      };
    }

    const scale = Math.max(planet.baseRadius / 13.0, 0.005);
    const waterHalf = Math.max(BASE_WATER_HALF * scale, planet.worldHalf);
    const waterVoxel = (waterHalf * 2) / WATER_CELLS;
    this.currentWaterHalf = waterHalf;
    this.currentWaterVoxel = waterVoxel;

    const isMetaball = mode === 'metaball';
    const isEulerian = mode === 'eulerian_mesh';
    const baseNeg = isMetaball ? -0.22 : -0.24;
    this.waterField.fill(baseNeg);
    if (isMetaball) {
      this.magmaWeightField.fill(0);
      this.magmaTempField.fill(0);
    }

    const splatR = isMetaball
      ? 1.18 * scale * smoothScale
      : isEulerian
        ? 1.12 * scale * (0.85 + 0.25 * smoothScale)
        : 1.05 * scale * (0.85 + 0.15 * smoothScale);
    const splatR2 = splatR * splatR;
    const invVoxel = 1 / waterVoxel;
    const reachCells = Math.max(1.5, splatR * invVoxel + 0.45);
    const sY = WATER_N;
    const sZ = WATER_N * WATER_N;

    const useInterleaved = Boolean(src.posPhase);
    const posPhase = src.posPhase;
    const velTemp = src.velTemp;

    let activeLiquidCount = 0;
    let hasMagma = false;

    for (let i = 0; i < n; i++) {
      let ph: FluidPhase;
      let wx: number;
      let wy: number;
      let wz: number;
      let tempK = 289.0;

      if (useInterleaved && posPhase) {
        const i4 = i * 4;
        const st = posPhase[i4 + 3];
        if (st < 0.5) continue;
        ph = st >= 2.5 ? FluidPhase.Steam : st >= 1.5 ? FluidPhase.Magma : FluidPhase.Water;
        wx = posPhase[i4];
        wy = posPhase[i4 + 1];
        wz = posPhase[i4 + 2];
        if (velTemp) tempK = velTemp[i4 + 3] || 289.0;
      } else {
        ph = (src.phase?.[i] ?? FluidPhase.Water) as FluidPhase;
        wx = src.px?.[i] ?? 0;
        wy = src.py?.[i] ?? 0;
        wz = src.pz?.[i] ?? 0;
        tempK = src.temperatureK?.[i] ?? 289.0;
      }

      if (isMetaball) {
        if (ph !== FluidPhase.Water && ph !== FluidPhase.Magma) continue;
        if (ph === FluidPhase.Magma) hasMagma = true;
      } else {
        if (ph !== FluidPhase.Water) continue;
      }
      activeLiquidCount++;

      const gx = (wx + waterHalf) * invVoxel;
      const gy = (wy + waterHalf) * invVoxel;
      const gz = (wz + waterHalf) * invVoxel;

      const minX = clamp(Math.floor(gx - reachCells), 1, WATER_CELLS - 1);
      const maxX = clamp(Math.ceil(gx + reachCells), 1, WATER_CELLS - 1);
      const minY = clamp(Math.floor(gy - reachCells), 1, WATER_CELLS - 1);
      const maxY = clamp(Math.ceil(gy + reachCells), 1, WATER_CELLS - 1);
      const minZ = clamp(Math.floor(gz - reachCells), 1, WATER_CELLS - 1);
      const maxZ = clamp(Math.ceil(gz + reachCells), 1, WATER_CELLS - 1);

      const fieldCeiling = isMetaball ? 0.65 : isEulerian ? 0.44 : 0.38;

      for (let iz = minZ; iz <= maxZ; iz++) {
        const dz = -waterHalf + iz * waterVoxel - wz;
        for (let iy = minY; iy <= maxY; iy++) {
          const dy = -waterHalf + iy * waterVoxel - wy;
          for (let ix = minX; ix <= maxX; ix++) {
            const dx = -waterHalf + ix * waterVoxel - wx;
            const d2 = dx * dx + dy * dy + dz * dz;
            if (d2 < splatR2) {
              const u2 = d2 / splatR2;
              const kernel = isMetaball
                ? Math.exp(-3.2 * u2) * 0.46
                : (1 - u2) * (1 - u2) * (isEulerian ? 0.46 : 0.42);
              const idx = ix + iy * sY + iz * sZ;
              const nextVal = this.waterField[idx] + kernel;
              this.waterField[idx] = nextVal < fieldCeiling ? nextVal : fieldCeiling;
              if (isMetaball && ph === FluidPhase.Magma) {
                this.magmaWeightField[idx] += kernel;
                this.magmaTempField[idx] += kernel * tempK;
              }
            }
          }
        }
      }
    }

    if (activeLiquidCount === 0) {
      return {
        positions: new Float32Array(0),
        normals: new Float32Array(0),
        vertexCount: 0,
      };
    }

    // Clip liquid interior deep inside solid terrain so dams & basins stay watertight
    const clipThresh = 0.08 * scale;
    const invScale = 1 / scale;
    for (let iz = 0; iz < WATER_N; iz++) {
      const wz = -waterHalf + iz * waterVoxel;
      for (let iy = 0; iy < WATER_N; iy++) {
        const wy = -waterHalf + iy * waterVoxel;
        for (let ix = 0; ix < WATER_N; ix++) {
          const idx = ix + iy * sY + iz * sZ;
          if (this.waterField[idx] > -0.18) {
            const wx = -waterHalf + ix * waterVoxel;
            const td = planet.sampleDensity(wx, wy, wz, true);
            if (td > clipThresh) {
              this.waterField[idx] -= (td - clipThresh) * invScale * 1.65;
            }
          }
        }
      }
    }

    let vCount = 0;
    const maxVerts = this.scratchPos.length / 3;

    const emitVertex = (
      vx: number,
      vy: number,
      vz: number,
      nx: number,
      ny: number,
      nz: number,
    ): void => {
      if (vCount >= maxVerts) return;
      const p3 = vCount * 3;
      this.scratchPos[p3] = vx;
      this.scratchPos[p3 + 1] = vy;
      this.scratchPos[p3 + 2] = vz;
      this.scratchNorm[p3] = nx;
      this.scratchNorm[p3 + 1] = ny;
      this.scratchNorm[p3 + 2] = nz;
      if (isMetaball) {
        if (hasMagma) {
          const [cr, cg, cb] = this.sampleLiquidColorAtWorld(vx, vy, vz);
          this.scratchCol[p3] = cr;
          this.scratchCol[p3 + 1] = cg;
          this.scratchCol[p3 + 2] = cb;
        } else {
          this.scratchCol[p3] = 0.09;
          this.scratchCol[p3 + 1] = 0.56;
          this.scratchCol[p3 + 2] = 0.84;
        }
      }
      vCount++;
    };

    if (blocky) {
      const isWaterCell = (ix: number, iy: number, iz: number): boolean => {
        if (
          ix < 0 ||
          iy < 0 ||
          iz < 0 ||
          ix >= WATER_CELLS ||
          iy >= WATER_CELLS ||
          iz >= WATER_CELLS
        ) {
          return false;
        }
        const base = ix + iy * sY + iz * sZ;
        const avg =
          this.waterField[base] +
          this.waterField[base + 1] +
          this.waterField[base + sY] +
          this.waterField[base + sY + 1] +
          this.waterField[base + sZ] +
          this.waterField[base + sZ + 1] +
          this.waterField[base + sZ + sY] +
          this.waterField[base + sZ + sY + 1];
        return avg > iso * 8;
      };

      const FACES: ReadonlyArray<{
        n: [number, number, number];
        verts: readonly [
          [number, number, number],
          [number, number, number],
          [number, number, number],
          [number, number, number],
        ];
      }> = [
        { n: [1, 0, 0], verts: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] },
        { n: [-1, 0, 0], verts: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
        { n: [0, 1, 0], verts: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] },
        { n: [0, -1, 0], verts: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
        { n: [0, 0, 1], verts: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] },
        { n: [0, 0, -1], verts: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
      ];
      const triOrder = [0, 1, 2, 0, 2, 3];

      for (let iz = 0; iz < WATER_CELLS; iz++) {
        const wz0 = -waterHalf + iz * waterVoxel;
        for (let iy = 0; iy < WATER_CELLS; iy++) {
          const wy0 = -waterHalf + iy * waterVoxel;
          for (let ix = 0; ix < WATER_CELLS; ix++) {
            if (!isWaterCell(ix, iy, iz)) continue;
            const wx0 = -waterHalf + ix * waterVoxel;
            for (let f = 0; f < 6; f++) {
              const face = FACES[f];
              const [nx, ny, nz] = face.n;
              if (isWaterCell(ix + nx, iy + ny, iz + nz)) continue;
              if (vCount + 6 >= maxVerts) break;
              for (let t = 0; t < 6; t++) {
                const [vx, vy, vz] = face.verts[triOrder[t]];
                emitVertex(
                  wx0 + vx * waterVoxel,
                  wy0 + vy * waterVoxel,
                  wz0 + vz * waterVoxel,
                  nx,
                  ny,
                  nz,
                );
              }
            }
          }
        }
      }

      return {
        positions: this.scratchPos.slice(0, vCount * 3),
        normals: this.scratchNorm.slice(0, vCount * 3),
        vertexCount: vCount,
        ...(isMetaball ? { colors: this.scratchCol.slice(0, vCount * 3) } : {}),
      };
    }

    if (smoothAlgo === 'surface_nets') {
      extractSurfaceNetsRegion({
        cellsX: WATER_CELLS,
        cellsY: WATER_CELLS,
        cellsZ: WATER_CELLS,
        originX: -waterHalf,
        originY: -waterHalf,
        originZ: -waterHalf,
        stepSize: waterVoxel,
        sampleCornerDensity: (cx, cy, cz) => {
          const ix = clamp(cx, 0, WATER_CELLS);
          const iy = clamp(cy, 0, WATER_CELLS);
          const iz = clamp(cz, 0, WATER_CELLS);
          return this.waterField[ix + iy * sY + iz * sZ];
        },
        sampleWorldNormal: (wx, wy, wz, out) => this.sampleWaterFieldNormal(wx, wy, wz, out),
        emitVertex,
        maxVertices: maxVerts,
        relaxation: relax,
        isoLevel: iso,
      });

      return {
        positions: this.scratchPos.slice(0, vCount * 3),
        normals: this.scratchNorm.slice(0, vCount * 3),
        vertexCount: vCount,
        ...(isMetaball ? { colors: this.scratchCol.slice(0, vCount * 3) } : {}),
      };
    }

    for (let iz = 0; iz < WATER_CELLS; iz++) {
      const wz0 = -waterHalf + iz * waterVoxel;
      for (let iy = 0; iy < WATER_CELLS; iy++) {
        const wy0 = -waterHalf + iy * waterVoxel;
        for (let ix = 0; ix < WATER_CELLS; ix++) {
          const wx0 = -waterHalf + ix * waterVoxel;

          let cubeIndex = 0;
          for (let c = 0; c < 8; c++) {
            const off = CORNER_OFFSETS[c];
            const d = this.waterField[
              this.waterFieldIndex(ix + off[0], iy + off[1], iz + off[2])
            ];
            this.cornerDensity[c] = d;
            this.cornerPos[c * 3] = wx0 + off[0] * waterVoxel;
            this.cornerPos[c * 3 + 1] = wy0 + off[1] * waterVoxel;
            this.cornerPos[c * 3 + 2] = wz0 + off[2] * waterVoxel;
            if (d > iso) cubeIndex |= 1 << c;
          }

          if (cubeIndex === 0 || cubeIndex === 255) continue;

          if (smoothAlgo === 'marching_tetrahedra') {
            if (vCount + 18 < maxVerts) {
              extractMarchingTetrahedraCube({
                cornerDensity: this.cornerDensity,
                cornerPos: this.cornerPos,
                sampleWorldNormal: (wx, wy, wz, out) => this.sampleWaterFieldNormal(wx, wy, wz, out),
                emitVertex,
                isoLevel: iso,
              });
            }
            continue;
          }

          const edgeMask = EDGE_TABLE[cubeIndex];
          if (edgeMask === 0) continue;

          for (let e = 0; e < 12; e++) {
            if ((edgeMask & (1 << e)) === 0) continue;
            const [cA, cB] = EDGE_VERTEX_PAIRS[e];
            const dA = this.cornerDensity[cA];
            const dB = this.cornerDensity[cB];
            const denom = dB - dA;
            const t = Math.abs(denom) > 1e-6 ? clamp((iso - dA) / denom, 0, 1) : 0.5;
            this.edgeVerts[e * 3] =
              this.cornerPos[cA * 3] +
              (this.cornerPos[cB * 3] - this.cornerPos[cA * 3]) * t;
            this.edgeVerts[e * 3 + 1] =
              this.cornerPos[cA * 3 + 1] +
              (this.cornerPos[cB * 3 + 1] - this.cornerPos[cA * 3 + 1]) * t;
            this.edgeVerts[e * 3 + 2] =
              this.cornerPos[cA * 3 + 2] +
              (this.cornerPos[cB * 3 + 2] - this.cornerPos[cA * 3 + 2]) * t;
          }

          const tris = TRI_TABLE[cubeIndex];
          for (let t = 0; tris[t] !== -1; t += 3) {
            if (vCount + 3 >= maxVerts) break;
            const edges = [tris[t], tris[t + 2], tris[t + 1]];
            for (let k = 0; k < 3; k++) {
              const eIdx = edges[k];
              const vx = this.edgeVerts[eIdx * 3];
              const vy = this.edgeVerts[eIdx * 3 + 1];
              const vz = this.edgeVerts[eIdx * 3 + 2];
              this.sampleWaterFieldNormal(vx, vy, vz, this.tempNormal);
              emitVertex(vx, vy, vz, this.tempNormal[0], this.tempNormal[1], this.tempNormal[2]);
            }
          }
        }
      }
    }

    return {
      positions: this.scratchPos.slice(0, vCount * 3),
      normals: this.scratchNorm.slice(0, vCount * 3),
      vertexCount: vCount,
      ...(isMetaball ? { colors: this.scratchCol.slice(0, vCount * 3) } : {}),
    };
  }
}

function smoothstep01(t: number): number {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}
