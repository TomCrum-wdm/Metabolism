import {
  getToolCategoryTags,
  PlanetToolDef,
  TOOL_CATEGORY_TAGS,
  ToolCategoryTag,
} from './toolRegistry';

export type PointerCategoryTag = ToolCategoryTag | 'camera' | 'debug';

export interface PointerCategoryTagMeta {
  readonly id: PointerCategoryTag;
  readonly label: string;
  readonly shortLabel: string;
  readonly colorHex: string;
  readonly desc: string;
}

export const POINTER_CATEGORY_TAGS: ReadonlyArray<PointerCategoryTagMeta> = [
  ...TOOL_CATEGORY_TAGS,
  {
    id: 'camera',
    label: '相机类',
    shortLabel: '相机',
    colorHex: '#60A5FA',
    desc: '自由旋转、平移、聚焦与水平归正视角操作，不破坏地形',
  },
  {
    id: 'debug',
    label: '调试类',
    shortLabel: '调试',
    colorHex: '#E879F9',
    desc: '实时拾取并修改任意 UI 尺寸/隐藏/颜色，并检视调试 WebGPU 管线与体素状态',
  },
];

export const POINTER_CATEGORY_TAG_MAP: Record<PointerCategoryTag, PointerCategoryTagMeta> = {
  destroy: POINTER_CATEGORY_TAGS[0],
  create: POINTER_CATEGORY_TAGS[1],
  play: POINTER_CATEGORY_TAGS[2],
  cosmos_scale: POINTER_CATEGORY_TAGS[3],
  planet_scale: POINTER_CATEGORY_TAGS[4],
  probe: POINTER_CATEGORY_TAGS[5],
  camera: POINTER_CATEGORY_TAGS[6],
  debug: POINTER_CATEGORY_TAGS[7],
};

export type PointerReticleShape =
  | 'native'
  | 'ui'
  | 'camera'
  | 'destroy'
  | 'survey'
  | 'create'
  | 'play'
  | 'cosmos'
  | 'debug';

export type PointerInteractionRole = 'native' | 'ui' | 'tool' | 'camera' | 'debug';

export type PointerPresetId =
  | 'auto_tool'
  | 'ui_cursor'
  | 'browser_native'
  | 'camera_orbit'
  | 'camera_focus'
  | 'destroy_blast'
  | 'destroy_cosmic'
  | 'survey_probe'
  | 'create_sculpt'
  | 'cosmos_astro'
  | 'debug_inspector';

export interface PointerPresetDef {
  readonly id: PointerPresetId;
  readonly label: string;
  readonly shortLabel: string;
  readonly shape: PointerReticleShape | 'adaptive';
  readonly interactionRole: PointerInteractionRole;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly tags: ReadonlyArray<PointerCategoryTag>;
  readonly suggestedToolId?: string;
  readonly desc: string;
}

export const POINTER_PRESETS: ReadonlyArray<PointerPresetDef> = [
  {
    id: 'auto_tool',
    label: '工具联动指针',
    shortLabel: '联动',
    shape: 'adaptive',
    interactionRole: 'tool',
    primaryColor: '#38BDF8',
    secondaryColor: '#06B6D4',
    tags: ['destroy', 'create', 'play', 'cosmos_scale', 'planet_scale', 'probe'],
    desc: '自动与左侧工具栏当前工具及多标签色彩重合联动，随所选工具动态变形变色',
  },
  {
    id: 'ui_cursor',
    label: '常规UI指针',
    shortLabel: 'UI指针',
    shape: 'ui',
    interactionRole: 'ui',
    primaryColor: '#E2E8F0',
    secondaryColor: '#38BDF8',
    tags: [],
    desc: '现代精工棱面UI光标：移至UI区域时自动切换并屏蔽浏览器指针，主动选择时仅负责UI点击',
  },
  {
    id: 'browser_native',
    label: '浏览器原生指针',
    shortLabel: '原生',
    shape: 'native',
    interactionRole: 'native',
    primaryColor: '#94A3B8',
    secondaryColor: '#64748B',
    tags: [],
    desc: '关闭所有自定义叠加光标并恢复浏览器原生指针，适合常规系统菜单与无叠加操控',
  },
  {
    id: 'camera_orbit',
    label: '相机视角指针',
    shortLabel: '相机',
    shape: 'camera',
    interactionRole: 'camera',
    primaryColor: '#60A5FA',
    secondaryColor: '#38BDF8',
    tags: ['camera', 'planet_scale', 'cosmos_scale'],
    desc: '纯视角环绕与平移导航指针：左键直接旋转镜头、Shift+左键平移，不会雕刻或破坏地形',
  },
  {
    id: 'camera_focus',
    label: '相机测距聚焦指针',
    shortLabel: '聚焦',
    shape: 'camera',
    interactionRole: 'camera',
    primaryColor: '#38BDF8',
    secondaryColor: '#2DD4BF',
    tags: ['camera', 'probe', 'planet_scale'],
    desc: '带有实时距离与地平俯仰刻度读数的精密镜头检视指针，适合细节构图与巡航',
  },
  {
    id: 'destroy_blast',
    label: '破坏爆破指针',
    shortLabel: '破坏',
    shape: 'destroy',
    interactionRole: 'tool',
    primaryColor: '#F43F5E',
    secondaryColor: '#F97316',
    tags: ['destroy', 'planet_scale', 'play'],
    suggestedToolId: 'carve',
    desc: '高对比裂解准星与爆破半径外环，自动切入破坏类工具执行切削、激光与爆轰',
  },
  {
    id: 'destroy_cosmic',
    label: '天基歼星指针',
    shortLabel: '歼星',
    shape: 'destroy',
    interactionRole: 'tool',
    primaryColor: '#A855F7',
    secondaryColor: '#F43F5E',
    tags: ['destroy', 'cosmos_scale', 'play'],
    suggestedToolId: 'meteor',
    desc: '深空轨域打击多弧线准星，联动陨石、微型黑洞与天基动能弹等星空尺度破坏武器',
  },
  {
    id: 'survey_probe',
    label: '测绘勘探指针',
    shortLabel: '测绘',
    shape: 'survey',
    interactionRole: 'tool',
    primaryColor: '#2DD4BF',
    secondaryColor: '#38BDF8',
    tags: ['probe', 'planet_scale'],
    suggestedToolId: 'probe',
    desc: '与工具栏探测类工具重合：实时显示岩性、经纬度、高程、坡度与体素网格游标刻度',
  },
  {
    id: 'create_sculpt',
    label: '创生塑形指针',
    shortLabel: '创生',
    shape: 'create',
    interactionRole: 'tool',
    primaryColor: '#10B981',
    secondaryColor: '#4ADE80',
    tags: ['create', 'planet_scale'],
    suggestedToolId: 'build',
    desc: '直角增材构筑方框准星，联动体素堆叠、生态绿化与流体造陆工具',
  },
  {
    id: 'cosmos_astro',
    label: '星系轨道牵引指针',
    shortLabel: '星空',
    shape: 'cosmos',
    interactionRole: 'tool',
    primaryColor: '#F59E0B',
    secondaryColor: '#A855F7',
    tags: ['create', 'play', 'cosmos_scale'],
    suggestedToolId: 'manipulateBody',
    desc: '双焦点开普勒轨道准星，适合在太空画布投放恒星/行星、拖拽动量矢与吸积星云',
  },
  {
    id: 'debug_inspector',
    label: 'UI & WebGPU 调试指针',
    shortLabel: '调试',
    shape: 'debug',
    interactionRole: 'debug',
    primaryColor: '#E879F9',
    secondaryColor: '#06B6D4',
    tags: ['debug', 'probe'],
    desc: '电路框选探针：点击任意 UI 可直接改尺寸/隐藏/颜色/圆角；悬停或点击 3D 画布可调试 WebGPU 管线与体素格，不修改地形',
  },
];

export const POINTER_PRESET_MAP: Record<PointerPresetId, PointerPresetDef> = {
  auto_tool: POINTER_PRESETS[0],
  ui_cursor: POINTER_PRESETS[1],
  browser_native: POINTER_PRESETS[2],
  camera_orbit: POINTER_PRESETS[3],
  camera_focus: POINTER_PRESETS[4],
  destroy_blast: POINTER_PRESETS[5],
  destroy_cosmic: POINTER_PRESETS[6],
  survey_probe: POINTER_PRESETS[7],
  create_sculpt: POINTER_PRESETS[8],
  cosmos_astro: POINTER_PRESETS[9],
  debug_inspector: POINTER_PRESETS[10],
};

export function resolvePointerPreset(id?: string | null): PointerPresetDef {
  if (id && id in POINTER_PRESET_MAP) {
    return POINTER_PRESET_MAP[id as PointerPresetId];
  }
  return POINTER_PRESETS[0];
}

export function resolvePointerInteractionRole(id?: string | null): PointerInteractionRole {
  return resolvePointerPreset(id).interactionRole;
}

export function getPointerPresetTags(
  preset: PointerPresetDef,
  activeTool?: PlanetToolDef | null,
): ReadonlyArray<PointerCategoryTag> {
  if (preset.id === 'auto_tool' && activeTool) {
    return getToolCategoryTags(activeTool);
  }
  return preset.tags;
}

export function filterPointerPresetsByCategoryTags(
  presets: ReadonlyArray<PointerPresetDef>,
  selectedTags: ReadonlyArray<PointerCategoryTag>,
  matchMode: 'all' | 'any' = 'all',
  activeTool?: PlanetToolDef | null,
): PointerPresetDef[] {
  if (selectedTags.length === 0) return [...presets];
  return presets.filter((preset) => {
    const tags = getPointerPresetTags(preset, activeTool);
    if (matchMode === 'all') {
      return selectedTags.every((t) => tags.includes(t));
    }
    return selectedTags.some((t) => tags.includes(t));
  });
}

export interface ResolvedPointerVisual {
  readonly preset: PointerPresetDef;
  readonly shape: PointerReticleShape;
  readonly interactionRole: PointerInteractionRole;
  readonly primaryColor: string;
  readonly secondaryColor: string;
  readonly tagIds: ReadonlyArray<PointerCategoryTag>;
  readonly tagColors: ReadonlyArray<string>;
  readonly statusLabel: string;
}

export function resolveEffectivePointerVisual(
  presetId: PointerPresetId | string | undefined,
  activeTool?: PlanetToolDef | null,
): ResolvedPointerVisual {
  const preset = resolvePointerPreset(presetId);
  if (preset.id !== 'auto_tool') {
    const tags = preset.tags;
    return {
      preset,
      shape: preset.shape === 'adaptive' ? 'camera' : preset.shape,
      interactionRole: preset.interactionRole,
      primaryColor: preset.primaryColor,
      secondaryColor: preset.secondaryColor,
      tagIds: tags,
      tagColors: tags.map((t) => POINTER_CATEGORY_TAG_MAP[t].colorHex),
      statusLabel: preset.label,
    };
  }

  const toolTags = activeTool ? getToolCategoryTags(activeTool) : (['planet_scale', 'destroy'] as const);
  let shape: PointerReticleShape = 'play';
  if (toolTags.includes('probe') && !toolTags.includes('destroy') && !toolTags.includes('cosmos_scale')) {
    shape = 'survey';
  } else if (toolTags.includes('cosmos_scale') && !toolTags.includes('planet_scale')) {
    shape = 'cosmos';
  } else if (toolTags.includes('destroy')) {
    shape = 'destroy';
  } else if (toolTags.includes('create')) {
    shape = 'create';
  } else if (toolTags.includes('probe')) {
    shape = 'survey';
  } else if (toolTags.includes('cosmos_scale')) {
    shape = 'cosmos';
  }

  const tagColors = toolTags.map((t) => POINTER_CATEGORY_TAG_MAP[t].colorHex);
  const primaryColor = activeTool?.attributes.colorHex ?? tagColors[0] ?? '#38BDF8';
  const secondaryColor = tagColors[1] ?? tagColors[0] ?? '#06B6D4';

  return {
    preset,
    shape,
    interactionRole: 'tool',
    primaryColor,
    secondaryColor,
    tagIds: toolTags,
    tagColors,
    statusLabel: activeTool ? `联动 · ${activeTool.name}` : preset.label,
  };
}

export type UiCursorStyleId =
  | 'aerospace_prism'
  | 'minimal_dot'
  | 'classic_sharp'
  | 'neon_wireframe'
  | 'tactical_cross'
  | 'glass_halo';

export interface UiCursorStyleDef {
  readonly id: UiCursorStyleId;
  readonly label: string;
  readonly desc: string;
}

export const UI_CURSOR_STYLES: ReadonlyArray<UiCursorStyleDef> = [
  {
    id: 'aerospace_prism',
    label: '棱镜钛金',
    desc: '双棱面金属白箭头与锐利中脊，兼顾深浅背景对比度',
  },
  {
    id: 'minimal_dot',
    label: '极简光点',
    desc: '轻盈中心微点配柔和外环，悬停按钮时微幅扩张',
  },
  {
    id: 'classic_sharp',
    label: '锐利矢量',
    desc: '建筑级平面几何箭头，线条干净利落零冗余',
  },
  {
    id: 'neon_wireframe',
    label: '霓虹线框',
    desc: '镂空发光折线轮廓，跟随自定义主色调呈现科技质感',
  },
  {
    id: 'tactical_cross',
    label: '精密微准星',
    desc: '中空细线微型十字准星，适合精调滑块与数值定位',
  },
  {
    id: 'glass_halo',
    label: '琉璃光环',
    desc: '半透毛玻璃箭头叠加柔和主题光晕，交互层次丰富',
  },
];

export const UI_CURSOR_ACCENT_SWATCHES: ReadonlyArray<{ label: string; hex: string }> = [
  { label: '冰蓝', hex: '#38BDF8' },
  { label: '钛白', hex: '#E2E8F0' },
  { label: '翠绿', hex: '#10B981' },
  { label: '琥珀', hex: '#F59E0B' },
  { label: '绯红', hex: '#F43F5E' },
  { label: '星紫', hex: '#A855F7' },
  { label: '幻粉', hex: '#E879F9' },
];

export function resolveUiCursorStyle(id?: string | null): UiCursorStyleId {
  if (UI_CURSOR_STYLES.some((s) => s.id === id)) {
    return id as UiCursorStyleId;
  }
  return 'aerospace_prism';
}

export interface PointerPrefs {
  enabled: boolean;
  presetId: PointerPresetId;
  hideOsCursorOnCanvas: boolean;
  autoSwitchUiOnHover: boolean;
  uiCursorStyle: UiCursorStyleId;
  accentColor: string;
  clickRipple: boolean;
  scale: number;
  opacity: number;
  showReadout: boolean;
  showTagArcs: boolean;
}

export const DEFAULT_POINTER_PREFS: PointerPrefs = {
  enabled: true,
  presetId: 'auto_tool',
  hideOsCursorOnCanvas: true,
  autoSwitchUiOnHover: true,
  uiCursorStyle: 'aerospace_prism',
  accentColor: '#38BDF8',
  clickRipple: true,
  scale: 1.0,
  opacity: 0.96,
  showReadout: true,
  showTagArcs: true,
};

const POINTER_PREFS_STORAGE_KEY = 'terrasphere_pointer_prefs_v1';

// Module-level last known pointer position so newly mounted overlays appear immediately without waiting for a click
interface GlobalPointerState {
  x: number;
  y: number;
  hasPosition: boolean;
  pointerType: string;
  target: EventTarget | null;
}

const globalPointerState: GlobalPointerState = {
  x: -999,
  y: -999,
  hasPosition: false,
  pointerType: 'mouse',
  target: null,
};

let globalTrackerInstalled = false;
let globalLastTouchAt = 0;

export function getLastKnownPointerState(): Readonly<GlobalPointerState> {
  return globalPointerState;
}

export function recordGlobalPointerPosition(
  x: number,
  y: number,
  pointerType = 'mouse',
  target: EventTarget | null = null,
): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  globalPointerState.x = x;
  globalPointerState.y = y;
  globalPointerState.hasPosition = true;
  globalPointerState.pointerType = pointerType || 'mouse';
  globalPointerState.target = target;
}

export function clearGlobalPointerPosition(): void {
  globalPointerState.hasPosition = false;
  globalPointerState.target = null;
}

export function getLastGlobalTouchAt(): number {
  return globalLastTouchAt;
}

export function ensureGlobalPointerTrackerInstalled(): void {
  if (globalTrackerInstalled || typeof window === 'undefined') return;
  globalTrackerInstalled = true;
  const markTouch = () => {
    globalLastTouchAt = typeof performance !== 'undefined' ? performance.now() : Date.now();
    globalPointerState.pointerType = 'touch';
    globalPointerState.hasPosition = false;
  };
  const onPointer = (e: PointerEvent) => {
    if (e.pointerType === 'touch') {
      markTouch();
      return;
    }
    recordGlobalPointerPosition(e.clientX, e.clientY, e.pointerType || 'mouse', e.target);
  };
  const onMouse = (e: MouseEvent) => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    // Ignore compatibility mousemove synthesized shortly after a real touch gesture on Android
    if (globalLastTouchAt > 0 && now - globalLastTouchAt < 420) return;
    recordGlobalPointerPosition(e.clientX, e.clientY, 'mouse', e.target);
  };
  const onLeave = () => {
    clearGlobalPointerPosition();
  };
  window.addEventListener('touchstart', markTouch, { capture: true, passive: true });
  window.addEventListener('touchmove', markTouch, { capture: true, passive: true });
  window.addEventListener('pointerrawupdate', onPointer as EventListener, {
    capture: true,
    passive: true,
  });
  window.addEventListener('pointermove', onPointer, { capture: true, passive: true });
  window.addEventListener('pointerover', onPointer, { capture: true, passive: true });
  window.addEventListener('pointerenter', onPointer, { capture: true, passive: true });
  window.addEventListener('pointerdown', onPointer, { capture: true, passive: true });
  window.addEventListener('mousemove', onMouse, { capture: true, passive: true });
  window.addEventListener('mouseenter', onMouse, { capture: true, passive: true });
  window.addEventListener('dragover', onMouse, { capture: true, passive: true });
  window.addEventListener('wheel', onMouse, { capture: true, passive: true });
  window.addEventListener('blur', onLeave);
  if (typeof document !== 'undefined') {
    document.addEventListener('mouseleave', onLeave);
  }
}

if (typeof window !== 'undefined') {
  ensureGlobalPointerTrackerInstalled();
}

export function loadPointerPrefs(): PointerPrefs {
  if (typeof window === 'undefined' || !window.localStorage) {
    return { ...DEFAULT_POINTER_PREFS };
  }
  try {
    const raw = window.localStorage.getItem(POINTER_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_POINTER_PREFS };
    const parsed = JSON.parse(raw) as Partial<PointerPrefs>;
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_POINTER_PREFS.enabled,
      presetId: resolvePointerPreset(parsed.presetId).id,
      hideOsCursorOnCanvas:
        typeof parsed.hideOsCursorOnCanvas === 'boolean'
          ? parsed.hideOsCursorOnCanvas
          : DEFAULT_POINTER_PREFS.hideOsCursorOnCanvas,
      autoSwitchUiOnHover:
        typeof parsed.autoSwitchUiOnHover === 'boolean'
          ? parsed.autoSwitchUiOnHover
          : DEFAULT_POINTER_PREFS.autoSwitchUiOnHover,
      uiCursorStyle: resolveUiCursorStyle(parsed.uiCursorStyle),
      accentColor:
        typeof parsed.accentColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.accentColor)
          ? parsed.accentColor
          : DEFAULT_POINTER_PREFS.accentColor,
      clickRipple:
        typeof parsed.clickRipple === 'boolean'
          ? parsed.clickRipple
          : DEFAULT_POINTER_PREFS.clickRipple,
      scale:
        typeof parsed.scale === 'number' && Number.isFinite(parsed.scale)
          ? Math.min(2.2, Math.max(0.55, parsed.scale))
          : DEFAULT_POINTER_PREFS.scale,
      opacity:
        typeof parsed.opacity === 'number' && Number.isFinite(parsed.opacity)
          ? Math.min(1.0, Math.max(0.2, parsed.opacity))
          : DEFAULT_POINTER_PREFS.opacity,
      showReadout:
        typeof parsed.showReadout === 'boolean'
          ? parsed.showReadout
          : DEFAULT_POINTER_PREFS.showReadout,
      showTagArcs:
        typeof parsed.showTagArcs === 'boolean'
          ? parsed.showTagArcs
          : DEFAULT_POINTER_PREFS.showTagArcs,
    };
  } catch {
    return { ...DEFAULT_POINTER_PREFS };
  }
}

export function savePointerPrefs(prefs: PointerPrefs): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(POINTER_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}

// ============================================================================
// UI Live Element Inspector & Customization Overrides (Debug Pointer)
// ============================================================================

export interface UiElementOverride {
  selectorKey: string;
  label: string;
  widthPx: number | null;
  heightPx: number | null;
  scale: number;
  hidden: boolean;
  opacity: number;
  fontSizePx: number | null;
  borderRadiusPx: number | null;
  paddingPx: number | null;
  textColor: string | null;
  bgColor: string | null;
  borderColor: string | null;
  glowColor: string | null;
}

export interface UiDebugTargetInfo {
  selectorKey: string;
  label: string;
  tagName: string;
  rect: { left: number; top: number; width: number; height: number };
  computed: {
    widthPx: number;
    heightPx: number;
    fontSizePx: number;
    borderRadiusPx: number;
    opacity: number;
    textColor: string;
    bgColor: string;
    borderColor: string;
  };
}

const UI_OVERRIDES_STORAGE_KEY = 'terrasphere_ui_debug_overrides_v1';

export function createEmptyUiOverride(
  selectorKey: string,
  label: string,
): UiElementOverride {
  return {
    selectorKey,
    label,
    widthPx: null,
    heightPx: null,
    scale: 1,
    hidden: false,
    opacity: 1,
    fontSizePx: null,
    borderRadiusPx: null,
    paddingPx: null,
    textColor: null,
    bgColor: null,
    borderColor: null,
    glowColor: null,
  };
}

export function isUiOverrideModified(ov: UiElementOverride): boolean {
  return (
    ov.widthPx !== null ||
    ov.heightPx !== null ||
    Math.abs(ov.scale - 1) > 0.005 ||
    ov.hidden ||
    Math.abs(ov.opacity - 1) > 0.005 ||
    ov.fontSizePx !== null ||
    ov.borderRadiusPx !== null ||
    ov.paddingPx !== null ||
    ov.textColor !== null ||
    ov.bgColor !== null ||
    ov.borderColor !== null ||
    ov.glowColor !== null
  );
}

export function loadUiElementOverrides(): Record<string, UiElementOverride> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(UI_OVERRIDES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    const out: Record<string, UiElementOverride> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (!v || typeof v !== 'object') continue;
      const item = v as Partial<UiElementOverride>;
      out[k] = {
        ...createEmptyUiOverride(k, typeof item.label === 'string' ? item.label : k),
        ...item,
        selectorKey: k,
      };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveUiElementOverrides(
  overrides: Record<string, UiElementOverride>,
): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(UI_OVERRIDES_STORAGE_KEY, JSON.stringify(overrides));
  } catch {
    // ignore quota errors
  }
}

function escapeAttrValue(val: string): string {
  return val.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
}

export function computeStableUiSelectorKey(el: HTMLElement): string {
  const testId = el.getAttribute('data-testid');
  if (testId) return `[data-testid="${escapeAttrValue(testId)}"]`;
  if (el.id) return `#${el.id}`;

  const parts: string[] = [];
  let cur: HTMLElement | null = el;
  let depth = 0;
  while (cur && cur.tagName && cur.tagName !== 'BODY' && cur.tagName !== 'HTML' && depth < 5) {
    const curTestId = cur.getAttribute('data-testid');
    if (curTestId) {
      parts.unshift(`[data-testid="${escapeAttrValue(curTestId)}"]`);
      break;
    }
    if (cur.id) {
      parts.unshift(`#${cur.id}`);
      break;
    }
    const curTag = cur.tagName;
    const tag = curTag.toLowerCase();
    const parent: HTMLElement | null = cur.parentElement;
    if (parent) {
      const sameTagSiblings = Array.from(parent.children).filter(
        (c): c is Element => c.tagName === curTag,
      );
      if (sameTagSiblings.length > 1) {
        const idx = sameTagSiblings.indexOf(cur) + 1;
        parts.unshift(`${tag}:nth-of-type(${idx})`);
      } else {
        parts.unshift(tag);
      }
    } else {
      parts.unshift(tag);
    }
    cur = parent;
    depth++;
  }
  return parts.join(' > ') || el.tagName.toLowerCase();
}

export function pickInspectableUiElement(rawTarget: EventTarget | null): HTMLElement | null {
  if (typeof HTMLElement === 'undefined' || !(rawTarget instanceof HTMLElement)) {
    return null;
  }
  if (rawTarget.closest('[data-ui-debug-ignore="true"]')) {
    return null;
  }
  // Ignore the 3D canvas itself (canvas clicks inspect WebGPU/voxel state instead of mutating canvas CSS)
  if (
    rawTarget.tagName === 'CANVAS' ||
    rawTarget.dataset?.testid === 'planet-canvas-mount'
  ) {
    return null;
  }
  const semantic = rawTarget.closest(
    'button, a, select, input, [data-testid], header, aside, section, nav',
  );
  if (
    semantic instanceof HTMLElement &&
    !semantic.closest('[data-ui-debug-ignore="true"]') &&
    semantic.dataset?.testid !== 'planet-canvas-mount' &&
    semantic.dataset?.testid !== 'planet-stage-wrapper' &&
    semantic.dataset?.testid !== 'planet-square-frame'
  ) {
    return semantic;
  }
  return rawTarget;
}

export function cssColorToHex(cssColor: string, fallback = '#38bdf8'): string {
  const m = cssColor.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (!m) {
    if (/^#[0-9a-f]{6}$/i.test(cssColor.trim())) return cssColor.trim();
    return fallback;
  }
  const r = Math.min(255, Math.max(0, Number(m[1]))).toString(16).padStart(2, '0');
  const g = Math.min(255, Math.max(0, Number(m[2]))).toString(16).padStart(2, '0');
  const b = Math.min(255, Math.max(0, Number(m[3]))).toString(16).padStart(2, '0');
  return `#${r}${g}${b}`;
}

export function deriveUiDebugTargetInfo(el: HTMLElement): UiDebugTargetInfo {
  const selectorKey = computeStableUiSelectorKey(el);
  const rawLabel =
    el.getAttribute('aria-label') ||
    el.getAttribute('data-testid') ||
    el.getAttribute('title') ||
    (el.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 26) ||
    el.tagName.toLowerCase();
  const rect = el.getBoundingClientRect();
  const cs = window.getComputedStyle(el);
  return {
    selectorKey,
    label: rawLabel.slice(0, 32),
    tagName: el.tagName.toLowerCase(),
    rect: {
      left: Math.round(rect.left),
      top: Math.round(rect.top),
      width: Math.round(rect.width),
      height: Math.round(rect.height),
    },
    computed: {
      widthPx: Math.max(1, Math.round(rect.width)),
      heightPx: Math.max(1, Math.round(rect.height)),
      fontSizePx: Math.round(parseFloat(cs.fontSize) || 12),
      borderRadiusPx: Math.round(parseFloat(cs.borderRadius) || 0),
      opacity: Number((parseFloat(cs.opacity) || 1).toFixed(2)),
      textColor: cssColorToHex(cs.color, '#e2e8f0'),
      bgColor: cssColorToHex(cs.backgroundColor, '#0b101d'),
      borderColor: cssColorToHex(cs.borderColor, '#1e293b'),
    },
  };
}

const OVERRIDDEN_PROPS = [
  'width',
  'min-width',
  'max-width',
  'height',
  'min-height',
  'transform',
  'display',
  'opacity',
  'font-size',
  'border-radius',
  'padding',
  'color',
  'background-color',
  'border-color',
  'box-shadow',
] as const;

export function clearUiOverrideStylesFromElement(el: HTMLElement): void {
  for (const prop of OVERRIDDEN_PROPS) {
    el.style.removeProperty(prop);
  }
  el.removeAttribute('data-ui-override-key');
}

export function applyUiElementOverridesToDom(
  overrides: Record<string, UiElementOverride>,
): void {
  if (typeof document === 'undefined') return;

  // Clean up previously styled nodes whose overrides were deleted
  const stamped = document.querySelectorAll<HTMLElement>('[data-ui-override-key]');
  stamped.forEach((node) => {
    const key = node.getAttribute('data-ui-override-key');
    if (!key || !overrides[key] || !isUiOverrideModified(overrides[key])) {
      clearUiOverrideStylesFromElement(node);
    }
  });

  for (const [selectorKey, ov] of Object.entries(overrides)) {
    if (!isUiOverrideModified(ov)) continue;
    let matches: NodeListOf<HTMLElement>;
    try {
      matches = document.querySelectorAll<HTMLElement>(selectorKey);
    } catch {
      continue;
    }
    matches.forEach((el) => {
      if (el.closest('[data-ui-debug-ignore="true"]')) return;
      el.setAttribute('data-ui-override-key', selectorKey);

      if (ov.widthPx !== null && Number.isFinite(ov.widthPx)) {
        const w = `${Math.max(12, Math.round(ov.widthPx))}px`;
        el.style.setProperty('width', w, 'important');
        el.style.setProperty('min-width', w, 'important');
        el.style.setProperty('max-width', w, 'important');
      } else {
        el.style.removeProperty('width');
        el.style.removeProperty('min-width');
        el.style.removeProperty('max-width');
      }

      if (ov.heightPx !== null && Number.isFinite(ov.heightPx)) {
        const h = `${Math.max(12, Math.round(ov.heightPx))}px`;
        el.style.setProperty('height', h, 'important');
        el.style.setProperty('min-height', h, 'important');
      } else {
        el.style.removeProperty('height');
        el.style.removeProperty('min-height');
      }

      if (Math.abs(ov.scale - 1) > 0.005) {
        el.style.setProperty('transform', `scale(${ov.scale.toFixed(2)})`, 'important');
      } else {
        el.style.removeProperty('transform');
      }

      if (ov.hidden) {
        el.style.setProperty('display', 'none', 'important');
      } else {
        el.style.removeProperty('display');
      }

      if (Math.abs(ov.opacity - 1) > 0.005) {
        el.style.setProperty('opacity', `${ov.opacity.toFixed(2)}`, 'important');
      } else {
        el.style.removeProperty('opacity');
      }

      if (ov.fontSizePx !== null && Number.isFinite(ov.fontSizePx)) {
        el.style.setProperty('font-size', `${Math.max(8, Math.round(ov.fontSizePx))}px`, 'important');
      } else {
        el.style.removeProperty('font-size');
      }

      if (ov.borderRadiusPx !== null && Number.isFinite(ov.borderRadiusPx)) {
        el.style.setProperty('border-radius', `${Math.max(0, Math.round(ov.borderRadiusPx))}px`, 'important');
      } else {
        el.style.removeProperty('border-radius');
      }

      if (ov.paddingPx !== null && Number.isFinite(ov.paddingPx)) {
        el.style.setProperty('padding', `${Math.max(0, Math.round(ov.paddingPx))}px`, 'important');
      } else {
        el.style.removeProperty('padding');
      }

      if (ov.textColor) {
        el.style.setProperty('color', ov.textColor, 'important');
      } else {
        el.style.removeProperty('color');
      }

      if (ov.bgColor) {
        el.style.setProperty('background-color', ov.bgColor, 'important');
      } else {
        el.style.removeProperty('background-color');
      }

      if (ov.borderColor) {
        el.style.setProperty('border-color', ov.borderColor, 'important');
      } else {
        el.style.removeProperty('border-color');
      }

      if (ov.glowColor) {
        el.style.setProperty(
          'box-shadow',
          `0 0 0 1px ${ov.glowColor}, 0 0 12px ${ov.glowColor}88`,
          'important',
        );
      } else {
        el.style.removeProperty('box-shadow');
      }
    });
  }
}

export function clearAllUiElementOverridesFromDom(): void {
  if (typeof document === 'undefined') return;
  const stamped = document.querySelectorAll<HTMLElement>('[data-ui-override-key]');
  stamped.forEach((node) => {
    clearUiOverrideStylesFromElement(node);
  });
}
