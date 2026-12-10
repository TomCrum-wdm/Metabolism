function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export interface DetailCameraOptics {
  /** Safe world-space physical distance from camera to detailTarget (never penetrates surface) */
  physicalDist: number;
  /** Effective distance passed to SVO streaming (reflects combined physical + optical zoom) */
  effectiveStreamDist: number;
  /** Vertical PerspectiveCamera FOV in degrees (narrows smoothly for telephoto micro-inspection) */
  fovDeg: number;
  /** Apparent total magnification relative to baseRadius * 2 viewing baseline */
  magnification: number;
}

/**
 * Computes non-penetrating physical camera standoff and optical telephoto FOV for
 * the Detail Camera so zooming into millimeter/micron voxels magnifies cleanly without
 * passing inside adjacent geometry or collapsing depth-buffer precision.
 */
export function computeDetailCameraOptics(
  desiredViewDist: number,
  baseRadius: number,
  nativeVoxelSize: number,
  baseFovDeg = 55,
): DetailCameraOptics {
  const safeBaseFov = clamp(baseFovDeg, 20, 110);
  const minPhysicalStandoff = Math.max(
    nativeVoxelSize * 8.0,
    baseRadius * 0.0015,
    1e-4,
  );
  const opticalTransitionDist = Math.max(
    minPhysicalStandoff * 4.0,
    baseRadius * 0.04,
  );

  const clampedViewDist = clamp(
    desiredViewDist,
    Math.max(nativeVoxelSize * 0.45, 1e-8),
    baseRadius * 6.0,
  );

  let physicalDist = clampedViewDist;
  let opticalMag = 1.0;

  if (clampedViewDist < opticalTransitionDist) {
    // Smoothly approach minPhysicalStandoff asymptotically while ramping optical FOV magnification
    const blended = Math.sqrt(clampedViewDist * opticalTransitionDist);
    physicalDist = clamp(
      Math.max(minPhysicalStandoff, blended),
      minPhysicalStandoff,
      opticalTransitionDist,
    );
    opticalMag = clamp(physicalDist / clampedViewDist, 1.0, 18.0);
  }

  const tanHalf = Math.tan(((safeBaseFov * 0.5) * Math.PI) / 180);
  const fovRad = 2 * Math.atan(tanHalf / opticalMag);
  const fovDeg = clamp((fovRad * 180) / Math.PI, 3.0, safeBaseFov);

  const baselineDist = Math.max(baseRadius * 1.6, 1e-4);
  const magnification = Math.max(0.25, baselineDist / clampedViewDist);

  return {
    physicalDist,
    effectiveStreamDist: clampedViewDist,
    fovDeg,
    magnification,
  };
}

export const MIN_DETAIL_JOYSTICK_SENS = 0.05;
export const MAX_DETAIL_JOYSTICK_SENS = 3.0;
export const DEFAULT_DETAIL_JOYSTICK_SENS = 1.0;

export function clampDetailJoystickSensitivity(sens: number | undefined): number {
  if (typeof sens !== 'number' || !Number.isFinite(sens)) {
    return DEFAULT_DETAIL_JOYSTICK_SENS;
  }
  return clamp(sens, MIN_DETAIL_JOYSTICK_SENS, MAX_DETAIL_JOYSTICK_SENS);
}

/**
 * Updates only scalar zoom distance for Detail Camera without shifting detailTarget/normal,
 * ensuring zooming in stays strictly locked onto the same inspected spot.
 */
export function computeDetailZoomViewDist(
  curViewDist: number,
  zoomDelta: number,
  baseRadius: number,
  nativeVoxelSize: number,
): number {
  const minDetail = Math.max(nativeVoxelSize * 0.45, 1e-8);
  const maxDetail = Math.max(minDetail * 1.1, baseRadius * 6.0);
  const safeCur = Number.isFinite(curViewDist) && curViewDist > 0 ? curViewDist : maxDetail * 0.25;
  const safeDelta = Number.isFinite(zoomDelta) ? zoomDelta : 0;
  return clamp(safeCur * Math.exp(safeDelta * 0.13), minDetail, maxDetail);
}

export function computeDetailPanSpeed(
  detailViewDist: number,
  nativeVoxelSize: number,
  joystickSensitivity?: number,
): number {
  const baseSpeed = Math.max(detailViewDist * 0.65, nativeVoxelSize * 8);
  return baseSpeed * clampDetailJoystickSensitivity(joystickSensitivity);
}

/**
 * Computes healthy PerspectiveCamera [near, far] planes keeping far/near within 24-bit
 * depth precision even at micro voxel magnification.
 */
export function computeSafeClipPlanes(
  surfaceClearanceDist: number,
  focusDist: number,
  planetRadius: number,
  opticalFovDeg = 55,
): { near: number; far: number } {
  const refDist = Math.max(1e-12, Math.min(surfaceClearanceDist, focusDist));
  const fovBoost = clamp(55 / Math.max(opticalFovDeg, 3), 1, 18);
  // Scale near smoothly from 1e-11 up to planet surface clearance so micro (1e-7) and cosmic (1e6+) views never clip
  const near = clamp(
    refDist * 0.22 * Math.min(fovBoost, 3.0),
    1e-11,
    Math.max(0.35 * (planetRadius / 13), focusDist * 0.12),
  );
  const planetFar = Math.max(300, planetRadius * 28);
  const baseFar = Math.max(planetFar, focusDist * 24 + planetRadius * 4);
  const horizonDist =
    Math.sqrt(Math.max(0, focusDist * (2 * planetRadius + focusDist))) +
    planetRadius * 0.4;
  const rawHorizonFar = Math.max(
    horizonDist * 4.0,
    planetRadius * 4.5,
    focusDist * 18,
  );
  const maxSafeRatioFar = near * 1.8e5;
  const maxAllowedFar = Math.min(baseFar, maxSafeRatioFar);
  const far = clamp(
    Math.min(maxAllowedFar, rawHorizonFar),
    Math.min(maxAllowedFar, Math.max(near * 2e4, focusDist * 4)),
    maxAllowedFar,
  );
  return { near, far };
}

/**
 * Evaluates smooth cubic ease-out position/look interpolation for the Landing Camera descent.
 */
export function evaluateLandingDescentPose(
  tRaw: number,
  startPos: readonly [number, number, number],
  endPos: readonly [number, number, number],
  sitePos: readonly [number, number, number],
  endLook: readonly [number, number, number],
): {
  pos: [number, number, number];
  look: [number, number, number];
  done: boolean;
} {
  const t = clamp(tRaw, 0, 1);
  if (t >= 1) {
    return {
      pos: [endPos[0], endPos[1], endPos[2]],
      look: [endLook[0], endLook[1], endLook[2]],
      done: true,
    };
  }

  // Ease-out cubic for smooth braking before touchdown
  const e = 1 - Math.pow(1 - t, 3);
  const px = startPos[0] + (endPos[0] - startPos[0]) * e;
  const py = startPos[1] + (endPos[1] - startPos[1]) * e;
  const pz = startPos[2] + (endPos[2] - startPos[2]) * e;

  // Sweep look target from landing beacon onto forward eye-level horizon during final 45%
  const lookBlend = clamp((t - 0.45) / 0.55, 0, 1);
  const le = lookBlend * lookBlend * (3 - 2 * lookBlend);
  const lx = sitePos[0] + (endLook[0] - sitePos[0]) * le;
  const ly = sitePos[1] + (endLook[1] - sitePos[1]) * le;
  const lz = sitePos[2] + (endLook[2] - sitePos[2]) * le;

  return {
    pos: [px, py, pz],
    look: [lx, ly, lz],
    done: false,
  };
}

/**
 * Parallel-transports a camera horizontal forward vector onto the local gravity tangent plane
 * perpendicular to `up`, optionally rotating by `deltaYawRad` around `up`.
 * Completely free of cardinal-axis cross-product discontinuities anywhere on S^2.
 */
export function transportCameraForwardOnSphere(
  up: readonly [number, number, number],
  prevForward: readonly [number, number, number],
  deltaYawRad = 0,
): { forward: [number, number, number]; right: [number, number, number] } {
  const uLen = Math.hypot(up[0], up[1], up[2]) || 1;
  const ux = up[0] / uLen;
  const uy = up[1] / uLen;
  const uz = up[2] / uLen;

  const dot = prevForward[0] * ux + prevForward[1] * uy + prevForward[2] * uz;
  let fx = prevForward[0] - dot * ux;
  let fy = prevForward[1] - dot * uy;
  let fz = prevForward[2] - dot * uz;
  let fLen = Math.hypot(fx, fy, fz);

  if (fLen < 1e-6) {
    // Only reached if prevForward was strictly parallel to up; pick smooth perpendicular seed
    const ax = Math.abs(ux) < 0.8 ? 1 : 0;
    const ay = Math.abs(ux) < 0.8 ? 0 : 1;
    const az = 0;
    // axis x up
    fx = ay * uz - az * uy;
    fy = az * ux - ax * uz;
    fz = ax * uy - ay * ux;
    fLen = Math.hypot(fx, fy, fz) || 1;
  }

  fx /= fLen;
  fy /= fLen;
  fz /= fLen;

  if (Math.abs(deltaYawRad) > 1e-12) {
    // Rodrigues rotation around unit axis u (since u · f === 0): f' = f cosθ + (u × f) sinθ
    const c = Math.cos(deltaYawRad);
    const s = Math.sin(deltaYawRad);
    const cx = uy * fz - uz * fy;
    const cy = uz * fx - ux * fz;
    const cz = ux * fy - uy * fx;
    const rx = fx * c + cx * s;
    const ry = fy * c + cy * s;
    const rz = fz * c + cz * s;
    const rLen = Math.hypot(rx, ry, rz) || 1;
    fx = rx / rLen;
    fy = ry / rLen;
    fz = rz / rLen;
  }

  // Right = forward x up
  let rx = fy * uz - fz * uy;
  let ry = fz * ux - fx * uz;
  let rz = fx * uy - fy * ux;
  const rLen = Math.hypot(rx, ry, rz) || 1;
  rx /= rLen;
  ry /= rLen;
  rz /= rLen;

  return {
    forward: [fx, fy, fz],
    right: [rx, ry, rz],
  };
}

/**
 * Separately damps radial (vertical gravity) vs tangential displacement so minor voxel-step
 * height jitter never shakes the player camera while preserving crisp planar tracking.
 */
export function stabilizeRadialAnchor(
  prevAnchor: readonly [number, number, number],
  targetPos: readonly [number, number, number],
  localUp: readonly [number, number, number],
  radialAlpha: number,
  tangentAlpha: number,
): [number, number, number] {
  const dx = targetPos[0] - prevAnchor[0];
  const dy = targetPos[1] - prevAnchor[1];
  const dz = targetPos[2] - prevAnchor[2];

  const radial = dx * localUp[0] + dy * localUp[1] + dz * localUp[2];
  const tx = dx - radial * localUp[0];
  const ty = dy - radial * localUp[1];
  const tz = dz - radial * localUp[2];

  return [
    prevAnchor[0] + tx * tangentAlpha + localUp[0] * radial * radialAlpha,
    prevAnchor[1] + ty * tangentAlpha + localUp[1] * radial * radialAlpha,
    prevAnchor[2] + tz * tangentAlpha + localUp[2] * radial * radialAlpha,
  ];
}

/**
 * Guards the planetary gravity up-vector when traversing near the hollow planet core (r -> 0)
 * so passing through a through-planet tunnel never triggers a violent 180° camera flip.
 */
export function resolveSphericalCoreUp(
  pos: readonly [number, number, number],
  prevUp: readonly [number, number, number],
  coreGuardRadius: number,
): [number, number, number] {
  const r = Math.hypot(pos[0], pos[1], pos[2]);
  if (r < Math.max(coreGuardRadius, 1e-5)) {
    const pLen = Math.hypot(prevUp[0], prevUp[1], prevUp[2]) || 1;
    return [prevUp[0] / pLen, prevUp[1] / pLen, prevUp[2] / pLen];
  }
  return [pos[0] / r, pos[1] / r, pos[2] / r];
}

export const MIN_PLAYER_SCALE = 1e-12;
export const MAX_PLAYER_SCALE = 1e12;
export const DEFAULT_PLAYER_SCALE = 0.35;

export interface CharacterScaleMetrics {
  playerScale: number;
  charScale: number;
  footRadius: number;
  eyeHeight: number;
  lookLift: number;
  shoulderLift: number;
  walkSpeed: number;
  jumpSpeed: number;
  jetpackThrust: number;
  gravityAccelScale: number;
  defaultExplorerCamDist: number;
  minExplorerCamDist: number;
  maxExplorerCamDist: number;
}

export function clampPlayerScale(scale: number | undefined): number {
  if (typeof scale !== 'number' || !Number.isFinite(scale)) {
    return DEFAULT_PLAYER_SCALE;
  }
  return clamp(scale, MIN_PLAYER_SCALE, MAX_PLAYER_SCALE);
}

export function formatPlayerScaleLabel(scale: number): string {
  if (!Number.isFinite(scale) || scale <= 0) return '0.35';
  if (scale >= 1e5 || scale < 1e-3) {
    return scale.toExponential(scale >= 1e6 || scale <= 1e-6 ? 1 : 2).replace('+', '');
  }
  if (scale >= 100) return scale.toFixed(0);
  if (scale >= 10) return scale.toFixed(1);
  return Number(scale.toPrecision(3)).toString();
}

/**
 * Computes grounded astronaut physical dimensions, explorer camera framing, first-person
 * eye height, and locomotion speeds scaled proportionately with `playerScale` across
 * extreme micro (1e-12) through cosmic (1e12) character scales.
 */
export function computeCharacterScaleMetrics(
  planetScale: number,
  playerScale: number,
  gravityScale = 1.0,
  _nativeVoxelSize = 0.02,
): CharacterScaleMetrics {
  const safePlanetScale = Math.max(planetScale, 0.002);
  const clampedScale = clampPlayerScale(playerScale);
  const charScale = safePlanetScale * clampedScale;
  const footRadius = 0.36 * charScale;
  const eyeHeight = Math.max(1e-12 * safePlanetScale, 1.22 * charScale);

  const defaultExplorerCamDist = clamp(
    6.6 * charScale,
    1e-11 * safePlanetScale,
    1e13 * safePlanetScale,
  );
  const minExplorerCamDist = clamp(
    1.6 * charScale,
    1e-12 * safePlanetScale,
    defaultExplorerCamDist,
  );
  const maxExplorerCamDist = Math.max(32.0 * charScale, 48.0 * safePlanetScale);

  // Smooth strictly monotonic locomotion scaling (matches default ~3.1 m/s at 0.35x and scales down to 1e-12 & up to 1e12)
  const scaleRatio = Math.pow(clampedScale / DEFAULT_PLAYER_SCALE, 0.9);
  const gravityAccelScale = clamp(scaleRatio, 1e-12, 250.0);
  const motionScale = safePlanetScale * scaleRatio * 0.58;
  const walkSpeed = 5.4 * motionScale;
  // Keeps jump apex ~2.8x charScale and air time ~0.9s across all micro/macro scales
  const jumpSpeed =
    5.8 * Math.sqrt(Math.max(1e-12, gravityScale * 0.58 * safePlanetScale)) * gravityAccelScale;
  const jetpackThrust = Math.max(
    (9.81 * gravityScale + 7.5) * motionScale,
    (9.81 * gravityScale * 1.45 + 3.5) * gravityAccelScale,
  );

  return {
    playerScale: clampedScale,
    charScale,
    footRadius,
    eyeHeight,
    lookLift: 1.05 * charScale,
    shoulderLift: 0.92 * charScale,
    walkSpeed,
    jumpSpeed,
    jetpackThrust,
    gravityAccelScale,
    defaultExplorerCamDist,
    minExplorerCamDist,
    maxExplorerCamDist,
  };
}

export interface SurfaceContactResolveParams {
  pos: [number, number, number];
  vel: [number, number, number];
  up: readonly [number, number, number];
  footRadius: number;
  wasGrounded: boolean;
  allowGroundSnap: boolean;
  sampleDensityAndNormal: (
    x: number,
    y: number,
    z: number,
    outNormal: [number, number, number],
  ) => number;
  sampleDensity: (x: number, y: number, z: number) => number;
  findSurfaceRadiusAlongRay?: (dx: number, dy: number, dz: number) => number;
}

export interface SurfaceContactResolveResult {
  grounded: boolean;
  normal: [number, number, number];
  impactSpeed: number;
}

/**
 * Iterative gradient-normalized surface contact & sticky ground-snap solver.
 * Prevents micro-scale characters (down to 1e-12) from tunneling through terrain or
 * oscillating vertically on sloped/curved meshes when |∇density| != 1.
 */
export function resolveScaledSurfaceContact(
  params: SurfaceContactResolveParams,
): SurfaceContactResolveResult {
  const {
    pos,
    vel,
    up,
    footRadius,
    wasGrounded,
    allowGroundSnap,
    sampleDensityAndNormal,
    sampleDensity,
    findSurfaceRadiusAlongRay,
  } = params;
  const safeFoot = Math.max(footRadius, 1e-14);
  const normal: [number, number, number] = [up[0], up[1], up[2]];
  let d = sampleDensityAndNormal(pos[0], pos[1], pos[2], normal);

  const radialVel = vel[0] * up[0] + vel[1] * up[1] + vel[2] * up[2];
  const snapMargin = safeFoot * 2.2;
  const isPenetrating = d > -safeFoot;
  const shouldSnap =
    allowGroundSnap &&
    wasGrounded &&
    radialVel <= safeFoot * 2.5 &&
    d > -(safeFoot + snapMargin);

  if (!isPenetrating && !shouldSnap) {
    return { grounded: false, normal, impactSpeed: 0 };
  }

  const gradProbeH = Math.max(safeFoot * 0.25, 1e-11);
  const tol = safeFoot * 0.004;

  for (let iter = 0; iter < 5; iter++) {
    if (iter > 0) {
      d = sampleDensityAndNormal(pos[0], pos[1], pos[2], normal);
    }
    const err = d + safeFoot;
    if (Math.abs(err) <= tol) break;

    const dPlus = sampleDensity(
      pos[0] + normal[0] * gradProbeH,
      pos[1] + normal[1] * gradProbeH,
      pos[2] + normal[2] * gradProbeH,
    );
    const dMinus = sampleDensity(
      pos[0] - normal[0] * gradProbeH,
      pos[1] - normal[1] * gradProbeH,
      pos[2] - normal[2] * gradProbeH,
    );
    const rawSlope = (dMinus - dPlus) / (2 * gradProbeH);
    const safeSlope = clamp(Number.isFinite(rawSlope) && rawSlope > 0 ? rawSlope : 1.0, 0.2, 6.0);
    const step = clamp(err / safeSlope, -safeFoot * 12.0, safeFoot * 12.0);
    pos[0] += normal[0] * step;
    pos[1] += normal[1] * step;
    pos[2] += normal[2] * step;
  }

  // Deep-penetration radial surface recovery if still buried inside terrain
  d = sampleDensityAndNormal(pos[0], pos[1], pos[2], normal);
  if (d > -safeFoot * 0.4 && findSurfaceRadiusAlongRay) {
    const rCur = Math.hypot(pos[0], pos[1], pos[2]);
    if (rCur > 1e-6) {
      const dx = pos[0] / rCur;
      const dy = pos[1] / rCur;
      const dz = pos[2] / rCur;
      const surfR = findSurfaceRadiusAlongRay(dx, dy, dz);
      const targetR = surfR + safeFoot;
      if (targetR > rCur) {
        pos[0] = dx * targetR;
        pos[1] = dy * targetR;
        pos[2] = dz * targetR;
        for (let iter = 0; iter < 2; iter++) {
          d = sampleDensityAndNormal(pos[0], pos[1], pos[2], normal);
          const err = d + safeFoot;
          if (Math.abs(err) <= tol) break;
          const step = clamp(err, -safeFoot * 4.0, safeFoot * 4.0);
          pos[0] += normal[0] * step;
          pos[1] += normal[1] * step;
          pos[2] += normal[2] * step;
        }
      }
    }
  }

  const vn = vel[0] * normal[0] + vel[1] * normal[1] + vel[2] * normal[2];
  const impactSpeed = vn < 0 ? -vn : 0;
  if (vn < 0 || (shouldSnap && vn > 0)) {
    vel[0] -= normal[0] * vn;
    vel[1] -= normal[1] * vn;
    vel[2] -= normal[2] * vn;
  }

  const normalDotUp = normal[0] * up[0] + normal[1] * up[1] + normal[2] * up[2];
  return {
    grounded: allowGroundSnap && normalDotUp > 0.35,
    normal,
    impactSpeed,
  };
}

/**
 * Computes first-person camera eye position, forward-tilted look vector, and look-at target
 * aligned to the local spherical gravity normal.
 */
export function computeFirstPersonEyePose(
  playerPos: readonly [number, number, number],
  playerUp: readonly [number, number, number],
  forwardTangent: readonly [number, number, number],
  pitchRad: number,
  eyeHeight: number,
): {
  eyePos: [number, number, number];
  lookDir: [number, number, number];
  lookTarget: [number, number, number];
} {
  const uLen = Math.hypot(playerUp[0], playerUp[1], playerUp[2]) || 1;
  const ux = playerUp[0] / uLen;
  const uy = playerUp[1] / uLen;
  const uz = playerUp[2] / uLen;

  const basis = transportCameraForwardOnSphere([ux, uy, uz], forwardTangent, 0);
  const fx = basis.forward[0];
  const fy = basis.forward[1];
  const fz = basis.forward[2];

  const p = clamp(pitchRad, -1.42, 1.48);
  const cosP = Math.cos(p);
  const sinP = Math.sin(p);

  const lx = fx * cosP + ux * sinP;
  const ly = fy * cosP + uy * sinP;
  const lz = fz * cosP + uz * sinP;
  const lLen = Math.hypot(lx, ly, lz) || 1;
  const nlx = lx / lLen;
  const nly = ly / lLen;
  const nlz = lz / lLen;

  const ex = playerPos[0] + ux * eyeHeight;
  const ey = playerPos[1] + uy * eyeHeight;
  const ez = playerPos[2] + uz * eyeHeight;

  return {
    eyePos: [ex, ey, ez],
    lookDir: [nlx, nly, nlz],
    lookTarget: [ex + nlx, ey + nly, ez + nlz],
  };
}

export interface TrackballBasisResult {
  radial: [number, number, number];
  up: [number, number, number];
  right: [number, number, number];
}

function normalizeVec3(
  x: number,
  y: number,
  z: number,
  fx = 0,
  fy = 1,
  fz = 0,
): [number, number, number] {
  const len = Math.hypot(x, y, z);
  if (len < 1e-12 || !Number.isFinite(len)) {
    return [fx, fy, fz];
  }
  return [x / len, y / len, z / len];
}

function rotateUnitAroundUnitAxis(
  vx: number,
  vy: number,
  vz: number,
  ax: number,
  ay: number,
  az: number,
  angleRad: number,
): [number, number, number] {
  if (Math.abs(angleRad) < 1e-12) return [vx, vy, vz];
  const c = Math.cos(angleRad);
  const s = Math.sin(angleRad);
  const dot = vx * ax + vy * ay + vz * az;
  const cx = ay * vz - az * vy;
  const cy = az * vx - ax * vz;
  const cz = ax * vy - ay * vx;
  const oneMinusC = 1 - c;
  const rx = vx * c + cx * s + ax * dot * oneMinusC;
  const ry = vy * c + cy * s + ay * dot * oneMinusC;
  const rz = vz * c + cz * s + az * dot * oneMinusC;
  return normalizeVec3(rx, ry, rz, vx, vy, vz);
}

/**
 * Orthonormal pole-free 3D trackball stepper around a planet/target center.
 * Supports infinite 360° continuous loops over North and South poles without gimbal lock or clamping.
 */
export function stepSphericalTrackballBasis(
  radialDir: readonly [number, number, number],
  upDir: readonly [number, number, number],
  deltaYawRad: number,
  deltaPitchRad: number,
): TrackballBasisResult {
  const r0 = normalizeVec3(radialDir[0], radialDir[1], radialDir[2], 0, 0, 1);
  // Gram-Schmidt orthogonalize up0 against r0
  const dotRU = r0[0] * upDir[0] + r0[1] * upDir[1] + r0[2] * upDir[2];
  let ux = upDir[0] - dotRU * r0[0];
  let uy = upDir[1] - dotRU * r0[1];
  let uz = upDir[2] - dotRU * r0[2];
  if (Math.hypot(ux, uy, uz) < 1e-6) {
    const ax = Math.abs(r0[1]) < 0.8 ? 0 : 1;
    const ay = Math.abs(r0[1]) < 0.8 ? 1 : 0;
    const az = 0;
    const d = r0[0] * ax + r0[1] * ay + r0[2] * az;
    ux = ax - d * r0[0];
    uy = ay - d * r0[1];
    uz = az - d * r0[2];
  }
  const u0 = normalizeVec3(ux, uy, uz, 0, 1, 0);

  // Yaw rotates radial position smoothly around current camera up vector u0
  const r1 = rotateUnitAroundUnitAxis(r0[0], r0[1], r0[2], u0[0], u0[1], u0[2], deltaYawRad);

  // Camera right = camForward (-r1) x u0 = u0 x r1
  const right0 = normalizeVec3(
    u0[1] * r1[2] - u0[2] * r1[1],
    u0[2] * r1[0] - u0[0] * r1[2],
    u0[0] * r1[1] - u0[1] * r1[0],
    1,
    0,
    0,
  );

  // Pitch tilts radialDir toward +u0 while parallel-rotating u0 so continuous 360° polar loops never flip
  const cosP = Math.cos(deltaPitchRad);
  const sinP = Math.sin(deltaPitchRad);
  const rNext = normalizeVec3(
    r1[0] * cosP + u0[0] * sinP,
    r1[1] * cosP + u0[1] * sinP,
    r1[2] * cosP + u0[2] * sinP,
    r1[0],
    r1[1],
    r1[2],
  );
  // Re-orthogonalize uNext strictly against rNext & right0 (uNext = rNext x right0)
  const uRawX = u0[0] * cosP - r1[0] * sinP;
  const uRawY = u0[1] * cosP - r1[1] * sinP;
  const uRawZ = u0[2] * cosP - r1[2] * sinP;
  const dotNext = rNext[0] * uRawX + rNext[1] * uRawY + rNext[2] * uRawZ;
  const uNext = normalizeVec3(
    uRawX - dotNext * rNext[0],
    uRawY - dotNext * rNext[1],
    uRawZ - dotNext * rNext[2],
    u0[0],
    u0[1],
    u0[2],
  );
  const rightNext = normalizeVec3(
    uNext[1] * rNext[2] - uNext[2] * rNext[1],
    uNext[2] * rNext[0] - uNext[0] * rNext[2],
    uNext[0] * rNext[1] - uNext[1] * rNext[0],
    right0[0],
    right0[1],
    right0[2],
  );

  return {
    radial: rNext,
    up: uNext,
    right: rightNext,
  };
}

/**
 * Orthonormal free-flight 6DoF camera stepper allowing pitch loops straight over zenith/nadir.
 */
export function stepFreeFlightBasis(
  forwardDir: readonly [number, number, number],
  upDir: readonly [number, number, number],
  deltaYawRad: number,
  deltaPitchRad: number,
): {
  forward: [number, number, number];
  up: [number, number, number];
  right: [number, number, number];
} {
  const f0 = normalizeVec3(forwardDir[0], forwardDir[1], forwardDir[2], 0, 0, -1);
  const dotFU = f0[0] * upDir[0] + f0[1] * upDir[1] + f0[2] * upDir[2];
  let ux = upDir[0] - dotFU * f0[0];
  let uy = upDir[1] - dotFU * f0[1];
  let uz = upDir[2] - dotFU * f0[2];
  if (Math.hypot(ux, uy, uz) < 1e-6) {
    const ax = Math.abs(f0[1]) < 0.8 ? 0 : 1;
    const ay = Math.abs(f0[1]) < 0.8 ? 1 : 0;
    const d = f0[0] * ax + f0[1] * ay;
    ux = ax - d * f0[0];
    uy = ay - d * f0[1];
    uz = -d * f0[2];
  }
  const u0 = normalizeVec3(ux, uy, uz, 0, 1, 0);
  const f1 = rotateUnitAroundUnitAxis(f0[0], f0[1], f0[2], u0[0], u0[1], u0[2], deltaYawRad);

  const cosP = Math.cos(deltaPitchRad);
  const sinP = Math.sin(deltaPitchRad);
  const fNext = normalizeVec3(
    f1[0] * cosP + u0[0] * sinP,
    f1[1] * cosP + u0[1] * sinP,
    f1[2] * cosP + u0[2] * sinP,
    f1[0],
    f1[1],
    f1[2],
  );
  const uRawX = u0[0] * cosP - f1[0] * sinP;
  const uRawY = u0[1] * cosP - f1[1] * sinP;
  const uRawZ = u0[2] * cosP - f1[2] * sinP;
  const dotNext = fNext[0] * uRawX + fNext[1] * uRawY + fNext[2] * uRawZ;
  const uNext = normalizeVec3(
    uRawX - dotNext * fNext[0],
    uRawY - dotNext * fNext[1],
    uRawZ - dotNext * fNext[2],
    u0[0],
    u0[1],
    u0[2],
  );
  const rightNext = normalizeVec3(
    fNext[1] * uNext[2] - fNext[2] * uNext[1],
    fNext[2] * uNext[0] - fNext[0] * uNext[2],
    fNext[0] * uNext[1] - fNext[1] * uNext[0],
    1,
    0,
    0,
  );
  return { forward: fNext, up: uNext, right: rightNext };
}

export type GyroPitchState = 'zenith' | 'pitch_up' | 'level' | 'pitch_down' | 'nadir';

export type GyroscopeStyleId =
  | 'horizon'
  | 'triaxis_cube'
  | 'gimbal_rings'
  | 'navball_3d'
  | 'hud_reticle'
  | 'vector_axes';

export type CardinalAxisId = '+x' | '-x' | '+y' | '-y' | '+z' | '-z';

export const DEFAULT_GYROSCOPE_STYLE: GyroscopeStyleId = 'horizon';

export const GYROSCOPE_STYLE_OPTIONS: ReadonlyArray<{
  readonly id: GyroscopeStyleId;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
  readonly accentHex: string;
}> = [
  {
    id: 'horizon',
    label: '航空地平线球',
    shortLabel: '地平线',
    desc: '经典双色天空/大地俯仰滚转人工地平线仪',
    accentHex: '#38bdf8',
  },
  {
    id: 'triaxis_cube',
    label: 'CAD 三轴坐标球',
    shortLabel: 'XYZ球',
    desc: '可点击 +X/-X/+Y/-Y/+Z/-Z 轴向的一键正交对齐三维坐标球',
    accentHex: '#f43f5e',
  },
  {
    id: 'gimbal_rings',
    label: '机械三轴万向节',
    shortLabel: '万向节',
    desc: 'X(俯仰)/Y(偏航)/Z(滚转)三层同心机械陀螺仪万向节环',
    accentHex: '#fbbf24',
  },
  {
    id: 'navball_3d',
    label: '航天3D经纬导航球',
    shortLabel: '导航球',
    desc: '实时三维经纬线网格投影 + XYZ空间矢量指针导航球',
    accentHex: '#2dd4bf',
  },
  {
    id: 'hud_reticle',
    label: 'HUD 平视准星梯',
    shortLabel: 'HUD梯',
    desc: '战斗机级透明航向刻度带、滚转弧与姿态准星梯',
    accentHex: '#34d399',
  },
  {
    id: 'vector_axes',
    label: '正交XYZ矢量读数仪',
    shortLabel: 'XYZ矢量',
    desc: '高精度三维 R/G/B 单位基矢投影与世界坐标系欧拉角实时读数',
    accentHex: '#a78bfa',
  },
];

export function resolveGyroscopeStyle(v: unknown): GyroscopeStyleId {
  if (
    v === 'horizon' ||
    v === 'triaxis_cube' ||
    v === 'gimbal_rings' ||
    v === 'navball_3d' ||
    v === 'hud_reticle' ||
    v === 'vector_axes'
  ) {
    return v;
  }
  return DEFAULT_GYROSCOPE_STYLE;
}

export function getNextGyroscopeStyle(cur: GyroscopeStyleId): GyroscopeStyleId {
  const idx = GYROSCOPE_STYLE_OPTIONS.findIndex((o) => o.id === cur);
  const next = idx < 0 ? 0 : (idx + 1) % GYROSCOPE_STYLE_OPTIONS.length;
  return GYROSCOPE_STYLE_OPTIONS[next].id;
}

export interface ProjectedWorldAxis {
  readonly id: CardinalAxisId;
  readonly label: string;
  readonly color: string;
  /** Screen horizontal component [-1..1] */
  readonly sx: number;
  /** Screen vertical component [-1..1] (+up) */
  readonly sy: number;
  /** Depth toward camera [-1..1] (+towards viewer) */
  readonly depth: number;
}

export interface CameraBasisAxesProjection {
  readonly camRight: [number, number, number];
  readonly camUp: [number, number, number];
  readonly camForward: [number, number, number];
  readonly axes: readonly ProjectedWorldAxis[];
  readonly eulerXDeg: number;
  readonly eulerYDeg: number;
  readonly eulerZDeg: number;
}

/**
 * Projects world XYZ axes (+/-) into camera view basis so 3D gizmos (ViewCube, Triad, Navball)
 * render exact frame-coherent 3D orientation with depth sorting and axis-snap mapping.
 */
export function computeCameraBasisAxes(
  camForward: readonly [number, number, number],
  camUp: readonly [number, number, number],
): CameraBasisAxesProjection {
  const fwd = normalizeVec3(camForward[0], camForward[1], camForward[2], 0, 0, -1);
  const dotFU = fwd[0] * camUp[0] + fwd[1] * camUp[1] + fwd[2] * camUp[2];
  let ux = camUp[0] - dotFU * fwd[0];
  let uy = camUp[1] - dotFU * fwd[1];
  let uz = camUp[2] - dotFU * fwd[2];
  if (Math.hypot(ux, uy, uz) < 1e-5) {
    ux = 0;
    uy = Math.abs(fwd[1]) < 0.8 ? 1 : 0;
    uz = Math.abs(fwd[1]) < 0.8 ? 0 : -1;
  }
  const cUp = normalizeVec3(ux, uy, uz, 0, 1, 0);
  // right = fwd x cUp
  const cRight = normalizeVec3(
    fwd[1] * cUp[2] - fwd[2] * cUp[1],
    fwd[2] * cUp[0] - fwd[0] * cUp[2],
    fwd[0] * cUp[1] - fwd[1] * cUp[0],
    1,
    0,
    0,
  );

  const projectVec = (
    vx: number,
    vy: number,
    vz: number,
  ): { sx: number; sy: number; depth: number } => ({
    sx: vx * cRight[0] + vy * cRight[1] + vz * cRight[2],
    sy: vx * cUp[0] + vy * cUp[1] + vz * cUp[2],
    // +depth means pointing toward the camera (opposite fwd)
    depth: -(vx * fwd[0] + vy * fwd[1] + vz * fwd[2]),
  });

  const axes: ProjectedWorldAxis[] = [
    { id: '+x', label: 'X', color: '#f87171', ...projectVec(1, 0, 0) },
    { id: '-x', label: '-X', color: '#991b1b', ...projectVec(-1, 0, 0) },
    { id: '+y', label: 'Y', color: '#4ade80', ...projectVec(0, 1, 0) },
    { id: '-y', label: '-Y', color: '#166534', ...projectVec(0, -1, 0) },
    { id: '+z', label: 'Z', color: '#60a5fa', ...projectVec(0, 0, 1) },
    { id: '-z', label: '-Z', color: '#1e40af', ...projectVec(0, 0, -1) },
  ];

  // World XYZ Euler approximation of camera view direction (YXZ style)
  const eulerXDeg = Number(((Math.asin(clamp(fwd[1], -1, 1)) * 180) / Math.PI).toFixed(1));
  const eulerYDeg = Number(
    ((((Math.atan2(fwd[0], -fwd[2]) * 180) / Math.PI) + 360) % 360).toFixed(1),
  );
  const eulerZDeg = Number(
    ((Math.atan2(cRight[1], cUp[1]) * 180) / Math.PI).toFixed(1),
  );

  return {
    camRight: cRight,
    camUp: cUp,
    camForward: fwd,
    axes,
    eulerXDeg,
    eulerYDeg,
    eulerZDeg,
  };
}

export function getCardinalAxisViewBasis(axis: CardinalAxisId): {
  radialDir: [number, number, number];
  upVec: [number, number, number];
  yawRad: number;
  pitchRad: number;
  label: string;
} {
  switch (axis) {
    case '+x':
      return {
        radialDir: [1, 0, 0],
        upVec: [0, 1, 0],
        yawRad: 0,
        pitchRad: 0,
        label: '右视 +X',
      };
    case '-x':
      return {
        radialDir: [-1, 0, 0],
        upVec: [0, 1, 0],
        yawRad: Math.PI,
        pitchRad: 0,
        label: '左视 -X',
      };
    case '+y':
      return {
        radialDir: [0, 1, 0],
        upVec: [0, 0, -1],
        yawRad: 0,
        pitchRad: 1.48,
        label: '顶视 +Y',
      };
    case '-y':
      return {
        radialDir: [0, -1, 0],
        upVec: [0, 0, 1],
        yawRad: 0,
        pitchRad: -1.48,
        label: '底视 -Y',
      };
    case '+z':
      return {
        radialDir: [0, 0, 1],
        upVec: [0, 1, 0],
        yawRad: Math.PI * 0.5,
        pitchRad: 0,
        label: '前视 +Z',
      };
    case '-z':
    default:
      return {
        radialDir: [0, 0, -1],
        upVec: [0, 1, 0],
        yawRad: -Math.PI * 0.5,
        pitchRad: 0,
        label: '后视 -Z',
      };
  }
}

export interface CameraGyroscopeAttitude {
  /** Signed pitch angle relative to local spherical horizon in degrees (-90° looking straight down .. +90° looking straight up) */
  pitchDeg: number;
  /** Roll / bank angle relative to local planetary gravity up in degrees (-180..180, positive = right wing down) */
  rollDeg: number;
  /** Compass heading azimuth clockwise from planetary North in degrees [0, 360) */
  headingDeg: number;
  /** True when camera up vector points opposite planetary zenith (upside-down polar loop) */
  isInverted: boolean;
  pitchState: GyroPitchState;
  pitchLabel: string;
}

/**
 * Computes real-time artificial-horizon gyroscope telemetry (pitch, roll, compass heading,
 * and upside-down inversion) of the active 3D camera relative to the local planetary gravity normal.
 */
export function computeCameraGyroscopeAttitude(
  camPos: readonly [number, number, number],
  camForward: readonly [number, number, number],
  camUp: readonly [number, number, number],
  localUpFallback: readonly [number, number, number] = [0, 1, 0],
): CameraGyroscopeAttitude {
  const posR = Math.hypot(camPos[0], camPos[1], camPos[2]);
  const up =
    posR > 1e-4
      ? ([camPos[0] / posR, camPos[1] / posR, camPos[2] / posR] as const)
      : normalizeVec3(localUpFallback[0], localUpFallback[1], localUpFallback[2], 0, 1, 0);

  const fwd = normalizeVec3(camForward[0], camForward[1], camForward[2], 0, 0, -1);
  const cUp = normalizeVec3(camUp[0], camUp[1], camUp[2], up[0], up[1], up[2]);

  const sinPitch = clamp(fwd[0] * up[0] + fwd[1] * up[1] + fwd[2] * up[2], -1, 1);
  const pitchDeg = Number(((Math.asin(sinPitch) * 180) / Math.PI).toFixed(1));

  // Camera right = fwd x cUp
  const camRight = normalizeVec3(
    fwd[1] * cUp[2] - fwd[2] * cUp[1],
    fwd[2] * cUp[0] - fwd[0] * cUp[2],
    fwd[0] * cUp[1] - fwd[1] * cUp[0],
    1,
    0,
    0,
  );
  const cUpDotGravity = cUp[0] * up[0] + cUp[1] * up[1] + cUp[2] * up[2];
  const camRightDotGravity = camRight[0] * up[0] + camRight[1] * up[1] + camRight[2] * up[2];
  const rollDegRaw = (Math.atan2(-camRightDotGravity, cUpDotGravity) * 180) / Math.PI;
  const rollDeg = Number(rollDegRaw.toFixed(1));
  const isInverted = cUpDotGravity < -0.05;

  // Horizontal tangent projection for heading (fallback to camera up/down if looking straight zenith/nadir)
  let hx = fwd[0] - sinPitch * up[0];
  let hy = fwd[1] - sinPitch * up[1];
  let hz = fwd[2] - sinPitch * up[2];
  if (Math.hypot(hx, hy, hz) < 1e-4) {
    const refVec = sinPitch >= 0 ? [-cUp[0], -cUp[1], -cUp[2]] : cUp;
    const rd = refVec[0] * up[0] + refVec[1] * up[1] + refVec[2] * up[2];
    hx = refVec[0] - rd * up[0];
    hy = refVec[1] - rd * up[1];
    hz = refVec[2] - rd * up[2];
  }
  const horiz = normalizeVec3(hx, hy, hz, 0, 0, -1);

  // Local ENU tangent basis: East = poleY x up, North = up x East
  let ex = up[2];
  let ey = 0;
  let ez = -up[0];
  const eLen = Math.hypot(ex, ez);
  if (eLen < 1e-4) {
    ex = 1;
    ey = 0;
    ez = 0;
  } else {
    ex /= eLen;
    ez /= eLen;
  }
  const nx = up[1] * ez - up[2] * ey;
  const ny = up[2] * ex - up[0] * ez;
  const nz = up[0] * ey - up[1] * ex;

  const compE = horiz[0] * ex + horiz[1] * ey + horiz[2] * ez;
  const compN = horiz[0] * nx + horiz[1] * ny + horiz[2] * nz;
  const headingDeg = Number((((Math.atan2(compE, compN) * 180) / Math.PI + 360) % 360).toFixed(0));

  let pitchState: GyroPitchState = 'level';
  let pitchLabel = '平视地平';
  if (pitchDeg >= 52) {
    pitchState = 'zenith';
    pitchLabel = '仰视天顶';
  } else if (pitchDeg > 6) {
    pitchState = 'pitch_up';
    pitchLabel = '抬头仰视';
  } else if (pitchDeg <= -52) {
    pitchState = 'nadir';
    pitchLabel = '垂向俯视';
  } else if (pitchDeg < -6) {
    pitchState = 'pitch_down';
    pitchLabel = '低头俯视';
  }

  return {
    pitchDeg,
    rollDeg,
    headingDeg,
    isInverted,
    pitchState,
    pitchLabel,
  };
}

/**
 * Asymmetric occlusion spring-arm solver for Smart Camera: snaps inward rapidly when terrain
 * or obstacles intrude between camera and character, and extends back gently once unobstructed.
 */
export function computeSmartCameraSpringDistance(
  prevSafeDist: number,
  desiredDist: number,
  hitDistOrNull: number | null,
  minSafeDist: number,
  dt: number,
): number {
  const safeMin = Math.max(1e-12, Math.min(minSafeDist, desiredDist));
  const obstructedTarget =
    hitDistOrNull !== null && hitDistOrNull < desiredDist
      ? clamp(hitDistOrNull, safeMin, desiredDist)
      : desiredDist;

  const prev = clamp(
    Number.isFinite(prevSafeDist) && prevSafeDist > 0 ? prevSafeDist : desiredDist,
    safeMin,
    Math.max(desiredDist, prevSafeDist || desiredDist),
  );
  const clampedDt = clamp(dt, 0, 0.1);
  if (obstructedTarget < prev) {
    const pullInAlpha = 1 - Math.exp(-24 * clampedDt);
    return prev + (obstructedTarget - prev) * pullInAlpha;
  }
  const extendAlpha = 1 - Math.exp(-5.5 * clampedDt);
  return prev + (obstructedTarget - prev) * extendAlpha;
}

export function clampGyroHudOffset(
  offset: { x: number; y: number } | null | undefined,
  containerWidth: number,
  containerHeight: number,
  hudWidth: number,
  hudHeight: number,
  margin = 4,
): { x: number; y: number } | null {
  if (!offset || !Number.isFinite(offset.x) || !Number.isFinite(offset.y)) {
    return null;
  }
  const safeW = Math.max(margin * 2 + 1, containerWidth);
  const safeH = Math.max(margin * 2 + 1, containerHeight);
  const maxX = Math.max(margin, safeW - Math.max(24, hudWidth) - margin);
  const maxY = Math.max(margin, safeH - Math.max(24, hudHeight) - margin);
  return {
    x: Math.round(clamp(offset.x, margin, maxX)),
    y: Math.round(clamp(offset.y, margin, maxY)),
  };
}



