import type { PlanetSeedConfig } from './voxelPlanet';

export const PLANET_PHYSICAL_RADIUS_M = 6_371_000; // 6,371 km reference planetary scale

export type ScaleUnitId = '万公里' | '公里' | '米' | '厘米';

export type FractalScaleTierId =
  | 'deep_space_halo'
  | 'orbital_continents'
  | 'low_canyons'
  | 'surface_rocks_fissures'
  | 'micro_biota';

export interface DynamicScaleReadout {
  unitLabel: ScaleUnitId;
  formattedAltitude: string;
  scaleBarLabel: string;
  scaleBarWidthPct: number;
  tierId: FractalScaleTierId;
  tierLabel: string;
  octaves: number;
}

export type FractalCelestialKind = 'star' | 'planet' | 'ringed_giant' | 'moon' | 'galaxy';

export type FractalCelestialBodyId =
  | 'terra'
  | 'kronos'
  | 'ignis'
  | 'cryo'
  | 'helios'
  | 'andromeda';

export interface FractalCelestialBody {
  id: FractalCelestialBodyId;
  name: string;
  code: string;
  kind: FractalCelestialKind;
  kindLabel: string;
  pos: [number, number, number];
  radius: number;
  ringOuterRadius?: number;
  ringNormal?: [number, number, number];
  skyDirection?: [number, number, number];
  accentColor: string;
  shaderIndex: number;
  minAltitudeM: number;
  defaultOrbitAltM: number;
}

export const SUN_WORLD_DIR: [number, number, number] = norm3([0.74, 0.42, 0.52]);

export const FRACTAL_CELESTIAL_BODIES: readonly FractalCelestialBody[] = [
  {
    id: 'terra',
    name: '分形母星',
    code: 'TERRA-01',
    kind: 'planet',
    kindLabel: '类地分形行星',
    pos: [0, 0, 0],
    radius: 1.0,
    accentColor: '#38bdf8',
    shaderIndex: 0,
    minAltitudeM: 0.006,
    defaultOrbitAltM: 5_200_000,
  },
  {
    id: 'kronos',
    name: '泰坦环星',
    code: 'KRONOS-IX',
    kind: 'ringed_giant',
    kindLabel: '分形光环巨星',
    pos: [7.4, -0.4, -12.5],
    radius: 1.35,
    ringOuterRadius: 3.45,
    ringNormal: norm3([0.24, 0.92, 0.30]),
    accentColor: '#eab308',
    shaderIndex: 1,
    minAltitudeM: 320_000,
    defaultOrbitAltM: 4_800_000,
  },
  {
    id: 'ignis',
    name: '熔岩裂星',
    code: 'IGNIS-V',
    kind: 'planet',
    kindLabel: '分形熔岩行星',
    pos: [-9.5, -2.1, -4.2],
    radius: 0.72,
    accentColor: '#f97316',
    shaderIndex: 2,
    minAltitudeM: 180_000,
    defaultOrbitAltM: 3_400_000,
  },
  {
    id: 'cryo',
    name: '极冰卫星',
    code: 'CRYO-LUNA',
    kind: 'moon',
    kindLabel: '分形冰晶卫星',
    pos: [-2.1, 1.35, -1.2],
    radius: 0.26,
    accentColor: '#a5f3fc',
    shaderIndex: 3,
    minAltitudeM: 90_000,
    defaultOrbitAltM: 1_900_000,
  },
  {
    id: 'helios',
    name: '赫利俄斯',
    code: 'HELIOS-PRIME',
    kind: 'star',
    kindLabel: '等离子日冕恒星',
    pos: [SUN_WORLD_DIR[0] * 34.0, SUN_WORLD_DIR[1] * 34.0, SUN_WORLD_DIR[2] * 34.0],
    radius: 3.2,
    skyDirection: SUN_WORLD_DIR,
    accentColor: '#fbbf24',
    shaderIndex: 4,
    minAltitudeM: 14_000_000,
    defaultOrbitAltM: 24_000_000,
  },
  {
    id: 'andromeda',
    name: '涡旋星系',
    code: 'ANDROMEDA-F',
    kind: 'galaxy',
    kindLabel: '分形螺旋星系',
    pos: [-0.78 * 95.0, 0.08 * 95.0, -0.62 * 95.0],
    radius: 14.0,
    skyDirection: norm3([-0.78, 0.08, -0.62]),
    accentColor: '#818cf8',
    shaderIndex: 5,
    minAltitudeM: 40_000_000,
    defaultOrbitAltM: 52_000_000,
  },
];

export function getFractalCelestialBody(id: FractalCelestialBodyId): FractalCelestialBody {
  return FRACTAL_CELESTIAL_BODIES.find((b) => b.id === id) ?? FRACTAL_CELESTIAL_BODIES[0];
}

export function computeDynamicScaleBar(altitudeMeters: number): DynamicScaleReadout {
  const alt = Math.max(0.004, Number.isFinite(altitudeMeters) ? altitudeMeters : 1000);

  let unitLabel: ScaleUnitId = '米';
  let formattedAltitude = '';
  let scaleSpanM = 1;

  if (alt >= 10_000_000) {
    unitLabel = '万公里';
    const wanKm = alt / 10_000_000;
    formattedAltitude = `${wanKm >= 10 ? wanKm.toFixed(1) : wanKm.toFixed(2)} 万公里`;
    scaleSpanM = Math.pow(10, Math.floor(Math.log10(alt * 0.45)));
  } else if (alt >= 1_000) {
    unitLabel = '公里';
    const km = alt / 1_000;
    formattedAltitude = `${km >= 100 ? km.toFixed(0) : km >= 10 ? km.toFixed(1) : km.toFixed(2)} 公里`;
    scaleSpanM = Math.pow(10, Math.floor(Math.log10(alt * 0.45)));
  } else if (alt >= 1.0) {
    unitLabel = '米';
    formattedAltitude = `${alt >= 100 ? alt.toFixed(0) : alt >= 10 ? alt.toFixed(1) : alt.toFixed(2)} 米`;
    scaleSpanM = Math.pow(10, Math.floor(Math.log10(alt * 0.45)));
  } else {
    unitLabel = '厘米';
    const cm = alt * 100;
    formattedAltitude = `${cm >= 10 ? cm.toFixed(1) : cm.toFixed(2)} 厘米`;
    scaleSpanM = Math.max(0.01, Math.pow(10, Math.floor(Math.log10(alt * 0.45))));
  }

  const refSpan = scaleSpanM;
  let scaleBarLabel = '';
  if (unitLabel === '万公里') {
    scaleBarLabel = `${Number((refSpan / 10_000_000).toPrecision(2))} 万公里`;
  } else if (unitLabel === '公里') {
    scaleBarLabel = `${Number((refSpan / 1_000).toPrecision(2))} 公里`;
  } else if (unitLabel === '米') {
    scaleBarLabel = `${Number(refSpan.toPrecision(2))} 米`;
  } else {
    scaleBarLabel = `${Number((refSpan * 100).toPrecision(2))} 厘米`;
  }

  const ratio = Math.min(1, Math.max(0.25, refSpan / Math.max(0.002, alt * 0.6)));
  const scaleBarWidthPct = Math.round(28 + ratio * 52);

  let tierId: FractalScaleTierId;
  let tierLabel: string;
  let octaves: number;

  if (alt >= 3_200_000) {
    tierId = 'deep_space_halo';
    tierLabel = '太空远景 · 多星系轨道';
    octaves = 3;
  } else if (alt >= 18_000) {
    tierId = 'orbital_continents';
    tierLabel = '轨道视角 · 大陆云层';
    octaves = 7;
  } else if (alt >= 450) {
    tierId = 'low_canyons';
    tierLabel = '低空巡航 · 山脉峡谷';
    octaves = 11;
  } else if (alt >= 14) {
    tierId = 'surface_rocks_fissures';
    tierLabel = '贴近地表 · 岩石裂隙';
    octaves = 14;
  } else {
    tierId = 'micro_biota';
    tierLabel = '极近尺度 · 异星植被与小型生物';
    octaves = 18;
  }

  return {
    unitLabel,
    formattedAltitude,
    scaleBarLabel,
    scaleBarWidthPct,
    tierId,
    tierLabel,
    octaves,
  };
}

export interface FractalFlightInput {
  yawLeft: boolean;
  yawRight: boolean;
  pitchUp: boolean;
  pitchDown: boolean;
  rollLeft: boolean;
  rollRight: boolean;
  throttleForward: boolean;
  throttleReverse: boolean;
  boost: boolean;
  fireLaser: boolean;
}

export interface FractalPlanet6DoFState {
  dir: [number, number, number];
  forward: [number, number, number];
  up: [number, number, number];
  right: [number, number, number];
  altitudeMeters: number;
  // Double-precision surface coordinates in meters for jitter-free infinite cascade zoom
  tanMetersX: number;
  tanMetersZ: number;
  shrinkFactor: number;
  speedScale: number;
  timeSec: number;
  laserTimer: number;
  sunDir: [number, number, number];
  // Starship instrumentation & multi-planet navigation fields
  focusedBodyId: FractalCelestialBodyId;
  shipSpeedMps: number;
  verticalSpeedMps: number;
  throttlePct: number;
  laserHeat: number;
  warpTimer: number;
}

function norm3(v: [number, number, number]): [number, number, number] {
  const len = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / len, v[1] / len, v[2] / len];
}

function dot3(a: [number, number, number], b: [number, number, number]): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross3(
  a: [number, number, number],
  b: [number, number, number],
): [number, number, number] {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function rotateAroundAxis(
  v: [number, number, number],
  axis: [number, number, number],
  angle: number,
): [number, number, number] {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const d = dot3(v, axis);
  const cr = cross3(axis, v);
  return [
    v[0] * c + cr[0] * s + axis[0] * d * (1 - c),
    v[1] * c + cr[1] * s + axis[1] * d * (1 - c),
    v[2] * c + cr[2] * s + axis[2] * d * (1 - c),
  ];
}

function reorthonormalizeFrame(state: FractalPlanet6DoFState): void {
  state.forward = norm3(state.forward);
  state.right = norm3(cross3(state.forward, state.up));
  state.up = norm3(cross3(state.right, state.forward));
}

export function computePlanetLocalEnuBasis(dir: [number, number, number]): {
  east: [number, number, number];
  up: [number, number, number];
  north: [number, number, number];
} {
  const up = norm3(dir);
  const ref: [number, number, number] = Math.abs(up[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const east = norm3(cross3(ref, up));
  const north = norm3(cross3(up, east));
  return { east, up, north };
}

export function projectVectorToLocalEnu(
  v: [number, number, number],
  enu: {
    east: [number, number, number];
    up: [number, number, number];
    north: [number, number, number];
  },
): [number, number, number] {
  return [dot3(v, enu.east), dot3(v, enu.up), dot3(v, enu.north)];
}

export function computeOrbitalWorldPos(state: FractalPlanet6DoFState): [number, number, number] {
  const body = getFractalCelestialBody(state.focusedBodyId ?? 'terra');
  if (body.id === 'andromeda') {
    return [
      -body.skyDirection![0] * 18.0 + state.dir[0] * (state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M),
      -body.skyDirection![1] * 18.0 + state.dir[1] * (state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M),
      -body.skyDirection![2] * 18.0 + state.dir[2] * (state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M),
    ];
  }
  const rOrbit = body.radius + state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M;
  return [
    body.pos[0] + state.dir[0] * rOrbit,
    body.pos[1] + state.dir[1] * rOrbit,
    body.pos[2] + state.dir[2] * rOrbit,
  ];
}

export function createInitialFractalFlightState(): FractalPlanet6DoFState {
  const dir: [number, number, number] = norm3([0.22, 0.35, 0.91]);
  const forward: [number, number, number] = norm3([-dir[0], -dir[1] - 0.05, -dir[2]]);
  const right = norm3(cross3(forward, [0, 1, 0]));
  const up = norm3(cross3(right, forward));

  return {
    dir,
    forward,
    up,
    right,
    altitudeMeters: 5_200_000,
    tanMetersX: dir[0] * PLANET_PHYSICAL_RADIUS_M,
    tanMetersZ: dir[2] * PLANET_PHYSICAL_RADIUS_M,
    shrinkFactor: 1.0,
    speedScale: 1.0,
    timeSec: 0,
    laserTimer: 0,
    sunDir: [...SUN_WORLD_DIR],
    focusedBodyId: 'terra',
    shipSpeedMps: 0,
    verticalSpeedMps: 0,
    throttlePct: 0,
    laserHeat: 0,
    warpTimer: 0,
  };
}

export function triggerFractalLaser(state: FractalPlanet6DoFState): void {
  state.laserTimer = 0.45;
  state.laserHeat = Math.min(1.0, (state.laserHeat ?? 0) + 0.14);
}

export function triggerFractalWarpPulse(
  state: FractalPlanet6DoFState,
  durationSec = 1.45,
): void {
  state.warpTimer = Math.max(state.warpTimer ?? 0, durationSec);
}

export function shrinkObserverStep(state: FractalPlanet6DoFState, factor = 0.25): void {
  const body = getFractalCelestialBody(state.focusedBodyId ?? 'terra');
  const minAlt = body.id === 'terra' ? 0.006 : body.minAltitudeM;
  state.altitudeMeters = Math.max(minAlt, state.altitudeMeters * factor);
  state.shrinkFactor = Math.min(
    1e9,
    Math.max(1e-2, PLANET_PHYSICAL_RADIUS_M / Math.max(0.006, state.altitudeMeters)),
  );
}

export function expandObserverStep(state: FractalPlanet6DoFState, factor = 4.0): void {
  state.altitudeMeters = Math.min(80_000_000, state.altitudeMeters * factor);
  state.shrinkFactor = Math.min(
    1e9,
    Math.max(1e-2, PLANET_PHYSICAL_RADIUS_M / Math.max(0.006, state.altitudeMeters)),
  );
}

export function slewShipTowardCelestialBody(
  state: FractalPlanet6DoFState,
  targetId: FractalCelestialBodyId,
  blend = 1.0,
): void {
  const body = getFractalCelestialBody(targetId);
  const camWorld = computeOrbitalWorldPos(state);
  let targetDir: [number, number, number];

  if (body.id === 'andromeda' && body.skyDirection) {
    targetDir = body.skyDirection;
  } else if (body.id === 'helios' && body.skyDirection) {
    targetDir = norm3([
      body.pos[0] - camWorld[0],
      body.pos[1] - camWorld[1],
      body.pos[2] - camWorld[2],
    ]);
  } else {
    const dx = body.pos[0] - camWorld[0];
    const dy = body.pos[1] - camWorld[1];
    const dz = body.pos[2] - camWorld[2];
    const len = Math.hypot(dx, dy, dz);
    targetDir = len > 1e-4 ? [dx / len, dy / len, dz / len] : norm3([-state.dir[0], -state.dir[1], -state.dir[2]]);
  }

  const t = Math.max(0, Math.min(1, blend));
  const nextFwd = norm3([
    state.forward[0] * (1 - t) + targetDir[0] * t,
    state.forward[1] * (1 - t) + targetDir[1] * t,
    state.forward[2] * (1 - t) + targetDir[2] * t,
  ]);
  const refUp: [number, number, number] = Math.abs(nextFwd[1]) > 0.94 ? [0, 0, -1] : [0, 1, 0];
  state.forward = nextFwd;
  state.right = norm3(cross3(state.forward, refUp));
  state.up = norm3(cross3(state.right, state.forward));
}

export function warpShipToCelestialBody(
  state: FractalPlanet6DoFState,
  targetId: FractalCelestialBodyId,
): void {
  const body = getFractalCelestialBody(targetId);
  state.focusedBodyId = body.id;
  state.shipSpeedMps = 0;
  state.verticalSpeedMps = 0;
  state.throttlePct = 0;
  state.warpTimer = 1.45;

  if (body.id === 'terra') {
    state.dir = norm3([0.22, 0.35, 0.91]);
    state.altitudeMeters = body.defaultOrbitAltM;
    state.forward = norm3([-state.dir[0], -state.dir[1] - 0.05, -state.dir[2]]);
  } else if (body.id === 'andromeda') {
    const sd = body.skyDirection ?? norm3([-0.78, 0.08, -0.62]);
    state.focusedBodyId = 'terra';
    state.dir = norm3([-sd[0], 0.28, -sd[2]]);
    state.altitudeMeters = 24_000_000;
    state.forward = sd;
  } else if (body.id === 'helios') {
    state.dir = norm3([-SUN_WORLD_DIR[0], 0.24, -SUN_WORLD_DIR[2]]);
    state.altitudeMeters = 18_000_000;
    state.forward = norm3([
      body.pos[0] - state.dir[0] * (body.radius + state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M),
      body.pos[1] - state.dir[1] * (body.radius + state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M),
      body.pos[2] - state.dir[2] * (body.radius + state.altitudeMeters / PLANET_PHYSICAL_RADIUS_M),
    ]);
  } else {
    // Approach kronos, ignis, or cryo cleanly from sunlit 3/4 side
    const offsetDir = norm3([
      SUN_WORLD_DIR[0] * 0.55 - 0.25,
      0.26,
      SUN_WORLD_DIR[2] * 0.55 + 0.52,
    ]);
    state.dir = offsetDir;
    state.altitudeMeters = body.defaultOrbitAltM;
    state.forward = norm3([-offsetDir[0], -offsetDir[1] - 0.04, -offsetDir[2]]);
  }

  const refUp: [number, number, number] = Math.abs(state.forward[1]) > 0.94 ? [0, 0, -1] : [0, 1, 0];
  state.right = norm3(cross3(state.forward, refUp));
  state.up = norm3(cross3(state.right, state.forward));
}

export function stepFractalFlight6DoF(
  state: FractalPlanet6DoFState,
  input: FractalFlightInput,
  dtSec: number,
  autoOrbit = false,
): void {
  const dt = Math.min(0.05, Math.max(0.002, dtSec));
  state.timeSec += dt;
  if (state.laserTimer > 0) {
    state.laserTimer = Math.max(0, state.laserTimer - dt);
  }
  if ((state.warpTimer ?? 0) > 0) {
    state.warpTimer = Math.max(0, (state.warpTimer ?? 0) - dt);
  }
  if (input.fireLaser) {
    state.laserTimer = Math.max(state.laserTimer, 0.18);
    state.laserHeat = Math.min(1.0, (state.laserHeat ?? 0) + dt * 0.45);
  } else {
    state.laserHeat = Math.max(0, (state.laserHeat ?? 0) - dt * 0.35);
  }

  const anyFlightInput =
    input.yawLeft ||
    input.yawRight ||
    input.pitchUp ||
    input.pitchDown ||
    input.rollLeft ||
    input.rollRight ||
    input.throttleForward ||
    input.throttleReverse;

  if (autoOrbit && !anyFlightInput) {
    const orbitStep = dt * 0.045;
    state.dir = norm3(rotateAroundAxis(state.dir, [0, 1, 0], orbitStep));
    state.forward = norm3(rotateAroundAxis(state.forward, [0, 1, 0], orbitStep));
    state.up = norm3(rotateAroundAxis(state.up, [0, 1, 0], orbitStep));
    reorthonormalizeFrame(state);
    state.tanMetersX += state.altitudeMeters * 0.015 * dt;
    state.shipSpeedMps = Math.max(0, state.altitudeMeters * 0.045);
    state.verticalSpeedMps = 0;
    state.throttlePct = 14;
    return;
  }

  const rotRate = 1.45 * dt;
  if (input.yawLeft) {
    state.forward = norm3(rotateAroundAxis(state.forward, state.up, rotRate));
  }
  if (input.yawRight) {
    state.forward = norm3(rotateAroundAxis(state.forward, state.up, -rotRate));
  }
  if (input.pitchUp) {
    state.forward = norm3(rotateAroundAxis(state.forward, state.right, rotRate));
    state.up = norm3(rotateAroundAxis(state.up, state.right, rotRate));
  }
  if (input.pitchDown) {
    state.forward = norm3(rotateAroundAxis(state.forward, state.right, -rotRate));
    state.up = norm3(rotateAroundAxis(state.up, state.right, -rotRate));
  }
  if (input.rollLeft) {
    state.up = norm3(rotateAroundAxis(state.up, state.forward, -rotRate * 1.25));
  }
  if (input.rollRight) {
    state.up = norm3(rotateAroundAxis(state.up, state.forward, rotRate * 1.25));
  }
  reorthonormalizeFrame(state);

  const boostMult = input.boost ? 2.8 : 1.0;
  const throttleSign = (input.throttleForward ? 1 : 0) - (input.throttleReverse ? 1 : 0);
  if (throttleSign !== 0) {
    const body = getFractalCelestialBody(state.focusedBodyId ?? 'terra');
    const minAlt = body.id === 'terra' ? 0.006 : body.minAltitudeM;
    const speedMetersPerSec = Math.max(0.25, state.altitudeMeters * 0.96) * boostMult;
    const moveStepMeters = speedMetersPerSec * throttleSign * dt;
    const radialComp = dot3(state.forward, state.dir);

    const nextAlt = state.altitudeMeters + radialComp * moveStepMeters;
    state.altitudeMeters = Math.max(minAlt, Math.min(90_000_000, nextAlt));

    const tanX = state.forward[0] - state.dir[0] * radialComp;
    const tanY = state.forward[1] - state.dir[1] * radialComp;
    const tanZ = state.forward[2] - state.dir[2] * radialComp;

    const enu = computePlanetLocalEnuBasis(state.dir);
    state.tanMetersX += dot3([tanX, tanY, tanZ], enu.east) * moveStepMeters;
    state.tanMetersZ += dot3([tanX, tanY, tanZ], enu.north) * moveStepMeters;

    const angularScale = moveStepMeters / (PLANET_PHYSICAL_RADIUS_M * Math.max(0.25, body.radius));
    state.dir = norm3([
      state.dir[0] + tanX * angularScale,
      state.dir[1] + tanY * angularScale,
      state.dir[2] + tanZ * angularScale,
    ]);

    state.shipSpeedMps = speedMetersPerSec;
    state.verticalSpeedMps = radialComp * speedMetersPerSec * throttleSign;
    state.throttlePct = input.boost ? 100 : throttleSign > 0 ? 72 : -55;
  } else {
    state.shipSpeedMps = 0;
    state.verticalSpeedMps = 0;
    state.throttlePct = 0;
  }
}

export function applyCameraLookDelta6DoF(
  state: FractalPlanet6DoFState,
  dxNorm: number,
  dyNorm: number,
): void {
  const yawAngle = -dxNorm * 2.2;
  const pitchAngle = -dyNorm * 1.8;
  state.forward = norm3(rotateAroundAxis(state.forward, state.up, yawAngle));
  state.right = norm3(cross3(state.forward, state.up));
  state.forward = norm3(rotateAroundAxis(state.forward, state.right, pitchAngle));
  state.up = norm3(cross3(state.right, state.forward));
  reorthonormalizeFrame(state);
}

/* ============================================================================
 * STARSHIP ATTITUDE, VELOCITY, CELESTIAL RADAR & TARGET LOCK TELEMETRY
 * ========================================================================== */
export interface FractalRadarBlip {
  id: FractalCelestialBodyId;
  name: string;
  code: string;
  kind: FractalCelestialKind;
  accentColor: string;
  azimuthRad: number;
  elevationRad: number;
  angularOffDeg: number;
  screenX: number;
  screenY: number;
  inFront: boolean;
  distanceLabel: string;
  radialNorm: number;
}

export interface FractalShipTelemetry {
  pitchDeg: number;
  rollDeg: number;
  headingDeg: number;
  isInverted: boolean;
  verticalSpeedMps: number;
  speedMps: number;
  formattedSpeed: string;
  formattedVerticalSpeed: string;
  throttlePct: number;
  gLoad: number;
  laserChargePct: number;
  laserHeatPct: number;
  laserActive: boolean;
  convergenceDistLabel: string;
  focusedBodyId: FractalCelestialBodyId;
  lockedBodyId: FractalCelestialBodyId;
  radarBlips: FractalRadarBlip[];
  speedNorm: number;
  fovDeg: number;
  warpIntensity: number;
  isWarping: boolean;
}

export function computeShipSpeedNorm(speedMps: number): number {
  if (!Number.isFinite(speedMps) || speedMps <= 0.05) return 0;
  return Math.min(1, Math.log10(1 + speedMps) / 8.2);
}

export function computeWarpFieldStrength(state: FractalPlanet6DoFState): number {
  const speedNorm = computeShipSpeedNorm(state.shipSpeedMps ?? 0);
  const cruiseWarp = smoothstep(0.56, 0.96, speedNorm) * 0.88;
  const wt = Math.max(0, state.warpTimer ?? 0);
  let jumpPulse = 0;
  if (wt > 0) {
    const attack = Math.min(1, wt / 0.22);
    const progress = Math.min(1, wt / 1.45);
    jumpPulse = Math.min(1, Math.sin(progress * Math.PI * 0.62) * attack * 1.15);
  }
  return Math.max(0, Math.min(1, Math.max(cruiseWarp, jumpPulse)));
}

export function computeDynamicFovScale(state: FractalPlanet6DoFState): number {
  const speedNorm = computeShipSpeedNorm(state.shipSpeedMps ?? 0);
  const warp = computeWarpFieldStrength(state);
  const recoil = state.laserTimer > 0.32 ? (state.laserTimer - 0.32) * 0.14 : 0;
  return 0.72 + speedNorm * 0.13 + warp * 0.24 + recoil;
}

export function formatAerospaceSpeed(speedMps: number): string {
  const v = Math.abs(Number.isFinite(speedMps) ? speedMps : 0);
  if (v < 0.05) return '0.0 m/s';
  if (v < 1000) return `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} m/s`;
  const kmps = v / 1000;
  if (kmps < 3000) {
    return `${kmps >= 100 ? kmps.toFixed(0) : kmps.toFixed(1)} km/s`;
  }
  const cRatio = v / 299_792_458;
  return `${cRatio >= 0.1 ? cRatio.toFixed(2) : cRatio.toFixed(3)} c`;
}

function formatBodyDistance(distRadii: number, isInfinitySky: boolean): string {
  if (isInfinitySky) return '深空 ∞';
  const km = distRadii * (PLANET_PHYSICAL_RADIUS_M / 1000);
  if (km >= 10_000) return `${(km / 10_000).toFixed(1)}万km`;
  if (km >= 100) return `${km.toFixed(0)}km`;
  return `${(km * 1000).toFixed(0)}m`;
}

export function computeFractalFlightTelemetry(
  state: FractalPlanet6DoFState,
  input: FractalFlightInput,
  lockedBodyId: FractalCelestialBodyId = 'kronos',
): FractalShipTelemetry {
  const alt = state.altitudeMeters;
  const isSurface = alt < 18_000;
  // Smooth horizon frame: planet ENU vertical when near surface, ecliptic [0,1,0] in deep space
  const enu = computePlanetLocalEnuBasis(state.dir);
  const spaceBlend = smoothstep(18_000, 140_000, alt);
  const horizonUp = norm3([
    enu.up[0] * (1 - spaceBlend) + 0 * spaceBlend,
    enu.up[1] * (1 - spaceBlend) + 1 * spaceBlend,
    enu.up[2] * (1 - spaceBlend) + 0 * spaceBlend,
  ]);
  const horizonRef: [number, number, number] = Math.abs(horizonUp[1]) > 0.92 ? [1, 0, 0] : [0, 1, 0];
  const horizonEast = norm3(cross3(horizonRef, horizonUp));
  const horizonNorth = norm3(cross3(horizonUp, horizonEast));

  const pitchSin = Math.max(-1, Math.min(1, dot3(state.forward, horizonUp)));
  const pitchDeg = (Math.asin(pitchSin) * 180) / Math.PI;

  let uR = dot3(horizonUp, state.right);
  let uU = dot3(horizonUp, state.up);
  if (Math.hypot(uR, uU) < 0.08) {
    // Fallback near ±90° pitch so roll readout stays continuous
    const fbUp: [number, number, number] = isSurface ? [0, 1, 0] : [0, 0, -1];
    uR = dot3(fbUp, state.right);
    uU = dot3(fbUp, state.up);
  }
  const rollDeg = (Math.atan2(uR, uU) * 180) / Math.PI;
  const isInverted = Math.abs(rollDeg) > 90;

  let hEast = dot3(state.forward, horizonEast);
  let hNorth = dot3(state.forward, horizonNorth);
  if (Math.hypot(hEast, hNorth) < 0.05) {
    hEast = dot3(state.up, horizonEast);
    hNorth = dot3(state.up, horizonNorth);
  }
  const headingDeg = (((Math.atan2(hEast, hNorth) * 180) / Math.PI) + 360) % 360;

  const speedMps = state.shipSpeedMps ?? 0;
  const speedNorm = computeShipSpeedNorm(speedMps);
  const fovScale = computeDynamicFovScale(state);

  const camWorld = computeOrbitalWorldPos(state);
  const radarBlips: FractalRadarBlip[] = FRACTAL_CELESTIAL_BODIES.map((body) => {
    let bx = 0;
    let by = 0;
    let bz = 0;
    let distRadii = 1;
    const isSky = body.id === 'andromeda';

    if (isSky && body.skyDirection) {
      bx = body.skyDirection[0];
      by = body.skyDirection[1];
      bz = body.skyDirection[2];
      distRadii = 999;
    } else {
      const dx = body.pos[0] - camWorld[0];
      const dy = body.pos[1] - camWorld[1];
      const dz = body.pos[2] - camWorld[2];
      distRadii = Math.hypot(dx, dy, dz) || 1;
      bx = dx / distRadii;
      by = dy / distRadii;
      bz = dz / distRadii;
    }

    const fwdDot = dot3([bx, by, bz], state.forward);
    const rightDot = dot3([bx, by, bz], state.right);
    const upDot = dot3([bx, by, bz], state.up);

    const azimuthRad = Math.atan2(rightDot, fwdDot);
    const elevationRad = Math.asin(Math.max(-1, Math.min(1, upDot)));
    const angularOffDeg = (Math.acos(Math.max(-1, Math.min(1, fwdDot))) * 180) / Math.PI;
    const inFront = fwdDot > 0.05;
    const invF = fwdDot > 0.08 ? 1 / (fwdDot * fovScale) : 1 / (0.08 * fovScale);
    const screenX = rightDot * invF;
    const screenY = upDot * invF;

    const radialNorm = Math.min(1, angularOffDeg / 180);

    return {
      id: body.id,
      name: body.name,
      code: body.code,
      kind: body.kind,
      accentColor: body.accentColor,
      azimuthRad,
      elevationRad,
      angularOffDeg,
      screenX,
      screenY,
      inFront,
      distanceLabel: formatBodyDistance(Math.max(0.01, distRadii - body.radius), isSky),
      radialNorm,
    };
  });

  const turnLoad =
    (input.pitchUp || input.pitchDown ? 0.55 : 0) +
    (input.yawLeft || input.yawRight ? 0.35 : 0) +
    (input.rollLeft || input.rollRight ? 0.25 : 0) +
    (input.boost ? 0.85 : 0);

  const focusedBody = getFractalCelestialBody(state.focusedBodyId ?? 'terra');
  const distToFocusSurface = Math.max(0.01, alt);
  const convergenceDistLabel =
    alt >= 18_000
      ? `${(Math.min(distToFocusSurface, 12_000_000) / 1000).toFixed(0)} km`
      : alt >= 1
        ? `${Math.min(alt * 1.4, 1500).toFixed(1)} m`
        : `${(alt * 120).toFixed(1)} cm`;

  const verticalSpeedMps = state.verticalSpeedMps ?? 0;
  const laserHeatPct = Math.round((state.laserHeat ?? 0) * 100);
  const fovDeg = Math.round((2 * Math.atan(fovScale) * 180) / Math.PI);
  const warpIntensity = computeWarpFieldStrength(state);

  return {
    pitchDeg,
    rollDeg,
    headingDeg,
    isInverted,
    verticalSpeedMps,
    speedMps,
    formattedSpeed: formatAerospaceSpeed(speedMps),
    formattedVerticalSpeed:
      Math.abs(verticalSpeedMps) < 0.05
        ? '0.0 m/s'
        : `${verticalSpeedMps >= 0 ? '+' : '-'}${formatAerospaceSpeed(Math.abs(verticalSpeedMps))}`,
    throttlePct: state.throttlePct ?? 0,
    gLoad: Number((1.0 + turnLoad).toFixed(2)),
    laserChargePct: Math.max(15, 100 - Math.round(laserHeatPct * 0.6)),
    laserHeatPct,
    laserActive: state.laserTimer > 0.01,
    convergenceDistLabel,
    focusedBodyId: focusedBody.id,
    lockedBodyId,
    radarBlips,
    speedNorm,
    fovDeg,
    warpIntensity,
    isWarping: warpIntensity > 0.08,
  };
}

export interface CascadeUniformParams {
  localScale: number;
  mMin: number;
  baseToLocal: number;
  fracLog: number;
  relXHi: number;
  relXLo: number;
  relZHi: number;
  relZLo: number;
}

/**
 * Computes exact float64-wrapped modular octave phase for glitch-free multi-scale fractal zoom
 * across 9+ orders of magnitude (18 km -> 0.6 cm) without f32 precision collapse.
 */
export function computeCascadeUniformParams(state: FractalPlanet6DoFState): CascadeUniformParams {
  const localScale = Math.max(0.003, state.altitudeMeters * 0.46);
  const logS = Math.log2(localScale);
  const floorLog = Math.floor(logS);
  const fracLog = logS - floorLog;
  const mMin = floorLog - 3;
  const lMin = Math.pow(2, mMin);
  const baseToLocal = localScale / lMin;

  const pTop = 256 * Math.pow(2, mMin + 8);
  const wrapCoord = (valMeters: number): number => {
    const r = valMeters % pTop;
    return r < 0 ? r + pTop : r;
  };
  const relX = wrapCoord(state.tanMetersX) / lMin;
  const relZ = wrapCoord(state.tanMetersZ) / lMin;
  const relXHi = Math.fround(relX);
  const relXLo = Math.fround(relX - relXHi);
  const relZHi = Math.fround(relZ);
  const relZLo = Math.fround(relZ - relZHi);

  return {
    localScale,
    mMin,
    baseToLocal,
    fracLog,
    relXHi,
    relXLo,
    relZHi,
    relZLo,
  };
}

/* ============================================================================
 * PURE PROCEDURAL SPHERICAL FBM + SCALE-INVARIANT CASCADE TERRAIN SAMPLER
 * ========================================================================== */
function fract(x: number): number {
  return x - Math.floor(x);
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

function hash31(x: number, y: number, z: number): number {
  const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123;
  return fract(h);
}

function hash2Periodic(ix: number, iz: number, seedPhase: number): number {
  const px = ((ix % 256) + 256) % 256;
  const pz = ((iz % 256) + 256) % 256;
  const h = Math.sin(px * 127.1 + pz * 311.7 + seedPhase * 19.37) * 43758.5453123;
  return fract(h);
}

function noise2Periodic(x: number, z: number, seedPhase: number): number {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const n00 = hash2Periodic(ix, iz, seedPhase);
  const n10 = hash2Periodic(ix + 1, iz, seedPhase);
  const n01 = hash2Periodic(ix, iz + 1, seedPhase);
  const n11 = hash2Periodic(ix + 1, iz + 1, seedPhase);
  const nx0 = n00 + (n10 - n00) * ux;
  const nx1 = n01 + (n11 - n01) * ux;
  return nx0 + (nx1 - nx0) * uz;
}

function noise3D(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash31(ix, iy, iz);
  const n100 = hash31(ix + 1, iy, iz);
  const n010 = hash31(ix, iy + 1, iz);
  const n110 = hash31(ix + 1, iy + 1, iz);
  const n001 = hash31(ix, iy, iz + 1);
  const n101 = hash31(ix + 1, iy, iz + 1);
  const n011 = hash31(ix, iy + 1, iz + 1);
  const n111 = hash31(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;

  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

export function sampleSphericalFbmTerrain(
  nx: number,
  ny: number,
  nz: number,
  octaves: number,
  seedOffset: number,
): { elevation: number; ridge: number; fissure: number; floraDensity: number; critterPresence: number } {
  const warpX = noise3D(nx * 2.4 + seedOffset * 0.05, ny * 2.4, nz * 2.4) - 0.5;
  const warpZ = noise3D(nx * 2.4, ny * 2.4 + seedOffset * 0.09, nz * 2.4) - 0.5;
  const sx = (nx + warpX * 0.28) * 2.3 + seedOffset * 0.13;
  const sy = (ny - warpX * 0.12) * 2.3 - seedOffset * 0.07;
  const sz = (nz + warpZ * 0.28) * 2.3 + seedOffset * 0.19;

  let amp = 0.52;
  let freq = 1.0;
  let elev = 0;
  let ridge = 0;

  const clampedOct = Math.max(1, Math.min(18, Math.round(octaves)));
  for (let i = 0; i < clampedOct; i++) {
    const n = noise3D(sx * freq, sy * freq, sz * freq);
    elev += (n - 0.47) * amp;
    if (i >= 1) {
      const r = 1 - Math.abs(n * 2 - 1);
      ridge += r * r * amp;
    }
    freq *= 2.04;
    amp *= 0.52;
  }

  const fissure = clampedOct >= 10 ? Math.max(0, 0.25 - Math.abs(noise3D(sx * 48, sy * 48, sz * 48) - 0.5)) * 4 : 0;
  const floraDensity = clampedOct >= 15 ? Math.max(0, noise3D(sx * 240, sy * 240, sz * 240) - 0.48) * 2 : 0;
  const critterPresence =
    clampedOct >= 16 && hash31(Math.floor(sx * 520), Math.floor(sy * 520), Math.floor(sz * 520)) > 0.72
      ? 1
      : 0;

  return { elevation: elev, ridge, fissure, floraDensity, critterPresence };
}

function sampleCascadeTerrainCpu(
  px: number,
  pz: number,
  c: CascadeUniformParams,
  altMeters: number,
  ridgeGain: number,
  seedFactor: number,
): { h: number; ridge: number; crack: number } {
  let elev = 0;
  let ridgeAcc = 0;
  let crack = 0;

  for (let k = 0; k < 9; k++) {
    const s = k - c.fracLog;
    const win = smoothstep(0.0, 1.35, s) * (1.0 - smoothstep(5.65, 7.0, s));
    if (win <= 0.001) continue;

    const invStep = Math.pow(2, -k);
    const ux = (c.relXHi + c.relXLo) * invStep + px * c.baseToLocal * invStep;
    const uz = (c.relZHi + c.relZLo) * invStep + pz * c.baseToLocal * invStep;

    const ang = k * 0.47;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    const rx = ux * ca - uz * sa;
    const rz = ux * sa + uz * ca;

    const n = noise2Periodic(rx, rz, seedFactor + k * 7.13);
    const nWarp = noise2Periodic(rx + n * 0.85, rz - n * 0.75, seedFactor + k * 13.7 + 3.1);
    const r = 1.0 - Math.abs(nWarp * 2.0 - 1.0);
    const rSq = r * r;

    const bandAmp = Math.pow(2, (s - 3.2) * 0.62) * 0.32 * win;
    elev += (nWarp - 0.5) * bandAmp + (rSq - 0.34) * bandAmp * (0.65 + ridgeGain * 0.35);
    ridgeAcc += rSq * win * 0.25;

    if (altMeters < 600 && k >= 2 && k <= 4) {
      const fDist = Math.abs(nWarp - 0.5);
      if (fDist < 0.055) {
        const cDepth = (0.055 - fDist) / 0.055;
        crack += cDepth * cDepth * win;
      }
    }
  }

  const terraced = elev + Math.sin(elev * 8.5) * 0.032 - crack * 0.42;
  return { h: terraced, ridge: ridgeAcc, crack };
}

/* ============================================================================
 * 3D PERSPECTIVE RAY-TO-SEGMENT DISTANCE FOR DUAL COCKPIT WING LASERS
 * ========================================================================== */
function evalCamRaySegmentMinDist(
  rdx: number,
  rdy: number,
  rdz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number,
): { dist: number; s: number; u: number } {
  const d2x = bx - ax;
  const d2y = by - ay;
  const d2z = bz - az;
  const e = d2x * d2x + d2y * d2y + d2z * d2z;
  const rx = -ax;
  const ry = -ay;
  const rz = -az;
  const f = d2x * rx + d2y * ry + d2z * rz;
  const c = rdx * rx + rdy * ry + rdz * rz;
  const b = rdx * d2x + rdy * d2y + rdz * d2z;
  const denom = e - b * b;

  let s = 0.4;
  if (denom > 1e-6) {
    s = Math.max(0.05, Math.min(40.0, (b * f - c * e) / denom));
  }
  const u = Math.max(0, Math.min(1, (b * s + f) / Math.max(1e-6, e)));
  const px = ax + d2x * u;
  const py = ay + d2y * u;
  const pz = az + d2z * u;
  s = Math.max(0.08, rdx * px + rdy * py + rdz * pz);
  const dist = Math.hypot(rdx * s - px, rdy * s - py, rdz * s - pz);
  return { dist, s, u };
}

/* ============================================================================
 * SHARED PROCEDURAL COSMOS HELPERS (STARFIELD, NEBULA, SPIRAL GALAXY, STAR)
 * ========================================================================== */
function sampleFractalSpiralGalaxyCpu(
  dx: number,
  dy: number,
  dz: number,
  galDirX: number,
  galDirY: number,
  galDirZ: number,
  scaleRadius: number,
  seed: number,
): [number, number, number] {
  const cosG = dx * galDirX + dy * galDirY + dz * galDirZ;
  if (cosG < 0.55) return [0, 0, 0];

  // Orthonormal tangent basis for galactic orientation
  const refX = Math.abs(galDirY) > 0.9 ? 1 : 0;
  const refY = Math.abs(galDirY) > 0.9 ? 0 : 1;
  const refZ = 0;
  let ux = refY * galDirZ - refZ * galDirY;
  let uy = refZ * galDirX - refX * galDirZ;
  let uz = refX * galDirY - refY * galDirX;
  const uInv = 1 / (Math.hypot(ux, uy, uz) || 1);
  ux *= uInv;
  uy *= uInv;
  uz *= uInv;
  const vx = galDirY * uz - galDirZ * uy;
  const vy = galDirZ * ux - galDirX * uz;
  const vz = galDirX * uy - galDirY * ux;

  const gx = dx * ux + dy * uy + dz * uz;
  const gy = dx * vx + dy * vy + dz * vz;

  // Inclined 3D galactic disk projection
  const tiltX = gx * 0.88 - gy * 0.47;
  const tiltY = (gx * 0.47 + gy * 0.88) * 2.25;
  const r = Math.hypot(tiltX, tiltY) * scaleRadius;
  if (r > 1.85) return [0, 0, 0];

  const theta = tiltX === 0 && tiltY === 0 ? 0 : Math.atan2(tiltY, tiltX);
  const armPhase = theta - 3.6 * Math.log(Math.max(r, 0.035));
  const arm = Math.pow(0.5 + 0.5 * Math.cos(armPhase * 2.0), 2.3);
  const spur = Math.pow(0.5 + 0.5 * Math.cos(armPhase * 4.0 + 0.8), 3.0) * 0.45;

  const turb =
    noise3D(tiltX * 9.0 + seed, tiltY * 9.0, r * 4.5) * 0.65 +
    noise3D(tiltX * 21.0, tiltY * 21.0 + seed, r * 10.0) * 0.35;
  const dust = smoothstep(0.35, 0.72, noise3D(tiltX * 14.0 + armPhase * 0.3, tiltY * 14.0, 2.7));

  const bulge = Math.exp(-r * 6.4) * 1.35;
  const disk = Math.exp(-r * 1.55) * (arm + spur) * (0.45 + 0.9 * turb) * (1.0 - 0.38 * dust);
  const knots = Math.pow(Math.max(0, turb - 0.58) * 2.4, 2.0) * arm * Math.exp(-r * 1.4);

  const cr = bulge * 1.0 + disk * 0.52 + knots * 0.85;
  const cg = bulge * 0.86 + disk * 0.76 + knots * 0.52;
  const cb = bulge * 0.64 + disk * 1.05 + knots * 0.95;
  return [cr, cg, cb];
}

function sampleCosmosBackgroundCpu(
  dx: number,
  dy: number,
  dz: number,
  timeSec: number,
  fwdX = 0,
  fwdY = 0,
  fwdZ = 1,
  speedNorm = 0,
): [number, number, number] {
  // Subtle deep cosmic nebula band (galactic plane FBM wisps)
  const bandPlane = Math.exp(-Math.pow(dy * 1.35 - dx * 0.45 + 0.12, 2.0) * 3.8);
  const neb1 = noise3D(dx * 2.8 + 1.4, dy * 2.8, dz * 2.8 + 2.1);
  const neb2 = noise3D(dx * 6.4 + neb1 * 1.1, dy * 6.4 - 0.7, dz * 6.4 + 4.3);
  const dustLane = smoothstep(0.32, 0.72, noise3D(dx * 5.1, dy * 5.1 + 3.2, dz * 5.1));
  const nebDensity = bandPlane * Math.max(0, neb1 * 0.6 + neb2 * 0.4 - 0.38) * (1.0 - dustLane * 0.55);

  let r = 0.016 + nebDensity * 0.16;
  let g = 0.024 + nebDensity * 0.24;
  let b = 0.044 + nebDensity * 0.42;

  // Multi-tier procedural stars with Planck color tinting
  const s1 = hash31(Math.floor(dx * 165), Math.floor(dy * 165), Math.floor(dz * 165));
  if (s1 > 0.985) {
    const mag = ((s1 - 0.985) / 0.015) * 0.92;
    const tint = hash31(Math.floor(dx * 47), Math.floor(dy * 47), Math.floor(dz * 47));
    r += mag * (0.85 + tint * 0.25);
    g += mag * (0.88 + tint * 0.12);
    b += mag * (1.05 - tint * 0.25);
  }
  const s2 = hash31(Math.floor(dx * 88 + 19), Math.floor(dy * 88 + 7), Math.floor(dz * 88 + 31));
  if (s2 > 0.995) {
    const twinkle = 0.8 + 0.2 * Math.sin(timeSec * 2.6 + s2 * 80);
    const mag = ((s2 - 0.995) / 0.005) * 1.15 * twinkle;
    r += mag * 0.95;
    g += mag * 0.92;
    b += mag * 1.05;
  }

  // Relativistic speed warp streaks aligned to camera flight velocity
  if (speedNorm > 0.03) {
    const dotF = dx * fwdX + dy * fwdY + dz * fwdZ;
    const ox = dx - fwdX * dotF;
    const oy = dy - fwdY * dotF;
    const oz = dz - fwdZ * dotF;
    const orthoLen = Math.hypot(ox, oy, oz);
    if (orthoLen > 0.14 && dotF > -0.3) {
      const nOx = ox / orthoLen;
      const nOy = oy / orthoLen;
      const nOz = oz / orthoLen;
      const radialMask = smoothstep(0.14, 0.68, orthoLen) * smoothstep(-0.25, 0.85, dotF);
      const laneH = hash31(Math.floor(nOx * 48), Math.floor(nOy * 48), Math.floor(nOz * 48));
      if (laneH > 0.90) {
        const pulse = Math.sin(dotF * 12.0 - timeSec * (14.0 + speedNorm * 18.0) + laneH * 40.0) * 0.5 + 0.5;
        const streak = radialMask * ((laneH - 0.90) / 0.10) * Math.pow(pulse, 3.0) * speedNorm * 0.95;
        r += streak * 0.62;
        g += streak * 0.88;
        b += streak * 1.15;
      }
    }
  }

  // Primary Fractal Spiral Galaxy Andromeda-F
  const g1 = sampleFractalSpiralGalaxyCpu(dx, dy, dz, -0.78, 0.08, -0.62, 4.4, 3.1);
  r += g1[0] * 0.92;
  g += g1[1] * 0.92;
  b += g1[2] * 0.92;

  // Secondary distant edge-on spiral galaxy in opposite hemisphere
  const g2 = sampleFractalSpiralGalaxyCpu(dx, dy, dz, 0.45, -0.55, 0.70, 5.8, 11.7);
  r += g2[0] * 0.62;
  g += g2[1] * 0.62;
  b += g2[2] * 0.62;

  return [r, g, b];
}

/* ============================================================================
 * FULLSCREEN QUAD WGSL MULTI-PLANET + STAR + SPIRAL GALAXY + CASCADE RAYMARCHER
 * ========================================================================== */
export const FRACTAL_PLANET_WGSL = /* wgsl */ `
struct FractalUniforms {
  camPos: vec4<f32>,        // orbital: world camPos, close: unit dir | w = altMeters
  camFwd: vec4<f32>,        // local-or-global fwd | w = timeSec
  camRight: vec4<f32>,      // local-or-global right * fovScale | w = aspect
  camUp: vec4<f32>,         // local-or-global up * fovScale | w = octaves
  sunAndSeed: vec4<f32>,    // local-or-global sunDir | w = seedOffset
  laserInfo: vec4<f32>,     // x = laserTimer, y = ridgeGain, z = oceanLevel, w = localScale
  cascadeAnchor: vec4<f32>, // relXHi, relXLo, relZHi, relZLo
  cascadeMeta: vec4<f32>,   // x = baseToLocal, y = fracLog, z = alt, w = seedFactor
  cosmosMeta: vec4<f32>,    // xyz = unit planet dir, w = focusedBodyIndex (0..5)
  flightMeta: vec4<f32>,    // x = bodyRadius, y = speedNorm, z = fovScale, w = warpIntensity
};

@group(0) @binding(0) var<uniform> u: FractalUniforms;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vsMain(@builtin(vertex_index) vid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(-1.0, 1.0),
    vec2<f32>(-1.0, 1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0)
  );
  let p = quad[vid];
  var out: VsOut;
  out.pos = vec4<f32>(p, 0.0, 1.0);
  out.uv = p;
  return out;
}

fn safeNorm(v: vec3<f32>) -> vec3<f32> {
  let l = length(v);
  return select(vec3<f32>(0.0, 1.0, 0.0), v / max(1e-5, l), l > 1e-5);
}

fn hash3(p: vec3<f32>) -> f32 {
  var q = fract(p * vec3<f32>(0.1031, 0.1030, 0.0973));
  q = q + dot(q, q.yxz + 33.33);
  return fract((q.x + q.y) * q.z);
}

fn noise3(p: vec3<f32>) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let t = f * f * (3.0 - 2.0 * f);
  let n00 = mix(hash3(i + vec3<f32>(0.0, 0.0, 0.0)), hash3(i + vec3<f32>(1.0, 0.0, 0.0)), t.x);
  let n10 = mix(hash3(i + vec3<f32>(0.0, 1.0, 0.0)), hash3(i + vec3<f32>(1.0, 1.0, 0.0)), t.x);
  let n01 = mix(hash3(i + vec3<f32>(0.0, 0.0, 1.0)), hash3(i + vec3<f32>(1.0, 0.0, 1.0)), t.x);
  let n11 = mix(hash3(i + vec3<f32>(0.0, 1.0, 1.0)), hash3(i + vec3<f32>(1.0, 1.0, 1.0)), t.x);
  return mix(mix(n00, n10, t.y), mix(n01, n11, t.y), t.z);
}

fn hash2Wrap(ix: f32, iz: f32, seedPhase: f32) -> f32 {
  let px = ix - floor(ix / 256.0) * 256.0;
  let pz = iz - floor(iz / 256.0) * 256.0;
  return fract(sin(px * 127.1 + pz * 311.7 + seedPhase * 19.37) * 43758.5453123);
}

fn noise2Periodic(p: vec2<f32>, seedPhase: f32) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let t = f * f * (3.0 - 2.0 * f);
  let n0 = mix(hash2Wrap(i.x, i.y, seedPhase), hash2Wrap(i.x + 1.0, i.y, seedPhase), t.x);
  let n1 = mix(hash2Wrap(i.x, i.y + 1.0, seedPhase), hash2Wrap(i.x + 1.0, i.y + 1.0, seedPhase), t.x);
  return mix(n0, n1, t.y);
}

// High-detail domain-warped spherical FBM for planets & moons
fn fbmSphereSeeded(p: vec3<f32>, oct: i32, seedOff: f32) -> vec2<f32> {
  let wx = noise3(p * 2.3 + vec3<f32>(seedOff * 0.05)) - 0.5;
  let wz = noise3(p * 2.3 + vec3<f32>(7.1, seedOff * 0.09, 3.4)) - 0.5;
  var sp = (p + vec3<f32>(wx * 0.25, -wx * 0.12, wz * 0.25)) * 2.3 + vec3<f32>(seedOff * 0.13);
  var amp = 0.52;
  var elev = 0.0;
  var ridge = 0.0;
  for (var i: i32 = 0; i < 8; i = i + 1) {
    if (i >= oct) { break; }
    let n = noise3(sp);
    elev = elev + (n - 0.47) * amp;
    if (i >= 1) {
      let r = 1.0 - abs(n * 2.0 - 1.0);
      ridge = ridge + r * r * amp;
    }
    sp = sp * 2.04;
    amp = amp * 0.52;
  }
  return vec2<f32>(elev, ridge);
}

fn fbmSphere(p: vec3<f32>, oct: i32) -> vec2<f32> {
  return fbmSphereSeeded(p, oct, u.sunAndSeed.w);
}

fn evalBodySdf(localP: vec3<f32>, radius: f32, oct: i32, seedOff: f32, bodyKind: i32) -> f32 {
  let pn = safeNorm(localP);
  if (bodyKind == 1) {
    let bands = sin(pn.y * 14.0 + noise3(pn * 4.5 + vec3<f32>(seedOff)) * 2.2) * 0.008;
    return length(localP) - radius * (1.0 + bands);
  }
  let fd = fbmSphereSeeded(pn, oct, seedOff);
  let disp = fd.x * 0.062 + fd.y * 0.036 * u.laserInfo.y;
  return length(localP) - radius * (1.0 + disp);
}

fn calcBodyNormal(localP: vec3<f32>, radius: f32, eps: f32, oct: i32, seedOff: f32, bodyKind: i32) -> vec3<f32> {
  let k1 = vec3<f32>(1.0, -1.0, -1.0);
  let k2 = vec3<f32>(-1.0, -1.0, 1.0);
  let k3 = vec3<f32>(-1.0, 1.0, -1.0);
  let k4 = vec3<f32>(1.0, 1.0, 1.0);
  return safeNorm(
    k1 * evalBodySdf(localP + k1 * eps, radius, oct, seedOff, bodyKind) +
    k2 * evalBodySdf(localP + k2 * eps, radius, oct, seedOff, bodyKind) +
    k3 * evalBodySdf(localP + k3 * eps, radius, oct, seedOff, bodyKind) +
    k4 * evalBodySdf(localP + k4 * eps, radius, oct, seedOff, bodyKind)
  );
}

// Continuous infinite logarithmic-cascade FBM in floating-origin tangent space (18km -> 0.6cm)
fn sampleCascadeTerrain(xz: vec2<f32>) -> vec3<f32> {
  var elev = 0.0;
  var ridgeAcc = 0.0;
  var crackAcc = 0.0;
  let alt = u.camPos.w;
  let ridgeGain = u.laserInfo.y;
  let baseToLocal = u.cascadeMeta.x;
  let fracLog = u.cascadeMeta.y;
  let seedBase = u.cascadeMeta.w;

  for (var k: i32 = 0; k < 9; k = k + 1) {
    let kf = f32(k);
    let s = kf - fracLog;
    let win = smoothstep(0.0, 1.35, s) * (1.0 - smoothstep(5.65, 7.0, s));
    if (win <= 0.001) { continue; }

    let invStep = pow(2.0, -kf);
    let ux = u.cascadeAnchor.x * invStep + u.cascadeAnchor.y * invStep + xz.x * baseToLocal * invStep;
    let uz = u.cascadeAnchor.z * invStep + u.cascadeAnchor.w * invStep + xz.y * baseToLocal * invStep;

    let ang = kf * 0.47;
    let ca = cos(ang);
    let sa = sin(ang);
    let ruv = vec2<f32>(ux * ca - uz * sa, ux * sa + uz * ca);

    let n = noise2Periodic(ruv, seedBase + kf * 7.13);
    let nWarp = noise2Periodic(ruv + vec2<f32>(n * 0.85, -n * 0.75), seedBase + kf * 13.7 + 3.1);
    let r = 1.0 - abs(nWarp * 2.0 - 1.0);
    let rSq = r * r;

    let bandAmp = pow(2.0, (s - 3.2) * 0.62) * 0.32 * win;
    elev = elev + (nWarp - 0.5) * bandAmp + (rSq - 0.34) * bandAmp * (0.65 + ridgeGain * 0.35);
    ridgeAcc = ridgeAcc + rSq * win * 0.25;

    if (alt < 600.0 && k >= 2 && k <= 4) {
      let fDist = abs(nWarp - 0.5);
      if (fDist < 0.055) {
        let cd = (0.055 - fDist) / 0.055;
        crackAcc = crackAcc + cd * cd * win;
      }
    }
  }

  let terraced = elev + sin(elev * 8.5) * 0.032 - crackAcc * 0.42;
  return vec3<f32>(terraced, ridgeAcc, crackAcc);
}

// Pure position-sampled procedural flora & small alien critters when altitude < 16m
fn sampleMicroBiotaSdf(localP: vec3<f32>, baseH: f32) -> vec2<f32> {
  let cell = floor(localP.xz * 0.9);
  let hCell = hash3(vec3<f32>(cell.x, 17.0, cell.y));
  let f = fract(localP.xz * 0.9) - 0.5;
  var d = 1e4;
  var matId = 0.0;

  if (hCell > 0.56) {
    let stalk = length(vec3<f32>(f.x, max(0.0, localP.y - baseH - 0.2), f.y)) - 0.08;
    let cap = length(vec3<f32>(f.x * 0.7, (localP.y - baseH - 0.33) * 2.2, f.y * 0.7)) - 0.15;
    d = min(d, min(stalk, cap));
    matId = 2.0;
  }
  if (hCell > 0.86) {
    let jitterX = sin(u.camFwd.w * 2.4 + hCell * 31.0) * 0.14;
    let jitterZ = cos(u.camFwd.w * 2.1 + hCell * 19.0) * 0.14;
    let cPos = vec3<f32>(f.x - jitterX, localP.y - baseH - 0.08, f.y - jitterZ);
    let critter = length(vec3<f32>(cPos.x * 1.4, cPos.y * 2.2, cPos.z * 0.9)) - 0.08;
    if (critter < d) {
      d = critter;
      matId = 3.0;
    }
  }
  return vec2<f32>(d, matId);
}

// Procedural 3D Fractal Spiral Galaxy with depth-parallax tilt
fn evalSpiralGalaxy(rd: vec3<f32>, galDir: vec3<f32>, scaleRadius: f32, seed: f32) -> vec3<f32> {
  let cosG = dot(rd, galDir);
  if (cosG < 0.52) { return vec3<f32>(0.0); }

  let refUp = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(galDir.y) > 0.9);
  let uAxis = safeNorm(cross(refUp, galDir));
  let vAxis = cross(galDir, uAxis);
  let gx = dot(rd, uAxis);
  let gy = dot(rd, vAxis);

  let tilt = vec2<f32>(gx * 0.88 - gy * 0.47, (gx * 0.47 + gy * 0.88) * 2.25);
  let r = length(tilt) * scaleRadius;
  if (r > 1.92) { return vec3<f32>(0.0); }

  var theta = 0.0;
  if (dot(tilt, tilt) > 1e-8) {
    theta = atan2(tilt.y, tilt.x);
  }
  let armAngle = theta - 3.6 * log(max(r, 0.035));
  let aBase = clamp(0.5 + 0.5 * cos(armAngle * 2.0), 0.0, 1.0);
  let arm = aBase * aBase;
  let sBase = clamp(0.5 + 0.5 * cos(armAngle * 4.0 + 0.8), 0.0, 1.0);
  let spur = sBase * sBase * sBase * 0.45;

  let t1 = noise3(vec3<f32>(tilt * 9.0 + vec2<f32>(seed), r * 4.5));
  let t2 = noise3(vec3<f32>(tilt * 21.0, r * 10.0 + seed));
  let turb = t1 * 0.65 + t2 * 0.35;
  let dust = smoothstep(0.34, 0.72, noise3(vec3<f32>(tilt * 14.0 + vec2<f32>(armAngle * 0.3, 0.0), 2.7)));

  let bulge = exp(-r * 6.2) * 1.55;
  let haloCore = exp(-r * 2.8) * 0.32;
  let disk = exp(-r * 1.48) * (arm + spur) * (0.45 + 0.92 * turb) * (1.0 - 0.42 * dust);
  let kBase = max(0.0, turb - 0.56) * 2.3;
  let knots = kBase * kBase * arm * exp(-r * 1.35);

  let coreCol = vec3<f32>(1.05, 0.88, 0.64);
  let armCol = vec3<f32>(0.48, 0.78, 1.08);
  let knotCol = vec3<f32>(0.96, 0.52, 0.98);
  return coreCol * (bulge + haloCore) + armCol * disk + knotCol * knots;
}

// Deep Space Fractal Nebula, Anti-Aliased Stars, Parallax Galaxies & Relativistic Star Streaks
fn evalCosmosSky(ro: vec3<f32>, rd: vec3<f32>, fwdWorld: vec3<f32>, speedNorm: f32, timeSec: f32) -> vec3<f32> {
  let dPlane = rd.y * 1.35 - rd.x * 0.45 + 0.12;
  let bandPlane = exp(-(dPlane * dPlane) * 3.8);
  let neb1 = noise3(rd * 2.8 + vec3<f32>(1.4, 0.0, 2.1));
  let neb2 = noise3(rd * 6.4 + vec3<f32>(neb1 * 1.1, -0.7, 4.3));
  let dustLane = smoothstep(0.32, 0.72, noise3(rd * 5.1 + vec3<f32>(0.0, 3.2, 0.0)));
  let nebDensity = bandPlane * max(0.0, neb1 * 0.6 + neb2 * 0.4 - 0.34) * (1.0 - dustLane * 0.52);

  var col = vec3<f32>(0.020, 0.032, 0.062) + vec3<f32>(0.18, 0.29, 0.50) * nebDensity;

  // Star Layer 1 (dense pinpoint Milky Way stars)
  let gA = rd * 185.0;
  let cA = floor(gA);
  let s1 = hash3(cA);
  if (s1 > 0.978) {
    let fA = fract(gA) - 0.5;
    let dA = length(fA);
    let discA = 1.0 - smoothstep(0.0, 0.38, dA);
    let mag = (s1 - 0.978) / 0.022;
    let tint = hash3(cA + vec3<f32>(13.0, 5.0, 9.0));
    col = col + vec3<f32>(0.85 + tint * 0.25, 0.88 + tint * 0.12, 1.05 - tint * 0.25) * mag * discA * 1.12;
  }

  // Star Layer 2 (bright beacon navigation stars with Planck tint & diffraction halo)
  let gB = rd * 82.0 + vec3<f32>(19.0, 7.0, 31.0);
  let cB = floor(gB);
  let s2 = hash3(cB);
  if (s2 > 0.992) {
    let twinkle = 0.84 + 0.16 * sin(timeSec * 2.6 + s2 * 80.0);
    let fB = fract(gB) - 0.5;
    let dB = length(fB);
    let coreB = 1.0 - smoothstep(0.0, 0.28, dB);
    let haloB = exp(-dot(fB, fB) * 12.0) * 0.48;
    let mag = (s2 - 0.992) / 0.008 * twinkle;
    col = col + vec3<f32>(0.96, 0.96, 1.08) * mag * (coreB + haloB) * 1.38;
  }

  // P0 #3: Relativistic Flight Velocity Star Streaks (only active during thrust/speed > 0)
  if (speedNorm > 0.03) {
    let dotF = dot(rd, fwdWorld);
    let ortho = rd - fwdWorld * dotF;
    let orthoLen = length(ortho);
    if (orthoLen > 0.12 && dotF > -0.35) {
      let nOrtho = safeNorm(ortho);
      let radialMask = smoothstep(0.12, 0.62, orthoLen) * smoothstep(-0.30, 0.88, dotF);
      let sCell = floor(nOrtho * 56.0);
      let laneH = hash3(sCell);
      if (laneH > 0.90) {
        let fSub = fract(nOrtho * 56.0) - 0.5;
        let lineThin = 1.0 - smoothstep(0.0, 0.34, length(fSub));
        let wave = 0.5 + 0.5 * sin(dotF * 14.0 - timeSec * (14.0 + speedNorm * 22.0) + laneH * 42.0);
        let streak = radialMask * lineThin * ((laneH - 0.90) / 0.10) * (wave * wave * wave) * speedNorm * 1.15;
        col = col + vec3<f32>(0.58, 0.88, 1.18) * streak;
      }
    }
  }

  // P0 #2: Primary & Secondary Spiral Galaxies with Subtle Camera Position Parallax
  let gal1Dir = safeNorm(vec3<f32>(-0.78, 0.08, -0.62) - ro * 0.0022);
  let gal2Dir = safeNorm(vec3<f32>(0.45, -0.55, 0.70) - ro * 0.0018);
  let g1 = evalSpiralGalaxy(rd, gal1Dir, 4.4, 3.1);
  let g2 = evalSpiralGalaxy(rd, gal2Dir, 5.8, 11.7);
  return col + g1 * 0.96 + g2 * 0.64;
}

// Fast 5-step Raymarched Soft Shadow for Fractal Planetary Relief near Dawn/Dusk Terminator
fn tracePlanetSoftShadow(
  hitLocal: vec3<f32>,
  radius: f32,
  sunWorld: vec3<f32>,
  oct: i32,
  seedOff: f32,
  bodyKind: i32,
) -> f32 {
  var shadow = 1.0;
  var t = radius * 0.022;
  let shOct = min(oct, 4);
  for (var i: i32 = 0; i < 5; i = i + 1) {
    let sp = hitLocal + sunWorld * t;
    let d = evalBodySdf(sp, radius, shOct, seedOff, bodyKind);
    if (d < 0.0) { return 0.24; }
    shadow = min(shadow, clamp(d / max(1e-4, t * 0.28) + 0.24, 0.24, 1.0));
    t = t + radius * (0.028 + f32(i) * 0.022);
  }
  return shadow;
}

// Fast 4-step Raymarched Soft Shadow for Close-Surface Cascade Canyons
fn traceCascadeSoftShadow(hitP: vec3<f32>, sun: vec3<f32>) -> f32 {
  var shadow = 1.0;
  var t = 0.08;
  for (var i: i32 = 0; i < 4; i = i + 1) {
    let sp = hitP + sun * t;
    let h = sampleCascadeTerrain(sp.xz).x;
    let d = sp.y - h;
    if (d < 0.0) { return 0.28; }
    shadow = min(shadow, clamp(d / max(1e-4, t * 0.42) + 0.28, 0.28, 1.0));
    t = t + 0.14 + f32(i) * 0.12;
  }
  return shadow;
}

// Raymarch & Shade an Arbitrary Fractal Planet/Moon/Ringed Giant with Volumetric Rayleigh/Mie Atmosphere & Cloud Shadows
struct PlanetHitResult {
  t: f32,
  color: vec3<f32>,
  hitWorld: vec3<f32>,
  hitNormal: vec3<f32>,
};

fn traceFractalPlanetBody(
  ro: vec3<f32>,
  rd: vec3<f32>,
  center: vec3<f32>,
  radius: f32,
  sunWorld: vec3<f32>,
  oct: i32,
  seedOff: f32,
  bodyKind: i32,
  maxDist: f32,
  timeSec: f32,
) -> PlanetHitResult {
  var res = PlanetHitResult(maxDist, vec3<f32>(0.0), vec3<f32>(0.0), vec3<f32>(0.0, 1.0, 0.0));
  let oc = ro - center;
  let boundR = radius * 1.15;
  let b = dot(oc, rd);
  let c = dot(oc, oc) - boundR * boundR;
  let disc = b * b - c;
  let camDist = length(oc);
  let cosSunView = dot(rd, sunWorld);
  let miePhase = pow(max(1e-4, 0.5 + 0.5 * cosSunView), 5.0);

  // P0 #1: Volumetric Rayleigh + Mie Atmospheric Limb Scattering
  let closestT = max(0.0, -b);
  if (closestT < maxDist) {
    let closestPt = oc + rd * closestT;
    let limbN = safeNorm(closestPt);
    let rimDist = max(0.0, (length(closestPt) - radius) / radius);
    let sunDot = dot(limbN, sunWorld);
    let sunAlign = smoothstep(-0.32, 0.65, sunDot);
    let terminatorGlow = exp(-abs(sunDot) * 7.5) * miePhase;
    let rayleighDensity = exp(-rimDist * 11.5);
    var rayCol = vec3<f32>(0.24, 0.56, 0.96);
    var mieCol = vec3<f32>(0.98, 0.46, 0.20);
    if (bodyKind == 1) {
      rayCol = vec3<f32>(0.78, 0.66, 0.42);
      mieCol = vec3<f32>(0.95, 0.72, 0.36);
    } else if (bodyKind == 2) {
      rayCol = vec3<f32>(0.96, 0.36, 0.14);
      mieCol = vec3<f32>(1.05, 0.52, 0.16);
    } else if (bodyKind == 3) {
      rayCol = vec3<f32>(0.45, 0.84, 0.98);
      mieCol = vec3<f32>(0.75, 0.92, 1.0);
    }
    let haloAmp = select(0.56, 0.88, bodyKind == 0);
    res.color = res.color + (rayCol * sunAlign + mieCol * terminatorGlow * 0.85) * rayleighDensity * haloAmp;
  }

  if (disc > 0.0) {
    var t = max(0.005, -b - sqrt(disc));
    if (t >= maxDist) { return res; }
    var hit = false;
    var hitLocal = oc;
    let surfOct = select(max(oct, 5), max(oct, 6), bodyKind == 0);
    let hitTol = 0.0014 * radius * max(0.08, camDist / radius - 1.0);
    let maxStepT = min(maxDist, camDist + radius * 1.35);

    for (var s: i32 = 0; s < 36; s = s + 1) {
      let lp = oc + rd * t;
      let sdf = evalBodySdf(lp, radius, surfOct, seedOff, bodyKind);
      if (sdf < hitTol) {
        hit = true;
        hitLocal = lp;
        break;
      }
      t = t + max(0.0008 * radius, sdf * 0.75);
      if (t > maxStepT) { break; }
    }

    if (hit) {
      res.t = t;
      res.hitWorld = ro + rd * t;
      let sphereNrm = safeNorm(hitLocal);
      let eps = 0.0022 * radius * clamp(camDist / radius - 1.0, 0.004, 0.38);
      let reliefNrm = calcBodyNormal(hitLocal, radius, eps, surfOct, seedOff, bodyKind);
      res.hitNormal = reliefNrm;
      let fd = fbmSphereSeeded(sphereNrm, surfOct, seedOff);
      var ndl = max(0.0, dot(reliefNrm, sunWorld));
      let sphereNdl = dot(sphereNrm, sunWorld);
      let twilight = exp(-abs(sphereNdl) * 9.5) * (0.28 + 0.36 * miePhase);
      let fOne = clamp(1.0 - max(0.0, dot(sphereNrm, -rd)), 0.0, 1.0);
      let fres = fOne * fOne * fOne;

      // Terminator self-shadowing across rugged mountains
      var terrainShadow = 1.0;
      if (bodyKind != 1 && ndl > 0.02 && sphereNdl < 0.55) {
        terrainShadow = tracePlanetSoftShadow(hitLocal + reliefNrm * radius * 0.006, radius, sunWorld, surfOct, seedOff, bodyKind);
      }

      var albedo = vec3<f32>(0.4);
      var emissive = vec3<f32>(0.0);
      var spec = 0.0;
      var rimCol = vec3<f32>(0.28, 0.58, 0.94);

      if (bodyKind == 0) {
        let sea = u.laserInfo.z * 0.03;
        let landLow = vec3<f32>(0.22, 0.41, 0.27);
        let landMid = vec3<f32>(0.55, 0.47, 0.34);
        let mountainCol = vec3<f32>(0.68, 0.62, 0.56);
        albedo = mix(landLow, landMid, smoothstep(sea, sea + 0.14, fd.x));
        albedo = mix(albedo, mountainCol, clamp(fd.y * 1.45, 0.0, 1.0));
        if (fd.x < sea) {
          let depthT = clamp((sea - fd.x) * 8.0, 0.0, 1.0);
          albedo = mix(vec3<f32>(0.15, 0.37, 0.48), vec3<f32>(0.06, 0.17, 0.32), depthT);
          let refl = reflect(rd, sphereNrm);
          spec = pow(max(1e-4, dot(refl, sunWorld)), 22.0) * 0.34;
        } else if (fd.x > sea + 0.16) {
          albedo = mix(albedo, vec3<f32>(0.86, 0.89, 0.92), smoothstep(sea + 0.16, sea + 0.34, fd.x));
        }

        // P0 #1: Decoupled Rotating Cloud Shell + Sun-Offset Ground Cloud Shadows
        let drift = vec3<f32>(timeSec * 0.016, 0.0, -timeSec * 0.006);
        let cBase = noise3(sphereNrm * 4.5 + drift);
        let cDetail = noise3(sphereNrm * 11.2 - drift * 1.3);
        let cloudDensity = smoothstep(0.51, 0.77, cBase * 0.68 + cDetail * 0.32);

        let shadowCoord = safeNorm(sphereNrm + sunWorld * 0.048);
        let shBase = noise3(shadowCoord * 4.5 + drift);
        let shDetail = noise3(shadowCoord * 11.2 - drift * 1.3);
        let cloudShadowMask = smoothstep(0.53, 0.78, shBase * 0.68 + shDetail * 0.32);
        let groundShadow = mix(1.0, 0.36, cloudShadowMask * smoothstep(-0.08, 0.25, sphereNdl));

        // Shade ground first with cloud shadow & terrain self-shadow, then overlay sunlit 3D cloud canopy
        let groundCol = albedo * (0.09 + ndl * 0.94 * terrainShadow * groundShadow) + vec3<f32>(spec * groundShadow);
        let cloudLight = 0.14 + max(0.0, sphereNdl) * 0.96;
        let cloudTint = mix(vec3<f32>(0.76, 0.84, 0.94), vec3<f32>(0.96, 0.97, 0.99), smoothstep(0.0, 0.35, sphereNdl));
        let cloudCol = cloudTint * cloudLight;
        let litSurf = mix(groundCol, cloudCol, cloudDensity * 0.74);

        // Aerial perspective Rayleigh rim + sunset Mie terminator glow
        let atmoVeil = rimCol * fres * (0.30 + max(0.0, sphereNdl) * 0.68);
        let sunsetTerm = vec3<f32>(0.92, 0.44, 0.24) * twilight;
        res.color = litSurf + sunsetTerm + atmoVeil;
        return res;
      } else if (bodyKind == 1) {
        let warp = noise3(sphereNrm * 4.2 + vec3<f32>(timeSec * 0.03, 0.0, seedOff));
        let latBand = sin(sphereNrm.y * 17.0 + warp * 3.4);
        let stormSpot = exp(-length(sphereNrm - safeNorm(vec3<f32>(0.45, -0.22, 0.86))) * 7.5);
        albedo = mix(vec3<f32>(0.64, 0.50, 0.34), vec3<f32>(0.88, 0.78, 0.60), latBand * 0.5 + 0.5);
        albedo = mix(albedo, vec3<f32>(0.90, 0.44, 0.28), stormSpot * 0.82);
        rimCol = vec3<f32>(0.84, 0.72, 0.46);

        // P0 #2: Smooth Cassini-aware Planetary Ring Shadow onto Kronos Cloud Bands
        let ringN = safeNorm(vec3<f32>(0.24, 0.92, 0.30));
        let sDenom = dot(sunWorld, ringN);
        if (abs(sDenom) > 0.005) {
          let ts = dot(-hitLocal, ringN) / sDenom;
          if (ts > 0.01) {
            let pRing = length(hitLocal + sunWorld * ts);
            if (pRing > 1.72 && pRing < 3.52) {
              let rBand = sin(pRing * 28.0) * 0.5 + 0.5;
              let cGap = (pRing - 2.62) * 9.5;
              let cassini = 1.0 - exp(-(cGap * cGap));
              let ringEdge = smoothstep(1.72, 1.94, pRing) * (1.0 - smoothstep(3.15, 3.52, pRing));
              let ringOpacity = clamp((0.36 + rBand * 0.45) * cassini * ringEdge, 0.0, 0.82);
              ndl = ndl * (1.0 - ringOpacity * 0.78);
            }
          }
        }
      } else if (bodyKind == 2) {
        albedo = mix(vec3<f32>(0.16, 0.13, 0.13), vec3<f32>(0.38, 0.26, 0.22), clamp(fd.y * 1.4, 0.0, 1.0));
        let crackMask = 1.0 - smoothstep(0.0, 0.085, abs(fd.x - 0.015));
        let pulse = 0.82 + 0.18 * sin(timeSec * 2.2 + fd.y * 10.0);
        emissive = vec3<f32>(1.32, 0.44, 0.08) * crackMask * pulse;
        rimCol = vec3<f32>(0.96, 0.44, 0.18);
      } else {
        albedo = mix(vec3<f32>(0.55, 0.66, 0.74), vec3<f32>(0.84, 0.92, 0.98), clamp(fd.y * 1.5, 0.0, 1.0));
        spec = pow(max(1e-4, dot(reflect(rd, reliefNrm), sunWorld)), 24.0) * 0.24;
        rimCol = vec3<f32>(0.52, 0.86, 0.98);
      }

      res.color = albedo * (0.10 + ndl * 0.92 * terrainShadow) + vec3<f32>(spec * terrainShadow) + emissive +
        vec3<f32>(0.58, 0.38, 0.28) * twilight +
        rimCol * fres * (0.24 + ndl * 0.6);
    }
  }
  return res;
}

// P0 #2: 3D Fractal Star Helios-Prime (Boiling convection granules + magnetic coronal prominence loops)
fn evalFractalStar(ro: vec3<f32>, rd: vec3<f32>, sunWorld: vec3<f32>, timeSec: f32) -> vec3<f32> {
  let starCenter = sunWorld * 34.0;
  let starR = 3.2;
  let oc = ro - starCenter;
  let b = dot(oc, rd);
  let closestT = max(0.0, -b);
  let closestPt = oc + rd * closestT;
  let distC = length(closestPt);
  if (distC > 10.5) { return vec3<f32>(0.0); }

  let dirFromCenter = safeNorm(closestPt);
  let flareNoise = noise3(dirFromCenter * 5.2 + vec3<f32>(timeSec * 0.18, -timeSec * 0.12, 0.0));
  let fN = max(0.0, flareNoise);
  let flareSpokes = fN * fN;
  let rimDist = max(0.0, distC - starR);

  // Magnetic coronal prominence arcs looping off the solar limb
  var loopAngle = 0.0;
  if (dot(dirFromCenter.xz, dirFromCenter.xz) > 1e-6) {
    loopAngle = atan2(dirFromCenter.z, dirFromCenter.x);
  }
  let promArc = pow(max(1e-4, abs(sin(loopAngle * 5.0 + timeSec * 0.35 + flareNoise * 4.2))), 3.0);
  let prominence = promArc * exp(-rimDist * 1.15) * (0.45 + 0.75 * fN);

  let corona = exp(-rimDist * 0.68) * (0.34 + 0.85 * flareSpokes) + exp(-rimDist * 2.3) * 0.70 + prominence * 0.65;
  var col = vec3<f32>(1.08, 0.56, 0.16) * corona + vec3<f32>(1.15, 0.38, 0.10) * prominence * 0.45;

  let disc = b * b - (dot(oc, oc) - starR * starR);
  if (disc > 0.0) {
    let t = max(0.01, -b - sqrt(disc));
    let hitN = safeNorm(oc + rd * t);
    let gran1 = noise3(hitN * 9.5 + vec3<f32>(timeSec * 0.14, 0.0, -timeSec * 0.09));
    let gran2 = noise3(hitN * 24.0 - vec3<f32>(0.0, timeSec * 0.22, 0.0));
    let plasma = gran1 * 0.6 + gran2 * 0.4;
    let limb = pow(max(1e-4, dot(hitN, -rd)), 0.45);
    let cellCol = mix(vec3<f32>(0.94, 0.34, 0.06), vec3<f32>(1.28, 0.98, 0.70), smoothstep(0.28, 0.78, plasma));
    col = cellCol * (0.55 + 0.55 * limb);
  }
  return col;
}

// Evaluate All Celestial Bodies in World Coordinates (used by BOTH Orbital & Upper-Atmosphere Views)
struct CosmosEvalResult {
  color: vec3<f32>,
  bestT: f32,
  hitWorld: vec3<f32>,
  hitNormal: vec3<f32>,
};

fn evalOrbitalWorldCosmos(
  ro: vec3<f32>,
  rd: vec3<f32>,
  fwdWorld: vec3<f32>,
  sunWorld: vec3<f32>,
  oct: i32,
  speedNorm: f32,
  timeSec: f32,
) -> CosmosEvalResult {
  var color = evalCosmosSky(ro, rd, fwdWorld, speedNorm, timeSec);
  var bestT = 1000.0;
  var bestWorld = vec3<f32>(0.0);
  var bestNormal = vec3<f32>(0.0, 1.0, 0.0);

  let starCol = evalFractalStar(ro, rd, sunWorld, timeSec);
  color = color + starCol;

  // 1. Terra-Fractal at (0,0,0), R=1.0
  let hitTerra = traceFractalPlanetBody(ro, rd, vec3<f32>(0.0), 1.0, sunWorld, oct, u.sunAndSeed.w, 0, bestT, timeSec);
  if (hitTerra.t < bestT) {
    bestT = hitTerra.t;
    color = hitTerra.color;
    bestWorld = hitTerra.hitWorld;
    bestNormal = hitTerra.hitNormal;
  } else {
    color = color + hitTerra.color;
  }

  // 2. Ignis-V at (-9.5, -2.1, -4.2), R=0.72
  let hitIgnis = traceFractalPlanetBody(ro, rd, vec3<f32>(-9.5, -2.1, -4.2), 0.72, sunWorld, min(oct, 5), 41.7, 2, bestT, timeSec);
  if (hitIgnis.t < bestT) {
    bestT = hitIgnis.t;
    color = hitIgnis.color;
    bestWorld = hitIgnis.hitWorld;
    bestNormal = hitIgnis.hitNormal;
  } else {
    color = color + hitIgnis.color;
  }

  // 3. Cryo-Luna at (-2.1, 1.35, -1.2), R=0.26
  let hitCryo = traceFractalPlanetBody(ro, rd, vec3<f32>(-2.1, 1.35, -1.2), 0.26, sunWorld, min(oct, 5), 83.2, 3, bestT, timeSec);
  if (hitCryo.t < bestT) {
    bestT = hitCryo.t;
    color = hitCryo.color;
    bestWorld = hitCryo.hitWorld;
    bestNormal = hitCryo.hitNormal;
  } else {
    color = color + hitCryo.color;
  }

  // 4. Kronos-IX Ringed Gas Giant at (7.4, -0.4, -12.5), R=1.35 + Mie Phase-Scattered FBM Icy Rings
  let kronosPos = vec3<f32>(7.4, -0.4, -12.5);
  let hitKronos = traceFractalPlanetBody(ro, rd, kronosPos, 1.35, sunWorld, min(oct, 5), 19.4, 1, bestT, timeSec);
  if (hitKronos.t < bestT) {
    bestT = hitKronos.t;
    color = hitKronos.color;
    bestWorld = hitKronos.hitWorld;
    bestNormal = hitKronos.hitNormal;
  } else {
    color = color + hitKronos.color;
  }

  // Ray-plane intersect Kronos FBM Rings with Mie forward scattering + planetary shadow test
  let ringN = safeNorm(vec3<f32>(0.24, 0.92, 0.30));
  let denom = dot(rd, ringN);
  if (abs(denom) > 0.002) {
    let tRing = dot(kronosPos - ro, ringN) / denom;
    if (tRing > 0.01 && tRing < bestT) {
      let rp = ro + rd * tRing - kronosPos;
      let rDist = length(rp);
      if (rDist > 1.78 && rDist < 3.45) {
        let band1 = noise3(vec3<f32>(rDist * 9.5, rDist * 3.1, 4.2));
        let band2 = sin(rDist * 28.0 + band1 * 2.5) * 0.5 + 0.5;
        let cGap = (rDist - 2.62) * 9.5;
        let cassini = 1.0 - exp(-(cGap * cGap));
        let edgeFade = smoothstep(1.78, 1.94, rDist) * (1.0 - smoothstep(3.15, 3.45, rDist));
        let ringAlpha = clamp((0.35 + band2 * 0.45) * cassini * edgeFade, 0.0, 0.90);
        let rb = dot(rp, sunWorld);
        let rc = dot(rp, rp) - 1.35 * 1.35;
        let inShadow = select(0.0, 1.0, (rb < 0.0) && (rb * rb - rc > 0.0));
        let ringLit = mix(1.0, 0.14, inShadow);
        let ringPhase = 0.76 + 0.68 * pow(max(1e-4, 0.5 + 0.5 * dot(rd, sunWorld)), 3.0);
        let ringCol = mix(vec3<f32>(0.68, 0.62, 0.52), vec3<f32>(0.92, 0.88, 0.78), band1) * ringLit * ringPhase;
        color = mix(color, ringCol, ringAlpha);
        bestT = min(bestT, tRing);
        bestWorld = ro + rd * tRing;
        bestNormal = ringN;
      }
    }
  }

  return CosmosEvalResult(color, bestT, bestWorld, bestNormal);
}

// P0 #3: 3D Camera-Space Perspective Dual Wing Lasers + Muzzle Emitter Glow + Converged Impact Shockwave
fn evalPerspectiveDualLasers(screen: vec2<f32>, hitDepth: f32, hasImpact: bool, fovScale: f32, laserTimer: f32, timeSec: f32) -> vec3<f32> {
  if (laserTimer <= 0.01) { return vec3<f32>(0.0); }
  let rdCam = safeNorm(vec3<f32>(screen.x * fovScale, screen.y * fovScale, 1.0));
  let targetZ = clamp(hitDepth, 2.2, 26.0);
  let target = vec3<f32>(0.0, 0.0, targetZ);

  var acc = vec3<f32>(0.0);
  for (var side: i32 = 0; side < 2; side = side + 1) {
    let sx = select(-0.70, 0.70, side == 1);
    let muzzle = vec3<f32>(sx, -0.39, 0.24);
    let seg = target - muzzle;
    let e = dot(seg, seg);
    let r = -muzzle;
    let f = dot(seg, r);
    let c = dot(rdCam, r);
    let b = dot(rdCam, seg);
    let denom = max(1e-5, e - b * b);
    var s = clamp((b * f - c * e) / denom, 0.05, 40.0);
    let uParam = clamp((b * s + f) / max(1e-5, e), 0.0, 1.0);
    let pt = muzzle + seg * uParam;
    s = max(0.08, dot(rdCam, pt));

    if (s <= hitDepth + 0.15) {
      let dist = length(rdCam * s - pt);
      let angDist = dist / max(0.24, s);
      let wCone = mix(0.032, 0.0052, uParam);
      let rW = angDist / max(1e-4, wCone);
      let core = exp(-(rW * rW));
      let halo = exp(-angDist / (wCone * 3.4)) * 0.56;
      let pulse = 0.78 + 0.22 * sin(uParam * 26.0 - timeSec * 42.0);
      let beamPower = (core * 1.50 + halo) * pulse;
      let col = mix(vec3<f32>(0.18, 0.86, 1.0), vec3<f32>(0.94, 0.99, 1.0), core);
      acc = acc + col * beamPower;
    }

    // Wingtip muzzle plasma bloom near bottom corners
    let mDir = safeNorm(muzzle);
    let mDist = length(rdCam - mDir);
    let mBloom = exp(-mDist * 14.0) * 0.95 + exp(-mDist * 4.5) * 0.22;
    acc = acc + vec3<f32>(0.32, 0.88, 1.0) * mBloom;
  }

  let rCenter = length(screen);
  let centerFlare = exp(-rCenter * 18.0) * 0.92;
  acc = acc + vec3<f32>(0.45, 0.94, 1.0) * centerFlare;

  // Impact Shockwave Ring & Hot Plasma Core when beam strikes target/surface
  if (hasImpact) {
    let phase = clamp(1.0 - laserTimer / 0.45, 0.0, 1.0);
    let ringRadius = 0.02 + phase * 0.15;
    let ringD = (rCenter - ringRadius) / 0.018;
    let ringWave = exp(-(ringD * ringD)) * (1.0 - phase) * 1.15;
    let impactSpark = exp(-rCenter * 28.0) * 1.25;
    acc = acc + vec3<f32>(1.0, 0.74, 0.34) * impactSpark + vec3<f32>(0.38, 0.92, 1.0) * ringWave;
  }

  return acc * min(1.0, laserTimer * 2.5);
}

@fragment
fn fsMain(in: VsOut) -> @location(0) vec4<f32> {
  let screen = vec2<f32>(in.uv.x * u.camRight.w, in.uv.y);
  let rd = safeNorm(u.camFwd.xyz + screen.x * u.camRight.xyz + screen.y * u.camUp.xyz);
  let alt = u.camPos.w;
  let oct = i32(clamp(u.camUp.w, 2.0, 8.0));
  let sun = safeNorm(u.sunAndSeed.xyz);
  let timeSec = u.camFwd.w;
  let speedNorm = u.flightMeta.y;
  let fovScale = max(0.45, u.flightMeta.z);
  let laserT = u.laserInfo.x;

  var color = vec3<f32>(0.0);
  var hitDepth = 18.0;
  var hasImpact = false;
  let isCloseSurface = alt < 18000.0;

  if (!isCloseSurface) {
    let ro = u.camPos.xyz;
    let fwdWorld = safeNorm(u.camFwd.xyz);
    let res = evalOrbitalWorldCosmos(ro, rd, fwdWorld, sun, oct, speedNorm, timeSec);
    color = res.color;
    hasImpact = res.bestT < 900.0;
    hitDepth = clamp(res.bestT * 4.5, 2.2, 26.0);

    // Real 3D Plasma Point-Light Illumination on Target Surface at Center Convergence Point
    if (laserT > 0.01 && res.bestT < 900.0) {
      let centerHit = evalOrbitalWorldCosmos(ro, fwdWorld, fwdWorld, sun, 3, 0.0, timeSec);
      if (centerHit.bestT < 900.0) {
        let dImp = length(res.hitWorld - centerHit.hitWorld);
        let impLight = exp(-dImp * 6.5) * min(1.0, laserT * 2.6);
        color = color + vec3<f32>(0.25, 0.88, 1.05) * impLight * 0.85;
      }
    }
  } else {
    // Reconstruct ENU -> World transform from cosmosMeta.xyz so upper sky renders the same live 3D cosmos!
    let pUp = safeNorm(u.cosmosMeta.xyz);
    let pRef = select(vec3<f32>(0.0, 1.0, 0.0), vec3<f32>(1.0, 0.0, 0.0), abs(pUp.y) > 0.92);
    let pEast = safeNorm(cross(pRef, pUp));
    let pNorth = cross(pUp, pEast);
    let rdWorld = safeNorm(rd.x * pEast + rd.y * pUp + rd.z * pNorth);
    let fwdWorld = safeNorm(u.camFwd.x * pEast + u.camFwd.y * pUp + u.camFwd.z * pNorth);
    let sunWorld = safeNorm(sun.x * pEast + sun.y * pUp + sun.z * pNorth);
    let roSurface = pUp * (1.0 + alt / 6371000.0);

    let skyRes = evalOrbitalWorldCosmos(roSurface, rdWorld, fwdWorld, sunWorld, min(oct, 4), speedNorm, timeSec);
    let skyHorizon = vec3<f32>(0.36, 0.44, 0.52);
    let skyZenith = vec3<f32>(0.04, 0.08, 0.16);
    let atmoDensity = clamp(exp(-alt / 14000.0), 0.18, 1.0);
    let skyGrad = mix(skyHorizon, skyZenith, clamp(rd.y * 2.1 + 0.14, 0.0, 1.0));
    let spaceMix = clamp((1.0 - atmoDensity) * 0.72 + smoothstep(0.05, 0.65, rd.y) * 0.68, 0.12, 0.92);
    let fullSky = mix(skyGrad, skyGrad * 0.35 + skyRes.color, spaceMix);
    color = fullSky;

    let roLocal = vec3<f32>(0.0, clamp(alt / max(0.003, u.laserInfo.w), 0.9, 2.8), 0.0);
    var t = 0.06;
    var hit = false;
    var hitMat = 1.0;
    var hitP = roLocal;
    var hitInfo = vec3<f32>(0.0);

    for (var s: i32 = 0; s < 44; s = s + 1) {
      let p = roLocal + rd * t;
      let tr = sampleCascadeTerrain(p.xz);
      var d = p.y - tr.x;
      var mat = 1.0;
      if (alt < 16.0) {
        let bio = sampleMicroBiotaSdf(p, tr.x);
        if (bio.x < d) {
          d = bio.x;
          mat = bio.y;
        }
      }
      if (d < 0.008 * (1.0 + t * 0.07)) {
        hit = true;
        hitMat = mat;
        hitP = p;
        hitInfo = tr;
        break;
      }
      t = t + max(0.015, d * 0.58);
      if (t > 38.0) { break; }
    }

    if (hit) {
      hasImpact = true;
      hitDepth = t;
      let eps = 0.022 * (1.0 + t * 0.06);
      let hL = sampleCascadeTerrain(hitP.xz - vec2<f32>(eps, 0.0)).x;
      let hR = sampleCascadeTerrain(hitP.xz + vec2<f32>(eps, 0.0)).x;
      let hD = sampleCascadeTerrain(hitP.xz - vec2<f32>(0.0, eps)).x;
      let hU = sampleCascadeTerrain(hitP.xz + vec2<f32>(0.0, eps)).x;
      let nrm = safeNorm(vec3<f32>(hL - hR, 2.0 * eps, hD - hU));

      let ndl = max(0.0, dot(nrm, sun));
      let cShadow = select(1.0, traceCascadeSoftShadow(hitP + nrm * 0.03, sun), ndl > 0.02);
      let slope = 1.0 - max(0.0, nrm.y);
      let ao = clamp(1.0 - hitInfo.z * 0.72, 0.25, 1.0);

      var surfCol = mix(
        vec3<f32>(0.42, 0.38, 0.34),
        vec3<f32>(0.58, 0.51, 0.42),
        clamp(hitInfo.y * 0.9, 0.0, 1.0)
      );
      surfCol = mix(surfCol, vec3<f32>(0.27, 0.25, 0.24), clamp(slope * 1.4, 0.0, 1.0));
      if (hitInfo.z > 0.08) {
        surfCol = mix(surfCol, vec3<f32>(0.12, 0.14, 0.17), clamp(hitInfo.z, 0.0, 0.85));
      }

      if (hitMat > 2.5) {
        surfCol = vec3<f32>(0.78, 0.58, 0.34);
      } else if (hitMat > 1.5) {
        surfCol = vec3<f32>(0.28, 0.56, 0.48);
      }

      var shaded = surfCol * ao * (0.22 + ndl * 0.88 * cShadow) + vec3<f32>(0.06, 0.09, 0.13) * max(0.0, nrm.y);
      if (laserT > 0.01) {
        let rSpot = length(screen);
        let impSplash = exp(-(rSpot * rSpot) * 90.0) * min(1.0, laserT * 2.5);
        shaded = shaded + vec3<f32>(0.32, 0.88, 1.05) * impSplash;
      }
      let fog = exp(-t * 0.048);
      color = mix(fullSky, shaded, fog);
    }
  }

  // Perspective Dual Cockpit Wing Lasers + Muzzle Flash + Impact Shockwave
  color = color + evalPerspectiveDualLasers(screen, hitDepth, hasImpact, fovScale, laserT, timeSec);

  let luma = dot(color, vec3<f32>(0.299, 0.587, 0.114));
  if (luma > 0.65) {
    color = color + (color - vec3<f32>(0.65)) * 0.38;
  }

  return vec4<f32>(clamp(color, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}
`;

/* ============================================================================
 * PASS 2 WEBGPU POST-PROCESSING SHADER:
 * GRAVITATIONAL LENSING EINSTEIN RING + FTL STREAKS HALO + FOV BARREL/CHROMATIC DISTORTION
 * ========================================================================== */
export const FRACTAL_WARP_POST_WGSL = /* wgsl */ `
struct FractalUniforms {
  camPos: vec4<f32>,
  camFwd: vec4<f32>,
  camRight: vec4<f32>,      // w = aspect
  camUp: vec4<f32>,
  sunAndSeed: vec4<f32>,
  laserInfo: vec4<f32>,
  cascadeAnchor: vec4<f32>,
  cascadeMeta: vec4<f32>,
  cosmosMeta: vec4<f32>,
  flightMeta: vec4<f32>,    // y = speedNorm, z = fovScale, w = warpIntensity
};

@group(0) @binding(0) var<uniform> u: FractalUniforms;
@group(0) @binding(1) var sceneTex: texture_2d<f32>;
@group(0) @binding(2) var sceneSamp: sampler;

struct VsOut {
  @builtin(position) pos: vec4<f32>,
  @location(0) uv: vec2<f32>,
};

@vertex
fn vsMain(@builtin(vertex_index) vid: u32) -> VsOut {
  var quad = array<vec2<f32>, 6>(
    vec2<f32>(-1.0, -1.0), vec2<f32>(1.0, -1.0), vec2<f32>(-1.0, 1.0),
    vec2<f32>(-1.0, 1.0), vec2<f32>(1.0, -1.0), vec2<f32>(1.0, 1.0)
  );
  let p = quad[vid];
  var out: VsOut;
  out.pos = vec4<f32>(p, 0.0, 1.0);
  out.uv = p;
  return out;
}

fn hash3p(p: vec3<f32>) -> f32 {
  var q = fract(p * vec3<f32>(0.1031, 0.1030, 0.0973));
  q = q + dot(q, q.yxz + 33.33);
  return fract((q.x + q.y) * q.z);
}

fn noise3p(p: vec3<f32>) -> f32 {
  let i = floor(p);
  let f = fract(p);
  let t = f * f * (3.0 - 2.0 * f);
  let n00 = mix(hash3p(i + vec3<f32>(0.0, 0.0, 0.0)), hash3p(i + vec3<f32>(1.0, 0.0, 0.0)), t.x);
  let n10 = mix(hash3p(i + vec3<f32>(0.0, 1.0, 0.0)), hash3p(i + vec3<f32>(1.0, 1.0, 0.0)), t.x);
  let n01 = mix(hash3p(i + vec3<f32>(0.0, 0.0, 1.0)), hash3p(i + vec3<f32>(1.0, 0.0, 1.0)), t.x);
  let n11 = mix(hash3p(i + vec3<f32>(0.0, 1.0, 1.0)), hash3p(i + vec3<f32>(1.0, 1.0, 1.0)), t.x);
  return mix(mix(n00, n10, t.y), mix(n01, n11, t.y), t.z);
}

fn isoToTexUv(pIso: vec2<f32>, aspect: f32) -> vec2<f32> {
  let ndc = vec2<f32>(pIso.x / max(0.25, aspect), pIso.y);
  return clamp(vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5), vec2<f32>(0.001), vec2<f32>(0.999));
}

@fragment
fn fsPostMain(in: VsOut) -> @location(0) vec4<f32> {
  let warp = clamp(u.flightMeta.w, 0.0, 1.0);
  let aspect = max(0.25, u.camRight.w);
  let timeSec = u.camFwd.w;
  let baseUv = clamp(vec2<f32>(in.uv.x * 0.5 + 0.5, 0.5 - in.uv.y * 0.5), vec2<f32>(0.0), vec2<f32>(1.0));

  if (warp <= 0.004) {
    return textureSampleLevel(sceneTex, sceneSamp, baseUv, 0.0);
  }

  let p = vec2<f32>(in.uv.x * aspect, in.uv.y);
  let r = length(p);
  let dir = select(vec2<f32>(1.0, 0.0), p / max(1e-4, r), r > 1e-4);

  // 1. Gravitational Lensing Einstein Ring & Relativistic FOV Barrel Aberration
  let rEinstein = mix(0.60, 0.44, warp);
  let dRing = (r - rEinstein) / 0.21;
  let einsteinBand = exp(-(dRing * dRing));
  let barrelTerm = -0.17 * warp * min(1.8, r * r);
  let lensDeflect = -0.16 * warp * einsteinBand;
  let baseScale = max(0.26, 1.0 + barrelTerm + lensDeflect);

  // Relativistic Doppler Chromatic Dispersion (RGB radial channel split)
  let disp = warp * (0.008 + 0.016 * min(1.5, r * r) + 0.015 * einsteinBand);
  let uvR = isoToTexUv(p * (baseScale * (1.0 + disp)), aspect);
  let uvG = isoToTexUv(p * baseScale, aspect);
  let uvB = isoToTexUv(p * (baseScale * (1.0 - disp)), aspect);

  var color = vec3<f32>(
    textureSampleLevel(sceneTex, sceneSamp, uvR, 0.0).r,
    textureSampleLevel(sceneTex, sceneSamp, uvG, 0.0).g,
    textureSampleLevel(sceneTex, sceneSamp, uvB, 0.0).b
  );

  // 2. Multi-Tap Radial Superluminal Motion-Blur & Celestial Starburst Streaks
  var streakAccum = vec3<f32>(0.0);
  for (var k: i32 = 0; k < 8; k = k + 1) {
    let tk = f32(k) / 7.0;
    let tapScale = mix(baseScale, max(0.18, baseScale * (1.0 - 0.24 * warp)), tk);
    let tapCol = textureSampleLevel(sceneTex, sceneSamp, isoToTexUv(p * tapScale, aspect), 0.0).rgb;
    let tapLuma = dot(tapCol, vec3<f32>(0.299, 0.587, 0.114));
    let bright = max(0.0, tapLuma - 0.30) * 1.45;
    let dopplerTint = mix(vec3<f32>(0.42, 0.88, 1.28), vec3<f32>(0.90, 0.54, 1.22), tk);
    streakAccum = streakAccum + (tapCol * 0.55 + dopplerTint * bright) * (1.0 - tk * 0.55);
  }
  let radialFade = smoothstep(0.08, 0.50, r);
  color = color + (streakAccum / 8.0) * warp * radialFade * 0.52;

  // 3. Gravitational Lensing Einstein Halo + Procedural FTL Tunnel Streaks
  var theta = 0.0;
  if (r > 1e-4) {
    theta = atan2(p.y, p.x);
  }
  let radialFlow = r * 4.2 - timeSec * (5.5 + warp * 8.0);
  let rayNoise = noise3p(vec3<f32>(dir * 32.0, radialFlow));
  let fineNoise = noise3p(vec3<f32>(dir * 68.0 + vec2<f32>(4.7, 1.9), radialFlow * 1.35));
  let spokeWave = pow(max(1e-4, 0.5 + 0.5 * cos(theta * 24.0 + rayNoise * 6.0)), 4.0);
  let fineStreak = pow(max(1e-4, fineNoise), 3.0) * (0.45 + 0.55 * spokeWave);
  let tunnelMask = smoothstep(0.14, 0.56, r) * (0.55 + 0.45 * min(1.3, r));

  let ftlCyan = vec3<f32>(0.34, 0.86, 1.24) * fineStreak * tunnelMask * warp * 1.25;
  let ftlViolet = vec3<f32>(0.82, 0.46, 1.18) * spokeWave * smoothstep(0.32, 1.15, r) * warp * 0.42;

  // Crisp Einstein Photon Ring + Chromatic Lensing Aura
  let dSharp = (r - rEinstein) / 0.048;
  let sharpRing = exp(-(dSharp * dSharp)) * (0.68 + 0.32 * sin(theta * 6.0 - timeSec * 4.2 + rayNoise * 3.0));
  let ringAura = einsteinBand * (0.42 + 0.35 * rayNoise);
  let einsteinCol = vec3<f32>(0.68, 0.88, 1.22) * sharpRing * 0.56 + vec3<f32>(0.98, 0.68, 0.42) * ringAura * 0.28;

  color = color + ftlCyan + ftlViolet + einsteinCol * warp;

  // Subtle peripheral curvature darkening outside warp throat
  let edgeVig = clamp(1.0 - max(0.0, r - 0.85) * 0.28 * warp, 0.70, 1.0);
  color = color * edgeVig;

  return vec4<f32>(clamp(color, vec3<f32>(0.0), vec3<f32>(1.0)), 1.0);
}
`;

/**
 * Software reference raymarcher matching WGSL multi-planet cosmos, star, spiral galaxies,
 * continuous infinite-cascade fractal SDF, and 3D perspective wing lasers.
 */
let swHdrScratch = new Float32Array(0);

function sampleSwHdrBilinear(
  buf: Float32Array,
  w: number,
  h: number,
  u: number,
  v: number,
  ch: 0 | 1 | 2,
): number {
  const fx = Math.max(0, Math.min(w - 1.001, u * w - 0.5));
  const fy = Math.max(0, Math.min(h - 1.001, v * h - 0.5));
  const x0 = Math.floor(fx);
  const y0 = Math.floor(fy);
  const x1 = Math.min(w - 1, x0 + 1);
  const y1 = Math.min(h - 1, y0 + 1);
  const tx = fx - x0;
  const ty = fy - y0;
  const i00 = (y0 * w + x0) * 3 + ch;
  const i10 = (y0 * w + x1) * 3 + ch;
  const i01 = (y1 * w + x0) * 3 + ch;
  const i11 = (y1 * w + x1) * 3 + ch;
  const top = buf[i00] + (buf[i10] - buf[i00]) * tx;
  const bot = buf[i01] + (buf[i11] - buf[i01]) * tx;
  return top + (bot - top) * ty;
}

function applyWarpLensingPostProcessCpu(
  hdr: Float32Array,
  outRgba: Uint8ClampedArray,
  w: number,
  h: number,
  aspect: number,
  warp: number,
  timeSec: number,
): void {
  const rEinstein = 0.60 + (0.44 - 0.60) * warp;
  for (let py = 0; py < h; py++) {
    const ndcY = (1 - (py + 0.5) / h) * 2 - 1;
    for (let px = 0; px < w; px++) {
      const ndcX = ((px + 0.5) / w) * 2 - 1;
      const pX = ndcX * aspect;
      const pY = ndcY;
      const r = Math.hypot(pX, pY);
      const dirX = r > 1e-4 ? pX / r : 1;
      const dirY = r > 1e-4 ? pY / r : 0;

      const dRing = (r - rEinstein) / 0.21;
      const einsteinBand = Math.exp(-(dRing * dRing));
      const barrelTerm = -0.17 * warp * Math.min(1.8, r * r);
      const lensDeflect = -0.16 * warp * einsteinBand;
      const baseScale = Math.max(0.26, 1.0 + barrelTerm + lensDeflect);

      const disp = warp * (0.008 + 0.016 * Math.min(1.5, r * r) + 0.015 * einsteinBand);
      const toU = (qX: number) => Math.max(0.001, Math.min(0.999, (qX / aspect) * 0.5 + 0.5));
      const toV = (qY: number) => Math.max(0.001, Math.min(0.999, 0.5 - qY * 0.5));

      let rOut = sampleSwHdrBilinear(
        hdr,
        w,
        h,
        toU(pX * baseScale * (1 + disp)),
        toV(pY * baseScale * (1 + disp)),
        0,
      );
      let gOut = sampleSwHdrBilinear(hdr, w, h, toU(pX * baseScale), toV(pY * baseScale), 1);
      let bOut = sampleSwHdrBilinear(
        hdr,
        w,
        h,
        toU(pX * baseScale * (1 - disp)),
        toV(pY * baseScale * (1 - disp)),
        2,
      );

      // Multi-tap radial superluminal motion blur & starburst streak gather
      let sR = 0;
      let sG = 0;
      let sB = 0;
      for (let k = 0; k < 6; k++) {
        const tk = k / 5;
        const tapScale = baseScale + (Math.max(0.18, baseScale * (1 - 0.24 * warp)) - baseScale) * tk;
        const uTap = toU(pX * tapScale);
        const vTap = toV(pY * tapScale);
        const tr = sampleSwHdrBilinear(hdr, w, h, uTap, vTap, 0);
        const tg = sampleSwHdrBilinear(hdr, w, h, uTap, vTap, 1);
        const tb = sampleSwHdrBilinear(hdr, w, h, uTap, vTap, 2);
        const luma = tr * 0.299 + tg * 0.587 + tb * 0.114;
        const bright = Math.max(0, luma - 0.30) * 1.45;
        const wTap = 1 - tk * 0.55;
        const dR = 0.42 + (0.90 - 0.42) * tk;
        const dG = 0.88 + (0.54 - 0.88) * tk;
        const dB = 1.28 + (1.22 - 1.28) * tk;
        sR += (tr * 0.55 + dR * bright) * wTap;
        sG += (tg * 0.55 + dG * bright) * wTap;
        sB += (tb * 0.55 + dB * bright) * wTap;
      }
      const radFade = smoothstep(0.08, 0.50, r);
      const streakGain = (warp * radFade * 0.52) / 6;
      rOut += sR * streakGain;
      gOut += sG * streakGain;
      bOut += sB * streakGain;

      // Gravitational lensing Einstein photon ring + procedural FTL tunnel streaks
      const theta = r > 1e-4 ? Math.atan2(pY, pX) : 0;
      const radialFlow = r * 4.2 - timeSec * (5.5 + warp * 8.0);
      const rayN = noise3D(dirX * 32, dirY * 32, radialFlow);
      const fineN = noise3D(dirX * 68 + 4.7, dirY * 68 + 1.9, radialFlow * 1.35);
      const spoke = Math.pow(Math.max(1e-4, 0.5 + 0.5 * Math.cos(theta * 24 + rayN * 6)), 4);
      const fineStreak = Math.pow(Math.max(1e-4, fineN), 3) * (0.45 + 0.55 * spoke);
      const tunnelMask = smoothstep(0.14, 0.56, r) * (0.55 + 0.45 * Math.min(1.3, r));

      rOut += 0.34 * fineStreak * tunnelMask * warp * 1.25 + 0.82 * spoke * smoothstep(0.32, 1.15, r) * warp * 0.42;
      gOut += 0.86 * fineStreak * tunnelMask * warp * 1.25 + 0.46 * spoke * smoothstep(0.32, 1.15, r) * warp * 0.42;
      bOut += 1.24 * fineStreak * tunnelMask * warp * 1.25 + 1.18 * spoke * smoothstep(0.32, 1.15, r) * warp * 0.42;

      const dSharp = (r - rEinstein) / 0.048;
      const sharpRing = Math.exp(-(dSharp * dSharp)) * (0.68 + 0.32 * Math.sin(theta * 6 - timeSec * 4.2 + rayN * 3));
      const ringAura = einsteinBand * (0.42 + 0.35 * rayN);
      rOut += (0.68 * sharpRing * 0.56 + 0.98 * ringAura * 0.28) * warp;
      gOut += (0.88 * sharpRing * 0.56 + 0.68 * ringAura * 0.28) * warp;
      bOut += (1.22 * sharpRing * 0.56 + 0.42 * ringAura * 0.28) * warp;

      const vig = Math.max(0.7, Math.min(1, 1 - Math.max(0, r - 0.85) * 0.28 * warp));
      const idx = (py * w + px) * 4;
      outRgba[idx] = Math.max(0, Math.min(255, Math.round(rOut * vig * 255)));
      outRgba[idx + 1] = Math.max(0, Math.min(255, Math.round(gOut * vig * 255)));
      outRgba[idx + 2] = Math.max(0, Math.min(255, Math.round(bOut * vig * 255)));
      outRgba[idx + 3] = 255;
    }
  }
}

export function renderFractalPlanetSoftware(
  img: ImageData,
  state: FractalPlanet6DoFState,
  config: PlanetSeedConfig,
): void {
  const w = img.width;
  const h = img.height;
  const data = img.data;
  const scaleMeta = computeDynamicScaleBar(state.altitudeMeters);
  const alt = state.altitudeMeters;
  const oct = scaleMeta.octaves;
  const aspect = w / Math.max(1, h);
  const warpIntensity = computeWarpFieldStrength(state);
  const useWarpPost = warpIntensity > 0.004;
  if (useWarpPost && swHdrScratch.length < w * h * 3) {
    swHdrScratch = new Float32Array(w * h * 3);
  }

  const isOrbital = alt >= 18_000;
  const enu = computePlanetLocalEnuBasis(state.dir);
  const fwdUse = isOrbital ? state.forward : projectVectorToLocalEnu(state.forward, enu);
  const rightUse = isOrbital ? state.right : projectVectorToLocalEnu(state.right, enu);
  const upUse = isOrbital ? state.up : projectVectorToLocalEnu(state.up, enu);
  const sunUse = isOrbital ? state.sunDir : projectVectorToLocalEnu(state.sunDir, enu);

  const [fx, fy, fz] = fwdUse;
  const [rx, ry, rz] = rightUse;
  const [ux, uy, uz] = upUse;
  const [sx, sy, sz] = sunUse;

  const [wsx, wsy, wsz] = state.sunDir;
  const [roX, roY, roZ] = computeOrbitalWorldPos(state);
  const rOrbit = 1.0 + alt / PLANET_PHYSICAL_RADIUS_M;

  const cascade = computeCascadeUniformParams(state);
  const ridgeGain = Math.min(2.5, Math.max(0.4, config.ridgeAmp * 0.45));
  const seedFactor = (config.seed % 1000) * 0.17;
  const localCamY = Math.min(2.8, Math.max(0.9, alt / cascade.localScale));

  const speedNorm = computeShipSpeedNorm(state.shipSpeedMps ?? 0);
  const fovScale = computeDynamicFovScale(state);
  const wfx = state.forward[0];
  const wfy = state.forward[1];
  const wfz = state.forward[2];

  const kronos = getFractalCelestialBody('kronos');
  const ignis = getFractalCelestialBody('ignis');
  const cryo = getFractalCelestialBody('cryo');
  const starPos: [number, number, number] = [wsx * 34, wsy * 34, wsz * 34];

  for (let py = 0; py < h; py++) {
    const syN = (1 - (py + 0.5) / h) * 2 - 1;
    for (let px = 0; px < w; px++) {
      const sxN = ((px + 0.5) / w * 2 - 1) * aspect;
      const rdx = fx + sxN * rx * fovScale + syN * ux * fovScale;
      const rdy = fy + sxN * ry * fovScale + syN * uy * fovScale;
      const rdz = fz + sxN * rz * fovScale + syN * uz * fovScale;
      const rInv = 1 / (Math.hypot(rdx, rdy, rdz) || 1);
      const dx = rdx * rInv;
      const dy = rdy * rInv;
      const dz = rdz * rInv;

      // World ray direction even during local-ENU close-surface mode
      const wdx = isOrbital ? dx : dx * enu.east[0] + dy * enu.up[0] + dz * enu.north[0];
      const wdy = isOrbital ? dy : dx * enu.east[1] + dy * enu.up[1] + dz * enu.north[1];
      const wdz = isOrbital ? dz : dx * enu.east[2] + dy * enu.up[2] + dz * enu.north[2];

      const bg = sampleCosmosBackgroundCpu(wdx, wdy, wdz, state.timeSec, wfx, wfy, wfz, speedNorm);
      let rF = bg[0];
      let gF = bg[1];
      let bF = bg[2];
      let hitDepth = 18.0;
      let hasImpact = false;

      // Visible Fractal Star Helios-Prime (solar granules & coronal bloom)
      {
        const ocx = roX - starPos[0];
        const ocy = roY - starPos[1];
        const ocz = roZ - starPos[2];
        const bS = ocx * wdx + ocy * wdy + ocz * wdz;
        const cT = Math.max(0, -bS);
        const cpx = ocx + wdx * cT;
        const cpy = ocy + wdy * cT;
        const cpz = ocz + wdz * cT;
        const distC = Math.hypot(cpx, cpy, cpz);
        if (distC < 10.5) {
          const dInv = 1 / (distC || 1);
          const ncx = cpx * dInv;
          const ncy = cpy * dInv;
          const ncz = cpz * dInv;
          const flareN = noise3D(ncx * 5.2 + state.timeSec * 0.16, ncy * 5.2, ncz * 5.2);
          const rimD = Math.max(0, distC - 3.2);
          const loopAng = ncx === 0 && ncz === 0 ? 0 : Math.atan2(ncz, ncx);
          const prom = Math.pow(Math.abs(Math.sin(loopAng * 5 + state.timeSec * 0.35 + flareN * 4.2)), 3) *
            Math.exp(-rimD * 1.15) * (0.45 + 0.75 * flareN);
          const corona = Math.exp(-rimD * 0.68) * (0.34 + flareN * 0.85) + Math.exp(-rimD * 2.3) * 0.7 + prom * 0.65;
          rF += 1.08 * corona + 1.15 * prom * 0.45;
          gF += 0.56 * corona + 0.38 * prom * 0.45;
          bF += 0.16 * corona + 0.10 * prom * 0.45;
          const discS = bS * bS - (ocx * ocx + ocy * ocy + ocz * ocz - 3.2 * 3.2);
          if (discS > 0) {
            const tHit = Math.max(0.01, -bS - Math.sqrt(discS));
            const hx = (ocx + wdx * tHit) / 3.2;
            const hy = (ocy + wdy * tHit) / 3.2;
            const hz = (ocz + wdz * tHit) / 3.2;
            const gran = noise3D(hx * 11 + state.timeSec * 0.14, hy * 11, hz * 11);
            const limb = Math.pow(Math.max(0, -(hx * wdx + hy * wdy + hz * wdz)), 0.45);
            const bright = 0.58 + 0.52 * limb;
            rF = (0.92 + 0.33 * gran) * bright;
            gF = (0.36 + 0.58 * gran) * bright;
            bF = (0.08 + 0.56 * gran) * bright;
          }
        }
      }

      if (isOrbital) {
        let bestT = 1000.0;

        // Helper for tracing each fractal planet in SW fallback
        const traceSwBody = (
          cx: number,
          cy: number,
          cz: number,
          rad: number,
          seed: number,
          kind: 'terra' | 'kronos' | 'ignis' | 'cryo',
        ) => {
          const ocx = roX - cx;
          const ocy = roY - cy;
          const ocz = roZ - cz;
          const b = ocx * dx + ocy * dy + ocz * dz;
          const bound = rad * 1.15;
          const disc = b * b - (ocx * ocx + ocy * ocy + ocz * ocz - bound * bound);
          const camD = Math.hypot(ocx, ocy, ocz) || 1;

          const closestT = Math.max(0, -b);
          if (closestT < bestT) {
            const clx = ocx + dx * closestT;
            const cly = ocy + dy * closestT;
            const clz = ocz + dz * closestT;
            const cLen = Math.hypot(clx, cly, clz) || 1;
            const rimD = Math.max(0, (cLen - rad) / rad);
            const sunAlign = Math.max(0, (clx / cLen) * sx + (cly / cLen) * sy + (clz / cLen) * sz) * 0.7 + 0.3;
            const halo = Math.exp(-rimD * 14) * sunAlign * (kind === 'terra' ? 0.72 : 0.5);
            if (kind === 'ignis') {
              rF += 0.95 * halo;
              gF += 0.42 * halo;
              bF += 0.18 * halo;
            } else if (kind === 'kronos') {
              rF += 0.78 * halo;
              gF += 0.66 * halo;
              bF += 0.42 * halo;
            } else {
              rF += 0.28 * halo;
              gF += 0.54 * halo;
              bF += 0.76 * halo;
            }
          }

          if (disc <= 0) return;
          let t = Math.max(0.005, -b - Math.sqrt(disc));
          if (t >= bestT) return;

          let hit = false;
          let pxHit = ocx;
          let pyHit = ocy;
          let pzHit = ocz;
          const surfOct = kind === 'terra' ? Math.max(5, oct) : Math.max(4, oct);

          for (let step = 0; step < 14; step++) {
            const ppx = ocx + dx * t;
            const ppy = ocy + dy * t;
            const ppz = ocz + dz * t;
            const plen = Math.hypot(ppx, ppy, ppz) || 1;
            let disp = 0;
            if (kind === 'kronos') {
              disp = Math.sin((ppy / plen) * 14) * 0.007;
            } else {
              const fd = sampleSphericalFbmTerrain(ppx / plen, ppy / plen, ppz / plen, surfOct, seed);
              disp = fd.elevation * 0.062 + fd.ridge * 0.036 * ridgeGain;
            }
            const sdf = plen - rad * (1 + disp);
            if (sdf < 0.003 * rad * Math.max(0.1, camD / rad - 1.0)) {
              hit = true;
              pxHit = ppx;
              pyHit = ppy;
              pzHit = ppz;
              break;
            }
            t += Math.max(0.003 * rad, sdf * 0.82);
            if (t > bestT || t > camD + rad * 1.3) break;
          }

          if (hit) {
            bestT = t;
            hasImpact = true;
            hitDepth = Math.max(2.2, Math.min(26.0, t * 4.5));
            const pLen = Math.hypot(pxHit, pyHit, pzHit) || 1;
            const hx = pxHit / pLen;
            const hy = pyHit / pLen;
            const hz = pzHit / pLen;
            const fd = sampleSphericalFbmTerrain(hx, hy, hz, surfOct, seed);

            const eps = 0.005;
            const pOff = sampleSphericalFbmTerrain(hx + eps, hy, hz + eps, 2, seed);
            const dH = (pOff.elevation - fd.elevation) * 0.35;
            const nx = hx - dH;
            const ny = hy;
            const nz = hz - dH;
            const nInv = 1 / (Math.hypot(nx, ny, nz) || 1);
            let ndl = Math.max(0, (nx * nInv) * sx + (ny * nInv) * sy + (nz * nInv) * sz);
            const sphereNdl = hx * sx + hy * sy + hz * sz;
            const cosSV = dx * sx + dy * sy + dz * sz;
            const mieP = Math.pow(Math.max(1e-4, 0.5 + 0.5 * cosSV), 5);
            const twilight = Math.exp(-Math.abs(sphereNdl) * 9.5) * (0.28 + 0.36 * mieP);
            const fres = Math.pow(1 - Math.max(0, -(hx * dx + hy * dy + hz * dz)), 2.8);

            let ar = 0.38;
            let ag = 0.35;
            let ab = 0.31;
            let emR = 0;
            let emG = 0;
            let emB = 0;

            if (kind === 'terra') {
              ar = 0.28 + fd.ridge * 0.28;
              ag = 0.42 + fd.elevation * 0.18;
              ab = 0.29;
              const sea = (config.waterFill - 0.8) * 0.04;
              if (fd.elevation < sea) {
                ar = 0.12;
                ag = 0.27;
                ab = 0.39;
              }
              const driftX = state.timeSec * 0.016;
              const cloud = noise3D(hx * 4.5 + driftX, hy * 4.5, hz * 4.5);
              const cloudSh = noise3D((hx + sx * 0.048) * 4.5 + driftX, (hy + sy * 0.048) * 4.5, (hz + sz * 0.048) * 4.5);
              const cMask = smoothstep(0.51, 0.77, cloud);
              const cShMask = smoothstep(0.53, 0.78, cloudSh) * smoothstep(-0.08, 0.25, sphereNdl);
              const gSh = 1 - 0.62 * cShMask;
              const lightG = 0.09 + ndl * 0.94 * gSh;
              const lightC = 0.14 + Math.max(0, sphereNdl) * 0.96;
              rF = ar * lightG + (0.92 * lightC - ar * lightG) * cMask * 0.72 + 0.88 * twilight + 0.30 * fres * (0.3 + Math.max(0, sphereNdl));
              gF = ag * lightG + (0.94 * lightC - ag * lightG) * cMask * 0.72 + 0.44 * twilight + 0.58 * fres * (0.3 + Math.max(0, sphereNdl));
              bF = ab * lightG + (0.97 * lightC - ab * lightG) * cMask * 0.72 + 0.24 * twilight + 0.92 * fres * (0.3 + Math.max(0, sphereNdl));
              return;
            } else if (kind === 'kronos') {
              const warp = noise3D(hx * 4.2 + state.timeSec * 0.03, hy * 4.2, hz * 4.2 + seed);
              const band = Math.sin(hy * 16 + warp * 3.2) * 0.5 + 0.5;
              ar = 0.64 + band * 0.24;
              ag = 0.50 + band * 0.28;
              ab = 0.34 + band * 0.25;
              const rN = kronos.ringNormal!;
              const sDenom = sx * rN[0] + sy * rN[1] + sz * rN[2];
              if (Math.abs(sDenom) > 0.005) {
                const ts = -(pxHit * rN[0] + pyHit * rN[1] + pzHit * rN[2]) / sDenom;
                if (ts > 0.01) {
                  const pRing = Math.hypot(pxHit + sx * ts, pyHit + sy * ts, pzHit + sz * ts);
                  if (pRing > 1.72 && pRing < 3.52) {
                    const rBand = Math.sin(pRing * 28.0) * 0.5 + 0.5;
                    const cass = 1 - Math.exp(-Math.pow((pRing - 2.62) * 9.5, 2));
                    const rEdge = smoothstep(1.72, 1.94, pRing) * (1 - smoothstep(3.15, 3.52, pRing));
                    const op = Math.max(0, Math.min(0.82, (0.36 + rBand * 0.45) * cass * rEdge));
                    ndl *= 1 - op * 0.78;
                  }
                }
              }
            } else if (kind === 'ignis') {
              ar = 0.16 + fd.ridge * 0.16;
              ag = 0.13 + fd.ridge * 0.1;
              ab = 0.13;
              const crack = 1 - smoothstep(0.0, 0.08, Math.abs(fd.elevation - 0.015));
              emR = 1.25 * crack;
              emG = 0.42 * crack;
              emB = 0.08 * crack;
            } else {
              ar = 0.55 + fd.ridge * 0.3;
              ag = 0.66 + fd.ridge * 0.26;
              ab = 0.74 + fd.ridge * 0.24;
            }

            const light = 0.10 + ndl * 0.92;
            rF = ar * light + emR + 0.58 * twilight + 0.34 * fres * (0.24 + ndl);
            gF = ag * light + emG + 0.38 * twilight + 0.56 * fres * (0.24 + ndl);
            bF = ab * light + emB + 0.28 * twilight + 0.76 * fres * (0.24 + ndl);
          }
        };

        traceSwBody(0, 0, 0, 1.0, config.seed, 'terra');
        traceSwBody(ignis.pos[0], ignis.pos[1], ignis.pos[2], ignis.radius, 41.7, 'ignis');
        traceSwBody(cryo.pos[0], cryo.pos[1], cryo.pos[2], cryo.radius, 83.2, 'cryo');
        traceSwBody(kronos.pos[0], kronos.pos[1], kronos.pos[2], kronos.radius, 19.4, 'kronos');

        // Kronos FBM Ring Plane
        const rN = kronos.ringNormal!;
        const denomR = dx * rN[0] + dy * rN[1] + dz * rN[2];
        if (Math.abs(denomR) > 0.002) {
          const tRing =
            ((kronos.pos[0] - roX) * rN[0] +
              (kronos.pos[1] - roY) * rN[1] +
              (kronos.pos[2] - roZ) * rN[2]) /
            denomR;
          if (tRing > 0.01 && tRing < bestT) {
            const rxp = roX + dx * tRing - kronos.pos[0];
            const ryp = roY + dy * tRing - kronos.pos[1];
            const rzp = roZ + dz * tRing - kronos.pos[2];
            const rDist = Math.hypot(rxp, ryp, rzp);
            if (rDist > 1.78 && rDist < 3.45) {
              const bN = noise3D(rDist * 9.5, rDist * 3.1, 4.2);
              const bSin = Math.sin(rDist * 26.0 + bN * 2.5) * 0.5 + 0.5;
              const cassini = 1.0 - Math.exp(-Math.pow((rDist - 2.62) * 9.5, 2));
              const edge = smoothstep(1.78, 1.94, rDist) * (1 - smoothstep(3.15, 3.45, rDist));
              const alpha = Math.max(0, Math.min(0.88, (0.35 + bSin * 0.45) * cassini * edge));
              const ringPhase = 0.76 + 0.68 * Math.pow(Math.max(1e-4, 0.5 + 0.5 * (dx * sx + dy * sy + dz * sz)), 3);
              rF = rF * (1 - alpha) + (0.68 + 0.18 * bN) * ringPhase * alpha;
              gF = gF * (1 - alpha) + (0.62 + 0.2 * bN) * ringPhase * alpha;
              bF = bF * (1 - alpha) + (0.52 + 0.22 * bN) * ringPhase * alpha;
            }
          }
        }
      } else {
        // CONTINUOUS LOG-CASCADE CLOSE-UP RAYMARCH (18km -> cm with cosmic sky above horizon)
        const skyT = Math.max(0, Math.min(1, dy * 1.9 + 0.25));
        const gradR = 0.37 * (1 - skyT) + 0.055 * skyT;
        const gradG = 0.44 * (1 - skyT) + 0.09 * skyT;
        const gradB = 0.50 * (1 - skyT) + 0.155 * skyT;
        const spaceMix = Math.min(0.92, Math.max(0.14, (1 - Math.exp(-alt / 14000)) * 0.72 + smoothstep(0.05, 0.65, dy) * 0.68));
        rF = gradR * (1 - spaceMix) + (gradR * 0.35 + rF) * spaceMix;
        gF = gradG * (1 - spaceMix) + (gradG * 0.35 + gF) * spaceMix;
        bF = gradB * (1 - spaceMix) + (gradB * 0.35 + bF) * spaceMix;

        let t = 0.06;
        let hit = false;
        let hitKind: 'ground' | 'flora' | 'critter' = 'ground';
        let hitDist = 0;
        let hitX = 0;
        let hitZ = 0;
        let hitRidge = 0;
        let hitCrack = 0;

        for (let step = 0; step < 16; step++) {
          const pxW = dx * t;
          const pyW = localCamY + dy * t;
          const pzW = dz * t;

          const tr = sampleCascadeTerrainCpu(pxW, pzW, cascade, alt, ridgeGain, seedFactor);
          let d = pyW - tr.h;
          let kind: 'ground' | 'flora' | 'critter' = 'ground';

          if (alt < 16) {
            const cellX = Math.floor(pxW * 0.9);
            const cellZ = Math.floor(pzW * 0.9);
            const ch = hash31(cellX, 17, cellZ);
            const fxC = pxW * 0.9 - cellX - 0.5;
            const fzC = pzW * 0.9 - cellZ - 0.5;
            if (ch > 0.58) {
              const floraD = Math.hypot(fxC, (pyW - tr.h - 0.22) * 1.5, fzC) - 0.16;
              if (floraD < d) {
                d = floraD;
                kind = 'flora';
              }
            }
            if (ch > 0.87) {
              const jx = Math.sin(state.timeSec * 2.5 + ch * 29) * 0.14;
              const jz = Math.cos(state.timeSec * 2.1 + ch * 17) * 0.14;
              const critD = Math.hypot(fxC - jx, (pyW - tr.h - 0.09) * 1.9, fzC - jz) - 0.1;
              if (critD < d) {
                d = critD;
                kind = 'critter';
              }
            }
          }

          if (d < 0.015 * (1 + t * 0.07)) {
            hit = true;
            hasImpact = true;
            hitKind = kind;
            hitDist = t;
            hitDepth = t;
            hitX = pxW;
            hitZ = pzW;
            hitRidge = tr.ridge;
            hitCrack = tr.crack;
            break;
          }
          t += Math.max(0.02, d * 0.62);
          if (t > 30) break;
        }

        if (hit) {
          const eps = 0.025 * (1 + hitDist * 0.06);
          const hL = sampleCascadeTerrainCpu(hitX - eps, hitZ, cascade, alt, ridgeGain, seedFactor).h;
          const hR = sampleCascadeTerrainCpu(hitX + eps, hitZ, cascade, alt, ridgeGain, seedFactor).h;
          const hD = sampleCascadeTerrainCpu(hitX, hitZ - eps, cascade, alt, ridgeGain, seedFactor).h;
          const hU = sampleCascadeTerrainCpu(hitX, hitZ + eps, cascade, alt, ridgeGain, seedFactor).h;
          const nx = hL - hR;
          const ny = 2 * eps;
          const nz = hD - hU;
          const nInv = 1 / (Math.hypot(nx, ny, nz) || 1);
          const unx = nx * nInv;
          const uny = ny * nInv;
          const unz = nz * nInv;
          const ndl = Math.max(0, unx * sx + uny * sy + unz * sz);
          const slope = 1 - Math.max(0, uny);
          const ao = Math.max(0.28, 1 - hitCrack * 0.7);

          let sr = (108 + hitRidge * 52 - slope * 38) / 255;
          let sg = (100 + hitRidge * 34 - slope * 32) / 255;
          let sb = (88 - slope * 25) / 255;
          if (hitCrack > 0.1) {
            sr *= 0.45;
            sg *= 0.48;
            sb *= 0.55;
          }
          if (hitKind === 'flora') {
            sr = 68 / 255;
            sg = 142 / 255;
            sb = 118 / 255;
          } else if (hitKind === 'critter') {
            sr = 202 / 255;
            sg = 152 / 255;
            sb = 86 / 255;
          }
          const light = ao * (0.24 + ndl * 0.86);
          const fog = Math.exp(-hitDist * 0.052);
          rF = rF + (sr * light - rF) * fog;
          gF = gF + (sg * light - gF) * fog;
          bF = bF + (sb * light - bF) * fog;
        }
      }

      // 3D Perspective Dual Cockpit Wing Lasers + Muzzle Bloom + Impact Shockwave
      if (state.laserTimer > 0.01) {
        const rdCamX = sxN * fovScale;
        const rdCamY = syN * fovScale;
        const rdCamZ = 1.0;
        const rdCInv = 1 / (Math.hypot(rdCamX, rdCamY, rdCamZ) || 1);
        const cx = rdCamX * rdCInv;
        const cy = rdCamY * rdCInv;
        const cz = rdCamZ * rdCInv;
        const targetZ = Math.max(2.2, Math.min(26.0, hitDepth));
        const fade = Math.min(1, state.laserTimer * 2.5);

        for (let side = 0; side < 2; side++) {
          const mx = side === 0 ? -0.70 : 0.70;
          const res = evalCamRaySegmentMinDist(cx, cy, cz, mx, -0.39, 0.24, 0, 0, targetZ);
          if (res.s <= hitDepth + 0.15) {
            const angDist = res.dist / Math.max(0.24, res.s);
            const wCone = 0.032 + (0.0052 - 0.032) * res.u;
            const core = Math.exp(-Math.pow(angDist / wCone, 2));
            const halo = Math.exp(-angDist / (wCone * 3.4)) * 0.56;
            const pulse = 0.78 + 0.22 * Math.sin(res.u * 26 - state.timeSec * 42);
            const pwr = (core * 1.50 + halo) * pulse * fade;
            rF += (0.18 + 0.76 * core) * pwr;
            gF += (0.86 + 0.13 * core) * pwr;
            bF += 1.0 * pwr;
          }
          const mLen = Math.hypot(mx, -0.39, 0.24) || 1;
          const mDist = Math.hypot(cx - mx / mLen, cy - (-0.39) / mLen, cz - 0.24 / mLen);
          const mBloom = (Math.exp(-mDist * 14) * 0.95 + Math.exp(-mDist * 4.5) * 0.22) * fade;
          rF += 0.32 * mBloom;
          gF += 0.88 * mBloom;
          bF += 1.0 * mBloom;
        }
        const rScreen = Math.hypot(sxN, syN);
        const cFlare = Math.exp(-rScreen * 18) * 0.92 * fade;
        rF += 0.45 * cFlare;
        gF += 0.94 * cFlare;
        bF += 1.0 * cFlare;
        if (hasImpact) {
          const phase = Math.max(0, Math.min(1, 1 - state.laserTimer / 0.45));
          const ringR = 0.02 + phase * 0.15;
          const ringD = (rScreen - ringR) / 0.018;
          const ringWave = Math.exp(-(ringD * ringD)) * (1 - phase) * 1.15 * fade;
          const spark = Math.exp(-rScreen * 28) * 1.25 * fade;
          rF += 1.0 * spark + 0.38 * ringWave;
          gF += 0.74 * spark + 0.92 * ringWave;
          bF += 0.34 * spark + 1.0 * ringWave;
        }
      }

      if (useWarpPost) {
        const hIdx = (py * w + px) * 3;
        swHdrScratch[hIdx] = Math.max(0, Math.min(1.5, rF));
        swHdrScratch[hIdx + 1] = Math.max(0, Math.min(1.5, gF));
        swHdrScratch[hIdx + 2] = Math.max(0, Math.min(1.5, bF));
      } else {
        const idx = (py * w + px) * 4;
        data[idx] = Math.max(0, Math.min(255, Math.round(rF * 255)));
        data[idx + 1] = Math.max(0, Math.min(255, Math.round(gF * 255)));
        data[idx + 2] = Math.max(0, Math.min(255, Math.round(bF * 255)));
        data[idx + 3] = 255;
      }
    }
  }

  if (useWarpPost) {
    applyWarpLensingPostProcessCpu(swHdrScratch, data, w, h, aspect, warpIntensity, state.timeSec);
  }
}
