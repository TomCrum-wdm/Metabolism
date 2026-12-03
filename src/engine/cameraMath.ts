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


