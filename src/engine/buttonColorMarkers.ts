import type { CSSProperties } from 'react';
import { POINTER_CATEGORY_TAG_MAP, PointerPresetDef } from './pointerSystem';
import { getToolCategoryTags, PlanetToolDef, TOOL_CATEGORY_TAG_MAP } from './toolRegistry';

export type ButtonSemanticType =
  | 'destroy'
  | 'create'
  | 'play'
  | 'cosmos_scale'
  | 'planet_scale'
  | 'probe'
  | 'camera'
  | 'sim'
  | 'render'
  | 'material'
  | 'layout'
  | 'pointer'
  | 'history'
  | 'danger'
  | 'companion'
  | 'system';

export interface ButtonTypeColorSpec {
  readonly id: ButtonSemanticType;
  readonly label: string;
  readonly colorHex: string;
}

export const BUTTON_TYPE_COLORS: Record<ButtonSemanticType, ButtonTypeColorSpec> = {
  destroy: { id: 'destroy', label: '破坏爆破', colorHex: '#F43F5E' },
  create: { id: 'create', label: '创生增材', colorHex: '#10B981' },
  play: { id: 'play', label: '物理交互', colorHex: '#F59E0B' },
  cosmos_scale: { id: 'cosmos_scale', label: '星空轨道', colorHex: '#A855F7' },
  planet_scale: { id: 'planet_scale', label: '星球地形', colorHex: '#38BDF8' },
  probe: { id: 'probe', label: '测绘探测', colorHex: '#2DD4BF' },
  camera: { id: 'camera', label: '视角相机', colorHex: '#60A5FA' },
  sim: { id: 'sim', label: '模拟演化', colorHex: '#EAB308' },
  render: { id: 'render', label: '渲染着色', colorHex: '#C084FC' },
  material: { id: 'material', label: '材质流体', colorHex: '#FB923C' },
  layout: { id: 'layout', label: '布局导航', colorHex: '#0EA5E9' },
  pointer: { id: 'pointer', label: '指针调试', colorHex: '#EC4899' },
  history: { id: 'history', label: '历史确认', colorHex: '#22C55E' },
  danger: { id: 'danger', label: '重置删除', colorHex: '#EF4444' },
  companion: { id: 'companion', label: '亲子护眼', colorHex: '#FBBF24' },
  system: { id: 'system', label: '系统配置', colorHex: '#94A3B8' },
};

export type ConstructivistLegendId =
  | 'destroy'
  | 'create'
  | 'sim'
  | 'nav'
  | 'probe'
  | 'system';

export type ConstructivistGlyphKind =
  | 'triangle'
  | 'cross'
  | 'circle'
  | 'chevron'
  | 'reticle'
  | 'bars';

export interface ConstructivistLegendSpec {
  readonly id: ConstructivistLegendId;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
  readonly colorHex: string;
  readonly softBgHex: string;
  readonly glyph: ConstructivistGlyphKind;
}

export const CONSTRUCTIVIST_LEGENDS: ReadonlyArray<ConstructivistLegendSpec> = [
  {
    id: 'destroy',
    label: '破坏 / 危险',
    shortLabel: '破坏',
    desc: '挖掘切削、爆破轰击、天灾破坏与重置删除',
    colorHex: '#D63F2E',
    softBgHex: 'rgba(214, 63, 46, 0.18)',
    glyph: 'triangle',
  },
  {
    id: 'create',
    label: '创生 / 生态',
    shortLabel: '创生',
    desc: '体素增材、造山隆起、生态绿化与天体生成',
    colorHex: '#3E7A61',
    softBgHex: 'rgba(62, 122, 97, 0.20)',
    glyph: 'cross',
  },
  {
    id: 'sim',
    label: '模拟 / 导演',
    shortLabel: '模拟',
    desc: '物理交互、时间演化、大气热力与视频导演',
    colorHex: '#D99B26',
    softBgHex: 'rgba(217, 155, 38, 0.18)',
    glyph: 'circle',
  },
  {
    id: 'nav',
    label: '视图 / 导航',
    shortLabel: '导航',
    desc: '视角相机、轨道星空、焦点缩放与尺度移动',
    colorHex: '#3A6EA5',
    softBgHex: 'rgba(58, 110, 165, 0.20)',
    glyph: 'chevron',
  },
  {
    id: 'probe',
    label: '测绘 / 渲染',
    shortLabel: '测绘',
    desc: '探测取样、地形测绘、渲染着色与指针调试',
    colorHex: '#4C7E82',
    softBgHex: 'rgba(76, 126, 130, 0.20)',
    glyph: 'reticle',
  },
  {
    id: 'system',
    label: '系统 / 布局',
    shortLabel: '系统',
    desc: '面板布局、历史保存、地表材质与全局设置',
    colorHex: '#A68B6B',
    softBgHex: 'rgba(166, 139, 107, 0.18)',
    glyph: 'bars',
  },
];

export const CONSTRUCTIVIST_LEGEND_MAP: Record<ConstructivistLegendId, ConstructivistLegendSpec> = {
  destroy: CONSTRUCTIVIST_LEGENDS[0],
  create: CONSTRUCTIVIST_LEGENDS[1],
  sim: CONSTRUCTIVIST_LEGENDS[2],
  nav: CONSTRUCTIVIST_LEGENDS[3],
  probe: CONSTRUCTIVIST_LEGENDS[4],
  system: CONSTRUCTIVIST_LEGENDS[5],
};

export type GouacheShapeKind = 'shield' | 'leaf' | 'arch' | 'hex' | 'diamond' | 'cartouche';

export interface GouacheMorandiSpec {
  readonly id: ConstructivistLegendId;
  readonly shape: GouacheShapeKind;
  readonly shapeLabel: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly fillHex: string;
  readonly pastelHex: string;
  readonly darkHex: string;
  readonly inkHex: string;
  readonly strokeHex: string;
  readonly softBgCss: string;
}

/**
 * Mineral Gouache Lithograph Palette (Soft Vintage Morandi):
 * Each semantic family owns a distinct organic silhouette so players distinguish
 * tools by shape alone before reading color or text.
 */
export const GOUACHE_MORANDI_PALETTE: Record<ConstructivistLegendId, GouacheMorandiSpec> = {
  destroy: {
    id: 'destroy',
    shape: 'shield',
    shapeLabel: '盾形',
    label: '破坏 / 危险',
    shortLabel: '破坏',
    fillHex: '#C97A71',
    pastelHex: '#EED5D0',
    darkHex: '#59302C',
    inkHex: '#231311',
    strokeHex: '#EFE9DD',
    softBgCss: 'rgba(201, 122, 113, 0.22)',
  },
  create: {
    id: 'create',
    shape: 'leaf',
    shapeLabel: '叶形',
    label: '创生 / 生态',
    shortLabel: '创生',
    fillHex: '#7EA088',
    pastelHex: '#D9E6DA',
    darkHex: '#2F4536',
    inkHex: '#132117',
    strokeHex: '#EFE9DD',
    softBgCss: 'rgba(126, 160, 136, 0.22)',
  },
  sim: {
    id: 'sim',
    shape: 'arch',
    shapeLabel: '拱门形',
    label: '模拟 / 导演',
    shortLabel: '模拟',
    fillHex: '#C9A66B',
    pastelHex: '#EFE3CB',
    darkHex: '#544225',
    inkHex: '#22190C',
    strokeHex: '#EFE9DD',
    softBgCss: 'rgba(201, 166, 107, 0.22)',
  },
  nav: {
    id: 'nav',
    shape: 'hex',
    shapeLabel: '六边形',
    label: '视图 / 导航',
    shortLabel: '导航',
    fillHex: '#7493AE',
    pastelHex: '#D5E1EC',
    darkHex: '#2C3E4F',
    inkHex: '#121D28',
    strokeHex: '#EFE9DD',
    softBgCss: 'rgba(116, 147, 174, 0.22)',
  },
  probe: {
    id: 'probe',
    shape: 'diamond',
    shapeLabel: '菱形',
    label: '测绘 / 渲染',
    shortLabel: '测绘',
    fillHex: '#73A3A0',
    pastelHex: '#D6E7E5',
    darkHex: '#2A4544',
    inkHex: '#112120',
    strokeHex: '#EFE9DD',
    softBgCss: 'rgba(115, 163, 160, 0.22)',
  },
  system: {
    id: 'system',
    shape: 'cartouche',
    shapeLabel: '印章形',
    label: '系统 / 布局',
    shortLabel: '系统',
    fillHex: '#A68F9E',
    pastelHex: '#E8DDE4',
    darkHex: '#463942',
    inkHex: '#1E161B',
    strokeHex: '#EFE9DD',
    softBgCss: 'rgba(166, 143, 158, 0.22)',
  },
};

/**
 * Smooth organic silhouettes inside a 0..24 coordinate box (rendered inside a
 * 0..26 viewBox so the offset underprint plate never clips).
 */
export const GOUACHE_SHAPE_PATHS: Record<GouacheShapeKind, string> = {
  // Shield: rounded shoulders tapering to a warm heraldic point
  shield:
    'M12 1.2 C16.2 2.4 19.6 3.1 21.8 4.2 C22.1 10.6 20.6 17.5 12 22.8 C3.4 17.5 1.9 10.6 2.2 4.2 C4.4 3.1 7.8 2.4 12 1.2 Z',
  // Leaf: diagonal botanical blade with soft rounded opposite corners
  leaf:
    'M21.8 2.2 C22.6 11.4 19.6 19.2 11.2 21.6 C6.9 22.8 3.6 22.3 2.2 21.8 C1.4 12.6 4.4 4.8 12.8 2.4 C17.1 1.2 20.4 1.7 21.8 2.2 Z',
  // Arch: cathedral dome rising from a grounded flat stone sill
  arch:
    'M3 22.2 L3 11.4 C3 5.2 7 1.4 12 1.4 C17 1.4 21 5.2 21 11.4 L21 22.2 Q21 22.8 20.2 22.8 L3.8 22.8 Q3 22.8 3 22.2 Z',
  // Hexagon: flat-topped celestial prism with softly chamfered vertices
  hex:
    'M7.2 2.2 L16.8 2.2 C17.6 2.2 18.2 2.6 18.6 3.2 L22.6 10.8 C23 11.6 23 12.4 22.6 13.2 L18.6 20.8 C18.2 21.4 17.6 21.8 16.8 21.8 L7.2 21.8 C6.4 21.8 5.8 21.4 5.4 20.8 L1.4 13.2 C1 12.4 1 11.6 1.4 10.8 L5.4 3.2 C5.8 2.6 6.4 2.2 7.2 2.2 Z',
  // Diamond: soft-tipped mineral lozenge crystal
  diamond:
    'M12 1.3 Q13.1 1.3 13.8 2.1 L21.9 10.2 Q22.7 12 21.9 13.8 L13.8 21.9 Q12 22.7 10.2 21.9 L2.1 13.8 Q1.3 12 2.1 10.2 L10.2 2.1 Q10.9 1.3 12 1.3 Z',
  // Cartouche: double-curved stamp seal tablet
  cartouche:
    'M6.2 2.4 C9.6 1.3 14.4 1.3 17.8 2.4 C20.8 3.4 22.4 6.2 22.4 12 C22.4 17.8 20.8 20.6 17.8 21.6 C14.4 22.7 9.6 22.7 6.2 21.6 C3.2 20.6 1.6 17.8 1.6 12 C1.6 6.2 3.2 3.4 6.2 2.4 Z',
};

export function classifyToolIconToLegend(iconName: string): ConstructivistLegendId {
  switch (iconName) {
    case 'bomb':
    case 'radiation':
    case 'flame':
    case 'flame-kindling':
    case 'cloud-lightning':
    case 'zap':
    case 'radio':
    case 'scissors':
    case 'eraser':
    case 'disc3':
    case 'rocket':
    case 'bug':
      return 'destroy';
    case 'trees':
    case 'droplets':
    case 'snowflake':
    case 'boxes':
    case 'arrow-up-from-line':
    case 'mountain':
    case 'gem':
    case 'pickaxe':
    case 'sparkles':
    case 'paintbrush':
      return 'create';
    case 'sun':
    case 'wind':
    case 'waves':
    case 'activity':
    case 'minus':
      return 'sim';
    case 'orbit':
    case 'compass':
    case 'map-pin':
    case 'magnet':
      return 'nav';
    case 'pipette':
    case 'radar':
    case 'crosshair':
    case 'ruler':
    case 'layers':
      return 'probe';
    case 'wand':
    default:
      return 'system';
  }
}

export const BUTTON_TYPE_TO_CONSTRUCT_LEGEND: Record<ButtonSemanticType, ConstructivistLegendId> = {
  destroy: 'destroy',
  danger: 'destroy',
  create: 'create',
  planet_scale: 'create',
  play: 'sim',
  sim: 'sim',
  companion: 'sim',
  camera: 'nav',
  cosmos_scale: 'nav',
  probe: 'probe',
  render: 'probe',
  pointer: 'probe',
  layout: 'system',
  material: 'system',
  history: 'system',
  system: 'system',
};

const COLOR_TO_CONSTRUCT_LEGEND: Record<string, ConstructivistLegendId> = (() => {
  const map: Record<string, ConstructivistLegendId> = {};
  (Object.keys(BUTTON_TYPE_COLORS) as ButtonSemanticType[]).forEach((t) => {
    map[BUTTON_TYPE_COLORS[t].colorHex.toUpperCase()] = BUTTON_TYPE_TO_CONSTRUCT_LEGEND[t];
  });
  for (const leg of CONSTRUCTIVIST_LEGENDS) {
    map[leg.colorHex.toUpperCase()] = leg.id;
  }
  return map;
})();

export function mapSemanticTypesToConstructGroups(
  types: ReadonlyArray<ButtonSemanticType>,
): ConstructivistLegendId[] {
  const out: ConstructivistLegendId[] = [];
  for (const t of types) {
    const g = BUTTON_TYPE_TO_CONSTRUCT_LEGEND[t];
    if (g && !out.includes(g)) out.push(g);
  }
  return out.length > 0 ? out : ['system'];
}

export function mapColorsToConstructGroups(
  colors: ReadonlyArray<string>,
): ConstructivistLegendId[] {
  const out: ConstructivistLegendId[] = [];
  for (const c of colors) {
    const upper = typeof c === 'string' ? c.trim().toUpperCase() : '';
    const mapped = COLOR_TO_CONSTRUCT_LEGEND[upper];
    if (mapped && !out.includes(mapped)) out.push(mapped);
  }
  return out.length > 0 ? out : ['system'];
}

export function classifyConstructivistGroups(meta: ButtonMetaHint): ConstructivistLegendId[] {
  const id = (meta.testId ?? '').toLowerCase();
  const group = (meta.radialGroup ?? '').toLowerCase();
  const combined = `${id} ${group} ${meta.ariaLabel ?? ''} ${meta.title ?? ''} ${meta.text ?? ''}`.toLowerCase();
  const out: ConstructivistLegendId[] = [];
  const push = (g: ConstructivistLegendId) => {
    if (!out.includes(g)) out.push(g);
  };

  if (
    id.includes('delete') ||
    id.includes('clear') ||
    id.includes('reset') ||
    id.includes('destroy') ||
    /删除|重置|清空|爆破|炸弹|核爆|破坏|激光|电弧|陨石|黑洞|毁灭|关闭|取消|移除/.test(combined)
  ) {
    push('destroy');
  }
  if (
    id.includes('create') ||
    id.includes('sculpt') ||
    id.includes('bio') ||
    id.includes('forest') ||
    id.includes('tree') ||
    /创生|增材|造山|隆起|绿化|生态|植被|水滴|流体|雨|极冰|霜|晶矿|物种|堆叠/.test(combined)
  ) {
    push('create');
  }
  if (
    id.includes('sim-pause') ||
    id.includes('sim') ||
    id.includes('play') ||
    id.includes('epoch') ||
    id.includes('metabolism') ||
    id.includes('atmos') ||
    id.includes('director') ||
    id.includes('timeline') ||
    id.includes('companion') ||
    id.includes('kid') ||
    /物理|冻结|恢复|暂停|运行|演化|大气|热力|导演|录制|帧|日照|昼夜|陪娃|亲子|护眼|时间|倍速|步进/.test(combined)
  ) {
    push('sim');
  }
  if (
    group === 'camera' ||
    id.includes('camera') ||
    id.includes('orbit') ||
    id.includes('horizon') ||
    id.includes('zoom') ||
    id.includes('gravity') ||
    id.includes('cosmos') ||
    id.includes('galaxy') ||
    id.includes('triview') ||
    id.includes('focus') ||
    /相机|视角|环绕|极点|聚焦|平视|视口|三视图|复眼|fov|缩放|拉远|放大|引力|星系|轨道|行星|卫星|恒星|导航|行走|飞行/.test(combined)
  ) {
    push('nav');
  }
  if (
    group === 'render_style' ||
    group === 'overlay' ||
    id.includes('survey') ||
    id.includes('map') ||
    id.includes('coord') ||
    id.includes('observatory') ||
    id.includes('borehole') ||
    id.includes('render') ||
    id.includes('pointer') ||
    id.includes('debug') ||
    id.includes('pick') ||
    id.includes('cutaway') ||
    /测绘|经纬|坐标|地图|剖面|剖切|钻孔|产状|观测台|渲染|线框|着色|温度场|指针|调试|探针|性能|雷达|震波|取样/.test(combined)
  ) {
    push('probe');
  }
  if (
    id.includes('undo') ||
    id.includes('redo') ||
    id.includes('save') ||
    id.includes('seed') ||
    id.includes('system') ||
    id.includes('share') ||
    id.includes('fullscreen') ||
    id.includes('touch') ||
    id.includes('ui-layout') ||
    id.includes('studio') ||
    id.includes('rail') ||
    id.includes('menu') ||
    id.includes('tab') ||
    id.includes('material') ||
    id.includes('mesh') ||
    id.includes('search') ||
    id.includes('legend') ||
    /撤销|重做|保存|确定|应用|工作台|融合工坊|spore|菜单|布局|面板|工具栏|展开|折叠|收起|系统|设置|种子|存档|全屏|分享|材质|帮助|搜索|图谱|色标/.test(combined)
  ) {
    push('system');
  }
  if (out.length === 0) push('system');
  return out;
}

const VALID_LEGEND_IDS = new Set<string>(CONSTRUCTIVIST_LEGENDS.map((l) => l.id));
let activeLegendIds: ConstructivistLegendId[] = [];
let hoverLegendId: ConstructivistLegendId | null = null;
const legendListeners = new Set<() => void>();

function syncLegendDataset(): void {
  if (typeof document === 'undefined' || !document.documentElement) return;
  const el = document.documentElement;
  if (activeLegendIds.length > 0) {
    el.dataset.tsLegendActive = activeLegendIds.join(' ');
  } else {
    delete el.dataset.tsLegendActive;
  }
  if (hoverLegendId) {
    el.dataset.tsLegendHover = hoverLegendId;
  } else {
    delete el.dataset.tsLegendHover;
  }
  if (activeLegendIds.length > 0 || hoverLegendId) {
    el.dataset.tsLegendAny = 'true';
  } else {
    delete el.dataset.tsLegendAny;
  }
}

export function getActiveLegendIds(): ReadonlyArray<ConstructivistLegendId> {
  return activeLegendIds;
}

export function getHoverLegendId(): ConstructivistLegendId | null {
  return hoverLegendId;
}

export function setActiveLegendIds(ids: ReadonlyArray<string>): void {
  const next: ConstructivistLegendId[] = [];
  for (const id of ids) {
    if (VALID_LEGEND_IDS.has(id) && !next.includes(id as ConstructivistLegendId)) {
      next.push(id as ConstructivistLegendId);
    }
  }
  activeLegendIds = next;
  syncLegendDataset();
  legendListeners.forEach((fn) => fn());
}

export function toggleActiveLegendId(id: ConstructivistLegendId, multi = false): void {
  if (!VALID_LEGEND_IDS.has(id)) return;
  if (multi) {
    if (activeLegendIds.includes(id)) {
      activeLegendIds = activeLegendIds.filter((item) => item !== id);
    } else {
      activeLegendIds = [...activeLegendIds, id];
    }
  } else {
    if (activeLegendIds.length === 1 && activeLegendIds[0] === id) {
      activeLegendIds = [];
    } else {
      activeLegendIds = [id];
    }
  }
  syncLegendDataset();
  legendListeners.forEach((fn) => fn());
}

export function setHoverLegendId(id: ConstructivistLegendId | null): void {
  const next = id && VALID_LEGEND_IDS.has(id) ? id : null;
  if (hoverLegendId === next) return;
  hoverLegendId = next;
  syncLegendDataset();
  legendListeners.forEach((fn) => fn());
}

export function clearLegendHighlight(): void {
  if (activeLegendIds.length === 0 && hoverLegendId === null) return;
  activeLegendIds = [];
  hoverLegendId = null;
  syncLegendDataset();
  legendListeners.forEach((fn) => fn());
}

export function subscribeLegendHighlight(listener: () => void): () => void {
  legendListeners.add(listener);
  return () => {
    legendListeners.delete(listener);
  };
}

const DEFAULT_FALLBACK_CONTOUR = '#475569';

export function normalizeButtonMarkerColors(colors: ReadonlyArray<string>): string[] {
  const out: string[] = [];
  for (const raw of colors) {
    const trimmed = typeof raw === 'string' ? raw.trim() : '';
    if (!trimmed) continue;
    const upper = trimmed.toUpperCase();
    if (!out.some((existing) => existing.toUpperCase() === upper)) {
      out.push(trimmed);
    }
    if (out.length >= 6) break;
  }
  return out.length > 0 ? out : [DEFAULT_FALLBACK_CONTOUR];
}

/**
 * Converts 1..N semantic marker colors into a razor-sharp CSS border-image gradient:
 * - 1 color: solid perimeter contour
 * - 2 colors: crisp 135deg split (top+left = c1, right+bottom = c2)
 * - 3+ colors: stepped conic-gradient perimeter sectors with hard stops
 */
export function resolveButtonContourGradient(colors: ReadonlyArray<string>): string {
  const palette = normalizeButtonMarkerColors(colors);
  if (palette.length === 1) {
    return `linear-gradient(0deg, ${palette[0]}, ${palette[0]})`;
  }
  if (palette.length === 2) {
    return `linear-gradient(135deg, ${palette[0]} 0%, ${palette[0]} 50%, ${palette[1]} 50%, ${palette[1]} 100%)`;
  }
  const n = palette.length;
  const stops: string[] = [];
  for (let i = 0; i < n; i++) {
    const startDeg = ((i * 360) / n).toFixed(1).replace(/\.0$/, '');
    const endDeg = (((i + 1) * 360) / n).toFixed(1).replace(/\.0$/, '');
    stops.push(`${palette[i]} ${startDeg}deg ${endDeg}deg`);
  }
  return `conic-gradient(from -45deg, ${stops.join(', ')})`;
}

export function getToolButtonMarkerColors(tool: PlanetToolDef): string[] {
  const tags = getToolCategoryTags(tool);
  const tagColors = tags.map((tid) => TOOL_CATEGORY_TAG_MAP[tid].colorHex);
  return normalizeButtonMarkerColors([tool.attributes.colorHex, ...tagColors]);
}

export function getPointerButtonMarkerColors(preset: PointerPresetDef): string[] {
  const tagColors = preset.tags.map((tid) => POINTER_CATEGORY_TAG_MAP[tid]?.colorHex ?? preset.primaryColor);
  return normalizeButtonMarkerColors([preset.primaryColor, ...tagColors]);
}

export function typesToMarkerColors(types: ReadonlyArray<ButtonSemanticType>): string[] {
  return normalizeButtonMarkerColors(types.map((t) => BUTTON_TYPE_COLORS[t].colorHex));
}

export function buildExplicitButtonMarkerProps(colors: ReadonlyArray<string>): {
  'data-btn-explicit': 'true';
  'data-btn-marker-count': string;
  'data-btn-colors': string;
  'data-btn-construct-groups': string;
  'data-btn-construct-primary': ConstructivistLegendId;
  style: CSSProperties;
} {
  const palette = normalizeButtonMarkerColors(colors);
  const constructGroups = mapColorsToConstructGroups(palette);
  return {
    'data-btn-explicit': 'true',
    'data-btn-marker-count': String(palette.length),
    'data-btn-colors': palette.join(','),
    'data-btn-construct-groups': constructGroups.join(' '),
    'data-btn-construct-primary': constructGroups[0],
    style: {
      '--btn-contour-bg': resolveButtonContourGradient(palette),
      '--btn-primary-color': palette[0],
    } as CSSProperties,
  };
}

export interface ButtonMetaHint {
  testId?: string;
  radialGroup?: string;
  ariaLabel?: string;
  title?: string;
  text?: string;
}

export function classifyButtonMarkerColors(meta: ButtonMetaHint): string[] {
  const id = (meta.testId ?? '').toLowerCase();
  const group = (meta.radialGroup ?? '').toLowerCase();
  const combined = `${id} ${group} ${meta.ariaLabel ?? ''} ${meta.title ?? ''} ${meta.text ?? ''}`.toLowerCase();
  const picked: ButtonSemanticType[] = [];

  const pushType = (t: ButtonSemanticType) => {
    if (!picked.includes(t)) picked.push(t);
  };

  if (
    id.includes('delete') ||
    id.includes('clear') ||
    id.includes('reset') ||
    id.includes('close') ||
    /删除|重置|清空|退回|移除|destroy|nuke|laser|blast|strike/.test(combined)
  ) {
    pushType(/重置|清空|删除|关闭|取消/.test(combined) ? 'danger' : 'destroy');
  }

  if (
    group === 'render_style' ||
    group === 'overlay' ||
    id.includes('render') ||
    id.includes('blocky') ||
    id.includes('algorithm') ||
    id.includes('visuals') ||
    id.includes('overlay') ||
    /渲染|流体|方块|平滑|线框|棱边|着色|温度场|视觉|网格算法|ssfr|dda/.test(combined)
  ) {
    pushType('render');
  }

  if (
    group === 'camera' ||
    id.includes('camera') ||
    id.includes('orbit') ||
    id.includes('horizon') ||
    id.includes('zoom') ||
    id.includes('triview') ||
    id.includes('add-pane') ||
    id.includes('single-pane') ||
    id.includes('compound') ||
    /相机|视角|环绕|极点|聚焦|平视|视口|三视图|复眼|fov|缩放|拉远|放大/.test(combined)
  ) {
    pushType('camera');
  }

  if (
    id.includes('pointer') ||
    id.includes('debug') ||
    id.includes('pick') ||
    /指针|调试|webgpu|探针|性能/.test(combined)
  ) {
    pushType('pointer');
  }

  if (
    id.includes('gravity') ||
    id.includes('cosmos') ||
    id.includes('galaxy') ||
    /引力|星系|轨道|行星|卫星|恒星|拉格朗日|洛希/.test(combined)
  ) {
    pushType('cosmos_scale');
  }

  if (
    id.includes('survey') ||
    id.includes('map') ||
    id.includes('coord') ||
    id.includes('observatory') ||
    id.includes('borehole') ||
    /测绘|经纬|坐标|地图|剖面|钻孔|产状|观测台|控制点/.test(combined)
  ) {
    pushType('probe');
  }

  if (
    id.includes('sim-pause') ||
    id.includes('epoch') ||
    id.includes('metabolism') ||
    id.includes('atmos') ||
    id.includes('director') ||
    id.includes('timeline') ||
    /物理|冻结|恢复|演化|大气|热力|导演|录制|帧|日照|昼夜/.test(combined)
  ) {
    pushType('sim');
  }

  if (
    id.includes('material') ||
    id.includes('water') ||
    /材质|水体|岩|土|晶|冰|熔岩/.test(combined)
  ) {
    pushType('material');
  }

  if (
    id.includes('companion') ||
    id.includes('kid') ||
    /陪娃|亲子|护眼|勋章/.test(combined)
  ) {
    pushType('companion');
  }

  if (
    id.includes('undo') ||
    id.includes('redo') ||
    id.includes('save') ||
    /撤销|重做|保存|确定|应用|生成/.test(combined)
  ) {
    pushType('history');
  }

  if (
    id.includes('ui-layout') ||
    id.includes('studio') ||
    id.includes('rail') ||
    id.includes('sheet') ||
    id.includes('menu') ||
    id.includes('tab') ||
    id.includes('qf-') ||
    id.includes('layout-tab') ||
    id.includes('toggle') ||
    /工作台|融合工坊|spore|菜单|布局|面板|工具栏|展开|折叠|收起|分页|上页|下页|标签/.test(combined)
  ) {
    pushType('layout');
  }

  if (
    id.includes('seed') ||
    id.includes('system') ||
    id.includes('share') ||
    id.includes('fullscreen') ||
    id.includes('touch') ||
    /系统|设置|种子|存档|全屏|分享|触屏|静音|音量|帮助/.test(combined)
  ) {
    pushType('system');
  }

  if (picked.length === 0) {
    pushType('layout');
  }

  return typesToMarkerColors(picked.slice(0, 4));
}

function resolveButtonHasTextLabel(btn: HTMLButtonElement): boolean {
  if (typeof document === 'undefined' || typeof document.createTreeWalker !== 'function') {
    return (btn.textContent ?? '').trim().length > 0;
  }
  const walker = document.createTreeWalker(btn, NodeFilter.SHOW_TEXT);
  let node = walker.nextNode();
  while (node) {
    const txt = node.nodeValue?.trim();
    if (txt) {
      const parent = node.parentElement;
      if (!parent || !parent.closest('[data-btn-badge="true"]')) {
        return true;
      }
    }
    node = walker.nextNode();
  }
  return false;
}

export function classifyButtonShape(input: {
  explicitShape?: string;
  hasText: boolean;
  hasBlock?: boolean;
  className?: string;
  inRadialMenu?: boolean;
  radialGroup?: string;
  width?: number;
  height?: number;
}): 'square' | 'rect' | 'circle' | 'wheel' {
  const explicit = input.explicitShape;
  if (explicit === 'square' || explicit === 'rect' || explicit === 'circle' || explicit === 'wheel') {
    return explicit;
  }
  if (input.inRadialMenu) {
    return 'wheel';
  }
  const cls = input.className ?? '';
  if (/\brounded-full\b/.test(cls)) {
    return 'circle';
  }
  const w = input.width ?? 0;
  const h = input.height ?? 0;
  if (w > 0 && h > 0) {
    const ratio = w / h;
    if (ratio >= 1.24 || ratio <= 0.8) {
      return 'rect';
    }
    return 'square';
  }
  if (input.hasBlock || (input.hasText && !/\bflex-col\b/.test(cls))) {
    return 'rect';
  }
  return 'square';
}

export function classifyButtonAspect(
  width: number,
  height: number,
): 'wide' | 'tall' | 'square' {
  if (width > 0 && height > 0) {
    const ratio = width / height;
    if (ratio >= 1.22) return 'wide';
    if (ratio <= 0.82) return 'tall';
  }
  return 'square';
}

export function classifyButtonInstrumentCode(input: {
  testId?: string;
  radialGroup?: string;
  ariaLabel?: string;
  title?: string;
  text?: string;
}): string {
  const id = (input.testId ?? '').toLowerCase();
  const group = (input.radialGroup ?? '').toLowerCase();
  const combined = `${id} ${group} ${input.ariaLabel ?? ''} ${input.title ?? ''} ${input.text ?? ''}`.toLowerCase();

  if (/laser|beam|arc|电弧|激光|光束/.test(combined)) return 'LAS';
  if (/bomb|nuke|destroy|collapse|black.?hole|炸弹|核爆|毁灭|黑洞|陨石/.test(combined)) return 'DMG';
  if (/lava|volcano|magma|flame|fire|熔岩|火山|火焰|燃烧/.test(combined)) return 'THR';
  if (/water|rain|fluid|ocean|ice|snow|hydro|水|雨|流体|海洋|极冰|霜/.test(combined)) return 'HYD';
  if (/bio|tree|green|life|spore|eco|forest|生态|绿化|生命|森林|物种/.test(combined)) return 'BIO';
  if (/terrain|geo|sculpt|mountain|dig|mine|raise|地形|山|挖|矿|地质|火山/.test(combined)) return 'GEO';
  if (group === 'camera' || /cam|orbit|zoom|fov|lens|相机|视角|缩放|轨道|聚焦/.test(combined)) return 'CAM';
  if (group === 'render_style' || /render|shader|voxel|mesh|light|sun|渲染|体素|网格|光影|着色/.test(combined)) return 'RND';
  if (group === 'locomotion' || /walk|fly|move|fps|nav|行走|飞行|移动|导航/.test(combined)) return 'NAV';
  if (/undo|redo|save|load|export|import|撤销|重做|保存|读取|导出|导入/.test(combined)) return 'I/O';
  if (/play|pause|speed|sim|step|tick|播放|暂停|倍速|模拟|步进/.test(combined)) return 'SIM';
  if (/grid|vector|layer|overlay|map|globe|网格|向量|图层|地图|地球/.test(combined)) return 'LYR';
  if (/setting|system|pref|theme|style|icon|audio|mute|设置|系统|主题|风格|图标|音频|静音/.test(combined)) return 'SYS';
  return 'MOD';
}

export function applyButtonColorMarkersToElement(
  btn: HTMLButtonElement,
  measuredSize?: { width: number; height: number },
): void {
  if (btn.dataset.btnRaw === 'true') return;
  if (
    (typeof document !== 'undefined' && document.documentElement?.dataset.tsPhase === 'title') ||
    (typeof btn.closest === 'function' &&
      Boolean(btn.closest('[data-title-screen="true"], [data-testid="title-launcher"]')))
  ) {
    return;
  }

  const hasText = resolveButtonHasTextLabel(btn) ? 'true' : 'false';
  if (btn.dataset.btnHasText !== hasText) {
    btn.dataset.btnHasText = hasText;
  }
  const hasBlock = btn.querySelector('div, p, h1, h2, h3, h4, ul, ol') ? 'true' : 'false';
  if (btn.dataset.btnHasBlock !== hasBlock) {
    btn.dataset.btnHasBlock = hasBlock;
  }

  const w = measuredSize?.width ?? btn.offsetWidth ?? 0;
  const h = measuredSize?.height ?? btn.offsetHeight ?? 0;
  const aspect = classifyButtonAspect(w, h);
  if (btn.dataset.btnAspect !== aspect) {
    btn.dataset.btnAspect = aspect;
  }

  const classNameStr = typeof btn.className === 'string' ? btn.className : '';
  const inRadialMenu = Boolean(btn.closest('[data-radial-group-open]'));
  const shape = classifyButtonShape({
    explicitShape: btn.dataset.iconShape,
    hasText: hasText === 'true',
    hasBlock: hasBlock === 'true',
    className: classNameStr,
    inRadialMenu,
    radialGroup: btn.dataset.radialGroup,
    width: w,
    height: h,
  });
  if (btn.dataset.btnShape !== shape) {
    btn.dataset.btnShape = shape;
  }

  const code = classifyButtonInstrumentCode({
    testId: btn.dataset.testid,
    radialGroup: btn.dataset.radialGroup,
    ariaLabel: btn.getAttribute('aria-label') ?? undefined,
    title: btn.getAttribute('title') ?? undefined,
    text: btn.textContent ?? undefined,
  });
  if (btn.dataset.btnCode !== code) {
    btn.dataset.btnCode = code;
  }

  const explicitRaw = btn.dataset.btnColors;
  if (btn.dataset.btnExplicit === 'true' && explicitRaw) {
    const palette = normalizeButtonMarkerColors(explicitRaw.split(','));
    const gradient = resolveButtonContourGradient(palette);
    if (btn.style.getPropertyValue('--btn-contour-bg') !== gradient) {
      btn.style.setProperty('--btn-contour-bg', gradient);
    }
    if (btn.style.getPropertyValue('--btn-primary-color') !== palette[0]) {
      btn.style.setProperty('--btn-primary-color', palette[0]);
    }
    if (!btn.dataset.btnConstructGroups) {
      const cGroups = mapColorsToConstructGroups(palette);
      btn.dataset.btnConstructGroups = cGroups.join(' ');
      btn.dataset.btnConstructPrimary = cGroups[0];
    }
    return;
  }

  const metaHint: ButtonMetaHint = {
    testId: btn.dataset.testid,
    radialGroup: btn.dataset.radialGroup,
    ariaLabel: btn.getAttribute('aria-label') ?? undefined,
    title: btn.getAttribute('title') ?? undefined,
    text: btn.textContent ?? undefined,
  };
  const colors = classifyButtonMarkerColors(metaHint);
  const cGroups = classifyConstructivistGroups(metaHint);
  const cGroupsStr = cGroups.join(' ');
  if (btn.dataset.btnConstructGroups !== cGroupsStr) {
    btn.dataset.btnConstructGroups = cGroupsStr;
  }
  if (btn.dataset.btnConstructPrimary !== cGroups[0]) {
    btn.dataset.btnConstructPrimary = cGroups[0];
  }
  const sig = colors.join(',');
  if (
    btn.dataset.btnAutoSig === sig &&
    btn.style.getPropertyValue('--btn-contour-bg') &&
    btn.style.getPropertyValue('--btn-primary-color')
  ) {
    return;
  }
  btn.dataset.btnAutoSig = sig;
  btn.dataset.btnMarkerCount = String(colors.length);
  btn.style.setProperty('--btn-contour-bg', resolveButtonContourGradient(colors));
  btn.style.setProperty('--btn-primary-color', colors[0]);
}

export function installGlobalButtonMarkerObserver(rootEl: HTMLElement): () => void {
  if (typeof window === 'undefined' || typeof MutationObserver === 'undefined') {
    return () => {};
  }

  const scanRoot = () => {
    const buttons = rootEl.querySelectorAll<HTMLButtonElement>('button');
    // Batch-read all button dimensions first to avoid interleaved read/write layout thrash
    const sizes: Array<{ width: number; height: number }> = new Array(buttons.length);
    for (let i = 0; i < buttons.length; i++) {
      const b = buttons[i];
      sizes[i] = { width: b.offsetWidth, height: b.offsetHeight };
    }
    for (let i = 0; i < buttons.length; i++) {
      applyButtonColorMarkersToElement(buttons[i], sizes[i]);
    }
  };

  scanRoot();

  let rafId = 0;
  const scheduleScan = () => {
    if (rafId !== 0) return;
    rafId = window.requestAnimationFrame(() => {
      rafId = 0;
      scanRoot();
    });
  };

  const observer = new MutationObserver((mutations) => {
    let relevant = false;
    for (let i = 0; i < mutations.length; i++) {
      const m = mutations[i];
      if (m.type === 'childList' || m.type === 'characterData') {
        relevant = true;
        break;
      } else if (m.type === 'attributes') {
        if (
          m.target instanceof HTMLButtonElement &&
          (m.attributeName === 'data-btn-colors' ||
            m.attributeName === 'data-icon-shape' ||
            m.attributeName === 'data-testid' ||
            m.attributeName === 'aria-label' ||
            m.attributeName === 'title' ||
            m.attributeName === 'class')
        ) {
          applyButtonColorMarkersToElement(m.target);
        }
      }
    }
    if (relevant) scheduleScan();
  });

  observer.observe(rootEl, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: ['data-btn-colors', 'data-icon-shape', 'data-testid', 'aria-label', 'title', 'class'],
  });

  const htmlObserver = new MutationObserver(() => {
    scheduleScan();
  });
  if (document.documentElement) {
    htmlObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-ts-icon-style', 'data-ts-icon-shape-pref', 'data-ts-phase'],
    });
  }

  window.addEventListener('resize', scheduleScan, { passive: true });

  return () => {
    observer.disconnect();
    htmlObserver.disconnect();
    window.removeEventListener('resize', scheduleScan);
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };
}
