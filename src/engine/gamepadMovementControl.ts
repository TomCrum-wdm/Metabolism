/**
 * Physical Gamepad Left-Stick -> Character Movement Control System (10 Schemes: S01-S10)
 *
 * Dedicated decoupled locomotion control kernel for physical gamepads.
 * Maps canonical/raw physical stick vectors into character velocity,
 * surface/camera/body reference frames, direct displacement, and heading steering.
 */

import { transportCameraForwardOnSphere } from './cameraMath';

export type GamepadMovementSchemeId =
  | 'S01'
  | 'S02'
  | 'S03'
  | 'S04'
  | 'S05'
  | 'S06'
  | 'S07'
  | 'S08'
  | 'S09'
  | 'S10';

export interface GamepadMovementSchemeMeta {
  readonly id: GamepadMovementSchemeId;
  readonly shortName: string;
  readonly label: string;
  readonly desc: string;
}

export const GAMEPAD_MOVEMENT_SCHEMES: ReadonlyArray<GamepadMovementSchemeMeta> = [
  {
    id: 'S01',
    shortName: '实时相机投影',
    label: 'S01 · 实时3D相机正交投影',
    desc: '读取当前渲染相机真实视线方向投影到重力切面，速度严格线性正比于推杆幅度，避免缓存视角偏差',
  },
  {
    id: 'S02',
    shortName: '极坐标速度驱动',
    label: 'S02 · 纯极坐标航向+功率速度',
    desc: '将摇杆分解为连续航向角 θ 与标量推力 power，解耦 XY 分量后直接输出切向目标速度',
  },
  {
    id: 'S03',
    shortName: '地形坡面切向',
    label: 'S03 · 真地形接触法线坡面驱动',
    desc: '沿脚底真实地形接触法线切平面驱动速度（而非仅球心径向），消除微台阶/坡度法向抵消卡顿',
  },
  {
    id: 'S04',
    shortName: '直接位移同步',
    label: 'S04 · 直接切向位移+速度同步',
    desc: '每帧直接叠加切向位移 Δp = wishDir * speed * dt 并同步速度矢量，彻底绕过速度积分阻尼陷阱',
  },
  {
    id: 'S05',
    shortName: '朝向转向油门',
    label: 'S05 · 角色朝向连续转向+前后油门',
    desc: '左右推杆连续旋转角色朝向，前后推杆沿角色自身正前/后方向稳定输出速度，完全独立于相机',
  },
  {
    id: 'S06',
    shortName: '跟背相机联动',
    label: 'S06 · 3D动作跟背相机自动航向',
    desc: '移动时相机随横向推杆柔和转至角色背后（Zelda/Mario 风格），避免视角错位导致的偏斜停滞',
  },
  {
    id: 'S07',
    shortName: '固定星球经纬',
    label: 'S07 · 固定星球局部经纬全向驱动',
    desc: '忽略相机旋转，摇杆严格映射星球表面正东/正北切向坐标轴，适合双摇杆独立走位校准',
  },
  {
    id: 'S08',
    shortName: '方边界强力驱动',
    label: 'S08 · 方边界增益补偿+高增益瞬态收敛',
    desc: '对原始摇杆执行轴向死区+斜向满功率归一化补偿，并以高响应系数瞬间收敛到目标速度',
  },
  {
    id: 'S09',
    shortName: '视仰攀爬步行',
    label: 'S09 · 视线俯仰混合微抬步态推进',
    desc: '前推时按推杆功率附带轻量越障微抬与坡面滑行混合矢量，减少体素边缘绊脚停顿',
  },
  {
    id: 'S10',
    shortName: '拟真惯性步态',
    label: 'S10 · 拟真物理惯性+步态同步推进',
    desc: '平滑加减速惯性曲线结合行走相位微抬脉冲，提供稳定重质感第三人称移动体验',
  },
];

export const DEFAULT_GAMEPAD_MOVEMENT_SCHEME: GamepadMovementSchemeId = 'S01';

export function resolveGamepadMovementScheme(v: unknown): GamepadMovementSchemeId {
  if (typeof v === 'string') {
    const found = GAMEPAD_MOVEMENT_SCHEMES.find((s) => s.id === v);
    if (found) return found.id;
  }
  return DEFAULT_GAMEPAD_MOVEMENT_SCHEME;
}

export function stepGamepadMovementScheme(
  current: GamepadMovementSchemeId,
  delta: number,
): GamepadMovementSchemeId {
  const idx = GAMEPAD_MOVEMENT_SCHEMES.findIndex((s) => s.id === current);
  const safeIdx = idx >= 0 ? idx : 0;
  const len = GAMEPAD_MOVEMENT_SCHEMES.length;
  const next = (safeIdx + delta + len * 4) % len;
  return GAMEPAD_MOVEMENT_SCHEMES[next].id;
}

export interface PhysicalGamepadMovementParams {
  scheme: GamepadMovementSchemeId;
  /** Canonical normalized stick +X right, +Y forward (-1..1) */
  inputX: number;
  inputY: number;
  /** Raw canonical un-normalized axes (+X right, +Y forward) prior to circular clamping */
  rawX: number;
  rawY: number;
  deadzone: number;
  maxWalkSpeed: number;
  dt: number;
  grounded: boolean;
  walkPhase: number;
  camPitchRad: number;
  up: readonly [number, number, number];
  surfaceNormal: readonly [number, number, number];
  explorerCamFwd: readonly [number, number, number];
  liveCameraForward: readonly [number, number, number];
  playerFwd: readonly [number, number, number];
}

export interface PhysicalGamepadMovementResult {
  scheme: GamepadMovementSchemeId;
  active: boolean;
  power: number;
  speed: number;
  targetVel: [number, number, number];
  directDisplacement: [number, number, number];
  desiredBodyFwd: [number, number, number] | null;
  bodyTurnRateScale: number;
  camYawDeltaRad: number;
  accelRate: number;
  brakeRate: number;
  useSurfaceTangent: boolean;
  extraUpVelocity: number;
}

type Vec3Tuple = [number, number, number];

function clampNum(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return 0;
  return v < lo ? lo : v > hi ? hi : v;
}

function normalize3(x: number, y: number, z: number, fallback: Vec3Tuple = [0, 1, 0]): Vec3Tuple {
  const len = Math.hypot(x, y, z);
  if (!Number.isFinite(len) || len < 1e-8) {
    return [fallback[0], fallback[1], fallback[2]];
  }
  return [x / len, y / len, z / len];
}

function dot3(a: readonly [number, number, number], b: readonly [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(
  a: readonly [number, number, number],
  b: readonly [number, number, number],
): Vec3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function projectPerpToUnitAxis(
  vec: readonly [number, number, number],
  axis: Vec3Tuple,
  fallbackPerp?: readonly [number, number, number],
): Vec3Tuple {
  const d = dot3(vec, axis);
  const px = vec[0] - axis[0] * d;
  const py = vec[1] - axis[1] * d;
  const pz = vec[2] - axis[2] * d;
  if (Math.hypot(px, py, pz) > 1e-5) {
    return normalize3(px, py, pz);
  }
  if (fallbackPerp) {
    const fd = dot3(fallbackPerp, axis);
    const fx = fallbackPerp[0] - axis[0] * fd;
    const fy = fallbackPerp[1] - axis[1] * fd;
    const fz = fallbackPerp[2] - axis[2] * fd;
    if (Math.hypot(fx, fy, fz) > 1e-5) {
      return normalize3(fx, fy, fz);
    }
  }
  const ref: Vec3Tuple = Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [0, 0, -1];
  const c = cross3(ref, axis);
  return normalize3(c[0], c[1], c[2], [1, 0, 0]);
}

function buildTangentBasis(
  fwdHint: readonly [number, number, number],
  axisUp: Vec3Tuple,
  fallbackFwd?: readonly [number, number, number],
): { forward: Vec3Tuple; right: Vec3Tuple } {
  const forward = projectPerpToUnitAxis(fwdHint, axisUp, fallbackFwd);
  // Right-handed: Forward x Up = Right
  const c = cross3(forward, axisUp);
  const right = normalize3(c[0], c[1], c[2], [1, 0, 0]);
  return { forward, right };
}

function rotateVectorAroundUnitAxis(
  v: Vec3Tuple,
  axis: Vec3Tuple,
  angleRad: number,
): Vec3Tuple {
  const cosA = Math.cos(angleRad);
  const sinA = Math.sin(angleRad);
  const kCrossV = cross3(axis, v);
  const kDotV = dot3(axis, v);
  return normalize3(
    v[0] * cosA + kCrossV[0] * sinA + axis[0] * kDotV * (1 - cosA),
    v[1] * cosA + kCrossV[1] * sinA + axis[1] * kDotV * (1 - cosA),
    v[2] * cosA + kCrossV[2] * sinA + axis[2] * kDotV * (1 - cosA),
    v,
  );
}

/**
 * Square-gate diagonal compensator for raw potentiometers:
 * applies axial deadzone and rescales along square max(|x|, |y|) so 45-degree diagonals
 * cleanly reach power = 1.0 even on circular-gated Android/DirectInput controllers.
 */
function normalizeSquareCompensated(
  rawX: number,
  rawY: number,
  deadzone: number,
): { dirX: number; dirY: number; power: number; active: boolean } {
  const dz = clampNum(deadzone, 0.03, 0.45);
  const sx = Math.abs(rawX) < dz * 0.55 ? 0 : rawX;
  const sy = Math.abs(rawY) < dz * 0.55 ? 0 : rawY;
  const euclid = Math.hypot(sx, sy);
  if (euclid <= dz || euclid < 1e-6) {
    return { dirX: 0, dirY: 0, power: 0, active: false };
  }
  const cheb = Math.max(Math.abs(sx), Math.abs(sy));
  const linear = clampNum((cheb - dz) / (1 - dz), 0, 1);
  // Crisp initial boost above deadzone while keeping linear proportional ceiling at 1.0
  const power = clampNum(0.18 + 0.82 * linear, 0, 1);
  return {
    dirX: sx / euclid,
    dirY: sy / euclid,
    power,
    active: true,
  };
}

export function computePhysicalGamepadMovementStep(
  params: PhysicalGamepadMovementParams,
): PhysicalGamepadMovementResult {
  const scheme = resolveGamepadMovementScheme(params.scheme);
  const dt = clampNum(params.dt, 0.001, 0.1);
  const maxSpeed = Math.max(0, Number.isFinite(params.maxWalkSpeed) ? params.maxWalkSpeed : 0);
  const unitUp = normalize3(params.up[0], params.up[1], params.up[2], [0, 1, 0]);
  const unitSurface = params.grounded
    ? normalize3(params.surfaceNormal[0], params.surfaceNormal[1], params.surfaceNormal[2], unitUp)
    : unitUp;

  const ix = clampNum(params.inputX, -1, 1);
  const iy = clampNum(params.inputY, -1, 1);
  const mag = Math.hypot(ix, iy);
  const dirX = mag > 1e-5 ? ix / mag : 0;
  const dirY = mag > 1e-5 ? iy / mag : 0;
  const power = clampNum(mag, 0, 1);

  const idleResult = (
    accelRate = 16,
    brakeRate = 16,
    useSurfaceTangent = false,
  ): PhysicalGamepadMovementResult => ({
    scheme,
    active: false,
    power: 0,
    speed: 0,
    targetVel: [0, 0, 0],
    directDisplacement: [0, 0, 0],
    desiredBodyFwd: null,
    bodyTurnRateScale: 14,
    camYawDeltaRad: 0,
    accelRate,
    brakeRate,
    useSurfaceTangent,
    extraUpVelocity: 0,
  });

  if (scheme === 'S08') {
    const sq = normalizeSquareCompensated(params.rawX, params.rawY, params.deadzone);
    const useSq = sq.active;
    const effDirX = useSq ? sq.dirX : dirX;
    const effDirY = useSq ? sq.dirY : dirY;
    const effPower = useSq ? Math.max(power, sq.power) : power;
    if (effPower <= 1e-4 || maxSpeed <= 0) {
      return idleResult(34, 26, false);
    }
    const basis = buildTangentBasis(params.liveCameraForward, unitUp, params.explorerCamFwd);
    const wish = normalize3(
      basis.right[0] * effDirX + basis.forward[0] * effDirY,
      basis.right[1] * effDirX + basis.forward[1] * effDirY,
      basis.right[2] * effDirX + basis.forward[2] * effDirY,
    );
    const speed = effPower * maxSpeed;
    return {
      scheme,
      active: true,
      power: effPower,
      speed,
      targetVel: [wish[0] * speed, wish[1] * speed, wish[2] * speed],
      directDisplacement: [0, 0, 0],
      desiredBodyFwd: wish,
      bodyTurnRateScale: 22,
      camYawDeltaRad: 0,
      accelRate: 34,
      brakeRate: 26,
      useSurfaceTangent: false,
      extraUpVelocity: 0,
    };
  }

  if (power <= 1e-4 || maxSpeed <= 0) {
    return idleResult(
      scheme === 'S10' ? 10.5 : 18,
      scheme === 'S10' ? 14 : 18,
      scheme === 'S03' || scheme === 'S04',
    );
  }

  switch (scheme) {
    case 'S01': {
      // Live 3D camera world look projection orthogonalized against up
      const basis = buildTangentBasis(params.liveCameraForward, unitUp, params.explorerCamFwd);
      const wish = normalize3(
        basis.right[0] * dirX + basis.forward[0] * dirY,
        basis.right[1] * dirX + basis.forward[1] * dirY,
        basis.right[2] * dirX + basis.forward[2] * dirY,
      );
      const speed = power * maxSpeed;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [wish[0] * speed, wish[1] * speed, wish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: wish,
        bodyTurnRateScale: 16,
        camYawDeltaRad: 0,
        accelRate: 20,
        brakeRate: 18,
        useSurfaceTangent: false,
        extraUpVelocity: 0,
      };
    }

    case 'S02': {
      // Pure Polar Angle (atan2) + Scalar Power drive on transported explorer tangent plane
      const theta = Math.atan2(ix, iy);
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);
      const expBasis = transportCameraForwardOnSphere(unitUp, params.explorerCamFwd, 0);
      const wish = normalize3(
        expBasis.forward[0] * cosT + expBasis.right[0] * sinT,
        expBasis.forward[1] * cosT + expBasis.right[1] * sinT,
        expBasis.forward[2] * cosT + expBasis.right[2] * sinT,
      );
      const speed = power * maxSpeed;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [wish[0] * speed, wish[1] * speed, wish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: wish,
        bodyTurnRateScale: 18,
        camYawDeltaRad: 0,
        accelRate: 24,
        brakeRate: 20,
        useSurfaceTangent: false,
        extraUpVelocity: 0,
      };
    }

    case 'S03': {
      // True Terrain Surface Contact Normal Tangent Projection (climbs slopes without normal cancellation)
      const camBasis = buildTangentBasis(params.liveCameraForward, unitUp, params.explorerCamFwd);
      const horizWish = normalize3(
        camBasis.right[0] * dirX + camBasis.forward[0] * dirY,
        camBasis.right[1] * dirX + camBasis.forward[1] * dirY,
        camBasis.right[2] * dirX + camBasis.forward[2] * dirY,
      );
      const slopeWish = projectPerpToUnitAxis(horizWish, unitSurface, horizWish);
      const speed = power * maxSpeed;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [slopeWish[0] * speed, slopeWish[1] * speed, slopeWish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: horizWish,
        bodyTurnRateScale: 16,
        camYawDeltaRad: 0,
        accelRate: 22,
        brakeRate: 18,
        useSurfaceTangent: true,
        extraUpVelocity: 0,
      };
    }

    case 'S04': {
      // Direct Tangential Kinematic Displacement + Synchronized Velocity
      const camBasis = buildTangentBasis(params.liveCameraForward, unitUp, params.explorerCamFwd);
      const horizWish = normalize3(
        camBasis.right[0] * dirX + camBasis.forward[0] * dirY,
        camBasis.right[1] * dirX + camBasis.forward[1] * dirY,
        camBasis.right[2] * dirX + camBasis.forward[2] * dirY,
      );
      const slopeWish = projectPerpToUnitAxis(horizWish, unitSurface, horizWish);
      const speed = power * maxSpeed;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [slopeWish[0] * speed, slopeWish[1] * speed, slopeWish[2] * speed],
        directDisplacement: [
          slopeWish[0] * speed * dt,
          slopeWish[1] * speed * dt,
          slopeWish[2] * speed * dt,
        ],
        desiredBodyFwd: horizWish,
        bodyTurnRateScale: 20,
        camYawDeltaRad: 0,
        accelRate: 45,
        brakeRate: 22,
        useSurfaceTangent: true,
        extraUpVelocity: 0,
      };
    }

    case 'S05': {
      // Body-Centric Steering (Left/Right) + Forward/Back Throttle along playerFwd
      const bodyFwd = projectPerpToUnitAxis(params.playerFwd, unitUp, params.explorerCamFwd);
      // Turn right (+ix) => negative right-handed angle around +up
      const steerRad = -ix * 3.1 * dt;
      const steeredFwd = rotateVectorAroundUnitAxis(bodyFwd, unitUp, steerRad);
      const throttleMag = Math.abs(iy) > 0.06 ? iy : 0;
      const signedSpeed = throttleMag * maxSpeed;
      return {
        scheme,
        active: true,
        power,
        speed: Math.abs(signedSpeed),
        targetVel: [
          steeredFwd[0] * signedSpeed,
          steeredFwd[1] * signedSpeed,
          steeredFwd[2] * signedSpeed,
        ],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: steeredFwd,
        bodyTurnRateScale: 60,
        camYawDeltaRad: 0,
        accelRate: 20,
        brakeRate: 18,
        useSurfaceTangent: false,
        extraUpVelocity: 0,
      };
    }

    case 'S06': {
      // 3D Action Follow-Cam Carve: stick drives velocity + gently carves explorerCamFwd behind travel
      const expBasis = transportCameraForwardOnSphere(unitUp, params.explorerCamFwd, 0);
      const wish = normalize3(
        expBasis.right[0] * dirX + expBasis.forward[0] * dirY,
        expBasis.right[1] * dirX + expBasis.forward[1] * dirY,
        expBasis.right[2] * dirX + expBasis.forward[2] * dirY,
      );
      const speed = power * maxSpeed;
      // Steer camera smoothly toward direction of lateral input (unless backing straight up)
      const carveStrength = iy >= -0.35 ? -ix * power * 1.65 * dt : 0;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [wish[0] * speed, wish[1] * speed, wish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: wish,
        bodyTurnRateScale: 16,
        camYawDeltaRad: carveStrength,
        accelRate: 20,
        brakeRate: 18,
        useSurfaceTangent: false,
        extraUpVelocity: 0,
      };
    }

    case 'S07': {
      // Fixed Planetary Local Compass (East / North tangent frame independent of camera orbit)
      const poleFallback: Vec3Tuple = Math.abs(unitUp[2]) < 0.9 ? [0, 0, -1] : [0, 1, 0];
      const localNorth = projectPerpToUnitAxis(poleFallback, unitUp);
      const eastRaw = cross3(localNorth, unitUp);
      const localEast = normalize3(eastRaw[0], eastRaw[1], eastRaw[2], [1, 0, 0]);
      const wish = normalize3(
        localEast[0] * dirX + localNorth[0] * dirY,
        localEast[1] * dirX + localNorth[1] * dirY,
        localEast[2] * dirX + localNorth[2] * dirY,
      );
      const speed = power * maxSpeed;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [wish[0] * speed, wish[1] * speed, wish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: wish,
        bodyTurnRateScale: 16,
        camYawDeltaRad: 0,
        accelRate: 22,
        brakeRate: 18,
        useSurfaceTangent: false,
        extraUpVelocity: 0,
      };
    }

    case 'S09': {
      // Look-Pitch Vector Hybrid Walk + micro-step clearance assist over voxel edges
      const basis = buildTangentBasis(params.liveCameraForward, unitUp, params.explorerCamFwd);
      const pitchAssist = clampNum(-params.camPitchRad * 0.15, -0.1, 0.2);
      const wish = normalize3(
        basis.right[0] * dirX + basis.forward[0] * dirY + unitUp[0] * (dirY > 0 ? pitchAssist * 0.2 : 0),
        basis.right[1] * dirX + basis.forward[1] * dirY + unitUp[1] * (dirY > 0 ? pitchAssist * 0.2 : 0),
        basis.right[2] * dirX + basis.forward[2] * dirY + unitUp[2] * (dirY > 0 ? pitchAssist * 0.2 : 0),
      );
      const tanWish = projectPerpToUnitAxis(wish, unitUp);
      const speed = power * maxSpeed;
      const microLift = params.grounded ? power * maxSpeed * 0.12 : 0;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [tanWish[0] * speed, tanWish[1] * speed, tanWish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: tanWish,
        bodyTurnRateScale: 16,
        camYawDeltaRad: 0,
        accelRate: 22,
        brakeRate: 18,
        useSurfaceTangent: true,
        extraUpVelocity: microLift,
      };
    }

    case 'S10':
    default: {
      // Momentum Stride Drive: weighted acceleration & stride-synced cadence micro-lift
      const basis = buildTangentBasis(params.explorerCamFwd, unitUp, params.liveCameraForward);
      const wish = normalize3(
        basis.right[0] * dirX + basis.forward[0] * dirY,
        basis.right[1] * dirX + basis.forward[1] * dirY,
        basis.right[2] * dirX + basis.forward[2] * dirY,
      );
      const speed = power * maxSpeed;
      const cadenceLift = params.grounded
        ? Math.max(0, Math.sin(params.walkPhase * 2)) * power * maxSpeed * 0.08
        : 0;
      return {
        scheme,
        active: true,
        power,
        speed,
        targetVel: [wish[0] * speed, wish[1] * speed, wish[2] * speed],
        directDisplacement: [0, 0, 0],
        desiredBodyFwd: wish,
        bodyTurnRateScale: 8.5,
        camYawDeltaRad: 0,
        accelRate: 10.5,
        brakeRate: 14,
        useSurfaceTangent: false,
        extraUpVelocity: cadenceLift,
      };
    }
  }
}
