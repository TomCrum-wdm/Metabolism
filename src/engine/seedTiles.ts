import {
  DEFAULT_SEED_CONFIG,
  PLANET_PRESETS,
  PlanetSeedConfig,
} from './voxelPlanet';

const TILES_STORAGE_KEY = 'terrasphere_seed_tiles_v2';
const LEGACY_TILES_STORAGE_KEY = 'terrasphere_seed_tiles_v1';

export const TILE_ACCENT_PALETTE = [
  '#38bdf8',
  '#34d399',
  '#f59e0b',
  '#a855f7',
  '#22d3ee',
  '#fb7185',
] as const;

export type DesktopTileKind =
  | 'planet'
  | 'dice'
  | 'scale_gravity'
  | 'theme_loco'
  | 'companion'
  | 'gpu_quality'
  | 'thermal_hydro'
  | 'ts3_codec'
  | 'saves_clock'
  | 'pwa_update'
  | 'new_tab';

export interface PlanetTileItem {
  id: string;
  kind?: DesktopTileKind;
  title: string;
  notes: string;
  accent: string;
  colSpan?: number;
  rowSpan?: number;
  builtIn?: boolean;
  pinned?: boolean;
  config: PlanetSeedConfig;
  updatedAt: number;
}

export interface TilePlanetPreview {
  landColor: string;
  ridgeColor: string;
  oceanColor: string;
  atmoColor: string;
  crystalGlow: string;
  waterOpacity: number;
  iceOpacity: number;
  craters: Array<{ cx: number; cy: number; r: number }>;
  continentShiftX: number;
  continentShiftY: number;
}

export interface TileSpanPreset {
  id: string;
  label: string;
  colSpan: number;
  rowSpan: number;
}

export const TILE_SPAN_PRESETS: ReadonlyArray<TileSpanPreset> = [
  { id: '1x1', label: '1×1 小方', colSpan: 1, rowSpan: 1 },
  { id: '2x1', label: '2×1 横条', colSpan: 2, rowSpan: 1 },
  { id: '2x2', label: '2×2 标准', colSpan: 2, rowSpan: 2 },
  { id: '3x2', label: '3×2 中宽', colSpan: 3, rowSpan: 2 },
  { id: '4x2', label: '4×2 宽贴', colSpan: 4, rowSpan: 2 },
];

export const FEATURE_TILE_TEMPLATES: ReadonlyArray<{
  kind: Exclude<DesktopTileKind, 'planet'>;
  title: string;
  notes: string;
  accent: string;
  colSpan: number;
  rowSpan: number;
}> = [
  {
    kind: 'dice',
    title: '随机造星骰子',
    notes: '点击摇出新星球种子并直接启程',
    accent: '#22d3ee',
    colSpan: 2,
    rowSpan: 2,
  },
  {
    kind: 'saves_clock',
    title: '星历时钟 · 存档',
    notes: '本地存档状态与一键续玩入口',
    accent: '#34d399',
    colSpan: 2,
    rowSpan: 2,
  },
  {
    kind: 'scale_gravity',
    title: '尺度与引力实验',
    notes: '10⁻⁷× 至 10⁶× 比例与多星球重力',
    accent: '#38bdf8',
    colSpan: 3,
    rowSpan: 2,
  },
  {
    kind: 'theme_loco',
    title: 'Spore · 三态机动',
    notes: '切换桌面主题与飞行/步行控制',
    accent: '#a855f7',
    colSpan: 2,
    rowSpan: 2,
  },
  {
    kind: 'thermal_hydro',
    title: '热力学 · 水圈调谐',
    notes: '调节初始海洋倍率与体素精度',
    accent: '#f59e0b',
    colSpan: 3,
    rowSpan: 2,
  },
  {
    kind: 'companion',
    title: '亲子陪娃探索舱',
    notes: '护眼锁、防破坏与绘本探索入口',
    accent: '#fb7185',
    colSpan: 2,
    rowSpan: 1,
  },
  {
    kind: 'gpu_quality',
    title: 'WebGPU 显卡画质',
    notes: '查看图形后端并预设光追画质',
    accent: '#34d399',
    colSpan: 2,
    rowSpan: 1,
  },
  {
    kind: 'ts3_codec',
    title: 'TS3 编码破译机',
    notes: '导入/复制复合行星种子字符串',
    accent: '#38bdf8',
    colSpan: 2,
    rowSpan: 1,
  },
  {
    kind: 'pwa_update',
    title: 'PWA · 版本检查',
    notes: '离线安装与手动检测新版更新',
    accent: '#22d3ee',
    colSpan: 2,
    rowSpan: 1,
  },
  {
    kind: 'new_tab',
    title: '新标签页直开',
    notes: '在独立标签页直接载入选中星球',
    accent: '#94a3b8',
    colSpan: 1,
    rowSpan: 1,
  },
];

const PRESET_ACCENTS: Record<string, string> = {
  terran: '#34d399',
  titan: '#f59e0b',
  asteroid: '#a855f7',
  cryo: '#38bdf8',
  pangaea_epic: '#fb7185',
};

export function clampTileSpan(
  colSpan: number,
  rowSpan: number,
  maxCols = 4,
): { colSpan: number; rowSpan: number } {
  const safeMaxC = Math.max(1, Math.min(4, Math.round(maxCols)));
  const c = Number.isFinite(colSpan) ? Math.max(1, Math.min(safeMaxC, Math.round(colSpan))) : 2;
  const r = Number.isFinite(rowSpan) ? Math.max(1, Math.min(3, Math.round(rowSpan))) : 2;
  return { colSpan: c, rowSpan: r };
}

export function cycleTileSizeSpan(
  colSpan: number,
  rowSpan: number,
  maxCols = 4,
): { colSpan: number; rowSpan: number } {
  const valid = TILE_SPAN_PRESETS.filter((p) => p.colSpan <= maxCols);
  const idx = valid.findIndex(
    (p) => p.colSpan === colSpan && p.rowSpan === rowSpan,
  );
  const next = valid[(idx + 1) % valid.length] ?? valid[0];
  return { colSpan: next.colSpan, rowSpan: next.rowSpan };
}

export function reorderDesktopTiles<T extends { id: string }>(
  tiles: ReadonlyArray<T>,
  dragId: string,
  overId: string,
): T[] {
  if (dragId === overId) return [...tiles];
  const fromIdx = tiles.findIndex((t) => t.id === dragId);
  const toIdx = tiles.findIndex((t) => t.id === overId);
  if (fromIdx === -1 || toIdx === -1) return [...tiles];
  const next = [...tiles];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  return next;
}

/**
 * Computes fixed-cell Windows Metro grid geometry so tiles maintain compact bounded widths
 * (never stretching 1 giant card across a wide landscape viewport) while fitting nicely on mobile.
 */
export function computeTileBoardColumns(
  containerWidthPx: number,
  desiredUnitPx: number,
  gapPx = 8,
): { unitPx: number; cols: number } {
  const w = Math.max(240, Math.round(containerWidthPx));
  const clampedUnit = Math.max(64, Math.min(116, Math.round(desiredUnitPx)));
  // On narrow viewports, ensure at least 4 base units fit per row so 2x2 tiles can sit 2-up
  const maxUnitForFourCols = Math.floor((w - 3 * gapPx) / 4);
  const effectiveUnit = Math.max(58, Math.min(clampedUnit, maxUnitForFourCols));
  const cols = Math.max(4, Math.floor((w + gapPx) / (effectiveUnit + gapPx)));
  return { unitPx: effectiveUnit, cols };
}

export function createStarterTiles(): PlanetTileItem[] {
  const now = Date.now();
  const planetTiles: PlanetTileItem[] = PLANET_PRESETS.map((p, idx) => ({
    id: `preset_${p.id}`,
    kind: 'planet',
    title: p.label,
    notes: p.desc,
    accent: PRESET_ACCENTS[p.id] ?? TILE_ACCENT_PALETTE[idx % TILE_ACCENT_PALETTE.length],
    colSpan: 2,
    rowSpan: 2,
    builtIn: true,
    pinned: idx === 0,
    config: { ...p.config },
    updatedAt: now - idx * 1000,
  }));

  const featureTiles: PlanetTileItem[] = FEATURE_TILE_TEMPLATES.map((tpl, idx) => ({
    id: `feature_${tpl.kind}`,
    kind: tpl.kind,
    title: tpl.title,
    notes: tpl.notes,
    accent: tpl.accent,
    colSpan: tpl.colSpan,
    rowSpan: tpl.rowSpan,
    builtIn: true,
    pinned: idx < 2,
    config: { ...DEFAULT_SEED_CONFIG },
    updatedAt: now - (planetTiles.length + idx) * 1000,
  }));

  // Interleave starter planets and interactive live tiles like Windows Start desktop
  const arranged: PlanetTileItem[] = [];
  if (planetTiles[0]) arranged.push(planetTiles[0]);
  if (featureTiles[0]) arranged.push(featureTiles[0]); // dice 2x2
  if (featureTiles[2]) arranged.push(featureTiles[2]); // scale_gravity 3x2
  if (planetTiles[1]) arranged.push(planetTiles[1]);
  if (featureTiles[1]) arranged.push(featureTiles[1]); // saves_clock 2x2
  if (featureTiles[3]) arranged.push(featureTiles[3]); // theme_loco 2x2
  if (planetTiles[2]) arranged.push(planetTiles[2]);
  if (featureTiles[4]) arranged.push(featureTiles[4]); // thermal_hydro 3x2
  if (planetTiles[3]) arranged.push(planetTiles[3]);
  if (featureTiles[5]) arranged.push(featureTiles[5]); // companion 2x1
  if (featureTiles[6]) arranged.push(featureTiles[6]); // gpu_quality 2x1
  if (planetTiles[4]) arranged.push(planetTiles[4]);
  for (let i = 7; i < featureTiles.length; i++) {
    arranged.push(featureTiles[i]);
  }
  return arranged;
}

export function createFeatureTile(
  kind: Exclude<DesktopTileKind, 'planet'>,
): PlanetTileItem {
  const tpl =
    FEATURE_TILE_TEMPLATES.find((t) => t.kind === kind) ?? FEATURE_TILE_TEMPLATES[0];
  return {
    id: `feature_${kind}_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    kind: tpl.kind,
    title: tpl.title,
    notes: tpl.notes,
    accent: tpl.accent,
    colSpan: tpl.colSpan,
    rowSpan: tpl.rowSpan,
    builtIn: false,
    pinned: false,
    config: { ...DEFAULT_SEED_CONFIG },
    updatedAt: Date.now(),
  };
}

export function loadSeedTiles(): PlanetTileItem[] {
  try {
    if (typeof localStorage === 'undefined') return createStarterTiles();
    const rawV2 = localStorage.getItem(TILES_STORAGE_KEY);
    const rawLegacy = rawV2 ? null : localStorage.getItem(LEGACY_TILES_STORAGE_KEY);
    const raw = rawV2 ?? rawLegacy;
    if (!raw) return createStarterTiles();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return createStarterTiles();
    }
    const valid = parsed
      .filter(
        (item): item is PlanetTileItem =>
          Boolean(item) &&
          typeof item.id === 'string' &&
          typeof item.title === 'string' &&
          Boolean(item.config) &&
          typeof item.config.seed === 'number',
      )
      .map((item, idx) => {
        const span = clampTileSpan(item.colSpan ?? 2, item.rowSpan ?? 2);
        return {
          id: item.id,
          kind: item.kind ?? 'planet',
          title: item.title || `磁贴 ${idx + 1}`,
          notes: typeof item.notes === 'string' ? item.notes : '',
          accent:
            typeof item.accent === 'string'
              ? item.accent
              : TILE_ACCENT_PALETTE[idx % TILE_ACCENT_PALETTE.length],
          colSpan: span.colSpan,
          rowSpan: span.rowSpan,
          builtIn: Boolean(item.builtIn),
          pinned: Boolean(item.pinned),
          config: { ...DEFAULT_SEED_CONFIG, ...item.config },
          updatedAt: typeof item.updatedAt === 'number' ? item.updatedAt : Date.now(),
        };
      });
    if (valid.length === 0) return createStarterTiles();
    if (rawLegacy && !valid.some((t) => (t.kind ?? 'planet') !== 'planet')) {
      const featureStarters = FEATURE_TILE_TEMPLATES.map((tpl, idx) => ({
        id: `feature_${tpl.kind}`,
        kind: tpl.kind as DesktopTileKind,
        title: tpl.title,
        notes: tpl.notes,
        accent: tpl.accent,
        colSpan: tpl.colSpan,
        rowSpan: tpl.rowSpan,
        builtIn: true,
        pinned: idx < 2,
        config: { ...DEFAULT_SEED_CONFIG },
        updatedAt: Date.now() - idx * 500,
      }));
      return [...valid, ...featureStarters];
    }
    return valid;
  } catch {
    return createStarterTiles();
  }
}

export function saveSeedTiles(tiles: PlanetTileItem[]): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TILES_STORAGE_KEY, JSON.stringify(tiles));
  } catch {
    // Ignore storage quota issues
  }
}

export function resetStarterTiles(): PlanetTileItem[] {
  const starter = createStarterTiles();
  saveSeedTiles(starter);
  return starter;
}

export function createCustomSeedTile(
  baseConfig?: Partial<PlanetSeedConfig>,
  title?: string,
  notes?: string,
  accent?: string,
  colSpan = 2,
  rowSpan = 2,
): PlanetTileItem {
  const randomSeed = Math.floor(100000 + Math.random() * 899999);
  const cfg: PlanetSeedConfig = {
    ...DEFAULT_SEED_CONFIG,
    ...baseConfig,
    seed: baseConfig?.seed ?? randomSeed,
  };
  const paletteIdx = cfg.seed % TILE_ACCENT_PALETTE.length;
  const clamped = clampTileSpan(colSpan, rowSpan);
  return {
    id: `tile_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    kind: 'planet',
    title: title ?? `自定义星球 #${cfg.seed}`,
    notes: notes ?? `R=${cfg.radius}m · 分辨率 ${cfg.voxelRadius} 块 · 水体 ${Math.round(cfg.waterFill * 100)}%`,
    accent: accent ?? TILE_ACCENT_PALETTE[paletteIdx],
    colSpan: clamped.colSpan,
    rowSpan: clamped.rowSpan,
    builtIn: false,
    pinned: false,
    config: cfg,
    updatedAt: Date.now(),
  };
}

export function computeTilePlanetPreview(cfg: PlanetSeedConfig): TilePlanetPreview {
  let rng = (Math.max(1, Math.floor(Math.abs(cfg.seed))) ^ 0x6d2b79f5) >>> 0;
  const rand = () => {
    rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
    return rng / 4294967296;
  };

  const hueShift = rand();
  const landColor =
    cfg.crystalRichness > 0.72
      ? '#475569'
      : cfg.waterFill < 0.35
        ? '#a16207'
        : hueShift > 0.55
          ? '#2f855a'
          : '#3b8c66';
  const ridgeColor =
    cfg.crystalRichness > 0.72
      ? '#67e8f9'
      : cfg.ridgeAmp > 2.7
        ? '#94a3b8'
        : '#64748b';
  const oceanColor = cfg.waterFill > 1.2 ? '#0284c7' : '#0ea5e9';
  const atmoColor =
    cfg.crystalRichness > 0.72
      ? '#38bdf8'
      : cfg.waterFill < 0.35
        ? '#f59e0b'
        : '#38bdf8';
  const crystalGlow = cfg.crystalRichness > 0.65 ? '#22d3ee' : '#34d399';

  const craterDrawCount = Math.min(6, Math.max(0, Math.round(cfg.craterCount)));
  const craters: Array<{ cx: number; cy: number; r: number }> = [];
  for (let i = 0; i < craterDrawCount; i++) {
    craters.push({
      cx: 18 + rand() * 28,
      cy: 16 + rand() * 32,
      r: 2.2 + rand() * 3.8,
    });
  }

  return {
    landColor,
    ridgeColor,
    oceanColor,
    atmoColor,
    crystalGlow,
    waterOpacity: Math.min(0.85, Math.max(0, cfg.waterFill * 0.42)),
    iceOpacity: cfg.crystalRichness > 0.65 ? 0.65 : 0.38,
    craters,
    continentShiftX: (rand() - 0.5) * 14,
    continentShiftY: (rand() - 0.5) * 10,
  };
}

export type TitleSubmenuId = 'worlds' | 'settings' | 'browser' | 'help';

export type MainLauncherTileId =
  | 'worlds'
  | 'settings'
  | 'browser'
  | 'help'
  | 'fullscreen';

export interface MainLauncherTileSpec {
  id: MainLauncherTileId;
  indexNum: string;
  title: string;
  subtitle: string;
  submenu?: TitleSubmenuId;
}

export const MAIN_LAUNCHER_TILE_SPECS: ReadonlyArray<MainLauncherTileSpec> = [
  {
    id: 'worlds',
    indexNum: '01',
    title: '星球存档 · 开始游戏',
    subtitle: '进入星系预设库、自定义种子工坊与本地持久化存档',
    submenu: 'worlds',
  },
  {
    id: 'settings',
    indexNum: '02',
    title: '系统设置',
    subtitle: '力学尺度、渲染画质、坐标系与工作台全局标定',
    submenu: 'settings',
  },
  {
    id: 'browser',
    indexNum: '03',
    title: '浏览器专项适配',
    subtitle: '防缩放误触、流体径向菜单、PWA 安装与版本检测',
    submenu: 'browser',
  },
  {
    id: 'help',
    indexNum: '04',
    title: '系统帮助',
    subtitle: '键鼠触控操控、三种相机模式、工具与快捷键指南',
    submenu: 'help',
  },
  {
    id: 'fullscreen',
    indexNum: '05',
    title: '全屏显示',
    subtitle: '切换浏览器原生或强制沉浸全屏视口',
  },
];

export type StartColorBlockId =
  | 'worlds'
  | 'scale_gravity'
  | 'hydro_voxel'
  | 'layout_camera'
  | 'quality_render'
  | 'codec_companion'
  | 'settings'
  | 'browser'
  | 'help'
  | 'fullscreen_pwa';

export interface StartColorBlockTheme {
  id: StartColorBlockId;
  indexNum: string;
  label: string;
  accentHex: string;
  surfaceClass: string;
  titleClass: string;
  indexClass: string;
  lightSurfaceClass: string;
  lightTitleClass: string;
  lightIndexClass: string;
}

export const START_COLOR_BLOCK_THEMES: ReadonlyArray<StartColorBlockTheme> = [
  {
    id: 'worlds',
    indexNum: '01',
    label: '星球存档 · 立即启程',
    accentHex: '#0284c7',
    surfaceClass:
      'border-sky-400/70 bg-gradient-to-br from-[#0b2a4a] via-[#0a1d38] to-[#081529] hover:border-sky-300',
    titleClass: 'text-sky-50',
    indexClass: 'text-sky-300',
    lightSurfaceClass:
      'border-sky-600/65 bg-gradient-to-br from-sky-100 via-sky-50 to-white hover:border-sky-700',
    lightTitleClass: 'text-sky-950',
    lightIndexClass: 'text-sky-700',
  },
  {
    id: 'scale_gravity',
    indexNum: '02',
    label: '尺度 · 引力 · 星体半径',
    accentHex: '#06b6d4',
    surfaceClass:
      'border-cyan-400/65 bg-gradient-to-br from-[#08303b] via-[#09232c] to-[#071920] hover:border-cyan-300',
    titleClass: 'text-cyan-50',
    indexClass: 'text-cyan-300',
    lightSurfaceClass:
      'border-cyan-600/65 bg-gradient-to-br from-cyan-100 via-cyan-50 to-white hover:border-cyan-700',
    lightTitleClass: 'text-cyan-950',
    lightIndexClass: 'text-cyan-700',
  },
  {
    id: 'hydro_voxel',
    indexNum: '03',
    label: '水圈 · 体素分辨率 · 地貌',
    accentHex: '#d97706',
    surfaceClass:
      'border-amber-400/65 bg-gradient-to-br from-[#3a2508] via-[#281908] to-[#1a1106] hover:border-amber-300',
    titleClass: 'text-amber-50',
    indexClass: 'text-amber-300',
    lightSurfaceClass:
      'border-amber-600/65 bg-gradient-to-br from-amber-100 via-amber-50 to-white hover:border-amber-700',
    lightTitleClass: 'text-amber-950',
    lightIndexClass: 'text-amber-800',
  },
  {
    id: 'layout_camera',
    indexNum: '04',
    label: '界面布局 · 机动 · 镜头',
    accentHex: '#8b5cf6',
    surfaceClass:
      'border-violet-400/65 bg-gradient-to-br from-[#29174a] via-[#1d1137] to-[#130c26] hover:border-violet-300',
    titleClass: 'text-violet-50',
    indexClass: 'text-violet-300',
    lightSurfaceClass:
      'border-violet-600/65 bg-gradient-to-br from-violet-100 via-violet-50 to-white hover:border-violet-700',
    lightTitleClass: 'text-violet-950',
    lightIndexClass: 'text-violet-700',
  },
  {
    id: 'quality_render',
    indexNum: '05',
    label: '渲染管线 · 网格算法 · 画质',
    accentHex: '#10b981',
    surfaceClass:
      'border-emerald-400/65 bg-gradient-to-br from-[#093427] via-[#08241c] to-[#061813] hover:border-emerald-300',
    titleClass: 'text-emerald-50',
    indexClass: 'text-emerald-300',
    lightSurfaceClass:
      'border-emerald-600/65 bg-gradient-to-br from-emerald-100 via-emerald-50 to-white hover:border-emerald-700',
    lightTitleClass: 'text-emerald-950',
    lightIndexClass: 'text-emerald-700',
  },
  {
    id: 'codec_companion',
    indexNum: '06',
    label: 'TS3 编码 · 快速存档 · 陪娃',
    accentHex: '#e11d48',
    surfaceClass:
      'border-rose-400/65 bg-gradient-to-br from-[#3f1123] via-[#2b0c19] to-[#1d0811] hover:border-rose-300',
    titleClass: 'text-rose-50',
    indexClass: 'text-rose-300',
    lightSurfaceClass:
      'border-rose-600/65 bg-gradient-to-br from-rose-100 via-rose-50 to-white hover:border-rose-700',
    lightTitleClass: 'text-rose-950',
    lightIndexClass: 'text-rose-700',
  },
  {
    id: 'settings',
    indexNum: '07',
    label: '全局系统设置',
    accentHex: '#6366f1',
    surfaceClass:
      'border-indigo-400/65 bg-gradient-to-br from-[#1b2152] via-[#13183d] to-[#0d112b] hover:border-indigo-300',
    titleClass: 'text-indigo-50',
    indexClass: 'text-indigo-300',
    lightSurfaceClass:
      'border-indigo-600/65 bg-gradient-to-br from-indigo-100 via-indigo-50 to-white hover:border-indigo-700',
    lightTitleClass: 'text-indigo-950',
    lightIndexClass: 'text-indigo-700',
  },
  {
    id: 'browser',
    indexNum: '08',
    label: '浏览器专项防护',
    accentHex: '#d946ef',
    surfaceClass:
      'border-fuchsia-400/65 bg-gradient-to-br from-[#381347] via-[#260e31] to-[#190922] hover:border-fuchsia-300',
    titleClass: 'text-fuchsia-50',
    indexClass: 'text-fuchsia-300',
    lightSurfaceClass:
      'border-fuchsia-600/65 bg-gradient-to-br from-fuchsia-100 via-fuchsia-50 to-white hover:border-fuchsia-700',
    lightTitleClass: 'text-fuchsia-950',
    lightIndexClass: 'text-fuchsia-700',
  },
  {
    id: 'help',
    indexNum: '09',
    label: '系统帮助与指南',
    accentHex: '#ea580c',
    surfaceClass:
      'border-orange-400/65 bg-gradient-to-br from-[#3d1d09] via-[#291407] to-[#1b0d05] hover:border-orange-300',
    titleClass: 'text-orange-50',
    indexClass: 'text-orange-300',
    lightSurfaceClass:
      'border-orange-600/65 bg-gradient-to-br from-orange-100 via-orange-50 to-white hover:border-orange-700',
    lightTitleClass: 'text-orange-950',
    lightIndexClass: 'text-orange-700',
  },
  {
    id: 'fullscreen_pwa',
    indexNum: '10',
    label: '全屏显示 · 版本与 PWA',
    accentHex: '#14b8a6',
    surfaceClass:
      'border-teal-400/70 bg-gradient-to-br from-[#093634] via-[#082424] to-[#061818] hover:border-teal-300',
    titleClass: 'text-teal-50',
    indexClass: 'text-teal-300',
    lightSurfaceClass:
      'border-teal-600/65 bg-gradient-to-br from-teal-100 via-teal-50 to-white hover:border-teal-700',
    lightTitleClass: 'text-teal-950',
    lightIndexClass: 'text-teal-700',
  },
];

export type TitleStartDensityMode =
  | 'chronometer_wide'
  | 'minimal'
  | 'dense'
  | 'orbital_glass'
  | 'swiss_editorial'
  | 'arcade_voxel'
  | 'biolab_console'
  | 'macos_dock'
  | 'constructivism'
  | 'scifi_command'
  | 'spore_galaxy'
  | 'planetary_atlas'
  | 'astronomical_codex';

export type TitleAppearanceMode = 'light' | 'dark';

export const DEFAULT_TITLE_APPEARANCE_MODE: TitleAppearanceMode = 'dark';
const TITLE_APPEARANCE_STORAGE_KEY = 'metabolism_title_appearance_mode_v1';

export function loadTitleAppearanceMode(): TitleAppearanceMode {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_TITLE_APPEARANCE_MODE;
    const raw = localStorage.getItem(TITLE_APPEARANCE_STORAGE_KEY);
    return raw === 'light' || raw === 'dark' ? raw : DEFAULT_TITLE_APPEARANCE_MODE;
  } catch {
    return DEFAULT_TITLE_APPEARANCE_MODE;
  }
}

export function saveTitleAppearanceMode(mode: TitleAppearanceMode): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TITLE_APPEARANCE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
}

export interface TitleUiStyleSpec {
  id: TitleStartDensityMode;
  label: string;
  shortLabel: string;
  desc: string;
  accentHex: string;
}

export const TITLE_UI_STYLE_SPECS: ReadonlyArray<TitleUiStyleSpec> = [
  {
    id: 'chronometer_wide',
    label: '天文台精密宽屏',
    shortLabel: '天文台宽屏',
    desc: '瑞士钟表与天文台星图仪宽幅分栏，黄铜发丝刻度与横向标本序列',
    accentHex: '#c8a96e',
  },
  {
    id: 'minimal',
    label: '极简色块',
    shortLabel: '极简磁贴',
    desc: '5 张高对比撞色架构磁贴，支持白天/黑夜切换',
    accentHex: '#38bdf8',
  },
  {
    id: 'dense',
    label: '全能控制台',
    shortLabel: '全能控制台',
    desc: '10 块工程参数控制台，直调种子/重力/水圈/画质',
    accentHex: '#8b5cf6',
  },
  {
    id: 'orbital_glass',
    label: '极光星环玻璃',
    shortLabel: '极光玻璃',
    desc: '半透磨砂星环视窗与悬浮极光微光卡组',
    accentHex: '#22d3ee',
  },
  {
    id: 'swiss_editorial',
    label: '瑞士包豪斯网格',
    shortLabel: '瑞士海报',
    desc: '严谨包豪斯网格字排与朱红/钴蓝几何色块',
    accentHex: '#dc2626',
  },
  {
    id: 'arcade_voxel',
    label: '像素卡带街机',
    shortLabel: '街机像素',
    desc: '硬朗直角投影与高饱和卡带按键阵列',
    accentHex: '#facc15',
  },
  {
    id: 'biolab_console',
    label: '生物耗散仪器台',
    shortLabel: '生物耗散',
    desc: '湿实验仪表矩阵、耗散通道读数与标定面板',
    accentHex: '#10b981',
  },
  {
    id: 'macos_dock',
    label: '空间视窗 + Dock',
    shortLabel: '桌面视窗',
    desc: '左侧导航栏主窗口配底部悬浮应用 Dock 启动坞',
    accentHex: '#6366f1',
  },
  {
    id: 'constructivism',
    label: '构成主义海报',
    shortLabel: '构成主义',
    desc: '构成主义朱红/赭石几何楔块、粗墨结构线与斜切版式',
    accentHex: '#b91c1c',
  },
  {
    id: 'scifi_command',
    label: '星舰科幻指令台',
    shortLabel: '科幻主义',
    desc: '切角全息战情框、扫描雷达圈与舰桥遥测矩阵',
    accentHex: '#06b6d4',
  },
  {
    id: 'spore_galaxy',
    label: '孢子旋臂银河',
    shortLabel: '银河系',
    desc: '高精多旋臂交互银河星图，可浏览恒星系与航线跃迁',
    accentHex: '#e879f9',
  },
  {
    id: 'planetary_atlas',
    label: '行星剖面仪轨',
    shortLabel: '星球仪轨',
    desc: '巨幅行星天体中心舞台、圈层剖面条与实时参数微调',
    accentHex: '#3b82f6',
  },
  {
    id: 'astronomical_codex',
    label: '铜版炼金星盘',
    shortLabel: '铜版星盘',
    desc: '金箔刻线星盘、铜绿分度环与古典天文手稿',
    accentHex: '#d97706',
  },
];

export const NEW_FIVE_UI_STYLE_IDS: ReadonlyArray<TitleStartDensityMode> = [
  'orbital_glass',
  'swiss_editorial',
  'arcade_voxel',
  'biolab_console',
  'macos_dock',
];

export const COSMIC_FIVE_UI_STYLE_IDS: ReadonlyArray<TitleStartDensityMode> = [
  'constructivism',
  'scifi_command',
  'spore_galaxy',
  'planetary_atlas',
  'astronomical_codex',
];

export const DEFAULT_TITLE_DENSITY_MODE: TitleStartDensityMode = 'chronometer_wide';
const TITLE_DENSITY_STORAGE_KEY = 'metabolism_title_density_mode_v1';
const TITLE_DENSITY_MIGRATION_KEY = 'metabolism_title_density_chronometer_v1';

const VALID_TITLE_DENSITY_SET = new Set<string>(
  TITLE_UI_STYLE_SPECS.map((s) => s.id),
);

export function loadTitleDensityMode(): TitleStartDensityMode {
  try {
    if (typeof localStorage === 'undefined') return DEFAULT_TITLE_DENSITY_MODE;
    if (!localStorage.getItem(TITLE_DENSITY_MIGRATION_KEY)) {
      localStorage.setItem(TITLE_DENSITY_MIGRATION_KEY, '1');
      localStorage.setItem(TITLE_DENSITY_STORAGE_KEY, DEFAULT_TITLE_DENSITY_MODE);
      return DEFAULT_TITLE_DENSITY_MODE;
    }
    const raw = localStorage.getItem(TITLE_DENSITY_STORAGE_KEY);
    return raw && VALID_TITLE_DENSITY_SET.has(raw)
      ? (raw as TitleStartDensityMode)
      : DEFAULT_TITLE_DENSITY_MODE;
  } catch {
    return DEFAULT_TITLE_DENSITY_MODE;
  }
}

export function saveTitleDensityMode(mode: TitleStartDensityMode): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(TITLE_DENSITY_MIGRATION_KEY, '1');
    localStorage.setItem(TITLE_DENSITY_STORAGE_KEY, mode);
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Ensures the main title launcher renders zero 3D/WebGPU/WebGL content until the user
 * explicitly launches or loads a world (or enters via direct URL autostart/slot launch).
 */
export function shouldBootTitle3DEngine(
  phase: 'title' | 'playing' | 'paused',
  explicitBootRequested: boolean,
  autostartOrSlotLaunch: boolean,
): boolean {
  return phase !== 'title' || explicitBootRequested || autostartOrSlotLaunch;
}

