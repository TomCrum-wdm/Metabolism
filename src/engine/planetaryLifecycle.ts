// Full Planetary Lifecycle & Coupled Flux-Atmosphere-Thermal Engine
// Models the continuous physical evolution of a world from Planetesimal Accretion (0 Ga)
// through Magma Ocean Differentiation, Proto-Ocean Condensation, Plate Tectonic Metabolism,
// Biosphere-Atmosphere Homeostasis, to Deep-Time Core Heat-Death or Runaway Greenhouse (>6 Ga).
// Tightly coupled bidirectionally with the Eulerian FVM grid, Atmosphere, Thermal field, and SPH fluids.

import type { AtmosphereConfig } from './atmosphere';
import type {
  GeodynamicPlanetaryField,
  IsostaticReboundTickResult,
  PlanetaryEpochId,
} from './geodynamicPlanetogenesis';
import type { MetabolismSummarySnapshot, VoxChemicalProfile } from './metabolism';
import type { ThermalConfig } from './thermal';
import {
  computeEpochHypsometryFromField,
  DEFAULT_ASTROPHYSICS_PARAMS,
  evaluateStellarAstrophysics,
  HabitableZoneStatus,
  HypsometricBandSnapshot,
  sanitizeAstrophysicsParams,
  StellarAstrophysicsParams,
  StellarAstrophysicsSnapshot,
} from './stellarAstrophysics';
import type { PlanetSeedConfig } from './voxelPlanet';

export interface EpochDescriptor {
  readonly id: PlanetaryEpochId;
  readonly label: string;
  readonly shortLabel: string;
  readonly ageRangeGa: readonly [number, number];
  readonly summary: string;
  readonly accentHex: string;
}

export const PLANETARY_EPOCHS: ReadonlyArray<EpochDescriptor> = [
  {
    id: 'epoch0_accretion',
    label: 'Epoch 0 · 星子吸积与重轰击期',
    shortLabel: '吸积轰击',
    ageRangeGa: [0.0, 0.18],
    summary: '高能陨石撞击脉冲、全局熔融热流与稀薄高温硅酸盐蒸汽包层',
    accentHex: '#ef4444',
  },
  {
    id: 'epoch1_magma_ocean',
    label: 'Epoch 1 · 岩浆海冷却与圈层分异期',
    shortLabel: '岩浆分异',
    ageRangeGa: [0.18, 0.65],
    summary: '核-幔-壳密度分异、玄武岩初壳凝固与剧烈火山 CO₂/H₂O 脱气',
    accentHex: '#f97316',
  },
  {
    id: 'epoch2_condensation',
    label: 'Epoch 2 · 挥发分凝结与原始大洋期',
    shortLabel: '凝结成海',
    ageRangeGa: [0.65, 1.45],
    summary: '地表跌破沸点曲线，巨量水汽降雨汇入构造盆地并启动硅酸盐风化',
    accentHex: '#06b6d4',
  },
  {
    id: 'epoch3_tectonic_metabolism',
    label: 'Epoch 3 · 板块构造与热液代谢期',
    shortLabel: '构造代谢',
    ageRangeGa: [1.45, 3.4],
    summary: '板块对流、俯冲成矿与热泉口高熵产自催化碳水循环活跃演化',
    accentHex: '#10b981',
  },
  {
    id: 'epoch4_biosphere_homeostasis',
    label: 'Epoch 4 · 生物圈-大气稳态协同期',
    shortLabel: '生物圈稳态',
    ageRangeGa: [3.4, 5.6],
    summary: '氧气积累与碳酸盐恒温负反馈维持液态海洋、云带与宜居气候窗口',
    accentHex: '#34d399',
  },
  {
    id: 'epoch5_senescence',
    label: 'Epoch 5 · 深时演化归宿（冷寂 / 失控温室）',
    shortLabel: '深时归宿',
    ageRangeGa: [5.6, 12.0],
    summary: '核心放射性余热衰减导致板块停滞冰封，或恒星光度上升触发失控温室',
    accentHex: '#94a3b8',
  },
];

export type PlanetaryFateOutcome =
  | 'magma_inferno'
  | 'proto_condensing'
  | 'active_tectonic'
  | 'biosphere_equilibrium'
  | 'cryogenic_freeze'
  | 'runaway_greenhouse';

export type ExplorerEnvHazardStatus =
  | 'optimal'
  | 'cold_stress'
  | 'thermal_hazard'
  | 'hypoxia_low_p'
  | 'acidic_vent';

export interface LifecycleChronicleEntry {
  readonly ageGa: number;
  readonly epoch: PlanetaryEpochId;
  readonly event: string;
}

export interface PlanetaryLifecycleState {
  epoch: PlanetaryEpochId;
  ageGa: number; // Geological age in billions of years [0 .. 12+]
  lifecycleEnabled: boolean;
  couplingEnabled: boolean;
  timeScaleGaPerSec: number; // Simulation speed of planetary evolution (0 = paused geological clock)
  coreHeatTw: number; // Deep radiogenic + primordial heat flux (terawatts)
  stellarLuminosityRel: number; // Relative stellar flux (1.0 = modern 1 AU)
  tectonicVigor: number; // [0 .. 2.5] plate velocity & volcanism capacity
  mantleConvectionBase: number;
  volatileCo2Bar: number; // Coupled CO2 reservoir pressure (bar)
  volatileH2oBar: number; // Vapor + cloud hydrological potential (bar)
  atmosphericO2Pct: number; // [0 .. 35%] atmospheric oxygen percentage
  greenhouseDeltaC: number; // Radiative greenhouse warming (°C)
  effectiveSurfaceAtm: number; // Total coupled atmospheric surface pressure (atm)
  surfaceMeanTempC: number; // Global planet-wide energy-balance mean temperature (°C)
  oceanLiquidFraction: number; // [0 .. 1] fraction of surface hydrology in liquid phase
  biosphereActivity: number; // [0 .. 1] FVM-derived autocatalytic metabolic activity
  homeostasisIndex: number; // [0 .. 100] thermodynamic dissipative stability score
  weatheringRate: number; // CO2 drawdown rate via silicate weathering
  ozoneColumnDu: number; // Stratospheric ozone column thickness (Dobson Units 0..480)
  planetaryAlbedo: number; // Coupled Bond albedo [0.08..0.78] (ice + cloud + biosphere)
  bioticWeatheringMult: number; // Gaia biotic carbonate-silicate weathering multiplier [1..3.2]
  isostaticMeanM: number; // Global mean lithospheric isostatic rebound displacement (m)
  isostaticReboundRateCmYr: number; // Polar/glacial melt unloading uplift rate (cm/yr)
  basinSubsidenceRateCmYr: number; // Sedimentary/ocean flexural basin subsidence rate (cm/yr)
  hydrothermalFluxRate: number; // Subsurface crustal hydrothermal alteration & veining flux
  astrophysics: StellarAstrophysicsParams; // Host star mass, orbit AU, eccentricity, binary, giant resonance
  astrophysicsSnap: StellarAstrophysicsSnapshot; // Live evaluated stellar evolution & HZ snapshot
  tidalHeatTw: number; // Interior tidal dissipation heating flux (terawatts)
  tidalLockFraction: number; // [0..1] synchronous spin-orbit locking degree
  hzStatus: HabitableZoneStatus;
  slingshotPulseCount: number; // Count of physical giant-planet slingshot bombardment pulses
  lastSlingshotAgeGa: number;
  fate: PlanetaryFateOutcome;
  chronicle: LifecycleChronicleEntry[];
}

export interface ExplorerEnvironmentTelemetry {
  readonly status: ExplorerEnvHazardStatus;
  readonly label: string;
  readonly detail: string;
  readonly localTempC: number;
  readonly localPressureAtm: number;
  readonly localO2Atm: number;
  readonly localEntropyProd: number;
}

export interface LifecycleHistoryPoint {
  readonly ageGa: number;
  readonly coreHeatTw: number;
  readonly stellarLuminosityRel: number;
  readonly tectonicVigor: number;
  readonly volatileCo2Bar: number;
  readonly volatileH2oBar: number;
  readonly atmosphericO2Pct: number;
  readonly ozoneColumnDu: number;
  readonly planetaryAlbedo: number;
  readonly isostaticMeanM: number;
  readonly surfaceMeanTempC: number;
  readonly greenhouseDeltaC: number;
  readonly effectiveSurfaceAtm: number;
  readonly oceanLiquidFraction: number;
  readonly biosphereActivity: number;
  readonly homeostasisIndex: number;
  readonly weatheringRate: number;
  readonly epoch: PlanetaryEpochId;
}

export interface HoveredGeodynamicsTelemetry {
  readonly continental: number;
  readonly convergence: number;
  readonly plumeHeat: number;
  readonly drainage: number;
  readonly faultShear: number;
  readonly deposit: number;
  readonly elevM: number;
  readonly isostasyM: number;
  readonly regimeLabel: string;
  readonly crustType: string;
}

export interface PlanetaryFateDescriptor {
  readonly id: PlanetaryFateOutcome;
  readonly label: string;
  readonly glyph: string;
  readonly toneClass: string;
  readonly summary: string;
}

export const PLANETARY_FATE_META: Record<PlanetaryFateOutcome, PlanetaryFateDescriptor> = {
  magma_inferno: {
    id: 'magma_inferno',
    label: '熔融地狱态',
    glyph: '▲',
    toneClass: 'border-rose-500/70 bg-rose-950/50 text-rose-200',
    summary: '高核热/撞击热流导致地表岩石大面积熔融，水汽停留在蒸汽层',
  },
  proto_condensing: {
    id: 'proto_condensing',
    label: '凝结成海期',
    glyph: '◈',
    toneClass: 'border-cyan-500/70 bg-cyan-950/50 text-cyan-200',
    summary: '温度跌破露点引发全球性降雨，盆地蓄水并启动硅酸盐风化吸收 CO₂',
  },
  active_tectonic: {
    id: 'active_tectonic',
    label: '活跃构造代谢',
    glyph: '◆',
    toneClass: 'border-emerald-500/70 bg-emerald-950/45 text-emerald-200',
    summary: '板块俯冲与火山脱气平衡风化消耗，热液循环驱动碳水代谢通量',
  },
  biosphere_equilibrium: {
    id: 'biosphere_equilibrium',
    label: '生物圈稳态窗',
    glyph: '●',
    toneClass: 'border-emerald-400/80 bg-emerald-950/60 text-emerald-100',
    summary: '高氧光合稳态与液态水负反馈协同锁温，处于最宜居耗散窗口',
  },
  cryogenic_freeze: {
    id: 'cryogenic_freeze',
    label: '核心冷寂冰封',
    glyph: '❄',
    toneClass: 'border-sky-500/70 bg-sky-950/50 text-sky-200',
    summary: '地核余热枯竭且板块停滞，温室气体耗尽后行星滑入深时雪球态',
  },
  runaway_greenhouse: {
    id: 'runaway_greenhouse',
    label: '失控温室汽化',
    glyph: '▲',
    toneClass: 'border-amber-500/80 bg-amber-950/55 text-amber-200',
    summary: '恒星增亮与蒸汽正反馈叠加，海洋沸腾并锁死高浓度 CO₂/H₂O 热层',
  },
};

export interface LifecycleCouplingTickResult {
  readonly state: PlanetaryLifecycleState;
  readonly effectiveAtmosphere: AtmosphereConfig;
  readonly effectiveThermal: ThermalConfig;
  readonly targetFvmAmbientTempK: number;
  readonly targetFvmAmbientPressureAtm: number;
  readonly volcanismMult: number;
  readonly erosionMult: number;
  readonly degasRate: number;
  readonly slingshotTriggered: boolean;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function getEpochDescriptor(epoch: PlanetaryEpochId): EpochDescriptor {
  return PLANETARY_EPOCHS.find((e) => e.id === epoch) ?? PLANETARY_EPOCHS[3];
}

export function classifyEpochFromPhysics(
  ageGa: number,
  surfaceMeanTempC: number,
  coreHeatTw: number,
  biosphereActivity: number,
  tectonicVigor: number,
): PlanetaryEpochId {
  if (ageGa < 0.18 || (surfaceMeanTempC > 480 && ageGa < 0.45)) {
    return 'epoch0_accretion';
  }
  if (ageGa < 0.65 || surfaceMeanTempC > 145) {
    if (ageGa >= 5.2) return 'epoch5_senescence';
    return 'epoch1_magma_ocean';
  }
  if (ageGa < 1.45) {
    return 'epoch2_condensation';
  }
  if (ageGa >= 5.6 || (coreHeatTw < 12 && tectonicVigor < 0.16)) {
    return 'epoch5_senescence';
  }
  if (ageGa >= 3.4 && biosphereActivity >= 0.42 && surfaceMeanTempC >= -5 && surfaceMeanTempC <= 48) {
    return 'epoch4_biosphere_homeostasis';
  }
  return 'epoch3_tectonic_metabolism';
}

function withAstrophysicsSnapshot(
  base: Omit<
    PlanetaryLifecycleState,
    'astrophysics' | 'astrophysicsSnap' | 'tidalHeatTw' | 'tidalLockFraction' | 'hzStatus' | 'slingshotPulseCount' | 'lastSlingshotAgeGa'
  >,
  astroInput?: Partial<StellarAstrophysicsParams>,
): PlanetaryLifecycleState {
  const astrophysics = sanitizeAstrophysicsParams(astroInput ?? DEFAULT_ASTROPHYSICS_PARAMS);
  const astrophysicsSnap = evaluateStellarAstrophysics(
    astrophysics,
    base.ageGa,
    base.effectiveSurfaceAtm,
    1.0,
  );
  return {
    ...base,
    stellarLuminosityRel: astrophysicsSnap.effectiveSolarFluxRel,
    coreHeatTw: clamp(base.coreHeatTw + astrophysicsSnap.tidalHeatTw, 2.0, 520),
    astrophysics,
    astrophysicsSnap,
    tidalHeatTw: astrophysicsSnap.tidalHeatTw,
    tidalLockFraction: astrophysicsSnap.tidalLockFraction,
    hzStatus: astrophysicsSnap.hzStatus,
    slingshotPulseCount: 0,
    lastSlingshotAgeGa: base.ageGa,
  };
}

export function createInitialLifecycleState(
  initialEpoch: PlanetaryEpochId = 'epoch3_tectonic_metabolism',
  mantleConvection = 1.0,
  waterFill = 1.0,
  astroParams?: Partial<StellarAstrophysicsParams>,
): PlanetaryLifecycleState {
  const safeConv = clamp(mantleConvection, 0.05, 3.0);
  const safeWater = clamp(waterFill, 0, 3.0);

  switch (initialEpoch) {
    case 'epoch0_accretion':
      return withAstrophysicsSnapshot({
        epoch: 'epoch0_accretion',
        ageGa: 0.06,
        lifecycleEnabled: true,
        couplingEnabled: true,
        timeScaleGaPerSec: 0,
        coreHeatTw: 135 * safeConv,
        stellarLuminosityRel: 0.72,
        tectonicVigor: 1.9 * safeConv,
        mantleConvectionBase: safeConv,
        volatileCo2Bar: 3.8,
        volatileH2oBar: 2.2 * safeWater,
        atmosphericO2Pct: 0.05,
        greenhouseDeltaC: 92,
        effectiveSurfaceAtm: 5.2,
        surfaceMeanTempC: 420,
        oceanLiquidFraction: 0.0,
        biosphereActivity: 0.0,
        homeostasisIndex: 12,
        weatheringRate: 0.02,
        ozoneColumnDu: 1,
        planetaryAlbedo: 0.14,
        bioticWeatheringMult: 1.0,
        isostaticMeanM: 0,
        isostaticReboundRateCmYr: 0,
        basinSubsidenceRateCmYr: 0,
        hydrothermalFluxRate: 0.45,
        fate: 'magma_inferno',
        chronicle: [{ ageGa: 0.06, epoch: 'epoch0_accretion', event: '星子吸积热峰与早期重轰击启动' }],
      }, astroParams);
    case 'epoch1_magma_ocean':
      return withAstrophysicsSnapshot({
        epoch: 'epoch1_magma_ocean',
        ageGa: 0.35,
        lifecycleEnabled: true,
        couplingEnabled: true,
        timeScaleGaPerSec: 0,
        coreHeatTw: 96 * safeConv,
        stellarLuminosityRel: 0.75,
        tectonicVigor: 1.55 * safeConv,
        mantleConvectionBase: safeConv,
        volatileCo2Bar: 2.6,
        volatileH2oBar: 1.6 * safeWater,
        atmosphericO2Pct: 0.2,
        greenhouseDeltaC: 68,
        effectiveSurfaceAtm: 3.6,
        surfaceMeanTempC: 195,
        oceanLiquidFraction: 0.05,
        biosphereActivity: 0.04,
        homeostasisIndex: 22,
        weatheringRate: 0.08,
        ozoneColumnDu: 4,
        planetaryAlbedo: 0.18,
        bioticWeatheringMult: 1.0,
        isostaticMeanM: -0.02,
        isostaticReboundRateCmYr: 0.2,
        basinSubsidenceRateCmYr: 0.4,
        hydrothermalFluxRate: 0.75,
        fate: 'magma_inferno',
        chronicle: [{ ageGa: 0.35, epoch: 'epoch1_magma_ocean', event: '玄武岩初壳凝固与火山挥发分剧烈脱气' }],
      }, astroParams);
    case 'epoch2_condensation':
      return withAstrophysicsSnapshot({
        epoch: 'epoch2_condensation',
        ageGa: 0.95,
        lifecycleEnabled: true,
        couplingEnabled: true,
        timeScaleGaPerSec: 0,
        coreHeatTw: 68 * safeConv,
        stellarLuminosityRel: 0.80,
        tectonicVigor: 1.25 * safeConv,
        mantleConvectionBase: safeConv,
        volatileCo2Bar: 1.15,
        volatileH2oBar: 0.65 * safeWater,
        atmosphericO2Pct: 1.4,
        greenhouseDeltaC: 36,
        effectiveSurfaceAtm: 1.65,
        surfaceMeanTempC: 39,
        oceanLiquidFraction: clamp(0.68 * safeWater, 0, 1),
        biosphereActivity: 0.24,
        homeostasisIndex: 56,
        weatheringRate: 0.32,
        ozoneColumnDu: 38,
        planetaryAlbedo: 0.34,
        bioticWeatheringMult: 1.24,
        isostaticMeanM: -0.04,
        isostaticReboundRateCmYr: 0.9,
        basinSubsidenceRateCmYr: 1.8,
        hydrothermalFluxRate: 0.58,
        fate: 'proto_condensing',
        chronicle: [{ ageGa: 0.95, epoch: 'epoch2_condensation', event: '蒸汽跌破露点并凝结出首批原始大洋' }],
      }, astroParams);
    case 'epoch4_biosphere_homeostasis':
      return withAstrophysicsSnapshot({
        epoch: 'epoch4_biosphere_homeostasis',
        ageGa: 4.35,
        lifecycleEnabled: true,
        couplingEnabled: true,
        timeScaleGaPerSec: 0,
        coreHeatTw: 42 * safeConv,
        stellarLuminosityRel: 1.0,
        tectonicVigor: 0.95 * safeConv,
        mantleConvectionBase: safeConv,
        volatileCo2Bar: 0.22,
        volatileH2oBar: 0.24 * safeWater,
        atmosphericO2Pct: 20.8,
        greenhouseDeltaC: 24,
        effectiveSurfaceAtm: 1.02,
        surfaceMeanTempC: 16.5,
        oceanLiquidFraction: clamp(0.92 * safeWater, 0, 1),
        biosphereActivity: 0.84,
        homeostasisIndex: 92,
        weatheringRate: 0.54,
        ozoneColumnDu: 310,
        planetaryAlbedo: 0.29,
        bioticWeatheringMult: 2.38,
        isostaticMeanM: 0.02,
        isostaticReboundRateCmYr: 1.6,
        basinSubsidenceRateCmYr: 1.2,
        hydrothermalFluxRate: 0.28,
        fate: 'biosphere_equilibrium',
        chronicle: [{ ageGa: 4.35, epoch: 'epoch4_biosphere_homeostasis', event: '生物圈产氧与碳-硅酸盐循环进入动态稳态' }],
      }, astroParams);
    case 'epoch5_senescence':
      return withAstrophysicsSnapshot({
        epoch: 'epoch5_senescence',
        ageGa: 7.4,
        lifecycleEnabled: true,
        couplingEnabled: true,
        timeScaleGaPerSec: 0,
        coreHeatTw: 10.5 * safeConv,
        stellarLuminosityRel: 0.92,
        tectonicVigor: 0.14 * safeConv,
        mantleConvectionBase: safeConv,
        volatileCo2Bar: 0.04,
        volatileH2oBar: 0.03 * safeWater,
        atmosphericO2Pct: 2.8,
        greenhouseDeltaC: 3.2,
        effectiveSurfaceAtm: 0.18,
        surfaceMeanTempC: -38,
        oceanLiquidFraction: 0.04,
        biosphereActivity: 0.05,
        homeostasisIndex: 18,
        weatheringRate: 0.05,
        ozoneColumnDu: 52,
        planetaryAlbedo: 0.58,
        bioticWeatheringMult: 1.05,
        isostaticMeanM: -0.18,
        isostaticReboundRateCmYr: -2.4,
        basinSubsidenceRateCmYr: 0.5,
        hydrothermalFluxRate: 0.05,
        fate: 'cryogenic_freeze',
        chronicle: [{ ageGa: 7.4, epoch: 'epoch5_senescence', event: '地核余热枯竭、板块锁死进入深时冷寂期' }],
      }, astroParams);
    case 'epoch3_tectonic_metabolism':
    default:
      return withAstrophysicsSnapshot({
        epoch: 'epoch3_tectonic_metabolism',
        ageGa: 2.25,
        lifecycleEnabled: true,
        couplingEnabled: true,
        timeScaleGaPerSec: 0,
        coreHeatTw: 54 * safeConv,
        stellarLuminosityRel: 0.88,
        tectonicVigor: 1.12 * safeConv,
        mantleConvectionBase: safeConv,
        volatileCo2Bar: 0.58,
        volatileH2oBar: 0.36 * safeWater,
        atmosphericO2Pct: 9.5,
        greenhouseDeltaC: 28,
        effectiveSurfaceAtm: 1.12,
        surfaceMeanTempC: 21.0,
        oceanLiquidFraction: clamp(0.85 * safeWater, 0, 1),
        biosphereActivity: 0.55,
        homeostasisIndex: 76,
        weatheringRate: 0.44,
        ozoneColumnDu: 185,
        planetaryAlbedo: 0.31,
        bioticWeatheringMult: 1.75,
        isostaticMeanM: 0.01,
        isostaticReboundRateCmYr: 1.2,
        basinSubsidenceRateCmYr: 1.4,
        hydrothermalFluxRate: 0.42,
        fate: 'active_tectonic',
        chronicle: [{ ageGa: 2.25, epoch: 'epoch3_tectonic_metabolism', event: '板块构造活跃，热液反应与碳水通量稳步运行' }],
      }, astroParams);
  }
}

/**
 * Steps the continuous Planetary Lifecycle physics and bidirectionally couples FVM fluxes,
 * volatile degassing, carbonate-silicate weathering, AtmosphereConfig, and ThermalConfig.
 */
export function stepPlanetaryLifecycle(
  prev: PlanetaryLifecycleState,
  dtSec: number,
  fvmSummary: MetabolismSummarySnapshot | null,
  fluidStats: {
    waterCount: number;
    magmaCount: number;
    steamCount: number;
    activeVolcanoCount: number;
    isostasyStats?: IsostaticReboundTickResult;
    hydrothermalFluxRate?: number;
  },
  baseAtmos: AtmosphereConfig,
  baseThermal: ThermalConfig,
): LifecycleCouplingTickResult {
  if (!prev.lifecycleEnabled) {
    return {
      state: prev,
      effectiveAtmosphere: baseAtmos,
      effectiveThermal: baseThermal,
      targetFvmAmbientTempK: prev.surfaceMeanTempC + 273.15,
      targetFvmAmbientPressureAtm: prev.effectiveSurfaceAtm,
      volcanismMult: 1.0,
      erosionMult: 1.0,
      degasRate: 0.38 * prev.tectonicVigor,
      slingshotTriggered: false,
    };
  }

  const dt = clamp(dtSec, 0, 0.2);
  const dGa = Math.max(0, prev.timeScaleGaPerSec) * dt;
  const ageGa = clamp(prev.ageGa + dGa, 0, 14.0);

  // Stage P2: Coupled stellar luminosity evolution, orbital HZ drift, binary perturbation & tidal heat
  const astrophysics = sanitizeAstrophysicsParams(prev.astrophysics);
  const astroSnap = evaluateStellarAstrophysics(
    astrophysics,
    ageGa,
    prev.effectiveSurfaceAtm,
    1.0,
  );
  const tidalHeatTw = astroSnap.tidalHeatTw;

  // Radiogenic half-life cooling (~3.4 Ga decay constant) + tidal dissipation interior heating
  const convBase = clamp(prev.mantleConvectionBase || 1.0, 0.05, 3.0);
  const radiogenicTw = 128 * convBase * Math.exp(-ageGa / 3.4) + 2.0;
  const coreHeatTw = clamp(radiogenicTw + tidalHeatTw, 2.0, 520);
  const stellarLuminosityRel = astroSnap.effectiveSolarFluxRel;

  // Tectonic vigor scales with core + tidal heat above critical mantle Rayleigh viscosity threshold
  const tectonicVigor = clamp((coreHeatTw - 11.0) / 42.0, 0.02, 2.5) * clamp(convBase, 0.4, 2.0);

  // Read live FVM species fractions to couple chemical fluxes with global climate
  let fvmCo2 = 0.55;
  let fvmVapor = 0.25;
  let fvmLiquid = 0.9;
  let fvmBiomassOrO2 = 0.45;
  let fvmEntropy = 0.35;
  let fvmMeanTempK = prev.surfaceMeanTempC + 273.15;

  if (fvmSummary && fvmSummary.telemetry && fvmSummary.hypergraph.species.length > 0) {
    const m = fvmSummary.telemetry.meanConcentrations;
    if (fvmSummary.mode === 'planetary_carbon_water') {
      fvmCo2 = m[0] ?? 0.55;
      fvmVapor = m[1] ?? 0.25;
      fvmLiquid = m[2] ?? 0.9;
      fvmBiomassOrO2 = (m[3] ?? 0) + (m[4] ?? 0);
    } else if (fvmSummary.mode === 'planetary_hydrology') {
      fvmLiquid = m[0] ?? 0.9;
      fvmVapor = m[1] ?? 0.25;
    } else if (fvmSummary.mode === 'cellular_metabolism') {
      fvmBiomassOrO2 = (m[1] ?? 0) + (m[5] ?? 0);
      fvmCo2 = m[2] ?? 0.4;
      fvmLiquid = m[3] ?? 0.9;
    } else {
      fvmCo2 = m[0] ?? 0.6;
      fvmBiomassOrO2 = m[1] ?? 0.4;
    }
    fvmEntropy = fvmSummary.telemetry.totalEntropyProdRate;
    fvmMeanTempK = fvmSummary.telemetry.meanTempK;
  }

  const hydroBoost = clamp(fluidStats.waterCount / 900, 0, 1.4);
  const steamBoost = clamp(fluidStats.steamCount / 300, 0, 1.5);
  const magmaBoost = clamp((fluidStats.magmaCount + fluidStats.activeVolcanoCount * 80) / 300, 0, 2.0);

  const evoStep = Math.max(dt * 0.14, dGa * 1.4);

  // Oxygen accumulation from autocatalytic FVM production inside UV-shielded liquid-tectonic window
  const uvShieldPrev = clamp((prev.ozoneColumnDu ?? 120) / 180, 0.25, 1.0);
  const bioDrive = clamp(
    (fvmBiomassOrO2 * 0.5 + fvmEntropy * 0.25) *
      (prev.surfaceMeanTempC > -10 && prev.surfaceMeanTempC < 72 ? 0.72 + 0.28 * uvShieldPrev : 0.15),
    0,
    1.2,
  );
  const biosphereActivity = clamp(
    prev.biosphereActivity + (bioDrive - prev.biosphereActivity) * clamp(evoStep * 1.2, 0, 0.4),
    0,
    1,
  );
  const o2Target = clamp(biosphereActivity * 26.0 * clamp(tectonicVigor + 0.25, 0.1, 1.4), 0.02, 32.0);
  const atmosphericO2Pct = clamp(
    prev.atmosphericO2Pct + (o2Target - prev.atmosphericO2Pct) * clamp(evoStep * 0.65, 0, 0.35),
    0.01,
    35.0,
  );

  // Stage P1 Pillar 3a: Chapman-cycle stratospheric ozone column (DU) from biotic O2 + UV flux
  const ozoneTargetDu = clamp(
    410 * (atmosphericO2Pct / (atmosphericO2Pct + 5.2)) * clamp(0.75 + stellarLuminosityRel * 0.32, 0.55, 1.35),
    0.5,
    460,
  );
  const ozoneColumnDu = clamp(
    (prev.ozoneColumnDu ?? ozoneTargetDu) +
      (ozoneTargetDu - (prev.ozoneColumnDu ?? ozoneTargetDu)) * clamp(evoStep * 1.4, 0.02, 0.55),
    0.5,
    460,
  );
  const uvShieldNow = clamp(ozoneColumnDu / 220, 0, 1);

  // Stage P1 Pillar 3b: Gaia biotic silicate weathering acceleration (organic acids + biofilm roots)
  const bioticWeatheringMult = clamp(
    1.0 + biosphereActivity * 1.48 * (0.45 + 0.55 * uvShieldNow),
    1.0,
    3.2,
  );

  // Real physical geochemical balance rates (degassing vs Gaia-amplified silicate weathering)
  const degasRate = 0.38 * tectonicVigor + magmaBoost * 0.22;
  const tempWeatheringFactor = clamp(Math.exp((prev.surfaceMeanTempC - 15) / 28), 0.1, 4.5);
  const liquidContact = clamp(0.4 * fvmLiquid + 0.6 * hydroBoost, 0.05, 1.5);
  const weatheringRate = clamp(
    0.32 * liquidContact * tempWeatheringFactor * bioticWeatheringMult,
    0.01,
    4.2,
  );

  const co2Target = clamp(
    (degasRate / Math.max(0.12, weatheringRate)) * 0.34 + fvmCo2 * 0.28,
    0.01,
    12.0,
  );
  const volatileCo2Bar = clamp(
    prev.volatileCo2Bar + (co2Target - prev.volatileCo2Bar) * clamp(evoStep, 0, 0.45),
    0.01,
    15.0,
  );

  // Clausius-Clapeyron vapor pressure response + planetary condensation
  const ccVaporFrac = clamp(Math.exp((prev.surfaceMeanTempC - 32) / 38) * 0.35, 0.01, 4.5);
  const h2oTarget = clamp(ccVaporFrac * (0.4 + 0.5 * fvmVapor + 0.5 * steamBoost), 0.01, 8.0);
  const volatileH2oBar = clamp(
    prev.volatileH2oBar + (h2oTarget - prev.volatileH2oBar) * clamp(evoStep * 1.3, 0, 0.5),
    0.01,
    10.0,
  );

  // Coupled surface barometric pressure & greenhouse radiative forcing
  const n2Background = 0.72 * clamp(0.45 + ageGa * 0.12, 0.25, 0.95);
  const effectiveSurfaceAtm = clamp(
    n2Background * (atmosphericO2Pct > 1 ? 1.0 : 0.75) + volatileCo2Bar + volatileH2oBar + atmosphericO2Pct * 0.01,
    0.05,
    20.0,
  );
  const greenhouseDeltaC = clamp(
    18.5 * Math.log1p(volatileCo2Bar * 2.4) + 21.0 * Math.log1p(volatileH2oBar * 2.8),
    1.5,
    460,
  );

  // Stage P1 Pillar 3c: Coupled Ice-Cloud-Biosphere Bond Albedo feedback
  const iceCoverBias =
    prev.surfaceMeanTempC < 12
      ? clamp((12 - prev.surfaceMeanTempC) / 52, 0, 1) * (1 - prev.oceanLiquidFraction * 0.6)
      : 0;
  const cloudReflect = clamp(0.14 + volatileH2oBar * 0.42, 0.02, 0.34) * 0.38;
  const bioCanopyDarkening = biosphereActivity * 0.055;
  const magmaDarkening = prev.surfaceMeanTempC > 220 ? clamp((prev.surfaceMeanTempC - 220) / 500, 0, 0.12) : 0;
  const albedoTarget = clamp(
    0.24 + iceCoverBias * 0.38 + cloudReflect - bioCanopyDarkening - magmaDarkening,
    0.09,
    0.76,
  );
  const planetaryAlbedo = clamp(
    (prev.planetaryAlbedo ?? albedoTarget) +
      (albedoTarget - (prev.planetaryAlbedo ?? albedoTarget)) * clamp(evoStep * 1.4, 0.03, 0.55),
    0.08,
    0.78,
  );

  // Planetary energy balance: absorbed stellar radiative forcing + greenhouse + geothermal core flux
  const absorbedSolarFactor = clamp((1 - planetaryAlbedo) / (1 - 0.30), 0.35, 1.45);
  const radiativeBaselineC = -24 + (Math.pow(stellarLuminosityRel * absorbedSolarFactor, 0.25) - 1.0) * 255;
  const geothermalSurfaceContribC = clamp(coreHeatTw * 1.45 - 12, 0, 380);
  const fvmLatentC = clamp((fvmMeanTempK - 293.15) * 0.12, -25, 45);
  const surfaceMeanTempC = clamp(
    radiativeBaselineC + greenhouseDeltaC + geothermalSurfaceContribC + fvmLatentC,
    -120,
    950,
  );

  // Boiling point rises logarithmically with surface pressure; freezing point ~0°C
  const boilingC = 100 + Math.log1p(Math.max(0, effectiveSurfaceAtm - 1.0) * 1.6) * 44;
  const oceanLiquidFraction =
    surfaceMeanTempC <= -8
      ? 0.02
      : surfaceMeanTempC >= boilingC
        ? 0.0
        : clamp(
            1.0 - Math.max(0, surfaceMeanTempC - (boilingC - 35)) / 35 - Math.max(0, 2 - surfaceMeanTempC) / 14,
            0.05,
            1.0,
          );

  // Thermodynamic dissipative homeostasis index [0..100]
  const tempComfort = clamp(1.0 - Math.abs(surfaceMeanTempC - 18) / 48, 0, 1);
  const pressComfort = clamp(1.0 - Math.abs(Math.log10(Math.max(0.05, effectiveSurfaceAtm))) / 1.1, 0, 1);
  const homeostasisIndex = Math.round(
    clamp(
      (tempComfort * 0.42 +
        pressComfort * 0.22 +
        oceanLiquidFraction * 0.20 +
        biosphereActivity * 0.16) *
        100,
      0,
      100,
    ),
  );

  const epoch = classifyEpochFromPhysics(
    ageGa,
    surfaceMeanTempC,
    coreHeatTw,
    biosphereActivity,
    tectonicVigor,
  );

  let fate: PlanetaryFateOutcome = 'active_tectonic';
  if (surfaceMeanTempC > 130 && ageGa < 1.0) fate = 'magma_inferno';
  else if (surfaceMeanTempC > 105 && ageGa >= 1.0) fate = 'runaway_greenhouse';
  else if (surfaceMeanTempC < -18 || (coreHeatTw < 13 && tectonicVigor < 0.16)) fate = 'cryogenic_freeze';
  else if (epoch === 'epoch2_condensation') fate = 'proto_condensing';
  else if (homeostasisIndex >= 72 && biosphereActivity >= 0.45) fate = 'biosphere_equilibrium';

  let chronicle = prev.chronicle;
  if (epoch !== prev.epoch) {
    const desc = getEpochDescriptor(epoch);
    const fateSuffix =
      epoch === 'epoch5_senescence'
        ? fate === 'runaway_greenhouse'
          ? '（失控蒸汽-CO₂ 温室分支）'
          : '（核心冷却冰封分支）'
        : '';
    chronicle = [
      {
        ageGa: Number(ageGa.toFixed(2)),
        epoch,
        event: `进入 ${desc.label}${fateSuffix}`,
      },
      ...prev.chronicle,
    ].slice(0, 12);
  }

  // Check periodic giant-planet gravitational slingshot resonance bombardment trigger
  const sinceLastSlingshotGa = Math.max(0, ageGa - (prev.lastSlingshotAgeGa ?? ageGa));
  const expectedIntervalGa = clamp(1.0 / Math.max(0.25, astroSnap.slingshotHazardRatePerGa), 0.16, 2.4);
  const slingshotTriggered =
    dGa > 0 && astroSnap.giantResonanceStrength > 0.15 && sinceLastSlingshotGa >= expectedIntervalGa;
  const slingshotPulseCount = (prev.slingshotPulseCount ?? 0) + (slingshotTriggered ? 1 : 0);
  const lastSlingshotAgeGa = slingshotTriggered ? ageGa : (prev.lastSlingshotAgeGa ?? ageGa);

  if (slingshotTriggered) {
    chronicle = [
      {
        ageGa: Number(ageGa.toFixed(2)),
        epoch,
        event: `巨行星轨道共振引力弹弓轰击（偏心率 e=${astroSnap.effectiveEccentricity.toFixed(2)}）`,
      },
      ...chronicle,
    ].slice(0, 14);
  }

  const isostasy = fluidStats.isostasyStats;
  const nextState: PlanetaryLifecycleState = {
    epoch,
    ageGa,
    lifecycleEnabled: prev.lifecycleEnabled,
    couplingEnabled: prev.couplingEnabled,
    timeScaleGaPerSec: prev.timeScaleGaPerSec,
    coreHeatTw,
    stellarLuminosityRel,
    tectonicVigor,
    mantleConvectionBase: convBase,
    volatileCo2Bar,
    volatileH2oBar,
    atmosphericO2Pct,
    greenhouseDeltaC,
    effectiveSurfaceAtm,
    surfaceMeanTempC,
    oceanLiquidFraction,
    biosphereActivity,
    homeostasisIndex,
    weatheringRate,
    ozoneColumnDu,
    planetaryAlbedo,
    bioticWeatheringMult,
    isostaticMeanM: isostasy ? isostasy.meanReboundM : (prev.isostaticMeanM ?? 0),
    isostaticReboundRateCmYr: isostasy
      ? isostasy.glacierReboundRateCmYr
      : (prev.isostaticReboundRateCmYr ?? 0),
    basinSubsidenceRateCmYr: isostasy
      ? isostasy.basinSubsidenceRateCmYr
      : (prev.basinSubsidenceRateCmYr ?? 0),
    hydrothermalFluxRate:
      fluidStats.hydrothermalFluxRate ?? clamp(0.12 + tectonicVigor * 0.28, 0.02, 2.5),
    astrophysics,
    astrophysicsSnap: astroSnap,
    tidalHeatTw,
    tidalLockFraction: astroSnap.tidalLockFraction,
    hzStatus: astroSnap.hzStatus,
    slingshotPulseCount,
    lastSlingshotAgeGa,
    fate,
    chronicle,
  };

  if (!prev.couplingEnabled) {
    return {
      state: nextState,
      effectiveAtmosphere: baseAtmos,
      effectiveThermal: baseThermal,
      targetFvmAmbientTempK: surfaceMeanTempC + 273.15,
      targetFvmAmbientPressureAtm: effectiveSurfaceAtm,
      volcanismMult: clamp(tectonicVigor, 0.05, 2.6),
      erosionMult: clamp(oceanLiquidFraction * 1.35 + 0.15, 0.1, 2.2),
      degasRate,
      slingshotTriggered,
    };
  }

  const effectiveAtmosphere: AtmosphereConfig = {
    ...baseAtmos,
    surfacePressureAtm: clamp(baseAtmos.surfacePressureAtm * 0.25 + effectiveSurfaceAtm * 0.75, 0.02, 20),
    cloudCover: clamp(0.18 + volatileH2oBar * 0.85, 0.04, 1.45),
    rayleighStrength: clamp(
      baseAtmos.rayleighStrength * (0.85 + (ozoneColumnDu / 320) * 0.35),
      0.35,
      2.2,
    ),
    greenhouseFactor: clamp(greenhouseDeltaC / 24.0, 0.1, 8.0),
    mieHaze: clamp(0.35 + volatileCo2Bar * 0.22 + magmaBoost * 0.25, 0.1, 2.5),
  };

  const effectiveThermal: ThermalConfig = {
    ...baseThermal,
    solarIrradiance: Math.round(baseThermal.solarIrradiance * stellarLuminosityRel * absorbedSolarFactor),
    coreTempC: Math.round(clamp(480 + coreHeatTw * 14.5, 180, 3200)),
    baseEquilibriumC: Number((radiativeBaselineC + geothermalSurfaceContribC * 0.35).toFixed(1)),
    substellarWarmC: astroSnap.substellarTempDeltaC,
    antistellarCoolC: astroSnap.antistellarTempDeltaC,
  };

  return {
    state: nextState,
    effectiveAtmosphere,
    effectiveThermal,
    targetFvmAmbientTempK: clamp(surfaceMeanTempC + 273.15, 140, 1800),
    targetFvmAmbientPressureAtm: effectiveSurfaceAtm,
    volcanismMult: clamp(tectonicVigor, 0.05, 2.6),
    erosionMult: clamp(oceanLiquidFraction * 1.35 + 0.15, 0.1, 2.2),
    degasRate,
    slingshotTriggered,
  };
}

export interface CrossEpochProfileEntry {
  readonly epoch: PlanetaryEpochId;
  readonly label: string;
  readonly shortLabel: string;
  readonly ageGa: number;
  readonly surfaceMeanTempC: number;
  readonly effectiveSurfaceAtm: number;
  readonly coreHeatTw: number;
  readonly tidalHeatTw: number;
  readonly stellarFluxRel: number;
  readonly atmosphericO2Pct: number;
  readonly ozoneColumnDu: number;
  readonly oceanLiquidFraction: number;
  readonly biosphereActivity: number;
  readonly homeostasisIndex: number;
  readonly hzStatus: HabitableZoneStatus;
  readonly fate: PlanetaryFateOutcome;
  readonly hypsometry: HypsometricBandSnapshot;
}

/**
 * Computes full physical profiles across all 6 geological epochs (Epoch 0..5)
 * from the active world's GeodynamicPlanetaryField, PlanetSeedConfig, and live astrophysics.
 */
export function computeCrossEpochComparison(
  geoField: GeodynamicPlanetaryField | null,
  seedConfig: PlanetSeedConfig,
  astroParams: Partial<StellarAstrophysicsParams>,
  baseAtmos: AtmosphereConfig,
  baseThermal: ThermalConfig,
): CrossEpochProfileEntry[] {
  const mantleConv = seedConfig.mantleConvection ?? 1.0;
  const waterFill = seedConfig.waterFill ?? 1.0;

  return PLANETARY_EPOCHS.map((desc) => {
    const init = createInitialLifecycleState(desc.id, mantleConv, waterFill, astroParams);
    // Run 4 micro-relaxation ticks with zero time advancement to converge coupled energy/atmosphere balance
    let cur = init;
    for (let k = 0; k < 4; k++) {
      const stepped = stepPlanetaryLifecycle(
        cur,
        0.08,
        null,
        {
          waterCount: Math.round(cur.oceanLiquidFraction * 900),
          magmaCount: cur.surfaceMeanTempC > 130 ? 220 : 12,
          steamCount: cur.surfaceMeanTempC > 85 ? 180 : 15,
          activeVolcanoCount: Math.max(0, Math.round(cur.tectonicVigor * 2)),
        },
        baseAtmos,
        baseThermal,
      );
      cur = stepped.state;
    }

    const hypsometry = computeEpochHypsometryFromField(
      geoField,
      desc.id,
      cur.oceanLiquidFraction,
      cur.isostaticMeanM,
      seedConfig.radius,
    );

    return {
      epoch: desc.id,
      label: desc.label,
      shortLabel: desc.shortLabel,
      ageGa: Number(cur.ageGa.toFixed(2)),
      surfaceMeanTempC: Number(cur.surfaceMeanTempC.toFixed(1)),
      effectiveSurfaceAtm: Number(cur.effectiveSurfaceAtm.toFixed(2)),
      coreHeatTw: Number(cur.coreHeatTw.toFixed(1)),
      tidalHeatTw: Number(cur.tidalHeatTw.toFixed(1)),
      stellarFluxRel: Number(cur.stellarLuminosityRel.toFixed(2)),
      atmosphericO2Pct: Number(cur.atmosphericO2Pct.toFixed(1)),
      ozoneColumnDu: Number(cur.ozoneColumnDu.toFixed(0)),
      oceanLiquidFraction: Number(cur.oceanLiquidFraction.toFixed(2)),
      biosphereActivity: Number(cur.biosphereActivity.toFixed(2)),
      homeostasisIndex: cur.homeostasisIndex,
      hzStatus: cur.hzStatus,
      fate: cur.fate,
      hypsometry,
    };
  });
}

/**
 * Evaluates pure physical environmental telemetry for the explorer's current position
 * (no artificial HP bars or quest trackers — real temperature, barometric O2, and FVM entropy feedback).
 */
export function evaluateExplorerEnvironment(
  localTempC: number,
  localPressureAtm: number,
  atmosphericO2Pct: number,
  hoveredVox: VoxChemicalProfile | null | undefined,
): ExplorerEnvironmentTelemetry {
  const localO2Atm = localPressureAtm * (clamp(atmosphericO2Pct, 0, 100) / 100);
  const localEntropyProd = hoveredVox?.entropyProdRate ?? 0;

  if (localTempC >= 120) {
    return {
      status: 'thermal_hazard',
      label: '极端热通量警报',
      detail: `局地 ${localTempC.toFixed(0)}°C 超出岩石热液耐受阈值`,
      localTempC,
      localPressureAtm,
      localO2Atm,
      localEntropyProd,
    };
  }
  if (localPressureAtm < 0.16 || localO2Atm < 0.06) {
    return {
      status: 'hypoxia_low_p',
      label: '低压缺氧环境',
      detail: `总压 ${localPressureAtm.toFixed(2)} atm · O₂ 分压 ${localO2Atm.toFixed(3)} atm`,
      localTempC,
      localPressureAtm,
      localO2Atm,
      localEntropyProd,
    };
  }
  if (localTempC <= -25) {
    return {
      status: 'cold_stress',
      label: '深冷辐射环境',
      detail: `局地低温 ${localTempC.toFixed(1)}°C，液态水冻结`,
      localTempC,
      localPressureAtm,
      localO2Atm,
      localEntropyProd,
    };
  }
  if (localEntropyProd > 0.75) {
    return {
      status: 'acidic_vent',
      label: '高熵产热液化学活跃区',
      detail: `局部耗散熵产 σ=${localEntropyProd.toFixed(2)}，自催化通量剧烈`,
      localTempC,
      localPressureAtm,
      localO2Atm,
      localEntropyProd,
    };
  }
  return {
    status: 'optimal',
    label: '稳态宜居大气窗',
    detail: `${localTempC.toFixed(1)}°C · ${localPressureAtm.toFixed(2)} atm · O₂ ${(localO2Atm * 100).toFixed(1)}%`,
    localTempC,
    localPressureAtm,
    localO2Atm,
    localEntropyProd,
  };
}
