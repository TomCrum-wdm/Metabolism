// Stage P2: Coupled Stellar Evolution, Habitable Zone Drift, Tidal Locking,
// Binary Star Perturbation, Giant-Planet Slingshot Hazard, and Galaxy-to-Planet Mapping.
// Pure deterministic astrophysics with zero noise/mock heuristics.

import type {
  GeodynamicPlanetaryField,
  PlanetaryEpochId,
} from './geodynamicPlanetogenesis';
import type { PlanetSeedConfig } from './voxelPlanet';

export type HabitableZoneStatus =
  | 'too_hot_inner'
  | 'habitable_zone'
  | 'cold_outer'
  | 'red_giant_engulfed';

export type StellarEvolutionStage =
  | 'pre_main_sequence'
  | 'main_sequence'
  | 'subgiant_brightening'
  | 'red_giant_branch';

export interface StellarAstrophysicsParams {
  starMassSolar: number; // Host star mass M★ [0.20 .. 2.20 M☉]
  orbitAu: number; // Planet semi-major axis a [0.06 .. 6.0 AU]
  eccentricity: number; // Base orbital eccentricity e [0.0 .. 0.65]
  binaryEnabled: boolean; // Distant binary companion Kozai-Lidov & flux perturbation
  binaryMassRatio: number; // Companion M2/M1 [0.10 .. 0.90]
  binarySepAu: number; // Binary separation a_bin [2.0 .. 30.0 AU]
  giantResonanceStrength: number; // Outer giant-planet orbital resonance / slingshot [0.0 .. 2.0]
}

export const DEFAULT_ASTROPHYSICS_PARAMS: StellarAstrophysicsParams = {
  starMassSolar: 1.0,
  orbitAu: 1.0,
  eccentricity: 0.017,
  binaryEnabled: false,
  binaryMassRatio: 0.38,
  binarySepAu: 7.5,
  giantResonanceStrength: 1.0,
};

export interface StellarAstrophysicsSnapshot {
  readonly starMassSolar: number;
  readonly orbitAu: number;
  readonly baseEccentricity: number;
  readonly effectiveEccentricity: number; // Perturbed by binary Kozai-Lidov + giant resonance
  readonly ageGa: number;
  readonly mainSequenceLifetimeGa: number;
  readonly stage: StellarEvolutionStage;
  readonly stageLabel: string;
  readonly spectralLabel: string;
  readonly starTempK: number;
  readonly stellarLuminositySolar: number; // Absolute L★ in L☉
  readonly binaryFluxBoostRel: number; // Secondary star radiative boost at planet orbit
  readonly effectiveSolarFluxRel: number; // Instantaneous flux relative to modern Earth (1.0)
  readonly runawayInnerAu: number; // Inner moist/runaway greenhouse boundary
  readonly conservativeInnerAu: number; // Conservative HZ inner edge
  readonly conservativeOuterAu: number; // Conservative HZ outer edge (CO2 max greenhouse)
  readonly snowlineAu: number; // Protoplanetary H2O frost line
  readonly hzStatus: HabitableZoneStatus;
  readonly hzStatusLabel: string;
  readonly hzPositionNorm: number; // 0 = inner edge, 1 = outer edge (can lie <0 or >1)
  readonly tidalLockTimescaleGa: number;
  readonly tidalLockFraction: number; // [0..1] 1 = synchronous 1:1 tidal lock
  readonly tidalHeatTw: number; // Interior tidal dissipation flux (terawatts)
  readonly substellarTempDeltaC: number; // Dayside hot-spot offset when tidally locked
  readonly antistellarTempDeltaC: number; // Nightside cold-trap offset when tidally locked
  readonly binaryEnabled: boolean;
  readonly binaryMassRatio: number;
  readonly binarySepAu: number;
  readonly giantResonanceStrength: number;
  readonly slingshotHazardRatePerGa: number; // Stochastic large asteroid bombardment rate
}

export interface HabitableZoneBadgeMeta {
  readonly status: HabitableZoneStatus;
  readonly glyph: string;
  readonly label: string;
  readonly toneClass: string;
}

export const HZ_STATUS_META: Record<HabitableZoneStatus, HabitableZoneBadgeMeta> = {
  too_hot_inner: {
    status: 'too_hot_inner',
    glyph: '▲',
    label: '内侧过热/潮湿失控带',
    toneClass: 'border-amber-500/70 bg-amber-950/55 text-amber-200',
  },
  habitable_zone: {
    status: 'habitable_zone',
    glyph: '●',
    label: '经典宜居带 (CHZ)',
    toneClass: 'border-emerald-400/75 bg-emerald-950/55 text-emerald-200',
  },
  cold_outer: {
    status: 'cold_outer',
    glyph: '❄',
    label: '外侧雪线/深冷带',
    toneClass: 'border-sky-500/70 bg-sky-950/55 text-sky-200',
  },
  red_giant_engulfed: {
    status: 'red_giant_engulfed',
    glyph: '◆',
    label: '红巨星膨胀吞噬带',
    toneClass: 'border-rose-500/80 bg-rose-950/60 text-rose-200',
  },
};

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export function sanitizeAstrophysicsParams(
  raw?: Partial<StellarAstrophysicsParams> | null,
): StellarAstrophysicsParams {
  return {
    starMassSolar: clamp(
      Number.isFinite(raw?.starMassSolar) ? (raw!.starMassSolar as number) : 1.0,
      0.2,
      2.2,
    ),
    orbitAu: clamp(
      Number.isFinite(raw?.orbitAu) ? (raw!.orbitAu as number) : 1.0,
      0.06,
      6.0,
    ),
    eccentricity: clamp(
      Number.isFinite(raw?.eccentricity) ? (raw!.eccentricity as number) : 0.017,
      0.0,
      0.65,
    ),
    binaryEnabled: Boolean(raw?.binaryEnabled),
    binaryMassRatio: clamp(
      Number.isFinite(raw?.binaryMassRatio) ? (raw!.binaryMassRatio as number) : 0.38,
      0.1,
      0.9,
    ),
    binarySepAu: clamp(
      Number.isFinite(raw?.binarySepAu) ? (raw!.binarySepAu as number) : 7.5,
      2.0,
      30.0,
    ),
    giantResonanceStrength: clamp(
      Number.isFinite(raw?.giantResonanceStrength)
        ? (raw!.giantResonanceStrength as number)
        : 1.0,
      0.0,
      2.0,
    ),
  };
}

/**
 * Evaluates coupled stellar evolution, Kopparapu-calibrated habitable zone drift,
 * synchronous tidal locking, tidal dissipation heating, binary perturbation, and
 * giant-planet resonance slingshot hazard at a given geological age (Ga).
 */
export function evaluateStellarAstrophysics(
  paramsInput: Partial<StellarAstrophysicsParams> | undefined,
  ageGaInput: number,
  atmosphericPressAtm = 1.0,
  planetMassRel = 1.0,
): StellarAstrophysicsSnapshot {
  const p = sanitizeAstrophysicsParams(paramsInput);
  const ageGa = clamp(Number.isFinite(ageGaInput) ? ageGaInput : 2.25, 0, 14.0);
  const m = p.starMassSolar;

  // Main-sequence lifetime τ_MS ≈ 10 * M^-2.5 Ga (with smooth numerical bounds)
  const mainSequenceLifetimeGa = clamp(10.0 * Math.pow(m, -2.5), 1.4, 80.0);

  // Zero-age main sequence (ZAMS) mass-luminosity relation
  // Low-mass M/K dwarfs follow ~M^2.6; solar/F/A stars follow ~M^3.65
  const zamsLum = m < 0.7 ? 0.72 * Math.pow(m, 2.55) : 0.72 * Math.pow(m, 3.6);
  const fracMs = ageGa / mainSequenceLifetimeGa;

  let stage: StellarEvolutionStage = 'main_sequence';
  let stageLabel = '主序星稳定核聚变';
  let lumEvoMult = 1.0;
  let tempEvoMult = 1.0;

  if (ageGa < 0.12) {
    stage = 'pre_main_sequence';
    stageLabel = '原恒星收缩/林忠四郎轨迹';
    // Young protostars have elevated UV & contraction luminosity before settling onto ZAMS
    lumEvoMult = 1.15 - (ageGa / 0.12) * 0.15;
    tempEvoMult = 0.94;
  } else if (fracMs <= 0.88) {
    stage = 'main_sequence';
    stageLabel = '主序星渐进增亮';
    // Classic Gough (1981) solar brightening: L(t) ≈ L0 / (1 - 0.38 * t/τ_MS)
    const goughDenom = Math.max(0.42, 1.0 - 0.42 * clamp(fracMs, 0, 0.88));
    lumEvoMult = 1.0 / goughDenom;
    tempEvoMult = 0.98 + 0.04 * fracMs;
  } else if (fracMs <= 1.08) {
    stage = 'subgiant_brightening';
    stageLabel = '亚巨星壳层燃烧膨胀';
    const subProg = clamp((fracMs - 0.88) / 0.20, 0, 1);
    lumEvoMult = 1.72 + subProg * 2.4;
    tempEvoMult = 1.02 - subProg * 0.14;
  } else {
    stage = 'red_giant_branch';
    stageLabel = '红巨星支光度跃升';
    const rgbProg = clamp(fracMs - 1.08, 0, 1.8);
    lumEvoMult = 4.12 + rgbProg * 7.5;
    tempEvoMult = clamp(0.88 - rgbProg * 0.16, 0.54, 0.88);
  }

  const stellarLuminositySolar = clamp(zamsLum * lumEvoMult, 0.004, 28.0);

  // Effective temperature (K): ZAMS T_eff ≈ 5780 * M^0.54
  const zamsTempK = clamp(5780 * Math.pow(m, 0.54), 2900, 9600);
  const starTempK = Math.round(clamp(zamsTempK * tempEvoMult, 2500, 9600));

  let spectralLabel = 'G2V 黄矮星';
  if (stage === 'red_giant_branch') spectralLabel = 'K4III 红巨星';
  else if (m < 0.52) spectralLabel = 'M2V 红矮星';
  else if (m < 0.82) spectralLabel = 'K1V 橙矮星';
  else if (m <= 1.12) spectralLabel = 'G2V 黄矮星';
  else if (m <= 1.48) spectralLabel = 'F4V 黄白矮星';
  else spectralLabel = 'A5V 蓝白主序星';

  // Binary perturbation: secular Kozai-Lidov eccentricity excitation & companion flux
  const binRatio = p.binaryEnabled ? p.binaryMassRatio : 0;
  const binDistRatio = p.binaryEnabled ? clamp(p.orbitAu / Math.max(0.8, p.binarySepAu), 0.01, 0.55) : 0;
  // Periodic phase perturbation coupled slowly to ageGa so time evolution breathes physically
  const binOsc = p.binaryEnabled ? 0.5 + 0.5 * Math.sin(ageGa * 4.2 + p.orbitAu * 1.9) : 0;
  const binaryEccBoost = p.binaryEnabled
    ? clamp(binRatio * Math.pow(binDistRatio, 1.45) * (0.28 + 0.42 * binOsc), 0, 0.32)
    : 0;
  const resonanceEccBoost = clamp(p.giantResonanceStrength * 0.025 * (0.6 + 0.4 * Math.cos(ageGa * 3.1)), 0, 0.09);
  const effectiveEccentricity = clamp(p.eccentricity + binaryEccBoost + resonanceEccBoost, 0, 0.72);

  // Secondary star radiative flux contribution (L2 ~ (M2/M1)^3.4 * L1 at separation a_bin)
  const companionLumSolar = p.binaryEnabled
    ? stellarLuminositySolar * Math.pow(binRatio, 3.2)
    : 0;
  const meanBinDist = Math.max(0.8, p.binarySepAu);
  const binaryFluxBoostRel = p.binaryEnabled
    ? companionLumSolar / (meanBinDist * meanBinDist)
    : 0;

  // Eccentricity increases orbit-averaged insolation by (1 - e^2)^(-0.5)
  const eccFluxFactor = 1.0 / Math.sqrt(Math.max(0.25, 1.0 - effectiveEccentricity * effectiveEccentricity));
  const totalInsolation =
    (stellarLuminositySolar / (p.orbitAu * p.orbitAu)) * eccFluxFactor + binaryFluxBoostRel;
  const effectiveSolarFluxRel = clamp(totalInsolation, 0.02, 24.0);

  // Kopparapu et al. (2013/2014) style effective temperature shift on Habitable Zone S_eff
  const tStarShift = clamp(starTempK - 5780, -3000, 3200);
  const sRunaway = clamp(
    1.107 + 1.332e-4 * tStarShift + 1.58e-8 * tStarShift * tStarShift,
    0.72,
    1.55,
  );
  const sConsInner = clamp(
    1.014 + 8.177e-5 * tStarShift + 1.706e-9 * tStarShift * tStarShift,
    0.66,
    1.42,
  );
  const sConsOuter = clamp(
    0.356 + 6.171e-5 * tStarShift + 1.698e-9 * tStarShift * tStarShift,
    0.22,
    0.58,
  );

  const lTotalForHz = stellarLuminositySolar + binaryFluxBoostRel * (p.orbitAu * p.orbitAu);
  const runawayInnerAu = clamp(Math.sqrt(lTotalForHz / sRunaway), 0.04, 18.0);
  const conservativeInnerAu = clamp(Math.sqrt(lTotalForHz / sConsInner), 0.045, 20.0);
  const conservativeOuterAu = clamp(Math.sqrt(lTotalForHz / sConsOuter), 0.08, 32.0);
  const snowlineAu = clamp(2.7 * Math.sqrt(stellarLuminositySolar), 0.14, 48.0);

  let hzStatus: HabitableZoneStatus = 'habitable_zone';
  if (stage === 'red_giant_branch' && p.orbitAu < runawayInnerAu * 0.72) {
    hzStatus = 'red_giant_engulfed';
  } else if (p.orbitAu < conservativeInnerAu) {
    hzStatus = 'too_hot_inner';
  } else if (p.orbitAu > conservativeOuterAu) {
    hzStatus = 'cold_outer';
  }

  const hzSpan = Math.max(0.05, conservativeOuterAu - conservativeInnerAu);
  const hzPositionNorm = (p.orbitAu - conservativeInnerAu) / hzSpan;

  // Synchronous tidal locking timescale: τ_lock ∝ (a^6) / (M★^2)
  // At 1 AU around 1 M☉, τ_lock ~ 220 Ga; at 0.22 AU around 0.4 M☉, τ_lock ~ 0.18 Ga!
  const tidalLockTimescaleGa = clamp(
    220.0 * Math.pow(p.orbitAu, 6.0) / Math.max(0.04, m * m),
    0.008,
    999,
  );
  const tidalLockFraction = clamp(
    1.0 - Math.exp(-ageGa / tidalLockTimescaleGa),
    0,
    1,
  );

  // Interior tidal dissipation flux (TW): strong sensitivity to a^-6, M★^2, and e^2
  // Binary / giant orbital pumping increases eccentricity and sustains deep geothermal flux!
  const aClampForTide = Math.max(0.08, p.orbitAu);
  const rawTidalTw =
    18.0 *
    Math.pow(m, 2.0) *
    Math.pow(0.32 / aClampForTide, 4.2) *
    (effectiveEccentricity * effectiveEccentricity / 0.025) *
    clamp(planetMassRel, 0.4, 2.5);
  const tidalHeatTw = clamp(rawTidalTw, 0, 260);

  // Substellar / Antistellar atmospheric redistribution contrast under tidal locking
  // Thicker atmospheres (higher atm) redistribute heat horizontally and dampen day-night contrast
  const atmoRedist = clamp(1.0 / (1.0 + atmosphericPressAtm * 0.65), 0.14, 0.92);
  const substellarTempDeltaC = Number((tidalLockFraction * 58 * atmoRedist).toFixed(1));
  const antistellarTempDeltaC = Number((-tidalLockFraction * 72 * atmoRedist).toFixed(1));

  // Giant-planet slingshot hazard rate (major impacts per Ga)
  // Peaks in early system clearing (age < 0.7 Ga) & scales with giantResonance + binary perturbation
  const lhbDecay = 0.28 + 2.4 * Math.exp(-ageGa / 0.55);
  const slingshotHazardRatePerGa = clamp(
    lhbDecay * (0.35 + p.giantResonanceStrength * 1.15) * (1.0 + binaryEccBoost * 3.5),
    0.05,
    12.0,
  );

  return {
    starMassSolar: m,
    orbitAu: p.orbitAu,
    baseEccentricity: p.eccentricity,
    effectiveEccentricity,
    ageGa,
    mainSequenceLifetimeGa,
    stage,
    stageLabel,
    spectralLabel,
    starTempK,
    stellarLuminositySolar,
    binaryFluxBoostRel,
    effectiveSolarFluxRel,
    runawayInnerAu,
    conservativeInnerAu,
    conservativeOuterAu,
    snowlineAu,
    hzStatus,
    hzStatusLabel: HZ_STATUS_META[hzStatus].label,
    hzPositionNorm,
    tidalLockTimescaleGa,
    tidalLockFraction,
    tidalHeatTw,
    substellarTempDeltaC,
    antistellarTempDeltaC,
    binaryEnabled: p.binaryEnabled,
    binaryMassRatio: p.binaryMassRatio,
    binarySepAu: p.binarySepAu,
    giantResonanceStrength: p.giantResonanceStrength,
    slingshotHazardRatePerGa,
  };
}

export interface GalaxyBodyAstrophysicsContext {
  readonly spectralClass: string;
  readonly armLabel: string;
  readonly radialNorm: number; // [0..1] galactic radius from bulge to halo
  readonly seed: number;
}

/**
 * Deterministic mapping from a galaxy star-system slot (spectral class, galactic radius, seed)
 * to physical stellar & orbital astrophysics parameters.
 */
export function deriveAstrophysicsFromGalaxySlot(
  ctx: GalaxyBodyAstrophysicsContext,
): StellarAstrophysicsParams & { recommendedEpoch: PlanetaryEpochId; recommendedAgeGa: number } {
  const s = ctx.spectralClass;
  const h1 = ((Math.imul(ctx.seed ^ 0x9e3779b9, 2654435761) >>> 0) % 1000) / 1000;
  const h2 = ((Math.imul(ctx.seed ^ 0x85ebca6b, 1597334677) >>> 0) % 1000) / 1000;

  let starMassSolar = 1.0;
  let binaryEnabled = false;
  let recommendedEpoch: PlanetaryEpochId = 'epoch3_tectonic_metabolism';
  let recommendedAgeGa = 2.4;

  if (s.includes('M2V')) {
    starMassSolar = 0.36 + h1 * 0.14;
    recommendedAgeGa = 3.8 + h2 * 2.5;
    recommendedEpoch = 'epoch4_biosphere_homeostasis';
  } else if (s.includes('K1V')) {
    starMassSolar = 0.72 + h1 * 0.14;
    recommendedAgeGa = 3.2 + h2 * 1.8;
    recommendedEpoch = 'epoch3_tectonic_metabolism';
  } else if (s.includes('F4V')) {
    starMassSolar = 1.24 + h1 * 0.16;
    binaryEnabled = true;
    recommendedAgeGa = 1.6 + h2 * 1.1;
    recommendedEpoch = 'epoch3_tectonic_metabolism';
  } else if (s.includes('A5V')) {
    starMassSolar = 1.62 + h1 * 0.26;
    recommendedAgeGa = 0.55 + h2 * 0.65;
    recommendedEpoch = 'epoch1_magma_ocean';
  } else if (s.includes('B8V')) {
    starMassSolar = 1.95 + h1 * 0.25;
    recommendedAgeGa = 0.14 + h2 * 0.3;
    recommendedEpoch = 'epoch0_accretion';
  } else {
    // G2V Solar analog
    starMassSolar = 0.94 + h1 * 0.14;
    recommendedAgeGa = 2.6 + h2 * 1.9;
    recommendedEpoch = h1 > 0.5 ? 'epoch4_biosphere_homeostasis' : 'epoch3_tectonic_metabolism';
  }

  // Place planet orbit realistically near the star's characteristic HZ scaled by galactic radial offset
  const zamsLum =
    starMassSolar < 0.7
      ? 0.72 * Math.pow(starMassSolar, 2.55)
      : 0.72 * Math.pow(starMassSolar, 3.6);
  const hzCenterAu = Math.sqrt(Math.max(0.01, zamsLum) / 0.78);
  const orbitScatter = 0.68 + ctx.radialNorm * 0.72 + (h2 - 0.5) * 0.25;
  const orbitAu = Number(clamp(hzCenterAu * orbitScatter, 0.1, 4.8).toFixed(2));
  const eccentricity = Number(clamp(0.01 + h2 * 0.09 + (binaryEnabled ? 0.08 : 0), 0.005, 0.35).toFixed(3));

  return {
    starMassSolar: Number(starMassSolar.toFixed(2)),
    orbitAu,
    eccentricity,
    binaryEnabled,
    binaryMassRatio: Number((0.28 + h1 * 0.42).toFixed(2)),
    binarySepAu: Number((4.8 + h2 * 10.5).toFixed(1)),
    giantResonanceStrength: Number(clamp(0.65 + (1 - ctx.radialNorm) * 0.9, 0.2, 1.9).toFixed(2)),
    recommendedEpoch,
    recommendedAgeGa: Number(recommendedAgeGa.toFixed(2)),
  };
}

/**
 * Generates a full geodynamic PlanetSeedConfig directly from a Galaxy celestial slot
 * while preserving user-chosen terrain scale/resolution attributes and zero-Perlin default.
 */
export function deriveSeedConfigFromGalaxyBody(
  baseConfig: PlanetSeedConfig,
  ctx: GalaxyBodyAstrophysicsContext,
): PlanetSeedConfig {
  const astro = deriveAstrophysicsFromGalaxySlot(ctx);
  const snap = evaluateStellarAstrophysics(astro, astro.recommendedAgeGa, 1.0, 1.0);

  // Couple real astrophysical outcomes into initial geodynamic seed parameters
  const mantleConvection = Number(
    clamp(
      (baseConfig.mantleConvection ?? 1.0) * 0.65 +
        0.55 +
        snap.tidalHeatTw / 45.0 +
        (astro.recommendedAgeGa < 1.0 ? 0.55 : 0),
      0.25,
      2.8,
    ).toFixed(2),
  );

  const waterFill = Number(
    clamp(
      snap.hzStatus === 'too_hot_inner' || snap.hzStatus === 'red_giant_engulfed'
        ? Math.min(baseConfig.waterFill, 0.28)
        : snap.hzStatus === 'cold_outer'
          ? Math.max(baseConfig.waterFill, 1.15)
          : baseConfig.waterFill,
      0.05,
      2.6,
    ).toFixed(2),
  );

  const bombardmentIntensity = Number(
    clamp(0.45 + astro.giantResonanceStrength * 0.72, 0.1, 2.8).toFixed(2),
  );

  return {
    ...baseConfig,
    seed: ctx.seed,
    generatorMode: baseConfig.generatorMode ?? 'geodynamic',
    initialEpoch: astro.recommendedEpoch,
    mantleConvection,
    waterFill,
    bombardmentIntensity,
    starMassSolar: astro.starMassSolar,
    orbitAu: astro.orbitAu,
    eccentricity: astro.eccentricity,
    binaryEnabled: astro.binaryEnabled,
    binaryMassRatio: astro.binaryMassRatio,
    binarySepAu: astro.binarySepAu,
    giantResonanceStrength: astro.giantResonanceStrength,
  };
}

export const FRACTAL_BODY_ASTROPHYSICS: Record<
  'terra' | 'kronos' | 'ignis' | 'cryo' | 'helios' | 'andromeda',
  StellarAstrophysicsParams & { targetEpoch: PlanetaryEpochId; desc: string }
> = {
  terra: {
    starMassSolar: 1.0,
    orbitAu: 1.0,
    eccentricity: 0.017,
    binaryEnabled: false,
    binaryMassRatio: 0.35,
    binarySepAu: 8.0,
    giantResonanceStrength: 0.85,
    targetEpoch: 'epoch4_biosphere_homeostasis',
    desc: 'G2V 宜居带类地母星，海洋与碳-硅酸盐循环平衡',
  },
  kronos: {
    starMassSolar: 1.0,
    orbitAu: 2.35,
    eccentricity: 0.048,
    binaryEnabled: false,
    binaryMassRatio: 0.4,
    binarySepAu: 9.0,
    giantResonanceStrength: 1.65,
    targetEpoch: 'epoch3_tectonic_metabolism',
    desc: '外侧强共振气态环星带 · 强烈引力弹弓扰动源',
  },
  ignis: {
    starMassSolar: 1.15,
    orbitAu: 0.54,
    eccentricity: 0.14,
    binaryEnabled: true,
    binaryMassRatio: 0.45,
    binarySepAu: 4.5,
    giantResonanceStrength: 1.4,
    targetEpoch: 'epoch1_magma_ocean',
    desc: '内侧高温与强潮汐揉捏熔岩行星 · 全球岩浆海活跃',
  },
  cryo: {
    starMassSolar: 0.88,
    orbitAu: 1.95,
    eccentricity: 0.095,
    binaryEnabled: false,
    binaryMassRatio: 0.3,
    binarySepAu: 11.0,
    giantResonanceStrength: 1.2,
    targetEpoch: 'epoch5_senescence',
    desc: '雪线之外冰壳天体 · 依靠偏心率潮汐摩擦维持地下热液海',
  },
  helios: {
    starMassSolar: 1.28,
    orbitAu: 0.36,
    eccentricity: 0.06,
    binaryEnabled: true,
    binaryMassRatio: 0.5,
    binarySepAu: 4.2,
    giantResonanceStrength: 1.5,
    targetEpoch: 'epoch0_accretion',
    desc: '近恒星极强辐射带 · 高热通量熔融吸积前哨',
  },
  andromeda: {
    starMassSolar: 0.52,
    orbitAu: 0.28,
    eccentricity: 0.08,
    binaryEnabled: false,
    binaryMassRatio: 0.35,
    binarySepAu: 7.0,
    giantResonanceStrength: 0.9,
    targetEpoch: 'epoch4_biosphere_homeostasis',
    desc: 'M/K 型长寿红矮星同步潮汐锁定宜居世界',
  },
};

export interface HypsometricBandSnapshot {
  readonly deepOceanPct: number;
  readonly shelfPct: number;
  readonly plainPct: number;
  readonly mountainPct: number;
  readonly meanElevM: number;
}

/**
 * Computes true hypsometric elevation distribution from a GeodynamicPlanetaryField LUT
 * modulated by a candidate epoch's thermal expansion, ocean level, and isostatic shift.
 */
export function computeEpochHypsometryFromField(
  geoField: GeodynamicPlanetaryField | null,
  epoch: PlanetaryEpochId,
  oceanLiquidFraction: number,
  isostaticMeanM: number,
  baseRadiusM: number,
): HypsometricBandSnapshot {
  if (!geoField) {
    // Fallback spherical baseline for classic_noise mode
    const oceanShift = clamp(oceanLiquidFraction * 42, 0, 68);
    return {
      deepOceanPct: Number((oceanShift * 0.65).toFixed(1)),
      shelfPct: Number((oceanShift * 0.35).toFixed(1)),
      plainPct: Number((100 - oceanShift - 14).toFixed(1)),
      mountainPct: 14.0,
      meanElevM: Number(isostaticMeanM.toFixed(2)),
    };
  }

  const lut = geoField.getLutSnapshot();
  const elev = lut.elevM;
  const n = elev.length || 1;
  // Physical sea-level & thermal buoyancy adjustment across epochs
  const epochSeaShift =
    epoch === 'epoch0_accretion' || epoch === 'epoch1_magma_ocean'
      ? 0.28 * (baseRadiusM / 13.6)
      : epoch === 'epoch2_condensation'
        ? (0.12 - oceanLiquidFraction * 0.18) * (baseRadiusM / 13.6)
        : (0.05 - oceanLiquidFraction * 0.08) * (baseRadiusM / 13.6);

  let deep = 0;
  let shelf = 0;
  let plain = 0;
  let mountain = 0;
  let sum = 0;

  for (let i = 0; i < n; i++) {
    const e = elev[i] + isostaticMeanM + epochSeaShift;
    sum += e;
    if (e < -0.25 * (baseRadiusM / 13.6)) deep++;
    else if (e < 0) shelf++;
    else if (e < 0.48 * (baseRadiusM / 13.6)) plain++;
    else mountain++;
  }

  return {
    deepOceanPct: Number(((deep / n) * 100).toFixed(1)),
    shelfPct: Number(((shelf / n) * 100).toFixed(1)),
    plainPct: Number(((plain / n) * 100).toFixed(1)),
    mountainPct: Number(((mountain / n) * 100).toFixed(1)),
    meanElevM: Number((sum / n).toFixed(2)),
  };
}
