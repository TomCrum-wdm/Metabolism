import type { PlanetSeedConfig } from './voxelPlanet';
import { evalMiniTerrainRaymarchHeight } from './scifiToys';

export const WIREFRAME_SPACE_WGSL = /* wgsl */ `
struct Uniforms {
  mvp: mat4x4<f32>,
  params: vec4<f32>, // x = warpFactor, y = timeSec, z = redAlert, w = unused
};

@group(0) @binding(0) var<uniform> ubo: Uniforms;

struct VsIn {
  @location(0) pos: vec3<f32>,
  @location(1) color: vec4<f32>,
};

struct VsOut {
  @builtin(position) clipPos: vec4<f32>,
  @location(0) color: vec4<f32>,
};

@vertex
fn vsMain(input: VsIn) -> VsOut {
  var out: VsOut;
  var p = input.pos;
  if (ubo.params.x > 0.02 && input.color.a < 0.55) {
    p.z = p.z - ubo.params.x * 16.0;
  }
  out.clipPos = ubo.mvp * vec4<f32>(p, 1.0);
  out.color = input.color;
  return out;
}

@fragment
fn fsMain(in: VsOut) -> @location(0) vec4<f32> {
  return vec4<f32>(in.color.rgb, 1.0);
}
`;

export type Wire3dFlightMode = 'cruise' | 'warp' | 'landing' | 'landed' | 'gameover';

export type Wire3dUpgradeId = 'laser' | 'thruster' | 'hull';

export interface Wire3dCareerSave {
  version: 1;
  credits: number;
  systemsVisited: number;
  successfulLandings: number;
  enemiesDestroyed: number;
  bestScore: number;
  upgrades: Record<Wire3dUpgradeId, number>;
}

export const WIRE3D_CAREER_STORAGE_KEY = 'voxel_planet_wgsl3d_career_v1';

export function getDefaultWire3dCareer(): Wire3dCareerSave {
  return {
    version: 1,
    credits: 0,
    systemsVisited: 1,
    successfulLandings: 0,
    enemiesDestroyed: 0,
    bestScore: 0,
    upgrades: {
      laser: 1,
      thruster: 1,
      hull: 1,
    },
  };
}

export function loadWire3dCareer(): Wire3dCareerSave {
  const def = getDefaultWire3dCareer();
  if (typeof window === 'undefined' || !window.localStorage) return def;
  try {
    const raw = window.localStorage.getItem(WIRE3D_CAREER_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<Wire3dCareerSave>;
    const u = p.upgrades ?? ({} as Partial<Record<Wire3dUpgradeId, number>>);
    return {
      version: 1,
      credits: Math.max(0, Math.floor(Number(p.credits) || 0)),
      systemsVisited: Math.max(1, Math.floor(Number(p.systemsVisited) || 1)),
      successfulLandings: Math.max(0, Math.floor(Number(p.successfulLandings) || 0)),
      enemiesDestroyed: Math.max(0, Math.floor(Number(p.enemiesDestroyed) || 0)),
      bestScore: Math.max(0, Math.floor(Number(p.bestScore) || 0)),
      upgrades: {
        laser: Math.max(1, Math.min(4, Math.floor(Number(u.laser) || 1))),
        thruster: Math.max(1, Math.min(4, Math.floor(Number(u.thruster) || 1))),
        hull: Math.max(1, Math.min(4, Math.floor(Number(u.hull) || 1))),
      },
    };
  } catch {
    return def;
  }
}

export function saveWire3dCareer(save: Wire3dCareerSave): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(WIRE3D_CAREER_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage limits
  }
}

export function getWire3dUpgradeCost(id: Wire3dUpgradeId, level: number): number {
  if (level >= 4) return 0;
  const base = id === 'laser' ? 70 : id === 'thruster' ? 55 : 60;
  return base * level;
}

export function buyWire3dUpgrade(
  save: Wire3dCareerSave,
  id: Wire3dUpgradeId,
): { next: Wire3dCareerSave; purchased: boolean } {
  const lv = save.upgrades[id] ?? 1;
  if (lv >= 4) return { next: save, purchased: false };
  const cost = getWire3dUpgradeCost(id, lv);
  if (save.credits < cost) return { next: save, purchased: false };
  return {
    purchased: true,
    next: {
      ...save,
      credits: save.credits - cost,
      upgrades: { ...save.upgrades, [id]: lv + 1 },
    },
  };
}

export interface Wire3dStarDestination {
  index: number;
  name: string;
  distanceLy: number;
  dangerTier: number;
  richness: number;
}

export interface Wire3dEnemy {
  id: number;
  kind: 'dart' | 'corvette';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
  rot: number;
}

export interface Wire3dBolt {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  fromEnemy: boolean;
}

export interface Wire3dStarPoint {
  x: number;
  y: number;
  z: number;
  bright: number;
}

export interface Wire3dInput {
  yawLeft: boolean;
  yawRight: boolean;
  pitchUp: boolean;
  pitchDown: boolean;
  thrustForward: boolean;
  brake: boolean;
  fire: boolean;
}

export interface Wire3dSpaceState {
  mode: Wire3dFlightMode;
  timeSec: number;
  score: number;
  systemIndex: number;
  systemName: string;
  planetPos: [number, number, number];
  planetRadius: number;
  planetGravity: number;
  stationPos: [number, number, number];
  destinations: Wire3dStarDestination[];
  selectedDestIdx: number;
  warpProgress: number;
  ship: {
    x: number;
    y: number;
    z: number;
    yaw: number;
    pitch: number;
    speed: number;
    hull: number;
    maxHull: number;
    fuel: number;
    maxFuel: number;
    fireCooldown: number;
    invulnTimer: number;
  };
  lander: {
    x: number;
    z: number;
    altitude: number;
    vx: number;
    vz: number;
    vy: number;
    surveyedThisSystem: boolean;
  };
  enemies: Wire3dEnemy[];
  bolts: Wire3dBolt[];
  stars: Wire3dStarPoint[];
  statusMessage: string;
  statusTimer: number;
  unbankedCredits: number;
  unbankedKills: number;
  unbankedLandings: number;
  unbankedSystems: number;
  rngState: number;
  nextId: number;
}

const SYSTEM_PREFIXES = [
  '天琴座矿域',
  '猎户冰环星系',
  '半人马脉冲带',
  '天鹅裂谷宙域',
  '船底座晶核星',
  '室女星团边缘',
];

function hashSeedNum(seedNum: number, sysIdx: number): number {
  let h = (Math.floor(seedNum) ^ Math.imul(sysIdx + 1, 2654435761)) >>> 0;
  h ^= h >>> 16;
  h = Math.imul(h, 0x85ebca6b) >>> 0;
  h ^= h >>> 13;
  return h || 0x12345679;
}

function rand3d(st: { rngState: number }): number {
  let x = st.rngState >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  st.rngState = x >>> 0 || 1;
  return st.rngState / 0x100000000;
}

function buildSystemEntities(
  seedNum: number,
  systemIndex: number,
  tracker: { rngState: number; nextId: number },
): Pick<
  Wire3dSpaceState,
  | 'systemName'
  | 'planetPos'
  | 'planetRadius'
  | 'planetGravity'
  | 'stationPos'
  | 'destinations'
  | 'enemies'
  | 'stars'
> {
  tracker.rngState = hashSeedNum(seedNum, systemIndex);
  const name = `${SYSTEM_PREFIXES[systemIndex % SYSTEM_PREFIXES.length]} #${(seedNum % 900) + systemIndex * 17}`;
  const planetRadius = 24 + rand3d(tracker) * 16;
  const planetPos: [number, number, number] = [
    (rand3d(tracker) - 0.5) * 35,
    (rand3d(tracker) - 0.5) * 18,
    -115 - rand3d(tracker) * 35,
  ];
  const planetGravity = Number((0.35 + rand3d(tracker) * 1.45).toFixed(2));
  const stationPos: [number, number, number] = [
    planetPos[0] + 46,
    planetPos[1] + 18,
    planetPos[2] + 42,
  ];

  const destinations: Wire3dStarDestination[] = [1, 2, 3].map((offset) => {
    const idx = systemIndex + offset;
    return {
      index: idx,
      name: `${SYSTEM_PREFIXES[idx % SYSTEM_PREFIXES.length]} #${(seedNum % 900) + idx * 17}`,
      distanceLy: Number((2.4 + offset * 3.1 + rand3d(tracker) * 2.5).toFixed(1)),
      dangerTier: Math.min(5, 1 + Math.floor(idx / 2)),
      richness: Number((0.8 + rand3d(tracker) * 1.2).toFixed(2)),
    };
  });

  const enemies: Wire3dEnemy[] = [];
  const enemyCount = Math.min(5, 2 + Math.floor(systemIndex / 2));
  for (let i = 0; i < enemyCount; i++) {
    const isCorvette = i === 0 && systemIndex >= 2;
    const ang = (i / Math.max(1, enemyCount)) * Math.PI * 2;
    const hp = isCorvette ? 6 + systemIndex : 3 + Math.floor(systemIndex * 0.5);
    enemies.push({
      id: tracker.nextId++,
      kind: isCorvette ? 'corvette' : 'dart',
      x: Math.cos(ang) * 42,
      y: Math.sin(ang * 1.3) * 14,
      z: -68 - rand3d(tracker) * 38,
      vx: 0,
      vy: 0,
      vz: 0,
      hp,
      maxHp: hp,
      fireCooldown: 1.2 + rand3d(tracker) * 1.5,
      rot: ang,
    });
  }

  const stars: Wire3dStarPoint[] = [];
  for (let i = 0; i < 84; i++) {
    stars.push({
      x: (rand3d(tracker) - 0.5) * 280,
      y: (rand3d(tracker) - 0.5) * 190,
      z: (rand3d(tracker) - 0.5) * 280,
      bright: 0.45 + rand3d(tracker) * 0.55,
    });
  }

  return {
    systemName: name,
    planetPos,
    planetRadius,
    planetGravity,
    stationPos,
    destinations,
    enemies,
    stars,
  };
}

export function createInitialWire3dState(
  seedNum = 1042,
  upgrades?: Record<Wire3dUpgradeId, number>,
): Wire3dSpaceState {
  const tracker = { rngState: hashSeedNum(seedNum, 1), nextId: 1 };
  const sys = buildSystemEntities(seedNum, 1, tracker);
  const hullLv = upgrades?.hull ?? 1;
  const maxHull = 100 + (hullLv - 1) * 35;

  return {
    mode: 'cruise',
    timeSec: 0,
    score: 0,
    systemIndex: 1,
    ...sys,
    selectedDestIdx: 0,
    warpProgress: 0,
    ship: {
      x: 0,
      y: 0,
      z: 20,
      yaw: 0,
      pitch: 0,
      speed: 14,
      hull: maxHull,
      maxHull,
      fuel: 100,
      maxFuel: 100,
      fireCooldown: 0,
      invulnTimer: 0,
    },
    lander: {
      x: 18,
      z: -16,
      altitude: 56,
      vx: -3.2,
      vz: 2.5,
      vy: -5.2,
      surveyedThisSystem: false,
    },
    bolts: [],
    statusMessage: '深空三维巡航就绪 · WASD转向 · Space开火 · 靠近星球可降落',
    statusTimer: 3.0,
    unbankedCredits: 0,
    unbankedKills: 0,
    unbankedLandings: 0,
    unbankedSystems: 0,
    rngState: tracker.rngState,
    nextId: tracker.nextId,
  };
}

export function startWire3dLanding(state: Wire3dSpaceState): boolean {
  if (state.mode !== 'cruise') return false;
  state.mode = 'landing';
  state.lander = {
    x: 14,
    z: -12,
    altitude: 56,
    vx: -2.5,
    vz: 2.0,
    vy: -4.8,
    surveyedThisSystem: state.lander.surveyedThisSystem,
  };
  state.statusMessage = '进入行星降落航线 · 对准中心信标并控制垂直速度 <= 8.5 m/s';
  state.statusTimer = 3.2;
  return true;
}

export function liftoffWire3dFromPlanet(state: Wire3dSpaceState): boolean {
  if (state.mode !== 'landed' && state.mode !== 'landing') return false;
  state.mode = 'cruise';
  state.ship.x = state.planetPos[0];
  state.ship.y = state.planetPos[1];
  state.ship.z = state.planetPos[2] + state.planetRadius + 38;
  state.ship.yaw = 0;
  state.ship.pitch = 0;
  state.ship.speed = 16;
  state.statusMessage = '已脱离地表重返行星轨道';
  state.statusTimer = 2.4;
  return true;
}

export function engageWire3dWarp(state: Wire3dSpaceState): boolean {
  if (state.mode !== 'cruise' && state.mode !== 'landed') return false;
  if (state.ship.fuel < 18) {
    state.statusMessage = '燃料不足 (需至少 18% 燃料 · 降落行星或击毁海盗可补给)';
    state.statusTimer = 2.6;
    return false;
  }
  state.ship.fuel = Math.max(0, state.ship.fuel - 18);
  state.mode = 'warp';
  state.warpProgress = 0;
  state.statusMessage = '曲速引擎启动 · 正在穿越星际走廊';
  state.statusTimer = 2.0;
  return true;
}

export function stepWire3dSpaceGame(
  state: Wire3dSpaceState,
  input: Wire3dInput,
  dtSec: number,
  seedNum: number,
  upgrades?: Record<Wire3dUpgradeId, number>,
): void {
  const dt = Math.min(0.05, Math.max(0.002, dtSec));
  if (state.mode === 'gameover') return;

  const upg = upgrades ?? { laser: 1, thruster: 1, hull: 1 };
  state.timeSec += dt;
  if (state.statusTimer > 0) state.statusTimer = Math.max(0, state.statusTimer - dt);

  const desiredMaxHull = 100 + (upg.hull - 1) * 35;
  if (desiredMaxHull !== state.ship.maxHull) {
    const diff = desiredMaxHull - state.ship.maxHull;
    state.ship.maxHull = desiredMaxHull;
    if (diff > 0) state.ship.hull = Math.min(desiredMaxHull, state.ship.hull + diff);
  }

  state.ship.fireCooldown = Math.max(0, state.ship.fireCooldown - dt);
  state.ship.invulnTimer = Math.max(0, state.ship.invulnTimer - dt);

  if (state.mode === 'warp') {
    state.warpProgress += dt / 1.5;
    if (state.warpProgress >= 1) {
      const dest = state.destinations[state.selectedDestIdx] ?? state.destinations[0];
      const nextIdx = dest ? dest.index : state.systemIndex + 1;
      const tracker = { rngState: state.rngState, nextId: state.nextId };
      const sys = buildSystemEntities(seedNum, nextIdx, tracker);
      state.systemIndex = nextIdx;
      state.systemName = sys.systemName;
      state.planetPos = sys.planetPos;
      state.planetRadius = sys.planetRadius;
      state.planetGravity = sys.planetGravity;
      state.stationPos = sys.stationPos;
      state.destinations = sys.destinations;
      state.enemies = sys.enemies;
      state.stars = sys.stars;
      state.rngState = tracker.rngState;
      state.nextId = tracker.nextId;
      state.selectedDestIdx = 0;
      state.bolts = [];
      state.ship.x = 0;
      state.ship.y = 0;
      state.ship.z = 26;
      state.ship.yaw = 0;
      state.ship.pitch = 0;
      state.lander.surveyedThisSystem = false;
      state.unbankedSystems += 1;
      state.score += 180;
      state.mode = 'cruise';
      state.warpProgress = 0;
      state.statusMessage = `抵达新星域: ${sys.systemName}`;
      state.statusTimer = 3.0;
    }
    return;
  }

  if (state.mode === 'landing') {
    const thrustBoost = 1 + (upg.thruster - 1) * 0.16;
    const horizAccel = 22 * thrustBoost;
    if (input.yawLeft) state.lander.vx -= horizAccel * dt;
    if (input.yawRight) state.lander.vx += horizAccel * dt;
    if (input.pitchUp) state.lander.vz -= horizAccel * dt;
    if (input.pitchDown) state.lander.vz += horizAccel * dt;

    // Gravity pulls downward, retro-thruster slows descent
    const grav = 6.4 * Math.max(0.45, state.planetGravity);
    state.lander.vy -= grav * dt;
    if (input.thrustForward && state.ship.fuel > 0) {
      state.lander.vy += (14.5 * thrustBoost) * dt;
      state.ship.fuel = Math.max(0, state.ship.fuel - 3.5 * dt);
    }
    if (input.brake) {
      state.lander.vx *= Math.pow(0.18, dt);
      state.lander.vz *= Math.pow(0.18, dt);
    } else {
      state.lander.vx *= Math.pow(0.65, dt);
      state.lander.vz *= Math.pow(0.65, dt);
    }

    state.lander.x = Math.max(-44, Math.min(44, state.lander.x + state.lander.vx * dt));
    state.lander.z = Math.max(-44, Math.min(44, state.lander.z + state.lander.vz * dt));
    state.lander.altitude += state.lander.vy * dt;

    if (state.lander.altitude <= 0) {
      const touchSpeed = Math.abs(state.lander.vy);
      const padDist = Math.hypot(state.lander.x, state.lander.z);
      if (touchSpeed <= 9.2) {
        state.lander.altitude = 0;
        state.lander.vy = 0;
        state.lander.vx = 0;
        state.lander.vz = 0;
        state.mode = 'landed';
        state.ship.fuel = state.ship.maxFuel;
        state.ship.hull = Math.min(state.ship.maxHull, state.ship.hull + 35);
        if (!state.lander.surveyedThisSystem) {
          state.lander.surveyedThisSystem = true;
          const padBonus = padDist <= 14 ? 95 : 55;
          state.unbankedCredits += padBonus;
          state.unbankedLandings += 1;
          state.score += padBonus * 4;
          state.statusMessage =
            padDist <= 14
              ? `精准着陆信标！矿晶 +${padBonus} · 燃料已加满`
              : `安全着陆行星地表！矿晶 +${padBonus} · 燃料已加满`;
        } else {
          state.statusMessage = '已着陆补给基地 · 燃料与装甲已修复';
        }
        state.statusTimer = 3.2;
      } else {
        // Hard bounce
        state.lander.altitude = 10;
        state.lander.vy = 5.5;
        state.ship.hull = Math.max(0, state.ship.hull - 22);
        state.statusMessage = `着陆速度过快 (${touchSpeed.toFixed(1)} m/s) · 装甲受损并自动拉起`;
        state.statusTimer = 2.5;
        if (state.ship.hull <= 0) {
          state.mode = 'gameover';
        }
      }
    }
    return;
  }

  if (state.mode === 'landed') {
    return;
  }

  // CRUISE & 3D COMBAT MODE
  const turnSpeed = 1.65 + (upg.thruster - 1) * 0.18;
  if (input.yawLeft) state.ship.yaw += turnSpeed * dt;
  if (input.yawRight) state.ship.yaw -= turnSpeed * dt;
  if (input.pitchUp) state.ship.pitch = Math.min(1.15, state.ship.pitch + turnSpeed * 0.85 * dt);
  if (input.pitchDown) state.ship.pitch = Math.max(-1.15, state.ship.pitch - turnSpeed * 0.85 * dt);

  const maxCruise = 44 + (upg.thruster - 1) * 9;
  if (input.thrustForward) {
    state.ship.speed = Math.min(maxCruise, state.ship.speed + 36 * dt);
  } else if (input.brake) {
    state.ship.speed = Math.max(0, state.ship.speed - 45 * dt);
  } else {
    state.ship.speed = Math.max(10, state.ship.speed - 8 * dt);
  }

  const cy = Math.cos(state.ship.yaw);
  const sy = Math.sin(state.ship.yaw);
  const cp = Math.cos(state.ship.pitch);
  const sp = Math.sin(state.ship.pitch);
  const fwdX = -sy * cp;
  const fwdY = sp;
  const fwdZ = -cy * cp;

  state.ship.x += fwdX * state.ship.speed * dt;
  state.ship.y += fwdY * state.ship.speed * dt;
  state.ship.z += fwdZ * state.ship.speed * dt;

  // Dock near orbital station -> auto refuel & repair
  const stDist = Math.hypot(
    state.ship.x - state.stationPos[0],
    state.ship.y - state.stationPos[1],
    state.ship.z - state.stationPos[2],
  );
  if (stDist < 14 && (state.ship.fuel < 99 || state.ship.hull < state.ship.maxHull)) {
    state.ship.fuel = state.ship.maxFuel;
    state.ship.hull = state.ship.maxHull;
    state.statusMessage = '已对接空间站补给环 · 燃料与船体 100% 修复';
    state.statusTimer = 2.6;
  }

  // Fire 3D wireframe laser bolts
  if (input.fire && state.ship.fireCooldown <= 0 && state.bolts.length < 36) {
    state.ship.fireCooldown = Math.max(0.11, 0.24 - (upg.laser - 1) * 0.035);
    const boltSpd = 165;
    const offsets = upg.laser >= 2 ? [-1.1, 1.1] : [0];
    for (const off of offsets) {
      state.bolts.push({
        x: state.ship.x + cy * off + fwdX * 3,
        y: state.ship.y + fwdY * 3,
        z: state.ship.z - sy * off + fwdZ * 3,
        vx: fwdX * boltSpd,
        vy: fwdY * boltSpd,
        vz: fwdZ * boltSpd,
        life: 1.5,
        fromEnemy: false,
      });
    }
  }

  // Update Bolts & Hits
  for (let i = state.bolts.length - 1; i >= 0; i--) {
    const b = state.bolts[i];
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.z += b.vz * dt;
    b.life -= dt;
    if (b.life <= 0) {
      state.bolts.splice(i, 1);
      continue;
    }

    if (b.fromEnemy) {
      const dx = b.x - state.ship.x;
      const dy = b.y - state.ship.y;
      const dz = b.z - state.ship.z;
      if (state.ship.invulnTimer <= 0 && dx * dx + dy * dy + dz * dz <= 4.5 * 4.5) {
        state.bolts.splice(i, 1);
        state.ship.hull = Math.max(0, state.ship.hull - 14);
        state.ship.invulnTimer = 0.65;
        state.statusMessage = '护盾受击！规避敌方三维光束';
        state.statusTimer = 1.6;
        if (state.ship.hull <= 0) {
          state.mode = 'gameover';
        }
      }
    } else {
      for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
        const en = state.enemies[ei];
        const hitR = en.kind === 'corvette' ? 7.2 : 5.2;
        const dx = b.x - en.x;
        const dy = b.y - en.y;
        const dz = b.z - en.z;
        if (dx * dx + dy * dy + dz * dz <= hitR * hitR) {
          state.bolts.splice(i, 1);
          en.hp -= 1 + Math.floor((upg.laser - 1) * 0.5);
          if (en.hp <= 0) {
            state.enemies.splice(ei, 1);
            const reward = en.kind === 'corvette' ? 65 : 32;
            state.unbankedCredits += reward;
            state.unbankedKills += 1;
            state.ship.fuel = Math.min(state.ship.maxFuel, state.ship.fuel + 16);
            state.score += en.kind === 'corvette' ? 350 : 180;
            state.statusMessage = `击落三维敌机！矿晶 +${reward} · 回收燃料 +16%`;
            state.statusTimer = 2.2;
          }
          break;
        }
      }
    }
  }

  // Update 3D Enemies
  for (const en of state.enemies) {
    en.rot += dt * 1.4;
    const dx = state.ship.x - en.x;
    const dy = state.ship.y - en.y;
    const dz = state.ship.z - en.z;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));
    const orbitAngle = state.timeSec * 0.7 + en.id * 1.1;
    const desiredDist = en.kind === 'corvette' ? 52 : 36;
    const radialPush = dist > desiredDist ? 1 : -0.6;
    const speed = en.kind === 'corvette' ? 20 : 28;
    en.vx = ((dx / dist) * radialPush + Math.cos(orbitAngle) * 0.65) * speed;
    en.vy = ((dy / dist) * radialPush + Math.sin(orbitAngle * 1.3) * 0.35) * speed;
    en.vz = ((dz / dist) * radialPush + Math.sin(orbitAngle) * 0.65) * speed;
    en.x += en.vx * dt;
    en.y += en.vy * dt;
    en.z += en.vz * dt;

    en.fireCooldown -= dt;
    if (en.fireCooldown <= 0 && dist < 120) {
      en.fireCooldown = en.kind === 'corvette' ? 1.7 : 2.3;
      const bSpd = 88;
      if (state.bolts.length < 36) {
        state.bolts.push({
          x: en.x,
          y: en.y,
          z: en.z,
          vx: (dx / dist) * bSpd,
          vy: (dy / dist) * bSpd,
          vz: (dz / dist) * bSpd,
          life: 2.2,
          fromEnemy: true,
        });
      }
    }
  }
}

/* ============================================================================
 * 3D WIREFRAME LINE LIST BUILDER & MATRIX MATH (SHARED BY WGSL & 2D FALLBACK)
 * ========================================================================== */
function multiplyMat4(a: Float32Array, b: Float32Array): Float32Array {
  const out = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    for (let r = 0; r < 4; r++) {
      out[c * 4 + r] =
        a[0 * 4 + r] * b[c * 4 + 0] +
        a[1 * 4 + r] * b[c * 4 + 1] +
        a[2 * 4 + r] * b[c * 4 + 2] +
        a[3 * 4 + r] * b[c * 4 + 3];
    }
  }
  return out;
}

function makePerspectiveMat4(fovRad: number, aspect: number, near: number, far: number): Float32Array {
  const f = 1.0 / Math.tan(fovRad * 0.5);
  const nf = 1.0 / (near - far);
  const m = new Float32Array(16);
  m[0] = f / Math.max(0.1, aspect);
  m[5] = f;
  m[10] = (far + near) * nf;
  m[11] = -1;
  m[14] = 2 * far * near * nf;
  return m;
}

function makeLookRotationMat4(yaw: number, pitch: number, tx: number, ty: number, tz: number): Float32Array {
  // Inverse camera transform: R_x(-pitch) * R_y(-yaw) * T(-tx, -ty, -tz)
  const cy = Math.cos(-yaw);
  const sy = Math.sin(-yaw);
  const ry = new Float32Array([
    cy, 0, -sy, 0,
    0, 1, 0, 0,
    sy, 0, cy, 0,
    0, 0, 0, 1,
  ]);
  const cp = Math.cos(-pitch);
  const sp = Math.sin(-pitch);
  const rx = new Float32Array([
    1, 0, 0, 0,
    0, cp, sp, 0,
    0, -sp, cp, 0,
    0, 0, 0, 1,
  ]);
  const tr = new Float32Array([
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    -tx, -ty, -tz, 1,
  ]);
  return multiplyMat4(rx, multiplyMat4(ry, tr));
}

export interface Wire3dVertexBuildResult {
  vertexData: Float32Array;
  vertexCount: number;
  mvp: Float32Array;
}

export function buildWire3dFrameVertices(
  state: Wire3dSpaceState,
  config: PlanetSeedConfig,
  aspect: number,
  outBuf?: Float32Array,
): Wire3dVertexBuildResult {
  const maxFloats = 12000 * 7;
  const buf = outBuf && outBuf.length >= maxFloats ? outBuf : new Float32Array(maxFloats);
  let cursor = 0;

  const pushSeg = (
    x1: number,
    y1: number,
    z1: number,
    x2: number,
    y2: number,
    z2: number,
    r: number,
    g: number,
    b: number,
    a = 1.0,
  ) => {
    if (cursor + 14 > buf.length) return;
    buf[cursor++] = x1;
    buf[cursor++] = y1;
    buf[cursor++] = z1;
    buf[cursor++] = r;
    buf[cursor++] = g;
    buf[cursor++] = b;
    buf[cursor++] = a;
    buf[cursor++] = x2;
    buf[cursor++] = y2;
    buf[cursor++] = z2;
    buf[cursor++] = r;
    buf[cursor++] = g;
    buf[cursor++] = b;
    buf[cursor++] = a;
  };

  const proj = makePerspectiveMat4((62 * Math.PI) / 180, aspect, 0.5, 420);
  let view: Float32Array;

  if (state.mode === 'landing' || state.mode === 'landed') {
    const camY = state.lander.altitude + 5.5;
    view = makeLookRotationMat4(0, -0.38, state.lander.x, camY, state.lander.z + 24);

    // 1. Procedural 14x14 Wireframe Terrain Grid driven by Planet Seed
    const gridN = 14;
    const span = 96;
    const half = span * 0.5;
    const step = span / gridN;
    const getH = (gx: number, gz: number) => {
      const distToPad = Math.hypot(gx, gz);
      const padFlatten = Math.min(1, Math.max(0, (distToPad - 8) / 14));
      const raw = evalMiniTerrainRaymarchHeight(gx * 0.085, gz * 0.09, config);
      return (raw - 0.42) * 14 * padFlatten;
    };

    for (let ix = 0; ix < gridN; ix++) {
      for (let iz = 0; iz < gridN; iz++) {
        const x0 = -half + ix * step;
        const z0 = -half + iz * step;
        const x1 = x0 + step;
        const z1 = z0 + step;
        const h00 = getH(x0, z0);
        const h10 = getH(x1, z0);
        const h01 = getH(x0, z1);
        pushSeg(x0, h00, z0, x1, h10, z0, 0.14, 0.85, 0.65, 1.0);
        pushSeg(x0, h00, z0, x0, h01, z1, 0.14, 0.85, 0.65, 1.0);
      }
    }

    // 2. Landing Pad Target Beacon Square + Corner Guide Beams
    const pR = 9;
    pushSeg(-pR, 0.2, -pR, pR, 0.2, -pR, 0.98, 0.78, 0.15, 1.0);
    pushSeg(pR, 0.2, -pR, pR, 0.2, pR, 0.98, 0.78, 0.15, 1.0);
    pushSeg(pR, 0.2, pR, -pR, 0.2, pR, 0.98, 0.78, 0.15, 1.0);
    pushSeg(-pR, 0.2, pR, -pR, 0.2, -pR, 0.98, 0.78, 0.15, 1.0);
    for (const [cx, cz] of [
      [-pR, -pR],
      [pR, -pR],
      [pR, pR],
      [-pR, pR],
    ]) {
      pushSeg(cx, 0.2, cz, cx, 16, cz, 0.98, 0.85, 0.35, 1.0);
    }

    // 3. Lander Drop Shadow Cross on Terrain
    const lx = state.lander.x;
    const lz = state.lander.z;
    const groundY = getH(lx, lz) + 0.3;
    pushSeg(lx - 3, groundY, lz, lx + 3, groundY, lz, 0.22, 0.88, 0.98, 1.0);
    pushSeg(lx, groundY, lz - 3, lx, groundY, lz + 3, 0.22, 0.88, 0.98, 1.0);
    pushSeg(lx, groundY, lz, lx, state.lander.altitude + 1.5, lz, 0.22, 0.88, 0.98, 0.75);
  } else {
    view = makeLookRotationMat4(
      state.ship.yaw,
      state.ship.pitch,
      state.ship.x,
      state.ship.y,
      state.ship.z,
    );

    // 1. 3D Starfield (alpha = 0.35 triggers warp streak in WGSL & software projection)
    const warpLen = state.mode === 'warp' ? 14.0 : 0.65;
    for (const st of state.stars) {
      const sx = state.ship.x + (((st.x - state.ship.x + 140) % 280 + 280) % 280 - 140);
      const sy = state.ship.y + (((st.y - state.ship.y + 95) % 190 + 190) % 190 - 95);
      const sz = state.ship.z + (((st.z - state.ship.z + 140) % 280 + 280) % 280 - 140);
      pushSeg(sx, sy, sz, sx, sy, sz - warpLen, 0.75 * st.bright, 0.9 * st.bright, 1.0, 0.35);
    }

    // 2. Wireframe Planet (Latitude & Longitude Rings + Equatorial Orbital Ring)
    const [px, py, pz] = state.planetPos;
    const pr = state.planetRadius;
    const latSteps = 5;
    const segs = 16;
    for (let lat = 1; lat < latSteps; lat++) {
      const phi = (lat / latSteps) * Math.PI;
      const yOff = Math.cos(phi) * pr;
      const rRing = Math.sin(phi) * pr;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2 + state.timeSec * 0.08;
        const a1 = ((i + 1) / segs) * Math.PI * 2 + state.timeSec * 0.08;
        pushSeg(
          px + Math.cos(a0) * rRing,
          py + yOff,
          pz + Math.sin(a0) * rRing,
          px + Math.cos(a1) * rRing,
          py + yOff,
          pz + Math.sin(a1) * rRing,
          0.16,
          0.82,
          0.95,
          1.0,
        );
      }
    }
    for (let lon = 0; lon < 6; lon++) {
      const theta = (lon / 6) * Math.PI + state.timeSec * 0.08;
      const ct = Math.cos(theta);
      const stt = Math.sin(theta);
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        pushSeg(
          px + Math.sin(a0) * ct * pr,
          py + Math.cos(a0) * pr,
          pz + Math.sin(a0) * stt * pr,
          px + Math.sin(a1) * ct * pr,
          py + Math.cos(a1) * pr,
          pz + Math.sin(a1) * stt * pr,
          0.14,
          0.65,
          0.88,
          1.0,
        );
      }
    }
    // Planetary ring
    for (let i = 0; i < 20; i++) {
      const a0 = (i / 20) * Math.PI * 2;
      const a1 = ((i + 1) / 20) * Math.PI * 2;
      const rr = pr * 1.48;
      pushSeg(
        px + Math.cos(a0) * rr,
        py + Math.sin(a0) * 3.5,
        pz + Math.sin(a0) * rr,
        px + Math.cos(a1) * rr,
        py + Math.sin(a1) * 3.5,
        pz + Math.sin(a1) * rr,
        0.96,
        0.72,
        0.22,
        1.0,
      );
    }

    // 3. Orbital Station Wireframe Octahedron + Docking Ring
    const [sx, sy, sz] = state.stationPos;
    const sr = 7.5;
    const spin = state.timeSec * 0.55;
    const ringPts = 8;
    for (let i = 0; i < ringPts; i++) {
      const a0 = (i / ringPts) * Math.PI * 2 + spin;
      const a1 = ((i + 1) / ringPts) * Math.PI * 2 + spin;
      const x0 = sx + Math.cos(a0) * sr;
      const z0 = sz + Math.sin(a0) * sr;
      const x1 = sx + Math.cos(a1) * sr;
      const z1 = sz + Math.sin(a1) * sr;
      pushSeg(x0, sy, z0, x1, sy, z1, 0.25, 0.95, 0.65, 1.0);
      pushSeg(x0, sy, z0, sx, sy + sr * 0.85, sz, 0.25, 0.95, 0.65, 1.0);
      pushSeg(x0, sy, z0, sx, sy - sr * 0.85, sz, 0.25, 0.95, 0.65, 1.0);
    }

    // 4. 3D Wireframe Enemy Fighters
    for (const en of state.enemies) {
      const er = en.kind === 'corvette' ? 5.2 : 3.2;
      const c = Math.cos(en.rot);
      const s = Math.sin(en.rot);
      const rCol = en.kind === 'corvette' ? 0.95 : 0.98;
      const gCol = en.kind === 'corvette' ? 0.35 : 0.28;
      const bCol = en.kind === 'corvette' ? 0.85 : 0.42;

      const nose = [en.x + c * er * 1.4, en.y, en.z + s * er * 1.4];
      const tail = [en.x - c * er * 1.1, en.y, en.z - s * er * 1.1];
      const wingL = [en.x - s * er * 1.2, en.y + 0.4, en.z + c * er * 1.2];
      const wingR = [en.x + s * er * 1.2, en.y - 0.4, en.z - c * er * 1.2];
      const top = [en.x, en.y + er * 0.75, en.z];

      pushSeg(nose[0], nose[1], nose[2], wingL[0], wingL[1], wingL[2], rCol, gCol, bCol);
      pushSeg(nose[0], nose[1], nose[2], wingR[0], wingR[1], wingR[2], rCol, gCol, bCol);
      pushSeg(wingL[0], wingL[1], wingL[2], tail[0], tail[1], tail[2], rCol, gCol, bCol);
      pushSeg(wingR[0], wingR[1], wingR[2], tail[0], tail[1], tail[2], rCol, gCol, bCol);
      pushSeg(nose[0], nose[1], nose[2], top[0], top[1], top[2], 1.0, 0.85, 0.4);
      pushSeg(tail[0], tail[1], tail[2], top[0], top[1], top[2], 1.0, 0.85, 0.4);
    }

    // 5. 3D Wireframe Bolts
    for (const b of state.bolts) {
      const tailScale = 0.045;
      const col = b.fromEnemy ? [1.0, 0.25, 0.45] : [0.25, 0.95, 1.0];
      pushSeg(
        b.x,
        b.y,
        b.z,
        b.x - b.vx * tailScale,
        b.y - b.vy * tailScale,
        b.z - b.vz * tailScale,
        col[0],
        col[1],
        col[2],
      );
    }
  }

  const mvp = multiplyMat4(proj, view);
  return {
    vertexData: buf,
    vertexCount: Math.floor(cursor / 7),
    mvp,
  };
}

export function renderWire3dToCanvas2D(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  frame: Wire3dVertexBuildResult,
): void {
  const { vertexData, vertexCount, mvp } = frame;
  ctx.lineWidth = 1.15;

  const halfW = width * 0.5;
  const halfH = height * 0.5;

  for (let i = 0; i < vertexCount; i += 2) {
    const idx1 = i * 7;
    const idx2 = (i + 1) * 7;

    const x1 = vertexData[idx1];
    const y1 = vertexData[idx1 + 1];
    const z1 = vertexData[idx1 + 2];

    const x2 = vertexData[idx2];
    const y2 = vertexData[idx2 + 1];
    const z2 = vertexData[idx2 + 2];

    const cw1 = mvp[3] * x1 + mvp[7] * y1 + mvp[11] * z1 + mvp[15];
    const cw2 = mvp[3] * x2 + mvp[7] * y2 + mvp[11] * z2 + mvp[15];
    if (cw1 <= 0.4 || cw2 <= 0.4) continue;

    const cx1 = (mvp[0] * x1 + mvp[4] * y1 + mvp[8] * z1 + mvp[12]) / cw1;
    const cy1 = (mvp[1] * x1 + mvp[5] * y1 + mvp[9] * z1 + mvp[13]) / cw1;

    const cx2 = (mvp[0] * x2 + mvp[4] * y2 + mvp[8] * z2 + mvp[12]) / cw2;
    const cy2 = (mvp[1] * x2 + mvp[5] * y2 + mvp[9] * z2 + mvp[13]) / cw2;

    if (
      (cx1 < -1.5 && cx2 < -1.5) ||
      (cx1 > 1.5 && cx2 > 1.5) ||
      (cy1 < -1.5 && cy2 < -1.5) ||
      (cy1 > 1.5 && cy2 > 1.5)
    ) {
      continue;
    }

    const r = Math.round(vertexData[idx1 + 3] * 255);
    const g = Math.round(vertexData[idx1 + 4] * 255);
    const b = Math.round(vertexData[idx1 + 5] * 255);
    ctx.strokeStyle = `rgb(${r},${g},${b})`;
    ctx.beginPath();
    ctx.moveTo(halfW + cx1 * halfW, halfH - cy1 * halfH);
    ctx.lineTo(halfW + cx2 * halfW, halfH - cy2 * halfH);
    ctx.stroke();
  }
}
