export type PlayerLocomotionMode = 'walk_jetpack' | 'vector_flight' | 'xyz_ortho';
export type UiLayoutMode = 'observatory' | 'workstation' | 'spore' | 'studio_pro';

export const DEFAULT_UI_LAYOUT_MODE: UiLayoutMode = 'observatory';

export const UI_LAYOUT_MODE_META: ReadonlyArray<{
  id: UiLayoutMode;
  label: string;
  shortLabel: string;
  desc: string;
}> = [
  {
    id: 'observatory',
    label: '天文台宽屏',
    shortLabel: '天文台',
    desc: '全幅宽屏视口、极细黄铜刻度顶栏与可折叠精密侧边面板',
  },
  {
    id: 'workstation',
    label: '工程工作台',
    shortLabel: '工作台',
    desc: '经典三栏精密工程体素工作台',
  },
  {
    id: 'spore',
    label: 'Spore 探索 HUD',
    shortLabel: 'Spore',
    desc: '轻量角落胶囊探索游戏 HUD',
  },
  {
    id: 'studio_pro',
    label: '融合工坊 (Office+CAD)',
    shortLabel: '融合工坊',
    desc: '顶部菜单栏 + 办公功能区 + 多学科布局切换 + 大纲属性 + 快速操作菜单',
  },
];

export const NEXT_UI_LAYOUT_MODE: Record<UiLayoutMode, UiLayoutMode> = {
  observatory: 'workstation',
  workstation: 'spore',
  spore: 'studio_pro',
  studio_pro: 'observatory',
};

export function getUiLayoutLabel(mode: UiLayoutMode): string {
  return UI_LAYOUT_MODE_META.find((m) => m.id === mode)?.label ?? '天文台宽屏';
}

export interface LocomotionModeMeta {
  id: PlayerLocomotionMode;
  label: string;
  shortLabel: string;
  keyHint: string;
  desc: string;
  controlsHint: string;
  accentHex: string;
}

export const LOCOMOTION_MODES: ReadonlyArray<LocomotionModeMeta> = [
  {
    id: 'walk_jetpack',
    label: '走路 + 喷气',
    shortLabel: '走路喷气',
    keyHint: 'H',
    desc: '地表球面重力步行与跳跃，长按 Shift/空格 开启喷气背包爬升悬停',
    controlsHint: 'WASD 地表移动 · Space 跳跃/喷气 · Shift 强力喷气 · Ctrl 速降',
    accentHex: '#38bdf8',
  },
  {
    id: 'vector_flight',
    label: '向量飞行 (6DoF)',
    shortLabel: '向量飞行',
    keyHint: 'H',
    desc: '沿三维视线/飞行矢量自由推进，无重力下坠，支持俯冲爬升与轨道机动',
    controlsHint: 'WASD 沿视线推进 · Space/Ctrl 垂向拉升/俯冲 · Shift 矢量加力',
    accentHex: '#22d3ee',
  },
  {
    id: 'xyz_ortho',
    label: 'XYZ 正交飞行',
    shortLabel: 'XYZ正交',
    keyHint: 'H',
    desc: '锁定世界笛卡尔坐标轴 (+X/-X, +Y/-Y, +Z/-Z) 绝对正交工程位移',
    controlsHint: 'A/D ±X · W/S ∓Z · Space/Ctrl ±Y · Shift 高速正交平移',
    accentHex: '#f59e0b',
  },
];

export const NEXT_LOCOMOTION_MODE: Record<PlayerLocomotionMode, PlayerLocomotionMode> = {
  walk_jetpack: 'vector_flight',
  vector_flight: 'xyz_ortho',
  xyz_ortho: 'walk_jetpack',
};

export function getLocomotionMeta(mode: PlayerLocomotionMode): LocomotionModeMeta {
  return (
    LOCOMOTION_MODES.find((m) => m.id === mode) ?? LOCOMOTION_MODES[0]
  );
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export interface VectorFlightStepParams {
  prevVel: readonly [number, number, number];
  lookDir: readonly [number, number, number];
  rightDir: readonly [number, number, number];
  upDir: readonly [number, number, number];
  moveForward: number;
  moveRight: number;
  moveUp: number;
  boost: boolean;
  baseSpeed: number;
  dt: number;
  accelRate?: number;
  dampRate?: number;
}

export interface FlightStepResult {
  vel: [number, number, number];
  speedMs: number;
  thrusting: boolean;
}

/**
 * Pure 3D view-vector aligned 6DoF flight integrator with smooth aerodynamic hover damping.
 */
export function computeVectorFlightVelocityStep(
  params: VectorFlightStepParams,
): FlightStepResult {
  const {
    prevVel,
    lookDir,
    rightDir,
    upDir,
    moveForward,
    moveRight,
    moveUp,
    boost,
    baseSpeed,
    dt,
    accelRate = 8.5,
    dampRate = 6.2,
  } = params;

  const mf = clamp(moveForward, -1, 1);
  const mr = clamp(moveRight, -1, 1);
  const mu = clamp(moveUp, -1, 1);

  let wx = lookDir[0] * mf + rightDir[0] * mr + upDir[0] * mu;
  let wy = lookDir[1] * mf + rightDir[1] * mr + upDir[1] * mu;
  let wz = lookDir[2] * mf + rightDir[2] * mr + upDir[2] * mu;
  const wLen = Math.hypot(wx, wy, wz);
  const thrusting = wLen > 0.005;

  let vx = prevVel[0];
  let vy = prevVel[1];
  let vz = prevVel[2];

  if (thrusting) {
    if (wLen > 1) {
      wx /= wLen;
      wy /= wLen;
      wz /= wLen;
    }
    const targetSpeed = Math.max(1e-12, baseSpeed) * (boost ? 2.4 : 1.0);
    const alpha = 1 - Math.exp(-accelRate * Math.max(0, dt));
    vx += (wx * targetSpeed - vx) * alpha;
    vy += (wy * targetSpeed - vy) * alpha;
    vz += (wz * targetSpeed - vz) * alpha;
  } else {
    const decay = Math.exp(-dampRate * Math.max(0, dt));
    vx *= decay;
    vy *= decay;
    vz *= decay;
  }

  return {
    vel: [vx, vy, vz],
    speedMs: Math.hypot(vx, vy, vz),
    thrusting,
  };
}

export interface XyzOrthoFlightStepParams {
  prevVel: readonly [number, number, number];
  inputX: number;
  inputY: number;
  inputZ: number;
  boost: boolean;
  baseSpeed: number;
  dt: number;
  accelRate?: number;
  dampRate?: number;
}

export interface XyzOrthoStepResult extends FlightStepResult {
  dominantAxis: 'idle' | 'X' | 'Y' | 'Z';
}

/**
 * Pure world-Cartesian orthogonal flight integrator strictly decoupled from camera orientation.
 * Moves strictly along global (+X/-X, +Y/-Y, +Z/-Z) engineering axes with crisp hover braking.
 */
export function computeXyzOrthoFlightStep(
  params: XyzOrthoFlightStepParams,
): XyzOrthoStepResult {
  const {
    prevVel,
    inputX,
    inputY,
    inputZ,
    boost,
    baseSpeed,
    dt,
    accelRate = 11.5,
    dampRate = 9.0,
  } = params;

  let wx = clamp(inputX, -1, 1);
  let wy = clamp(inputY, -1, 1);
  let wz = clamp(inputZ, -1, 1);
  const wLen = Math.hypot(wx, wy, wz);
  const thrusting = wLen > 0.005;

  let vx = prevVel[0];
  let vy = prevVel[1];
  let vz = prevVel[2];

  if (thrusting) {
    if (wLen > 1) {
      wx /= wLen;
      wy /= wLen;
      wz /= wLen;
    }
    const targetSpeed = Math.max(1e-12, baseSpeed) * (boost ? 2.4 : 1.0);
    const alpha = 1 - Math.exp(-accelRate * Math.max(0, dt));
    vx += (wx * targetSpeed - vx) * alpha;
    vy += (wy * targetSpeed - vy) * alpha;
    vz += (wz * targetSpeed - vz) * alpha;
  } else {
    const decay = Math.exp(-dampRate * Math.max(0, dt));
    vx *= decay;
    vy *= decay;
    vz *= decay;
  }

  const ax = Math.abs(vx);
  const ay = Math.abs(vy);
  const az = Math.abs(vz);
  const peak = Math.max(ax, ay, az);
  const dominantAxis: 'idle' | 'X' | 'Y' | 'Z' =
    peak < 1e-6 ? 'idle' : ax >= ay && ax >= az ? 'X' : ay >= az ? 'Y' : 'Z';

  return {
    vel: [vx, vy, vz],
    speedMs: Math.hypot(vx, vy, vz),
    thrusting,
    dominantAxis,
  };
}

/**
 * Computes compass heading (0..360 deg from local geographic North toward East)
 * and climb/dive pitch angle (-90..+90 deg relative to local spherical horizon).
 */
export function computeFlightTelemetryAttitude(
  pos: readonly [number, number, number],
  vel: readonly [number, number, number],
  lookDir: readonly [number, number, number],
): { headingDeg: number; pitchDeg: number; speedMs: number } {
  const speedMs = Math.hypot(vel[0], vel[1], vel[2]);
  const r = Math.hypot(pos[0], pos[1], pos[2]) || 1;
  const ux = pos[0] / r;
  const uy = pos[1] / r;
  const uz = pos[2] / r;

  // Local East (+d/dlon): normalize([-uz, 0, ux]) fallback [0,0,1] at poles
  let ex = -uz;
  let ey = 0;
  let ez = ux;
  const eLen = Math.hypot(ex, ey, ez);
  if (eLen < 1e-5) {
    ex = 0;
    ey = 0;
    ez = 1;
  } else {
    ex /= eLen;
    ey /= eLen;
    ez /= eLen;
  }

  // Local North (+d/dlat) = East x up (at lat=0, lon=0: up=(1,0,0), East=(0,0,1) -> North=(0,1,0))
  let nx = ey * uz - ez * uy;
  let ny = ez * ux - ex * uz;
  let nz = ex * uy - ey * ux;
  const nLen = Math.hypot(nx, ny, nz) || 1;
  nx /= nLen;
  ny /= nLen;
  nz /= nLen;

  // Prefer velocity direction if moving significantly, otherwise use lookDir
  const ref = speedMs > 0.08 ? vel : lookDir;
  const refLen = Math.hypot(ref[0], ref[1], ref[2]) || 1;
  const rx = ref[0] / refLen;
  const ry = ref[1] / refLen;
  const rz = ref[2] / refLen;

  const eastComp = rx * ex + ry * ey + rz * ez;
  const northComp = rx * nx + ry * ny + rz * nz;
  const upComp = clamp(rx * ux + ry * uy + rz * uz, -1, 1);

  let headingDeg = (Math.atan2(eastComp, northComp) * 180) / Math.PI;
  if (headingDeg < 0) headingDeg += 360;
  const pitchDeg = (Math.asin(upComp) * 180) / Math.PI;

  return { headingDeg, pitchDeg, speedMs };
}

export function formatSpeedMetric(speedMs: number): string {
  if (!Number.isFinite(speedMs) || speedMs < 1e-9) return '0.00 m/s';
  if (speedMs >= 1000) return `${(speedMs / 1000).toFixed(2)} km/s`;
  if (speedMs >= 100) return `${speedMs.toFixed(0)} m/s`;
  if (speedMs >= 1) return `${speedMs.toFixed(2)} m/s`;
  if (speedMs >= 1e-3) return `${(speedMs * 1e3).toFixed(1)} mm/s`;
  return `${speedMs.toExponential(1)} m/s`;
}
