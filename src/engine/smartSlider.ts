// Smart Precision Slider Physics & Multi-Scale Numeric Engine
// Provides 12+ interactive numeric control mechanisms:
//   1. Velocity-adaptive ballistic acceleration
//   2. Orthogonal vertical distance "Microscope Downshift" fine gear
//   3. Post-release exponential inertia momentum coasting
//   4. Zoomable multi-order-of-magnitude continuous number line (Linear / Log / S-Curve)
//   5. 4-Mode magnetic quantization (Free / Integer ℤ / Fixed Detents / 1-2-5 Engineering Grid)
//   6. 5-Tier Slider Speed Multiplier (0.05× .. 20×) + global preference store
//   7. Spring-loaded hold-to-accelerate shuttle
//   8. Rotary multi-turn Vernier micrometer dial (radius-weighted angular sensitivity)
//   9. 2D Orthogonal Coarse-X × Fine-Y Micro-Pad
//  10. Safe mathematical expression & SI-prefix evaluator (no eval)
//  11. Per-magnitude / decade place stepper + A/B anchor history trail
//  12. Harmonic LFO automatic sweep waveform generator

export type SliderSpeedPreset = 'micro' | 'fine' | 'normal' | 'fast' | 'cosmic';
export type SliderSnapMode = 'free' | 'integer' | 'detents' | '125';
export type SliderCurveMode = 'linear' | 'log' | 'scurve';
export type LfoWaveform = 'sine' | 'triangle' | 'pulse';
export type SliderPanelMode = 'workbench' | 'transparent';

export interface SliderPresetAnchor {
  readonly label?: string;
  readonly value: number;
}

export interface GlobalSliderPreferences {
  defaultSpeedPreset: SliderSpeedPreset;
  defaultSnapMode: SliderSnapMode;
  defaultPanelMode: SliderPanelMode;
  adaptiveAccelEnabled: boolean;
  accelSensitivity: number; // 0.4 .. 2.5
  verticalFineGearEnabled: boolean;
  inertiaEnabled: boolean;
  wheelNudgeEnabled: boolean;
}

export const SLIDER_SPEED_TABLE: Record<
  SliderSpeedPreset,
  { mult: number; label: string; shortLabel: string }
> = {
  micro: { mult: 0.05, label: '0.05× 微米极细', shortLabel: '0.05×' },
  fine: { mult: 0.25, label: '0.25× 精密', shortLabel: '0.25×' },
  normal: { mult: 1.0, label: '1× 标准', shortLabel: '1×' },
  fast: { mult: 4.0, label: '4× 疾速', shortLabel: '4×' },
  cosmic: { mult: 20.0, label: '20× 宇观跨度', shortLabel: '20×' },
};

export const SLIDER_SNAP_LABELS: Record<SliderSnapMode, { label: string; badge: string }> = {
  free: { label: '自由连续', badge: 'ℝ' },
  integer: { label: '整数锁定', badge: 'ℤ' },
  detents: { label: '固定锚点', badge: '⚓' },
  '125': { label: '1-2-5工程格', badge: '125' },
};

export const SLIDER_CURVE_LABELS: Record<SliderCurveMode, string> = {
  linear: '线性',
  log: '对数',
  scurve: 'S型精调',
};

export const DEFAULT_GLOBAL_SLIDER_PREFS: GlobalSliderPreferences = {
  defaultSpeedPreset: 'normal',
  defaultSnapMode: 'free',
  defaultPanelMode: 'workbench',
  adaptiveAccelEnabled: true,
  accelSensitivity: 1.2,
  verticalFineGearEnabled: true,
  inertiaEnabled: true,
  wheelNudgeEnabled: true,
};

const STORAGE_KEY = 'terrasphere_smart_slider_prefs_v1';

let globalPrefs: GlobalSliderPreferences = (() => {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GlobalSliderPreferences>;
        return {
          defaultSpeedPreset:
            parsed.defaultSpeedPreset && parsed.defaultSpeedPreset in SLIDER_SPEED_TABLE
              ? parsed.defaultSpeedPreset
              : DEFAULT_GLOBAL_SLIDER_PREFS.defaultSpeedPreset,
          defaultSnapMode:
            parsed.defaultSnapMode && parsed.defaultSnapMode in SLIDER_SNAP_LABELS
              ? parsed.defaultSnapMode
              : DEFAULT_GLOBAL_SLIDER_PREFS.defaultSnapMode,
          defaultPanelMode:
            parsed.defaultPanelMode === 'transparent' || parsed.defaultPanelMode === 'workbench'
              ? parsed.defaultPanelMode
              : DEFAULT_GLOBAL_SLIDER_PREFS.defaultPanelMode,
          adaptiveAccelEnabled:
            typeof parsed.adaptiveAccelEnabled === 'boolean'
              ? parsed.adaptiveAccelEnabled
              : DEFAULT_GLOBAL_SLIDER_PREFS.adaptiveAccelEnabled,
          accelSensitivity:
            typeof parsed.accelSensitivity === 'number' && Number.isFinite(parsed.accelSensitivity)
              ? Math.max(0.4, Math.min(2.5, parsed.accelSensitivity))
              : DEFAULT_GLOBAL_SLIDER_PREFS.accelSensitivity,
          verticalFineGearEnabled:
            typeof parsed.verticalFineGearEnabled === 'boolean'
              ? parsed.verticalFineGearEnabled
              : DEFAULT_GLOBAL_SLIDER_PREFS.verticalFineGearEnabled,
          inertiaEnabled:
            typeof parsed.inertiaEnabled === 'boolean'
              ? parsed.inertiaEnabled
              : DEFAULT_GLOBAL_SLIDER_PREFS.inertiaEnabled,
          wheelNudgeEnabled:
            typeof parsed.wheelNudgeEnabled === 'boolean'
              ? parsed.wheelNudgeEnabled
              : DEFAULT_GLOBAL_SLIDER_PREFS.wheelNudgeEnabled,
        };
      }
    }
  } catch {
    // Ignore storage read failures
  }
  return { ...DEFAULT_GLOBAL_SLIDER_PREFS };
})();

const prefListeners = new Set<() => void>();

export function getGlobalSliderPrefs(): GlobalSliderPreferences {
  return globalPrefs;
}

export function updateGlobalSliderPrefs(partial: Partial<GlobalSliderPreferences>): void {
  globalPrefs = { ...globalPrefs, ...partial };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(globalPrefs));
    }
  } catch {
    // Ignore storage write failures
  }
  for (const fn of prefListeners) {
    fn();
  }
}

export function subscribeGlobalSliderPrefs(listener: () => void): () => void {
  prefListeners.add(listener);
  return () => {
    prefListeners.delete(listener);
  };
}

let mobileUiActive = false;
const mobileUiListeners = new Set<() => void>();

export function setMobileUiActive(active: boolean): void {
  if (mobileUiActive === active) return;
  mobileUiActive = active;
  for (const fn of mobileUiListeners) {
    fn();
  }
}

export function isMobileUiActive(): boolean {
  return mobileUiActive;
}

export function subscribeMobileUiActive(listener: () => void): () => void {
  mobileUiListeners.add(listener);
  return () => {
    mobileUiListeners.delete(listener);
  };
}

/**
 * Determines whether a slider/numeric field should suppress OS virtual keyboard popup (IME)
 * unless the user explicitly clicked the Unlock button.
 */
export function shouldLockNumericKeyboard(
  isMobileMode: boolean,
  requireUnlockOverride: boolean | undefined,
  userUnlocked: boolean,
): boolean {
  const requiresUnlock = requireUnlockOverride ?? isMobileMode;
  return requiresUnlock && !userUnlocked;
}

/**
 * Resolves effective icon-only mode: defaults to true automatically in Mobile Mode
 * unless the user explicitly toggled it during the mobile session.
 */
export function resolveEffectiveIconOnlyMode(
  isMobileMode: boolean,
  desktopIconOnly: boolean,
  mobileOverride: boolean | null,
): boolean {
  if (isMobileMode) {
    return mobileOverride ?? true;
  }
  return desktopIconOnly;
}

export function clampNum(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Formats scientific/engineering numbers concisely for ruler ticks & CAD badges.
 */
export function formatCompactSmartNumber(v: number, integer = false): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) < 1e-12) return '0';
  if (integer) return String(Math.round(v));
  const abs = Math.abs(v);
  if (abs >= 1e6 || abs < 1e-3) {
    return v
      .toExponential(2)
      .replace(/(\.\d*?[1-9])0+e/, '$1e')
      .replace(/\.0+e/, 'e')
      .replace('e+', 'e');
  }
  if (abs >= 100) return String(Number(v.toFixed(1)));
  if (abs >= 1) return String(Number(v.toPrecision(4)));
  return String(Number(v.toPrecision(3)));
}

/**
 * High-precision numeric readout for the Transparent Live-Preview Overlay HUD (up to 7 sig digits).
 */
export function formatPrecisionSmartNumber(v: number, integer = false): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) < 1e-12) return '0';
  if (integer) return String(Math.round(v));
  const abs = Math.abs(v);
  if (abs >= 1e7 || abs < 1e-4) {
    return v
      .toExponential(5)
      .replace(/(\.\d*?[1-9])0+e/, '$1e')
      .replace(/\.0+e/, 'e')
      .replace('e+', 'e');
  }
  if (abs >= 1000) return String(Number(v.toFixed(2)));
  return String(Number(v.toPrecision(7)));
}

/**
 * Formats signed numeric + percentage delta from opening baseline for live preview telemetry.
 */
export function formatSliderDeltaReadout(cur: number, base: number, integer = false): string {
  const diff = cur - base;
  if (!Number.isFinite(diff) || Math.abs(diff) <= Math.max(1e-12, Math.abs(base) * 1e-9)) {
    return 'Δ 0';
  }
  const sign = diff > 0 ? '+' : '-';
  const mag = formatPrecisionSmartNumber(Math.abs(diff), integer);
  if (Math.abs(base) > 1e-9) {
    const pct = (diff / Math.abs(base)) * 100;
    const pctStr =
      Math.abs(pct) >= 100
        ? `${pct > 0 ? '+' : ''}${pct.toFixed(0)}%`
        : `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
    return `Δ ${sign}${mag} (${pctStr})`;
  }
  return `Δ ${sign}${mag}`;
}

/**
 * Maps domain value -> normalized [0..1] slider track coordinate using Linear, Log, or S-Curve projection.
 */
export function valueToSliderNorm(
  val: number,
  winMin: number,
  winMax: number,
  curve: SliderCurveMode,
): number {
  const lo = Math.min(winMin, winMax);
  const hi = Math.max(winMin, winMax);
  if (hi - lo <= 1e-18) return 0.5;
  const clamped = clampNum(val, lo, hi);

  if (curve === 'log' && lo > 0 && hi > lo) {
    const lnLo = Math.log(lo);
    const lnHi = Math.log(hi);
    return clampNum((Math.log(clamped) - lnLo) / (lnHi - lnLo || 1), 0, 1);
  }

  const u = clampNum((clamped - lo) / (hi - lo), 0, 1);
  if (curve === 'scurve') {
    // Inverse of centered cubic S-warp: compress outer wings slightly & stretch middle
    const s = (u - 0.5) * 2.0; // [-1..1]
    const sign = s < 0 ? -1 : 1;
    const mag = Math.pow(Math.abs(s), 1 / 2.15);
    return clampNum(0.5 + sign * mag * 0.5, 0, 1);
  }

  return u;
}

/**
 * Maps normalized [0..1] slider track coordinate -> domain value under Linear, Log, or S-Curve projection.
 */
export function sliderNormToValue(
  norm: number,
  winMin: number,
  winMax: number,
  curve: SliderCurveMode,
): number {
  const t = clampNum(norm, 0, 1);
  const lo = Math.min(winMin, winMax);
  const hi = Math.max(winMin, winMax);
  if (hi - lo <= 1e-18) return lo;

  if (curve === 'log' && lo > 0 && hi > lo) {
    const lnLo = Math.log(lo);
    const lnHi = Math.log(hi);
    return Math.exp(lnLo + t * (lnHi - lnLo));
  }

  if (curve === 'scurve') {
    // Smooth power S-curve giving 3x fine resolution near midpoint t = 0.5
    const s = (t - 0.5) * 2.0; // [-1..1]
    const sign = s < 0 ? -1 : 1;
    const warped = 0.5 + sign * Math.pow(Math.abs(s), 2.15) * 0.5;
    return lo + clampNum(warped, 0, 1) * (hi - lo);
  }

  return lo + t * (hi - lo);
}

export interface AdaptiveDragInput {
  currentNorm: number;
  dxPx: number;
  dyPx: number;
  trackWidthPx: number;
  dtSec: number;
  speedMult: number;
  adaptiveAccel: boolean;
  accelSensitivity: number;
  verticalFineGear: boolean;
}

export interface AdaptiveDragResult {
  nextNorm: number;
  effectiveGain: number;
  velocityPxPerSec: number;
  gearTag: string;
}

/**
 * Innovation 1 & 2: Adaptive pointer velocity acceleration + orthogonal vertical "Microscope Downshift".
 * Slow careful movement or pulling the finger/cursor vertically off-axis reduces sensitivity cleanly down to 0.02×;
 * rapid horizontal flicks boost travel nonlinearly up to 6.5× for sweeping huge multi-order ranges effortlessly.
 */
export function computeAdaptiveDragStep(input: AdaptiveDragInput): AdaptiveDragResult {
  const safeWidth = Math.max(24, input.trackWidthPx);
  const safeDt = Math.max(0.004, Math.min(0.12, input.dtSec));
  const velocityPxPerSec = Math.abs(input.dxPx) / safeDt;

  let accelFactor = 1.0;
  if (input.adaptiveAccel) {
    if (velocityPxPerSec < 48) {
      // Micro-stabilization damping when dragging slowly
      const u = velocityPxPerSec / 48;
      accelFactor = 0.36 + 0.64 * u;
    } else if (velocityPxPerSec > 260) {
      // Ballistic acceleration when flicking rapidly
      const excess = (velocityPxPerSec - 260) / 360;
      accelFactor = Math.min(6.5, 1.0 + Math.pow(excess, 1.28) * input.accelSensitivity);
    }
  }

  let verticalFactor = 1.0;
  if (input.verticalFineGear) {
    const offAxisPx = Math.max(0, Math.abs(input.dyPx) - 14);
    verticalFactor = Math.max(0.02, 1.0 / (1.0 + Math.pow(offAxisPx / 26, 1.65)));
  }

  const effectiveGain = Math.max(0.004, input.speedMult * accelFactor * verticalFactor);
  const deltaNorm = (input.dxPx / safeWidth) * effectiveGain;
  const nextNorm = clampNum(input.currentNorm + deltaNorm, 0, 1);

  let gearTag = `${Number(effectiveGain.toFixed(2))}×`;
  if (verticalFactor < 0.45) {
    gearTag = `显微 ${Number(effectiveGain.toFixed(3))}×`;
  } else if (accelFactor > 1.35) {
    gearTag = `加速 ${Number(effectiveGain.toFixed(1))}×`;
  } else if (accelFactor < 0.72) {
    gearTag = `精调 ${Number(effectiveGain.toFixed(2))}×`;
  }

  return {
    nextNorm,
    effectiveGain,
    velocityPxPerSec,
    gearTag,
  };
}

/**
 * Innovation 3: Post-release exponential inertia coasting step.
 */
export function stepInertiaMomentum(
  currentNorm: number,
  velocityNormPerSec: number,
  dtSec: number,
  dampingRate = 6.2,
): { nextNorm: number; nextVelocity: number; active: boolean } {
  const safeDt = Math.max(0.001, Math.min(0.05, dtSec));
  const decay = Math.exp(-dampingRate * safeDt);
  const nextVelocity = velocityNormPerSec * decay;
  const nextNorm = clampNum(currentNorm + nextVelocity * safeDt, 0, 1);
  const hitWall = nextNorm <= 0 || nextNorm >= 1;
  const active = !hitWall && Math.abs(nextVelocity) > 0.012;
  return {
    nextNorm,
    nextVelocity: active ? nextVelocity : 0,
    active,
  };
}

/**
 * Innovation 4: Synthesizes smart canonical fixed anchor presets across any numeric range.
 */
export function generateSmartFixedDetents(
  minVal: number,
  maxVal: number,
  curve: SliderCurveMode,
  integer: boolean,
  customPresets?: ReadonlyArray<SliderPresetAnchor>,
): SliderPresetAnchor[] {
  const anchors: SliderPresetAnchor[] = [];
  const seen = new Set<string>();
  const addAnchor = (value: number, label?: string) => {
    if (!Number.isFinite(value)) return;
    if (value < minVal - 1e-12 || value > maxVal + 1e-12) return;
    const v = integer ? Math.round(value) : Number(value.toPrecision(5));
    const key = v.toExponential(4);
    if (seen.has(key)) return;
    seen.add(key);
    anchors.push({ value: v, label: label ?? formatCompactSmartNumber(v, integer) });
  };

  if (customPresets) {
    for (const p of customPresets) {
      addAnchor(p.value, p.label);
    }
  }

  const ratio = minVal > 0 ? maxVal / minVal : 1;
  if (curve === 'log' && minVal > 0 && ratio >= 50) {
    const expMin = Math.ceil(Math.log10(minVal));
    const expMax = Math.floor(Math.log10(maxVal));
    const spanExp = Math.max(1, expMax - expMin);
    const stride = spanExp > 7 ? Math.ceil(spanExp / 6) : 1;
    addAnchor(minVal);
    for (let e = expMin; e <= expMax; e += stride) {
      addAnchor(Math.pow(10, e));
    }
    if (minVal <= 1 && maxVal >= 1) addAnchor(1);
    if (minVal <= 0.35 && maxVal >= 0.35 && maxVal >= 1e4) addAnchor(0.35);
    addAnchor(maxVal);
  } else {
    addAnchor(minVal);
    if (minVal < 0 && maxVal > 0) addAnchor(0, '0');
    if (minVal < 1 && maxVal > 1 && maxVal - minVal >= 2) addAnchor(1, '1');
    const fracs = [0.25, 0.5, 0.75];
    for (const f of fracs) {
      const raw = minVal + (maxVal - minVal) * f;
      addAnchor(integer ? Math.round(raw) : Number(raw.toPrecision(3)));
    }
    addAnchor(maxVal);
  }

  anchors.sort((a, b) => a.value - b.value);
  return anchors.slice(0, 9);
}

/**
 * Quantizes a raw value using the selected Snap Mode: Free ℝ, Integer ℤ, Fixed Detents ⚓, or 1-2-5 Engineering Grid.
 */
export function applySliderSnap(
  rawVal: number,
  snapMode: SliderSnapMode,
  opts: {
    winMin: number;
    winMax: number;
    curve: SliderCurveMode;
    step?: number;
    integer?: boolean;
    minValid?: number;
    maxValid?: number;
    detents?: ReadonlyArray<SliderPresetAnchor>;
  },
): number {
  let out = rawVal;
  const effMode: SliderSnapMode = opts.integer && snapMode === 'free' ? 'integer' : snapMode;

  if (effMode === 'integer') {
    const intStep = opts.step && opts.step >= 1 ? Math.round(opts.step) : 1;
    out = Math.round(rawVal / intStep) * intStep;
  } else if (effMode === '125') {
    if (Math.abs(rawVal) < 1e-12) {
      out = 0;
    } else {
      const sign = rawVal < 0 ? -1 : 1;
      const absV = Math.abs(rawVal);
      const exp = Math.floor(Math.log10(absV));
      const base = Math.pow(10, exp);
      const norm = absV / base; // [1..10)
      const candidates = [1, 2, 5, 10];
      let best = 1;
      let bestDist = Infinity;
      for (const c of candidates) {
        const d = Math.abs(Math.log(norm) - Math.log(c));
        if (d < bestDist) {
          bestDist = d;
          best = c;
        }
      }
      out = sign * Number((best * base).toPrecision(4));
    }
  } else if (effMode === 'detents' && opts.detents && opts.detents.length > 0) {
    const rawNorm = valueToSliderNorm(rawVal, opts.winMin, opts.winMax, opts.curve);
    let nearest = opts.detents[0].value;
    let bestNormDist = Infinity;
    for (const d of opts.detents) {
      const dNorm = valueToSliderNorm(d.value, opts.winMin, opts.winMax, opts.curve);
      const dist = Math.abs(rawNorm - dNorm);
      if (dist < bestNormDist) {
        bestNormDist = dist;
        nearest = d.value;
      }
    }
    // Strong magnetic lock: always snap to nearest fixed anchor when 'detents' mode is selected
    out = nearest;
  } else {
    out = opts.integer ? Math.round(rawVal) : Number(rawVal.toPrecision(6));
  }

  if (opts.minValid !== undefined && out < opts.minValid) out = opts.minValid;
  if (opts.maxValid !== undefined && out > opts.maxValid) out = opts.maxValid;
  return out;
}

export interface RulerTick {
  readonly value: number;
  readonly norm: number;
  readonly label: string;
  readonly major: boolean;
}

/**
 * Generates clean major & minor ruler ticks for the Zoomable Number Line across linear or log scales.
 */
export function generateZoomableRulerTicks(
  winMin: number,
  winMax: number,
  curve: SliderCurveMode,
  integer = false,
): RulerTick[] {
  const ticks: RulerTick[] = [];
  const lo = Math.min(winMin, winMax);
  const hi = Math.max(winMin, winMax);
  if (hi - lo <= 1e-18) return ticks;

  if (curve === 'log' && lo > 0 && hi / lo >= 8) {
    const eMin = Math.floor(Math.log10(lo));
    const eMax = Math.ceil(Math.log10(hi));
    const span = Math.max(1, eMax - eMin);
    const labelStride = span > 8 ? 2 : 1;
    for (let e = eMin; e <= eMax; e++) {
      const powVal = Math.pow(10, e);
      if (powVal >= lo * 0.999 && powVal <= hi * 1.001) {
        ticks.push({
          value: powVal,
          norm: valueToSliderNorm(powVal, lo, hi, curve),
          label: e % labelStride === 0 ? formatCompactSmartNumber(powVal, integer) : '',
          major: true,
        });
      }
      if (span <= 5) {
        for (const sub of [2, 5]) {
          const sv = sub * powVal;
          if (sv > lo && sv < hi) {
            ticks.push({
              value: sv,
              norm: valueToSliderNorm(sv, lo, hi, curve),
              label: '',
              major: false,
            });
          }
        }
      }
    }
    return ticks;
  }

  const majorCount = 4;
  const minorPerMajor = 4;
  const totalSub = majorCount * minorPerMajor;
  for (let i = 0; i <= totalSub; i++) {
    const frac = i / totalSub;
    const rawVal = lo + (hi - lo) * frac;
    const v = integer ? Math.round(rawVal) : rawVal;
    const norm = valueToSliderNorm(v, lo, hi, curve);
    const isMajor = i % minorPerMajor === 0;
    ticks.push({
      value: v,
      norm,
      label: isMajor ? formatCompactSmartNumber(v, integer) : '',
      major: isMajor,
    });
  }
  return ticks;
}

/**
 * Innovation 5: Zoomable Number Line Window Calculator.
 * Magnifies (`zoomFactor < 1`) or expands (`zoomFactor > 1`) the interactive track around `centerVal`.
 */
export function computeZoomedWindow(
  centerVal: number,
  fullMin: number,
  fullMax: number,
  curMin: number,
  curMax: number,
  zoomFactor: number,
  curve: SliderCurveMode,
): { winMin: number; winMax: number } {
  if (curve === 'log' && fullMin > 0 && fullMax > fullMin) {
    const lnFullMin = Math.log(fullMin);
    const lnFullMax = Math.log(fullMax);
    const lnCurSpan = Math.max(0.08, Math.log(Math.max(curMin, fullMin)) === Math.log(Math.min(curMax, fullMax))
      ? lnFullMax - lnFullMin
      : Math.log(curMax) - Math.log(curMin));
    const fullSpan = lnFullMax - lnFullMin;
    const nextSpan = clampNum(lnCurSpan * zoomFactor, Math.min(0.08, fullSpan), fullSpan);
    const lnC = Math.log(clampNum(centerVal, fullMin, fullMax));
    let lnLo = lnC - nextSpan * 0.5;
    let lnHi = lnC + nextSpan * 0.5;
    if (lnLo < lnFullMin) {
      lnHi += lnFullMin - lnLo;
      lnLo = lnFullMin;
    }
    if (lnHi > lnFullMax) {
      lnLo -= lnHi - lnFullMax;
      lnHi = lnFullMax;
    }
    return {
      winMin: Math.exp(Math.max(lnFullMin, lnLo)),
      winMax: Math.exp(Math.min(lnFullMax, lnHi)),
    };
  }

  const fullSpan = Math.max(1e-9, fullMax - fullMin);
  const curSpan = Math.max(1e-9, curMax - curMin);
  const nextSpan = clampNum(curSpan * zoomFactor, fullSpan * 1e-4, fullSpan);
  const c = clampNum(centerVal, fullMin, fullMax);
  let lo = c - nextSpan * 0.5;
  let hi = c + nextSpan * 0.5;
  if (lo < fullMin) {
    hi += fullMin - lo;
    lo = fullMin;
  }
  if (hi > fullMax) {
    lo -= hi - fullMax;
    hi = fullMax;
  }
  return {
    winMin: Math.max(fullMin, lo),
    winMax: Math.min(fullMax, hi),
  };
}

/**
 * Innovation 6: Safe recursive-descent math expression & SI-prefix evaluator (no eval / Function).
 * Supports:
 *   - Arithmetic: + - * / ^ ()
 *   - Relative edits: *2, /2, +25%, -10%, +1.5
 *   - Scientific notation: 1e-7, 2.5e6
 *   - SI suffixes: 5k -> 5000, 2M -> 2e6, 1G -> 1e9, 40m -> 0.04, 250u -> 2.5e-4, 5n -> 5e-9
 *   - Constants & functions: pi, tau, e, sqrt(), abs(), sin(), cos(), tan(), log(), ln(), exp(), round()
 */
export function evaluateSmartMathInput(
  rawText: string,
  currentVal: number,
  opts?: { integer?: boolean; minValid?: number; maxValid?: number },
): number | null {
  const s = rawText.trim().replace(/,/g, '').replace(/×/g, '*').replace(/÷/g, '/').replace(/μ/g, 'u');
  if (!s) return null;

  // Reject incomplete trailing tokens while editing
  if (/[eE][+-]?$/.test(s)) return null;

  let expr = s;
  // Relative prefix operators on existing value
  if (/^[*/^]/.test(expr)) {
    expr = `${currentVal}${expr}`;
  } else if (/^[+-]\d+(?:\.\d+)?%$/.test(expr)) {
    const pct = Number(expr.slice(0, -1)) / 100;
    expr = `${currentVal}*(1+(${pct}))`;
  } else if (/^\d+(?:\.\d+)?%$/.test(expr)) {
    const pct = Number(expr.slice(0, -1)) / 100;
    expr = `${pct}`;
  }

  // Expand SI suffixes attached directly to numeric literals (avoid scientific 'e')
  const expanded = expr.replace(
    /(\d+(?:\.\d+)?)([kMGmun])(?![a-zA-Z0-9_])/g,
    (_m, num: string, suffix: string) => {
      const mul =
        suffix === 'k'
          ? 1e3
          : suffix === 'M'
            ? 1e6
            : suffix === 'G'
              ? 1e9
              : suffix === 'm'
                ? 1e-3
                : suffix === 'u'
                  ? 1e-6
                  : 1e-9;
      return `(${num}*${mul})`;
    },
  );

  // Tokenize
  type Tok =
    | { type: 'num'; val: number }
    | { type: 'id'; val: string }
    | { type: 'op'; val: string };
  const tokens: Tok[] = [];
  let i = 0;
  while (i < expanded.length) {
    const ch = expanded[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/[0-9.]/.test(ch)) {
      const sub = expanded.slice(i);
      const match = sub.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/);
      if (!match) return null;
      const v = Number(match[0]);
      if (!Number.isFinite(v)) return null;
      tokens.push({ type: 'num', val: v });
      i += match[0].length;
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      const match = expanded.slice(i).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
      if (!match) return null;
      tokens.push({ type: 'id', val: match[0].toLowerCase() });
      i += match[0].length;
      continue;
    }
    if ('+-*/^()%'.includes(ch)) {
      tokens.push({ type: 'op', val: ch });
      i++;
      continue;
    }
    return null;
  }

  if (tokens.length === 0) return null;

  let pos = 0;
  const peek = (): Tok | undefined => tokens[pos];
  const consume = (): Tok | undefined => tokens[pos++];

  const parseExpr = (): number | null => {
    let left = parseTerm();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek()?.val === '+' || peek()?.val === '-')) {
      const op = consume()!.val;
      const right = parseTerm();
      if (right === null) return null;
      left = op === '+' ? left + right : left - right;
    }
    return left;
  };

  const parseTerm = (): number | null => {
    let left = parsePower();
    if (left === null) return null;
    while (peek()?.type === 'op' && (peek()?.val === '*' || peek()?.val === '/')) {
      const op = consume()!.val;
      const right = parsePower();
      if (right === null) return null;
      if (op === '/') {
        if (Math.abs(right) < 1e-18) return null;
        left /= right;
      } else {
        left *= right;
      }
    }
    return left;
  };

  const parsePower = (): number | null => {
    const base = parseUnary();
    if (base === null) return null;
    if (peek()?.type === 'op' && peek()?.val === '^') {
      consume();
      const exp = parsePower();
      if (exp === null) return null;
      return Math.pow(base, exp);
    }
    return base;
  };

  const parseUnary = (): number | null => {
    if (peek()?.type === 'op' && (peek()?.val === '+' || peek()?.val === '-')) {
      const op = consume()!.val;
      const v = parseUnary();
      if (v === null) return null;
      return op === '-' ? -v : v;
    }
    return parsePrimary();
  };

  const parsePrimary = (): number | null => {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      if (peek()?.type === 'op' && peek()?.val === '%') {
        consume();
        return tok.val * 0.01;
      }
      return tok.val;
    }
    if (tok.type === 'op' && tok.val === '(') {
      consume();
      const inner = parseExpr();
      if (inner === null) return null;
      if (peek()?.type !== 'op' || peek()?.val !== ')') return null;
      consume();
      return inner;
    }
    if (tok.type === 'id') {
      consume();
      const name = tok.val;
      if (name === 'pi') return Math.PI;
      if (name === 'tau') return Math.PI * 2;
      if (name === 'e') return Math.E;
      if (name === 'phi') return (1 + Math.sqrt(5)) / 2;

      if (peek()?.type !== 'op' || peek()?.val !== '(') return null;
      consume();
      const arg = parseExpr();
      if (arg === null) return null;
      if (peek()?.type !== 'op' || peek()?.val !== ')') return null;
      consume();

      switch (name) {
        case 'sqrt':
          return arg >= 0 ? Math.sqrt(arg) : null;
        case 'abs':
          return Math.abs(arg);
        case 'sin':
          return Math.sin(arg);
        case 'cos':
          return Math.cos(arg);
        case 'tan':
          return Math.tan(arg);
        case 'log':
        case 'log10':
          return arg > 0 ? Math.log10(arg) : null;
        case 'ln':
          return arg > 0 ? Math.log(arg) : null;
        case 'exp':
          return Math.exp(arg);
        case 'round':
          return Math.round(arg);
        case 'floor':
          return Math.floor(arg);
        case 'ceil':
          return Math.ceil(arg);
        default:
          return null;
      }
    }
    return null;
  };

  const res = parseExpr();
  if (res === null || pos !== tokens.length || !Number.isFinite(res)) return null;

  let out = opts?.integer ? Math.round(res) : res;
  if (opts?.minValid !== undefined && out < opts.minValid) out = opts.minValid;
  if (opts?.maxValid !== undefined && out > opts.maxValid) out = opts.maxValid;
  return out;
}

/**
 * Innovation 7: Spring-loaded Hold / Shuttle acceleration rate calculator.
 * Returns normalized track velocity (fraction of track per second).
 */
export function computeShuttleAccelerationRate(
  deflectionNorm: number, // [-1 .. 1]
  holdDurationSec: number,
  speedMult = 1.0,
): number {
  const mag = clampNum(Math.abs(deflectionNorm), 0, 1);
  if (mag < 0.02) return 0;
  const sign = deflectionNorm < 0 ? -1 : 1;
  const ramp = 0.28 + Math.min(6.5, Math.pow(Math.max(0, holdDurationSec), 1.55) * 1.45);
  return sign * Math.pow(mag, 1.55) * ramp * speedMult;
}

/**
 * Innovation 8: Rotary Multi-Turn Vernier Micrometer angular delta converter.
 * Outer ring rotation acts as ultra-fine micrometer (0.35×), inner ring acts as fast spin (2.2×).
 */
export function stepRotaryVernierAngle(
  deltaRadians: number,
  radiusRatio: number, // [0 .. 1] distance from dial center
  speedMult = 1.0,
): number {
  const rClamped = clampNum(radiusRatio, 0.12, 1.0);
  // Outer rim = precision micrometer; inner zone = coarse sweep
  const radialGain = 2.2 - rClamped * 1.85;
  const turns = deltaRadians / (Math.PI * 2);
  return turns * 0.25 * radialGain * speedMult;
}

/**
 * Innovation 9: Digit / Decade Magnitude Place Stepper.
 */
export function nudgeByMagnitudePlace(
  currentVal: number,
  direction: -1 | 1,
  scaleMode: 'decade' | 'half_double' | 'fine_unit' | 'coarse_unit',
  stepFallback: number,
  opts?: { integer?: boolean; minValid?: number; maxValid?: number },
): number {
  let next = currentVal;
  if (scaleMode === 'decade') {
    if (Math.abs(currentVal) < 1e-12) {
      next = direction > 0 ? Math.max(1e-6, stepFallback) : -Math.max(1e-6, stepFallback);
    } else {
      next = direction > 0 ? currentVal * 10 : currentVal / 10;
    }
  } else if (scaleMode === 'half_double') {
    if (Math.abs(currentVal) < 1e-12) {
      next = direction > 0 ? stepFallback : -stepFallback;
    } else {
      next = direction > 0 ? currentVal * 2 : currentVal * 0.5;
    }
  } else {
    const mult = scaleMode === 'coarse_unit' ? 10 : 1;
    const absV = Math.abs(currentVal);
    const adaptiveUnit =
      absV >= 1e-12
        ? Math.pow(10, Math.floor(Math.log10(absV)) - 1)
        : stepFallback;
    const deltaBase = opts?.integer
      ? Math.max(1, Math.round(stepFallback))
      : Math.max(stepFallback * 0.1, adaptiveUnit);
    next = currentVal + direction * deltaBase * mult;
  }

  next = opts?.integer ? Math.round(next) : Number(next.toPrecision(6));
  if (opts?.minValid !== undefined && next < opts.minValid) next = opts.minValid;
  if (opts?.maxValid !== undefined && next > opts.maxValid) next = opts.maxValid;
  return next;
}

/**
 * Innovation 10: Harmonic LFO waveform evaluator for automatic live parameter sweeps.
 */
export function evaluateLfoWaveform(
  centerVal: number,
  amplitudeSpan: number,
  phaseCycles: number,
  waveform: LfoWaveform,
  minBound: number,
  maxBound: number,
  integer = false,
): number {
  const cyc = ((phaseCycles % 1) + 1) % 1;
  let wave = 0;
  if (waveform === 'sine') {
    wave = Math.sin(cyc * Math.PI * 2);
  } else if (waveform === 'triangle') {
    wave = cyc < 0.25 ? cyc * 4 : cyc < 0.75 ? 2 - cyc * 4 : cyc * 4 - 4;
  } else {
    wave = cyc < 0.5 ? 1 : -1;
  }
  const raw = clampNum(centerVal + wave * amplitudeSpan * 0.5, minBound, maxBound);
  return integer ? Math.round(raw) : Number(raw.toPrecision(5));
}

/**
 * Innovation 11: Circular History Trail helper (deduped recent 6 distinct committed values).
 */
export function pushRecentSliderValue(
  trail: ReadonlyArray<number>,
  val: number,
  limit = 6,
): number[] {
  if (!Number.isFinite(val)) return [...trail];
  const filtered = trail.filter(
    (x) => Math.abs(x - val) > Math.max(1e-12, Math.abs(val) * 1e-4),
  );
  return [val, ...filtered].slice(0, limit);
}
