// Strict Eulerian-Lagrangian Planetary Gravity Sandbox Kernel
//
// Explicit mathematical boundary between descriptions:
//   1. EULERIAN DOMAIN (Fixed 3D Spatial Fields):
//      - Planetary baseline Shell-Theorem / 1/r^2 gravitational potential Phi_0(x)
//      - Voxel Mass Anomaly Grid (12^3 control volumes tracking excavated tunnels,
//        asymmetric mountains & core voids -> real dipole/quadrupole gravity anomalies)
//      - Composite Gravitational Potential Phi(x), Vector g(x) = -grad Phi(x),
//        and 3x3 Tidal Gradient Tensor T_ij(x) = dg_i / dx_j
//      - Coupled FVM Atmospheric Density rho_atm(x) & radiative drag envelope
//
//   2. LAGRANGIAN DOMAIN (Material-Following Discrete Bodies & Swarms):
//      - N-Body coherent bodies (moons, asteroids, icy comets, planetesimals,
//        artificial singularities & repulsors) integrated via Symplectic Velocity-Verlet
//      - Persistent Ring & Accretion Swarm fragments (Roche debris & planetesimal clouds)
//      - Mutual gravitational accretion (Body-Body mergers, Fragment->Body capture,
//        and Fragment-cluster nucleation into newly born moons!)
//
//   3. CONSERVATIVE E <-> L COUPLING INTERFACE:
//      - E -> L: Field force g(x), tidal shear T(x) -> Roche disruption, FVM atmospheric
//        drag & aerothermal ablation heating
//      - L -> E: Body mass feedback into Eulerian potential, aerodynamic ablation mass &
//        enthalpy injection into FVM volatile grid, and impact/settling deposition back
//        into Eulerian VoxelPlanet terrain & thermal hotspots.

import { computeGravityMagnitude, EARTH_SURFACE_GRAVITY, PlanetaryGravityParams, Vec3Like } from './gravity';
import { MaterialId, VoxelPlanet } from './voxelPlanet';

export type BodyKind =
  | 'star'
  | 'planet'
  | 'moon'
  | 'asteroid'
  | 'comet'
  | 'planetesimal'
  | 'singularity'
  | 'repulsor';

export type SpectralClass =
  | 'O'
  | 'B'
  | 'A'
  | 'F'
  | 'G'
  | 'K'
  | 'M'
  | 'white_dwarf'
  | 'neutron';

export type PlanetArchetype =
  | 'rocky'
  | 'ocean'
  | 'lava'
  | 'ice_giant'
  | 'gas_giant'
  | 'dwarf';

export type EvolutionStage =
  | 'protostar'
  | 'main_sequence'
  | 'red_giant'
  | 'white_dwarf'
  | 'neutron_star'
  | 'black_hole'
  | 'frozen_world'
  | 'ocean_world'
  | 'temperate_rock'
  | 'magma_ocean'
  | 'gas_giant'
  | 'minor_body';

export type BodyComposition = 'iron' | 'silicate' | 'icy' | 'exotic' | 'gas' | 'plasma';

export type LagrangeRegimeLabel =
  | 'free_orbit'
  | 'L4_trojan'
  | 'L5_trojan'
  | 'roche_fluid_stress'
  | 'roche_rigid_breakup'
  | 'aerobraking'
  | 'accreting'
  | 'attractor'
  | 'stellar_primary'
  | 'heliocentric_orbit';

export interface LagrangianBody {
  id: string;
  name: string;
  kind: BodyKind;
  composition: BodyComposition;
  spectralClass?: SpectralClass;
  planetType?: PlanetArchetype;
  evolutionStage: EvolutionStage;
  luminositySolar: number;
  fuelFraction: number;
  hasRing: boolean;
  ringInnerMult: number;
  ringOuterMult: number;
  colorHex: string;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Gravitational parameter mu = G * m in simulation units (planet baseline = g0 * R0^2) */
  mu: number;
  /** Scaled physical mass in kg for conservation accounting */
  massKg: number;
  radius: number;
  densityKgM3: number;
  tensileStrengthPa: number;
  volatileFraction: number;
  temperatureK: number;
  ageSec: number;
  spinAngleRad: number;
  spinRateRadS: number;
  accretedCount: number;
  // Telemetry computed each step
  orbitalEnergy: number;
  specificAngularMomentum: number;
  eccentricity: number;
  semiMajorAxis: number;
  periapsis: number;
  apoapsis: number;
  orbitalParentId: string | null; // null = TerraSphere, or star id
  rocheFluidRadius: number;
  rocheRigidRadius: number;
  rocheFluidRatio: number;
  rocheRigidRatio: number;
  tidalStretchAccel: number;
  tidalStressRatio: number;
  ablationRateKgS: number;
  regime: LagrangeRegimeLabel;
  voxelSeed: number;
  voxelVersion: number;
  frozen?: boolean;
  hideOrbit?: boolean;
  manualParent?: boolean;
  trail: Float32Array;
  trailCount: number;
  trailSampleTimer: number;
}

export type DebrisBeltStyle = 'rocky' | 'icy' | 'dust' | 'accretion';

export interface DebrisBelt {
  id: string;
  name: string;
  hostBodyId: string | null;
  innerRadius: number;
  outerRadius: number;
  inclinationRad: number;
  ascendingNodeRad: number;
  count: number;
  speedMult: number;
  style: DebrisBeltStyle;
  colorHex: string;
  seed: number;
}

export interface OrbitApsisMarker {
  bodyId: string;
  colorHex: string;
  periapsisPos: [number, number, number];
  apoapsisPos: [number, number, number] | null;
  periapsisDist: number;
  apoapsisDist: number;
  eccentricity: number;
  willEscape: boolean;
  parentId: string | null;
}

export interface LagrangianFragment {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  mu: number;
  massKg: number;
  radius: number;
  densityKgM3: number;
  volatileFraction: number;
  temperatureK: number;
  composition: BodyComposition;
  ageSec: number;
  parentId: string;
}

export type ELBoundaryEventKind =
  | 'roche_disruption'
  | 'accretion_birth'
  | 'body_merger'
  | 'giant_collision'
  | 'stellar_evolution'
  | 'planetary_evolution'
  | 'aerothermal_ablation'
  | 'impact_to_voxel'
  | 'settling_accretion';

export interface ELBoundaryEvent {
  id: number;
  simTimeSec: number;
  kind: ELBoundaryEventKind;
  label: string;
  x: number;
  y: number;
  z: number;
  massKg: number;
  energyJ: number;
  ageSec: number;
}

export interface EulerianImpactOp {
  x: number;
  y: number;
  z: number;
  nx: number;
  ny: number;
  nz: number;
  massKg: number;
  radius: number;
  impactSpeed: number;
  kineticEnergyJ: number;
  materialId: MaterialId;
  volatileFraction: number;
  isLowSpeedSettling: boolean;
}

export interface EulerianAblationOp {
  x: number;
  y: number;
  z: number;
  massKg: number;
  waterFraction: number;
  heatEnergyJ: number;
}

export interface ELStepTransferResult {
  impactOps: EulerianImpactOp[];
  ablationOps: EulerianAblationOp[];
  terrainNeedsMassRefresh: boolean;
}

export interface ELBoundaryLedger {
  eulerianPlanetMassKg: number;
  eulerianPlanetMassDeltaKg: number;
  eulerianVoxelMassRatio: number;
  eulerianComShiftM: [number, number, number];
  eulerianQuadrupoleNorm: number;
  eulerianAtmosVolatileGainKg: number;
  lagrangianBodiesMassKg: number;
  lagrangianFragmentsMassKg: number;
  totalSystemMassKg: number;
  initialBaselineMassKg: number;
  massConservationErrorRel: number;
  eToL_tidalSheddingRateKgS: number;
  lToE_ablationVaporRateKgS: number;
  lToE_impactSolidRateKgS: number;
  lToL_accretionMergeRateKgS: number;
  cumulativeTidalDisruptions: number;
  cumulativeAccretionBirths: number;
  cumulativeBodyMergers: number;
  cumulativeVoxelImpacts: number;
  totalOrbitalEnergy: number;
  totalAngularMomentum: [number, number, number];
}

export interface LagrangePoint2D {
  id: 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
  x: number;
  y: number;
  z: number;
  u: number; // local synodic X along primary->secondary line
  v: number; // local synodic Y in orbital plane
  effectivePhi: number;
  stable: boolean;
}

export interface SynodicContourSegment {
  x1: number;
  y1: number;
  z1: number;
  x2: number;
  y2: number;
  z2: number;
  u1: number;
  v1: number;
  u2: number;
  v2: number;
  levelNorm: number;
}

export interface SynodicPlaneAnalysis {
  valid: boolean;
  referenceBodyId: string | null;
  referenceBodyName: string;
  origin: [number, number, number];
  axisU: [number, number, number];
  axisV: [number, number, number];
  axisN: [number, number, number];
  omegaRadS: number;
  halfExtent: number;
  gridSize: number;
  potentialGrid: Float32Array;
  minPhi: number;
  maxPhi: number;
  rocheFluidPlanetR: number;
  rocheRigidPlanetR: number;
  lagrangePoints: LagrangePoint2D[];
  contourSegments: SynodicContourSegment[];
}

export interface GravityFieldSample {
  phi: number;
  gx: number;
  gy: number;
  gz: number;
  gMag: number;
  /** Symmetric 3x3 tidal gradient tensor d(g_i)/d(x_j) */
  tXX: number;
  tYY: number;
  tZZ: number;
  tXY: number;
  tXZ: number;
  tYZ: number;
  tidalStretchAccel: number;
}

export interface OrbitPredictionResult {
  points: Float32Array; // [x,y,z, ...]
  pointCount: number;
  periapsis: number;
  apoapsis: number;
  willImpactPlanet: boolean;
  willCrossFluidRoche: boolean;
  willCrossRigidRoche: boolean;
  willEscape: boolean;
  impactPoint: [number, number, number] | null;
}

export interface KeplerianElements {
  a: number;
  e: number;
  incDeg: number;
  omegaBigDeg: number;
  omegaSmallDeg: number;
  nuDeg: number;
  orbitalPeriodSec: number;
  parentId: string | null;
  parentName: string;
  parentMu: number;
  hillSphereRadius: number;
  circularSpeed: number;
  escapeSpeed: number;
  specificEnergy: number;
  jacobiConstant: number;
}

export interface HohmannTransferPlan {
  valid: boolean;
  reason?: string;
  sourceId: string;
  targetLabel: string;
  parentName: string;
  parentMu: number;
  r1: number;
  r2: number;
  transferSemiMajor: number;
  dv1: number;
  dv2: number;
  totalDv: number;
  transferTimeSec: number;
  requiredPhaseDeg: number;
  currentPhaseDeg: number;
}

export interface TelemetryHistorySample {
  simTimeSec: number;
  totalOrbitalEnergy: number;
  energyDriftRel: number;
  totalAngularMomentumMag: number;
  eToLFluxKgS: number;
  lToEFluxKgS: number;
  bodyCount: number;
  fragmentCount: number;
  selectedTempK: number;
}

export interface LockedFrameBasis {
  bodyId: string | null;
  bodyName: string;
  bodyKind: BodyKind | 'terrasphere' | 'barycenter' | 'lagrange';
  corotating: boolean;
  origin: [number, number, number];
  velocity: [number, number, number];
  /** Radial / X axis (unit) */
  axisU: [number, number, number];
  /** In-plane prograde / Z axis (unit) */
  axisV: [number, number, number];
  /** Orbital pole / Y axis (unit) */
  axisN: [number, number, number];
  omegaRadS: number;
  parentBodyId: string | null;
  parentBodyName: string;
}

export interface GravitySandboxSnapshot {
  systemName: string;
  planetRadius: number;
  surfaceGravity: number;
  planetMu: number;
  planetDensityKgM3: number;
  anomalyCellCount: number;
  bodies: ReadonlyArray<Omit<LagrangianBody, 'trail'>>;
  fragmentCount: number;
  selectedBodyId: string | null;
  frame: LockedFrameBasis;
  primaryOriginLocked: boolean;
  primaryPos: [number, number, number];
  primaryVel: [number, number, number];
  debrisBelts: ReadonlyArray<DebrisBelt>;
  maxBodies: number;
  rocheFluidDefaultR: number;
  rocheRigidDefaultR: number;
  ledger: ELBoundaryLedger;
  recentEvents: ReadonlyArray<ELBoundaryEvent>;
  synodic: SynodicPlaneAnalysis;
  history: ReadonlyArray<TelemetryHistorySample>;
}

export type GravityScenarioId =
  | 'solar_system'
  | 'binary_stars'
  | 'ringed_giant_showcase'
  | 'protoplanetary_disk'
  | 'black_hole_accretion'
  | 'planetary_collision'
  | 'stellar_endgame'
  | 'binary_moon'
  | 'roche_ring'
  | 'accretion_disk'
  | 'l4_trojan'
  | 'hollow_anomaly';

export type GalaxyStyle =
  | 'random'
  | 'single_star_system'
  | 'binary_resonant'
  | 'ringed_giants'
  | 'mini_galaxy_cluster';

export interface GalaxyGenerationOptions {
  style?: GalaxyStyle;
  seed?: number;
  starCount?: number;
  planetCount?: number;
  includeBelt?: boolean;
}

export interface BodyStatePatch {
  x?: number;
  y?: number;
  z?: number;
  vx?: number;
  vy?: number;
  vz?: number;
  momentumKgMs?: [number, number, number];
  impulseDeltaV?: [number, number, number];
  impulseDeltaMomentumKgMs?: [number, number, number];
  radius?: number;
  massMultRelative?: number;
  spinRateRadS?: number;
  hasRing?: boolean;
  composition?: BodyComposition;
  temperatureK?: number;
  volatileFraction?: number;
  zeroVelocity?: boolean;
  circularize?: boolean;
  reverseOrbit?: boolean;
  resetTrail?: boolean;
}

export interface LaunchBodyOptions {
  name?: string;
  kind?: BodyKind;
  composition?: BodyComposition;
  spectralClass?: SpectralClass;
  planetType?: PlanetArchetype;
  hasRing?: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  radius?: number;
  massScale?: number; // multiplier on natural density-derived mass or relative to planet
  muOverride?: number;
  fuelFraction?: number;
  orbitalParentId?: string | null;
}

export interface SpectralPresetMeta {
  spectralClass: SpectralClass;
  label: string;
  tempK: number;
  luminositySolar: number;
  muPlanetMult: number;
  radiusPlanetMult: number;
  colorHex: string;
  stage: EvolutionStage;
}

export const SPECTRAL_CLASS_PRESETS: Record<SpectralClass, SpectralPresetMeta> = {
  O: { spectralClass: 'O', label: 'O型蓝超巨星', tempK: 34000, luminositySolar: 42, muPlanetMult: 64, radiusPlanetMult: 0.72, colorHex: '#93c5fd', stage: 'main_sequence' },
  B: { spectralClass: 'B', label: 'B型蓝白主序星', tempK: 19500, luminositySolar: 16, muPlanetMult: 44, radiusPlanetMult: 0.58, colorHex: '#bfdbfe', stage: 'main_sequence' },
  A: { spectralClass: 'A', label: 'A型蓝白星', tempK: 9400, luminositySolar: 5.5, muPlanetMult: 28, radiusPlanetMult: 0.48, colorHex: '#dbeafe', stage: 'main_sequence' },
  F: { spectralClass: 'F', label: 'F型黄白星', tempK: 6850, luminositySolar: 2.2, muPlanetMult: 20, radiusPlanetMult: 0.42, colorHex: '#fef9c3', stage: 'main_sequence' },
  G: { spectralClass: 'G', label: 'G型类太阳恒星', tempK: 5780, luminositySolar: 1.0, muPlanetMult: 16, radiusPlanetMult: 0.38, colorHex: '#fde047', stage: 'main_sequence' },
  K: { spectralClass: 'K', label: 'K型橙矮星', tempK: 4350, luminositySolar: 0.45, muPlanetMult: 11, radiusPlanetMult: 0.32, colorHex: '#fdba74', stage: 'main_sequence' },
  M: { spectralClass: 'M', label: 'M型红矮星', tempK: 3100, luminositySolar: 0.14, muPlanetMult: 6.5, radiusPlanetMult: 0.25, colorHex: '#fb7185', stage: 'main_sequence' },
  white_dwarf: { spectralClass: 'white_dwarf', label: '白矮星致密核', tempK: 15500, luminositySolar: 0.08, muPlanetMult: 14, radiusPlanetMult: 0.12, colorHex: '#e0f2fe', stage: 'white_dwarf' },
  neutron: { spectralClass: 'neutron', label: '中子脉冲星', tempK: 28000, luminositySolar: 0.05, muPlanetMult: 24, radiusPlanetMult: 0.09, colorHex: '#22d3ee', stage: 'neutron_star' },
};

export interface PlanetArchetypeMeta {
  planetType: PlanetArchetype;
  label: string;
  densityKgM3: number;
  composition: BodyComposition;
  radiusPlanetMult: number;
  massScale: number;
  defaultTempK: number;
  volatileFraction: number;
  colorHex: string;
  defaultRing: boolean;
  stage: EvolutionStage;
}

export const PLANET_ARCHETYPE_PRESETS: Record<PlanetArchetype, PlanetArchetypeMeta> = {
  rocky: { planetType: 'rocky', label: '岩石类地行星', densityKgM3: 5200, composition: 'silicate', radiusPlanetMult: 0.24, massScale: 0.9, defaultTempK: 310, volatileFraction: 0.08, colorHex: '#c29b70', defaultRing: false, stage: 'temperate_rock' },
  ocean: { planetType: 'ocean', label: '海洋行星', densityKgM3: 2850, composition: 'icy', radiusPlanetMult: 0.27, massScale: 1.0, defaultTempK: 288, volatileFraction: 0.62, colorHex: '#38bdf8', defaultRing: false, stage: 'ocean_world' },
  lava: { planetType: 'lava', label: '熔岩炼狱行星', densityKgM3: 5500, composition: 'iron', radiusPlanetMult: 0.25, massScale: 1.1, defaultTempK: 1750, volatileFraction: 0.02, colorHex: '#f97316', defaultRing: false, stage: 'magma_ocean' },
  ice_giant: { planetType: 'ice_giant', label: '冰巨星', densityKgM3: 1640, composition: 'gas', radiusPlanetMult: 0.36, massScale: 3.2, defaultTempK: 110, volatileFraction: 0.72, colorHex: '#67e8f9', defaultRing: true, stage: 'gas_giant' },
  gas_giant: { planetType: 'gas_giant', label: '气态巨行星', densityKgM3: 1320, composition: 'gas', radiusPlanetMult: 0.48, massScale: 6.0, defaultTempK: 165, volatileFraction: 0.85, colorHex: '#eab308', defaultRing: true, stage: 'gas_giant' },
  dwarf: { planetType: 'dwarf', label: '矮行星', densityKgM3: 1950, composition: 'icy', radiusPlanetMult: 0.14, massScale: 0.45, defaultTempK: 95, volatileFraction: 0.45, colorHex: '#94a3b8', defaultRing: false, stage: 'frozen_world' },
};

export type CosmosSnapshotCategory = 'compact' | 'star' | 'planet' | 'minor';

export interface CosmosSnapshotPresetMeta {
  id: string;
  label: string;
  shortLabel: string;
  category: CosmosSnapshotCategory;
  kind: BodyKind;
  composition: BodyComposition;
  spectralClass?: SpectralClass;
  planetType?: PlanetArchetype;
  hasRing?: boolean;
  defaultRadiusMult: number;
  defaultMassScale: number;
  colorHex: string;
  secondaryHex: string;
  badgeText: string;
  visualStyle:
    | 'black_hole'
    | 'white_hole'
    | 'neutron'
    | 'white_dwarf'
    | 'star'
    | 'gas_giant'
    | 'ringed_giant'
    | 'ice_giant'
    | 'ocean'
    | 'lava'
    | 'rocky'
    | 'dwarf'
    | 'moon'
    | 'comet'
    | 'asteroid';
}

export const COSMOS_SNAPSHOT_PRESETS: ReadonlyArray<CosmosSnapshotPresetMeta> = [
  // Compact & Exotic Objects
  { id: 'black_hole', label: '黑洞奇点', shortLabel: '黑洞', category: 'compact', kind: 'singularity', composition: 'exotic', hasRing: true, defaultRadiusMult: 0.34, defaultMassScale: 24.0, colorHex: '#0b0e17', secondaryHex: '#f59e0b', badgeText: 'BH', visualStyle: 'black_hole' },
  { id: 'neutron_star', label: '中子脉冲星', shortLabel: '中子星', category: 'compact', kind: 'star', composition: 'plasma', spectralClass: 'neutron', defaultRadiusMult: 0.14, defaultMassScale: 1.4, colorHex: '#22d3ee', secondaryHex: '#a5f3fc', badgeText: 'NS', visualStyle: 'neutron' },
  { id: 'white_dwarf', label: '白矮星致密核', shortLabel: '白矮星', category: 'compact', kind: 'star', composition: 'plasma', spectralClass: 'white_dwarf', defaultRadiusMult: 0.18, defaultMassScale: 1.0, colorHex: '#e0f2fe', secondaryHex: '#7dd3fc', badgeText: 'WD', visualStyle: 'white_dwarf' },
  { id: 'white_hole', label: '白洞斥力源', shortLabel: '白洞', category: 'compact', kind: 'repulsor', composition: 'exotic', defaultRadiusMult: 0.28, defaultMassScale: 12.0, colorHex: '#06b6d4', secondaryHex: '#e0f2fe', badgeText: 'WH', visualStyle: 'white_hole' },
  // Stars
  { id: 'star_O', label: 'O型蓝超巨星', shortLabel: '蓝巨星', category: 'star', kind: 'star', composition: 'plasma', spectralClass: 'O', defaultRadiusMult: 0.72, defaultMassScale: 1.0, colorHex: '#60a5fa', secondaryHex: '#dbeafe', badgeText: 'O', visualStyle: 'star' },
  { id: 'star_G', label: 'G型类太阳恒星', shortLabel: '黄矮星', category: 'star', kind: 'star', composition: 'plasma', spectralClass: 'G', defaultRadiusMult: 0.44, defaultMassScale: 1.0, colorHex: '#fde047', secondaryHex: '#f97316', badgeText: 'G', visualStyle: 'star' },
  { id: 'star_K', label: 'K型橙矮星', shortLabel: '橙矮星', category: 'star', kind: 'star', composition: 'plasma', spectralClass: 'K', defaultRadiusMult: 0.36, defaultMassScale: 1.0, colorHex: '#fb923c', secondaryHex: '#fed7aa', badgeText: 'K', visualStyle: 'star' },
  { id: 'star_M', label: 'M型红矮星', shortLabel: '红矮星', category: 'star', kind: 'star', composition: 'plasma', spectralClass: 'M', defaultRadiusMult: 0.28, defaultMassScale: 1.0, colorHex: '#f43f5e', secondaryHex: '#fda4af', badgeText: 'M', visualStyle: 'star' },
  // Planets & Giants
  { id: 'gas_giant', label: '气态巨行星', shortLabel: '气态巨', category: 'planet', kind: 'planet', composition: 'gas', planetType: 'gas_giant', hasRing: false, defaultRadiusMult: 0.48, defaultMassScale: 6.0, colorHex: '#d97706', secondaryHex: '#fde68a', badgeText: 'GG', visualStyle: 'gas_giant' },
  { id: 'ringed_giant', label: '带环巨行星', shortLabel: '环行星', category: 'planet', kind: 'planet', composition: 'gas', planetType: 'gas_giant', hasRing: true, defaultRadiusMult: 0.46, defaultMassScale: 5.5, colorHex: '#eab308', secondaryHex: '#fef3c7', badgeText: 'RG', visualStyle: 'ringed_giant' },
  { id: 'ice_giant', label: '冰巨行星', shortLabel: '冰巨星', category: 'planet', kind: 'planet', composition: 'gas', planetType: 'ice_giant', hasRing: true, defaultRadiusMult: 0.36, defaultMassScale: 3.2, colorHex: '#22d3ee', secondaryHex: '#a5f3fc', badgeText: 'IG', visualStyle: 'ice_giant' },
  { id: 'ocean_world', label: '海洋行星', shortLabel: '海洋星', category: 'planet', kind: 'planet', composition: 'icy', planetType: 'ocean', hasRing: false, defaultRadiusMult: 0.27, defaultMassScale: 1.1, colorHex: '#0284c7', secondaryHex: '#7dd3fc', badgeText: 'OC', visualStyle: 'ocean' },
  { id: 'lava_world', label: '熔岩炼狱星', shortLabel: '熔岩星', category: 'planet', kind: 'planet', composition: 'iron', planetType: 'lava', hasRing: false, defaultRadiusMult: 0.25, defaultMassScale: 1.2, colorHex: '#ea580c', secondaryHex: '#facc15', badgeText: 'LV', visualStyle: 'lava' },
  { id: 'rocky_world', label: '岩质类地星', shortLabel: '岩质星', category: 'planet', kind: 'planet', composition: 'silicate', planetType: 'rocky', hasRing: false, defaultRadiusMult: 0.24, defaultMassScale: 1.0, colorHex: '#a16207', secondaryHex: '#d6d3d1', badgeText: 'RK', visualStyle: 'rocky' },
  { id: 'dwarf_planet', label: '矮行星', shortLabel: '矮行星', category: 'planet', kind: 'planet', composition: 'icy', planetType: 'dwarf', hasRing: false, defaultRadiusMult: 0.14, defaultMassScale: 0.45, colorHex: '#64748b', secondaryHex: '#cbd5e1', badgeText: 'DW', visualStyle: 'dwarf' },
  // Minor Bodies
  { id: 'moon_silicate', label: '天然卫星', shortLabel: '卫星', category: 'minor', kind: 'moon', composition: 'silicate', hasRing: false, defaultRadiusMult: 0.15, defaultMassScale: 1.2, colorHex: '#94a3b8', secondaryHex: '#e2e8f0', badgeText: 'MN', visualStyle: 'moon' },
  { id: 'comet_icy', label: '长周期冰彗星', shortLabel: '冰彗星', category: 'minor', kind: 'comet', composition: 'icy', hasRing: false, defaultRadiusMult: 0.095, defaultMassScale: 0.6, colorHex: '#38bdf8', secondaryHex: '#e0f2fe', badgeText: 'CM', visualStyle: 'comet' },
  { id: 'asteroid_iron', label: '铁核小行星', shortLabel: '小行星', category: 'minor', kind: 'asteroid', composition: 'iron', hasRing: false, defaultRadiusMult: 0.09, defaultMassScale: 0.5, colorHex: '#78716c', secondaryHex: '#d6d3d1', badgeText: 'AS', visualStyle: 'asteroid' },
];

export const COSMOS_SNAPSHOT_PRESET_MAP: Record<string, CosmosSnapshotPresetMeta> = Object.fromEntries(
  COSMOS_SNAPSHOT_PRESETS.map((p) => [p.id, p]),
);

const COMPOSITION_PROPS: Record<
  BodyComposition,
  {
    density: number;
    tensileStrengthPa: number;
    volatileFraction: number;
    defaultTempK: number;
    materialId: MaterialId;
  }
> = {
  iron: {
    density: 7850,
    tensileStrengthPa: 4.2e6,
    volatileFraction: 0.02,
    defaultTempK: 340,
    materialId: MaterialId.Basalt,
  },
  silicate: {
    density: 3150,
    tensileStrengthPa: 1.4e6,
    volatileFraction: 0.08,
    defaultTempK: 290,
    materialId: MaterialId.Stone,
  },
  icy: {
    density: 940,
    tensileStrengthPa: 1.8e5,
    volatileFraction: 0.78,
    defaultTempK: 145,
    materialId: MaterialId.Ice,
  },
  gas: {
    density: 1320,
    tensileStrengthPa: 4.0e4,
    volatileFraction: 0.85,
    defaultTempK: 165,
    materialId: MaterialId.Ice,
  },
  plasma: {
    density: 1400,
    tensileStrengthPa: 1e11,
    volatileFraction: 0.92,
    defaultTempK: 5780,
    materialId: MaterialId.Magma,
  },
  exotic: {
    density: 16000,
    tensileStrengthPa: 1e12,
    volatileFraction: 0.0,
    defaultTempK: 60,
    materialId: MaterialId.Crystal,
  },
};

const MATERIAL_DENSITY_KG_M3: Record<MaterialId, number> = {
  [MaterialId.Air]: 0,
  [MaterialId.Soil]: 1650,
  [MaterialId.Stone]: 2750,
  [MaterialId.Basalt]: 3050,
  [MaterialId.Crystal]: 3800,
  [MaterialId.Ice]: 920,
  [MaterialId.Sandstone]: 2350,
  [MaterialId.Magma]: 2850,
};

const BASELINE_PLANET_KG = 5.972e24;
const DEFAULT_PLANET_DENSITY = 5515;
const TRAIL_MAX_POINTS = 128;
export const MAX_GRAVITY_BODIES = 128;
const MAX_BODIES = MAX_GRAVITY_BODIES;
const MAX_FRAGMENTS = 768;

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Estimates the maximum positive eigenvalue of a symmetric 3x3 tidal gradient tensor
 * using fast power iteration + Frobenius fallback. Zero allocations.
 */
function computeMaxTidalEigenvalue(
  tXX: number,
  tYY: number,
  tZZ: number,
  tXY: number,
  tXZ: number,
  tYZ: number,
): number {
  const frob = Math.sqrt(
    tXX * tXX +
      tYY * tYY +
      tZZ * tZZ +
      2 * (tXY * tXY + tXZ * tXZ + tYZ * tYZ),
  );
  if (frob < 1e-9) return 0;

  // Power iteration starting from a balanced vector
  let vx = 0.57735;
  let vy = 0.57735;
  let vz = 0.57735;
  for (let it = 0; it < 6; it++) {
    const nx = tXX * vx + tXY * vy + tXZ * vz;
    const ny = tXY * vx + tYY * vy + tYZ * vz;
    const nz = tXZ * vx + tYZ * vy + tZZ * vz;
    const len = Math.hypot(nx, ny, nz);
    if (len < 1e-10) break;
    vx = nx / len;
    vy = ny / len;
    vz = nz / len;
  }
  const ax = tXX * vx + tXY * vy + tXZ * vz;
  const ay = tXY * vx + tYY * vy + tYZ * vz;
  const az = tXZ * vx + tYZ * vy + tZZ * vz;
  const rayleigh = vx * ax + vy * ay + vz * az;
  return Math.max(Math.abs(rayleigh), frob * 0.577);
}

/**
 * Computes classic Fluid and Rigid Roche limit radii around a primary body of radius Rp
 * and density rhoP for a satellite of density rhoS.
 */
export function computeRocheLimits(
  planetRadius: number,
  planetDensityKgM3: number,
  satDensityKgM3: number,
): { fluidRocheR: number; rigidRocheR: number } {
  const ratio = clamp(planetDensityKgM3 / Math.max(120, satDensityKgM3), 0.15, 30);
  const cbrt = Math.cbrt(ratio);
  return {
    fluidRocheR: Math.max(planetRadius * 1.05, 2.44 * planetRadius * cbrt),
    rigidRocheR: Math.max(planetRadius * 1.02, 1.26 * planetRadius * cbrt),
  };
}

/**
 * Computes circular orbital speed v_circ = sqrt(mu_eff / r) in the current field.
 */
export function computeCircularSpeed(mu: number, radius: number): number {
  if (mu <= 0 || radius <= 1e-5) return 0;
  return Math.sqrt(mu / radius);
}

export class GravitySandboxEngine {
  private gravityParams: PlanetaryGravityParams;
  private planetMu: number;
  private planetDensityKgM3 = DEFAULT_PLANET_DENSITY;
  private kgPerMuUnit: number;

  // Eulerian Voxel Mass Anomaly Grid (12^3 = 1,728 cells)
  private readonly massGridN = 12;
  private anomalyCells: Array<{ x: number; y: number; z: number; deltaMu: number }> = [];
  private voxelMassRatio = 1.0;
  private comShift: [number, number, number] = [0, 0, 0];
  private quadrupoleNorm = 0;

  // Lagrangian Entities
  public systemName = 'TerraSphere 原初星系';
  public bodies: LagrangianBody[] = [];
  public fragments: LagrangianFragment[] = [];
  public debrisBelts: DebrisBelt[] = [];
  public selectedBodyId: string | null = null;
  public lockedFrameBodyId: string | null = null;
  public frameLockCorotating = false;
  // Original Primary Planet (TerraSphere) inertial kinematics & origin-lock flag
  public primaryOriginLocked = true;
  public primaryPos: [number, number, number] = [0, 0, 0];
  public primaryVel: [number, number, number] = [0, 0, 0];
  public primaryTrail: Float32Array = new Float32Array(TRAIL_MAX_POINTS * 3);
  public primaryTrailCount = 0;
  private primaryTrailTimer = 0;
  private nextBodySeq = 1;
  private nextBeltSeq = 1;
  private nextEventSeq = 1;
  public simTimeSec = 0;

  // Conservation & Boundary Flux Ledger
  private initialBaselineMassKg = BASELINE_PLANET_KG;
  private planetMassDeltaKg = 0;
  private atmosVolatileGainKg = 0;
  private tidalShedRateSmoothed = 0;
  private ablationRateSmoothed = 0;
  private impactSolidRateSmoothed = 0;
  private accretionRateSmoothed = 0;
  private cumulativeTidalDisruptions = 0;
  private cumulativeAccretionBirths = 0;
  private cumulativeBodyMergers = 0;
  private cumulativeVoxelImpacts = 0;
  public recentEvents: ELBoundaryEvent[] = [];

  // Rolling Multi-Channel Telemetry Ring Buffer
  private telemetryHistory: TelemetryHistorySample[] = [];
  private historySampleTimer = 0;
  private baselineOrbitalEnergy: number | null = null;

  // Synodic potential & contours cache
  private synodicCache: SynodicPlaneAnalysis;
  private synodicDirty = true;
  private synodicTimer = 0;

  // Reusable scratch
  private readonly _sampleOut: GravityFieldSample = {
    phi: 0,
    gx: 0,
    gy: 0,
    gz: 0,
    gMag: 0,
    tXX: 0,
    tYY: 0,
    tZZ: 0,
    tXY: 0,
    tXZ: 0,
    tYZ: 0,
    tidalStretchAccel: 0,
  };

  constructor(params: PlanetaryGravityParams) {
    this.gravityParams = { ...params };
    this.planetMu = Math.max(1e-4, params.surfaceGravity * params.referenceRadius * params.referenceRadius);
    this.kgPerMuUnit = BASELINE_PLANET_KG / this.planetMu;
    this.synodicCache = this.createEmptySynodic(params.referenceRadius);
  }

  public updatePlanetParams(params: PlanetaryGravityParams): void {
    const prevMu = this.planetMu;
    this.gravityParams = { ...params };
    this.planetMu = Math.max(1e-4, params.surfaceGravity * params.referenceRadius * params.referenceRadius);
    this.kgPerMuUnit = BASELINE_PLANET_KG / this.planetMu;
    if (Math.abs(prevMu - this.planetMu) > 1e-6) {
      this.synodicDirty = true;
    }
  }

  public getPlanetMu(): number {
    return this.planetMu;
  }

  public getPlanetRadius(): number {
    return this.gravityParams.referenceRadius;
  }

  public getEffectivePlanetMassKg(): number {
    return BASELINE_PLANET_KG * this.voxelMassRatio + this.planetMassDeltaKg;
  }

  /**
   * Rebuilds the Eulerian 3D Voxel Mass Anomaly Grid directly from VoxelPlanet.
   * Any hollowed core tunnel, carved hemisphere, or asymmetric mountain creates a true
   * multipole gravitational anomaly (deltaMu cells + Center-of-Mass shift).
   */
  public rebuildVoxelMassGrid(planet: VoxelPlanet): void {
    const N = this.massGridN;
    const R0 = Math.max(0.1, planet.baseRadius);
    const halfSpan = R0 * 1.24;
    const step = (halfSpan * 2) / N;
    const cellVol = step * step * step;
    const sphereVol = (4 / 3) * Math.PI * R0 * R0 * R0;

    let sumActualRaw = 0;
    let sumExpectedRaw = 0;
    const rawActual = new Float32Array(N * N * N);
    const rawExpected = new Float32Array(N * N * N);

    let weightedX = 0;
    let weightedY = 0;
    let weightedZ = 0;

    let idx = 0;
    for (let iz = 0; iz < N; iz++) {
      const wz = -halfSpan + (iz + 0.5) * step;
      for (let iy = 0; iy < N; iy++) {
        const wy = -halfSpan + (iy + 0.5) * step;
        for (let ix = 0; ix < N; ix++) {
          const wx = -halfSpan + (ix + 0.5) * step;
          const r = Math.hypot(wx, wy, wz);
          const d = planet.sampleDensity(wx, wy, wz, true);
          const mat = d > -0.15 ? planet.sampleNearestMaterial(wx, wy, wz) : MaterialId.Air;
          const rhoActual =
            d >= 0
              ? MATERIAL_DENSITY_KG_M3[mat] ?? 2750
              : d > -step * 0.45
                ? (MATERIAL_DENSITY_KG_M3[mat] ?? 2750) * clamp(1 + d / (step * 0.45), 0, 1) * 0.5
                : 0;

          // Reference spherical planet profile for anomaly delta
          const expectedInside = r <= R0 ? 1.0 : r <= R0 + step * 0.45 ? clamp(1 - (r - R0) / (step * 0.45), 0, 1) * 0.5 : 0;
          const rhoExpected = expectedInside * (r < R0 * 0.35 ? 3600 : 2750);

          const mActual = rhoActual * cellVol;
          const mExpected = rhoExpected * cellVol;
          rawActual[idx] = mActual;
          rawExpected[idx] = mExpected;
          sumActualRaw += mActual;
          sumExpectedRaw += mExpected;

          weightedX += wx * mActual;
          weightedY += wy * mActual;
          weightedZ += wz * mActual;
          idx++;
        }
      }
    }

    const normExpected = Math.max(1e-3, sumExpectedRaw);
    this.voxelMassRatio = clamp(sumActualRaw / normExpected, 0.05, 4.0);
    if (sumActualRaw > 1e-4) {
      this.comShift = [
        weightedX / sumActualRaw,
        weightedY / sumActualRaw,
        weightedZ / sumActualRaw,
      ];
    } else {
      this.comShift = [0, 0, 0];
    }

    // Store anomaly delta cells that meaningfully deviate from spherical symmetry
    this.anomalyCells = [];
    const muPerRaw = this.planetMu / normExpected;
    const minThresholdMu = this.planetMu * 0.00035;
    let quadSum = 0;

    idx = 0;
    for (let iz = 0; iz < N; iz++) {
      const wz = -halfSpan + (iz + 0.5) * step;
      for (let iy = 0; iy < N; iy++) {
        const wy = -halfSpan + (iy + 0.5) * step;
        for (let ix = 0; ix < N; ix++) {
          const wx = -halfSpan + (ix + 0.5) * step;
          const deltaMu = (rawActual[idx] - rawExpected[idx]) * muPerRaw;
          if (Math.abs(deltaMu) >= minThresholdMu) {
            this.anomalyCells.push({ x: wx, y: wy, z: wz, deltaMu });
            const r2 = wx * wx + wy * wy + wz * wz;
            quadSum += Math.abs(deltaMu) * r2;
          }
          idx++;
        }
      }
    }

    // Average density based on voxel ratio
    const approxSolidMeanRho =
      sumActualRaw > 1e-4 ? clamp((sumActualRaw / sphereVol) * (DEFAULT_PLANET_DENSITY / 2850), 800, 14000) : DEFAULT_PLANET_DENSITY;
    this.planetDensityKgM3 = approxSolidMeanRho;
    this.quadrupoleNorm = quadSum / Math.max(1e-5, this.planetMu * R0 * R0);
    this.synodicDirty = true;
  }

  /**
   * Evaluates the composite Eulerian gravitational potential Phi(x),
   * acceleration vector g(x) = -grad Phi(x), and 3x3 Tidal Gradient Tensor T(x).
   */
  public evaluateEulerianField(
    px: number,
    py: number,
    pz: number,
    excludeBodyId?: string,
    out: GravityFieldSample = {
      phi: 0,
      gx: 0,
      gy: 0,
      gz: 0,
      gMag: 0,
      tXX: 0,
      tYY: 0,
      tZZ: 0,
      tXY: 0,
      tXZ: 0,
      tYZ: 0,
      tidalStretchAccel: 0,
    },
  ): GravityFieldSample {
    const R0 = Math.max(0.05, this.gravityParams.referenceRadius);
    const muP = this.planetMu;

    let phi = 0;
    let gx = 0;
    let gy = 0;
    let gz = 0;
    let tXX = 0;
    let tYY = 0;
    let tZZ = 0;
    let tXY = 0;
    let tXZ = 0;
    let tYZ = 0;

    // 1. Primary Planet Monopole + Shell Theorem core
    const r2 = px * px + py * py + pz * pz;
    const r = Math.sqrt(r2);
    if (r >= R0) {
      const invR = 1 / Math.max(r, 1e-5);
      const invR3 = invR * invR * invR;
      const invR5 = invR3 * invR * invR;
      phi -= muP * invR;
      const f = -muP * invR3;
      gx += px * f;
      gy += py * f;
      gz += pz * f;

      // Exact exterior tidal tensor: T_ij = mu * (3 * x_i * x_j / r^5 - delta_ij / r^3)
      const c3 = 3 * muP * invR5;
      tXX += c3 * px * px - muP * invR3;
      tYY += c3 * py * py - muP * invR3;
      tZZ += c3 * pz * pz - muP * invR3;
      tXY += c3 * px * py;
      tXZ += c3 * px * pz;
      tYZ += c3 * py * pz;
    } else {
      const invR0 = 1 / R0;
      const invR03 = invR0 * invR0 * invR0;
      phi -= 0.5 * muP * invR0 * (3 - (r2 * invR0 * invR0));
      gx += -muP * invR03 * px;
      gy += -muP * invR03 * py;
      gz += -muP * invR03 * pz;

      tXX += -muP * invR03;
      tYY += -muP * invR03;
      tZZ += -muP * invR03;
    }

    // 2. Eulerian Voxel Mass Anomaly Cells (hollow tunnels, asymmetric craters, accreted ridges)
    const softCell2 = (R0 * 0.24) * (R0 * 0.24);
    for (let i = 0; i < this.anomalyCells.length; i++) {
      const c = this.anomalyCells[i];
      const dx = px - c.x;
      const dy = py - c.y;
      const dz = pz - c.z;
      const d2 = dx * dx + dy * dy + dz * dz + softCell2;
      const invD = 1 / Math.sqrt(d2);
      const invD3 = invD * invD * invD;
      const invD5 = invD3 * invD * invD;
      const dm = c.deltaMu;
      phi -= dm * invD;
      gx -= dm * dx * invD3;
      gy -= dm * dy * invD3;
      gz -= dm * dz * invD3;

      const c3 = 3 * dm * invD5;
      tXX += c3 * dx * dx - dm * invD3;
      tYY += c3 * dy * dy - dm * invD3;
      tZZ += c3 * dz * dz - dm * invD3;
      tXY += c3 * dx * dy;
      tXZ += c3 * dx * dz;
      tYZ += c3 * dy * dz;
    }

    // 3. Lagrangian N-Body Gravity Sources (coupled back into the Eulerian field!)
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (excludeBodyId && b.id === excludeBodyId) continue;
      if (Math.abs(b.mu) < 1e-10) continue;
      const dx = px - b.x;
      const dy = py - b.y;
      const dz = pz - b.z;
      const eps = Math.max(b.radius * 0.72, R0 * 0.04);
      const d2 = dx * dx + dy * dy + dz * dz + eps * eps;
      const invD = 1 / Math.sqrt(d2);
      const invD3 = invD * invD * invD;
      const invD5 = invD3 * invD * invD;
      const mu = b.mu; // negative for repulsor (white hole)!
      phi -= mu * invD;
      gx -= mu * dx * invD3;
      gy -= mu * dy * invD3;
      gz -= mu * dz * invD3;

      const c3 = 3 * mu * invD5;
      tXX += c3 * dx * dx - mu * invD3;
      tYY += c3 * dy * dy - mu * invD3;
      tZZ += c3 * dz * dz - mu * invD3;
      tXY += c3 * dx * dy;
      tXZ += c3 * dx * dz;
      tYZ += c3 * dy * dz;
    }

    out.phi = phi;
    out.gx = gx;
    out.gy = gy;
    out.gz = gz;
    out.gMag = Math.hypot(gx, gy, gz);
    out.tXX = tXX;
    out.tYY = tYY;
    out.tZZ = tZZ;
    out.tXY = tXY;
    out.tXZ = tXZ;
    out.tYZ = tYZ;
    out.tidalStretchAccel = computeMaxTidalEigenvalue(tXX, tYY, tZZ, tXY, tXZ, tYZ);
    return out;
  }

  public launchBody(opts: LaunchBodyOptions): LagrangianBody {
    const R0 = this.gravityParams.referenceRadius;
    const kind: BodyKind = opts.kind ?? 'moon';
    const spectralClass: SpectralClass | undefined =
      kind === 'star' ? opts.spectralClass ?? 'G' : undefined;
    const planetType: PlanetArchetype | undefined =
      kind === 'planet' ? opts.planetType ?? 'rocky' : undefined;

    const starMeta = spectralClass ? SPECTRAL_CLASS_PRESETS[spectralClass] : null;
    const planetMeta = planetType ? PLANET_ARCHETYPE_PRESETS[planetType] : null;

    const composition: BodyComposition =
      opts.composition ??
      (kind === 'star'
        ? 'plasma'
        : planetMeta
          ? planetMeta.composition
          : kind === 'comet'
            ? 'icy'
            : kind === 'singularity' || kind === 'repulsor'
              ? 'exotic'
              : 'silicate');
    const cMeta = COMPOSITION_PROPS[composition];

    const defaultRadius = starMeta
      ? R0 * starMeta.radiusPlanetMult
      : planetMeta
        ? R0 * planetMeta.radiusPlanetMult
        : kind === 'moon'
          ? R0 * 0.14
          : kind === 'comet'
            ? R0 * 0.085
            : R0 * 0.095;

    const radius = clamp(opts.radius ?? defaultRadius, R0 * 0.028, R0 * 1.45);
    const volRatio = Math.pow(radius / R0, 3);
    const densityKgM3 = planetMeta ? planetMeta.densityKgM3 : cMeta.density;
    const densityRatio = densityKgM3 / DEFAULT_PLANET_DENSITY;
    const massScale = clamp(opts.massScale ?? (planetMeta ? planetMeta.massScale : 1.0), 0.05, 100);

    let mu =
      opts.muOverride !== undefined
        ? opts.muOverride
        : starMeta
          ? this.planetMu * starMeta.muPlanetMult * (opts.massScale ?? 1.0)
          : this.planetMu * volRatio * densityRatio * massScale;

    if (kind === 'singularity') {
      mu = Math.max(Math.abs(mu), this.planetMu * 0.28 * (opts.massScale ?? 1.0));
    } else if (kind === 'repulsor') {
      mu = -Math.max(Math.abs(mu), this.planetMu * 0.16 * (opts.massScale ?? 1.0));
    }

    const massKg = Math.abs(mu) * this.kgPerMuUnit;
    const roche = computeRocheLimits(R0, this.planetDensityKgM3, densityKgM3);

    if (this.bodies.length >= MAX_BODIES) {
      let dropIdx = 0;
      let minM = Infinity;
      for (let i = 0; i < this.bodies.length; i++) {
        if (this.bodies[i].id === this.selectedBodyId || this.bodies[i].kind === 'star') continue;
        if (Math.abs(this.bodies[i].mu) < minM) {
          minM = Math.abs(this.bodies[i].mu);
          dropIdx = i;
        }
      }
      this.bodies.splice(dropIdx, 1);
    }

    const id = `body_${this.nextBodySeq++}`;
    const defaultLabel = starMeta
      ? `${starMeta.label}-${this.nextBodySeq - 1}`
      : planetMeta
        ? `${planetMeta.label}-${this.nextBodySeq - 1}`
        : kind === 'singularity'
          ? `黑洞奇点-${this.nextBodySeq - 1}`
          : kind === 'repulsor'
            ? `白洞-${this.nextBodySeq - 1}`
            : kind === 'comet'
              ? `彗星-${this.nextBodySeq - 1}`
              : kind === 'planetesimal'
                ? `星子-${this.nextBodySeq - 1}`
                : kind === 'asteroid'
                  ? `小行星-${this.nextBodySeq - 1}`
                  : `卫星-${this.nextBodySeq - 1}`;

    const evolutionStage: EvolutionStage = starMeta
      ? starMeta.stage
      : planetMeta
        ? planetMeta.stage
        : kind === 'singularity'
          ? 'black_hole'
          : 'minor_body';

    const colorHex = starMeta
      ? starMeta.colorHex
      : planetMeta
        ? planetMeta.colorHex
        : kind === 'singularity'
          ? '#8b5cf6'
          : kind === 'repulsor'
            ? '#22d3ee'
            : composition === 'icy'
              ? '#7dd3fc'
              : composition === 'iron'
                ? '#94a3b8'
                : '#c29b70';

    const hasRing = opts.hasRing ?? (planetMeta ? planetMeta.defaultRing : false);

    const body: LagrangianBody = {
      id,
      name: opts.name ?? defaultLabel,
      kind,
      composition,
      spectralClass,
      planetType,
      evolutionStage,
      luminositySolar: starMeta ? starMeta.luminositySolar : 0,
      fuelFraction: kind === 'star' ? clamp(opts.fuelFraction ?? 0.88, 0, 1) : 0,
      hasRing,
      ringInnerMult: 1.42,
      ringOuterMult: 2.35,
      colorHex,
      x: opts.x,
      y: opts.y,
      z: opts.z,
      vx: opts.vx,
      vy: opts.vy,
      vz: opts.vz,
      mu,
      massKg,
      radius,
      densityKgM3,
      tensileStrengthPa: cMeta.tensileStrengthPa,
      volatileFraction: planetMeta ? planetMeta.volatileFraction : cMeta.volatileFraction,
      temperatureK: starMeta ? starMeta.tempK : planetMeta ? planetMeta.defaultTempK : cMeta.defaultTempK,
      ageSec: 0,
      spinAngleRad: 0,
      spinRateRadS:
        kind === 'singularity' || kind === 'repulsor'
          ? 2.4
          : kind === 'star'
            ? 0.65
            : kind === 'planet'
              ? 0.55
              : 0.35,
      accretedCount: 0,
      orbitalEnergy: 0,
      specificAngularMomentum: 0,
      eccentricity: 0,
      semiMajorAxis: Math.hypot(opts.x, opts.y, opts.z),
      periapsis: Math.hypot(opts.x, opts.y, opts.z),
      apoapsis: Math.hypot(opts.x, opts.y, opts.z),
      orbitalParentId: opts.orbitalParentId ?? null,
      rocheFluidRadius: roche.fluidRocheR,
      rocheRigidRadius: roche.rigidRocheR,
      rocheFluidRatio: 1,
      rocheRigidRatio: 1,
      tidalStretchAccel: 0,
      tidalStressRatio: 0,
      ablationRateKgS: 0,
      regime:
        kind === 'star'
          ? 'stellar_primary'
          : kind === 'singularity' || kind === 'repulsor'
            ? 'attractor'
            : 'free_orbit',
      voxelSeed: (this.nextBodySeq * 2654435761) >>> 0,
      voxelVersion: 1,
      trail: new Float32Array(TRAIL_MAX_POINTS * 3),
      trailCount: 1,
      trailSampleTimer: 0,
    };
    body.trail[0] = opts.x;
    body.trail[1] = opts.y;
    body.trail[2] = opts.z;

    this.bodies.push(body);
    this.recomputeBodyOrbitalTelemetry(body);
    if (!this.selectedBodyId || kind === 'star' || kind === 'planet' || kind === 'moon') {
      this.selectedBodyId = body.id;
    }
    this.initialBaselineMassKg += massKg;
    this.synodicDirty = true;
    return body;
  }

  public spawnAccretionSwarm(
    centerX: number,
    centerY: number,
    centerZ: number,
    count = 36,
    spreadRadius?: number,
    composition: BodyComposition = 'silicate',
    orbitalBoost = 1.0,
  ): number {
    const R0 = this.gravityParams.referenceRadius;
    const rCenter = Math.max(R0 * 1.35, Math.hypot(centerX, centerY, centerZ));
    const spread = spreadRadius ?? R0 * 0.32;
    const vCirc = computeCircularSpeed(this.planetMu, rCenter) * orbitalBoost;

    // Tangential prograde direction around Y
    const tLen = Math.hypot(centerX, centerZ) || 1;
    const tx = -centerZ / tLen;
    const tz = centerX / tLen;
    const cMeta = COMPOSITION_PROPS[composition];

    let spawned = 0;
    for (let i = 0; i < count; i++) {
      if (this.fragments.length >= MAX_FRAGMENTS) {
        this.fragments.shift();
      }
      const ang = (i / Math.max(1, count)) * Math.PI * 2 + i * 0.618;
      const radFrac = 0.25 + 0.75 * ((i * 37 % 100) / 100);
      const offX = Math.cos(ang) * spread * radFrac;
      const offZ = Math.sin(ang) * spread * radFrac;
      const offY = (((i * 53) % 100) / 100 - 0.5) * spread * 0.32;

      const px = centerX + offX;
      const py = centerY + offY;
      const pz = centerZ + offZ;
      const pr = Math.max(R0 * 1.2, Math.hypot(px, py, pz));
      const localVCirc = computeCircularSpeed(this.planetMu, pr) * orbitalBoost;
      const pLen = Math.hypot(px, pz) || 1;
      const ptx = -pz / pLen;
      const ptz = px / pLen;

      // Slight radial perturbation + coherent orbital stream
      const fragR = R0 * (0.022 + ((i * 19) % 10) * 0.0018);
      const volRatio = Math.pow(fragR / R0, 3);
      const mu = this.planetMu * volRatio * (cMeta.density / DEFAULT_PLANET_DENSITY) * 1.6;
      const massKg = mu * this.kgPerMuUnit;

      this.fragments.push({
        x: px,
        y: py,
        z: pz,
        vx: (ptx * 0.88 + tx * 0.12) * localVCirc + (((i * 13) % 11) - 5) * 0.02 * vCirc,
        vy: (((i * 29) % 11) - 5) * 0.015 * vCirc,
        vz: (ptz * 0.88 + tz * 0.12) * localVCirc + (((i * 17) % 11) - 5) * 0.02 * vCirc,
        mu,
        massKg,
        radius: fragR,
        densityKgM3: cMeta.density,
        volatileFraction: cMeta.volatileFraction,
        temperatureK: cMeta.defaultTempK,
        composition,
        ageSec: 0,
        parentId: 'swarm',
      });
      this.initialBaselineMassKg += massKg;
      spawned++;
    }
    this.synodicDirty = true;
    return spawned;
  }

  public loadScenario(scenario: GravityScenarioId): void {
    this.clear();
    const R0 = this.gravityParams.referenceRadius;
    const scenarioNames: Record<GravityScenarioId, string> = {
      solar_system: '天枢 G2V 太阳系',
      binary_stars: '双星共振 · 环双星系',
      ringed_giant_showcase: '带环巨行星卫星群',
      protoplanetary_disk: '原行星星云涡旋盘',
      black_hole_accretion: '黑洞吸积系统 · 高偏心掠星',
      planetary_collision: '忒伊亚原行星碰撞场',
      stellar_endgame: '蓝超巨星 · 终极演化纪元',
      binary_moon: '双天然卫星共振系',
      roche_ring: '洛希极限冰彗星解体环',
      accretion_disk: '原行星吸积碎屑盘',
      l4_trojan: 'L4 特洛伊引力平衡系',
      hollow_anomaly: '体素重力异常低轨探测',
    };
    this.systemName = scenarioNames[scenario] ?? 'TerraSphere 引力沙盘';

    if (scenario === 'solar_system') {
      // 1. G-type Main-Sequence Sun on exact 2-body relative Keplerian orbit at 46*R0
      const sunR = R0 * 46;
      const sunMu = this.planetMu * SPECTRAL_CLASS_PRESETS.G.muPlanetMult;
      const vSunRel = computeCircularSpeed(this.planetMu + sunMu, sunR);
      const sun = this.launchBody({
        name: '中心恒星 · 天枢G2V',
        kind: 'star',
        spectralClass: 'G',
        x: sunR,
        y: R0 * 1.8,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vSunRel,
      });

      // 2. Inner molten lava planet orbiting the Sun at 14*R0 from Sun
      const p1Orb = R0 * 14;
      const vP1 = computeCircularSpeed(sun.mu, p1Orb);
      this.launchBody({
        name: '内轨熔岩星 · 赫菲斯托斯',
        kind: 'planet',
        planetType: 'lava',
        x: sun.x - p1Orb,
        y: sun.y + R0 * 0.4,
        z: sun.z,
        vx: sun.vx,
        vy: sun.vy + vP1 * 0.05,
        vz: sun.vz + vP1,
      });

      // 3. Ringed Gas Giant orbiting outside TerraSphere at 26*R0 from Sun (opposite phase)
      const p2Orb = R0 * 26;
      const vP2 = computeCircularSpeed(sun.mu, p2Orb);
      this.launchBody({
        name: '外轨环巨星 · 奥林匹斯',
        kind: 'planet',
        planetType: 'gas_giant',
        hasRing: true,
        x: sun.x + p2Orb * 0.72,
        y: sun.y - R0 * 0.6,
        z: sun.z + p2Orb * 0.69,
        vx: sun.vx - vP2 * 0.69,
        vy: sun.vy,
        vz: sun.vz + vP2 * 0.72,
      });

      // 4. TerraSphere's own natural Moon safely inside Hill sphere (3.4*R0 from TerraSphere!)
      const mOrb = R0 * 3.4;
      const vMoon = computeCircularSpeed(this.planetMu, mOrb);
      this.launchBody({
        name: '主星近地卫星 · 塞勒涅',
        kind: 'moon',
        composition: 'silicate',
        x: -mOrb,
        y: R0 * 0.25,
        z: 0,
        vx: 0,
        vy: vMoon * 0.08,
        vz: vMoon,
        radius: R0 * 0.16,
        massScale: 2.2,
      });

      // 5. Outer icy planet/comet on inclined eccentric orbit around Sun
      const cOrb = R0 * 32;
      const vCom = computeCircularSpeed(sun.mu, cOrb) * 0.78;
      this.launchBody({
        name: '长周期冰彗星 · 哈雷',
        kind: 'comet',
        composition: 'icy',
        x: sun.x,
        y: sun.y + R0 * 4.5,
        z: sun.z - cOrb,
        vx: sun.vx + vCom,
        vy: sun.vy - vCom * 0.12,
        vz: sun.vz,
        radius: R0 * 0.11,
      });
      this.selectedBodyId = sun.id;
    } else if (scenario === 'binary_stars') {
      // Binary star pair orbiting each other + circumbinary ocean planet
      const dStar = R0 * 36;
      const muA = this.planetMu * SPECTRAL_CLASS_PRESETS.G.muPlanetMult;
      const muB = this.planetMu * SPECTRAL_CLASS_PRESETS.K.muPlanetMult;
      const vA = computeCircularSpeed(this.planetMu + muA, dStar);
      const starA = this.launchBody({
        name: '主恒星 · 太阳型G',
        kind: 'star',
        spectralClass: 'G',
        x: dStar,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vA,
      });

      const sepBin = R0 * 11.5;
      const vBin = computeCircularSpeed(starA.mu + muB, sepBin);
      this.launchBody({
        name: '伴星 · 橙矮星K',
        kind: 'star',
        spectralClass: 'K',
        x: starA.x + sepBin,
        y: R0 * 0.5,
        z: 0,
        vx: starA.vx,
        vy: starA.vy + vBin * 0.08,
        vz: starA.vz - vBin,
      });

      const pOrb = R0 * 24;
      const vP = computeCircularSpeed(starA.mu + muB, pOrb);
      this.launchBody({
        name: '环双星海洋行星',
        kind: 'planet',
        planetType: 'ocean',
        x: starA.x,
        y: R0 * 1.2,
        z: -pOrb,
        vx: starA.vx + vP,
        vy: starA.vy,
        vz: starA.vz,
      });
      this.selectedBodyId = starA.id;
    } else if (scenario === 'planetary_collision') {
      // Two proto-planets on grazing converging orbits producing magma flash + accretion ejecta!
      const r1 = R0 * 3.6;
      const v1 = computeCircularSpeed(this.planetMu, r1);
      this.launchBody({
        name: '原行星 · 忒伊亚',
        kind: 'planet',
        planetType: 'rocky',
        x: r1,
        y: 0,
        z: r1 * 0.25,
        vx: -v1 * 0.08,
        vy: 0,
        vz: -v1 * 1.05,
        radius: R0 * 0.27,
        massScale: 2.4,
      });
      this.launchBody({
        name: '原行星 · 俄尔甫斯',
        kind: 'planet',
        planetType: 'ocean',
        x: r1 * 0.82,
        y: R0 * 0.04,
        z: -r1 * 0.22,
        vx: v1 * 0.72,
        vy: -v1 * 0.02,
        vz: v1 * 0.82,
        radius: R0 * 0.23,
        massScale: 1.8,
      });
      const rMoon = R0 * 5.6;
      const vM = computeCircularSpeed(this.planetMu, rMoon);
      this.launchBody({
        name: '外围冰巨卫',
        kind: 'planet',
        planetType: 'ice_giant',
        hasRing: true,
        x: -rMoon,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: vM,
        radius: R0 * 0.32,
        massScale: 2.6,
      });
    } else if (scenario === 'stellar_endgame') {
      // Luminous massive Blue Star near end of main sequence -> imminent Red Giant / Supernova evolution!
      const dStar = R0 * 34;
      const muB = this.planetMu * SPECTRAL_CLASS_PRESETS.B.muPlanetMult;
      const vB = computeCircularSpeed(this.planetMu + muB, dStar);
      const starB = this.launchBody({
        name: '晚年蓝巨星 · 参宿七',
        kind: 'star',
        spectralClass: 'B',
        fuelFraction: 0.06,
        x: dStar,
        y: R0 * 1.4,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vB,
      });
      const rG = R0 * 14.5;
      const vG = computeCircularSpeed(starB.mu, rG);
      this.launchBody({
        name: '炽热气态巨行星',
        kind: 'planet',
        planetType: 'gas_giant',
        hasRing: true,
        x: starB.x - rG,
        y: starB.y,
        z: 0,
        vx: starB.vx,
        vy: starB.vy,
        vz: starB.vz + vG,
      });
      this.selectedBodyId = starB.id;
    } else if (scenario === 'binary_moon') {
      const r1 = R0 * 2.75;
      const v1 = computeCircularSpeed(this.planetMu, r1);
      this.launchBody({
        name: '内卫·泰坦核',
        kind: 'moon',
        composition: 'iron',
        x: r1,
        y: 0,
        z: 0,
        vx: 0,
        vy: v1 * 0.06,
        vz: -v1,
        radius: R0 * 0.19,
        massScale: 2.8,
      });
      const r2 = R0 * 4.35;
      const v2 = computeCircularSpeed(this.planetMu, r2);
      this.launchBody({
        name: '外卫·冰晶环月',
        kind: 'moon',
        composition: 'icy',
        x: -r2 * 0.7,
        y: R0 * 0.25,
        z: r2 * 0.7,
        vx: -v2 * 0.72,
        vy: 0,
        vz: -v2 * 0.72,
        radius: R0 * 0.14,
        massScale: 1.5,
      });
    } else if (scenario === 'roche_ring') {
      // Launch an icy comet descending cleanly across the Fluid Roche limit!
      const rC = R0 * 2.35;
      const vCirc = computeCircularSpeed(this.planetMu, rC);
      this.launchBody({
        name: '洛希临界冰彗星',
        kind: 'comet',
        composition: 'icy',
        x: rC,
        y: 0.15 * R0,
        z: 0,
        vx: -vCirc * 0.12,
        vy: 0,
        vz: -vCirc * 0.88,
        radius: R0 * 0.17,
        massScale: 1.2,
      });
      // Outer shepherd moonlet
      const rM = R0 * 4.1;
      const vM = computeCircularSpeed(this.planetMu, rM);
      this.launchBody({
        name: '牧羊犬卫星',
        kind: 'moon',
        composition: 'silicate',
        x: -rM,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: vM,
        radius: R0 * 0.13,
        massScale: 2.0,
      });
    } else if (scenario === 'accretion_disk') {
      // Dense self-gravitating ring clouds that accrete into newly born planetesimals/moons
      const rRing = R0 * 3.15;
      this.spawnAccretionSwarm(rRing, 0, 0, 32, R0 * 0.28, 'silicate', 1.0);
      this.spawnAccretionSwarm(-rRing * 0.9, R0 * 0.08, rRing * 0.42, 28, R0 * 0.26, 'icy', 1.0);
      this.spawnAccretionSwarm(0, -R0 * 0.06, -rRing, 24, R0 * 0.24, 'silicate', 1.0);
    } else if (scenario === 'l4_trojan') {
      const rMoon = R0 * 3.2;
      const vMoon = computeCircularSpeed(this.planetMu, rMoon);
      this.launchBody({
        name: '主卫·L参考星',
        kind: 'moon',
        composition: 'iron',
        x: rMoon,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vMoon,
        radius: R0 * 0.22,
        massScale: 6.5,
      });
      // Place Trojan asteroid right at L4 (+60 deg ahead in orbital direction: since v is -Z, ahead is -60 deg angle in XZ)
      const angleL4 = -Math.PI / 3;
      const lx = Math.cos(angleL4) * rMoon;
      const lz = Math.sin(angleL4) * rMoon;
      const lvx = Math.sin(angleL4) * vMoon;
      const lvz = -Math.cos(angleL4) * vMoon;
      this.launchBody({
        name: 'L4 特洛伊小行星',
        kind: 'asteroid',
        composition: 'silicate',
        x: lx,
        y: 0,
        z: lz,
        vx: lvx,
        vy: 0,
        vz: lvz,
        radius: R0 * 0.085,
        massScale: 0.3,
      });
    } else if (scenario === 'hollow_anomaly') {
      // Close low polar/equatorial probe satellite sensitive to voxel mass anomalies
      const rOrb = R0 * 1.85;
      const vOrb = computeCircularSpeed(this.planetMu, rOrb);
      this.launchBody({
        name: '重力异常探星',
        kind: 'asteroid',
        composition: 'iron',
        x: rOrb,
        y: 0,
        z: 0,
        vx: 0,
        vy: vOrb * 0.22,
        vz: -vOrb * 0.98,
        radius: R0 * 0.09,
        massScale: 0.8,
      });
    } else if (scenario === 'ringed_giant_showcase') {
      this.primaryOriginLocked = false;
      const g1R = R0 * 24;
      const vG1 = computeCircularSpeed(this.planetMu, g1R);
      const giant1 = this.launchBody({
        name: '萨图努斯 · 黄金环星',
        kind: 'planet',
        planetType: 'gas_giant',
        hasRing: true,
        x: g1R,
        y: R0 * 0.8,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vG1,
        radius: R0 * 0.85,
        massScale: 9.5,
      });
      this.addDebrisBelt({
        name: '黄金主冰环',
        hostBodyId: giant1.id,
        innerRadius: giant1.radius * 1.65,
        outerRadius: giant1.radius * 3.8,
        inclinationRad: 0.24,
        ascendingNodeRad: 0.4,
        count: 340,
        speedMult: 1.0,
        style: 'icy',
        colorHex: '#fde68a',
      });
      for (let m = 0; m < 3; m++) {
        const mr = giant1.radius * (4.4 + m * 2.1);
        const vm = computeCircularSpeed(giant1.mu, mr);
        const ang = m * 2.1;
        this.launchBody({
          name: `环星卫-${m + 1}`,
          kind: 'moon',
          composition: m % 2 === 0 ? 'icy' : 'silicate',
          x: giant1.x + Math.cos(ang) * mr,
          y: giant1.y + (m - 1) * R0 * 0.35,
          z: giant1.z + Math.sin(ang) * mr,
          vx: giant1.vx - Math.sin(ang) * vm,
          vy: giant1.vy,
          vz: giant1.vz + Math.cos(ang) * vm,
          radius: R0 * (0.14 + (m === 1 ? 0.05 : 0)),
          massScale: 1.4,
          orbitalParentId: giant1.id,
        });
      }

      const g2R = R0 * 36;
      const vG2 = computeCircularSpeed(this.planetMu, g2R);
      const giant2 = this.launchBody({
        name: '波塞冬 · 青冰巨星',
        kind: 'planet',
        planetType: 'ice_giant',
        hasRing: true,
        x: -g2R * 0.82,
        y: -R0 * 1.2,
        z: g2R * 0.57,
        vx: -vG2 * 0.57,
        vy: 0,
        vz: -vG2 * 0.82,
        radius: R0 * 0.62,
        massScale: 5.2,
      });
      this.addDebrisBelt({
        name: '青冰碎屑环',
        hostBodyId: giant2.id,
        innerRadius: giant2.radius * 1.75,
        outerRadius: giant2.radius * 3.4,
        inclinationRad: 0.48,
        ascendingNodeRad: 1.2,
        count: 260,
        speedMult: 0.95,
        style: 'icy',
        colorHex: '#67e8f9',
      });
      this.addDebrisBelt({
        name: '外围柯伊伯带',
        hostBodyId: null,
        innerRadius: R0 * 44,
        outerRadius: R0 * 58,
        inclinationRad: 0.08,
        ascendingNodeRad: 0.1,
        count: 420,
        speedMult: 0.85,
        style: 'dust',
        colorHex: '#93c5fd',
      });
      this.selectedBodyId = giant1.id;
    } else if (scenario === 'protoplanetary_disk') {
      this.primaryOriginLocked = false;
      const sunR = R0 * 38;
      const sunMu = this.planetMu * SPECTRAL_CLASS_PRESETS.F.muPlanetMult;
      const vSun = computeCircularSpeed(this.planetMu + sunMu, sunR);
      const sun = this.launchBody({
        name: '新生恒星 · 黎明F5',
        kind: 'star',
        spectralClass: 'F',
        x: sunR,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vSun,
      });
      this.addDebrisBelt({
        name: '内热尘埃盘',
        hostBodyId: sun.id,
        innerRadius: R0 * 6,
        outerRadius: R0 * 18,
        inclinationRad: 0.04,
        ascendingNodeRad: 0,
        count: 460,
        speedMult: 1.2,
        style: 'accretion',
        colorHex: '#fb923c',
      });
      this.addDebrisBelt({
        name: '外围星云冰盘',
        hostBodyId: sun.id,
        innerRadius: R0 * 20,
        outerRadius: R0 * 46,
        inclinationRad: 0.09,
        ascendingNodeRad: 0.8,
        count: 580,
        speedMult: 0.85,
        style: 'dust',
        colorHex: '#38bdf8',
      });
      const protoTypes: PlanetArchetype[] = ['lava', 'rocky', 'ocean', 'gas_giant', 'ice_giant'];
      for (let i = 0; i < protoTypes.length; i++) {
        const pr = R0 * (10 + i * 7.2);
        const vp = computeCircularSpeed(sun.mu, pr);
        const ang = i * 1.45;
        this.launchBody({
          name: `原行星胚胎-${i + 1}`,
          kind: 'planet',
          planetType: protoTypes[i],
          hasRing: protoTypes[i] === 'gas_giant' || protoTypes[i] === 'ice_giant',
          x: sun.x + Math.cos(ang) * pr,
          y: sun.y + ((i % 2) * 2 - 1) * R0 * 0.4,
          z: sun.z + Math.sin(ang) * pr,
          vx: sun.vx - Math.sin(ang) * vp,
          vy: sun.vy,
          vz: sun.vz + Math.cos(ang) * vp,
          orbitalParentId: sun.id,
        });
      }
      this.selectedBodyId = sun.id;
    } else if (scenario === 'black_hole_accretion') {
      this.primaryOriginLocked = false;
      const bhDist = R0 * 42;
      const bhMu = this.planetMu * 95;
      const vBh = computeCircularSpeed(this.planetMu + bhMu, bhDist);
      const bh = this.launchBody({
        name: '卡冈图雅 · 黑洞奇点',
        kind: 'singularity',
        composition: 'exotic',
        hasRing: true,
        x: bhDist,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: -vBh,
        radius: R0 * 0.92,
        muOverride: bhMu,
      });
      this.addDebrisBelt({
        name: '炽热吸积内盘',
        hostBodyId: bh.id,
        innerRadius: bh.radius * 2.2,
        outerRadius: R0 * 14,
        inclinationRad: 0.16,
        ascendingNodeRad: 0.3,
        count: 600,
        speedMult: 1.55,
        style: 'accretion',
        colorHex: '#f59e0b',
      });
      this.addDebrisBelt({
        name: '引力透镜外尘环',
        hostBodyId: bh.id,
        innerRadius: R0 * 16,
        outerRadius: R0 * 30,
        inclinationRad: 0.22,
        ascendingNodeRad: 1.5,
        count: 380,
        speedMult: 1.0,
        style: 'dust',
        colorHex: '#818cf8',
      });
      const kOrb = R0 * 19;
      const vK = computeCircularSpeed(bh.mu, kOrb);
      this.launchBody({
        name: '吸积伴星 · 橙矮K',
        kind: 'star',
        spectralClass: 'K',
        x: bh.x - kOrb,
        y: bh.y + R0 * 2.4,
        z: bh.z,
        vx: bh.vx,
        vy: bh.vy + vK * 0.1,
        vz: bh.vz + vK * 0.92,
        orbitalParentId: bh.id,
      });
      const nsOrb = R0 * 27;
      const vNs = computeCircularSpeed(bh.mu, nsOrb);
      this.launchBody({
        name: '高偏心脉冲星',
        kind: 'star',
        spectralClass: 'neutron',
        x: bh.x,
        y: bh.y - R0 * 3.0,
        z: bh.z + nsOrb,
        vx: bh.vx + vNs * 0.84,
        vy: bh.vy - vNs * 0.12,
        vz: bh.vz,
        orbitalParentId: bh.id,
      });
      this.selectedBodyId = bh.id;
    }

    // Add lush default debris belts to classic star-system presets
    if (scenario === 'solar_system') {
      this.primaryOriginLocked = false;
      const sun = this.bodies.find((b) => b.kind === 'star');
      if (sun) {
        this.addDebrisBelt({
          name: '主小行星带',
          hostBodyId: sun.id,
          innerRadius: R0 * 18.5,
          outerRadius: R0 * 22.8,
          inclinationRad: 0.05,
          ascendingNodeRad: 0.2,
          count: 420,
          speedMult: 1.0,
          style: 'rocky',
          colorHex: '#a8a29e',
        });
        this.addDebrisBelt({
          name: '外太阳系冰晶带',
          hostBodyId: sun.id,
          innerRadius: R0 * 36,
          outerRadius: R0 * 48,
          inclinationRad: 0.08,
          ascendingNodeRad: 1.1,
          count: 380,
          speedMult: 0.85,
          style: 'icy',
          colorHex: '#7dd3fc',
        });
      }
    } else if (scenario === 'binary_stars') {
      this.primaryOriginLocked = false;
      const starA = this.bodies.find((b) => b.kind === 'star');
      if (starA) {
        this.addDebrisBelt({
          name: '环双星原行星盘',
          hostBodyId: starA.id,
          innerRadius: R0 * 28,
          outerRadius: R0 * 42,
          inclinationRad: 0.07,
          ascendingNodeRad: 0.5,
          count: 460,
          speedMult: 0.92,
          style: 'dust',
          colorHex: '#fbbf24',
        });
      }
    }

    this.synodicDirty = true;
    this.updateSynodicAnalysis();
  }

  private isVirtualFrameId(id: string | null): boolean {
    return id === 'barycenter' || (id !== null && /^lagrange:L[1-5]$/.test(id));
  }

  public computePrimaryBarycenter(): {
    origin: [number, number, number];
    velocity: [number, number, number];
    axisU: [number, number, number];
    axisV: [number, number, number];
    axisN: [number, number, number];
    omegaRadS: number;
    label: string;
    totalMu: number;
  } {
    const valid = this.bodies
      .filter((b) => b.kind !== 'repulsor' && b.mu > 0)
      .sort((a, b) => b.mu - a.mu);

    const terraMass = this.planetMu;
    // Candidate 1 & 2: compare top two bodies against TerraSphere
    if (valid.length === 0) {
      return {
        origin: [0, 0, 0],
        velocity: [0, 0, 0],
        axisU: [1, 0, 0],
        axisV: [0, 0, 1],
        axisN: [0, 1, 0],
        omegaRadS: 0,
        label: 'TerraSphere 质心',
        totalMu: terraMass,
      };
    }

    const b1 = valid[0];
    const b2 = valid.length >= 2 && valid[1].mu >= terraMass * 0.5 ? valid[1] : null;

    const m1 = b1.mu;
    const x1 = b1.x;
    const y1 = b1.y;
    const z1 = b1.z;
    const vx1 = b1.vx;
    const vy1 = b1.vy;
    const vz1 = b1.vz;

    const m2 = b2 ? b2.mu : terraMass;
    const x2 = b2 ? b2.x : 0;
    const y2 = b2 ? b2.y : 0;
    const z2 = b2 ? b2.z : 0;
    const vx2 = b2 ? b2.vx : 0;
    const vy2 = b2 ? b2.vy : 0;
    const vz2 = b2 ? b2.vz : 0;

    const totM = Math.max(1e-6, m1 + m2);
    const ox = (m1 * x1 + m2 * x2) / totM;
    const oy = (m1 * y1 + m2 * y2) / totM;
    const oz = (m1 * z1 + m2 * z2) / totM;
    const ovx = (m1 * vx1 + m2 * vx2) / totM;
    const ovy = (m1 * vy1 + m2 * vy2) / totM;
    const ovz = (m1 * vz1 + m2 * vz2) / totM;

    const rx = x2 - x1;
    const ry = y2 - y1;
    const rz = z2 - z1;
    const rLen = Math.hypot(rx, ry, rz);

    let ux = 1;
    let uy = 0;
    let uz = 0;
    let nx = 0;
    let ny = 1;
    let nz = 0;
    let vx = 0;
    let vy = 0;
    let vz = 1;
    let omegaRadS = 0;

    if (rLen > 1e-4) {
      ux = rx / rLen;
      uy = ry / rLen;
      uz = rz / rLen;
      const rvx = vx2 - vx1;
      const rvy = vy2 - vy1;
      const rvz = vz2 - vz1;
      const hx = ry * rvz - rz * rvy;
      const hy = rz * rvx - rx * rvz;
      const hz = rx * rvy - ry * rvx;
      const hLen = Math.hypot(hx, hy, hz);
      if (hLen > 1e-4) {
        nx = hx / hLen;
        ny = hy / hLen;
        nz = hz / hLen;
        omegaRadS = hLen / (rLen * rLen);
      } else {
        omegaRadS = Math.sqrt(totM / Math.pow(rLen, 3));
      }
      vx = ny * uz - nz * uy;
      vy = nz * ux - nx * uz;
      vz = nx * uy - ny * ux;
      const vLen = Math.hypot(vx, vy, vz) || 1;
      vx /= vLen;
      vy /= vLen;
      vz /= vLen;
    }

    return {
      origin: [ox, oy, oz],
      velocity: [ovx, ovy, ovz],
      axisU: [ux, uy, uz],
      axisV: [vx, vy, vz],
      axisN: [nx, ny, nz],
      omegaRadS,
      label: b2 ? `${b1.name} + ${b2.name} 双星质心` : `${b1.name} + TerraSphere 质心`,
      totalMu: totM,
    };
  }

  public setCoordinateFrameLock(bodyId: string | null, corotating?: boolean): LockedFrameBasis {
    if (bodyId !== null && !this.isVirtualFrameId(bodyId) && !this.bodies.some((b) => b.id === bodyId)) {
      this.lockedFrameBodyId = null;
    } else {
      this.lockedFrameBodyId = bodyId;
    }
    if (corotating !== undefined) {
      this.frameLockCorotating = corotating;
    }
    this.synodicDirty = true;
    this.updateSynodicAnalysis();
    return this.getLockedFrameBasis();
  }

  public getLockedFrameBasis(): LockedFrameBasis {
    if (this.lockedFrameBodyId === 'barycenter') {
      const bary = this.computePrimaryBarycenter();
      return {
        bodyId: 'barycenter',
        bodyName: `质心系 · ${bary.label}`,
        bodyKind: 'barycenter',
        corotating: this.frameLockCorotating,
        origin: bary.origin,
        velocity: bary.velocity,
        axisU: this.frameLockCorotating ? bary.axisU : [1, 0, 0],
        axisV: this.frameLockCorotating ? bary.axisV : [0, 0, 1],
        axisN: this.frameLockCorotating ? bary.axisN : [0, 1, 0],
        omegaRadS: this.frameLockCorotating ? bary.omegaRadS : 0,
        parentBodyId: null,
        parentBodyName: '双体系统公共质心',
      };
    }

    if (this.lockedFrameBodyId && /^lagrange:L[1-5]$/.test(this.lockedFrameBodyId)) {
      const lId = this.lockedFrameBodyId.slice('lagrange:'.length) as 'L1' | 'L2' | 'L3' | 'L4' | 'L5';
      const syn = this.synodicCache;
      const lp = syn.lagrangePoints.find((pt) => pt.id === lId);
      if (lp) {
        const bary = this.computePrimaryBarycenter();
        const rx = lp.x - bary.origin[0];
        const ry = lp.y - bary.origin[1];
        const rz = lp.z - bary.origin[2];
        const ox = syn.omegaRadS * syn.axisN[0];
        const oy = syn.omegaRadS * syn.axisN[1];
        const oz = syn.omegaRadS * syn.axisN[2];
        const vRotX = oy * rz - oz * ry;
        const vRotY = oz * rx - ox * rz;
        const vRotZ = ox * ry - oy * rx;

        return {
          bodyId: this.lockedFrameBodyId,
          bodyName: `${lId} 拉格朗日平衡点`,
          bodyKind: 'lagrange',
          corotating: this.frameLockCorotating,
          origin: [lp.x, lp.y, lp.z],
          velocity: [bary.velocity[0] + vRotX, bary.velocity[1] + vRotY, bary.velocity[2] + vRotZ],
          axisU: this.frameLockCorotating ? [...syn.axisU] : [1, 0, 0],
          axisV: this.frameLockCorotating ? [...syn.axisV] : [0, 0, 1],
          axisN: this.frameLockCorotating ? [...syn.axisN] : [0, 1, 0],
          omegaRadS: this.frameLockCorotating ? syn.omegaRadS : 0,
          parentBodyId: syn.referenceBodyId,
          parentBodyName: syn.referenceBodyName || 'TerraSphere',
        };
      }
    }

    const lockB = this.lockedFrameBodyId
      ? this.bodies.find((b) => b.id === this.lockedFrameBodyId) ?? null
      : null;

    if (!lockB) {
      if (this.lockedFrameBodyId !== null) {
        this.lockedFrameBodyId = null;
      }
      return {
        bodyId: null,
        bodyName: 'TerraSphere 原点坐标系',
        bodyKind: 'terrasphere',
        corotating: false,
        origin: [0, 0, 0],
        velocity: [0, 0, 0],
        axisU: [1, 0, 0],
        axisV: [0, 0, 1],
        axisN: [0, 1, 0],
        omegaRadS: 0,
        parentBodyId: null,
        parentBodyName: '宇宙惯性基准',
      };
    }

    const parent = lockB.orbitalParentId
      ? this.bodies.find((p) => p.id === lockB.orbitalParentId) ?? null
      : null;

    let ux = 1;
    let uy = 0;
    let uz = 0;
    let nx = 0;
    let ny = 1;
    let nz = 0;
    let vx = 0;
    let vy = 0;
    let vz = 1;
    let omegaRadS = 0;

    if (this.frameLockCorotating) {
      const px = parent ? parent.x : 0;
      const py = parent ? parent.y : 0;
      const pz = parent ? parent.z : 0;
      const pvx = parent ? parent.vx : 0;
      const pvy = parent ? parent.vy : 0;
      const pvz = parent ? parent.vz : 0;

      const rx = lockB.x - px;
      const ry = lockB.y - py;
      const rz = lockB.z - pz;
      const rLen = Math.hypot(rx, ry, rz);

      if (rLen > 1e-4) {
        ux = rx / rLen;
        uy = ry / rLen;
        uz = rz / rLen;

        const rvx = lockB.vx - pvx;
        const rvy = lockB.vy - pvy;
        const rvz = lockB.vz - pvz;

        const hx = ry * rvz - rz * rvy;
        const hy = rz * rvx - rx * rvz;
        const hz = rx * rvy - ry * rvx;
        const hLen = Math.hypot(hx, hy, hz);
        if (hLen > 1e-4) {
          nx = hx / hLen;
          ny = hy / hLen;
          nz = hz / hLen;
          omegaRadS = hLen / (rLen * rLen);
        } else {
          // Degenerate radial fallback: construct perpendicular orbital normal near world Y
          const dotY = Math.abs(ux * 0 + uy * 1 + uz * 0);
          const refAx: [number, number, number] = dotY > 0.9 ? [0, 0, 1] : [0, 1, 0];
          const tx = uy * refAx[2] - uz * refAx[1];
          const ty = uz * refAx[0] - ux * refAx[2];
          const tz = ux * refAx[1] - uy * refAx[0];
          const tLen = Math.hypot(tx, ty, tz) || 1;
          nx = tx / tLen;
          ny = ty / tLen;
          nz = tz / tLen;
        }

        // V = N x U (tangent orthogonal to radial U & pole N)
        vx = ny * uz - nz * uy;
        vy = nz * ux - nx * uz;
        vz = nx * uy - ny * ux;
        const vLen = Math.hypot(vx, vy, vz) || 1;
        vx /= vLen;
        vy /= vLen;
        vz /= vLen;
      }
    }

    return {
      bodyId: lockB.id,
      bodyName: lockB.name,
      bodyKind: lockB.kind,
      corotating: this.frameLockCorotating,
      origin: [lockB.x, lockB.y, lockB.z],
      velocity: [lockB.vx, lockB.vy, lockB.vz],
      axisU: [ux, uy, uz],
      axisV: [vx, vy, vz],
      axisN: [nx, ny, nz],
      omegaRadS,
      parentBodyId: parent ? parent.id : null,
      parentBodyName: parent ? parent.name : 'TerraSphere',
    };
  }

  public worldToLockedFrame(
    x: number,
    y: number,
    z: number,
    vx = 0,
    vy = 0,
    vz = 0,
    frame: LockedFrameBasis = this.getLockedFrameBasis(),
  ): { x: number; y: number; z: number; vx: number; vy: number; vz: number } {
    return transformWorldToLockedFrame(x, y, z, vx, vy, vz, frame);
  }

  public lockedFrameToWorld(
    lx: number,
    ly: number,
    lz: number,
    lvx = 0,
    lvy = 0,
    lvz = 0,
    frame: LockedFrameBasis = this.getLockedFrameBasis(),
  ): { x: number; y: number; z: number; vx: number; vy: number; vz: number } {
    return transformLockedFrameToWorld(lx, ly, lz, lvx, lvy, lvz, frame);
  }

  public clear(): void {
    this.systemName = '自由深空沙盘';
    this.bodies = [];
    this.fragments = [];
    this.debrisBelts = [];
    this.selectedBodyId = null;
    this.lockedFrameBodyId = null;
    this.primaryPos = [0, 0, 0];
    this.primaryVel = [0, 0, 0];
    this.primaryTrailCount = 0;
    this.primaryTrailTimer = 0;
    this.recentEvents = [];
    this.telemetryHistory = [];
    this.historySampleTimer = 0;
    this.baselineOrbitalEnergy = null;
    this.initialBaselineMassKg = this.getEffectivePlanetMassKg();
    this.planetMassDeltaKg = 0;
    this.atmosVolatileGainKg = 0;
    this.tidalShedRateSmoothed = 0;
    this.ablationRateSmoothed = 0;
    this.impactSolidRateSmoothed = 0;
    this.accretionRateSmoothed = 0;
    this.synodicDirty = true;
  }

  public setPrimaryOriginLocked(locked: boolean, resetToOrigin = false): void {
    this.primaryOriginLocked = locked;
    if (locked) {
      this.primaryVel = [0, 0, 0];
      if (resetToOrigin) {
        const dx = this.primaryPos[0];
        const dy = this.primaryPos[1];
        const dz = this.primaryPos[2];
        if (Math.hypot(dx, dy, dz) > 1e-4) {
          this.primaryPos = [0, 0, 0];
          this.primaryTrailCount = 0;
        }
      }
    }
    this.synodicDirty = true;
  }

  public dragPrimaryPlanet(dx: number, dy: number, dz: number, moveWithChildren = false): void {
    if (this.primaryOriginLocked) return;
    if (!Number.isFinite(dx) || !Number.isFinite(dy) || !Number.isFinite(dz)) return;
    this.primaryPos[0] += dx;
    this.primaryPos[1] += dy;
    this.primaryPos[2] += dz;
    // All external bodies live in TerraSphere-relative coords, so shifting TerraSphere by +d
    // shifts every non-child body by -d in TerraSphere's local frame.
    for (const b of this.bodies) {
      const isDirectChild = b.orbitalParentId === null && moveWithChildren && b.kind === 'moon';
      if (isDirectChild) continue;
      b.x -= dx;
      b.y -= dy;
      b.z -= dz;
      // Keep existing trails aligned in inertial space
      for (let k = 0; k < b.trailCount; k++) {
        b.trail[k * 3] -= dx;
        b.trail[k * 3 + 1] -= dy;
        b.trail[k * 3 + 2] -= dz;
      }
    }
    this.synodicDirty = true;
  }

  public addDebrisBelt(opts: Omit<DebrisBelt, 'id' | 'seed'> & { seed?: number }): DebrisBelt {
    const id = `belt_${this.nextBeltSeq++}`;
    const belt: DebrisBelt = {
      ...opts,
      id,
      count: clamp(Math.round(opts.count), 40, 800),
      innerRadius: Math.max(0.4, opts.innerRadius),
      outerRadius: Math.max(opts.innerRadius + 0.5, opts.outerRadius),
      seed: opts.seed ?? ((this.nextBeltSeq * 1103515245 + 12345) >>> 0),
    };
    this.debrisBelts.push(belt);
    return belt;
  }

  public removeDebrisBelt(id: string): boolean {
    const idx = this.debrisBelts.findIndex((b) => b.id === id);
    if (idx < 0) return false;
    this.debrisBelts.splice(idx, 1);
    return true;
  }

  public clearDebrisBelts(): void {
    this.debrisBelts = [];
  }

  public setBodyParent(id: string, parentId: string | null): boolean {
    if (parentId === id) return false;
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    if (parentId !== null && !this.bodies.some((item) => item.id === parentId)) return false;
    b.orbitalParentId = parentId;
    b.manualParent = true;
    this.recomputeBodyOrbitalTelemetry(b);
    this.synodicDirty = true;
    return true;
  }

  public duplicateBody(id: string): LagrangianBody | null {
    const src = this.bodies.find((item) => item.id === id);
    if (!src) return null;
    const offset = Math.max(src.radius * 3.2, this.gravityParams.referenceRadius * 1.4);
    const clone = this.launchBody({
      name: `${src.name} 副本`,
      kind: src.kind,
      composition: src.composition,
      spectralClass: src.spectralClass,
      planetType: src.planetType,
      hasRing: src.hasRing,
      x: src.x + offset,
      y: src.y,
      z: src.z + offset * 0.4,
      vx: src.vx,
      vy: src.vy,
      vz: src.vz,
      radius: src.radius,
      muOverride: src.mu,
      fuelFraction: src.fuelFraction,
      orbitalParentId: src.orbitalParentId,
    });
    clone.spinRateRadS = src.spinRateRadS;
    clone.colorHex = src.colorHex;
    clone.manualParent = src.manualParent;
    return clone;
  }

  public toggleBodyFrozen(id: string): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    b.frozen = !b.frozen;
    if (b.frozen) {
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
    }
    return b.frozen;
  }

  public toggleBodyOrbitVisibility(id: string): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    b.hideOrbit = !b.hideOrbit;
    return !b.hideOrbit;
  }

  public computeCircularVelocityVector(
    px: number,
    py: number,
    pz: number,
    parentId?: string | null,
  ): { vx: number; vy: number; vz: number; vCirc: number; parentId: string | null; parentName: string; parentMu: number; dist: number } {
    const dom = parentId
      ? (() => {
          const p = this.bodies.find((b) => b.id === parentId);
          if (!p) return null;
          return {
            id: p.id,
            name: p.name,
            x: p.x,
            y: p.y,
            z: p.z,
            vx: p.vx,
            vy: p.vy,
            vz: p.vz,
            mu: Math.max(1e-4, Math.abs(p.mu)),
          };
        })()
      : (() => {
          const d = this.getDominantAttractorForPoint(px, py, pz);
          if (d.parentBody) {
            const p = d.parentBody;
            return { id: p.id, name: p.name, x: p.x, y: p.y, z: p.z, vx: p.vx, vy: p.vy, vz: p.vz, mu: Math.max(1e-4, d.mu) };
          }
          return { id: null, name: 'TerraSphere', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mu: this.planetMu };
        })();

    const src = dom ?? { id: null, name: 'TerraSphere', x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, mu: this.planetMu };
    const rx = px - src.x;
    const ry = py - src.y;
    const rz = pz - src.z;
    const dist = Math.max(this.gravityParams.referenceRadius * 0.4, Math.hypot(rx, ry, rz));
    const vCirc = computeCircularSpeed(src.mu, dist);
    // Prograde tangent vector around Y up
    let tx = -rz;
    let tz = rx;
    const tLen = Math.hypot(tx, tz);
    if (tLen < 1e-4) {
      tx = 0;
      tz = -1;
    } else {
      tx /= tLen;
      tz /= tLen;
    }
    return {
      vx: src.vx + tx * vCirc,
      vy: src.vy,
      vz: src.vz + tz * vCirc,
      vCirc,
      parentId: src.id,
      parentName: src.name,
      parentMu: src.mu,
      dist,
    };
  }

  public spawnFormationBelt(
    hostBodyId: string | null,
    innerR: number,
    outerR: number,
    count = 320,
    style: DebrisBeltStyle = 'rocky',
    inclinationDeg = 4,
  ): DebrisBelt {
    const colorMap: Record<DebrisBeltStyle, string> = {
      rocky: '#a8a29e',
      icy: '#7dd3fc',
      dust: '#93c5fd',
      accretion: '#f59e0b',
    };
    const labelMap: Record<DebrisBeltStyle, string> = {
      rocky: '小行星带',
      icy: '冰晶环带',
      dust: '星尘星云环',
      accretion: '炽热吸积盘',
    };
    return this.addDebrisBelt({
      name: `${labelMap[style]}-${this.nextBeltSeq}`,
      hostBodyId,
      innerRadius: innerR,
      outerRadius: outerR,
      inclinationRad: (inclinationDeg * Math.PI) / 180,
      ascendingNodeRad: Math.random() * Math.PI * 2,
      count,
      speedMult: style === 'accretion' ? 1.35 : 1.0,
      style,
      colorHex: colorMap[style],
    });
  }

  public spawnFormationConcentric(
    hostBodyId: string | null,
    tierCount = 4,
    baseRadius?: number,
    spacingRatio = 1.48,
    withMoons = true,
  ): number {
    const R0 = this.gravityParams.referenceRadius;
    const host = hostBodyId ? this.bodies.find((b) => b.id === hostBodyId) ?? null : null;
    const hx = host ? host.x : 0;
    const hy = host ? host.y : 0;
    const hz = host ? host.z : 0;
    const hvx = host ? host.vx : 0;
    const hvy = host ? host.vy : 0;
    const hvz = host ? host.vz : 0;
    const hMu = host ? Math.max(1e-3, Math.abs(host.mu)) : this.planetMu;
    const archetypes: PlanetArchetype[] = ['rocky', 'ocean', 'gas_giant', 'ice_giant', 'lava', 'dwarf'];
    let curR = baseRadius ?? (host ? Math.max(host.radius * 4.5, R0 * 8) : R0 * 4.2);
    let spawned = 0;
    for (let i = 0; i < clamp(tierCount, 1, 8); i++) {
      const ang = i * 2.39996 + Math.random() * 0.4;
      const vp = computeCircularSpeed(hMu, curR);
      const pt = archetypes[i % archetypes.length];
      const planet = this.launchBody({
        name: `${PLANET_ARCHETYPE_PRESETS[pt].label.slice(0, 4)}-${this.nextBodySeq}`,
        kind: host && host.kind === 'planet' ? 'moon' : 'planet',
        planetType: host && host.kind === 'planet' ? undefined : pt,
        composition: PLANET_ARCHETYPE_PRESETS[pt].composition,
        hasRing: pt === 'gas_giant' || pt === 'ice_giant',
        x: hx + Math.cos(ang) * curR,
        y: hy + (Math.random() - 0.5) * curR * 0.06,
        z: hz + Math.sin(ang) * curR,
        vx: hvx - Math.sin(ang) * vp,
        vy: hvy,
        vz: hvz + Math.cos(ang) * vp,
        orbitalParentId: host ? host.id : null,
      });
      spawned++;
      if (withMoons && (pt === 'gas_giant' || pt === 'ice_giant' || pt === 'ocean')) {
        const mr = Math.max(planet.radius * 2.6, R0 * 1.1);
        const vm = computeCircularSpeed(Math.max(1e-4, planet.mu), mr);
        const mAng = ang + 1.2;
        this.launchBody({
          name: `卫星-${this.nextBodySeq}`,
          kind: 'moon',
          composition: 'icy',
          x: planet.x + Math.cos(mAng) * mr,
          y: planet.y,
          z: planet.z + Math.sin(mAng) * mr,
          vx: planet.vx - Math.sin(mAng) * vm,
          vy: planet.vy,
          vz: planet.vz + Math.cos(mAng) * vm,
          radius: Math.max(R0 * 0.075, planet.radius * 0.24),
          massScale: 0.9,
          orbitalParentId: planet.id,
        });
        spawned++;
      }
      curR *= clamp(spacingRatio, 1.18, 2.2);
    }
    return spawned;
  }

  public spawnFormationSpiral(
    hostBodyId: string | null,
    armCount = 2,
    radius?: number,
    bodyCount = 12,
  ): number {
    const R0 = this.gravityParams.referenceRadius;
    const host = hostBodyId ? this.bodies.find((b) => b.id === hostBodyId) ?? null : null;
    const hx = host ? host.x : 0;
    const hy = host ? host.y : 0;
    const hz = host ? host.z : 0;
    const hvx = host ? host.vx : 0;
    const hvy = host ? host.vy : 0;
    const hvz = host ? host.vz : 0;
    const hMu = host ? Math.max(1e-3, Math.abs(host.mu)) : this.planetMu;
    const maxR = radius ?? (host ? Math.max(host.radius * 18, R0 * 28) : R0 * 22);
    const minR = host ? Math.max(host.radius * 3.2, R0 * 4.5) : R0 * 3.2;
    const total = clamp(Math.round(bodyCount), 4, 24);
    for (let i = 0; i < total; i++) {
      const arm = i % clamp(armCount, 1, 5);
      const t = (i + 0.5) / total;
      const r = minR + (maxR - minR) * Math.sqrt(t);
      const ang = (arm / Math.max(1, armCount)) * Math.PI * 2 + t * Math.PI * 2.4;
      const v = computeCircularSpeed(hMu, r);
      const isComet = i % 4 === 0;
      this.launchBody({
        name: `${isComet ? '旋臂冰彗' : '旋臂星子'}-${this.nextBodySeq}`,
        kind: isComet ? 'comet' : 'planetesimal',
        composition: isComet ? 'icy' : i % 3 === 0 ? 'iron' : 'silicate',
        x: hx + Math.cos(ang) * r,
        y: hy + (Math.random() - 0.5) * maxR * 0.04,
        z: hz + Math.sin(ang) * r,
        vx: hvx - Math.sin(ang) * v,
        vy: hvy,
        vz: hvz + Math.cos(ang) * v,
        radius: R0 * (0.08 + (i % 3) * 0.025),
        massScale: 0.65,
        orbitalParentId: host ? host.id : null,
      });
    }
    return total;
  }

  public spawnFormationTrojans(targetBodyId: string): number {
    const target = this.bodies.find((b) => b.id === targetBodyId);
    if (!target) return 0;
    const parent = target.orbitalParentId
      ? this.bodies.find((b) => b.id === target.orbitalParentId) ?? null
      : null;
    const px = parent ? parent.x : 0;
    const py = parent ? parent.y : 0;
    const pz = parent ? parent.z : 0;
    const pvx = parent ? parent.vx : 0;
    const pvy = parent ? parent.vy : 0;
    const pvz = parent ? parent.vz : 0;
    const rx = target.x - px;
    const rz = target.z - pz;
    const rDist = Math.hypot(rx, rz);
    if (rDist < 1e-3) return 0;
    const baseAng = Math.atan2(rz, rx);
    const rvx = target.vx - pvx;
    const rvz = target.vz - pvz;
    const speed = Math.hypot(rvx, rvz);
    const sign = rx * rvz - rz * rvx >= 0 ? 1 : -1;
    let count = 0;
    for (const [label, offset] of [['L4', Math.PI / 3], ['L5', -Math.PI / 3]] as const) {
      const ang = baseAng + sign * offset;
      const nx = px + Math.cos(ang) * rDist;
      const nz = pz + Math.sin(ang) * rDist;
      const tvx = pvx - Math.sin(ang) * speed * sign;
      const tvz = pvz + Math.cos(ang) * speed * sign;
      this.launchBody({
        name: `${target.name.slice(0, 6)}·${label}特洛伊`,
        kind: 'asteroid',
        composition: label === 'L4' ? 'silicate' : 'icy',
        x: nx,
        y: target.y,
        z: nz,
        vx: tvx,
        vy: pvy,
        vz: tvz,
        radius: Math.max(this.gravityParams.referenceRadius * 0.085, target.radius * 0.36),
        massScale: 0.45,
        orbitalParentId: target.orbitalParentId,
      });
      count++;
    }
    return count;
  }

  public removeBody(id: string): boolean {
    const idx = this.bodies.findIndex((b) => b.id === id);
    if (idx < 0) return false;
    this.bodies.splice(idx, 1);
    for (const b of this.bodies) {
      if (b.orbitalParentId === id) {
        b.orbitalParentId = null;
        b.manualParent = false;
      }
    }
    for (const belt of this.debrisBelts) {
      if (belt.hostBodyId === id) belt.hostBodyId = null;
    }
    if (this.selectedBodyId === id) {
      this.selectedBodyId = this.bodies[0]?.id ?? null;
    }
    if (this.lockedFrameBodyId === id) {
      this.lockedFrameBodyId = null;
    }
    this.synodicDirty = true;
    return true;
  }

  public updateBodyState(id: string, patch: BodyStatePatch): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    const R0 = this.gravityParams.referenceRadius;
    let voxelDirty = false;

    if (patch.x !== undefined && Number.isFinite(patch.x)) b.x = patch.x;
    if (patch.y !== undefined && Number.isFinite(patch.y)) b.y = patch.y;
    if (patch.z !== undefined && Number.isFinite(patch.z)) b.z = patch.z;

    if (patch.radius !== undefined && Number.isFinite(patch.radius)) {
      const nextR = clamp(patch.radius, R0 * 0.03, R0 * 4.5);
      if (Math.abs(nextR - b.radius) > 1e-5) {
        b.radius = nextR;
        voxelDirty = true;
      }
    }

    if (patch.massMultRelative !== undefined && Number.isFinite(patch.massMultRelative)) {
      const oldMassKg = b.massKg;
      const sign = b.kind === 'repulsor' ? -1 : 1;
      const absMu = clamp(Math.abs(patch.massMultRelative) * this.planetMu, this.planetMu * 1e-5, this.planetMu * 500);
      b.mu = sign * absMu;
      b.massKg = absMu * this.kgPerMuUnit;
      this.initialBaselineMassKg += b.massKg - oldMassKg;
      const vol = (4 / 3) * Math.PI * Math.pow(Math.max(0.05, b.radius), 3);
      b.densityKgM3 = clamp(b.massKg / Math.max(1e-3, vol), 150, 25000);
      voxelDirty = true;
    }

    if (patch.spinRateRadS !== undefined && Number.isFinite(patch.spinRateRadS)) {
      b.spinRateRadS = clamp(patch.spinRateRadS, -12, 12);
    }

    if (patch.hasRing !== undefined && patch.hasRing !== b.hasRing) {
      b.hasRing = patch.hasRing;
      voxelDirty = true;
    }

    if (patch.composition !== undefined && patch.composition !== b.composition) {
      b.composition = patch.composition;
      const cProps = COMPOSITION_PROPS[patch.composition];
      b.densityKgM3 = cProps.density;
      b.tensileStrengthPa = cProps.tensileStrengthPa;
      b.volatileFraction = cProps.volatileFraction;
      voxelDirty = true;
    }

    if (patch.temperatureK !== undefined && Number.isFinite(patch.temperatureK)) {
      b.temperatureK = clamp(patch.temperatureK, 20, 60000);
      voxelDirty = true;
    }

    if (patch.volatileFraction !== undefined && Number.isFinite(patch.volatileFraction)) {
      b.volatileFraction = clamp(patch.volatileFraction, 0, 1);
    }

    if (patch.zeroVelocity) {
      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
    } else if (patch.momentumKgMs) {
      const m = Math.max(1e-6, b.massKg);
      b.vx = patch.momentumKgMs[0] / m;
      b.vy = patch.momentumKgMs[1] / m;
      b.vz = patch.momentumKgMs[2] / m;
    } else {
      if (patch.vx !== undefined && Number.isFinite(patch.vx)) b.vx = patch.vx;
      if (patch.vy !== undefined && Number.isFinite(patch.vy)) b.vy = patch.vy;
      if (patch.vz !== undefined && Number.isFinite(patch.vz)) b.vz = patch.vz;
    }

    if (patch.impulseDeltaV) {
      b.vx += patch.impulseDeltaV[0];
      b.vy += patch.impulseDeltaV[1];
      b.vz += patch.impulseDeltaV[2];
    }

    if (patch.impulseDeltaMomentumKgMs) {
      const m = Math.max(1e-6, b.massKg);
      b.vx += patch.impulseDeltaMomentumKgMs[0] / m;
      b.vy += patch.impulseDeltaMomentumKgMs[1] / m;
      b.vz += patch.impulseDeltaMomentumKgMs[2] / m;
    }

    if (patch.reverseOrbit) {
      b.vx = -b.vx;
      b.vy = -b.vy;
      b.vz = -b.vz;
    }

    if (patch.circularize) {
      this.circularizeBody(b.id);
    }

    if (patch.resetTrail) {
      b.trail[0] = b.x;
      b.trail[1] = b.y;
      b.trail[2] = b.z;
      b.trailCount = 1;
      b.trailSampleTimer = 0;
    }

    if (voxelDirty) {
      b.voxelVersion++;
    }
    this.recomputeBodyOrbitalTelemetry(b);
    this.synodicDirty = true;
    return true;
  }

  public raycastBodies(
    ox: number,
    oy: number,
    oz: number,
    dx: number,
    dy: number,
    dz: number,
    padMult = 1.45,
  ): LagrangianBody | null {
    const len = Math.hypot(dx, dy, dz);
    if (len < 1e-6) return null;
    const ndx = dx / len;
    const ndy = dy / len;
    const ndz = dz / len;
    const R0 = this.gravityParams.referenceRadius;

    let bestBody: LagrangianBody | null = null;
    let bestT = Infinity;

    for (const b of this.bodies) {
      const ocX = b.x - ox;
      const ocY = b.y - oy;
      const ocZ = b.z - oz;
      const proj = ocX * ndx + ocY * ndy + ocZ * ndz;
      if (proj < 0.05) continue;
      const hitRadius = Math.max(b.radius * padMult, R0 * 0.25);
      const perpSq = ocX * ocX + ocY * ocY + ocZ * ocZ - proj * proj;
      if (perpSq <= hitRadius * hitRadius) {
        const tHit = proj - Math.sqrt(Math.max(0, hitRadius * hitRadius - perpSq));
        if (tHit > 0.05 && tHit < bestT) {
          bestT = tHit;
          bestBody = b;
        }
      }
    }
    return bestBody;
  }

  public generateGalaxySystem(opts?: GalaxyGenerationOptions): {
    systemName: string;
    bodyCount: number;
    fragmentCount: number;
  } {
    this.clear();
    const R0 = this.gravityParams.referenceRadius;
    const seed = (opts?.seed ?? ((Date.now() ^ Math.floor(Math.random() * 0x7fffffff)) >>> 0)) >>> 0;
    let rngState = seed || 0x13579bdf;
    const rand = (): number => {
      rngState = (rngState + 0x6d2b79f5) | 0;
      let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length) % arr.length];

    const concreteStyles: ReadonlyArray<Exclude<GalaxyStyle, 'random'>> = [
      'single_star_system',
      'binary_resonant',
      'ringed_giants',
      'mini_galaxy_cluster',
    ];
    const requestedStyle = opts?.style ?? 'random';
    const style: Exclude<GalaxyStyle, 'random'> =
      requestedStyle === 'random' ? pick(concreteStyles) : requestedStyle;

    const constellations = ['天琴座', '天鹅座', '猎户座', '仙女座', '半人马座', '天鹰座', '室女座', '南十字座'];
    const greek = ['α', 'β', 'γ', 'δ', 'ε', 'ζ', 'κ', 'τ'];
    const styleSuffix: Record<Exclude<GalaxyStyle, 'random'>, string> = {
      single_star_system: '主序行星系',
      binary_resonant: '双星共振系统',
      ringed_giants: '巨行星环系',
      mini_galaxy_cluster: '多恒星旋臂团',
    };
    const sysName = `${pick(constellations)} ${pick(greek)} · ${styleSuffix[style]}`;
    this.systemName = sysName;

    const starCountTarget = clamp(
      opts?.starCount ?? (style === 'binary_resonant' ? 2 : style === 'mini_galaxy_cluster' ? 3 : 1),
      1,
      4,
    );
    const planetCountTarget = clamp(
      opts?.planetCount ?? (style === 'mini_galaxy_cluster' ? 6 : style === 'ringed_giants' ? 5 : 4),
      2,
      8,
    );
    const includeBelt = opts?.includeBelt ?? true;

    const starSpecs: SpectralClass[] = ['F', 'G', 'K', 'A', 'M', 'B'];
    const primarySpec: SpectralClass =
      style === 'ringed_giants' ? pick(['F', 'A', 'G']) : pick(['G', 'F', 'K', 'A']);
    const sunDist = R0 * (46 + rand() * 14);
    const sunAz = rand() * Math.PI * 2;
    const primaryMu = this.planetMu * SPECTRAL_CLASS_PRESETS[primarySpec].muPlanetMult;
    const vSun = computeCircularSpeed(this.planetMu + primaryMu, sunDist);

    const stars: LagrangianBody[] = [];
    const primaryStar = this.launchBody({
      name: `主恒星 · ${SPECTRAL_CLASS_PRESETS[primarySpec].label}`,
      kind: 'star',
      spectralClass: primarySpec,
      x: Math.cos(sunAz) * sunDist,
      y: (rand() - 0.5) * R0 * 2.4,
      z: Math.sin(sunAz) * sunDist,
      vx: Math.sin(sunAz) * vSun,
      vy: (rand() - 0.5) * vSun * 0.04,
      vz: -Math.cos(sunAz) * vSun,
    });
    stars.push(primaryStar);

    // Additional companion / cluster stars
    for (let sIdx = 1; sIdx < starCountTarget; sIdx++) {
      const compSpec: SpectralClass = pick(starSpecs.filter((s) => s !== 'B'));
      const sep = style === 'binary_resonant' && sIdx === 1
        ? R0 * (11.5 + rand() * 3.5)
        : R0 * (34 + sIdx * 15 + rand() * 10);
      const ang = sunAz + sIdx * (Math.PI * 0.72) + (rand() - 0.5) * 0.6;
      const compMu = this.planetMu * SPECTRAL_CLASS_PRESETS[compSpec].muPlanetMult;
      if (style === 'binary_resonant' && sIdx === 1) {
        const vBin = computeCircularSpeed(primaryStar.mu + compMu, sep);
        stars.push(
          this.launchBody({
            name: `伴恒星 · ${SPECTRAL_CLASS_PRESETS[compSpec].label}`,
            kind: 'star',
            spectralClass: compSpec,
            x: primaryStar.x + Math.cos(ang) * sep,
            y: primaryStar.y + (rand() - 0.5) * R0 * 1.4,
            z: primaryStar.z + Math.sin(ang) * sep,
            vx: primaryStar.vx + Math.sin(ang) * vBin,
            vy: primaryStar.vy + (rand() - 0.5) * vBin * 0.06,
            vz: primaryStar.vz - Math.cos(ang) * vBin,
          }),
        );
      } else {
        const vOuter = computeCircularSpeed(this.planetMu + primaryStar.mu + compMu, sep);
        stars.push(
          this.launchBody({
            name: `星团恒星-${sIdx + 1} · ${compSpec}`,
            kind: 'star',
            spectralClass: compSpec,
            x: Math.cos(ang) * sep,
            y: (rand() - 0.5) * R0 * 5.0,
            z: Math.sin(ang) * sep,
            vx: Math.sin(ang) * vOuter,
            vy: (rand() - 0.5) * vOuter * 0.08,
            vz: -Math.cos(ang) * vOuter,
          }),
        );
      }
    }

    // TerraSphere's own faithful moon inside its Hill sphere
    const moonR = R0 * (3.1 + rand() * 1.0);
    const moonAng = rand() * Math.PI * 2;
    const moonV = computeCircularSpeed(this.planetMu, moonR);
    this.launchBody({
      name: '主星近地卫 · 朔望月',
      kind: 'moon',
      composition: rand() > 0.35 ? 'silicate' : 'icy',
      x: Math.cos(moonAng) * moonR,
      y: (rand() - 0.5) * R0 * 0.35,
      z: Math.sin(moonAng) * moonR,
      vx: Math.sin(moonAng) * moonV,
      vy: (rand() - 0.5) * moonV * 0.08,
      vz: -Math.cos(moonAng) * moonV,
      radius: R0 * (0.14 + rand() * 0.06),
      massScale: 1.8 + rand() * 1.2,
    });

    // Stratified planets orbiting host star(s)
    const planetNames = ['赫菲斯', '盖亚II', '珀耳塞', '俄刻阿诺斯', '泰坦巨星', '克洛诺斯', '乌拉诺斯', '塞壬冰界'];
    for (let pIdx = 0; pIdx < planetCountTarget; pIdx++) {
      const host = stars[pIdx % stars.length];
      const hostTotalMu =
        style === 'binary_resonant' && stars.length >= 2 && host === primaryStar
          ? primaryStar.mu + stars[1].mu
          : host.mu;
      const frac = (pIdx + 0.5) / planetCountTarget;
      const orbitBase =
        style === 'binary_resonant' && host === primaryStar
          ? R0 * (22 + pIdx * 6.2 + rand() * 2.2)
          : R0 * (10.5 + pIdx * 5.6 + rand() * 2.0);
      const ang = rand() * Math.PI * 2;
      const incl = (rand() - 0.5) * 0.14;
      const vOrb = computeCircularSpeed(hostTotalMu, orbitBase) * (0.97 + rand() * 0.06);

      let pType: PlanetArchetype;
      if (style === 'ringed_giants') {
        pType = pIdx === 0 ? 'lava' : pIdx % 2 === 1 ? 'gas_giant' : 'ice_giant';
      } else if (frac < 0.25) {
        pType = rand() > 0.35 ? 'lava' : 'rocky';
      } else if (frac < 0.58) {
        pType = rand() > 0.45 ? 'ocean' : 'rocky';
      } else if (frac < 0.85) {
        pType = rand() > 0.4 ? 'gas_giant' : 'ice_giant';
      } else {
        pType = rand() > 0.5 ? 'ice_giant' : 'dwarf';
      }

      const hasRing =
        style === 'ringed_giants'
          ? pType === 'gas_giant' || pType === 'ice_giant'
          : pType === 'gas_giant' || (pType === 'ice_giant' && rand() > 0.45);

      const px = host.x + Math.cos(ang) * orbitBase;
      const py = host.y + Math.sin(incl) * orbitBase * 0.4;
      const pz = host.z + Math.sin(ang) * orbitBase;
      const planet = this.launchBody({
        name: `${planetNames[pIdx % planetNames.length]}`,
        kind: 'planet',
        planetType: pType,
        hasRing,
        x: px,
        y: py,
        z: pz,
        vx: host.vx + Math.sin(ang) * vOrb,
        vy: host.vy + Math.sin(incl) * vOrb * 0.25,
        vz: host.vz - Math.cos(ang) * vOrb,
      });

      // Spawn a shepherd moon around outer gas/ice giants
      if ((pType === 'gas_giant' || pType === 'ice_giant') && this.bodies.length < MAX_BODIES - 2) {
        const satR = planet.radius * (2.6 + rand() * 0.9);
        const satV = computeCircularSpeed(planet.mu, satR);
        const sAng = rand() * Math.PI * 2;
        this.launchBody({
          name: `${planet.name}-伴卫`,
          kind: 'moon',
          composition: pType === 'ice_giant' ? 'icy' : 'silicate',
          x: planet.x + Math.cos(sAng) * satR,
          y: planet.y + (rand() - 0.5) * planet.radius * 0.4,
          z: planet.z + Math.sin(sAng) * satR,
          vx: planet.vx + Math.sin(sAng) * satV,
          vy: planet.vy,
          vz: planet.vz - Math.cos(sAng) * satV,
          radius: R0 * (0.09 + rand() * 0.04),
          massScale: 0.9,
        });
      }
    }

    // Optional circumplanetary / asteroid belt fragments
    if (includeBelt) {
      const beltR = R0 * (3.6 + rand() * 0.8);
      this.spawnAccretionSwarm(beltR, 0, 0, 22, R0 * 0.35, 'silicate', 1.0);
      this.spawnAccretionSwarm(-beltR * 0.92, R0 * 0.1, beltR * 0.38, 18, R0 * 0.32, 'icy', 1.0);
    }

    this.selectedBodyId = primaryStar.id;
    this.synodicDirty = true;
    this.updateSynodicAnalysis();
    return {
      systemName: this.systemName,
      bodyCount: this.bodies.length,
      fragmentCount: this.fragments.length,
    };
  }

  public circularizeBody(id: string): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    const dom = this.getDominantAttractorForPoint(b.x, b.y, b.z, b.id);
    const parent = dom.parentBody;
    const r = dom.relDist;
    if (r < 1e-4) return false;
    const effMu = parent
      ? parent.mu + Math.max(0, b.mu)
      : this.planetMu + (b.kind === 'star' ? b.mu : 0);
    const vCirc = computeCircularSpeed(effMu, r);
    const rx = dom.relX / r;
    const ry = dom.relY / r;
    const rz = dom.relZ / r;
    const rvx = parent ? b.vx - parent.vx : b.vx;
    const rvy = parent ? b.vy - parent.vy : b.vy;
    const rvz = parent ? b.vz - parent.vz : b.vz;
    const vDotR = rvx * rx + rvy * ry + rvz * rz;
    let tx = rvx - vDotR * rx;
    let ty = rvy - vDotR * ry;
    let tz = rvz - vDotR * rz;
    let tLen = Math.hypot(tx, ty, tz);
    if (tLen < 1e-4) {
      tx = -rz;
      ty = 0;
      tz = rx;
      tLen = Math.hypot(tx, ty, tz) || 1;
    }
    b.vx = (parent ? parent.vx : 0) + (tx / tLen) * vCirc;
    b.vy = (parent ? parent.vy : 0) + (ty / tLen) * vCirc;
    b.vz = (parent ? parent.vz : 0) + (tz / tLen) * vCirc;
    this.recomputeBodyOrbitalTelemetry(b);
    this.synodicDirty = true;
    return true;
  }

  public applyRTNImpulse(
    id: string,
    dvTransverse: number,
    dvNormal = 0,
    dvRadial = 0,
  ): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    const dom = this.getDominantAttractorForPoint(b.x, b.y, b.z, b.id);
    const parent = dom.parentBody;
    const r = dom.relDist;
    if (r < 1e-4) return false;

    const rx = dom.relX / r;
    const ry = dom.relY / r;
    const rz = dom.relZ / r;

    const rvx = parent ? b.vx - parent.vx : b.vx;
    const rvy = parent ? b.vy - parent.vy : b.vy;
    const rvz = parent ? b.vz - parent.vz : b.vz;

    let hx = ry * rvz - rz * rvy;
    let hy = rz * rvx - rx * rvz;
    let hz = rx * rvy - ry * rvx;
    let hLen = Math.hypot(hx, hy, hz);
    if (hLen < 1e-5) {
      // Fallback orbital normal near +Y
      hx = -rz;
      hy = 0;
      hz = rx;
      // Cross r with fallback tangent
      const tx = ry * hz - rz * hy;
      const ty = rz * hx - rx * hz;
      const tz = rx * hy - ry * hx;
      hx = tx;
      hy = ty;
      hz = tz;
      hLen = Math.hypot(hx, hy, hz);
      if (hLen < 1e-5) {
        hx = 0;
        hy = 1;
        hz = 0;
        hLen = 1;
      }
    }
    const nx = hx / hLen;
    const ny = hy / hLen;
    const nz = hz / hLen;

    // Prograde transverse t = n x r
    let tx = ny * rz - nz * ry;
    let ty = nz * rx - nx * rz;
    let tz = nx * ry - ny * rx;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    b.vx += dvTransverse * tx + dvNormal * nx + dvRadial * rx;
    b.vy += dvTransverse * ty + dvNormal * ny + dvRadial * ry;
    b.vz += dvTransverse * tz + dvNormal * nz + dvRadial * rz;
    this.recomputeBodyOrbitalTelemetry(b);
    this.synodicDirty = true;
    return true;
  }

  public computeKeplerianElements(id: string): KeplerianElements | null {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return null;
    const dom = this.getDominantAttractorForPoint(b.x, b.y, b.z, b.id);
    const parent = dom.parentBody;
    const mu = Math.max(
      1e-4,
      parent ? parent.mu + Math.max(0, b.mu) : this.planetMu + (b.kind === 'star' ? b.mu : 0),
    );
    const rx = dom.relX;
    const ry = dom.relY;
    const rz = dom.relZ;
    const r = Math.max(1e-4, dom.relDist);
    const rvx = parent ? b.vx - parent.vx : b.vx;
    const rvy = parent ? b.vy - parent.vy : b.vy;
    const rvz = parent ? b.vz - parent.vz : b.vz;

    const v2 = rvx * rvx + rvy * rvy + rvz * rvz;
    const rDotV = rx * rvx + ry * rvy + rz * rvz;
    const hx = ry * rvz - rz * rvy;
    const hy = rz * rvx - rx * rvz;
    const hz = rx * rvy - ry * rvx;
    const h = Math.hypot(hx, hy, hz);

    // Eccentricity vector in world coords
    const c1 = v2 - mu / r;
    const ex = (c1 * rx - rDotV * rvx) / mu;
    const ey = (c1 * ry - rDotV * rvy) / mu;
    const ez = (c1 * rz - rDotV * rvz) / mu;
    const e = clamp(Math.hypot(ex, ey, ez), 0, 2.5);

    const specEnergy = 0.5 * v2 - mu / r;
    const a =
      Math.abs(specEnergy) > 1e-6 ? -mu / (2 * specEnergy) : r * 1000;
    const periodSec =
      a > 0 && e < 0.999 ? 2 * Math.PI * Math.sqrt(Math.pow(a, 3) / mu) : 0;

    // Right-handed orbital reference frame aligned with GravitySandbox XZ prograde (+X -> +Z, pole E3 = -Y)
    const cosI = h > 1e-6 ? clamp(-hy / h, -1, 1) : 1;
    const incDeg = (Math.acos(cosI) * 180) / Math.PI;

    // Line of nodes n = E3 x h = (0, -1, 0) x (hx, hy, hz) = (-hz, 0, hx)
    const nodeX = -hz;
    const nodeZ = hx;
    const nodeMag = Math.hypot(nodeX, nodeZ);
    let omegaBigDeg = 0;
    if (nodeMag > 1e-6) {
      omegaBigDeg = (Math.atan2(nodeZ, nodeX) * 180) / Math.PI;
      if (omegaBigDeg < 0) omegaBigDeg += 360;
    }

    let omegaSmallDeg = 0;
    if (e > 1e-4) {
      if (nodeMag > 1e-6) {
        const cosW = clamp((nodeX * ex + nodeZ * ez) / (nodeMag * e), -1, 1);
        omegaSmallDeg = (Math.acos(cosW) * 180) / Math.PI;
        if (ey > 0) omegaSmallDeg = 360 - omegaSmallDeg;
      } else {
        omegaSmallDeg = (Math.atan2(ez, ex) * 180) / Math.PI;
        if (omegaSmallDeg < 0) omegaSmallDeg += 360;
      }
    }

    let nuDeg = 0;
    if (e > 1e-4) {
      const cosNu = clamp((ex * rx + ey * ry + ez * rz) / (e * r), -1, 1);
      nuDeg = (Math.acos(cosNu) * 180) / Math.PI;
      if (rDotV < 0) nuDeg = 360 - nuDeg;
    } else if (nodeMag > 1e-6) {
      const cosU = clamp((nodeX * rx + nodeZ * rz) / (nodeMag * r), -1, 1);
      nuDeg = (Math.acos(cosU) * 180) / Math.PI;
      if (ry > 0) nuDeg = 360 - nuDeg;
    } else {
      nuDeg = (Math.atan2(rz, rx) * 180) / Math.PI;
      if (nuDeg < 0) nuDeg += 360;
    }

    const parentMass = parent ? Math.max(1e-4, parent.mu) : this.planetMu;
    const bodyMass = Math.max(0, b.mu);
    const hillR =
      a > 0
        ? a * (1 - clamp(e, 0, 0.95)) * Math.cbrt(bodyMass / (3 * (bodyMass + parentMass)))
        : 0;

    const vCirc = computeCircularSpeed(mu, r);
    const vEsc = Math.SQRT2 * vCirc;
    const omegaSyn = Math.sqrt(mu / Math.pow(Math.max(0.5, a > 0 ? a : r), 3));
    const jacobiConst = -2 * specEnergy + 2 * omegaSyn * h * cosI;

    return {
      a: Number.isFinite(a) ? a : r,
      e,
      incDeg,
      omegaBigDeg,
      omegaSmallDeg,
      nuDeg,
      orbitalPeriodSec: periodSec,
      parentId: parent ? parent.id : null,
      parentName: parent ? parent.name : 'TerraSphere',
      parentMu: mu,
      hillSphereRadius: hillR,
      circularSpeed: vCirc,
      escapeSpeed: vEsc,
      specificEnergy: specEnergy,
      jacobiConstant: jacobiConst,
    };
  }

  public applyKeplerianElements(
    id: string,
    patch: Partial<Pick<KeplerianElements, 'a' | 'e' | 'incDeg' | 'omegaBigDeg' | 'omegaSmallDeg' | 'nuDeg'>>,
  ): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    const cur = this.computeKeplerianElements(id);
    if (!cur) return false;

    const dom = this.getDominantAttractorForPoint(b.x, b.y, b.z, b.id);
    const parent = dom.parentBody;
    const mu = cur.parentMu;
    const R0 = this.gravityParams.referenceRadius;

    const a = clamp(patch.a ?? Math.abs(cur.a), R0 * 0.45, R0 * 220);
    const e = clamp(patch.e ?? cur.e, 0, 0.96);
    const inc = (clamp(patch.incDeg ?? cur.incDeg, 0, 179.5) * Math.PI) / 180;
    const bigO = ((patch.omegaBigDeg ?? cur.omegaBigDeg) * Math.PI) / 180;
    const smallW = ((patch.omegaSmallDeg ?? cur.omegaSmallDeg) * Math.PI) / 180;
    const nu = ((patch.nuDeg ?? cur.nuDeg) * Math.PI) / 180;

    // Perifocal plane coordinates (p_axis radial periapsis, q_axis tangential in orbital plane)
    const p = a * (1 - e * e);
    const r = p / Math.max(1e-4, 1 + e * Math.cos(nu));
    const xp = r * Math.cos(nu);
    const zq = r * Math.sin(nu);

    const vFactor = Math.sqrt(mu / Math.max(1e-4, p));
    const vxp = -vFactor * Math.sin(nu);
    const vzq = vFactor * (e + Math.cos(nu));

    // Rotate perifocal -> World (E1=+X, E2=+Z, E3=-Y)
    const cosO = Math.cos(bigO);
    const sinO = Math.sin(bigO);
    const cosW = Math.cos(smallW);
    const sinW = Math.sin(smallW);
    const cosI = Math.cos(inc);
    const sinI = Math.sin(inc);

    const pxX = cosO * cosW - sinO * sinW * cosI;
    const pxY = -sinW * sinI;
    const pxZ = sinO * cosW + cosO * sinW * cosI;

    const qxX = -cosO * sinW - sinO * cosW * cosI;
    const qxY = -cosW * sinI;
    const qxZ = -sinO * sinW + cosO * cosW * cosI;

    const px = parent ? parent.x : 0;
    const py = parent ? parent.y : 0;
    const pz = parent ? parent.z : 0;
    const pvx = parent ? parent.vx : 0;
    const pvy = parent ? parent.vy : 0;
    const pvz = parent ? parent.vz : 0;

    b.x = px + xp * pxX + zq * qxX;
    b.y = py + xp * pxY + zq * qxY;
    b.z = pz + xp * pxZ + zq * qxZ;
    b.vx = pvx + vxp * pxX + vzq * qxX;
    b.vy = pvy + vxp * pxY + vzq * qxY;
    b.vz = pvz + vxp * pxZ + vzq * qxZ;

    b.trail[0] = b.x;
    b.trail[1] = b.y;
    b.trail[2] = b.z;
    b.trailCount = 1;
    b.trailSampleTimer = 0;

    this.recomputeBodyOrbitalTelemetry(b);
    this.synodicDirty = true;
    return true;
  }

  public computeHohmannTransfer(
    sourceBodyId: string,
    targetBodyIdOrRadius: string | number,
  ): HohmannTransferPlan {
    const src = this.bodies.find((b) => b.id === sourceBodyId);
    if (!src) {
      return {
        valid: false,
        reason: '未找到源天体',
        sourceId: sourceBodyId,
        targetLabel: '--',
        parentName: '--',
        parentMu: 0,
        r1: 0,
        r2: 0,
        transferSemiMajor: 0,
        dv1: 0,
        dv2: 0,
        totalDv: 0,
        transferTimeSec: 0,
        requiredPhaseDeg: 0,
        currentPhaseDeg: 0,
      };
    }

    const dom = this.getDominantAttractorForPoint(src.x, src.y, src.z, src.id);
    const parent = dom.parentBody;
    const mu = Math.max(
      1e-4,
      parent ? parent.mu + Math.max(0, src.mu) : this.planetMu + (src.kind === 'star' ? src.mu : 0),
    );
    const r1 = Math.max(0.2, dom.relDist);
    let r2 = r1 * 1.6;
    let targetLabel = `${r2.toFixed(1)}m 轨道高度`;
    let curPhaseDeg = 0;

    if (typeof targetBodyIdOrRadius === 'number') {
      r2 = Math.max(this.gravityParams.referenceRadius * 0.5, targetBodyIdOrRadius);
      targetLabel = `${r2.toFixed(1)}m 预设半径`;
    } else {
      const tgt = this.bodies.find((b) => b.id === targetBodyIdOrRadius);
      if (!tgt || tgt.id === src.id) {
        return {
          valid: false,
          reason: '请选择另一颗共轨或同主星天体作为目标',
          sourceId: sourceBodyId,
          targetLabel: '--',
          parentName: parent ? parent.name : 'TerraSphere',
          parentMu: mu,
          r1,
          r2: r1,
          transferSemiMajor: r1,
          dv1: 0,
          dv2: 0,
          totalDv: 0,
          transferTimeSec: 0,
          requiredPhaseDeg: 0,
          currentPhaseDeg: 0,
        };
      }
      const px = parent ? parent.x : 0;
      const pz = parent ? parent.z : 0;
      const py = parent ? parent.y : 0;
      r2 = Math.max(0.2, Math.hypot(tgt.x - px, tgt.y - py, tgt.z - pz));
      targetLabel = tgt.name;
      const a1 = Math.atan2(src.z - pz, src.x - px);
      const a2 = Math.atan2(tgt.z - pz, tgt.x - px);
      curPhaseDeg = (((a2 - a1) * 180) / Math.PI + 360) % 360;
    }

    const aT = 0.5 * (r1 + r2);
    const v1Circ = Math.sqrt(mu / r1);
    const v2Circ = Math.sqrt(mu / r2);
    const vTrans1 = Math.sqrt(mu * (2 / r1 - 1 / aT));
    const vTrans2 = Math.sqrt(mu * (2 / r2 - 1 / aT));
    const dv1 = vTrans1 - v1Circ;
    const dv2 = v2Circ - vTrans2;
    const totalDv = Math.abs(dv1) + Math.abs(dv2);
    const tTrans = Math.PI * Math.sqrt(Math.pow(aT, 3) / mu);
    const reqPhaseDeg = ((180 * (1 - Math.pow(aT / r2, 1.5))) % 360 + 360) % 360;

    return {
      valid: true,
      sourceId: src.id,
      targetLabel,
      parentName: parent ? parent.name : 'TerraSphere',
      parentMu: mu,
      r1,
      r2,
      transferSemiMajor: aT,
      dv1,
      dv2,
      totalDv,
      transferTimeSec: tTrans,
      requiredPhaseDeg: reqPhaseDeg,
      currentPhaseDeg: curPhaseDeg,
    };
  }

  public executeHohmannBurn(
    sourceBodyId: string,
    targetBodyIdOrRadius: string | number,
  ): boolean {
    const plan = this.computeHohmannTransfer(sourceBodyId, targetBodyIdOrRadius);
    if (!plan.valid) return false;
    // Ensure initial speed matches circular velocity before injecting Δv1 transfer impulse
    this.circularizeBody(sourceBodyId);
    return this.applyRTNImpulse(sourceBodyId, plan.dv1, 0, 0);
  }

  public triggerBodyShatterImpact(
    bodyId: string,
    intensityMult = 1.6,
    yieldCount = 26,
  ): boolean {
    const idx = this.bodies.findIndex((b) => b.id === bodyId);
    if (idx < 0) return false;
    const b = this.bodies[idx];
    const R0 = this.gravityParams.referenceRadius;
    const count = clamp(Math.round(yieldCount), 6, 64);
    const massPerFrag = b.massKg / count;
    const muPerFrag = b.mu / count;
    const ejectBase = Math.max(1.2, computeCircularSpeed(Math.max(1e-4, b.mu), Math.max(0.2, b.radius))) * intensityMult;

    for (let k = 0; k < count; k++) {
      if (this.fragments.length >= MAX_FRAGMENTS) this.fragments.shift();
      const phi = ((k + 0.5) / count) * Math.PI * 2;
      const elev = Math.sin(k * 2.13) * 0.48;
      const dx = Math.cos(phi) * Math.cos(elev);
      const dy = Math.sin(elev);
      const dz = Math.sin(phi) * Math.cos(elev);
      this.fragments.push({
        x: b.x + dx * b.radius * 0.9,
        y: b.y + dy * b.radius * 0.9,
        z: b.z + dz * b.radius * 0.9,
        vx: b.vx + dx * ejectBase * 0.65,
        vy: b.vy + dy * ejectBase * 0.65,
        vz: b.vz + dz * ejectBase * 0.65,
        mu: muPerFrag,
        massKg: massPerFrag,
        radius: clamp(b.radius * 0.19, R0 * 0.02, R0 * 0.14),
        densityKgM3: b.densityKgM3,
        volatileFraction: b.volatileFraction,
        temperatureK: Math.min(8000, b.temperatureK + 1450 * intensityMult),
        composition: b.composition,
        ageSec: 0,
        parentId: b.id,
      });
    }

    this.pushBoundaryEvent({
      kind: 'giant_collision',
      label: `${b.name} 主动触发高能巨撞碎裂 (生成 ${count} 个碎屑云)`,
      x: b.x,
      y: b.y,
      z: b.z,
      massKg: b.massKg,
      energyJ: 0.5 * b.massKg * ejectBase * ejectBase,
    });
    this.cumulativeTidalDisruptions += 1;
    this.bodies.splice(idx, 1);
    if (this.selectedBodyId === bodyId) {
      this.selectedBodyId = this.bodies[0]?.id ?? null;
    }
    if (this.lockedFrameBodyId === bodyId) {
      this.lockedFrameBodyId = null;
    }
    this.synodicDirty = true;
    this.recordHistorySample(true);
    return true;
  }

  private recordHistorySample(force = false): void {
    const ledger = this.getLedger();
    const last = this.telemetryHistory[this.telemetryHistory.length - 1];
    if (!force && last && Math.abs(this.simTimeSec - last.simTimeSec) < 0.22) {
      return;
    }
    if (this.bodies.length > 0 && this.baselineOrbitalEnergy === null && Math.abs(ledger.totalOrbitalEnergy) > 1e-6) {
      this.baselineOrbitalEnergy = ledger.totalOrbitalEnergy;
    }
    const baseE = this.baselineOrbitalEnergy;
    const eDriftRel =
      baseE !== null && Math.abs(baseE) > 1e-6
        ? (ledger.totalOrbitalEnergy - baseE) / Math.abs(baseE)
        : 0;
    const lMag = Math.hypot(
      ledger.totalAngularMomentum[0],
      ledger.totalAngularMomentum[1],
      ledger.totalAngularMomentum[2],
    );
    const sel = this.bodies.find((b) => b.id === this.selectedBodyId) ?? this.bodies[0];
    this.telemetryHistory.push({
      simTimeSec: this.simTimeSec,
      totalOrbitalEnergy: ledger.totalOrbitalEnergy,
      energyDriftRel: eDriftRel,
      totalAngularMomentumMag: lMag,
      eToLFluxKgS: ledger.eToL_tidalSheddingRateKgS,
      lToEFluxKgS: ledger.lToE_ablationVaporRateKgS + ledger.lToE_impactSolidRateKgS,
      bodyCount: this.bodies.length,
      fragmentCount: this.fragments.length,
      selectedTempK: sel ? sel.temperatureK : 288,
    });
    if (this.telemetryHistory.length > 120) {
      this.telemetryHistory.shift();
    }
  }

  /**
   * Main Symplectic Velocity-Verlet + E <-> L Conservative Coupling Step.
   */
  public step(
    dtSec: number,
    planet: VoxelPlanet | null,
    atmosSurfacePressureAtm = 1.0,
    atmosScaleHeightM?: number,
  ): ELStepTransferResult {
    const dt = clamp(dtSec, 0, 0.1);
    const out: ELStepTransferResult = {
      impactOps: [],
      ablationOps: [],
      terrainNeedsMassRefresh: false,
    };
    if (dt <= 0) return out;

    this.simTimeSec += dt;

    // Age recent boundary pulse markers
    for (let i = this.recentEvents.length - 1; i >= 0; i--) {
      this.recentEvents[i].ageSec += dt;
      if (this.recentEvents[i].ageSec > 18) {
        this.recentEvents.splice(i, 1);
      }
    }

    if (this.bodies.length === 0 && this.fragments.length === 0) {
      this.decayRates(dt);
      this.synodicTimer += dt;
      if (this.synodicDirty || this.synodicTimer > 0.35) {
        this.synodicTimer = 0;
        this.updateSynodicAnalysis();
      }
      return out;
    }

    const R0 = this.gravityParams.referenceRadius;
    const scaleH = Math.max(R0 * 0.08, atmosScaleHeightM ?? R0 * 0.16);
    const substeps = this.computeAdaptiveSubsteps();
    const h = dt / substeps;

    let stepTidalKg = 0;
    let stepAblationKg = 0;
    let stepImpactKg = 0;
    let stepAccretionKg = 0;

    for (let s = 0; s < substeps; s++) {
      // 1. Symplectic Velocity-Verlet Step for Coherent N-Body Lagrangian Bodies
      // Includes exact non-inertial planet-recoil indirect term (-sum mu_j * r_j / r_j^3)
      // so Stars follow exact 2-body relative orbits and outer planets orbit their Stars!
      const nB = this.bodies.length;
      if (nB > 0) {
        const ax0 = new Float64Array(nB);
        const ay0 = new Float64Array(nB);
        const az0 = new Float64Array(nB);

        const ind0 = this.computePlanetIndirectAccel();
        // First half-kick accelerations
        for (let i = 0; i < nB; i++) {
          const b = this.bodies[i];
          const field = this.evaluateEulerianField(b.x, b.y, b.z, b.id, this._sampleOut);
          ax0[i] = field.gx + ind0[0];
          ay0[i] = field.gy + ind0[1];
          az0[i] = field.gz + ind0[2];
          b.tidalStretchAccel = field.tidalStretchAccel;
        }

        // Drift positions
        for (let i = 0; i < nB; i++) {
          const b = this.bodies[i];
          if (b.frozen) {
            b.vx = 0;
            b.vy = 0;
            b.vz = 0;
            b.spinAngleRad += b.spinRateRadS * h;
            continue;
          }
          b.x += b.vx * h + 0.5 * ax0[i] * h * h;
          b.y += b.vy * h + 0.5 * ay0[i] * h * h;
          b.z += b.vz * h + 0.5 * az0[i] * h * h;
          b.ageSec += h;
          b.spinAngleRad += b.spinRateRadS * h;
        }

        const ind1 = this.computePlanetIndirectAccel();
        // Integrate primary planet (TerraSphere) inertial trajectory when origin is unlocked
        if (!this.primaryOriginLocked) {
          const pax = -0.5 * (ind0[0] + ind1[0]);
          const pay = -0.5 * (ind0[1] + ind1[1]);
          const paz = -0.5 * (ind0[2] + ind1[2]);
          this.primaryVel[0] += pax * h;
          this.primaryVel[1] += pay * h;
          this.primaryVel[2] += paz * h;
          this.primaryPos[0] += this.primaryVel[0] * h;
          this.primaryPos[1] += this.primaryVel[1] * h;
          this.primaryPos[2] += this.primaryVel[2] * h;
          this.primaryTrailTimer += h;
          if (this.primaryTrailTimer >= 0.08) {
            this.primaryTrailTimer = 0;
            if (this.primaryTrailCount < TRAIL_MAX_POINTS) {
              const p3 = this.primaryTrailCount * 3;
              this.primaryTrail[p3] = this.primaryPos[0];
              this.primaryTrail[p3 + 1] = this.primaryPos[1];
              this.primaryTrail[p3 + 2] = this.primaryPos[2];
              this.primaryTrailCount++;
            } else {
              this.primaryTrail.copyWithin(0, 3);
              const p3 = (TRAIL_MAX_POINTS - 1) * 3;
              this.primaryTrail[p3] = this.primaryPos[0];
              this.primaryTrail[p3 + 1] = this.primaryPos[1];
              this.primaryTrail[p3 + 2] = this.primaryPos[2];
            }
          }
        }
        // Second half-kick accelerations + E -> L atmospheric drag & ablation
        for (let i = 0; i < nB; i++) {
          const b = this.bodies[i];
          if (b.frozen) continue;
          const field = this.evaluateEulerianField(b.x, b.y, b.z, b.id, this._sampleOut);
          b.vx += 0.5 * (ax0[i] + field.gx + ind1[0]) * h;
          b.vy += 0.5 * (ay0[i] + field.gy + ind1[1]) * h;
          b.vz += 0.5 * (az0[i] + field.gz + ind1[2]) * h;
          b.tidalStretchAccel = field.tidalStretchAccel;

          // Atmospheric aerobraking & thermal ablation (Eulerian atmosphere -> Lagrangian body -> FVM vapor)
          if (b.kind !== 'singularity' && b.kind !== 'repulsor' && b.kind !== 'star') {
            const r = Math.hypot(b.x, b.y, b.z);
            const alt = r - R0;
            if (alt < scaleH * 2.8 && atmosSurfacePressureAtm > 0.01) {
              const rhoAtm = atmosSurfacePressureAtm * Math.exp(-Math.max(0, alt) / scaleH);
              const spd = Math.hypot(b.vx, b.vy, b.vz);
              const area = Math.PI * b.radius * b.radius;
              const dragDecel = (0.045 * rhoAtm * area * spd) / Math.max(b.radius * b.radius * b.radius * (b.densityKgM3 / 3000), 1e-4);
              const damp = Math.exp(-clamp(dragDecel * h, 0, 0.35));
              b.vx *= damp;
              b.vy *= damp;
              b.vz *= damp;

              const heatFlux = rhoAtm * spd * spd * (0.55 + 0.065 * spd);
              b.temperatureK = clamp(b.temperatureK + heatFlux * h * 36, 80, 4200);
              const ablateThreshK = 230 + (1 - b.volatileFraction) * 210;
              if (b.temperatureK > ablateThreshK && rhoAtm > 0.03) {
                const ablateFrac = clamp(
                  (b.temperatureK - ablateThreshK) * 0.00028 * rhoAtm * (0.35 + b.volatileFraction) * h,
                  0,
                  0.09,
                );
                const ablatedKg = b.massKg * ablateFrac;
                if (ablatedKg > 1e6) {
                  b.massKg -= ablatedKg;
                  b.mu = Math.sign(b.mu) * (b.massKg / this.kgPerMuUnit);
                  b.radius *= Math.cbrt(Math.max(0.25, 1 - ablateFrac));
                  b.ablationRateKgS = ablatedKg / h;
                  this.atmosVolatileGainKg += ablatedKg;
                  stepAblationKg += ablatedKg;
                  out.ablationOps.push({
                    x: b.x,
                    y: b.y,
                    z: b.z,
                    massKg: ablatedKg,
                    waterFraction: b.volatileFraction,
                    heatEnergyJ: 0.5 * ablatedKg * spd * spd,
                  });
                }
              } else {
                b.ablationRateKgS = 0;
              }
            } else {
              b.ablationRateKgS = 0;
            }
          }
        }
      }

      // 2. Symplectic Velocity-Verlet + Spatial-Hash Self-Gravity for Ring & Accretion Fragments
      const nF = this.fragments.length;
      if (nF > 0) {
        const fax0 = new Float64Array(nF);
        const fay0 = new Float64Array(nF);
        const faz0 = new Float64Array(nF);
        const fInd0 = this.computePlanetIndirectAccel();

        for (let i = 0; i < nF; i++) {
          const f = this.fragments[i];
          const field = this.evaluateEulerianField(f.x, f.y, f.z, undefined, this._sampleOut);
          fax0[i] = field.gx + fInd0[0];
          fay0[i] = field.gy + fInd0[1];
          faz0[i] = field.gz + fInd0[2];
        }

        // Spatial hash self-gravity clustering so ring swarms naturally pull together and accrete!
        this.applyFragmentSelfGravity(h, fax0, fay0, faz0);

        for (let i = 0; i < nF; i++) {
          const f = this.fragments[i];
          f.x += f.vx * h + 0.5 * fax0[i] * h * h;
          f.y += f.vy * h + 0.5 * fay0[i] * h * h;
          f.z += f.vz * h + 0.5 * faz0[i] * h * h;
          f.ageSec += h;
        }

        const fInd1 = this.computePlanetIndirectAccel();
        for (let i = 0; i < nF; i++) {
          const f = this.fragments[i];
          const field = this.evaluateEulerianField(f.x, f.y, f.z, undefined, this._sampleOut);
          f.vx += 0.5 * (fax0[i] + field.gx + fInd1[0]) * h;
          f.vy += 0.5 * (fay0[i] + field.gy + fInd1[1]) * h;
          f.vz += 0.5 * (faz0[i] + field.gz + fInd1[2]) * h;

          const r = Math.hypot(f.x, f.y, f.z);
          const alt = r - R0;
          if (alt < scaleH * 2.2 && atmosSurfacePressureAtm > 0.01) {
            const rhoAtm = atmosSurfacePressureAtm * Math.exp(-Math.max(0, alt) / scaleH);
            const damp = Math.exp(-clamp(0.18 * rhoAtm * h, 0, 0.35));
            f.vx *= damp;
            f.vy *= damp;
            f.vz *= damp;
            f.temperatureK = clamp(f.temperatureK + rhoAtm * 140 * h, 100, 3200);
          }
        }
      }
    }

    // 2.5 Stellar Nucleosynthesis & Planetary Radiative/Thermal Evolution
    this.stepCelestialEvolution(dt);

    // 3. Roche Tidal Disruption (Eulerian tidal gradient -> Lagrangian fragmentation)
    stepTidalKg += this.evaluateRocheDisruptions();

    // 4. Stratified Collisions, Fragmentation & Mutual Gravitational Accretion
    stepAccretionKg += this.resolveAccretionAndMergers();

    // 5. Lagrangian -> Eulerian Surface Impact / Solidification Return into VoxelPlanet & FVM
    const impactRes = this.resolveSurfaceImpacts(planet);
    stepImpactKg += impactRes.impactedKg;
    out.impactOps.push(...impactRes.ops);
    if (impactRes.ops.length > 0) {
      out.terrainNeedsMassRefresh = true;
    }

    // 6. Update telemetry, orbital elements, and trail history
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      this.recomputeBodyOrbitalTelemetry(b);
      b.trailSampleTimer += dt;
      if (b.trailSampleTimer >= 0.08) {
        b.trailSampleTimer = 0;
        const count = Math.min(b.trailCount + 1, TRAIL_MAX_POINTS);
        if (b.trailCount >= TRAIL_MAX_POINTS) {
          b.trail.copyWithin(0, 3, TRAIL_MAX_POINTS * 3);
          const last = (TRAIL_MAX_POINTS - 1) * 3;
          b.trail[last] = b.x;
          b.trail[last + 1] = b.y;
          b.trail[last + 2] = b.z;
          b.trailCount = TRAIL_MAX_POINTS;
        } else {
          const idx = b.trailCount * 3;
          b.trail[idx] = b.x;
          b.trail[idx + 1] = b.y;
          b.trail[idx + 2] = b.z;
          b.trailCount = count;
        }
      }
    }

    // Smooth rate meters (EMA)
    const alpha = clamp(dt * 2.5, 0.05, 0.5);
    this.tidalShedRateSmoothed = this.tidalShedRateSmoothed * (1 - alpha) + (stepTidalKg / dt) * alpha;
    this.ablationRateSmoothed = this.ablationRateSmoothed * (1 - alpha) + (stepAblationKg / dt) * alpha;
    this.impactSolidRateSmoothed = this.impactSolidRateSmoothed * (1 - alpha) + (stepImpactKg / dt) * alpha;
    this.accretionRateSmoothed = this.accretionRateSmoothed * (1 - alpha) + (stepAccretionKg / dt) * alpha;

    this.synodicTimer += dt;
    if (this.synodicDirty || this.synodicTimer >= 0.25) {
      this.synodicTimer = 0;
      this.updateSynodicAnalysis();
    }

    this.historySampleTimer += dt;
    if (this.historySampleTimer >= 0.24) {
      this.historySampleTimer = 0;
      this.recordHistorySample(true);
    }

    return out;
  }

  private computePlanetIndirectAccel(): [number, number, number] {
    const R0 = Math.max(0.05, this.gravityParams.referenceRadius);
    let ix = 0;
    let iy = 0;
    let iz = 0;
    for (let i = 0; i < this.bodies.length; i++) {
      const b = this.bodies[i];
      if (Math.abs(b.mu) < 1e-10) continue;
      const eps = Math.max(b.radius * 0.72, R0 * 0.04);
      const r2 = b.x * b.x + b.y * b.y + b.z * b.z + eps * eps;
      const invR = 1 / Math.sqrt(r2);
      const invR3 = invR * invR * invR;
      ix += b.mu * b.x * invR3;
      iy += b.mu * b.y * invR3;
      iz += b.mu * b.z * invR3;
    }
    return [ix, iy, iz];
  }

  /**
   * Advances Stellar nucleosynthesis (Main Sequence -> Red Giant -> White Dwarf / Supernova -> Neutron/BH)
   * and Planetary radiative heating / thermal phase evolution (Frozen <-> Ocean <-> Temperate <-> Lava -> Ignition).
   */
  private stepCelestialEvolution(dt: number): void {
    const R0 = this.gravityParams.referenceRadius;
    const stars = this.bodies.filter((b) => b.kind === 'star');

    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.kind === 'star') {
        if (b.evolutionStage === 'main_sequence') {
          const massMult = b.mu / Math.max(1e-4, this.planetMu);
          const burnRate = 0.0012 * Math.pow(Math.max(1, massMult / 16), 1.45);
          b.fuelFraction = Math.max(0, b.fuelFraction - burnRate * dt);
          if (b.fuelFraction <= 0.005) {
            this.advanceStarEvolution(b);
          }
        } else if (b.evolutionStage === 'red_giant') {
          b.fuelFraction = Math.max(0, b.fuelFraction - 0.018 * dt);
          if (b.fuelFraction <= 0.001) {
            this.advanceStarEvolution(b);
          }
        } else if (b.evolutionStage === 'white_dwarf') {
          // Slow radiative cooling
          b.temperatureK = Math.max(3800, b.temperatureK - 18 * dt);
        }
        continue;
      }

      if (b.kind === 'singularity' || b.kind === 'repulsor') continue;

      // Radiative balance from all simulated stars + tidal friction heating
      let absorbedFlux = 0;
      for (const s of stars) {
        const dx = b.x - s.x;
        const dy = b.y - s.y;
        const dz = b.z - s.z;
        const d = Math.max(s.radius * 1.1, Math.hypot(dx, dy, dz));
        const dNorm = d / (R0 * 24);
        absorbedFlux += s.luminositySolar / Math.max(0.015, dNorm * dNorm);
      }

      const eqTempK = stars.length > 0
        ? clamp(285 * Math.pow(Math.max(0.004, absorbedFlux), 0.25), 55, 2900)
        : 190;
      const tidalHeat = clamp(b.tidalStressRatio * 45, 0, 900);
      const targetTemp = Math.max(eqTempK, 140 + tidalHeat);
      const coolRate = b.temperatureK > targetTemp ? 0.09 : 0.16;
      b.temperatureK = clamp(b.temperatureK + (targetTemp - b.temperatureK) * clamp(dt * coolRate, 0, 0.25), 45, 4500);

      if (b.kind === 'planet') {
        if (b.planetType === 'gas_giant' && b.mu > this.planetMu * 7.2) {
          // Brown-dwarf / Gas-giant fusion ignition!
          b.kind = 'star';
          b.spectralClass = 'M';
          b.composition = 'plasma';
          b.evolutionStage = 'main_sequence';
          b.luminositySolar = SPECTRAL_CLASS_PRESETS.M.luminositySolar;
          b.fuelFraction = 0.95;
          b.temperatureK = SPECTRAL_CLASS_PRESETS.M.tempK;
          b.colorHex = SPECTRAL_CLASS_PRESETS.M.colorHex;
          b.hasRing = false;
          b.voxelVersion++;
          this.pushBoundaryEvent({
            kind: 'stellar_evolution',
            label: `${b.name} 质量跨越聚变阈值，点燃为 M 型红矮星`,
            x: b.x,
            y: b.y,
            z: b.z,
            massKg: b.massKg,
            energyJ: 5e38,
          });
        } else if (
          (b.planetType === 'rocky' || b.planetType === 'ocean' || b.planetType === 'dwarf') &&
          b.temperatureK >= 1320
        ) {
          b.planetType = 'lava';
          b.evolutionStage = 'magma_ocean';
          b.colorHex = PLANET_ARCHETYPE_PRESETS.lava.colorHex;
          b.volatileFraction = Math.max(0.01, b.volatileFraction * 0.35);
          b.voxelVersion++;
          this.pushBoundaryEvent({
            kind: 'planetary_evolution',
            label: `${b.name} 表面升温熔融演化为熔岩行星`,
            x: b.x,
            y: b.y,
            z: b.z,
            massKg: b.massKg,
            energyJ: 0,
          });
        } else if (b.planetType === 'lava' && b.temperatureK < 880) {
          b.planetType = 'rocky';
          b.evolutionStage = 'temperate_rock';
          b.colorHex = PLANET_ARCHETYPE_PRESETS.rocky.colorHex;
          b.voxelVersion++;
          this.pushBoundaryEvent({
            kind: 'planetary_evolution',
            label: `${b.name} 岩浆洋冷却凝固为岩石行星`,
            x: b.x,
            y: b.y,
            z: b.z,
            massKg: b.massKg,
            energyJ: 0,
          });
        } else if (b.planetType === 'ocean' && b.temperatureK < 252) {
          if (b.evolutionStage !== 'frozen_world') b.voxelVersion++;
          b.evolutionStage = 'frozen_world';
          b.colorHex = '#bae6fd';
        } else if (b.planetType === 'ocean' && b.temperatureK >= 265 && b.temperatureK < 450) {
          if (b.evolutionStage !== 'ocean_world') b.voxelVersion++;
          b.evolutionStage = 'ocean_world';
          b.colorHex = PLANET_ARCHETYPE_PRESETS.ocean.colorHex;
        }
      }
    }
  }

  public advanceStarEvolution(b: LagrangianBody): void {
    const R0 = this.gravityParams.referenceRadius;
    const massMult = b.mu / Math.max(1e-4, this.planetMu);

    if (b.evolutionStage === 'main_sequence') {
      b.evolutionStage = 'red_giant';
      b.fuelFraction = 0.28;
      b.radius = clamp(b.radius * 1.95, R0 * 0.25, R0 * 1.55);
      b.temperatureK = 3350;
      b.luminositySolar = Math.max(2.8, b.luminositySolar * 3.4);
      b.colorHex = '#fb7185';
      b.voxelVersion++;
      this.pushBoundaryEvent({
        kind: 'stellar_evolution',
        label: `${b.name} 氢核燃尽，膨胀为红巨星`,
        x: b.x,
        y: b.y,
        z: b.z,
        massKg: b.massKg,
        energyJ: 1e39,
      });
      return;
    }

    if (b.evolutionStage === 'red_giant') {
      // Mass-dependent endpoint: massive star -> Core-Collapse Supernova + Nebula ejecta!
      if (massMult >= 26) {
        const shedFrac = 0.42;
        const ejectaKg = b.massKg * shedFrac;
        const ejectaMu = b.mu * shedFrac;
        const ejectCount = 24;
        const perMu = ejectaMu / ejectCount;
        const perKg = ejectaKg / ejectCount;

        for (let k = 0; k < ejectCount; k++) {
          if (this.fragments.length >= MAX_FRAGMENTS) this.fragments.shift();
          const theta = (k / ejectCount) * Math.PI * 2;
          const phi = Math.acos(1 - 2 * (((k * 37) % 23) / 23));
          const dx = Math.sin(phi) * Math.cos(theta);
          const dy = Math.cos(phi) * 0.45;
          const dz = Math.sin(phi) * Math.sin(theta);
          const ejectSpeed = computeCircularSpeed(b.mu, b.radius * 2) * 0.9;
          this.fragments.push({
            x: b.x + dx * b.radius * 1.25,
            y: b.y + dy * b.radius * 1.25,
            z: b.z + dz * b.radius * 1.25,
            vx: b.vx + dx * ejectSpeed,
            vy: b.vy + dy * ejectSpeed,
            vz: b.vz + dz * ejectSpeed,
            mu: perMu,
            massKg: perKg,
            radius: R0 * 0.045,
            densityKgM3: 4800,
            volatileFraction: 0.35,
            temperatureK: 2800,
            composition: k % 2 === 0 ? 'iron' : 'silicate',
            ageSec: 0,
            parentId: b.id,
          });
        }

        b.massKg -= ejectaKg;
        b.mu -= ejectaMu;
        if (massMult >= 46) {
          b.kind = 'singularity';
          b.evolutionStage = 'black_hole';
          b.luminositySolar = 0.02;
          b.radius = R0 * 0.14;
          b.colorHex = '#8b5cf6';
          b.voxelVersion++;
          this.pushBoundaryEvent({
            kind: 'stellar_evolution',
            label: `${b.name} 超新星爆发，坍缩为黑洞奇点`,
            x: b.x,
            y: b.y,
            z: b.z,
            massKg: ejectaKg,
            energyJ: 1e42,
          });
        } else {
          b.spectralClass = 'neutron';
          b.evolutionStage = 'neutron_star';
          b.luminositySolar = 0.12;
          b.temperatureK = 26000;
          b.radius = R0 * 0.11;
          b.colorHex = '#22d3ee';
          b.voxelVersion++;
          this.pushBoundaryEvent({
            kind: 'stellar_evolution',
            label: `${b.name} 超新星爆发，抛射重元素包层并形成中子星`,
            x: b.x,
            y: b.y,
            z: b.z,
            massKg: ejectaKg,
            energyJ: 8e41,
          });
        }
      } else {
        // Low/mid-mass star sheds planetary nebula shell gently -> White Dwarf
        const shedFrac = 0.24;
        const ejectaKg = b.massKg * shedFrac;
        const ejectaMu = b.mu * shedFrac;
        const ejectCount = 14;
        for (let k = 0; k < ejectCount; k++) {
          if (this.fragments.length >= MAX_FRAGMENTS) this.fragments.shift();
          const ang = (k / ejectCount) * Math.PI * 2;
          const dx = Math.cos(ang);
          const dz = Math.sin(ang);
          const spd = computeCircularSpeed(b.mu, b.radius * 3.5) * 0.55;
          this.fragments.push({
            x: b.x + dx * b.radius * 1.4,
            y: b.y + ((k % 3) - 1) * b.radius * 0.25,
            z: b.z + dz * b.radius * 1.4,
            vx: b.vx + dx * spd,
            vy: b.vy,
            vz: b.vz + dz * spd,
            mu: ejectaMu / ejectCount,
            massKg: ejectaKg / ejectCount,
            radius: R0 * 0.036,
            densityKgM3: 1600,
            volatileFraction: 0.75,
            temperatureK: 1450,
            composition: 'icy',
            ageSec: 0,
            parentId: b.id,
          });
        }
        b.massKg -= ejectaKg;
        b.mu -= ejectaMu;
        b.spectralClass = 'white_dwarf';
        b.evolutionStage = 'white_dwarf';
        b.luminositySolar = 0.09;
        b.temperatureK = 15500;
        b.radius = R0 * 0.13;
        b.colorHex = '#e0f2fe';
        b.voxelVersion++;
        this.pushBoundaryEvent({
          kind: 'stellar_evolution',
          label: `${b.name} 抛射行星状星云，坍缩为白矮星`,
          x: b.x,
          y: b.y,
          z: b.z,
          massKg: ejectaKg,
          energyJ: 2e40,
        });
      }
      this.synodicDirty = true;
    }
  }

  public evolveBodyById(id: string): boolean {
    const b = this.bodies.find((item) => item.id === id);
    if (!b) return false;
    if (b.kind === 'star') {
      if (b.evolutionStage === 'main_sequence' || b.evolutionStage === 'red_giant') {
        this.advanceStarEvolution(b);
        return true;
      }
    } else if (b.kind === 'planet') {
      if (b.planetType === 'gas_giant') {
        b.mu = Math.max(b.mu * 1.8, this.planetMu * 7.6);
        b.massKg = b.mu * this.kgPerMuUnit;
        this.stepCelestialEvolution(0.1);
        return true;
      }
    }
    return false;
  }

  private decayRates(dt: number): void {
    const f = Math.exp(-dt * 2.5);
    this.tidalShedRateSmoothed *= f;
    this.ablationRateSmoothed *= f;
    this.impactSolidRateSmoothed *= f;
    this.accretionRateSmoothed *= f;
  }

  private computeAdaptiveSubsteps(): number {
    const R0 = this.gravityParams.referenceRadius;
    let minRatio = 10;
    for (let i = 0; i < this.bodies.length; i++) {
      const r = Math.hypot(this.bodies[i].x, this.bodies[i].y, this.bodies[i].z);
      minRatio = Math.min(minRatio, r / R0);
    }
    if (minRatio < 1.35) return 6;
    if (minRatio < 2.2) return 4;
    return 2;
  }

  private applyFragmentSelfGravity(
    dt: number,
    ax: Float64Array,
    ay: Float64Array,
    az: Float64Array,
  ): void {
    const nF = this.fragments.length;
    if (nF < 2) return;
    const R0 = this.gravityParams.referenceRadius;
    const cellSize = R0 * 0.42;

    const cells = new Map<
      string,
      { sumX: number; sumY: number; sumZ: number; sumMu: number; indices: number[] }
    >();
    for (let i = 0; i < nF; i++) {
      const f = this.fragments[i];
      const cx = Math.floor(f.x / cellSize);
      const cy = Math.floor(f.y / cellSize);
      const cz = Math.floor(f.z / cellSize);
      const key = `${cx},${cy},${cz}`;
      let entry = cells.get(key);
      if (!entry) {
        entry = { sumX: 0, sumY: 0, sumZ: 0, sumMu: 0, indices: [] };
        cells.set(key, entry);
      }
      entry.sumX += f.x * f.mu;
      entry.sumY += f.y * f.mu;
      entry.sumZ += f.z * f.mu;
      entry.sumMu += f.mu;
      entry.indices.push(i);
    }

    // Intra-cell & cluster self-gravity + inelastic collision damping so clumps can condense
    const soft2 = Math.pow(R0 * 0.055, 2);
    for (const entry of cells.values()) {
      if (entry.indices.length < 2 || entry.sumMu <= 0) continue;
      const comX = entry.sumX / entry.sumMu;
      const comY = entry.sumY / entry.sumMu;
      const comZ = entry.sumZ / entry.sumMu;

      // Mean velocity in cell for gentle inelastic ring collision cooling
      let mvx = 0;
      let mvy = 0;
      let mvz = 0;
      for (let k = 0; k < entry.indices.length; k++) {
        const f = this.fragments[entry.indices[k]];
        mvx += f.vx;
        mvy += f.vy;
        mvz += f.vz;
      }
      mvx /= entry.indices.length;
      mvy /= entry.indices.length;
      mvz /= entry.indices.length;

      for (let k = 0; k < entry.indices.length; k++) {
        const idx = entry.indices[k];
        const f = this.fragments[idx];
        const dx = comX - f.x;
        const dy = comY - f.y;
        const dz = comZ - f.z;
        const d2 = dx * dx + dy * dy + dz * dz + soft2;
        const invD = 1 / Math.sqrt(d2);
        const invD3 = invD * invD * invD;
        // Boost mutual self-attraction subtly inside local Roche-safe clumps so accretion is observable in real time
        const effMu = Math.max(0, entry.sumMu - f.mu) * 4.5;
        ax[idx] += dx * effMu * invD3;
        ay[idx] += dy * effMu * invD3;
        az[idx] += dz * effMu * invD3;

        // Subtle inelastic velocity alignment toward cluster mean
        const damp = clamp(dt * 0.45, 0, 0.12);
        f.vx += (mvx - f.vx) * damp;
        f.vy += (mvy - f.vy) * damp;
        f.vz += (mvz - f.vz) * damp;
      }
    }
  }

  /**
   * Checks coherent Lagrangian bodies against the Eulerian Tidal Gradient Tensor
   * and effective Roche limits. Bodies inside their Roche zone shed fragments
   * along the tidal principal axis conserving mass & momentum.
   */
  private evaluateRocheDisruptions(): number {
    const R0 = this.gravityParams.referenceRadius;
    let totalShedKg = 0;

    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.kind === 'star' || b.kind === 'singularity' || b.kind === 'repulsor') continue;
      const r = Math.hypot(b.x, b.y, b.z);
      if (r <= R0 * 1.01) continue;

      const roche = computeRocheLimits(R0, this.planetDensityKgM3, b.densityKgM3);
      b.rocheFluidRadius = roche.fluidRocheR;
      b.rocheRigidRadius = roche.rigidRocheR;
      b.rocheFluidRatio = r / Math.max(1e-4, roche.fluidRocheR);
      b.rocheRigidRatio = r / Math.max(1e-4, roche.rigidRocheR);

      // Compare Eulerian tidal stretch acceleration (lambda_max * radius) vs self-gravity + tensile strength
      const selfGravitySurf = Math.abs(b.mu) / Math.max(b.radius * b.radius, 1e-6);
      const strengthResist =
        b.composition === 'icy'
          ? selfGravitySurf * 0.35
          : selfGravitySurf * (0.9 + clamp(b.tensileStrengthPa / 2e6, 0.2, 2.5));
      const tidalForce = b.tidalStretchAccel * b.radius;
      const rocheThresholdDist = b.composition === 'icy' ? roche.fluidRocheR : roche.rigidRocheR;

      b.tidalStressRatio = Math.max(
        rocheThresholdDist / Math.max(r, 1e-4),
        tidalForce / Math.max(selfGravitySurf + strengthResist, 1e-6),
      );

      // Trigger tidal disruption if inside effective Roche radius and body still has meaningful size
      if (r < rocheThresholdDist && b.radius > R0 * 0.042 && b.ageSec > 0.2) {
        const isDeepBreakup = r < roche.rigidRocheR * 0.92;
        const shedCount = isDeepBreakup ? 14 : 5;
        const shedFraction = isDeepBreakup ? 0.88 : 0.28;
        const shedMassKg = b.massKg * shedFraction;
        const shedMu = b.mu * shedFraction;

        // Radial vector for tidal Lagrange lobes (inner/outer tidal tails)
        const rx = b.x / r;
        const ry = b.y / r;
        const rz = b.z / r;
        const perFragMu = shedMu / shedCount;
        const perFragKg = shedMassKg / shedCount;
        const fragRad = Math.max(R0 * 0.02, b.radius * Math.cbrt(shedFraction / shedCount));

        for (let k = 0; k < shedCount; k++) {
          if (this.fragments.length >= MAX_FRAGMENTS) {
            this.fragments.shift();
          }
          const lobe = k % 2 === 0 ? 1 : -1;
          const jitter = ((k * 37) % 10) / 10 - 0.5;
          const offsetMag = b.radius * (0.9 + 0.55 * (k / shedCount)) * lobe;
          const px = b.x + rx * offsetMag + jitter * b.radius * 0.35;
          const py = b.y + ry * offsetMag + jitter * b.radius * 0.25;
          const pz = b.z + rz * offsetMag - jitter * b.radius * 0.35;

          // Differential orbital shear kick so ring spreads along orbit!
          const shearSpeed = Math.hypot(b.vx, b.vy, b.vz) * 0.055 * -lobe;
          this.fragments.push({
            x: px,
            y: py,
            z: pz,
            vx: b.vx + rx * lobe * 0.25 + (px - b.x) * 0.08 + shearSpeed * (-rz),
            vy: b.vy + jitter * 0.15,
            vz: b.vz + rz * lobe * 0.25 + (pz - b.z) * 0.08 + shearSpeed * rx,
            mu: perFragMu,
            massKg: perFragKg,
            radius: fragRad,
            densityKgM3: b.densityKgM3,
            volatileFraction: b.volatileFraction,
            temperatureK: b.temperatureK + 45,
            composition: b.composition,
            ageSec: 0,
            parentId: b.id,
          });
        }

        totalShedKg += shedMassKg;
        this.cumulativeTidalDisruptions++;
        this.pushBoundaryEvent({
          kind: 'roche_disruption',
          label: `${b.name} 跨入洛希极限撕裂 (${shedCount} 环碎屑)`,
          x: b.x,
          y: b.y,
          z: b.z,
          massKg: shedMassKg,
          energyJ: 0.5 * shedMassKg * (b.vx * b.vx + b.vy * b.vy + b.vz * b.vz),
        });

        if (isDeepBreakup || b.massKg - shedMassKg < this.planetMu * 1e-6 * this.kgPerMuUnit) {
          if (this.selectedBodyId === b.id) {
            this.selectedBodyId = null;
          }
          this.bodies.splice(i, 1);
        } else {
          b.massKg -= shedMassKg;
          b.mu -= shedMu;
          b.radius *= Math.cbrt(1 - shedFraction);
          b.ageSec = 0; // brief cooldown before next peel
        }
        this.synodicDirty = true;
      }
    }

    return totalShedKg;
  }

  /**
   * Resolves mutual gravitational accretion:
   *   1. Body <-> Body inelastic mergers (or singularity absorption)
   *   2. Fragment -> Body gravitational capture
   *   3. Fragment swarm clustering -> newly born coherent moonlet/planetesimal!
   */
  private resolveAccretionAndMergers(): number {
    const R0 = this.gravityParams.referenceRadius;
    let accretedKg = 0;

    // 1. Body-Body Stratified Collisions (Merger Coalescence OR Giant Impact Ejecta + Thermal Melt!)
    for (let i = 0; i < this.bodies.length; i++) {
      const a = this.bodies[i];
      if (!a) continue;
      for (let j = i + 1; j < this.bodies.length; j++) {
        const b = this.bodies[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const dist = Math.hypot(dx, dy, dz);
        const touchDist = a.radius + b.radius;
        if (dist > touchDist) continue;

        // Repulsor prevents merger
        if (a.kind === 'repulsor' || b.kind === 'repulsor') continue;

        const mA = a.massKg;
        const mB = b.massKg;
        const totalM = mA + mB;
        if (totalM <= 0) continue;

        // Keep more massive body as primary
        const primary = mA >= mB ? a : b;
        const secondary = mA >= mB ? b : a;
        const removeIdx = mA >= mB ? j : i;

        const relVx = secondary.vx - primary.vx;
        const relVy = secondary.vy - primary.vy;
        const relVz = secondary.vz - primary.vz;
        const relSpeed = Math.hypot(relVx, relVy, relVz);
        const reducedM = (mA * mB) / totalM;
        const impactE = 0.5 * reducedM * relSpeed * relSpeed;
        const mutualEsc = Math.sqrt((2 * (Math.abs(primary.mu) + Math.abs(secondary.mu))) / Math.max(touchDist, 0.1));
        const isHypervelocity =
          primary.kind !== 'star' &&
          primary.kind !== 'singularity' &&
          secondary.kind !== 'star' &&
          relSpeed > Math.max(mutualEsc * 1.45, 2.2);

        const colX = (a.x * mA + b.x * mB) / totalM;
        const colY = (a.y * mA + b.y * mB) / totalM;
        const colZ = (a.z * mA + b.z * mB) / totalM;

        // Shed molten/silicate impact ejecta disk on energetic planet/moon collisions while conserving total mass!
        let ejectaMassKg = 0;
        let ejectaMu = 0;
        if (
          primary.kind !== 'star' &&
          primary.kind !== 'singularity' &&
          (isHypervelocity || primary.kind === 'planet' || secondary.kind === 'planet')
        ) {
          const ejectFrac = isHypervelocity ? 0.36 : 0.14;
          ejectaMassKg = secondary.massKg * ejectFrac;
          ejectaMu = secondary.mu * ejectFrac;
          const ejectCount = isHypervelocity ? 12 : 7;
          const perKg = ejectaMassKg / ejectCount;
          const perMu = ejectaMu / ejectCount;
          const comVx = (a.vx * mA + b.vx * mB) / totalM;
          const comVy = (a.vy * mA + b.vy * mB) / totalM;
          const comVz = (a.vz * mA + b.vz * mB) / totalM;

          for (let k = 0; k < ejectCount; k++) {
            if (this.fragments.length >= MAX_FRAGMENTS) this.fragments.shift();
            const ang = (k / ejectCount) * Math.PI * 2;
            const outR = (primary.radius + secondary.radius * 0.4) * 1.2;
            const ox = Math.cos(ang);
            const oz = Math.sin(ang);
            const oy = (((k * 29) % 7) - 3) * 0.12;
            const kick = Math.max(mutualEsc * 0.65, relSpeed * 0.32);
            this.fragments.push({
              x: colX + ox * outR,
              y: colY + oy * outR,
              z: colZ + oz * outR,
              vx: comVx + ox * kick * 0.7 - oz * kick * 0.55,
              vy: comVy + oy * kick * 0.4,
              vz: comVz + oz * kick * 0.7 + ox * kick * 0.55,
              mu: perMu,
              massKg: perKg,
              radius: Math.max(R0 * 0.025, secondary.radius * Math.cbrt(ejectFrac / ejectCount)),
              densityKgM3: secondary.densityKgM3,
              volatileFraction: secondary.volatileFraction * 0.5,
              temperatureK: clamp(1600 + relSpeed * 90, 900, 3800),
              composition: 'silicate',
              ageSec: 0,
              parentId: primary.id,
            });
          }
        }

        const retainedM = Math.max(totalM * 0.1, totalM - ejectaMassKg);
        const retainedMu = Math.max(0, Math.abs(primary.mu) + Math.abs(secondary.mu) - ejectaMu);

        // Momentum conservation
        primary.x = colX;
        primary.y = colY;
        primary.z = colZ;
        primary.vx = (a.vx * mA + b.vx * mB) / totalM;
        primary.vy = (a.vy * mA + b.vy * mB) / totalM;
        primary.vz = (a.vz * mA + b.vz * mB) / totalM;
        primary.massKg = retainedM;
        primary.mu = primary.kind === 'singularity' ? retainedMu : retainedMu;
        if (primary.kind !== 'singularity') {
          const volFrac = retainedM / totalM;
          primary.radius = Math.cbrt((Math.pow(a.radius, 3) + Math.pow(b.radius, 3)) * volFrac);
        }
        primary.volatileFraction = (a.volatileFraction * mA + b.volatileFraction * mB) / totalM;
        primary.temperatureK = clamp(
          (a.temperatureK * mA + b.temperatureK * mB) / totalM + relSpeed * (isHypervelocity ? 110 : 52),
          100,
          primary.kind === 'star' ? 45000 : 4500,
        );
        if (primary.kind === 'star') {
          primary.fuelFraction = clamp(primary.fuelFraction + 0.08 * (mB / Math.max(1, mA)), 0, 1);
          primary.luminositySolar *= 1 + 0.4 * (mB / Math.max(1, mA));
        } else if (primary.kind === 'planet' && primary.temperatureK >= 1320) {
          primary.planetType = 'lava';
          primary.evolutionStage = 'magma_ocean';
          primary.colorHex = PLANET_ARCHETYPE_PRESETS.lava.colorHex;
        }
        primary.voxelVersion++;
        primary.accretedCount += 1 + secondary.accretedCount;

        accretedKg += secondary.massKg;
        this.cumulativeBodyMergers++;
        this.pushBoundaryEvent({
          kind: ejectaMassKg > 0 ? 'giant_collision' : 'body_merger',
          label:
            ejectaMassKg > 0
              ? `${primary.name} 剧烈撞击 ${secondary.name}（抛射熔融碎屑环）`
              : `${primary.name} 吸积并合 ${secondary.name}`,
          x: primary.x,
          y: primary.y,
          z: primary.z,
          massKg: secondary.massKg,
          energyJ: impactE,
        });

        if (this.selectedBodyId === secondary.id) {
          this.selectedBodyId = primary.id;
        }
        if (this.lockedFrameBodyId === secondary.id) {
          this.lockedFrameBodyId = primary.id;
        }
        this.bodies.splice(removeIdx, 1);
        this.synodicDirty = true;
        if (removeIdx === i) {
          i--;
          break;
        } else {
          j--;
        }
      }
    }

    // 2. Fragment -> Coherent Body Accretion Capture
    for (let fIdx = this.fragments.length - 1; fIdx >= 0; fIdx--) {
      const f = this.fragments[fIdx];
      let captured = false;
      for (let bIdx = 0; bIdx < this.bodies.length; bIdx++) {
        const b = this.bodies[bIdx];
        if (b.kind === 'repulsor') continue;
        // Skip fresh Roche ejecta from same parent right at birth
        if (f.parentId === b.id && f.ageSec < 1.2) continue;

        const dx = f.x - b.x;
        const dy = f.y - b.y;
        const dz = f.z - b.z;
        const dist = Math.hypot(dx, dy, dz);
        const captureR = b.radius + f.radius * 1.65;
        if (dist <= captureR) {
          const totalM = b.massKg + f.massKg;
          b.vx = (b.vx * b.massKg + f.vx * f.massKg) / totalM;
          b.vy = (b.vy * b.massKg + f.vy * f.massKg) / totalM;
          b.vz = (b.vz * b.massKg + f.vz * f.massKg) / totalM;
          b.massKg = totalM;
          b.mu += f.mu;
          if (b.kind !== 'singularity') {
            b.radius = Math.cbrt(Math.pow(b.radius, 3) + Math.pow(f.radius, 3));
          }
          b.accretedCount++;
          b.regime = 'accreting';
          accretedKg += f.massKg;
          this.fragments.splice(fIdx, 1);
          captured = true;
          break;
        }
      }
      if (captured) continue;
    }

    // 3. Fragment-Cluster Self-Gravitation -> Nucleate Newly Born Planetesimal/Moon!
    if (this.fragments.length >= 6 && this.bodies.length < MAX_BODIES) {
      const cellSize = R0 * 0.24;
      const clusterMap = new Map<string, number[]>();
      for (let i = 0; i < this.fragments.length; i++) {
        const f = this.fragments[i];
        // Only nucleate outside rigid Roche radius so rings inside Roche limit stay rings!
        const r = Math.hypot(f.x, f.y, f.z);
        if (r < R0 * 1.95 || f.ageSec < 0.75) continue;
        const key = `${Math.floor(f.x / cellSize)},${Math.floor(f.y / cellSize)},${Math.floor(f.z / cellSize)}`;
        let list = clusterMap.get(key);
        if (!list) {
          list = [];
          clusterMap.set(key, list);
        }
        list.push(i);
      }

      const consumedIndices = new Set<number>();
      for (const indices of clusterMap.values()) {
        if (indices.length < 6 || this.bodies.length >= MAX_BODIES) continue;

        let sumM = 0;
        let sumMu = 0;
        let sumVol = 0;
        let cx = 0;
        let cy = 0;
        let cz = 0;
        let vx = 0;
        let vy = 0;
        let vz = 0;
        let sumVolatiles = 0;
        let sumTemp = 0;
        for (const idx of indices) {
          const f = this.fragments[idx];
          sumM += f.massKg;
          sumMu += f.mu;
          sumVol += Math.pow(f.radius, 3);
          cx += f.x * f.massKg;
          cy += f.y * f.massKg;
          cz += f.z * f.massKg;
          vx += f.vx * f.massKg;
          vy += f.vy * f.massKg;
          vz += f.vz * f.massKg;
          sumVolatiles += f.volatileFraction * f.massKg;
          sumTemp += f.temperatureK * f.massKg;
        }
        if (sumM <= 0) continue;
        cx /= sumM;
        cy /= sumM;
        cz /= sumM;
        vx /= sumM;
        vy /= sumM;
        vz /= sumM;

        // Verify low velocity dispersion inside cluster (bound gravitational collapse!)
        let dispSq = 0;
        for (const idx of indices) {
          const f = this.fragments[idx];
          dispSq +=
            (f.vx - vx) * (f.vx - vx) +
            (f.vy - vy) * (f.vy - vy) +
            (f.vz - vz) * (f.vz - vz);
        }
        const rmsDisp = Math.sqrt(dispSq / indices.length);
        const newRadius = clamp(Math.cbrt(sumVol), R0 * 0.055, R0 * 0.28);
        const localEsc = Math.sqrt((2 * Math.max(sumMu, 1e-6)) / Math.max(cellSize * 0.5, newRadius));
        if (rmsDisp > Math.max(localEsc * 2.2, 1.8)) continue;

        const volRatio = sumVolatiles / sumM;
        const comp: BodyComposition = volRatio > 0.45 ? 'icy' : 'silicate';
        const born = this.launchBody({
          name: `吸积新星-${this.nextBodySeq}`,
          kind: newRadius > R0 * 0.11 ? 'moon' : 'planetesimal',
          composition: comp,
          x: cx,
          y: cy,
          z: cz,
          vx,
          vy,
          vz,
          radius: newRadius,
          muOverride: sumMu,
        });
        // Correct baseline double-count since fragments were already in baseline
        this.initialBaselineMassKg -= born.massKg;
        born.accretedCount = indices.length;
        born.temperatureK = clamp(sumTemp / sumM + 140, 120, 1800);
        born.regime = 'accreting';

        accretedKg += sumM;
        this.cumulativeAccretionBirths++;
        this.pushBoundaryEvent({
          kind: 'accretion_birth',
          label: `${indices.length} 碎屑吸积凝聚成 ${born.name}`,
          x: cx,
          y: cy,
          z: cz,
          massKg: sumM,
          energyJ: 0.5 * sumM * (vx * vx + vy * vy + vz * vz),
        });

        for (const idx of indices) consumedIndices.add(idx);
        this.synodicDirty = true;
      }

      if (consumedIndices.size > 0) {
        const sorted = Array.from(consumedIndices).sort((a, b) => b - a);
        for (const idx of sorted) {
          this.fragments.splice(idx, 1);
        }
      }
    }

    return accretedKg;
  }

  /**
   * Resolves Lagrangian -> Eulerian planetary surface impacts and low-speed fragment
   * solidification, emitting conservative ops to update VoxelPlanet & EulerianFvmGrid.
   */
  private resolveSurfaceImpacts(planet: VoxelPlanet | null): {
    impactedKg: number;
    ops: EulerianImpactOp[];
  } {
    const R0 = this.gravityParams.referenceRadius;
    const ops: EulerianImpactOp[] = [];
    let impactedKg = 0;

    const checkHit = (x: number, y: number, z: number, bodyRad: number): boolean => {
      if (planet) {
        return planet.sampleDensity(x, y, z, true) >= -bodyRad * 0.25;
      }
      return Math.hypot(x, y, z) <= R0 + bodyRad * 0.25;
    };

    // Check Coherent Bodies
    for (let i = this.bodies.length - 1; i >= 0; i--) {
      const b = this.bodies[i];
      if (b.kind === 'singularity' || b.kind === 'repulsor') continue;
      if (!checkHit(b.x, b.y, b.z, b.radius)) continue;

      const r = Math.hypot(b.x, b.y, b.z) || 1;
      const nx = b.x / r;
      const ny = b.y / r;
      const nz = b.z / r;
      const speed = Math.hypot(b.vx, b.vy, b.vz);
      const kineticE = 0.5 * b.massKg * speed * speed;
      const vEsc = Math.sqrt((2 * this.planetMu) / Math.max(r, R0 * 0.5));
      const isSettling = speed < vEsc * 0.28 && b.radius < R0 * 0.1;

      ops.push({
        x: b.x,
        y: b.y,
        z: b.z,
        nx,
        ny,
        nz,
        massKg: b.massKg,
        radius: b.radius,
        impactSpeed: speed,
        kineticEnergyJ: kineticE,
        materialId: COMPOSITION_PROPS[b.composition].materialId,
        volatileFraction: b.volatileFraction,
        isLowSpeedSettling: isSettling,
      });

      this.planetMassDeltaKg += b.massKg;
      impactedKg += b.massKg;
      this.cumulativeVoxelImpacts++;

      this.pushBoundaryEvent({
        kind: isSettling ? 'settling_accretion' : 'impact_to_voxel',
        label: `${b.name} ${isSettling ? '沉降固化回归体素' : '撞击回归体素/FVM'}`,
        x: b.x,
        y: b.y,
        z: b.z,
        massKg: b.massKg,
        energyJ: kineticE,
      });

      if (this.selectedBodyId === b.id) {
        this.selectedBodyId = null;
      }
      if (this.lockedFrameBodyId === b.id) {
        this.lockedFrameBodyId = null;
      }
      this.bodies.splice(i, 1);
      this.synodicDirty = true;
    }

    // Check Fragments
    for (let i = this.fragments.length - 1; i >= 0; i--) {
      const f = this.fragments[i];
      if (!checkHit(f.x, f.y, f.z, f.radius)) continue;

      const r = Math.hypot(f.x, f.y, f.z) || 1;
      const nx = f.x / r;
      const ny = f.y / r;
      const nz = f.z / r;
      const speed = Math.hypot(f.vx, f.vy, f.vz);
      const kineticE = 0.5 * f.massKg * speed * speed;
      const vEsc = Math.sqrt((2 * this.planetMu) / Math.max(r, R0 * 0.5));
      const isSettling = speed < vEsc * 0.48;

      ops.push({
        x: f.x,
        y: f.y,
        z: f.z,
        nx,
        ny,
        nz,
        massKg: f.massKg,
        radius: f.radius,
        impactSpeed: speed,
        kineticEnergyJ: kineticE,
        materialId: COMPOSITION_PROPS[f.composition].materialId,
        volatileFraction: f.volatileFraction,
        isLowSpeedSettling: isSettling,
      });

      this.planetMassDeltaKg += f.massKg;
      impactedKg += f.massKg;
      this.cumulativeVoxelImpacts++;
      this.fragments.splice(i, 1);
    }

    if (this.selectedBodyId === null && this.bodies.length > 0) {
      this.selectedBodyId = this.bodies[0].id;
    }

    return { impactedKg, ops };
  }

  public getDominantStar(): LagrangianBody | null {
    let best: LagrangianBody | null = null;
    for (const b of this.bodies) {
      if (b.kind === 'star' && (!best || b.mu > best.mu)) {
        best = b;
      }
    }
    return best;
  }

  public getDominantAttractorForPoint(
    px: number,
    py: number,
    pz: number,
    excludeId?: string,
  ): {
    parentBody: LagrangianBody | null;
    mu: number;
    relX: number;
    relY: number;
    relZ: number;
    relDist: number;
  } {
    const dPlanet = Math.max(1e-4, Math.hypot(px, py, pz));
    let bestScore = this.planetMu / (dPlanet * dPlanet);
    let parentBody: LagrangianBody | null = null;
    let mu = this.planetMu;
    let relX = px;
    let relY = py;
    let relZ = pz;
    let relDist = dPlanet;

    for (const cand of this.bodies) {
      if (cand.id === excludeId) continue;
      if (cand.kind !== 'star' && cand.kind !== 'singularity' && cand.kind !== 'planet') continue;
      if (cand.mu <= this.planetMu * 0.5) continue;
      const dx = px - cand.x;
      const dy = py - cand.y;
      const dz = pz - cand.z;
      const d = Math.max(cand.radius * 0.5, Math.hypot(dx, dy, dz));
      const score = cand.mu / (d * d);
      if (score > bestScore) {
        bestScore = score;
        parentBody = cand;
        mu = cand.mu;
        relX = dx;
        relY = dy;
        relZ = dz;
        relDist = d;
      }
    }

    return { parentBody, mu, relX, relY, relZ, relDist };
  }

  private recomputeBodyOrbitalTelemetry(b: LagrangianBody): void {
    const R0 = this.gravityParams.referenceRadius;
    const dom = this.getDominantAttractorForPoint(b.x, b.y, b.z, b.id);
    const parent = dom.parentBody;
    b.orbitalParentId = parent ? parent.id : null;

    const rx = dom.relX;
    const ry = dom.relY;
    const rz = dom.relZ;
    const r = dom.relDist;
    const rvx = parent ? b.vx - parent.vx : b.vx;
    const rvy = parent ? b.vy - parent.vy : b.vy;
    const rvz = parent ? b.vz - parent.vz : b.vz;
    const effMu = parent ? parent.mu + Math.max(0, b.mu) : this.planetMu + (b.kind === 'star' ? b.mu : 0);

    const v2 = rvx * rvx + rvy * rvy + rvz * rvz;
    const eps = 0.5 * v2 - effMu / Math.max(r, 1e-4);
    b.orbitalEnergy = eps;

    // Specific angular momentum h = r_rel x v_rel
    const hx = ry * rvz - rz * rvy;
    const hy = rz * rvx - rx * rvz;
    const hz = rx * rvy - ry * rvx;
    const hMag = Math.hypot(hx, hy, hz);
    b.specificAngularMomentum = hMag;

    // Eccentricity vector e = (v x h)/mu - r_hat
    if (r > 1e-4 && effMu > 1e-6) {
      const vxhX = rvy * hz - rvz * hy;
      const vxhY = rvz * hx - rvx * hz;
      const vxhZ = rvx * hy - rvy * hx;
      const ex = vxhX / effMu - rx / r;
      const ey = vxhY / effMu - ry / r;
      const ez = vxhZ / effMu - rz / r;
      b.eccentricity = clamp(Math.hypot(ex, ey, ez), 0, 9.99);
    } else {
      b.eccentricity = 0;
    }

    if (eps < -1e-6) {
      const a = -effMu / (2 * eps);
      b.semiMajorAxis = a;
      b.periapsis = Math.max(0, a * (1 - b.eccentricity));
      b.apoapsis = a * (1 + b.eccentricity);
    } else {
      b.semiMajorAxis = Infinity;
      b.periapsis = r;
      b.apoapsis = Infinity;
    }

    const rFromPlanet = Math.hypot(b.x, b.y, b.z);
    const roche = computeRocheLimits(R0, this.planetDensityKgM3, b.densityKgM3);
    b.rocheFluidRadius = roche.fluidRocheR;
    b.rocheRigidRadius = roche.rigidRocheR;
    b.rocheFluidRatio = rFromPlanet / Math.max(1e-4, roche.fluidRocheR);
    b.rocheRigidRatio = rFromPlanet / Math.max(1e-4, roche.rigidRocheR);

    if (b.kind === 'star') {
      b.regime = 'stellar_primary';
    } else if (b.kind === 'singularity' || b.kind === 'repulsor') {
      b.regime = 'attractor';
    } else if (b.ablationRateKgS > 1e8) {
      b.regime = 'aerobraking';
    } else if (rFromPlanet <= roche.rigidRocheR * 1.05) {
      b.regime = 'roche_rigid_breakup';
    } else if (rFromPlanet <= roche.fluidRocheR * 1.05) {
      b.regime = 'roche_fluid_stress';
    } else if (b.accretedCount > 0 && b.ageSec < 6) {
      b.regime = 'accreting';
    } else if (parent && parent.kind === 'star') {
      b.regime = 'heliocentric_orbit';
    } else {
      let regime: LagrangeRegimeLabel = 'free_orbit';
      if (this.synodicCache.valid && this.synodicCache.referenceBodyId !== b.id) {
        const l4 = this.synodicCache.lagrangePoints.find((lp) => lp.id === 'L4');
        const l5 = this.synodicCache.lagrangePoints.find((lp) => lp.id === 'L5');
        const tol = R0 * 0.85;
        if (l4 && Math.hypot(b.x - l4.x, b.y - l4.y, b.z - l4.z) < tol) {
          regime = 'L4_trojan';
        } else if (l5 && Math.hypot(b.x - l5.x, b.y - l5.y, b.z - l5.z) < tol) {
          regime = 'L5_trojan';
        }
      }
      b.regime = regime;
    }
  }

  private pushBoundaryEvent(
    ev: Omit<ELBoundaryEvent, 'id' | 'simTimeSec' | 'ageSec'>,
  ): void {
    this.recentEvents.unshift({
      ...ev,
      id: this.nextEventSeq++,
      simTimeSec: this.simTimeSec,
      ageSec: 0,
    });
    if (this.recentEvents.length > 24) {
      this.recentEvents.length = 24;
    }
  }

  private createEmptySynodic(planetRadius: number): SynodicPlaneAnalysis {
    return {
      valid: false,
      referenceBodyId: null,
      referenceBodyName: '主星惯性赤道面',
      origin: [0, 0, 0],
      axisU: [1, 0, 0],
      axisV: [0, 0, 1],
      axisN: [0, 1, 0],
      omegaRadS: 0,
      halfExtent: planetRadius * 4.5,
      gridSize: 36,
      potentialGrid: new Float32Array(36 * 36),
      minPhi: -1,
      maxPhi: 0,
      rocheFluidPlanetR: planetRadius * 2.44,
      rocheRigidPlanetR: planetRadius * 1.26,
      lagrangePoints: [],
      contourSegments: [],
    };
  }

  /**
   * Computes exact synodic effective potential Phi_eff(u,v) = Phi(x) - 0.5 * |omega x (x - r_cm)|^2,
   * collinear L1-L3 Newton roots, equilateral L4-L5 points, and Marching Squares equipotential lines.
   */
  public updateSynodicAnalysis(): SynodicPlaneAnalysis {
    const R0 = this.gravityParams.referenceRadius;
    this.synodicDirty = false;

    const isVirtualFrame = this.isVirtualFrameId(this.lockedFrameBodyId);
    const lockedBody =
      !isVirtualFrame && this.lockedFrameBodyId
        ? this.bodies.find((b) => b.id === this.lockedFrameBodyId) ?? null
        : null;
    if (this.lockedFrameBodyId !== null && !isVirtualFrame && !lockedBody) {
      this.lockedFrameBodyId = null;
    }

    const baryInfo = this.lockedFrameBodyId === 'barycenter' ? this.computePrimaryBarycenter() : null;
    const lpMatch =
      this.lockedFrameBodyId && /^lagrange:L[1-5]$/.test(this.lockedFrameBodyId)
        ? this.synodicCache.lagrangePoints.find(
            (pt) => pt.id === this.lockedFrameBodyId?.slice('lagrange:'.length),
          ) ?? null
        : null;

    const originX = baryInfo ? baryInfo.origin[0] : lpMatch ? lpMatch.x : lockedBody ? lockedBody.x : 0;
    const originY = baryInfo ? baryInfo.origin[1] : lpMatch ? lpMatch.y : lockedBody ? lockedBody.y : 0;
    const originZ = baryInfo ? baryInfo.origin[2] : lpMatch ? lpMatch.z : lockedBody ? lockedBody.z : 0;
    const originR = lockedBody ? Math.max(0.25 * R0, lockedBody.radius) : R0;
    const originMu = baryInfo
      ? Math.max(1e-4, baryInfo.totalMu)
      : lockedBody
        ? Math.max(1e-4, Math.abs(lockedBody.mu))
        : this.planetMu;
    const originDensity = lockedBody ? lockedBody.densityKgM3 : this.planetDensityKgM3;

    // Pick reference massive companion relative to the active frame center
    let refBody: LagrangianBody | null = null;
    if (lockedBody) {
      // Prefer a satellite orbiting the locked body; otherwise use the selected other body or parent
      let bestMu = 0;
      for (const b of this.bodies) {
        if (b.id === lockedBody.id || b.kind === 'repulsor') continue;
        if (b.orbitalParentId === lockedBody.id && b.mu > bestMu) {
          bestMu = b.mu;
          refBody = b;
        }
      }
      if (!refBody && this.selectedBodyId && this.selectedBodyId !== lockedBody.id) {
        refBody = this.bodies.find((b) => b.id === this.selectedBodyId && b.mu > 0) ?? null;
      }
    } else {
      refBody = this.bodies.find((b) => b.id === this.selectedBodyId && b.mu > 0) ?? null;
      if (!refBody) {
        let bestMu = 0;
        for (const b of this.bodies) {
          if (b.mu > bestMu && b.kind !== 'repulsor') {
            bestMu = b.mu;
            refBody = b;
          }
        }
      }
    }

    // Determine orbital plane basis (U along origin->refBody or frame parent->origin, N along h, V = N x U)
    let ux = 1;
    let uy = 0;
    let uz = 0;
    let nx = 0;
    let ny = 1;
    let nz = 0;
    let vx = 0;
    let vy = 0;
    let vz = 1;
    let omegaRadS = 0;
    let sepD = originR * 3.0;
    let qMassRatio = 0.02;
    let baryOffset = 0;

    if (refBody) {
      const rx = refBody.x - originX;
      const ry = refBody.y - originY;
      const rz = refBody.z - originZ;
      const rLen = Math.hypot(rx, ry, rz);
      if (rLen > 1e-4) {
        sepD = rLen;
        ux = rx / rLen;
        uy = ry / rLen;
        uz = rz / rLen;

        const rvx = refBody.vx - (lockedBody ? lockedBody.vx : 0);
        const rvy = refBody.vy - (lockedBody ? lockedBody.vy : 0);
        const rvz = refBody.vz - (lockedBody ? lockedBody.vz : 0);

        const hx = ry * rvz - rz * rvy;
        const hy = rz * rvx - rx * rvz;
        const hz = rx * rvy - ry * rvx;
        const hLen = Math.hypot(hx, hy, hz);
        if (hLen > 1e-4) {
          nx = hx / hLen;
          ny = hy / hLen;
          nz = hz / hLen;
          omegaRadS = hLen / (rLen * rLen);
        } else {
          omegaRadS = Math.sqrt(originMu / Math.pow(rLen, 3));
        }

        vx = ny * uz - nz * uy;
        vx = Number.isFinite(vx) ? vx : 0;
        vy = nz * ux - nx * uz;
        vz = nx * uy - ny * ux;
        const vLen = Math.hypot(vx, vy, vz) || 1;
        vx /= vLen;
        vy /= vLen;
        vz /= vLen;

        const muTot = originMu + Math.max(0, refBody.mu);
        qMassRatio = clamp(Math.max(0, refBody.mu) / Math.max(muTot, 1e-6), 0.0005, 0.45);
        baryOffset = sepD * qMassRatio;
      }
    } else if (lockedBody && this.frameLockCorotating) {
      const basis = this.getLockedFrameBasis();
      ux = basis.axisU[0];
      uy = basis.axisU[1];
      uz = basis.axisU[2];
      vx = basis.axisV[0];
      vy = basis.axisV[1];
      vz = basis.axisV[2];
      nx = basis.axisN[0];
      ny = basis.axisN[1];
      nz = basis.axisN[2];
      omegaRadS = basis.omegaRadS;
    }

    let maxBodyR = originR * 4.4;
    for (const b of this.bodies) {
      if (lockedBody && b.id === lockedBody.id) continue;
      const br = Math.hypot(b.x - originX, b.y - originY, b.z - originZ);
      if (lockedBody) {
        if (br < Math.max(R0 * 24, originR * 22) && br * 1.32 > maxBodyR) {
          maxBodyR = br * 1.32;
        }
      } else if (br * 1.32 > maxBodyR) {
        maxBodyR = br * 1.32;
      }
    }
    const halfExtent = clamp(
      Math.max(maxBodyR, refBody ? sepD * 1.55 : originR * 4.6),
      Math.max(R0 * 1.6, originR * 3.2),
      R0 * 75.0,
    );

    const gridSize = 36;
    const grid = new Float32Array(gridSize * gridSize);
    const omegaSq = omegaRadS * omegaRadS;
    const baryX = originX + ux * baryOffset;
    const baryY = originY + uy * baryOffset;
    const baryZ = originZ + uz * baryOffset;

    let minPhi = Infinity;
    let maxPhi = -Infinity;

    for (let j = 0; j < gridSize; j++) {
      const vCoord = ((j / (gridSize - 1)) * 2 - 1) * halfExtent;
      for (let i = 0; i < gridSize; i++) {
        const uCoord = ((i / (gridSize - 1)) * 2 - 1) * halfExtent;
        const wx = originX + ux * uCoord + vx * vCoord;
        const wy = originY + uy * uCoord + vy * vCoord;
        const wz = originZ + uz * uCoord + vz * vCoord;

        const f = this.evaluateEulerianField(wx, wy, wz, undefined, this._sampleOut);
        const dxB = wx - baryX;
        const dyB = wy - baryY;
        const dzB = wz - baryZ;
        const axialDot = dxB * nx + dyB * ny + dzB * nz;
        const rPerpSq = Math.max(0, dxB * dxB + dyB * dyB + dzB * dzB - axialDot * axialDot);
        const clampedPhi = Math.max(f.phi, -originMu / (originR * 0.65));
        const phiEff = clampedPhi - 0.5 * omegaSq * rPerpSq;

        grid[j * gridSize + i] = phiEff;
        if (phiEff < minPhi) minPhi = phiEff;
        if (phiEff > maxPhi) maxPhi = phiEff;
      }
    }

    const lagrangePoints: LagrangePoint2D[] = [];
    if (refBody && sepD > originR * 1.1) {
      const mu2 = qMassRatio;
      const mu1 = 1 - mu2;
      const x1 = -mu2;
      const x2 = mu1;

      const solveCollinear = (xInit: number): number => {
        let x = xInit;
        for (let it = 0; it < 28; it++) {
          const d1 = x - x1;
          const d2 = x - x2;
          const s1 = Math.sign(d1) || 1;
          const s2 = Math.sign(d2) || 1;
          const a1 = Math.max(Math.abs(d1), 1e-4);
          const a2 = Math.max(Math.abs(d2), 1e-4);
          const f = x - (mu1 * s1) / (a1 * a1) - (mu2 * s2) / (a2 * a2);
          const df = 1 + (2 * mu1) / (a1 * a1 * a1) + (2 * mu2) / (a2 * a2 * a2);
          const step = clamp(f / df, -0.15, 0.15);
          x -= step;
          if (Math.abs(step) < 1e-6) break;
        }
        return (x - x1) * sepD;
      };

      const hillGuess = Math.cbrt(mu2 / 3);
      const uL1 = solveCollinear(x2 - hillGuess);
      const uL2 = solveCollinear(x2 + hillGuess);
      const uL3 = solveCollinear(-1 - (5 / 12) * mu2);

      const cos60 = 0.5;
      const sin60 = Math.sqrt(3) * 0.5;

      const specs: Array<{ id: 'L1' | 'L2' | 'L3' | 'L4' | 'L5'; u: number; v: number; stable: boolean }> = [
        { id: 'L1', u: uL1, v: 0, stable: false },
        { id: 'L2', u: uL2, v: 0, stable: false },
        { id: 'L3', u: uL3, v: 0, stable: false },
        { id: 'L4', u: sepD * cos60, v: sepD * sin60, stable: true },
        { id: 'L5', u: sepD * cos60, v: -sepD * sin60, stable: true },
      ];

      for (const sp of specs) {
        const wx = originX + ux * sp.u + vx * sp.v;
        const wy = originY + uy * sp.u + vy * sp.v;
        const wz = originZ + uz * sp.u + vz * sp.v;
        const f = this.evaluateEulerianField(wx, wy, wz, undefined, this._sampleOut);
        const dxB = wx - baryX;
        const dyB = wy - baryY;
        const dzB = wz - baryZ;
        const axialDot = dxB * nx + dyB * ny + dzB * nz;
        const rPerpSq = Math.max(0, dxB * dxB + dyB * dyB + dzB * dzB - axialDot * axialDot);
        const phiEff = f.phi - 0.5 * omegaSq * rPerpSq;

        lagrangePoints.push({
          id: sp.id,
          x: wx,
          y: wy,
          z: wz,
          u: sp.u,
          v: sp.v,
          effectivePhi: phiEff,
          stable: sp.stable,
        });
      }
    }

    const contourSegments: SynodicContourSegment[] = [];
    const span = Math.max(1e-5, maxPhi - minPhi);
    const levels = [0.22, 0.36, 0.48, 0.58, 0.67, 0.75, 0.82, 0.89, 0.95];

    const interpEdge = (
      uA: number,
      vA: number,
      valA: number,
      uB: number,
      vB: number,
      valB: number,
      target: number,
    ): [number, number] => {
      const denom = valB - valA;
      const t = Math.abs(denom) < 1e-8 ? 0.5 : clamp((target - valA) / denom, 0, 1);
      return [uA + (uB - uA) * t, vA + (vB - vA) * t];
    };

    const cellStep = (halfExtent * 2) / (gridSize - 1);
    for (let li = 0; li < levels.length; li++) {
      const norm = levels[li];
      const threshold = minPhi + norm * span;
      for (let j = 0; j < gridSize - 1; j++) {
        const v0 = -halfExtent + j * cellStep;
        const v1 = v0 + cellStep;
        for (let i = 0; i < gridSize - 1; i++) {
          const u0 = -halfExtent + i * cellStep;
          const u1 = u0 + cellStep;

          const f00 = grid[j * gridSize + i];
          const f10 = grid[j * gridSize + i + 1];
          const f11 = grid[(j + 1) * gridSize + i + 1];
          const f01 = grid[(j + 1) * gridSize + i];

          const mask =
            (f00 >= threshold ? 1 : 0) |
            (f10 >= threshold ? 2 : 0) |
            (f11 >= threshold ? 4 : 0) |
            (f01 >= threshold ? 8 : 0);

          if (mask === 0 || mask === 15) continue;

          const pts: Array<[number, number]> = [];
          if (((mask & 1) !== 0) !== ((mask & 2) !== 0)) {
            pts.push(interpEdge(u0, v0, f00, u1, v0, f10, threshold));
          }
          if (((mask & 2) !== 0) !== ((mask & 4) !== 0)) {
            pts.push(interpEdge(u1, v0, f10, u1, v1, f11, threshold));
          }
          if (((mask & 4) !== 0) !== ((mask & 8) !== 0)) {
            pts.push(interpEdge(u1, v1, f11, u0, v1, f01, threshold));
          }
          if (((mask & 8) !== 0) !== ((mask & 1) !== 0)) {
            pts.push(interpEdge(u0, v1, f01, u0, v0, f00, threshold));
          }

          for (let p = 0; p + 1 < pts.length; p += 2) {
            const [pu1, pv1] = pts[p];
            const [pu2, pv2] = pts[p + 1];
            contourSegments.push({
              x1: originX + ux * pu1 + vx * pv1,
              y1: originY + uy * pu1 + vy * pv1,
              z1: originZ + uz * pu1 + vz * pv1,
              x2: originX + ux * pu2 + vx * pv2,
              y2: originY + uy * pu2 + vy * pv2,
              z2: originZ + uz * pu2 + vz * pv2,
              u1: pu1,
              v1: pv1,
              u2: pu2,
              v2: pv2,
              levelNorm: norm,
            });
          }
        }
      }
    }

    const defCom = refBody ? refBody.densityKgM3 : COMPOSITION_PROPS.icy.density;
    const rochePlanet = computeRocheLimits(originR, originDensity, defCom);

    this.synodicCache = {
      valid: Boolean(refBody || lockedBody),
      referenceBodyId: refBody?.id ?? lockedBody?.id ?? null,
      referenceBodyName: lockedBody
        ? `${lockedBody.name}${this.frameLockCorotating ? ' [共转系]' : ' [平动系]'}`
        : (refBody?.name ?? '主星赤道惯性平面'),
      origin: [originX, originY, originZ],
      axisU: [ux, uy, uz],
      axisV: [vx, vy, vz],
      axisN: [nx, ny, nz],
      omegaRadS,
      halfExtent,
      gridSize,
      potentialGrid: grid,
      minPhi,
      maxPhi,
      rocheFluidPlanetR: rochePlanet.fluidRocheR,
      rocheRigidPlanetR: rochePlanet.rigidRocheR,
      lagrangePoints,
      contourSegments,
    };

    return this.synodicCache;
  }

  public getSynodicAnalysis(): SynodicPlaneAnalysis {
    if (this.synodicDirty) {
      return this.updateSynodicAnalysis();
    }
    return this.synodicCache;
  }

  /**
   * Forward Symplectic Predictor for interactive Orbital Launcher aiming & Roche hazard checks.
   */
  public predictTrajectory(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    composition: BodyComposition = 'silicate',
    steps = 110,
    stepDt = 0.09,
  ): OrbitPredictionResult {
    const R0 = this.gravityParams.referenceRadius;
    const roche = computeRocheLimits(
      R0,
      this.planetDensityKgM3,
      COMPOSITION_PROPS[composition].density,
    );
    const points = new Float32Array((steps + 1) * 3);
    let px = x;
    let py = y;
    let pz = z;
    let pvx = vx;
    let pvy = vy;
    let pvz = vz;
    points[0] = px;
    points[1] = py;
    points[2] = pz;

    let periapsis = Math.hypot(px, py, pz);
    let apoapsis = periapsis;
    let willImpactPlanet = false;
    let willCrossFluidRoche = periapsis <= roche.fluidRocheR;
    let willCrossRigidRoche = periapsis <= roche.rigidRocheR;
    let impactPoint: [number, number, number] | null = null;
    let pointCount = 1;

    const ind0 = this.computePlanetIndirectAccel();
    const f0 = this.evaluateEulerianField(px, py, pz, undefined, this._sampleOut);
    let ax = f0.gx + ind0[0];
    let ay = f0.gy + ind0[1];
    let az = f0.gz + ind0[2];

    for (let s = 1; s <= steps; s++) {
      px += pvx * stepDt + 0.5 * ax * stepDt * stepDt;
      py += pvy * stepDt + 0.5 * ay * stepDt * stepDt;
      pz += pvz * stepDt + 0.5 * az * stepDt * stepDt;

      const f1 = this.evaluateEulerianField(px, py, pz, undefined, this._sampleOut);
      const nxA = f1.gx + ind0[0];
      const nyA = f1.gy + ind0[1];
      const nzA = f1.gz + ind0[2];
      pvx += 0.5 * (ax + nxA) * stepDt;
      pvy += 0.5 * (ay + nyA) * stepDt;
      pvz += 0.5 * (az + nzA) * stepDt;
      ax = nxA;
      ay = nyA;
      az = nzA;

      const idx = pointCount * 3;
      points[idx] = px;
      points[idx + 1] = py;
      points[idx + 2] = pz;
      pointCount++;

      const r = Math.hypot(px, py, pz);
      if (r < periapsis) periapsis = r;
      if (r > apoapsis) apoapsis = r;
      if (r <= roche.fluidRocheR) willCrossFluidRoche = true;
      if (r <= roche.rigidRocheR) willCrossRigidRoche = true;
      if (r <= R0 * 0.98) {
        willImpactPlanet = true;
        impactPoint = [px, py, pz];
        break;
      }
      if (r > R0 * 140) break;
    }

    const r0 = Math.hypot(x, y, z);
    const v0Sq = vx * vx + vy * vy + vz * vz;
    const escSq = (2 * this.planetMu) / Math.max(r0, R0 * 0.25);

    return {
      points,
      pointCount,
      periapsis,
      apoapsis,
      willImpactPlanet,
      willCrossFluidRoche,
      willCrossRigidRoche,
      willEscape: v0Sq >= escSq,
      impactPoint,
    };
  }

  /**
   * Computes smooth closed Keplerian orbital ellipse line segments for each bound body
   * around its dominant attractor (either TerraSphere or its host Star).
   */
  public computeProjectedOrbitSegments(
    outArr: Float32Array,
    segsPerOrbit = 56,
  ): number {
    const maxSegs = Math.floor(outArr.length / 6);
    let segCount = 0;
    let ptr = 0;

    for (const b of this.bodies) {
      if (b.hideOrbit) continue;
      if (b.kind === 'repulsor') continue;
      if (b.orbitalEnergy >= -1e-6 || !Number.isFinite(b.semiMajorAxis)) continue;
      if (b.eccentricity >= 0.98 || b.semiMajorAxis <= 1e-3) continue;
      if (segCount + segsPerOrbit > maxSegs) break;

      const parent = b.orbitalParentId
        ? this.bodies.find((p) => p.id === b.orbitalParentId) ?? null
        : null;
      const cx = parent ? parent.x : 0;
      const cy = parent ? parent.y : 0;
      const cz = parent ? parent.z : 0;
      const rx = b.x - cx;
      const ry = b.y - cy;
      const rz = b.z - cz;
      const r = Math.hypot(rx, ry, rz);
      if (r < 1e-4) continue;

      const vx = parent ? b.vx - parent.vx : b.vx;
      const vy = parent ? b.vy - parent.vy : b.vy;
      const vz = parent ? b.vz - parent.vz : b.vz;
      const effMu = parent ? parent.mu + Math.max(0, b.mu) : this.planetMu + (b.kind === 'star' ? b.mu : 0);
      if (effMu <= 1e-6) continue;

      const hx = ry * vz - rz * vy;
      const hy = rz * vx - rx * vz;
      const hz = rx * vy - ry * vx;
      const hLen = Math.hypot(hx, hy, hz);
      if (hLen < 1e-5) continue;

      // Eccentricity vector (pointing toward periapsis)
      const vxhX = vy * hz - vz * hy;
      const vxhY = vz * hx - vx * hz;
      const vxhZ = vx * hy - vy * hx;
      let ex = vxhX / effMu - rx / r;
      let ey = vxhY / effMu - ry / r;
      let ez = vxhZ / effMu - rz / r;
      let eLen = Math.hypot(ex, ey, ez);

      // Build orthonormal perifocal basis P (periapsis dir), Q = H_hat x P
      const hnx = hx / hLen;
      const hny = hy / hLen;
      const hnz = hz / hLen;
      let px: number;
      let py: number;
      let pz: number;
      if (eLen > 1e-4) {
        px = ex / eLen;
        py = ey / eLen;
        pz = ez / eLen;
      } else {
        px = rx / r;
        py = ry / r;
        pz = rz / r;
      }
      let qx = hny * pz - hnz * py;
      let qy = hnz * px - hnx * pz;
      let qz = hnx * py - hny * px;
      const qLen = Math.hypot(qx, qy, qz) || 1;
      qx /= qLen;
      qy /= qLen;
      qz /= qLen;

      const a = b.semiMajorAxis;
      const e = clamp(b.eccentricity, 0, 0.96);
      const pSemi = a * (1 - e * e);

      let prevX = 0;
      let prevY = 0;
      let prevZ = 0;
      for (let k = 0; k <= segsPerOrbit; k++) {
        const nu = (k / segsPerOrbit) * Math.PI * 2;
        const rad = pSemi / (1 + e * Math.cos(nu));
        const u = rad * Math.cos(nu);
        const v = rad * Math.sin(nu);
        const wx = cx + px * u + qx * v;
        const wy = cy + py * u + qy * v;
        const wz = cz + pz * u + qz * v;
        if (k > 0) {
          outArr[ptr++] = prevX;
          outArr[ptr++] = prevY;
          outArr[ptr++] = prevZ;
          outArr[ptr++] = wx;
          outArr[ptr++] = wy;
          outArr[ptr++] = wz;
          segCount++;
        }
        prevX = wx;
        prevY = wy;
        prevZ = wz;
      }
    }
    return segCount;
  }

  public getLedger(): ELBoundaryLedger {
    let lagBodiesMass = 0;
    let totalOrbE = 0;
    let lx = 0;
    let ly = 0;
    let lz = 0;
    for (const b of this.bodies) {
      lagBodiesMass += b.massKg;
      const spd2 = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz;
      totalOrbE += b.massKg * (0.5 * spd2 - this.planetMu / Math.max(0.1, Math.hypot(b.x, b.y, b.z)));
      lx += b.massKg * (b.y * b.vz - b.z * b.vy);
      ly += b.massKg * (b.z * b.vx - b.x * b.vz);
      lz += b.massKg * (b.x * b.vy - b.y * b.vx);
    }

    let lagFragMass = 0;
    for (const f of this.fragments) {
      lagFragMass += f.massKg;
      const spd2 = f.vx * f.vx + f.vy * f.vy + f.vz * f.vz;
      totalOrbE += f.massKg * (0.5 * spd2 - this.planetMu / Math.max(0.1, Math.hypot(f.x, f.y, f.z)));
      lx += f.massKg * (f.y * f.vz - f.z * f.vy);
      ly += f.massKg * (f.z * f.vx - f.x * f.vz);
      lz += f.massKg * (f.x * f.vy - f.y * f.vx);
    }

    const eulerPlanetMass = this.getEffectivePlanetMassKg();
    const totalSystemMass = eulerPlanetMass + this.atmosVolatileGainKg + lagBodiesMass + lagFragMass;
    const relErr =
      this.initialBaselineMassKg > 0
        ? Math.abs(totalSystemMass - this.initialBaselineMassKg) / this.initialBaselineMassKg
        : 0;

    return {
      eulerianPlanetMassKg: eulerPlanetMass,
      eulerianPlanetMassDeltaKg: this.planetMassDeltaKg,
      eulerianVoxelMassRatio: this.voxelMassRatio,
      eulerianComShiftM: [...this.comShift] as [number, number, number],
      eulerianQuadrupoleNorm: this.quadrupoleNorm,
      eulerianAtmosVolatileGainKg: this.atmosVolatileGainKg,
      lagrangianBodiesMassKg: lagBodiesMass,
      lagrangianFragmentsMassKg: lagFragMass,
      totalSystemMassKg: totalSystemMass,
      initialBaselineMassKg: this.initialBaselineMassKg,
      massConservationErrorRel: relErr,
      eToL_tidalSheddingRateKgS: this.tidalShedRateSmoothed,
      lToE_ablationVaporRateKgS: this.ablationRateSmoothed,
      lToE_impactSolidRateKgS: this.impactSolidRateSmoothed,
      lToL_accretionMergeRateKgS: this.accretionRateSmoothed,
      cumulativeTidalDisruptions: this.cumulativeTidalDisruptions,
      cumulativeAccretionBirths: this.cumulativeAccretionBirths,
      cumulativeBodyMergers: this.cumulativeBodyMergers,
      cumulativeVoxelImpacts: this.cumulativeVoxelImpacts,
      totalOrbitalEnergy: totalOrbE,
      totalAngularMomentum: [lx, ly, lz],
    };
  }

  public getSnapshot(): GravitySandboxSnapshot {
    const R0 = this.gravityParams.referenceRadius;
    const selBody = this.bodies.find((b) => b.id === this.selectedBodyId) ?? this.bodies[0];
    const rocheDef = computeRocheLimits(
      R0,
      this.planetDensityKgM3,
      selBody?.densityKgM3 ?? COMPOSITION_PROPS.icy.density,
    );
    const synodic = this.getSynodicAnalysis();

    if (this.telemetryHistory.length === 0) {
      this.recordHistorySample(true);
    }

    return {
      systemName: this.systemName,
      planetRadius: R0,
      surfaceGravity: this.gravityParams.surfaceGravity,
      planetMu: this.planetMu,
      planetDensityKgM3: this.planetDensityKgM3,
      anomalyCellCount: this.anomalyCells.length,
      bodies: this.bodies.map((b) => {
        const { trail: _t, ...rest } = b;
        return rest;
      }),
      fragmentCount: this.fragments.length,
      selectedBodyId: this.selectedBodyId,
      frame: this.getLockedFrameBasis(),
      primaryOriginLocked: this.primaryOriginLocked,
      primaryPos: [...this.primaryPos] as [number, number, number],
      primaryVel: [...this.primaryVel] as [number, number, number],
      debrisBelts: this.debrisBelts.slice(),
      maxBodies: MAX_BODIES,
      rocheFluidDefaultR: rocheDef.fluidRocheR,
      rocheRigidDefaultR: rocheDef.rigidRocheR,
      ledger: this.getLedger(),
      recentEvents: this.recentEvents.slice(0, 10),
      synodic,
      history: this.telemetryHistory.slice(),
    };
  }

  public computeOrbitApsides(): OrbitApsisMarker[] {
    const out: OrbitApsisMarker[] = [];
    for (const b of this.bodies) {
      if (b.hideOrbit || b.kind === 'repulsor') continue;
      if (b.orbitalEnergy >= -1e-6 || !Number.isFinite(b.semiMajorAxis)) continue;
      if (b.eccentricity >= 0.98 || b.semiMajorAxis <= 1e-3) continue;
      const parent = b.orbitalParentId
        ? this.bodies.find((p) => p.id === b.orbitalParentId) ?? null
        : null;
      const cx = parent ? parent.x : 0;
      const cy = parent ? parent.y : 0;
      const cz = parent ? parent.z : 0;
      const rx = b.x - cx;
      const ry = b.y - cy;
      const rz = b.z - cz;
      const r = Math.hypot(rx, ry, rz);
      if (r < 1e-4) continue;
      const vx = parent ? b.vx - parent.vx : b.vx;
      const vy = parent ? b.vy - parent.vy : b.vy;
      const vz = parent ? b.vz - parent.vz : b.vz;
      const effMu = parent ? parent.mu + Math.max(0, b.mu) : this.planetMu + (b.kind === 'star' ? b.mu : 0);
      if (effMu <= 1e-6) continue;
      const hx = ry * vz - rz * vy;
      const hy = rz * vx - rx * vz;
      const hz = rx * vy - ry * vx;
      const vxhX = vy * hz - vz * hy;
      const vxhY = vz * hx - vx * hz;
      const vxhZ = vx * hy - vy * hx;
      const ex = vxhX / effMu - rx / r;
      const ey = vxhY / effMu - ry / r;
      const ez = vxhZ / effMu - rz / r;
      const eLen = Math.hypot(ex, ey, ez);
      const px = eLen > 1e-4 ? ex / eLen : rx / r;
      const py = eLen > 1e-4 ? ey / eLen : ry / r;
      const pz = eLen > 1e-4 ? ez / eLen : rz / r;
      const pe = Math.max(0.01, b.semiMajorAxis * (1 - clamp(b.eccentricity, 0, 0.96)));
      const ap = b.semiMajorAxis * (1 + clamp(b.eccentricity, 0, 0.96));
      out.push({
        bodyId: b.id,
        colorHex: b.colorHex,
        periapsisPos: [cx + px * pe, cy + py * pe, cz + pz * pe],
        apoapsisPos: [cx - px * ap, cy - py * ap, cz - pz * ap],
        periapsisDist: pe,
        apoapsisDist: ap,
        eccentricity: b.eccentricity,
        willEscape: false,
        parentId: b.orbitalParentId,
      });
    }
    return out;
  }

  public getBodyColorRgb(
    body: Pick<LagrangianBody, 'kind' | 'composition' | 'temperatureK' | 'colorHex' | 'planetType' | 'evolutionStage'>,
  ): [number, number, number] {
    if (body.kind === 'star' || body.kind === 'planet') {
      const hex = body.colorHex?.replace('#', '') ?? '';
      if (hex.length === 6) {
        const r = parseInt(hex.slice(0, 2), 16) / 255;
        const g = parseInt(hex.slice(2, 4), 16) / 255;
        const b = parseInt(hex.slice(4, 6), 16) / 255;
        if (body.kind === 'star' || body.evolutionStage === 'magma_ocean') {
          const boost = body.kind === 'star' ? 1.85 : 1.25;
          return [r * boost, g * boost, b * boost];
        }
        return [r, g, b];
      }
    }
    if (body.kind === 'singularity') return [0.55, 0.25, 0.98];
    if (body.kind === 'repulsor') return [0.15, 0.92, 0.95];
    if (body.temperatureK > 1100) return [1.0, 0.42, 0.12];
    if (body.composition === 'icy') return [0.58, 0.88, 0.99];
    if (body.composition === 'iron') return [0.68, 0.72, 0.78];
    return [0.76, 0.61, 0.44];
  }
}

export function transformWorldToLockedFrame(
  x: number,
  y: number,
  z: number,
  vx: number,
  vy: number,
  vz: number,
  frame: LockedFrameBasis,
): { x: number; y: number; z: number; vx: number; vy: number; vz: number } {
  const rx = x - frame.origin[0];
  const ry = y - frame.origin[1];
  const rz = z - frame.origin[2];

  const u = frame.axisU;
  const n = frame.axisN;
  const v = frame.axisV;

  const lx = rx * u[0] + ry * u[1] + rz * u[2];
  const ly = rx * n[0] + ry * n[1] + rz * n[2];
  const lz = rx * v[0] + ry * v[1] + rz * v[2];

  const ox = frame.omegaRadS * n[0];
  const oy = frame.omegaRadS * n[1];
  const oz = frame.omegaRadS * n[2];
  const cx = oy * rz - oz * ry;
  const cy = oz * rx - ox * rz;
  const cz = ox * ry - oy * rx;

  const dvx = vx - frame.velocity[0] - cx;
  const dvy = vy - frame.velocity[1] - cy;
  const dvz = vz - frame.velocity[2] - cz;

  return {
    x: lx,
    y: ly,
    z: lz,
    vx: dvx * u[0] + dvy * u[1] + dvz * u[2],
    vy: dvx * n[0] + dvy * n[1] + dvz * n[2],
    vz: dvx * v[0] + dvy * v[1] + dvz * v[2],
  };
}

export function transformLockedFrameToWorld(
  lx: number,
  ly: number,
  lz: number,
  lvx: number,
  lvy: number,
  lvz: number,
  frame: LockedFrameBasis,
): { x: number; y: number; z: number; vx: number; vy: number; vz: number } {
  const u = frame.axisU;
  const n = frame.axisN;
  const v = frame.axisV;

  const rx = lx * u[0] + ly * n[0] + lz * v[0];
  const ry = lx * u[1] + ly * n[1] + lz * v[1];
  const rz = lx * u[2] + ly * n[2] + lz * v[2];

  const vLocX = lvx * u[0] + lvy * n[0] + lvz * v[0];
  const vLocY = lvx * u[1] + lvy * n[1] + lvz * v[1];
  const vLocZ = lvx * u[2] + lvy * n[2] + lvz * v[2];

  const ox = frame.omegaRadS * n[0];
  const oy = frame.omegaRadS * n[1];
  const oz = frame.omegaRadS * n[2];
  const cx = oy * rz - oz * ry;
  const cy = oz * rx - ox * rz;
  const cz = ox * ry - oy * rx;

  return {
    x: frame.origin[0] + rx,
    y: frame.origin[1] + ry,
    z: frame.origin[2] + rz,
    vx: frame.velocity[0] + vLocX + cx,
    vy: frame.velocity[1] + vLocY + cy,
    vz: frame.velocity[2] + vLocZ + cz,
  };
}

export function createIdleGravitySandboxSnapshot(
  planetRadius = 13.0,
  surfaceGravity = EARTH_SURFACE_GRAVITY,
): GravitySandboxSnapshot {
  const engine = new GravitySandboxEngine({
    referenceRadius: planetRadius,
    surfaceGravity,
  });
  return engine.getSnapshot();
}
