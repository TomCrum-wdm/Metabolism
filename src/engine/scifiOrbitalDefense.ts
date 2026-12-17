export type OrbitalUnitKind = 'solar' | 'laser' | 'shield';

export interface OrbitalUnitSpec {
  kind: OrbitalUnitKind;
  label: string;
  cost: number;
  maxHp: number;
  desc: string;
}

export const ORBITAL_UNIT_SPECS: ReadonlyArray<OrbitalUnitSpec> = [
  { kind: 'solar', label: '聚能阵列', cost: 35, maxHp: 70, desc: '每 3 秒产出 +18 轨道能量' },
  { kind: 'laser', label: '脉冲炮台', cost: 50, maxHp: 85, desc: '沿航道高速连射拦截敌舰' },
  { kind: 'shield', label: '偏导壁垒', cost: 45, maxHp: 240, desc: '高耐久前线阻挡并减速敌舰' },
];

export interface PlacedOrbitalUnit {
  id: number;
  col: number;
  row: number;
  kind: OrbitalUnitKind;
  hp: number;
  maxHp: number;
  cooldown: number;
  level: number;
}

export interface OrbitalHostile {
  id: number;
  row: number;
  x: number; // 0 (planet core) .. 8 (spawn edge)
  speed: number;
  hp: number;
  maxHp: number;
  kind: 'raider' | 'cruiser' | 'mothership';
  hitFlash: number;
}

export interface OrbitalLaserShot {
  row: number;
  x: number;
  vx: number;
  damage: number;
}

export interface OrbitalGridSave {
  bestWave: number;
  totalKills: number;
  highScore: number;
}

export const ORBITAL_GRID_STORAGE_KEY = 'voxel_planet_orbital_grid_v1';

export function loadOrbitalGridSave(): OrbitalGridSave {
  const def: OrbitalGridSave = { bestWave: 1, totalKills: 0, highScore: 0 };
  if (typeof window === 'undefined' || !window.localStorage) return def;
  try {
    const raw = window.localStorage.getItem(ORBITAL_GRID_STORAGE_KEY);
    if (!raw) return def;
    const p = JSON.parse(raw) as Partial<OrbitalGridSave>;
    return {
      bestWave: Math.max(1, Math.floor(Number(p.bestWave) || 1)),
      totalKills: Math.max(0, Math.floor(Number(p.totalKills) || 0)),
      highScore: Math.max(0, Math.floor(Number(p.highScore) || 0)),
    };
  } catch {
    return def;
  }
}

export function saveOrbitalGridSave(save: OrbitalGridSave): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(ORBITAL_GRID_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore quota errors
  }
}

export interface OrbitalDefenseState {
  cols: number;
  rows: number;
  phase: 'playing' | 'paused' | 'gameover';
  wave: number;
  score: number;
  energy: number;
  coreHp: number;
  maxCoreHp: number;
  selectedTool: OrbitalUnitKind | 'sell';
  units: PlacedOrbitalUnit[];
  hostiles: OrbitalHostile[];
  shots: OrbitalLaserShot[];
  waveSpawnRemaining: number;
  spawnTimer: number;
  passiveEnergyTimer: number;
  killsRun: number;
  nextId: number;
  rngState: number;
}

function nextGridRand(st: { rngState: number }): number {
  let x = st.rngState >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  st.rngState = x >>> 0 || 1;
  return st.rngState / 0x100000000;
}

export function createInitialOrbitalDefenseState(seedNum = 901): OrbitalDefenseState {
  return {
    cols: 8,
    rows: 5,
    phase: 'playing',
    wave: 1,
    score: 0,
    energy: 120,
    coreHp: 100,
    maxCoreHp: 100,
    selectedTool: 'laser',
    units: [
      { id: 1, col: 0, row: 1, kind: 'solar', hp: 70, maxHp: 70, cooldown: 1.5, level: 1 },
      { id: 2, col: 1, row: 2, kind: 'laser', hp: 85, maxHp: 85, cooldown: 0.4, level: 1 },
    ],
    hostiles: [],
    shots: [],
    waveSpawnRemaining: 5,
    spawnTimer: 1.0,
    passiveEnergyTimer: 2.0,
    killsRun: 0,
    nextId: 10,
    rngState: Math.max(1, Math.floor(Math.abs(seedNum))) ^ 0xa5a55a5a,
  };
}

export function interactOrbitalGridCell(
  state: OrbitalDefenseState,
  col: number,
  row: number,
): boolean {
  if (state.phase !== 'playing') return false;
  if (col < 0 || col >= state.cols || row < 0 || row >= state.rows) return false;
  const existingIdx = state.units.findIndex((u) => u.col === col && u.row === row);

  if (state.selectedTool === 'sell') {
    if (existingIdx === -1) return false;
    const removed = state.units[existingIdx];
    const spec = ORBITAL_UNIT_SPECS.find((s) => s.kind === removed.kind);
    state.energy += Math.round((spec?.cost ?? 35) * 0.6);
    state.units.splice(existingIdx, 1);
    return true;
  }

  if (existingIdx !== -1) {
    // Clicking existing same-kind unit upgrades it up to Lv 3!
    const existing = state.units[existingIdx];
    if (existing.kind === state.selectedTool && existing.level < 3) {
      const upgCost = 40 * existing.level;
      if (state.energy >= upgCost) {
        state.energy -= upgCost;
        existing.level += 1;
        existing.maxHp = Math.round(existing.maxHp * 1.35);
        existing.hp = existing.maxHp;
        return true;
      }
    }
    return false;
  }

  const spec = ORBITAL_UNIT_SPECS.find((s) => s.kind === state.selectedTool);
  if (!spec || state.energy < spec.cost) return false;
  state.energy -= spec.cost;
  state.units.push({
    id: state.nextId++,
    col,
    row,
    kind: spec.kind,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    cooldown: spec.kind === 'solar' ? 2.8 : 0.6,
    level: 1,
  });
  return true;
}

export function stepOrbitalDefense(state: OrbitalDefenseState, dtSec: number): void {
  const dt = Math.min(0.05, Math.max(0.002, dtSec));
  if (state.phase !== 'playing') return;

  // Passive orbital core recharge
  state.passiveEnergyTimer -= dt;
  if (state.passiveEnergyTimer <= 0) {
    state.passiveEnergyTimer = 3.2;
    state.energy += 12;
  }

  // Wave spawning
  if (state.waveSpawnRemaining > 0) {
    state.spawnTimer -= dt;
    if (state.spawnTimer <= 0) {
      state.spawnTimer = Math.max(0.75, 2.2 - state.wave * 0.12);
      state.waveSpawnRemaining -= 1;
      const row = Math.floor(nextGridRand(state) * state.rows);
      const isBoss = state.wave % 3 === 0 && state.waveSpawnRemaining === 0;
      const isCruiser = !isBoss && state.wave >= 2 && nextGridRand(state) > 0.65;
      const kind: OrbitalHostile['kind'] = isBoss ? 'mothership' : isCruiser ? 'cruiser' : 'raider';
      const hp = isBoss
        ? 18 + state.wave * 8
        : isCruiser
          ? 7 + state.wave * 2
          : 3 + Math.floor(state.wave * 0.9);
      state.hostiles.push({
        id: state.nextId++,
        row,
        x: state.cols + 0.1,
        speed: isBoss ? 0.24 : isCruiser ? 0.32 : 0.45 + Math.min(0.25, state.wave * 0.025),
        hp,
        maxHp: hp,
        kind,
        hitFlash: 0,
      });
    }
  } else if (state.hostiles.length === 0) {
    state.wave += 1;
    state.waveSpawnRemaining = 5 + Math.min(14, state.wave * 2);
    state.energy += 25;
    state.score += 120 * state.wave;
  }

  // Units act (Solar generates energy, Laser shoots if enemy in row)
  for (const unit of state.units) {
    unit.cooldown -= dt;
    if (unit.kind === 'solar' && unit.cooldown <= 0) {
      unit.cooldown = 3.0;
      state.energy += 18 * unit.level;
    } else if (unit.kind === 'laser' && unit.cooldown <= 0) {
      const hasTarget = state.hostiles.some((h) => h.row === unit.row && h.x >= unit.col);
      if (hasTarget) {
        unit.cooldown = Math.max(0.28, 0.72 - (unit.level - 1) * 0.14);
        state.shots.push({
          row: unit.row,
          x: unit.col + 0.65,
          vx: 5.5,
          damage: unit.level,
        });
      }
    }
  }

  // Shots advance & hit hostiles
  for (let i = state.shots.length - 1; i >= 0; i--) {
    const s = state.shots[i];
    s.x += s.vx * dt;
    if (s.x > state.cols + 0.5) {
      state.shots.splice(i, 1);
      continue;
    }
    for (let hi = state.hostiles.length - 1; hi >= 0; hi--) {
      const h = state.hostiles[hi];
      if (h.row === s.row && Math.abs(h.x - s.x) < 0.35) {
        h.hp -= s.damage;
        h.hitFlash = 0.12;
        state.shots.splice(i, 1);
        if (h.hp <= 0) {
          state.hostiles.splice(hi, 1);
          state.killsRun += 1;
          state.energy += h.kind === 'mothership' ? 40 : 10;
          state.score += h.kind === 'mothership' ? 320 : h.kind === 'cruiser' ? 110 : 60;
        }
        break;
      }
    }
  }

  // Hostiles advance & collide with units or planet core
  for (let i = state.hostiles.length - 1; i >= 0; i--) {
    const h = state.hostiles[i];
    h.hitFlash = Math.max(0, h.hitFlash - dt);

    const blockingUnitIdx = state.units.findIndex(
      (u) => u.row === h.row && Math.abs(u.col + 0.5 - h.x) < 0.42,
    );
    if (blockingUnitIdx !== -1) {
      const u = state.units[blockingUnitIdx];
      const dps = h.kind === 'mothership' ? 32 : 18;
      u.hp -= dps * dt;
      if (u.hp <= 0) {
        state.units.splice(blockingUnitIdx, 1);
      }
    } else {
      h.x -= h.speed * dt;
    }

    if (h.x <= 0) {
      state.hostiles.splice(i, 1);
      state.coreHp = Math.max(0, state.coreHp - (h.kind === 'mothership' ? 40 : 18));
      if (state.coreHp <= 0) {
        state.phase = 'gameover';
      }
    }
  }
}
