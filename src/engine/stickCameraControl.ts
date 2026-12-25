/**
 * Unified right-handed dual-stick locomotion & camera rotation math kernel.
 *
 * Canonical stick coordinate convention (single source of truth across
 * physical gamepads, virtual touch joysticks, keyboard WASD, and UI tests):
 *   x in [-1, 1]: -1 = Left, +1 = Right
 *   y in [-1, 1]: -1 = Down / Backward, +1 = Up / Forward
 *   power = hypot(x, y) in [0, 1] (circularly clamped; linear velocity factor)
 *
 * Canonical camera rotation convention:
 *   yawRightRad > 0: ALWAYS turns view RIGHT (clockwise when viewed from +up)
 *   pitchUpRad  > 0: ALWAYS tilts view UP (toward +up sky)
 */

import {
  stepFreeFlightBasis,
  stepSphericalTrackballBasis,
  transportCameraForwardOnSphere,
} from './cameraMath';

export interface Vec3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface StickSample {
  /** Normalized canonical stick X (-1 Left .. +1 Right) */
  x: number;
  /** Normalized canonical stick Y (-1 Down/Back .. +1 Up/Forward) */
  y: number;
  /** Unit direction X (0 when idle) */
  dirX: number;
  /** Unit direction Y (0 when idle) */
  dirY: number;
  /** Circularly clamped stick deflection magnitude in [0, 1] */
  power: number;
  /** True when deflection exceeds deadzone */
  active: boolean;
}

export const IDLE_STICK_SAMPLE: StickSample = {
  x: 0,
  y: 0,
  dirX: 0,
  dirY: 0,
  power: 0,
  active: false,
};

function clampNum(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < lo ? lo : v > hi ? hi : v;
}

/**
 * Normalizes a 2D analog stick vector using a radial deadzone and circular clamp.
 * Guarantees:
 *   - Inside deadzone: exact zero vector and active = false (no drift creep)
 *   - Diagonal full tilt (e.g. 0.85, 0.85): clamped cleanly to power = 1.0
 *   - Linear power-to-output mapping (curveExponent = 1.0 by default) so holding
 *     any angle yields continuous proportional velocity forever.
 */
export function normalizeStickVector(
  rawX: number,
  rawY: number,
  deadzone = 0.12,
  curveExponent = 1.0,
): StickSample {
  const dz = clampNum(deadzone, 0.01, 0.75);
  const exp = clampNum(curveExponent, 0.5, 3.0);
  const sx = Number.isFinite(rawX) ? rawX : 0;
  const sy = Number.isFinite(rawY) ? rawY : 0;
  const unclampedMag = Math.hypot(sx, sy);

  if (unclampedMag <= dz || unclampedMag < 1e-6) {
    return IDLE_STICK_SAMPLE;
  }

  const clampedMag = Math.min(1, unclampedMag);
  const linear = (clampedMag - dz) / (1 - dz);
  const power = Math.pow(clampNum(linear, 0, 1), exp);
  const dirX = sx / unclampedMag;
  const dirY = sy / unclampedMag;

  return {
    x: dirX * power,
    y: dirY * power,
    dirX,
    dirY,
    power,
    active: power > 1e-5,
  };
}

export type StickAxisPreset = 'auto' | 'standard' | 'bt_34' | 'ds_25' | 'dual_45';

export const STICK_AXIS_PRESET_OPTIONS: ReadonlyArray<{
  readonly id: StickAxisPreset;
  readonly label: string;
  readonly desc: string;
}> = [
  { id: 'auto', label: '自动', desc: '自动识别标准/蓝牙手柄轴位并锁定' },
  { id: 'standard', label: '标准 0,1 / 2,3', desc: 'XInput / Chrome 标准映射' },
  { id: 'bt_34', label: 'BT 0,1 / 3,4', desc: 'Xbox/Android 蓝牙 (A2 为扳机)' },
  { id: 'ds_25', label: 'DS 0,1 / 2,5', desc: 'DualShock/8BitDo 直连' },
  { id: 'dual_45', label: '双轴 0,1 / 4,5', desc: '部分国产/OTG 扩展手柄' },
];

export interface DetectedStickAxisIndices {
  leftX: number;
  leftY: number;
  rightX: number;
  rightY: number;
  nonStandardFallback: boolean;
}

const latchedAxisCache = new Map<string, DetectedStickAxisIndices>();

export function resetHardwareStickAxisCache(): void {
  latchedAxisCache.clear();
}

export function resolveStickAxesForPreset(
  preset: StickAxisPreset | undefined,
  axesLength: number,
): DetectedStickAxisIndices | null {
  if (!preset || preset === 'auto') return null;
  if (preset === 'standard') {
    return {
      leftX: 0,
      leftY: 1,
      rightX: axesLength > 2 ? 2 : -1,
      rightY: axesLength > 3 ? 3 : -1,
      nonStandardFallback: false,
    };
  }
  if (preset === 'bt_34' && axesLength >= 5) {
    return { leftX: 0, leftY: 1, rightX: 3, rightY: 4, nonStandardFallback: true };
  }
  if (preset === 'ds_25' && axesLength >= 6) {
    return { leftX: 0, leftY: 1, rightX: 2, rightY: 5, nonStandardFallback: true };
  }
  if (preset === 'dual_45' && axesLength >= 6) {
    return { leftX: 0, leftY: 1, rightX: 4, rightY: 5, nonStandardFallback: true };
  }
  return {
    leftX: 0,
    leftY: 1,
    rightX: axesLength > 2 ? 2 : -1,
    rightY: axesLength > 3 ? 3 : -1,
    nonStandardFallback: false,
  };
}

function isRestingTriggerValue(v: number | undefined): boolean {
  if (typeof v !== 'number' || !Number.isFinite(v)) return false;
  return v <= -0.92;
}

function isNearCenterValue(v: number | undefined): boolean {
  if (typeof v !== 'number' || !Number.isFinite(v)) return false;
  return Math.abs(v) < 0.35;
}

/**
 * Pure single-shot detection for Left and Right analog stick axis indices.
 * Only treats axes near -1.0 as resting analog triggers when the candidate right-stick
 * pair is simultaneously resting near center (0), avoiding false triggers on full stick tilt.
 */
export function detectHardwareStickAxes(
  mapping: string | undefined,
  axes: ReadonlyArray<number>,
): DetectedStickAxisIndices {
  const len = axes.length;
  if (mapping === 'standard' || len <= 4) {
    return {
      leftX: 0,
      leftY: 1,
      rightX: len > 2 ? 2 : -1,
      rightY: len > 3 ? 3 : -1,
      nonStandardFallback: false,
    };
  }

  // Common DirectInput layouts when triggers rest at -1.0:
  // B) Xbox/Android BT DirectInput: [LX=0, LY=1, LT=2(-1), RX=3(~0), RY=4(~0), RT=5(-1)]
  if (
    len >= 5 &&
    isRestingTriggerValue(axes[2]) &&
    isNearCenterValue(axes[3]) &&
    isNearCenterValue(axes[4])
  ) {
    return { leftX: 0, leftY: 1, rightX: 3, rightY: 4, nonStandardFallback: true };
  }
  // C) DualShock/8BitDo DirectInput: [LX=0, LY=1, RX=2(~0), LT=3(-1), RT=4(-1), RY=5(~0)]
  if (
    len >= 6 &&
    isNearCenterValue(axes[2]) &&
    isRestingTriggerValue(axes[3]) &&
    isNearCenterValue(axes[5])
  ) {
    return { leftX: 0, leftY: 1, rightX: 2, rightY: 5, nonStandardFallback: true };
  }
  return {
    leftX: 0,
    leftY: 1,
    rightX: 2,
    rightY: 3,
    nonStandardFallback: false,
  };
}

/**
 * Latched per-device axis resolver: once a connected gamepad's resting layout is detected,
 * it is locked for that device key so slamming either stick to ±1.0 never switches axes mid-motion.
 */
export function detectHardwareStickAxesLatched(
  padKey: string,
  mapping: string | undefined,
  axes: ReadonlyArray<number>,
  preset?: StickAxisPreset,
): DetectedStickAxisIndices {
  const override = resolveStickAxesForPreset(preset, axes.length);
  if (override) {
    return override;
  }
  const existing = latchedAxisCache.get(padKey);
  if (existing) {
    return existing;
  }
  const detected = detectHardwareStickAxes(mapping, axes);
  // Latch immediately if standard/non-standard signature was clearly found,
  // or if we can see an active trigger signature.
  const canLatch =
    mapping === 'standard' ||
    axes.length <= 4 ||
    detected.nonStandardFallback ||
    (isNearCenterValue(axes[2]) && isNearCenterValue(axes[3]));
  if (canLatch) {
    latchedAxisCache.set(padKey, detected);
  }
  return detected;
}

/**
 * Combine an analog stick sample with digital D-Pad / WASD axes without letting
 * diagonals exceed power = 1.0.
 */
export function combineMoveInputs(
  stickX: number,
  stickY: number,
  digitalX: number,
  digitalY: number,
): StickSample {
  const cx = (Number.isFinite(stickX) ? stickX : 0) + (Number.isFinite(digitalX) ? digitalX : 0);
  const cy = (Number.isFinite(stickY) ? stickY : 0) + (Number.isFinite(digitalY) ? digitalY : 0);
  const mag = Math.hypot(cx, cy);
  if (mag < 1e-4) return IDLE_STICK_SAMPLE;
  const clamped = Math.min(1, mag);
  const dirX = cx / mag;
  const dirY = cy / mag;
  return {
    x: dirX * clamped,
    y: dirY * clamped,
    dirX,
    dirY,
    power: clamped,
    active: true,
  };
}

export interface CameraRelativeVelocityResult {
  vx: number;
  vy: number;
  vz: number;
  dirX: number;
  dirY: number;
  dirZ: number;
  speed: number;
  power: number;
  active: boolean;
}

/**
 * Projects a canonical move stick onto the local tangent plane perpendicular to `up`,
 * returning a continuous velocity vector whose speed is ALWAYS strictly `power * maxSpeed`.
 */
export function computeCameraRelativeMoveVelocity(
  input: StickSample,
  camForward: readonly [number, number, number],
  up: readonly [number, number, number],
  maxSpeed: number,
): CameraRelativeVelocityResult {
  if (!input.active || input.power <= 1e-5 || !Number.isFinite(maxSpeed) || maxSpeed <= 0) {
    return {
      vx: 0,
      vy: 0,
      vz: 0,
      dirX: 0,
      dirY: 0,
      dirZ: 0,
      speed: 0,
      power: 0,
      active: false,
    };
  }

  const basis = transportCameraForwardOnSphere(up, camForward, 0);
  const fx = basis.forward[0];
  const fy = basis.forward[1];
  const fz = basis.forward[2];
  const rx = basis.right[0];
  const ry = basis.right[1];
  const rz = basis.right[2];

  // wishDir uses unit stick direction so speed strictly equals power * maxSpeed
  let wx = fx * input.dirY + rx * input.dirX;
  let wy = fy * input.dirY + ry * input.dirX;
  let wz = fz * input.dirY + rz * input.dirX;
  const wLen = Math.hypot(wx, wy, wz);
  if (wLen < 1e-6) {
    return {
      vx: 0,
      vy: 0,
      vz: 0,
      dirX: 0,
      dirY: 0,
      dirZ: 0,
      speed: 0,
      power: 0,
      active: false,
    };
  }
  wx /= wLen;
  wy /= wLen;
  wz /= wLen;

  const speed = input.power * maxSpeed;
  return {
    vx: wx * speed,
    vy: wy * speed,
    vz: wz * speed,
    dirX: wx,
    dirY: wy,
    dirZ: wz,
    speed,
    power: input.power,
    active: true,
  };
}

/**
 * Frame-rate-independent exponential velocity smoothing step toward target velocity.
 */
export function stepVelocityTowards(
  current: readonly [number, number, number],
  target: readonly [number, number, number],
  active: boolean,
  accelRate: number,
  brakeRate: number,
  dt: number,
): [number, number, number] {
  const safeDt = clampNum(dt, 0, 0.1);
  const rate = active ? Math.max(0.1, accelRate) : Math.max(0.1, brakeRate);
  const alpha = 1 - Math.exp(-rate * safeDt);
  return [
    current[0] + (target[0] - current[0]) * alpha,
    current[1] + (target[1] - current[1]) * alpha,
    current[2] + (target[2] - current[2]) * alpha,
  ];
}

export interface CameraLookAngularStep {
  /** Positive turns view RIGHT (clockwise looking down from +up) */
  yawRightRad: number;
  /** Positive tilts view UP (toward +up sky) */
  pitchUpRad: number;
  /** Angular yaw velocity in rad/s (for UI diagnostics) */
  yawRateRadPerSec: number;
  /** Angular pitch velocity in rad/s (for UI diagnostics) */
  pitchRateRadPerSec: number;
  active: boolean;
}

export const DEFAULT_MAX_LOOK_YAW_RAD_PER_SEC = 2.6; // ~149°/s at full stick & 1.0x sens
export const DEFAULT_MAX_LOOK_PITCH_RAD_PER_SEC = 2.0; // ~115°/s at full stick & 1.0x sens

/**
 * Converts a canonical right-stick look sample (+X right, +Y up) into true frame
 * angular deltas (`rad`), strictly decoupled from mouse sensitivity and mouse invertY.
 */
export function computeStickLookAngularStep(
  lookStick: StickSample,
  sensitivity: number,
  invertY: boolean,
  dt: number,
  maxYawRadPerSec = DEFAULT_MAX_LOOK_YAW_RAD_PER_SEC,
  maxPitchRadPerSec = DEFAULT_MAX_LOOK_PITCH_RAD_PER_SEC,
): CameraLookAngularStep {
  if (!lookStick.active) {
    return {
      yawRightRad: 0,
      pitchUpRad: 0,
      yawRateRadPerSec: 0,
      pitchRateRadPerSec: 0,
      active: false,
    };
  }
  const sens = clampNum(sensitivity, 0.2, 4.0);
  const safeDt = clampNum(dt, 0, 0.1);
  const yawRateRadPerSec = lookStick.x * maxYawRadPerSec * sens;
  const pitchSign = invertY ? -1 : 1;
  const pitchRateRadPerSec = lookStick.y * pitchSign * maxPitchRadPerSec * sens;

  return {
    yawRightRad: yawRateRadPerSec * safeDt,
    pitchUpRad: pitchRateRadPerSec * safeDt,
    yawRateRadPerSec,
    pitchRateRadPerSec,
    active: true,
  };
}

/**
 * Converts raw mouse/touch pointer drag pixels (`dx` right, `dy` down) into the
 * exact same canonical angular delta pair (`yawRightRad`, `pitchUpRad`).
 */
export function computePointerLookAngularStep(
  dxPx: number,
  dyPx: number,
  sensitivity: number,
  invertY: boolean,
  radPerPxYaw = 0.005,
  radPerPxPitch = 0.0046,
): { yawRightRad: number; pitchUpRad: number } {
  const sens = clampNum(sensitivity, 0.15, 4.0);
  const safeDx = Number.isFinite(dxPx) ? dxPx : 0;
  const safeDy = Number.isFinite(dyPx) ? dyPx : 0;
  // Pointer drag down (dyPx > 0) pitches view down (-pitchUpRad) unless invertY is enabled
  const pitchUpRad = (invertY ? safeDy : -safeDy) * radPerPxPitch * sens;
  return {
    yawRightRad: safeDx * radPerPxYaw * sens,
    pitchUpRad,
  };
}

/**
 * Applies canonical `(yawRightRad, pitchUpRad)` to a spherical surface-bound
 * forward/pitch camera basis (used by `explorer`, `firstPerson`, `detail`, `landing/landed`).
 */
export function applySurfaceLookRotation(
  up: readonly [number, number, number],
  forward: readonly [number, number, number],
  currentPitchRad: number,
  yawRightRad: number,
  pitchUpRad: number,
  minPitchRad: number,
  maxPitchRad: number,
  invertPitchForChaseCam: boolean,
): { forward: [number, number, number]; pitchRad: number } {
  // Rodrigues around +up rotates +forward toward LEFT (+theta), so negate yawRightRad to turn RIGHT
  const rot = transportCameraForwardOnSphere(up, forward, -yawRightRad);
  const nextPitch = invertPitchForChaseCam
    ? clampNum(currentPitchRad - pitchUpRad, minPitchRad, maxPitchRad)
    : clampNum(currentPitchRad + pitchUpRad, minPitchRad, maxPitchRad);
  return {
    forward: rot.forward,
    pitchRad: nextPitch,
  };
}

/**
 * Applies canonical `(yawRightRad, pitchUpRad)` to a planetary turntable orbit camera
 * (`orbit`, `perspective`, `compoundEye`, `landing/selecting`).
 *
 * Sign proof (right-handed, target at origin, camera at +radialDir):
 *   camPos = target + dist * (cosP*cosY, sinP, cosP*sinY)
 *   At yaw = 0, camPos = (+dist, 0, 0), camFwd = (-1, 0, 0), up = (0, 1, 0)
 *   camRight = camFwd x up = (0, 0, -1)
 *   Moving radialDir toward camRight (to see the target's right side) DECREASES yaw!
 *   Moving camera UP over the target (to look further down) INCREASES pitch (`-pitchUpRad` decreases)!
 */
export function applyTurntableOrbitRotation(
  unlocked: boolean,
  radialDir: readonly [number, number, number],
  upVec: readonly [number, number, number],
  yawRad: number,
  pitchRad: number,
  yawRightRad: number,
  pitchUpRad: number,
  minPitchRad = -1.35,
  maxPitchRad = 1.35,
): {
  radial: [number, number, number];
  up: [number, number, number];
  yawRad: number;
  pitchRad: number;
} {
  if (unlocked) {
    // stepSphericalTrackballBasis rotates radial around u0 by +angle:
    // At radial=(1,0,0), u0=(0,1,0), u0 x r0 = (0,0,-1) = camRight, so +yawRightRad orbits smoothly right!
    // Pitching camera down behind target to look UP corresponds to -pitchUpRad!
    const res = stepSphericalTrackballBasis(radialDir, upVec, yawRightRad, -pitchUpRad);
    return {
      radial: res.radial,
      up: res.up,
      yawRad: Math.atan2(res.radial[2], res.radial[0]),
      pitchRad: Math.asin(clampNum(res.radial[1], -1, 1)),
    };
  }
  const nextYaw = yawRad - yawRightRad;
  const nextPitch = clampNum(pitchRad - pitchUpRad, minPitchRad, maxPitchRad);
  const cosP = Math.cos(nextPitch);
  return {
    radial: [cosP * Math.cos(nextYaw), Math.sin(nextPitch), cosP * Math.sin(nextYaw)],
    up: [0, 1, 0],
    yawRad: nextYaw,
    pitchRad: nextPitch,
  };
}

/**
 * Applies canonical `(yawRightRad, pitchUpRad)` to a 6DoF free-flight camera (`fps`).
 */
export function applyFreeFlightLookRotation(
  unlocked: boolean,
  forwardDir: readonly [number, number, number],
  upVec: readonly [number, number, number],
  yawRad: number,
  pitchRad: number,
  yawRightRad: number,
  pitchUpRad: number,
  maxPitchRad = 1.48,
): {
  forward: [number, number, number];
  up: [number, number, number];
  yawRad: number;
  pitchRad: number;
} {
  if (unlocked) {
    const res = stepFreeFlightBasis(forwardDir, upVec, -yawRightRad, pitchUpRad);
    return {
      forward: res.forward,
      up: res.up,
      yawRad: Math.atan2(-res.forward[0], -res.forward[2]),
      pitchRad: Math.asin(clampNum(res.forward[1], -1, 1)),
    };
  }
  const nextYaw = yawRad - yawRightRad;
  const nextPitch = clampNum(pitchRad + pitchUpRad, -maxPitchRad, maxPitchRad);
  const cosP = Math.cos(nextPitch);
  return {
    forward: [-Math.sin(nextYaw) * cosP, Math.sin(nextPitch), -Math.cos(nextYaw) * cosP],
    up: [0, 1, 0],
    yawRad: nextYaw,
    pitchRad: nextPitch,
  };
}
