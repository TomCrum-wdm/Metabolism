import { PlayerLocomotionMode } from './locomotion';
import { CameraMode } from './webgpuScene';

export interface JoystickStyleProfile {
  variant:
    | 'explorer_ring'
    | 'fps_stance'
    | 'orbit_sphere'
    | 'detail_reticle'
    | 'flight_thruster'
    | 'landing_hud'
    | 'cinema_frame'
    | 'compound_ommatidia';
  shortTag: string;
  axisHint: string;
  shellShapeClass: string;
  borderClass: string;
  bgRgba: string;
  knobClass: string;
  knobShapeClass: string;
  accentHex: string;
  guidePattern: 'compass' | 'cross_wasd' | 'meridian' | 'micro_grid' | 'thruster' | 'radar' | 'cinema';
}

export function resolveJoystickStyleProfile(
  cameraMode: CameraMode,
  locomotionMode: PlayerLocomotionMode,
): JoystickStyleProfile {
  switch (cameraMode) {
    case 'firstPerson':
      return {
        variant: 'fps_stance',
        shortTag: locomotionMode === 'vector_flight' ? '人称飞行' : '地表漫步',
        axisHint: '前后 / 左右',
        shellShapeClass: 'rounded-full',
        borderClass: 'border-emerald-400/65 shadow-[0_0_16px_rgba(52,211,153,0.18)]',
        bgRgba: 'rgba(6, 22, 18, 0.78)',
        knobClass: 'border-emerald-300 bg-emerald-500/45 shadow-[0_0_10px_rgba(52,211,153,0.45)]',
        knobShapeClass: 'rounded-full',
        accentHex: '#34d399',
        guidePattern: 'cross_wasd',
      };
    case 'orbit':
      return {
        variant: 'orbit_sphere',
        shortTag: '高空轨道',
        axisHint: '经度 / 俯仰',
        shellShapeClass: 'rounded-full',
        borderClass: 'border-indigo-400/70 shadow-[0_0_16px_rgba(129,140,248,0.22)]',
        bgRgba: 'rgba(11, 12, 30, 0.8)',
        knobClass: 'border-indigo-300 bg-indigo-500/45 shadow-[0_0_10px_rgba(129,140,248,0.45)]',
        knobShapeClass: 'rounded-full',
        accentHex: '#818cf8',
        guidePattern: 'meridian',
      };
    case 'detail':
      return {
        variant: 'detail_reticle',
        shortTag: '微距精密',
        axisHint: '细步进微调',
        shellShapeClass: 'rounded-xl',
        borderClass: 'border-cyan-400/75 shadow-[0_0_16px_rgba(34,211,238,0.22)]',
        bgRgba: 'rgba(6, 18, 26, 0.82)',
        knobClass: 'border-cyan-200 bg-cyan-500/45 shadow-[0_0_10px_rgba(34,211,238,0.5)]',
        knobShapeClass: 'rounded-md',
        accentHex: '#22d3ee',
        guidePattern: 'micro_grid',
      };
    case 'fps':
      return {
        variant: 'flight_thruster',
        shortTag: '自由飞行',
        axisHint: '推进 / 侧移',
        shellShapeClass: 'rounded-2xl',
        borderClass: 'border-amber-400/70 shadow-[0_0_16px_rgba(251,191,36,0.2)]',
        bgRgba: 'rgba(24, 15, 6, 0.8)',
        knobClass: 'border-amber-300 bg-amber-500/45 shadow-[0_0_10px_rgba(251,191,36,0.45)]',
        knobShapeClass: 'rounded-lg',
        accentHex: '#fbbf24',
        guidePattern: 'thruster',
      };
    case 'landing':
      return {
        variant: 'landing_hud',
        shortTag: '着陆姿控',
        axisHint: '着陆 / 巡航',
        shellShapeClass: 'rounded-full',
        borderClass: 'border-pink-400/70 shadow-[0_0_16px_rgba(244,114,182,0.2)]',
        bgRgba: 'rgba(24, 9, 20, 0.8)',
        knobClass: 'border-pink-300 bg-pink-500/45 shadow-[0_0_10px_rgba(244,114,182,0.45)]',
        knobShapeClass: 'rounded-full',
        accentHex: '#f472b6',
        guidePattern: 'radar',
      };
    case 'perspective':
      return {
        variant: 'cinema_frame',
        shortTag: '广角透视',
        axisHint: '推拉 / 摇移',
        shellShapeClass: 'rounded-lg',
        borderClass: 'border-violet-400/70 shadow-[0_0_16px_rgba(167,139,250,0.2)]',
        bgRgba: 'rgba(15, 10, 28, 0.8)',
        knobClass: 'border-violet-300 bg-violet-500/45 shadow-[0_0_10px_rgba(167,139,250,0.45)]',
        knobShapeClass: 'rounded-sm',
        accentHex: '#a78bfa',
        guidePattern: 'cinema',
      };
    case 'compoundEye':
      return {
        variant: 'compound_ommatidia',
        shortTag: '生物复眼',
        axisHint: '漫游 / 视差',
        shellShapeClass: 'rounded-full',
        borderClass: 'border-amber-400/75 shadow-[0_0_16px_rgba(245,158,11,0.24)]',
        bgRgba: 'rgba(20, 14, 6, 0.82)',
        knobClass: 'border-amber-300 bg-amber-500/45 shadow-[0_0_10px_rgba(245,158,11,0.45)]',
        knobShapeClass: 'rounded-full',
        accentHex: '#f59e0b',
        guidePattern: 'micro_grid',
      };
    case 'explorer':
    default:
      return {
        variant: 'explorer_ring',
        shortTag: locomotionMode === 'xyz_ortho' ? '正交探索' : '环绕探索',
        axisHint: '球面漫游',
        shellShapeClass: 'rounded-full',
        borderClass: 'border-sky-400/55 shadow-[0_0_14px_rgba(56,189,248,0.16)]',
        bgRgba: 'rgba(9, 13, 24, 0.74)',
        knobClass: 'border-sky-300 bg-sky-500/45 shadow-[0_0_10px_rgba(56,189,248,0.42)]',
        knobShapeClass: 'rounded-full',
        accentHex: '#38bdf8',
        guidePattern: 'compass',
      };
  }
}

/**
 * Compute normalized [-1, 1] deflection for a spring-centered tap+drag axis shuttle slider.
 */
export function computeTapDragAxisValue(
  offsetPx: number,
  maxTravelPx: number,
  deadzonePx = 3,
): number {
  const safeMax = Math.max(8, maxTravelPx);
  const abs = Math.abs(offsetPx);
  if (abs <= deadzonePx) return 0;
  const effective = (abs - deadzonePx) / Math.max(1, safeMax - deadzonePx);
  const clamped = Math.min(1, Math.max(0, effective));
  return offsetPx < 0 ? -clamped : clamped;
}

/**
 * Map horizontal drag delta (right = zoom in [-], left = zoom out [+]) to engine zoom delta.
 */
export function computeZoomSliderDelta(dxPx: number, sensitivity = 0.14): number {
  if (!Number.isFinite(dxPx) || dxPx === 0) return 0;
  return -dxPx * sensitivity;
}

export const DETAIL_SENS_MIN = 0.05;
export const DETAIL_SENS_MAX = 3.0;

/**
 * Map detail joystick sensitivity [0.05, 3.0] logarithmically onto [0, 1] slider track
 * so sub-1x micro precision values have fine adjustment travel.
 */
export function sensitivityToNorm(sens: number): number {
  const clamped = Math.min(DETAIL_SENS_MAX, Math.max(DETAIL_SENS_MIN, Number.isFinite(sens) ? sens : 1.0));
  const raw = Math.log(clamped / DETAIL_SENS_MIN) / Math.log(DETAIL_SENS_MAX / DETAIL_SENS_MIN);
  return Math.min(1, Math.max(0, raw));
}

/**
 * Map normalized [0, 1] track position back to detail joystick sensitivity [0.05, 3.0].
 */
export function normToSensitivity(norm: number): number {
  const n = Math.min(1, Math.max(0, Number.isFinite(norm) ? norm : 0.73));
  const val = DETAIL_SENS_MIN * Math.pow(DETAIL_SENS_MAX / DETAIL_SENS_MIN, n);
  return Number(Math.min(DETAIL_SENS_MAX, Math.max(DETAIL_SENS_MIN, val)).toFixed(2));
}

export function stepDetailSensitivity(current: number, direction: -1 | 1): number {
  const safe = Math.min(DETAIL_SENS_MAX, Math.max(DETAIL_SENS_MIN, Number.isFinite(current) ? current : 1.0));
  const step =
    direction < 0
      ? safe <= 0.55
        ? 0.05
        : safe <= 1.6
          ? 0.1
          : 0.25
      : safe < 0.5
        ? 0.05
        : safe < 1.5
          ? 0.1
          : 0.25;
  const next = safe + direction * step;
  return Number(Math.min(DETAIL_SENS_MAX, Math.max(DETAIL_SENS_MIN, next)).toFixed(2));
}
