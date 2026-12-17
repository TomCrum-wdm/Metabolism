import type { PlanetSeedConfig } from './voxelPlanet';

export type ScifiRenderTechId =
  | 'sprite_stack'
  | 'sdf_raymarch'
  | 'impostor_octree'
  | 'point_splat'
  | 'heightfield_vct';

export type ScifiViewportRenderMode = 'fused' | ScifiRenderTechId;

export type ScifiArcadeGameId =
  | 'fused_2d'
  | 'wgsl_wire3d'
  | 'orbital_grid'
  | 'fractal_planet';

export interface ScifiRenderTechMeta {
  id: ScifiRenderTechId;
  label: string;
  shortLabel: string;
  bestFor: string;
  summary: string;
  drawCostLabel: string;
  accentHex: string;
}

export const SCIFI_RENDER_TECHS: ReadonlyArray<ScifiRenderTechMeta> = [
  {
    id: 'sprite_stack',
    label: 'Sprite Stacking + Billboard',
    shortLabel: '堆叠精灵',
    bestFor: '复古太空射击 / 俯视角飞船 / 小体量',
    summary: 'Z轴多层切片旋转形成伪3D飞船与战舰实体，搭配公告板陨石与弹幕，开销极低。',
    drawCostLabel: '~0.18 ms · Slice Stack',
    accentHex: '#38bdf8',
  },
  {
    id: 'sdf_raymarch',
    label: 'SDF Raymarching',
    shortLabel: 'SDF 步进',
    bestFor: '跟拍飞船 / 近距离太空 / 护盾力场 / 陨石',
    summary: '低分像素缓冲执行3D解析距离场平滑并集，呈现曲面飞船、脉冲护盾与陨石威胁。',
    drawCostLabel: '~0.42 ms · 104×64 SDF',
    accentHex: '#22d3ee',
  },
  {
    id: 'impostor_octree',
    label: 'Impostor + 八叉树剔除',
    shortLabel: '八叉树替身',
    bestFor: '远距离海量星空 / 小行星带 / 远处舰队',
    summary: '3D八叉树空间递归视锥AABB剔除，仅将可见远场替身公告板送入绘制管线。',
    drawCostLabel: '~0.14 ms · Octree Cull',
    accentHex: '#a78bfa',
  },
  {
    id: 'point_splat',
    label: 'Point Splatting + 粒子',
    shortLabel: '高斯点溅射',
    bestFor: '星云 / 太空尘埃 / 尾焰 / 离子云团',
    summary: '基于屏幕投影高斯软核溅射叠加星云尘埃、脉冲震波与双引擎离子尾焰。',
    drawCostLabel: '~0.22 ms · Gaussian Splat',
    accentHex: '#f472b6',
  },
  {
    id: 'heightfield_vct',
    label: '高度场步进 / 体素锥追踪',
    shortLabel: '体素锥地形',
    bestFor: '星球表面 / 大型小行星地表低空掠飞预览',
    summary: '高度场光线步进采样当前种子地形剖面，叠加离散体素锥追踪柔和环境遮蔽。',
    drawCostLabel: '~0.35 ms · Voxel Cone',
    accentHex: '#34d399',
  },
];

/* ============================================================================
 * LONG-TERM CAREER PERSISTENCE & HANGAR UPGRADES (localStorage)
 * ========================================================================== */
export type ScifiUpgradeId = 'weapon' | 'cadence' | 'shield' | 'engine' | 'wingman';

export interface ScifiUpgradeMeta {
  id: ScifiUpgradeId;
  label: string;
  shortDesc: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
}

export const HANGAR_UPGRADES: ReadonlyArray<ScifiUpgradeMeta> = [
  {
    id: 'weapon',
    label: '主炮阵列',
    shortDesc: '单发 -> 双联 -> 三向散射 -> 四联重炮 -> 五星聚变射线',
    maxLevel: 5,
    baseCost: 60,
    costMultiplier: 2.1,
  },
  {
    id: 'cadence',
    label: '射速超频',
    shortDesc: '缩短主炮冷却并提高等离子弹速',
    maxLevel: 5,
    baseCost: 45,
    costMultiplier: 1.85,
  },
  {
    id: 'shield',
    label: '偏导护盾',
    shortDesc: '提升最大护盾上限并激活脱战缓慢充能',
    maxLevel: 5,
    baseCost: 50,
    costMultiplier: 1.85,
  },
  {
    id: 'engine',
    label: '推进与磁吸',
    shortDesc: '提升推力机动性、推进能量回复及星晶磁吸半径',
    maxLevel: 5,
    baseCost: 40,
    costMultiplier: 1.8,
  },
  {
    id: 'wingman',
    label: '自主僚机',
    shortDesc: '部署 1–2 架堆叠精灵无人机伴飞索敌开火',
    maxLevel: 2,
    baseCost: 140,
    costMultiplier: 2.6,
  },
];

export interface ScifiCareerSave {
  version: 1;
  credits: number;
  highScore: number;
  highestSector: number;
  totalKills: number;
  bossesDefeated: number;
  upgrades: Record<ScifiUpgradeId, number>;
  muted: boolean;
}

export const SCIFI_CAREER_STORAGE_KEY = 'voxel_planet_scifi_career_v1';

export function getDefaultScifiCareerSave(): ScifiCareerSave {
  return {
    version: 1,
    credits: 0,
    highScore: 0,
    highestSector: 1,
    totalKills: 0,
    bossesDefeated: 0,
    upgrades: {
      weapon: 1,
      cadence: 1,
      shield: 1,
      engine: 1,
      wingman: 0,
    },
    muted: false,
  };
}

export function loadScifiCareerSave(): ScifiCareerSave {
  const def = getDefaultScifiCareerSave();
  if (typeof window === 'undefined' || !window.localStorage) return def;
  try {
    const raw = window.localStorage.getItem(SCIFI_CAREER_STORAGE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw) as Partial<ScifiCareerSave>;
    const up = parsed.upgrades ?? ({} as Partial<Record<ScifiUpgradeId, number>>);
    return {
      version: 1,
      credits: Math.max(0, Math.floor(Number(parsed.credits) || 0)),
      highScore: Math.max(0, Math.floor(Number(parsed.highScore) || 0)),
      highestSector: Math.max(1, Math.floor(Number(parsed.highestSector) || 1)),
      totalKills: Math.max(0, Math.floor(Number(parsed.totalKills) || 0)),
      bossesDefeated: Math.max(0, Math.floor(Number(parsed.bossesDefeated) || 0)),
      upgrades: {
        weapon: Math.max(1, Math.min(5, Math.floor(Number(up.weapon) || 1))),
        cadence: Math.max(1, Math.min(5, Math.floor(Number(up.cadence) || 1))),
        shield: Math.max(1, Math.min(5, Math.floor(Number(up.shield) || 1))),
        engine: Math.max(1, Math.min(5, Math.floor(Number(up.engine) || 1))),
        wingman: Math.max(0, Math.min(2, Math.floor(Number(up.wingman) || 0))),
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return def;
  }
}

export function saveScifiCareerSave(save: ScifiCareerSave): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(SCIFI_CAREER_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota failures cleanly
  }
}

export function getUpgradeCost(id: ScifiUpgradeId, currentLevel: number): number {
  const meta = HANGAR_UPGRADES.find((u) => u.id === id);
  if (!meta) return 9999;
  if (currentLevel >= meta.maxLevel) return 0;
  const stepIndex = id === 'wingman' ? currentLevel : Math.max(0, currentLevel - 1);
  return Math.round((meta.baseCost * Math.pow(meta.costMultiplier, stepIndex)) / 5) * 5;
}

export function buyHangarUpgrade(
  save: ScifiCareerSave,
  id: ScifiUpgradeId,
): { next: ScifiCareerSave; purchased: boolean; cost: number } {
  const meta = HANGAR_UPGRADES.find((u) => u.id === id);
  if (!meta) return { next: save, purchased: false, cost: 0 };
  const currentLevel = save.upgrades[id] ?? 0;
  if (currentLevel >= meta.maxLevel) {
    return { next: save, purchased: false, cost: 0 };
  }
  const cost = getUpgradeCost(id, currentLevel);
  if (save.credits < cost) {
    return { next: save, purchased: false, cost };
  }
  const next: ScifiCareerSave = {
    ...save,
    credits: save.credits - cost,
    upgrades: {
      ...save.upgrades,
      [id]: currentLevel + 1,
    },
  };
  return { next, purchased: true, cost };
}

/* ============================================================================
 * GAME SIMULATION TYPES & SPATIAL / SDF / HEIGHTFIELD MATH
 * ========================================================================== */
export type SpaceGamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type SpaceGameSoundEvent =
  | 'shoot'
  | 'hit'
  | 'kill'
  | 'pickup'
  | 'nova'
  | 'boss_spawn'
  | 'boss_defeat'
  | 'damage';

export interface SpaceBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  damage: number;
  pierce: number;
  isWingman?: boolean;
}

export interface SpaceEnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  radius: number;
}

export interface SpaceAsteroid {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  rot: number;
  rotSpeed: number;
  hp: number;
  maxHp: number;
  kind: 'rock' | 'crystal';
}

export interface SpaceEnemy {
  id: number;
  kind: 'scout' | 'interceptor' | 'boss';
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  radius: number;
  hp: number;
  maxHp: number;
  fireTimer: number;
  patternPhase: number;
  hitFlash: number;
}

export interface SpacePickup {
  id: number;
  kind: 'ore' | 'core' | 'repair';
  x: number;
  y: number;
  vx: number;
  vy: number;
  value: number;
  life: number;
  bobPhase: number;
}

export interface SpaceSplatParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  hue: number;
  alpha: number;
}

export interface OctreeSpatialItem {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  kind: 'star' | 'asteroid' | 'ship';
  hue: number;
}

export interface OctreeNode {
  cx: number;
  cy: number;
  cz: number;
  half: number;
  depth: number;
  items: OctreeSpatialItem[];
  children: OctreeNode[] | null;
}

export interface OctreeFrustumBox {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
}

export interface OctreeCullBox {
  cx: number;
  cy: number;
  cz: number;
  half: number;
  depth: number;
  visible: boolean;
}

export interface OctreeCullResult {
  visible: OctreeSpatialItem[];
  testedNodes: number;
  culledCount: number;
  leafBoxes: OctreeCullBox[];
}

export interface SpaceGameInput {
  turnLeft: boolean;
  turnRight: boolean;
  thrust: boolean;
  brake: boolean;
  fire: boolean;
  boost: boolean;
  nova?: boolean;
  pointerAimActive?: boolean;
  pointerTargetX?: number;
  pointerTargetY?: number;
}

export interface SpaceGameStepOptions {
  upgrades?: Record<ScifiUpgradeId, number>;
  crystalRichness?: number;
  gravityScale?: number;
}

export interface SpaceGameState {
  phase: SpaceGamePhase;
  timeSec: number;
  score: number;
  highScore: number;
  sector: number;
  wave: number;
  killsRun: number;
  bossesDefeatedRun: number;
  creditsEarnedRun: number;
  unbankedCredits: number;
  combo: number;
  comboTimer: number;
  overdriveCharge: number;
  novaShockwaveTimer: number;
  novaRadius: number;
  rapidFireBuffTimer: number;
  shield: number;
  maxShield: number;
  shieldRegenDelay: number;
  boostEnergy: number;
  ship: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    fireCooldown: number;
    wingmanCooldown: number;
    invulnTimer: number;
    laserFlash: number;
  };
  bullets: SpaceBullet[];
  enemyBullets: SpaceEnemyBullet[];
  asteroids: SpaceAsteroid[];
  enemies: SpaceEnemy[];
  pickups: SpacePickup[];
  particles: SpaceSplatParticle[];
  octreeItems: OctreeSpatialItem[];
  octreeRoot: OctreeNode;
  lastCullVisible: number;
  lastCullTotal: number;
  lastCullNodesTested: number;
  events: SpaceGameSoundEvent[];
  bannerNotice: string;
  bannerTimer: number;
  rngState: number;
  nextEntityId: number;
}

function hashStringSeed(seedStr: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 0x9e3779b9;
}

function nextRand(state: { rngState: number }): number {
  let x = state.rngState >>> 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  state.rngState = x >>> 0 || 1;
  return state.rngState / 0x100000000;
}

function insertIntoOctree(node: OctreeNode, item: OctreeSpatialItem, maxPerLeaf = 6, maxDepth = 4): void {
  if (node.children === null) {
    node.items.push(item);
    if (node.items.length > maxPerLeaf && node.depth < maxDepth) {
      const qHalf = node.half * 0.5;
      node.children = [];
      for (let dz = -1; dz <= 1; dz += 2) {
        for (let dy = -1; dy <= 1; dy += 2) {
          for (let dx = -1; dx <= 1; dx += 2) {
            node.children.push({
              cx: node.cx + dx * qHalf,
              cy: node.cy + dy * qHalf,
              cz: node.cz + dz * qHalf,
              half: qHalf,
              depth: node.depth + 1,
              items: [],
              children: null,
            });
          }
        }
      }
      const oldItems = node.items;
      node.items = [];
      for (const oldItem of oldItems) {
        insertIntoOctree(node, oldItem, maxPerLeaf, maxDepth);
      }
    }
    return;
  }

  const ix = item.x >= node.cx ? 1 : 0;
  const iy = item.y >= node.cy ? 1 : 0;
  const iz = item.z >= node.cz ? 1 : 0;
  const childIdx = (iz << 2) | (iy << 1) | ix;
  insertIntoOctree(node.children[childIdx], item, maxPerLeaf, maxDepth);
}

export function buildOctreeFromItems(
  items: ReadonlyArray<OctreeSpatialItem>,
  halfExtent = 160,
): OctreeNode {
  const root: OctreeNode = {
    cx: 0,
    cy: 0,
    cz: 0,
    half: halfExtent,
    depth: 0,
    items: [],
    children: null,
  };
  for (const item of items) {
    insertIntoOctree(root, item);
  }
  return root;
}

function aabbIntersectsFrustum(
  cx: number,
  cy: number,
  cz: number,
  half: number,
  f: OctreeFrustumBox,
): boolean {
  return (
    cx + half >= f.minX &&
    cx - half <= f.maxX &&
    cy + half >= f.minY &&
    cy - half <= f.maxY &&
    cz + half >= f.minZ &&
    cz - half <= f.maxZ
  );
}

export function cullOctreeNodes(
  root: OctreeNode,
  frustum: OctreeFrustumBox,
  totalCount: number,
): OctreeCullResult {
  const visible: OctreeSpatialItem[] = [];
  const leafBoxes: OctreeCullBox[] = [];
  let testedNodes = 0;

  const stack: OctreeNode[] = [root];
  while (stack.length > 0) {
    const node = stack.pop()!;
    testedNodes++;
    const hits = aabbIntersectsFrustum(node.cx, node.cy, node.cz, node.half, frustum);
    if (!hits) {
      if (node.depth <= 3) {
        leafBoxes.push({
          cx: node.cx,
          cy: node.cy,
          cz: node.cz,
          half: node.half,
          depth: node.depth,
          visible: false,
        });
      }
      continue;
    }

    if (node.children === null) {
      leafBoxes.push({
        cx: node.cx,
        cy: node.cy,
        cz: node.cz,
        half: node.half,
        depth: node.depth,
        visible: true,
      });
      for (const item of node.items) {
        if (
          item.x + item.radius >= frustum.minX &&
          item.x - item.radius <= frustum.maxX &&
          item.y + item.radius >= frustum.minY &&
          item.y - item.radius <= frustum.maxY &&
          item.z + item.radius >= frustum.minZ &&
          item.z - item.radius <= frustum.maxZ
        ) {
          visible.push(item);
        }
      }
    } else {
      for (let i = 0; i < node.children.length; i++) {
        stack.push(node.children[i]);
      }
    }
  }

  return {
    visible,
    testedNodes,
    culledCount: Math.max(0, totalCount - visible.length),
    leafBoxes,
  };
}

export function cullOctreeAsteroids(
  items: ReadonlyArray<OctreeSpatialItem>,
  frustum: OctreeFrustumBox,
): OctreeCullResult {
  const root = buildOctreeFromItems(items, 180);
  return cullOctreeNodes(root, frustum, items.length);
}

function spawnAsteroid(
  state: { rngState: number; nextEntityId: number },
  worldW: number,
  worldH: number,
  avoidX: number,
  avoidY: number,
  sector = 1,
): SpaceAsteroid {
  let x = 0;
  let y = 0;
  for (let attempt = 0; attempt < 8; attempt++) {
    x = nextRand(state) * worldW;
    y = nextRand(state) * worldH;
    const dx = x - avoidX;
    const dy = y - avoidY;
    if (dx * dx + dy * dy > 74 * 74) break;
  }
  const angle = nextRand(state) * Math.PI * 2;
  const speed = 18 + nextRand(state) * (30 + sector * 4);
  const radius = 9 + nextRand(state) * 10;
  const kind = nextRand(state) > 0.66 ? 'crystal' : 'rock';
  const hp = kind === 'crystal' ? 2 + Math.floor(sector * 0.4) : 1 + Math.floor((sector - 1) * 0.35);
  return {
    id: state.nextEntityId++,
    x,
    y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    rot: nextRand(state) * Math.PI * 2,
    rotSpeed: (nextRand(state) - 0.5) * 2.2,
    hp,
    maxHp: hp,
    kind,
  };
}

function spawnEnemy(
  state: { rngState: number; nextEntityId: number },
  kind: SpaceEnemy['kind'],
  worldW: number,
  worldH: number,
  avoidX: number,
  avoidY: number,
  sector: number,
): SpaceEnemy {
  let x = worldW * 0.85;
  let y = worldH * 0.5;
  if (kind === 'boss') {
    x = avoidX < worldW * 0.5 ? worldW * 0.82 : worldW * 0.18;
    y = worldH * 0.42;
  } else {
    for (let attempt = 0; attempt < 8; attempt++) {
      x = nextRand(state) * worldW;
      y = nextRand(state) * worldH;
      const dx = x - avoidX;
      const dy = y - avoidY;
      if (dx * dx + dy * dy > 105 * 105) break;
    }
  }
  const maxHp =
    kind === 'boss'
      ? 26 + sector * 20
      : kind === 'interceptor'
        ? 4 + Math.floor(sector * 1.3)
        : 2 + Math.floor(sector * 0.6);

  return {
    id: state.nextEntityId++,
    kind,
    x,
    y,
    vx: (nextRand(state) - 0.5) * 35,
    vy: (nextRand(state) - 0.5) * 35,
    angle: Math.atan2(avoidY - y, avoidX - x),
    radius: kind === 'boss' ? 24 : kind === 'interceptor' ? 13 : 9.5,
    hp: maxHp,
    maxHp,
    fireTimer: kind === 'boss' ? 1.1 : 1.4 + nextRand(state) * 1.2,
    patternPhase: nextRand(state) * Math.PI * 2,
    hitFlash: 0,
  };
}

export function createInitialSpaceGameState(
  seedStr = 'SCIFI-901',
  worldW = 460,
  worldH = 220,
  initialPhase: SpaceGamePhase = 'title',
  upgrades?: Record<ScifiUpgradeId, number>,
): SpaceGameState {
  const rngSeed = hashStringSeed(seedStr);
  const tracker = { rngState: rngSeed, nextEntityId: 1 };

  const shipX = worldW * 0.5;
  const shipY = worldH * 0.52;
  const shieldLv = upgrades?.shield ?? 1;
  const maxShield = 100 + (shieldLv - 1) * 40;

  const asteroids: SpaceAsteroid[] = [];
  for (let i = 0; i < 7; i++) {
    asteroids.push(spawnAsteroid(tracker, worldW, worldH, shipX, shipY, 1));
  }

  const enemies: SpaceEnemy[] = [];
  if (initialPhase === 'playing' || initialPhase === 'title') {
    enemies.push(spawnEnemy(tracker, 'scout', worldW, worldH, shipX, shipY, 1));
  }

  const octreeItems: OctreeSpatialItem[] = [];
  for (let i = 0; i < 360; i++) {
    const rBand = 35 + nextRand(tracker) * 120;
    const theta = nextRand(tracker) * Math.PI * 2;
    const zBand = (nextRand(tracker) - 0.5) * 180;
    const kindRoll = nextRand(tracker);
    const kind: OctreeSpatialItem['kind'] =
      kindRoll > 0.92 ? 'ship' : kindRoll > 0.55 ? 'asteroid' : 'star';
    octreeItems.push({
      id: tracker.nextEntityId++,
      x: Math.cos(theta) * rBand,
      y: Math.sin(theta) * rBand * 0.65,
      z: zBand,
      radius: kind === 'ship' ? 4.2 : kind === 'asteroid' ? 3.2 : 1.6,
      kind,
      hue: kind === 'ship' ? 195 : kind === 'asteroid' ? 32 : 210 + Math.floor(nextRand(tracker) * 50),
    });
  }
  const octreeRoot = buildOctreeFromItems(octreeItems, 160);

  const particles: SpaceSplatParticle[] = [];
  for (let i = 0; i < 22; i++) {
    particles.push({
      x: nextRand(tracker) * worldW,
      y: nextRand(tracker) * worldH,
      vx: (nextRand(tracker) - 0.5) * 10,
      vy: (nextRand(tracker) - 0.5) * 10,
      size: 16 + nextRand(tracker) * 24,
      life: 4 + nextRand(tracker) * 6,
      maxLife: 10,
      hue: i % 2 === 0 ? 198 : 288,
      alpha: 0.24,
    });
  }

  return {
    phase: initialPhase,
    timeSec: 0,
    score: 0,
    highScore: 0,
    sector: 1,
    wave: 1,
    killsRun: 0,
    bossesDefeatedRun: 0,
    creditsEarnedRun: 0,
    unbankedCredits: 0,
    combo: 1,
    comboTimer: 0,
    overdriveCharge: 40,
    novaShockwaveTimer: 0,
    novaRadius: 0,
    rapidFireBuffTimer: 0,
    shield: maxShield,
    maxShield,
    shieldRegenDelay: 0,
    boostEnergy: 100,
    ship: {
      x: shipX,
      y: shipY,
      vx: 0,
      vy: 0,
      angle: -Math.PI * 0.5,
      fireCooldown: 0,
      wingmanCooldown: 0,
      invulnTimer: 0,
      laserFlash: 0,
    },
    bullets: [],
    enemyBullets: [],
    asteroids,
    enemies,
    pickups: [],
    particles,
    octreeItems,
    octreeRoot,
    lastCullVisible: 0,
    lastCullTotal: octreeItems.length,
    lastCullNodesTested: 0,
    events: [],
    bannerNotice: initialPhase === 'playing' ? 'SECTOR 01 // 巡航作战开始' : '',
    bannerTimer: initialPhase === 'playing' ? 2.4 : 0,
    rngState: tracker.rngState,
    nextEntityId: tracker.nextEntityId,
  };
}

function wrapCoord(v: number, limit: number): number {
  if (v < 0) return v + limit;
  if (v >= limit) return v - limit;
  return v;
}

export function triggerOverdriveNova(state: SpaceGameState): boolean {
  if (state.phase !== 'playing' || state.overdriveCharge < 100) return false;
  state.overdriveCharge = 0;
  state.novaShockwaveTimer = 0.65;
  state.novaRadius = 18;
  state.ship.invulnTimer = Math.max(state.ship.invulnTimer, 1.0);
  state.enemyBullets.length = 0;
  state.events.push('nova');

  // Direct shockwave damage to enemies & asteroids within 140px
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const en = state.enemies[i];
    const d = Math.hypot(en.x - state.ship.x, en.y - state.ship.y);
    if (d <= 155) {
      en.hp -= en.kind === 'boss' ? 12 : 8;
      en.hitFlash = 0.25;
    }
  }
  for (let i = state.asteroids.length - 1; i >= 0; i--) {
    const ast = state.asteroids[i];
    const d = Math.hypot(ast.x - state.ship.x, ast.y - state.ship.y);
    if (d <= 140) {
      ast.hp -= 3;
    }
  }
  for (let p = 0; p < 18 && state.particles.length < 130; p++) {
    const ang = (p / 18) * Math.PI * 2;
    state.particles.push({
      x: state.ship.x,
      y: state.ship.y,
      vx: Math.cos(ang) * 145,
      vy: Math.sin(ang) * 145,
      size: 11,
      life: 0.45,
      maxLife: 0.45,
      hue: 185,
      alpha: 0.95,
    });
  }
  return true;
}

function emitPlayerVolley(
  state: SpaceGameState,
  weaponLv: number,
  bulletSpeed: number,
): void {
  const ship = state.ship;
  const dmg = 1 + Math.floor((weaponLv - 1) * 0.35);
  const angles: number[] = [];
  if (weaponLv <= 1) {
    angles.push(0);
  } else if (weaponLv === 2) {
    angles.push(-0.04, 0.04);
  } else if (weaponLv === 3) {
    angles.push(-0.14, 0, 0.14);
  } else if (weaponLv === 4) {
    angles.push(-0.18, -0.05, 0.05, 0.18);
  } else {
    angles.push(-0.24, -0.1, 0, 0.1, 0.24);
  }

  for (const offset of angles) {
    if (state.bullets.length >= 44) break;
    const a = ship.angle + offset;
    state.bullets.push({
      x: ship.x + Math.cos(a) * 13,
      y: ship.y + Math.sin(a) * 13,
      vx: Math.cos(a) * bulletSpeed + ship.vx * 0.28,
      vy: Math.sin(a) * bulletSpeed + ship.vy * 0.28,
      life: 1.05,
      damage: dmg,
      pierce: weaponLv >= 5 ? 1 : 0,
    });
  }
}

function spawnDrop(
  state: SpaceGameState,
  kind: SpacePickup['kind'],
  x: number,
  y: number,
  value: number,
): void {
  if (state.pickups.length >= 28) return;
  const ang = nextRand(state) * Math.PI * 2;
  const spd = 16 + nextRand(state) * 26;
  state.pickups.push({
    id: state.nextEntityId++,
    kind,
    x,
    y,
    vx: Math.cos(ang) * spd,
    vy: Math.sin(ang) * spd,
    value,
    life: 12.5,
    bobPhase: nextRand(state) * Math.PI * 2,
  });
}

function awardKillReward(
  state: SpaceGameState,
  x: number,
  y: number,
  basePoints: number,
  oreValue: number,
  dropCoreChance: number,
  dropRepairChance: number,
): void {
  state.killsRun += 1;
  state.combo = Math.min(8, state.combo + 0.5);
  state.comboTimer = 3.6;
  const gainedScore = Math.round(basePoints * state.combo);
  state.score += gainedScore;
  if (state.score > state.highScore) state.highScore = state.score;
  state.overdriveCharge = Math.min(100, state.overdriveCharge + 9);

  spawnDrop(state, 'ore', x, y, oreValue);
  if (nextRand(state) < dropCoreChance) {
    spawnDrop(state, 'core', x + 5, y - 5, oreValue * 2);
  }
  if (nextRand(state) < dropRepairChance) {
    spawnDrop(state, 'repair', x - 5, y + 4, 35);
  }
}

export function stepSpaceGame(
  state: SpaceGameState,
  input: SpaceGameInput,
  dtSec: number,
  worldW = 460,
  worldH = 220,
  options?: SpaceGameStepOptions,
): void {
  const dt = Math.min(0.05, Math.max(0.001, dtSec));
  if (state.phase === 'paused' || state.phase === 'gameover') return;

  const upgrades = options?.upgrades ?? {
    weapon: 1,
    cadence: 1,
    shield: 1,
    engine: 1,
    wingman: 0,
  };
  const crystalMult = Math.max(0.8, Math.min(2.5, 1 + (options?.crystalRichness ?? 0.35) * 0.65));

  state.timeSec += dt;
  state.events.length = 0;

  if (state.bannerTimer > 0) {
    state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  }

  // Sync max shield cleanly with hangar upgrades
  const targetMaxShield = 100 + (upgrades.shield - 1) * 40;
  if (targetMaxShield !== state.maxShield) {
    const delta = targetMaxShield - state.maxShield;
    state.maxShield = targetMaxShield;
    if (delta > 0) state.shield = Math.min(state.maxShield, state.shield + delta);
  }

  // Passive out-of-combat shield regen if shield upgrade >= 2
  state.shieldRegenDelay = Math.max(0, state.shieldRegenDelay - dt);
  if (state.phase === 'playing' && upgrades.shield >= 2 && state.shieldRegenDelay <= 0 && state.shield < state.maxShield) {
    const regenPerSec = (upgrades.shield - 1) * 3.5;
    state.shield = Math.min(state.maxShield, state.shield + regenPerSec * dt);
  }

  // Combo & rapid buff timers
  if (state.comboTimer > 0) {
    state.comboTimer = Math.max(0, state.comboTimer - dt);
    if (state.comboTimer === 0) state.combo = 1;
  }
  if (state.rapidFireBuffTimer > 0) {
    state.rapidFireBuffTimer = Math.max(0, state.rapidFireBuffTimer - dt);
  }
  if (state.novaShockwaveTimer > 0) {
    state.novaShockwaveTimer = Math.max(0, state.novaShockwaveTimer - dt);
    state.novaRadius += 245 * dt;
  }

  if (input.nova) {
    triggerOverdriveNova(state);
  }

  const isPlaying = state.phase === 'playing';
  const ship = state.ship;
  ship.fireCooldown = Math.max(0, ship.fireCooldown - dt);
  ship.wingmanCooldown = Math.max(0, ship.wingmanCooldown - dt);
  ship.invulnTimer = Math.max(0, ship.invulnTimer - dt);
  ship.laserFlash = Math.max(0, ship.laserFlash - dt * 4.5);

  let effectiveThrust = input.thrust;
  let effectiveFire = input.fire;
  let effectiveBoost = input.boost && state.boostEnergy > 5;

  if (state.phase === 'title') {
    ship.angle += dt * 0.45;
    effectiveThrust = true;
    effectiveFire = Math.sin(state.timeSec * 3.4) > 0.85;
    effectiveBoost = false;
  } else if (isPlaying) {
    if (input.pointerAimActive && input.pointerTargetX !== undefined && input.pointerTargetY !== undefined) {
      const dx = input.pointerTargetX - ship.x;
      const dy = input.pointerTargetY - ship.y;
      if (dx * dx + dy * dy > 16) {
        const targetAngle = Math.atan2(dy, dx);
        let diff = targetAngle - ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.angle += Math.max(-6.4 * dt, Math.min(6.4 * dt, diff * 8 * dt));
      }
    } else {
      const turnRate = 3.6 + (upgrades.engine - 1) * 0.35;
      if (input.turnLeft) ship.angle -= turnRate * dt;
      if (input.turnRight) ship.angle += turnRate * dt;
    }
  }

  if (isPlaying || state.phase === 'title') {
    const engineScale = 1 + (upgrades.engine - 1) * 0.12;
    const accel = (effectiveBoost ? 350 : 210) * engineScale;
    if (effectiveThrust) {
      ship.vx += Math.cos(ship.angle) * accel * dt;
      ship.vy += Math.sin(ship.angle) * accel * dt;
      if (effectiveBoost && isPlaying) {
        state.boostEnergy = Math.max(0, state.boostEnergy - 38 * dt);
      }
      if (state.particles.length < 105) {
        const backX = ship.x - Math.cos(ship.angle) * 11;
        const backY = ship.y - Math.sin(ship.angle) * 11;
        state.particles.push({
          x: backX + (nextRand(state) - 0.5) * 3,
          y: backY + (nextRand(state) - 0.5) * 3,
          vx: -Math.cos(ship.angle) * (65 + nextRand(state) * 40) + ship.vx * 0.25,
          vy: -Math.sin(ship.angle) * (65 + nextRand(state) * 40) + ship.vy * 0.25,
          size: effectiveBoost ? 9 : 6,
          life: 0.42,
          maxLife: 0.42,
          hue: effectiveBoost ? 38 : 196,
          alpha: 0.85,
        });
      }
    } else if (isPlaying) {
      state.boostEnergy = Math.min(100, state.boostEnergy + (18 + upgrades.engine * 4) * dt);
    }

    // Subtle gravity well drift toward planet horizon center when high gravity active
    if (isPlaying && (options?.gravityScale ?? 1) > 1.35) {
      ship.vy += Math.min(18, ((options?.gravityScale ?? 1) - 1) * 4) * dt;
    }

    if (input.brake && isPlaying) {
      ship.vx *= Math.pow(0.08, dt);
      ship.vy *= Math.pow(0.08, dt);
    } else {
      const damping = Math.pow(0.55, dt);
      ship.vx *= damping;
      ship.vy *= damping;
    }

    const maxSpeed = (effectiveBoost ? 245 : 170) * engineScale;
    const spd = Math.hypot(ship.vx, ship.vy);
    if (spd > maxSpeed) {
      ship.vx = (ship.vx / spd) * maxSpeed;
      ship.vy = (ship.vy / spd) * maxSpeed;
    }

    ship.x = wrapCoord(ship.x + ship.vx * dt, worldW);
    ship.y = wrapCoord(ship.y + ship.vy * dt, worldH);

    // Player Primary Weapon
    if (effectiveFire && ship.fireCooldown <= 0) {
      const baseCd = Math.max(0.085, 0.2 - (upgrades.cadence - 1) * 0.025);
      ship.fireCooldown = state.rapidFireBuffTimer > 0 ? baseCd * 0.58 : baseCd;
      ship.laserFlash = 1.0;
      const bSpeed = 330 + (upgrades.cadence - 1) * 28;
      emitPlayerVolley(state, isPlaying ? upgrades.weapon : 1, bSpeed);
      if (isPlaying) state.events.push('shoot');
    }

    // Autonomous Wingman Drones (when wingman >= 1 during play)
    if (isPlaying && upgrades.wingman > 0 && ship.wingmanCooldown <= 0) {
      let nearestTarget: { x: number; y: number } | null = null;
      let bestDist = 230 * 230;
      for (const en of state.enemies) {
        const d2 = (en.x - ship.x) ** 2 + (en.y - ship.y) ** 2;
        if (d2 < bestDist) {
          bestDist = d2;
          nearestTarget = en;
        }
      }
      if (!nearestTarget) {
        for (const ast of state.asteroids) {
          const d2 = (ast.x - ship.x) ** 2 + (ast.y - ship.y) ** 2;
          if (d2 < bestDist) {
            bestDist = d2;
            nearestTarget = ast;
          }
        }
      }
      if (nearestTarget && state.bullets.length < 44) {
        ship.wingmanCooldown = 0.55;
        for (let w = 0; w < upgrades.wingman; w++) {
          const orbAng = state.timeSec * 2.6 + w * Math.PI;
          const wx = ship.x + Math.cos(orbAng) * 22;
          const wy = ship.y + Math.sin(orbAng) * 22;
          const aim = Math.atan2(nearestTarget.y - wy, nearestTarget.x - wx);
          state.bullets.push({
            x: wx,
            y: wy,
            vx: Math.cos(aim) * 290,
            vy: Math.sin(aim) * 290,
            life: 0.85,
            damage: 1,
            pierce: 0,
            isWingman: true,
          });
        }
      }
    }
  }

  // Update Player Bullets
  for (let i = state.bullets.length - 1; i >= 0; i--) {
    const b = state.bullets[i];
    b.x = wrapCoord(b.x + b.vx * dt, worldW);
    b.y = wrapCoord(b.y + b.vy * dt, worldH);
    b.life -= dt;
    if (b.life <= 0) {
      state.bullets.splice(i, 1);
    }
  }

  // Update Enemy Bullets
  for (let i = state.enemyBullets.length - 1; i >= 0; i--) {
    const eb = state.enemyBullets[i];
    eb.x += eb.vx * dt;
    eb.y += eb.vy * dt;
    eb.life -= dt;
    if (eb.life <= 0 || eb.x < -10 || eb.x > worldW + 10 || eb.y < -10 || eb.y > worldH + 10) {
      state.enemyBullets.splice(i, 1);
      continue;
    }
    if (isPlaying && ship.invulnTimer <= 0) {
      const dx = eb.x - ship.x;
      const dy = eb.y - ship.y;
      const r = eb.radius + 7;
      if (dx * dx + dy * dy <= r * r) {
        state.enemyBullets.splice(i, 1);
        state.shield = Math.max(0, state.shield - 16);
        state.shieldRegenDelay = 3.2;
        ship.invulnTimer = 0.75;
        state.combo = 1;
        state.events.push('damage');
        if (state.shield <= 0) {
          state.phase = 'gameover';
        }
      }
    }
  }

  // Update Pickups (Magnetic pull toward player)
  const magnetRadius = 46 + (upgrades.engine - 1) * 24;
  for (let i = state.pickups.length - 1; i >= 0; i--) {
    const pk = state.pickups[i];
    pk.life -= dt;
    pk.bobPhase += dt * 5;
    if (pk.life <= 0) {
      state.pickups.splice(i, 1);
      continue;
    }
    const dx = ship.x - pk.x;
    const dy = ship.y - pk.y;
    const dist = Math.hypot(dx, dy);
    if (isPlaying && dist < magnetRadius && dist > 1) {
      const pull = 190 + (upgrades.engine - 1) * 35;
      pk.vx += (dx / dist) * pull * dt * 3.5;
      pk.vy += (dy / dist) * pull * dt * 3.5;
    }
    pk.vx *= Math.pow(0.3, dt);
    pk.vy *= Math.pow(0.3, dt);
    pk.x = wrapCoord(pk.x + pk.vx * dt, worldW);
    pk.y = wrapCoord(pk.y + pk.vy * dt, worldH);

    if (isPlaying && dist <= 16) {
      state.pickups.splice(i, 1);
      state.events.push('pickup');
      if (pk.kind === 'repair') {
        state.shield = Math.min(state.maxShield, state.shield + pk.value);
        state.rapidFireBuffTimer = Math.max(state.rapidFireBuffTimer, 5.0);
        state.bannerNotice = '补给接入 // +35 护盾 · 超频射速 5s';
        state.bannerTimer = 2.0;
      } else {
        const oreGain = pk.value;
        state.creditsEarnedRun += oreGain;
        state.unbankedCredits += oreGain;
        state.overdriveCharge = Math.min(100, state.overdriveCharge + (pk.kind === 'core' ? 22 : 7));
      }
    }
  }

  // Update Enemies & AI
  for (let i = state.enemies.length - 1; i >= 0; i--) {
    const en = state.enemies[i];
    en.hitFlash = Math.max(0, en.hitFlash - dt);
    en.patternPhase += dt * (en.kind === 'boss' ? 1.4 : 2.3);
    const dxToShip = ship.x - en.x;
    const dyToShip = ship.y - en.y;
    const distToShip = Math.max(1, Math.hypot(dxToShip, dyToShip));
    const targetAng = Math.atan2(dyToShip, dxToShip);
    en.angle = targetAng;

    if (en.kind === 'boss') {
      // Dreadnought patrols sweeping figure-8 orbit & fires structured radial/aimed volleys
      const desiredX = worldW * 0.5 + Math.cos(en.patternPhase * 0.65) * (worldW * 0.28);
      const desiredY = worldH * 0.34 + Math.sin(en.patternPhase * 1.1) * (worldH * 0.16);
      en.vx = (desiredX - en.x) * 1.4;
      en.vy = (desiredY - en.y) * 1.4;
      en.x += en.vx * dt;
      en.y += en.vy * dt;

      if (isPlaying) {
        en.fireTimer -= dt;
        if (en.fireTimer <= 0) {
          en.fireTimer = Math.max(0.65, 1.35 - state.sector * 0.08);
          const count = 6 + Math.min(4, state.sector);
          for (let k = 0; k < count; k++) {
            const ang = targetAng + ((k / count) - 0.5) * Math.PI * 1.5;
            if (state.enemyBullets.length < 48) {
              state.enemyBullets.push({
                x: en.x + Math.cos(ang) * 20,
                y: en.y + Math.sin(ang) * 20,
                vx: Math.cos(ang) * 125,
                vy: Math.sin(ang) * 125,
                life: 3.4,
                radius: 3.2,
              });
            }
          }
        }
      }
    } else {
      const chaseSpeed = en.kind === 'interceptor' ? 58 : 74;
      const orbitBias = Math.sin(en.patternPhase) * 0.55;
      en.vx += (Math.cos(targetAng + orbitBias) * chaseSpeed - en.vx) * 2.2 * dt;
      en.vy += (Math.sin(targetAng + orbitBias) * chaseSpeed - en.vy) * 2.2 * dt;
      en.x = wrapCoord(en.x + en.vx * dt, worldW);
      en.y = wrapCoord(en.y + en.vy * dt, worldH);

      if (isPlaying) {
        en.fireTimer -= dt;
        if (en.fireTimer <= 0 && distToShip < 290) {
          en.fireTimer = en.kind === 'interceptor' ? 1.85 : 2.3;
          const spread = en.kind === 'interceptor' ? [-0.2, 0, 0.2] : [0];
          for (const sp of spread) {
            if (state.enemyBullets.length < 44) {
              state.enemyBullets.push({
                x: en.x + Math.cos(targetAng + sp) * 10,
                y: en.y + Math.sin(targetAng + sp) * 10,
                vx: Math.cos(targetAng + sp) * 135,
                vy: Math.sin(targetAng + sp) * 135,
                life: 2.5,
                radius: 2.6,
              });
            }
          }
        }
      }
    }

    // Bullet collisions vs Enemy
    let enemyDead = false;
    for (let bi = state.bullets.length - 1; bi >= 0; bi--) {
      const b = state.bullets[bi];
      const bx = b.x - en.x;
      const by = b.y - en.y;
      if (bx * bx + by * by <= (en.radius + 4) ** 2) {
        en.hp -= b.damage;
        en.hitFlash = 0.14;
        if (b.pierce > 0) {
          b.pierce -= 1;
        } else {
          state.bullets.splice(bi, 1);
        }
        state.events.push('hit');
        if (en.hp <= 0) {
          enemyDead = true;
          break;
        }
      }
    }

    if (enemyDead || en.hp <= 0) {
      state.enemies.splice(i, 1);
      const isBoss = en.kind === 'boss';
      state.events.push(isBoss ? 'boss_defeat' : 'kill');
      if (isPlaying) {
        if (isBoss) {
          state.bossesDefeatedRun += 1;
          state.sector += 1;
          state.bannerNotice = `旗舰击破 // 跃迁至 SECTOR ${String(state.sector).padStart(2, '0')}`;
          state.bannerTimer = 3.2;
          awardKillReward(state, en.x, en.y, 1200 * state.sector, Math.round(90 * crystalMult), 1.0, 1.0);
        } else if (en.kind === 'interceptor') {
          awardKillReward(state, en.x, en.y, 260, Math.round(22 * crystalMult), 0.35, 0.15);
        } else {
          awardKillReward(state, en.x, en.y, 140, Math.round(12 * crystalMult), 0.18, 0.08);
        }
      }
      for (let p = 0; p < (isBoss ? 22 : 10) && state.particles.length < 130; p++) {
        const ang = (p / (isBoss ? 22 : 10)) * Math.PI * 2 + nextRand(state) * 0.4;
        const pSpd = 40 + nextRand(state) * (isBoss ? 120 : 70);
        state.particles.push({
          x: en.x,
          y: en.y,
          vx: Math.cos(ang) * pSpd,
          vy: Math.sin(ang) * pSpd,
          size: isBoss ? 14 : 9,
          life: isBoss ? 0.85 : 0.5,
          maxLife: isBoss ? 0.85 : 0.5,
          hue: isBoss ? 345 : 18,
          alpha: 0.92,
        });
      }
      continue;
    }

    // Contact damage
    if (isPlaying && ship.invulnTimer <= 0) {
      const hitDist = en.radius + 9;
      if (distToShip <= hitDist) {
        state.shield = Math.max(0, state.shield - (en.kind === 'boss' ? 35 : 22));
        state.shieldRegenDelay = 3.2;
        ship.invulnTimer = 1.05;
        ship.vx = (dxToShip / distToShip) * 135;
        ship.vy = (dyToShip / distToShip) * 135;
        state.combo = 1;
        state.events.push('damage');
        if (state.shield <= 0) {
          state.phase = 'gameover';
        }
      }
    }
  }

  // Update Asteroids & Collisions
  for (let i = state.asteroids.length - 1; i >= 0; i--) {
    const ast = state.asteroids[i];
    ast.x = wrapCoord(ast.x + ast.vx * dt, worldW);
    ast.y = wrapCoord(ast.y + ast.vy * dt, worldH);
    ast.rot += ast.rotSpeed * dt;

    let destroyed = false;
    for (let bi = state.bullets.length - 1; bi >= 0; bi--) {
      const b = state.bullets[bi];
      const dx = b.x - ast.x;
      const dy = b.y - ast.y;
      if (dx * dx + dy * dy <= (ast.radius + 3.5) ** 2) {
        ast.hp -= b.damage;
        if (b.pierce > 0) {
          b.pierce -= 1;
        } else {
          state.bullets.splice(bi, 1);
        }
        if (ast.hp <= 0) {
          destroyed = true;
          break;
        }
      }
    }

    if (destroyed || ast.hp <= 0) {
      state.asteroids.splice(i, 1);
      if (isPlaying) {
        state.events.push('kill');
        const baseOre = ast.kind === 'crystal' ? Math.round(18 * crystalMult) : Math.round(8 * crystalMult);
        awardKillReward(
          state,
          ast.x,
          ast.y,
          ast.kind === 'crystal' ? 140 : 75,
          baseOre,
          ast.kind === 'crystal' ? 0.25 : 0.06,
          0.04,
        );
      }
      for (let p = 0; p < 7 && state.particles.length < 120; p++) {
        const ang = (p / 7) * Math.PI * 2 + nextRand(state) * 0.5;
        const pSpd = 35 + nextRand(state) * 65;
        state.particles.push({
          x: ast.x,
          y: ast.y,
          vx: Math.cos(ang) * pSpd,
          vy: Math.sin(ang) * pSpd,
          size: 7 + nextRand(state) * 7,
          life: 0.5,
          maxLife: 0.5,
          hue: ast.kind === 'crystal' ? 175 : 28,
          alpha: 0.9,
        });
      }
      continue;
    }

    if (isPlaying && ship.invulnTimer <= 0) {
      const dx = ship.x - ast.x;
      const dy = ship.y - ast.y;
      const hitDist = ast.radius + 9;
      if (dx * dx + dy * dy <= hitDist * hitDist) {
        state.shield = Math.max(0, state.shield - 24);
        state.shieldRegenDelay = 3.2;
        ship.invulnTimer = 1.0;
        const d = Math.max(1, Math.hypot(dx, dy));
        ship.vx = (dx / d) * 120;
        ship.vy = (dy / d) * 120;
        state.combo = 1;
        state.events.push('damage');
        if (state.shield <= 0) {
          state.phase = 'gameover';
        }
      }
    }
  }

  // Wave & Boss Escalation
  const noHostileShips = state.enemies.length === 0;
  if ((isPlaying || state.phase === 'title') && state.asteroids.length < 4 && noHostileShips) {
    if (isPlaying) {
      state.wave += 1;
      const isBossWave = state.wave % 4 === 0;
      if (isBossWave) {
        state.enemies.push(spawnEnemy(state, 'boss', worldW, worldH, ship.x, ship.y, state.sector));
        state.bannerNotice = `警报 // SECTOR ${String(state.sector).padStart(2, '0')} 旗舰降临`;
        state.bannerTimer = 3.0;
        state.events.push('boss_spawn');
      } else {
        const scouts = Math.min(3, 1 + Math.floor(state.wave / 2));
        for (let s = 0; s < scouts; s++) {
          state.enemies.push(spawnEnemy(state, 'scout', worldW, worldH, ship.x, ship.y, state.sector));
        }
        if (state.wave >= 2) {
          const interceptors = Math.min(2, Math.floor((state.wave + state.sector - 1) / 2));
          for (let ic = 0; ic < interceptors; ic++) {
            state.enemies.push(spawnEnemy(state, 'interceptor', worldW, worldH, ship.x, ship.y, state.sector));
          }
        }
      }
    }
    const targetRocks = Math.min(10, 5 + Math.floor(state.wave * 0.6));
    while (state.asteroids.length < targetRocks) {
      state.asteroids.push(spawnAsteroid(state, worldW, worldH, ship.x, ship.y, state.sector));
    }
  }

  // Update Particles
  for (let i = state.particles.length - 1; i >= 0; i--) {
    const p = state.particles[i];
    p.x = wrapCoord(p.x + p.vx * dt, worldW);
    p.y = wrapCoord(p.y + p.vy * dt, worldH);
    p.life -= dt;
    if (p.life <= 0) {
      if (p.maxLife >= 8) {
        p.life = p.maxLife;
      } else {
        state.particles.splice(i, 1);
      }
    }
  }
}

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

export function evalMiniSpaceSdf(
  px: number,
  py: number,
  pz: number,
  shipTilt: number,
  shieldPulse: number,
  rockAngle: number,
  laserFlash: number,
): { dist: number; material: 'ship' | 'shield' | 'rock' | 'laser' | 'none' } {
  const cs = Math.cos(shipTilt);
  const sn = Math.sin(shipTilt);
  const sx = px * cs - py * sn;
  const sy = px * sn + py * cs;
  const sz = pz;

  const hullBody =
    Math.hypot(sx * 1.45, sy * 2.2, Math.max(0, Math.abs(sz) - 0.55)) - 0.34;
  const wingSlab =
    Math.max(
      Math.abs(sy) - 0.055,
      Math.abs(sx) - (0.95 - Math.max(-0.4, sz) * 0.42),
      Math.abs(sz - 0.1) - 0.42,
    );
  const dShip = smin(hullBody, wingSlab, 0.14);

  const shieldRadius = 1.18 + Math.sin(shieldPulse * 4.0) * 0.03;
  const dShieldShell = Math.abs(Math.hypot(sx * 0.92, sy * 1.15, sz * 0.78) - shieldRadius) - 0.025;

  const rx = px - 1.62;
  const ry = py - 0.28;
  const rz = pz + 0.35;
  const rc = Math.cos(rockAngle);
  const rs = Math.sin(rockAngle);
  const rrx = rx * rc - rz * rs;
  const rrz = rx * rs + rz * rc;
  const crinkle = Math.sin(rrx * 5.2) * Math.cos(ry * 5.5) * Math.sin(rrz * 4.8) * 0.085;
  const dRock = Math.hypot(rrx, ry, rrz) - 0.54 + crinkle;

  const dLaser =
    laserFlash > 0.08
      ? Math.hypot(px, py, Math.max(0, Math.abs(pz + 1.45) - 0.7)) - 0.045
      : 1e6;

  let minDist = dShip;
  let material: 'ship' | 'shield' | 'rock' | 'laser' | 'none' = 'ship';
  if (dShieldShell < minDist) {
    minDist = dShieldShell;
    material = 'shield';
  }
  if (dRock < minDist) {
    minDist = dRock;
    material = 'rock';
  }
  if (dLaser < minDist) {
    minDist = dLaser;
    material = 'laser';
  }
  if (minDist > 1.5) material = 'none';

  return { dist: minDist, material };
}

export function evalMiniTerrainRaymarchHeight(
  u: number,
  timeOffset: number,
  config: Pick<
    PlanetSeedConfig,
    'continentAmp' | 'ridgeAmp' | 'ridgeFreq' | 'waterFill' | 'craterCount' | 'craterDepth'
  >,
): number {
  const x = u + timeOffset;
  const freqScale = Math.max(0.3, Math.min(4.0, config.ridgeFreq * 0.45));
  const cont = Math.sin(x * 0.85) * Math.min(2.2, config.continentAmp * 0.32);
  const ridgeRaw = 1 - Math.abs(Math.sin(x * 2.1 * freqScale));
  const ridge = Math.pow(ridgeRaw, 2.2) * Math.min(2.8, config.ridgeAmp * 0.26);
  const craterRipple =
    config.craterCount > 0
      ? -Math.max(0, Math.cos(x * (1.5 + Math.min(24, config.craterCount) * 0.1))) *
        Math.min(0.65, config.craterDepth * 0.22)
      : 0;
  const microDetail = Math.sin(x * 7.3) * 0.07 + Math.cos(x * 13.1) * 0.035;
  return 0.42 + cont * 0.18 + ridge * 0.28 + craterRipple * 0.22 + microDetail;
}

export interface ScifiTelemetryMetrics {
  reactorLoadPct: number;
  orbitalVelKms: number;
  escapeVelKms: number;
  voxelSurfaceMillions: number;
  signalStatus: 'NOMINAL' | 'ELEVATED' | 'OVERDRIVE';
  waveformSamples: number[];
}

export function computeScifiTelemetryMetrics(
  config: PlanetSeedConfig,
  gravityScale: number,
  playerScale: number,
  waveGain: number,
  waveFreq: number,
  phaseSec: number,
): ScifiTelemetryMetrics {
  const gEff = Math.max(0, gravityScale);
  const rNorm = Math.max(1, config.radius);
  const orbitalVelKms = Number((Math.sqrt(Math.max(0.02, gEff) * rNorm * 0.42) * 1.85).toFixed(2));
  const escapeVelKms = Number((orbitalVelKms * Math.SQRT2).toFixed(2));
  const voxelSurfaceMillions = Number(
    ((4 * Math.PI * config.voxelRadius * config.voxelRadius) / 1_000_000).toFixed(2),
  );

  const loadRaw =
    26 +
    Math.min(40, config.ridgeAmp * 1.4) +
    Math.min(22, config.craterCount * 0.25) +
    Math.min(18, Math.log10(Math.max(1, playerScale)) * 4 + gEff * 6);
  const reactorLoadPct = Math.max(12, Math.min(99, Math.round(loadRaw)));
  const signalStatus: ScifiTelemetryMetrics['signalStatus'] =
    reactorLoadPct >= 86 ? 'OVERDRIVE' : reactorLoadPct >= 66 ? 'ELEVATED' : 'NOMINAL';

  const sampleCount = 36;
  const waveformSamples: number[] = [];
  const gain = Math.max(0.1, Math.min(2.5, waveGain));
  const freq = Math.max(0.4, Math.min(6.0, waveFreq));
  for (let i = 0; i < sampleCount; i++) {
    const t = i / (sampleCount - 1);
    const carrier = Math.sin(t * Math.PI * 2 * freq + phaseSec * 3.2);
    const harmonic = Math.cos(t * Math.PI * 5 * freq - phaseSec * 2.1) * 0.35;
    const ridgeMod = Math.sin(t * 9 + config.ridgeFreq) * 0.15;
    waveformSamples.push(Math.max(-1, Math.min(1, (carrier + harmonic + ridgeMod) * gain * 0.65)));
  }

  return {
    reactorLoadPct,
    orbitalVelKms,
    escapeVelKms,
    voxelSurfaceMillions,
    signalStatus,
    waveformSamples,
  };
}

export interface ScifiTerminalContext {
  config: PlanetSeedConfig;
  gravityScale: number;
  gpuBackendName: string;
  activeTech: ScifiViewportRenderMode;
  gameScore: number;
  careerCredits?: number;
}

export interface ScifiTerminalLine {
  id: string;
  kind: 'cmd' | 'ok' | 'info' | 'warn';
  text: string;
}

export interface ScifiTerminalResult {
  lines: ScifiTerminalLine[];
  clear?: boolean;
  switchTech?: ScifiViewportRenderMode;
  switchGame?: ScifiArcadeGameId;
  setGravity?: number;
  randomizeSeed?: boolean;
  startGame?: boolean;
  triggerNova?: boolean;
  openHangar?: boolean;
}

let terminalSeq = 1;
function makeLine(kind: ScifiTerminalLine['kind'], text: string): ScifiTerminalLine {
  return { id: `term_${terminalSeq++}`, kind, text };
}

export function runScifiTerminalCommand(
  rawCmd: string,
  ctx: ScifiTerminalContext,
): ScifiTerminalResult {
  const trimmed = rawCmd.trim();
  if (!trimmed) {
    return { lines: [] };
  }
  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = (parts[1] || '').toLowerCase();

  const echoLine = makeLine('cmd', `> ${trimmed}`);

  if (cmd === 'cls' || cmd === 'clear') {
    return { lines: [makeLine('info', 'BUFFER CLEARED · 准备就绪')], clear: true };
  }

  if (cmd === 'help' || cmd === '?') {
    return {
      lines: [
        echoLine,
        makeLine('ok', '指令: game <1-4> | wgsl | grid | fractal | tech <0-5> | scan | audit | hangar | nova'),
        makeLine('info', '游戏: 1=五相融合战机  2=WGSL三维线框太空  3=轨道防御矩阵  4=WebGPU分形行星观赏'),
      ],
    };
  }

  if (cmd === 'wgsl' || cmd === '3d') {
    return {
      lines: [echoLine, makeLine('ok', '切换至卡带 02: WGSL 三维线框太空探索 (支持星际跃迁/降落/三维战斗)')],
      switchGame: 'wgsl_wire3d',
    };
  }

  if (cmd === 'grid' || cmd === 'defense') {
    return {
      lines: [echoLine, makeLine('ok', '切换至卡带 03: 轨道防御矩阵策略塔防')],
      switchGame: 'orbital_grid',
    };
  }

  if (cmd === 'fractal' || cmd === 'planet') {
    return {
      lines: [echoLine, makeLine('ok', '切换至卡带 04: WebGPU 无限分形行星太空观赏 (球面FBM + 6DoF降落)')],
      switchGame: 'fractal_planet',
    };
  }

  if (cmd === 'game' || cmd === 'cart') {
    const gMap: Record<string, ScifiArcadeGameId> = {
      '1': 'fused_2d',
      fused: 'fused_2d',
      '2': 'wgsl_wire3d',
      wgsl: 'wgsl_wire3d',
      '3d': 'wgsl_wire3d',
      '3': 'orbital_grid',
      grid: 'orbital_grid',
      '4': 'fractal_planet',
      fractal: 'fractal_planet',
      planet: 'fractal_planet',
    };
    const nextGame = gMap[arg];
    if (!nextGame) {
      return {
        lines: [echoLine, makeLine('warn', '用法: "game <1 | 2 | 3 | 4>" (1=五相战机, 2=WGSL三维线框, 3=轨道防御, 4=分形行星)')],
      };
    }
    return {
      lines: [echoLine, makeLine('ok', `已加载游戏卡带 -> ${nextGame}`)],
      switchGame: nextGame,
    };
  }

  if (cmd === 'scan') {
    return {
      lines: [
        echoLine,
        makeLine(
          'ok',
          `SEED #${ctx.config.seed} | R=${ctx.config.radius} | G=${ctx.gravityScale}g | 矿晶=${ctx.careerCredits ?? 0}`,
        ),
        makeLine(
          'info',
          `地形: cont=${ctx.config.continentAmp.toFixed(1)} ridge=${ctx.config.ridgeAmp.toFixed(1)} rich=${ctx.config.crystalRichness.toFixed(2)}`,
        ),
      ],
    };
  }

  if (cmd === 'audit' || cmd === 'matrix') {
    return {
      lines: [
        echoLine,
        makeLine('ok', `BUS=${ctx.gpuBackendName} | VIEW=${ctx.activeTech.toUpperCase()} | SCORE=${ctx.gameScore}`),
        makeLine('info', '0) 五相融合实战: 5层低开销管线同屏合成  1) 堆叠精灵: 俯视战机/Boss'),
        makeLine('info', '2) SDF: 护盾力场  3) 八叉树+Impostor: 星空剔除  4) 点溅射: 尾焰  5) 高度场VCT: 星表掠飞'),
      ],
    };
  }

  if (cmd === 'warp') {
    return {
      lines: [echoLine, makeLine('ok', '跃迁坐标重算完毕 · 已更新目标星域种子')],
      randomizeSeed: true,
    };
  }

  if (cmd === 'play' || cmd === 'launch') {
    return {
      lines: [echoLine, makeLine('ok', '战机出击 · 祝航行顺利')],
      startGame: true,
    };
  }

  if (cmd === 'hangar' || cmd === 'shop' || cmd === 'upgrade') {
    return {
      lines: [echoLine, makeLine('ok', '正在切换机库改装台 · 可消耗星晶矿永久强化战机')],
      openHangar: true,
    };
  }

  if (cmd === 'nova' || cmd === 'ult') {
    return {
      lines: [echoLine, makeLine('ok', '正在向战机核心发送超载冲击波指令')],
      triggerNova: true,
    };
  }

  if (cmd === 'grav' || cmd === 'gravity') {
    const val = Number(arg);
    if (!Number.isFinite(val) || val < 0 || val > 20) {
      return {
        lines: [echoLine, makeLine('warn', '用法: "grav <0..20>" 例如 grav 0.38')],
      };
    }
    return {
      lines: [echoLine, makeLine('ok', `重力井已校准 -> ${val.toFixed(2)}g`)],
      setGravity: Number(val.toFixed(2)),
    };
  }

  if (cmd === 'tech') {
    const idxMap: Record<string, ScifiViewportRenderMode> = {
      '0': 'fused',
      fused: 'fused',
      all: 'fused',
      '1': 'sprite_stack',
      sprite: 'sprite_stack',
      '2': 'sdf_raymarch',
      sdf: 'sdf_raymarch',
      '3': 'impostor_octree',
      octree: 'impostor_octree',
      impostor: 'impostor_octree',
      '4': 'point_splat',
      splat: 'point_splat',
      '5': 'heightfield_vct',
      vct: 'heightfield_vct',
      height: 'heightfield_vct',
    };
    const nextTech = idxMap[arg];
    if (!nextTech) {
      return {
        lines: [echoLine, makeLine('warn', '用法: "tech <0..5 | fused | sprite | sdf | octree | splat | vct>"')],
      };
    }
    const label =
      nextTech === 'fused'
        ? '五相融合实战管线'
        : SCIFI_RENDER_TECHS.find((t) => t.id === nextTech)!.label;
    return {
      lines: [echoLine, makeLine('ok', `管线切换 -> ${label}`)],
      switchTech: nextTech,
    };
  }

  return {
    lines: [echoLine, makeLine('warn', `未知指令 "${cmd}" — 输入 help 查看清单`)],
  };
}
