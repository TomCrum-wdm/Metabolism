import { PlayerLocomotionMode } from './locomotion';
import { PlanetToolDef, ToolBehavior } from './toolRegistry';
import { MaterialId, TerrainOverlayMode } from './voxelPlanet';
import { CameraMode } from './webgpuScene';

export interface CompanionSceneAction {
  label: string;
  terrainOverlay?: TerrainOverlayMode;
  cameraMode?: CameraMode;
  locomotionMode?: PlayerLocomotionMode;
  playerScale?: number;
  gravityScale?: number;
  sunElevationDeg?: number;
  showGravityVectors?: boolean;
  toolId?: string;
  material?: MaterialId;
  brushRadius?: number;
  waterBurst?: boolean;
  focusProtocell?: boolean;
  toggleCutaway?: boolean;
  teleportLatDeg?: number;
  teleportLonDeg?: number;
}

export interface CompanionStoryChapter {
  id: string;
  episode: string;
  title: string;
  topicTag: string;
  narration: string;
  parentQuestion: string;
  funFact: string;
  sceneAction: CompanionSceneAction;
}

export interface TreasureRelicDef {
  id: string;
  name: string;
  clueTitle: string;
  scientificNote: string;
  colorHex: string;
}

export interface ActiveTreasureHunt {
  relic: TreasureRelicDef;
  targetLatDeg: number;
  targetLonDeg: number;
  placedAt: number;
}

export interface CompanionQuizQuestion {
  id: string;
  question: string;
  options: ReadonlyArray<string>;
  correctIndex: number;
  explanation: string;
  verifyAction?: CompanionSceneAction;
}

export interface KidFunPreset {
  id: string;
  name: string;
  subtitle: string;
  accentHex: string;
  action: CompanionSceneAction;
}

export interface CoopRoleProfile {
  id: 'kid_builder' | 'parent_guide';
  name: string;
  desc: string;
  recommendedTools: ReadonlyArray<string>;
  brushRadius: number;
  brushStrength: number;
  recommendedOverlay: TerrainOverlayMode;
}

export interface CompanionProgress {
  kidSafeGuard: boolean;
  timerMinutes: number;
  storiesReadIds: string[];
  treasuresFoundIds: string[];
  quizAnsweredIds: string[];
  quizCorrectCount: number;
  quizStreak: number;
  visitedNorth: boolean;
  visitedSouth: boolean;
  usedFlightMode: boolean;
  usedMicroScale: boolean;
  witnessedMagmaOrTemp: boolean;
  builtOcean: boolean;
}

const COMPANION_STORAGE_KEY = 'terrasphere_companion_progress_v1';

export const DEFAULT_COMPANION_PROGRESS: CompanionProgress = {
  kidSafeGuard: false,
  timerMinutes: 15,
  storiesReadIds: [],
  treasuresFoundIds: [],
  quizAnsweredIds: [],
  quizCorrectCount: 0,
  quizStreak: 0,
  visitedNorth: false,
  visitedSouth: false,
  usedFlightMode: false,
  usedMicroScale: false,
  witnessedMagmaOrTemp: false,
  builtOcean: false,
};

export function loadCompanionProgress(): CompanionProgress {
  try {
    const raw = localStorage.getItem(COMPANION_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_COMPANION_PROGRESS };
    const p = JSON.parse(raw) as Partial<CompanionProgress>;
    return {
      ...DEFAULT_COMPANION_PROGRESS,
      ...p,
      storiesReadIds: Array.isArray(p.storiesReadIds) ? p.storiesReadIds : [],
      treasuresFoundIds: Array.isArray(p.treasuresFoundIds) ? p.treasuresFoundIds : [],
      quizAnsweredIds: Array.isArray(p.quizAnsweredIds) ? p.quizAnsweredIds : [],
    };
  } catch {
    return { ...DEFAULT_COMPANION_PROGRESS };
  }
}

export function saveCompanionProgress(progress: CompanionProgress): void {
  try {
    localStorage.setItem(COMPANION_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues
  }
}

export const KID_RESTRICTED_BEHAVIORS: ReadonlySet<ToolBehavior> = new Set([
  'megaLaser',
  'continuousLaser',
  'nuke',
  'explosion',
  'burn',
  'lightning',
  'meteor',
  'worm',
  'orbitalStrike',
  'blackHole',
  'tornado',
]);

export function isToolRestrictedForKidSafeGuard(tool: PlanetToolDef): boolean {
  return (
    tool.group === 'cataclysm' ||
    KID_RESTRICTED_BEHAVIORS.has(tool.attributes.behavior)
  );
}

export interface ParentGateChallenge {
  a: number;
  b: number;
  prompt: string;
  answer: number;
}

export function generateParentMathChallenge(seed = Date.now()): ParentGateChallenge {
  const s = Math.abs(Math.floor(seed));
  const a = 4 + (s % 6); // 4..9
  const b = 3 + ((s >> 3) % 7); // 3..9
  return {
    a,
    b,
    prompt: `${a} × ${b} = ?`,
    answer: a * b,
  };
}

export function verifyParentGateAnswer(
  challenge: ParentGateChallenge,
  userInput: string,
): boolean {
  const num = Number.parseInt(userInput.trim(), 10);
  return Number.isFinite(num) && num === challenge.answer;
}

export const TREASURE_RELIC_CATALOG: ReadonlyArray<TreasureRelicDef> = [
  {
    id: 'trilobite_amber',
    name: '三叶虫远古琥珀',
    clueTitle: '沉睡在沉积砂岩层下的五亿年前小精灵',
    scientificNote: '真实的三叶虫是古生代海洋里的节肢动物，化石帮助科学家推算地球大陆板块当年的位置！',
    colorHex: '#f59e0b',
  },
  {
    id: 'fluorite_crystal',
    name: '星核荧光晶簇',
    clueTitle: '在高压热液缝隙中慢慢长出的亮晶晶矿脉',
    scientificNote: '矿物质溶解在地下热水中，经过数千年缓慢降温才会长出规则对称的多面体晶体！',
    colorHex: '#22d3ee',
  },
  {
    id: 'basalt_geode',
    name: '玄武岩晶洞龙蛋',
    clueTitle: '火山岩浆气泡冷却后留下的神奇空心石头',
    scientificNote: '滚烫的岩浆里含有水蒸气和二氧化碳气泡，冷却凝固后变成多孔玄武岩或晶洞。',
    colorHex: '#fb7185',
  },
  {
    id: 'glacial_ice_core',
    name: '万年冰芯时间胶囊',
    clueTitle: '封印了古代空气泡泡的透明蓝冰柱',
    scientificNote: '科学家钻取南极冰芯，靠里面封印的微小气泡就能读出几十万年前的大气温度与成分！',
    colorHex: '#60a5fa',
  },
  {
    id: 'protocell_spore',
    name: '原始生命脂质芽孢',
    clueTitle: '深海热泉烟囱旁刚刚学会自我复制的小细胞',
    scientificNote: '地球最早的生命很可能诞生在海底碱性热泉喷口附近，靠化学能量梯度驱动新陈代谢。',
    colorHex: '#34d399',
  },
  {
    id: 'olivine_meteor',
    name: '橄榄石地幔宝石',
    clueTitle: '来自地下深处绿色透明的高压镁铁矿物',
    scientificNote: '地球上地幔的主要岩石就是富含绿色橄榄石的橄榄岩，平时很难直接在地面捡到！',
    colorHex: '#a3e635',
  },
];

export const COMPANION_STORIES: ReadonlyArray<CompanionStoryChapter> = [
  {
    id: 'story_water_cycle',
    episode: '第 1 课',
    title: '小水滴的星球环游记',
    topicTag: '水循环与相变',
    narration:
      '太阳公公晒暖了海面，小水滴吸收热量变成轻飘飘的水蒸气飞上天空；遇到高空冷空气后又变回雨滴落回山谷，汇成亮晶晶的蓝色大海。',
    parentQuestion: '问问宝宝：如果我们把太阳调高或给海水加热，水粒子会变成什么飞起来呢？',
    funFact: 'TerraSphere 里水遇到高温岩浆还会瞬间沸腾闪蒸成白色水蒸气！',
    sceneAction: {
      label: '打开注水笔并切换探索视角',
      terrainOverlay: 'material',
      cameraMode: 'explorer',
      toolId: 'water',
      sunElevationDeg: 35,
      brushRadius: 2.4,
      waterBurst: true,
    },
  },
  {
    id: 'story_gravity_center',
    episode: '第 2 课',
    title: '为什么南极的小企鹅不会掉进太空？',
    topicTag: '牛顿万有引力',
    narration:
      '不管你站在星球的北极、赤道还是最底下的南极，星球的巨大质量都在温柔地把你往地心方向拉。所以地球上的每个人，“脚下”永远指向地心！',
    parentQuestion: '问问宝宝：看看 3D 星球四周出现的蓝色箭头，它们是不是全部指向星球中心呀？',
    funFact: '按 [H] 还能切换“向量飞行”或“XYZ正交飞行”，体验失重飞出星球再降落的感觉！',
    sceneAction: {
      label: '显示星球万有引力矢量箭头',
      showGravityVectors: true,
      cameraMode: 'orbit',
      locomotionMode: 'walk_jetpack',
      gravityScale: 1.0,
    },
  },
  {
    id: 'story_lava_rock',
    episode: '第 3 课',
    title: '滚烫岩浆是怎么变成坚硬岩石的？',
    topicTag: '地质与热力学',
    narration:
      '地下深处的岩石被烤到一千多度就会融化成亮橙色的岩浆。当它涌出地面吹到凉风、或者碰到冷海水后，就会慢慢变黏、冷却凝固成黑色的玄武岩新陆地！',
    parentQuestion: '问问宝宝：刚喷出来的岩浆是什么颜色？凉下来以后会变成哪种岩石呢？',
    funFact: '打开温度场视图后，蓝色代表寒冷极冰，橙红色代表炽热火山地带。',
    sceneAction: {
      label: '切换温度热力场 · 准备岩浆涌泉工具',
      terrainOverlay: 'temperature',
      toolId: 'magma',
      cameraMode: 'explorer',
      sunElevationDeg: 28,
    },
  },
  {
    id: 'story_poles_climate',
    episode: '第 4 课',
    title: '赤道和南北极为什么温度差这么多？',
    topicTag: '天文与气候带',
    narration:
      '太阳光垂直照在星球中间的赤道上，能量特别集中所以温暖湿润；而南北极地被斜着照到，阳光分散开了，水就会结成厚厚的白色冰川。',
    parentQuestion: '问问宝宝：如果我们把太阳高度调得很低，整个星球是不是会变成冰雪世界？',
    funFact: '在右侧「大气」面板调整温室气体浓度，还能演示全球变暖融化极冰！',
    sceneAction: {
      label: '飞往北极极冠并开启温度着色',
      terrainOverlay: 'temperature',
      sunElevationDeg: 10,
      teleportLatDeg: 78,
      teleportLonDeg: 15,
      cameraMode: 'explorer',
    },
  },
  {
    id: 'story_planet_interior',
    episode: '第 5 课',
    title: '把星球像西瓜一样切开看看！',
    topicTag: '星球圈层与压力',
    narration:
      '星球表面只是薄薄的一层“蛋壳”（地壳），越往地下走岩石被上面千万吨石头压得越紧，温度和压力超级高，最中间是滚烫致密的地核。',
    parentQuestion: '问问宝宝：越靠近星球正中心，石头承受的压力会变大还是变小呀？',
    funFact: '点击“切开地心”后再切换压力场或密度场，就能直接透视地壳、地幔和地核！',
    sceneAction: {
      label: '切换圈层密度剖面切开透视',
      terrainOverlay: 'density',
      toggleCutaway: true,
      cameraMode: 'orbit',
    },
  },
  {
    id: 'story_protocell_life',
    episode: '第 6 课',
    title: '从一滴化学海水到第一个原始细胞',
    topicTag: '生命起源与新陈代谢',
    narration:
      '当星球既有液态水、又有点点地热和矿物质养分时，奇妙的化学反应会抱团组成小小的“原始细胞”，它们吸收外界养分不断循环生长，开启生命的序章！',
    parentQuestion: '问问宝宝：原始小细胞要活下去，需要水、温暖的温度还是矿物质能量呀？',
    funFact: '这正是致敬《Spore》硬核演化哲学：从细胞新陈代谢一直演进到整颗行星生态！',
    sceneAction: {
      label: '聚焦原始细胞代谢活跃区',
      terrainOverlay: 'metabolism',
      focusProtocell: true,
    },
  },
];

export const SCIENCE_QUIZ_QUESTIONS: ReadonlyArray<CompanionQuizQuestion> = [
  {
    id: 'quiz_gravity',
    question: '在球形星球表面放手让石头落下，它会往哪个方向运动？',
    options: ['永远朝向宇宙正下方掉走', '朝向星球地心方向落下', '朝北极方向横向飞走'],
    correctIndex: 1,
    explanation: '球形天体的万有引力始终指向质量中心（地心），所以星球每个角落都能稳稳吸住海水和脚下的你！',
    verifyAction: {
      label: '开启引力矢量箭头验证',
      showGravityVectors: true,
    },
  },
  {
    id: 'quiz_basalt',
    question: '炽热的火山岩浆流到地面冷却凝固后，通常会形成什么岩石？',
    options: ['黑色的玄武岩', '透明的冰块', '松软的沙土'],
    correctIndex: 0,
    explanation: '玄武岩是基性火山岩浆喷发到地表后快速冷却结晶形成的主要岩石，在地球海底和月球月海都极其常见。',
    verifyAction: {
      label: '查看岩性材质分布',
      terrainOverlay: 'material',
    },
  },
  {
    id: 'quiz_steam',
    question: '冷水遇到 1400°C 的滚烫岩浆时，最先发生什么物理现象？',
    options: ['瞬间冻结成钻石', '急剧吸热汽化变成水蒸气', '没有任何变化'],
    correctIndex: 1,
    explanation: '液态水温度超过当前气压对应的沸点后，会迅速沸腾闪蒸为水蒸气向上飘散。',
    verifyAction: {
      label: '切换温度热力图',
      terrainOverlay: 'temperature',
    },
  },
  {
    id: 'quiz_poles',
    question: '为什么星球的南北两极通常比赤道地区更寒冷？',
    options: ['两极地底没有石头', '太阳光斜射在两极，单位面积热量更少', '两极距离太阳远一倍'],
    correctIndex: 1,
    explanation: '太阳光线几乎垂直照在赤道附近，而在极地倾斜角度很大，同样的光能摊在了更大的地面上。',
    verifyAction: {
      label: '飞往高纬极地看看温度',
      terrainOverlay: 'temperature',
      teleportLatDeg: 80,
      teleportLonDeg: 0,
    },
  },
  {
    id: 'quiz_pressure',
    question: '顺着钻孔一直往星球的深处地心走，岩层承受的静岩压力会怎么变化？',
    options: ['越往地心压力越大', '越往地心压力越小', '所有深度压力完全相等'],
    correctIndex: 0,
    explanation: '上覆岩层重量随深度不断累加，即使内部重力随半径缩小，累积静岩压力仍然在中心达到最高峰。',
    verifyAction: {
      label: '切换压力应力场视图',
      terrainOverlay: 'pressure',
    },
  },
  {
    id: 'quiz_scale',
    question: '如果我们把角色缩小成 0.05× 的“小小蚂蚁”，同一颗体素石头在眼里会？',
    options: ['变得像大房子一样高大震撼', '变得比沙粒还小', '会立刻消失'],
    correctIndex: 0,
    explanation: '观测尺度缩小后，微米或厘米级的细小体素都会显得像巍峨高山，这正是多尺度探索的魅力！',
    verifyAction: {
      label: '体验 0.05× 微观蚂蚁视角',
      playerScale: 0.05,
      cameraMode: 'explorer',
    },
  },
  {
    id: 'quiz_water_boil',
    question: '在高山山顶大气压很低的地方烧水，水的沸点（烧开温度）会？',
    options: ['比海平面更低（不到100°C就开）', '比海平面更高', '永远不变'],
    correctIndex: 0,
    explanation: '根据克劳修斯-克拉佩龙方程，环境气压越低，液体分子越容易逃逸成气体，因此沸点会明显下降。',
  },
  {
    id: 'quiz_protocell',
    question: '最初的原始生命细胞最需要哪两样环境条件才能维持新陈代谢？',
    options: ['液态溶剂（如水）与持续能量/养分来源', '完全绝对零度与真空', '纯金属核爆冲击波'],
    correctIndex: 0,
    explanation: '液态水让分子可以自由扩散碰撞，热液或光照能量则持续驱动封闭膜内外的非平衡化学循环。',
    verifyAction: {
      label: '查看代谢化学场',
      terrainOverlay: 'metabolism',
      focusProtocell: true,
    },
  },
];

export const KID_FUN_PRESETS: ReadonlyArray<KidFunPreset> = [
  {
    id: 'preset_ant_micro',
    name: '小小蚂蚁微观游',
    subtitle: '角色缩到 0.06× · 看大大的体素悬崖',
    accentHex: '#34d399',
    action: {
      label: '变身蚂蚁',
      playerScale: 0.06,
      cameraMode: 'explorer',
      locomotionMode: 'walk_jetpack',
      gravityScale: 1.0,
    },
  },
  {
    id: 'preset_giant_walk',
    name: '行星巨人迈大步',
    subtitle: '角色变大 3.5× · 跨过高山和大海',
    accentHex: '#f59e0b',
    action: {
      label: '变身巨人',
      playerScale: 3.5,
      cameraMode: 'explorer',
      locomotionMode: 'walk_jetpack',
      gravityScale: 1.0,
    },
  },
  {
    id: 'preset_moon_bounce',
    name: '月球失重太空跳',
    subtitle: '重力降至 0.18g · 一跳飞上云端',
    accentHex: '#38bdf8',
    action: {
      label: '低重力起跳',
      playerScale: 0.35,
      gravityScale: 0.18,
      cameraMode: 'explorer',
      locomotionMode: 'walk_jetpack',
    },
  },
  {
    id: 'preset_ocean_park',
    name: '一键造海公园笔',
    subtitle: '启用温柔注水画笔 + 大圆弧水流',
    accentHex: '#22d3ee',
    action: {
      label: '造海画笔',
      toolId: 'water',
      brushRadius: 2.8,
      terrainOverlay: 'material',
      waterBurst: true,
    },
  },
  {
    id: 'preset_crystal_castle',
    name: '魔法发光水晶笔',
    subtitle: '选择晶矿材质堆砌闪亮城堡',
    accentHex: '#a78bfa',
    action: {
      label: '水晶魔法',
      toolId: 'crystalGrow',
      material: MaterialId.Crystal,
      brushRadius: 2.2,
      terrainOverlay: 'material',
    },
  },
];

export const COOP_ROLE_PROFILES: ReadonlyArray<CoopRoleProfile> = [
  {
    id: 'kid_builder',
    name: '宝宝小建造师',
    desc: '大号柔顺笔刷 · 造山 / 种草 / 注水 / 晶矿城堡，搭配防破坏安全锁更放心',
    recommendedTools: ['build', 'water', 'crystalGrow', 'paint', 'smooth'],
    brushRadius: 2.6,
    brushStrength: 1.6,
    recommendedOverlay: 'material',
  },
  {
    id: 'parent_guide',
    name: '家长科学向导',
    desc: '精密探测器 / 钻孔 / 温压场视角切换，方便一边解释自然规律一边陪宝宝观察',
    recommendedTools: ['probe', 'surveyPin', 'surveyBorehole', 'flatten', 'carve'],
    brushRadius: 1.5,
    brushStrength: 1.85,
    recommendedOverlay: 'temperature',
  },
];

export interface CompanionBadgeDef {
  id: string;
  title: string;
  desc: string;
  evaluateUnlocked: (p: CompanionProgress) => boolean;
}

export const COMPANION_BADGES: ReadonlyArray<CompanionBadgeDef> = [
  {
    id: 'badge_ocean_maker',
    title: '蓝色海洋工程师',
    desc: '在星球上汇聚至少 250 颗流动水体粒子',
    evaluateUnlocked: (p) => p.builtOcean,
  },
  {
    id: 'badge_globe_trotter',
    title: '跨越赤道小航海家',
    desc: '在南半球与北半球都留下过探险足迹',
    evaluateUnlocked: (p) => p.visitedNorth && p.visitedSouth,
  },
  {
    id: 'badge_sky_pilot',
    title: '六自由度小飞行员',
    desc: '体验过向量飞行或 XYZ 正交飞行模式',
    evaluateUnlocked: (p) => p.usedFlightMode,
  },
  {
    id: 'badge_micro_observer',
    title: '微观世界观察员',
    desc: '缩小比例尺（<= 0.1×）从蚂蚁视角看石头',
    evaluateUnlocked: (p) => p.usedMicroScale,
  },
  {
    id: 'badge_volcano_watcher',
    title: '火山热力小侦探',
    desc: '观测到高温熔岩或温度场变化（>= 800K）',
    evaluateUnlocked: (p) => p.witnessedMagmaOrTemp,
  },
  {
    id: 'badge_story_listener',
    title: '科学绘本爱读星',
    desc: '完成至少 2 节星球科学绘本互动故事',
    evaluateUnlocked: (p) => p.storiesReadIds.length >= 2,
  },
  {
    id: 'badge_treasure_hunter',
    title: '经纬寻宝小达人',
    desc: '依靠经纬度指南针亲手找到至少 1 枚宝藏',
    evaluateUnlocked: (p) => p.treasuresFoundIds.length >= 1,
  },
  {
    id: 'badge_quiz_master',
    title: '小小行星博士',
    desc: '在星球百科趣味问答中答对 3 题及以上',
    evaluateUnlocked: (p) => p.quizCorrectCount >= 3,
  },
];

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

/**
 * Great-circle spherical arc distance along a planet of given radius (in meters).
 */
export function computeSphericalGreatCircleDistanceM(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
  planetRadiusM: number,
): number {
  const phi1 = lat1Deg * DEG2RAD;
  const phi2 = lat2Deg * DEG2RAD;
  const dPhi = (lat2Deg - lat1Deg) * DEG2RAD;
  const dLam = (lon2Deg - lon1Deg) * DEG2RAD;

  const sinDPhi = Math.sin(dPhi * 0.5);
  const sinDLam = Math.sin(dLam * 0.5);
  const a =
    sinDPhi * sinDPhi +
    Math.cos(phi1) * Math.cos(phi2) * sinDLam * sinDLam;
  const c = 2 * Math.atan2(Math.sqrt(Math.max(0, a)), Math.sqrt(Math.max(0, 1 - a)));
  return Math.max(0, planetRadiusM) * c;
}

/**
 * Initial great-circle compass bearing from (lat1, lon1) to (lat2, lon2) in [0, 360) deg
 * where 0° = North, 90° = East, 180° = South, 270° = West.
 */
export function computeSphericalBearingDeg(
  lat1Deg: number,
  lon1Deg: number,
  lat2Deg: number,
  lon2Deg: number,
): number {
  const phi1 = lat1Deg * DEG2RAD;
  const phi2 = lat2Deg * DEG2RAD;
  const dLam = (lon2Deg - lon1Deg) * DEG2RAD;

  const y = Math.sin(dLam) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLam);
  let deg = Math.atan2(y, x) * RAD2DEG;
  if (deg < 0) deg += 360;
  return deg;
}

export function bearingToChineseCompass(deg: number): string {
  const norm = ((deg % 360) + 360) % 360;
  if (norm < 22.5 || norm >= 337.5) return '正北方向';
  if (norm < 67.5) return '东北方向';
  if (norm < 112.5) return '正东方向';
  if (norm < 157.5) return '东南方向';
  if (norm < 202.5) return '正南方向';
  if (norm < 247.5) return '西南方向';
  if (norm < 292.5) return '正西方向';
  return '西北方向';
}

export function createTreasureHuntSample(
  playerLatDeg: number,
  playerLonDeg: number,
  foundIds: ReadonlyArray<string>,
  seedNonce = Date.now(),
): ActiveTreasureHunt {
  const unfound = TREASURE_RELIC_CATALOG.filter(
    (r) => !foundIds.includes(r.id),
  );
  const pool = unfound.length > 0 ? unfound : TREASURE_RELIC_CATALOG;
  const relic = pool[Math.abs(seedNonce) % pool.length];

  // Place treasure 35°..110° away along a pseudo-random azimuth so exploration is fun!
  const az = ((seedNonce * 137.5) % 360) * DEG2RAD;
  const deltaLat = Math.cos(az) * 42;
  const deltaLon = Math.sin(az) * 68;
  const targetLatDeg = Math.max(-72, Math.min(72, playerLatDeg + deltaLat));
  let targetLonDeg = ((playerLonDeg + deltaLon + 180) % 360 + 360) % 360 - 180;
  if (targetLonDeg <= -180) targetLonDeg += 360;

  return {
    relic,
    targetLatDeg,
    targetLonDeg,
    placedAt: Date.now(),
  };
}

export function formatTimerMmSs(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function speakStoryChinese(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = 0.94;
    utter.pitch = 1.08;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

export function stopStorySpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis stop failure
  }
}

export function playCompanionChime(
  kind: 'treasure' | 'badge' | 'quiz' | 'rest',
  muted: boolean,
): void {
  if (muted || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const notes =
      kind === 'treasure'
        ? [523.25, 659.25, 783.99, 1046.5]
        : kind === 'badge'
          ? [587.33, 739.99, 880, 1174.66]
          : kind === 'quiz'
            ? [523.25, 659.25, 783.99]
            : [440, 523.25, 659.25];
    const now = ctx.currentTime;
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.085);
      gain.gain.setValueAtTime(0.0001, now + i * 0.085);
      gain.gain.exponentialRampToValueAtTime(0.09, now + i * 0.085 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.085 + 0.28);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + i * 0.085);
      osc.stop(now + i * 0.085 + 0.3);
    });
    window.setTimeout(() => {
      void ctx.close().catch(() => {});
    }, 1200);
  } catch {
    // Ignore blocked WebAudio autoplay errors cleanly
  }
}
