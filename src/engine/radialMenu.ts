import {
  BlockyRenderAlgorithm,
  FluidRenderStyle,
  FLUID_RENDER_STYLE_OPTIONS,
  getBlockyRenderMeta,
  getSmoothMeshMeta,
  SmoothMeshAlgorithm,
} from './renderStyle';
import { PlayerLocomotionMode } from './locomotion';
import { TerrainOverlayMode } from './voxelPlanet';
import { CameraMode } from './webgpuScene';

export type RadialMenuGroup =
  | 'camera'
  | 'locomotion'
  | 'overlay'
  | 'tools'
  | 'render_style'
  | 'ui_hub';

export interface RadialSectorItem {
  id: string;
  label: string;
  shortLabel: string;
  desc?: string;
  accentHex: string;
  active?: boolean;
  disabled?: boolean;
}

export interface RadialGeometryResult {
  index: number;
  dist: number;
  angleRad: number;
  inDeadzone: boolean;
}

const TWO_PI = Math.PI * 2;

/**
 * Clamp the radial hub center so the full circular ring remains inside the viewport.
 */
export function clampRadialHubCenter(
  rawX: number,
  rawY: number,
  outerRadiusPx: number,
  viewportWidth: number,
  viewportHeight: number,
  marginPx = 12,
): { x: number; y: number } {
  const safeR = Math.max(40, outerRadiusPx);
  const minX = Math.min(viewportWidth * 0.5, safeR + marginPx);
  const maxX = Math.max(minX, viewportWidth - safeR - marginPx);
  const minY = Math.min(viewportHeight * 0.5, safeR + marginPx);
  const maxY = Math.max(minY, viewportHeight - safeR - marginPx);
  return {
    x: Math.round(Math.min(Math.max(minX, rawX), maxX)),
    y: Math.round(Math.min(Math.max(minY, rawY), maxY)),
  };
}

/**
 * Compute sector mid-angle (clockwise from 12 o'clock / -PI/2).
 */
export function computeRadialSectorAngle(index: number, count: number): number {
  if (count <= 0) return -Math.PI / 2;
  return -Math.PI / 2 + (index * TWO_PI) / count;
}

/**
 * Map a pointer/touch position relative to the radial hub center to an active sector index.
 */
export function resolveRadialSelection(
  pointerX: number,
  pointerY: number,
  centerX: number,
  centerY: number,
  count: number,
  deadzonePx = 26,
): RadialGeometryResult {
  const dx = pointerX - centerX;
  const dy = pointerY - centerY;
  const dist = Math.hypot(dx, dy);
  const angleRad = Math.atan2(dy, dx);

  if (count <= 0 || dist < deadzonePx) {
    return {
      index: -1,
      dist,
      angleRad,
      inDeadzone: true,
    };
  }

  // Shift atan2 angle so 12 o'clock (-PI/2) is 0 and increases clockwise [0, 2PI)
  const step = TWO_PI / count;
  let cw = angleRad + Math.PI / 2;
  cw = ((cw % TWO_PI) + TWO_PI) % TWO_PI;
  const index = Math.floor(((cw + step * 0.5) % TWO_PI) / step) % count;

  return {
    index,
    dist,
    angleRad,
    inDeadzone: false,
  };
}

/**
 * Build an SVG annular wedge path between innerRadius and outerRadius centered at (cx, cy).
 */
export function buildRadialWedgePath(
  cx: number,
  cy: number,
  innerRadius: number,
  outerRadius: number,
  index: number,
  count: number,
  gapRad = 0.035,
): string {
  if (count <= 0) return '';
  if (count === 1) {
    return `M ${cx - outerRadius} ${cy} A ${outerRadius} ${outerRadius} 0 1 0 ${cx + outerRadius} ${cy} A ${outerRadius} ${outerRadius} 0 1 0 ${cx - outerRadius} ${cy}`;
  }
  const step = TWO_PI / count;
  const mid = computeRadialSectorAngle(index, count);
  const half = Math.max(0.05, step * 0.5 - gapRad * 0.5);
  const a0 = mid - half;
  const a1 = mid + half;
  const largeArc = a1 - a0 > Math.PI ? 1 : 0;

  const x0o = cx + Math.cos(a0) * outerRadius;
  const y0o = cy + Math.sin(a0) * outerRadius;
  const x1o = cx + Math.cos(a1) * outerRadius;
  const y1o = cy + Math.sin(a1) * outerRadius;
  const x1i = cx + Math.cos(a1) * innerRadius;
  const y1i = cy + Math.sin(a1) * innerRadius;
  const x0i = cx + Math.cos(a0) * innerRadius;
  const y0i = cy + Math.sin(a0) * innerRadius;

  return [
    `M ${x0o.toFixed(2)} ${y0o.toFixed(2)}`,
    `A ${outerRadius} ${outerRadius} 0 ${largeArc} 1 ${x1o.toFixed(2)} ${y1o.toFixed(2)}`,
    `L ${x1i.toFixed(2)} ${y1i.toFixed(2)}`,
    `A ${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${x0i.toFixed(2)} ${y0i.toFixed(2)}`,
    'Z',
  ].join(' ');
}

function inferRadialGroupFromTestId(testId: string): RadialMenuGroup | null {
  const id = testId.toLowerCase();
  if (
    id.startsWith('camera-') ||
    id.startsWith('hud-camera') ||
    id.startsWith('spore-camera') ||
    id.startsWith('mobile-camera')
  ) {
    return 'camera';
  }
  if (
    id.startsWith('locomotion-') ||
    id.startsWith('hud-locomotion') ||
    id.startsWith('spore-locomotion') ||
    id.startsWith('mobile-locomotion')
  ) {
    return 'locomotion';
  }
  if (
    id.startsWith('overlay-') ||
    id.startsWith('hud-overlay') ||
    id.startsWith('spore-overlay') ||
    id.startsWith('mobile-overlay')
  ) {
    return 'overlay';
  }
  if (
    id.startsWith('spore-tool-') ||
    id.startsWith('left-tool-') ||
    id.startsWith('mobile-tools-') ||
    id.startsWith('tool-btn-') ||
    id === 'left-tool-palette'
  ) {
    return 'tools';
  }
  if (
    id.startsWith('render-style') ||
    id.startsWith('left-action-render-style') ||
    id.startsWith('hud-render-style') ||
    id.startsWith('sys-render-')
  ) {
    return 'render_style';
  }
  return null;
}

/**
 * Inspect DOM target hierarchy for explicit `data-radial-group` marking or known module testids.
 */
export function resolveRadialGroupFromTarget(target: EventTarget | null): RadialMenuGroup | null {
  if (!target || typeof target !== 'object') return null;
  const rawEl = target as HTMLElement & {
    nodeType?: number;
    parentElement?: HTMLElement | null;
    parentNode?: Node | null;
  };
  let cur: (HTMLElement & { parentNode?: Node | null; getAttribute?: (k: string) => string | null }) | null =
    rawEl.nodeType === 3 ? rawEl.parentElement ?? null : rawEl;

  if (cur && typeof cur.closest === 'function') {
    const host = cur.closest('[data-radial-group]');
    if (host) {
      const raw = host.getAttribute('data-radial-group');
      if (
        raw === 'camera' ||
        raw === 'locomotion' ||
        raw === 'overlay' ||
        raw === 'tools' ||
        raw === 'render_style' ||
        raw === 'ui_hub'
      ) {
        return raw;
      }
    }
  }

  let depth = 0;
  while (cur && depth < 8) {
    if (typeof cur.getAttribute === 'function') {
      const explicit = cur.getAttribute('data-radial-group');
      if (
        explicit === 'camera' ||
        explicit === 'locomotion' ||
        explicit === 'overlay' ||
        explicit === 'tools' ||
        explicit === 'render_style' ||
        explicit === 'ui_hub'
      ) {
        return explicit;
      }
      const testId = cur.getAttribute('data-testid');
      if (testId) {
        const inferred = inferRadialGroupFromTestId(testId);
        if (inferred) return inferred;
      }
    }
    cur = (cur.parentElement ?? (cur.parentNode as HTMLElement | null)) ?? null;
    depth += 1;
  }

  return null;
}

/**
 * Returns true only for specialized multi-function module buttons
 * (camera, locomotion, overlay, tools, render_style) where context/radial menus should
 * trigger rapidly; ordinary buttons and blank UI use lengthened thresholds.
 */
export function isSpecialContextTriggerTarget(target: EventTarget | null): boolean {
  const group = resolveRadialGroupFromTarget(target);
  return (
    group === 'camera' ||
    group === 'locomotion' ||
    group === 'overlay' ||
    group === 'tools' ||
    group === 'render_style'
  );
}

/**
 * Prevent long-press radial triggers on sliders, joysticks, drag handles, or text inputs.
 */
export function isRadialLongPressExemptTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement & { nodeType?: number; parentElement?: HTMLElement | null };
  const element: HTMLElement | null =
    el.nodeType === 3 ? el.parentElement ?? null : (el as HTMLElement);
  if (!element || typeof element.closest !== 'function') return false;
  const tag = (element.tagName ?? '').toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
    return true;
  }
  if (element.isContentEditable) return true;
  return Boolean(
    element.closest(
      'input, textarea, select, [contenteditable="true"], [data-allow-select="true"], [data-testid="planet-canvas-mount"], [data-testid="touch-controls-overlay"], [data-no-context-menu="true"], [data-radial-ignore="true"], [data-slider-workbench-host="true"], [draggable="true"]',
    ),
  );
}

/**
 * Determine if pressing and immediately dragging out (`>= 14px`) from a UI button
 * should spawn the fluid-mode radial menu centered at the press origin.
 */
export function canFluidPullRadialFromTarget(
  target: EventTarget | null,
  pointerType = 'mouse',
): boolean {
  if (isRadialLongPressExemptTarget(target)) return false;
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement & { nodeType?: number; parentElement?: HTMLElement | null };
  const element: HTMLElement | null =
    el.nodeType === 3 ? el.parentElement ?? null : (el as HTMLElement);
  if (!element || typeof element.closest !== 'function') return false;

  const triggerEl = element.closest(
    '[data-radial-group], [data-radial-pull="true"], button, [role="button"]',
  ) as HTMLElement | null;
  if (!triggerEl) return false;
  if (
    typeof triggerEl.hasAttribute === 'function' &&
    (triggerEl.hasAttribute('disabled') || triggerEl.getAttribute('aria-disabled') === 'true')
  ) {
    return false;
  }

  // On touch, allow vertical scroll lists/drawers to scroll normally unless explicitly marked [data-radial-pull="true"]
  if (pointerType === 'touch') {
    const explicitPull =
      typeof triggerEl.closest === 'function' && Boolean(triggerEl.closest('[data-radial-pull="true"]'));
    if (
      !explicitPull &&
      Boolean(element.closest('.overflow-y-auto, .overflow-auto, [data-radial-scroll-host="true"]'))
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Pure guard for whether a primary UI pointerdown should arm radial long-press / fluid pull-out.
 * Deliberately ignores mouse `buttons & 1` bitmask because primary pointerdown always has bit 1 set.
 */
export function shouldAllowUiRadialGestureStart(opts: {
  nativeContextArmed: boolean;
  activeCanvasToolPointers: number;
  domToolActive: boolean;
  button: number;
  pointerType: string;
  isPrimary: boolean;
  insideFloatingMenu: boolean;
  exemptTarget: boolean;
  onCanvas: boolean;
}): boolean {
  if (opts.nativeContextArmed) return false;
  if (opts.activeCanvasToolPointers > 0 || opts.domToolActive) return false;
  if (opts.button !== 0 && opts.pointerType !== 'touch' && opts.pointerType !== 'pen') return false;
  if (!opts.isPrimary) return false;
  if (opts.insideFloatingMenu || opts.exemptTarget || opts.onCanvas) return false;
  return true;
}

export function buildCameraRadialSectors(current: CameraMode): RadialSectorItem[] {
  const list: Array<{ id: CameraMode; label: string; shortLabel: string; desc: string; hex: string }> = [
    { id: 'explorer', label: '环绕探索', shortLabel: '探索', desc: '全向行星轨道观察', hex: '#38bdf8' },
    { id: 'firstPerson', label: '第一人称', shortLabel: '第一人称', desc: '地表漫步与喷气推进', hex: '#34d399' },
    { id: 'orbit', label: '高空轨道', shortLabel: '轨道', desc: '宏观卫星全景视角', hex: '#818cf8' },
    { id: 'detail', label: '微距放大', shortLabel: '微距', desc: '毫米级显微体素', hex: '#22d3ee' },
    { id: 'fps', label: '自由飞行', shortLabel: 'FPS自由', desc: '无拘束三轴漫游', hex: '#fbbf24' },
    { id: 'landing', label: '行星降落', shortLabel: '降落FPS', desc: '垂直着陆第一视角', hex: '#f472b6' },
    { id: 'perspective', label: '广角透视', shortLabel: '透视', desc: '电影感大景深透视', hex: '#a78bfa' },
    { id: 'compoundEye', label: '生物复眼', shortLabel: '复眼', desc: '真实多视点低分辨小眼拼合', hex: '#f59e0b' },
  ];
  return list.map((item) => ({
    id: `cam:${item.id}`,
    label: item.label,
    shortLabel: item.shortLabel,
    desc: item.desc,
    accentHex: item.hex,
    active: current === item.id,
  }));
}

export function buildLocomotionRadialSectors(current: PlayerLocomotionMode): RadialSectorItem[] {
  const list: Array<{ id: PlayerLocomotionMode; label: string; shortLabel: string; desc: string; hex: string }> = [
    { id: 'walk_jetpack', label: '地表步行/喷气', shortLabel: '步行喷气', desc: '贴地重力 + 跳跃喷气', hex: '#34d399' },
    { id: 'vector_flight', label: '矢量 6DoF 飞行', shortLabel: '矢量飞行', desc: '自由三维矢量巡航', hex: '#38bdf8' },
    { id: 'xyz_ortho', label: 'XYZ 正交平移', shortLabel: 'XYZ正交', desc: 'CAD 轴向精密步进', hex: '#c084fc' },
  ];
  return [
    ...list.map((item) => ({
      id: `loco:${item.id}`,
      label: item.label,
      shortLabel: item.shortLabel,
      desc: item.desc,
      accentHex: item.hex,
      active: current === item.id,
    })),
    {
      id: 'action:level_horizon',
      label: '平视归正',
      shortLabel: '平视归正',
      desc: '一键校准地平线',
      accentHex: '#2dd4bf',
    },
    {
      id: 'action:toggle_orbit_unlock',
      label: '极点解锁',
      shortLabel: '极点360°',
      desc: '切换极点俯仰限制',
      accentHex: '#fbbf24',
    },
  ];
}

export function buildOverlayRadialSectors(current: TerrainOverlayMode): RadialSectorItem[] {
  const list: Array<{ id: TerrainOverlayMode; label: string; shortLabel: string; desc: string; hex: string }> = [
    { id: 'material', label: '真实材质', shortLabel: '材质', desc: '物理岩层/水冰着色', hex: '#38bdf8' },
    { id: 'temperature', label: '热力温度场', shortLabel: '温度', desc: '地热与熔岩热分布', hex: '#f97316' },
    { id: 'pressure', label: '静岩压力场', shortLabel: '压力', desc: '地壳压强等值映射', hex: '#a78bfa' },
    { id: 'density', label: '体素层析', shortLabel: '层析', desc: '内部密度切片透视', hex: '#22d3ee' },
    { id: 'lod', label: 'LOD 网格分布', shortLabel: 'LOD', desc: '实时区块细分层级', hex: '#fbbf24' },
    { id: 'metabolism', label: '化学与代谢场', shortLabel: '代谢', desc: '反应通量与原胞活性', hex: '#34d399' },
  ];
  return list.map((item) => ({
    id: `overlay:${item.id}`,
    label: item.label,
    shortLabel: item.shortLabel,
    desc: item.desc,
    accentHex: item.hex,
    active: current === item.id,
  }));
}

export function buildToolsRadialSectors(currentToolId: string): RadialSectorItem[] {
  const quickTools = [
    { id: 'carve', label: '精密雕刻', shortLabel: '雕刻', hex: '#38bdf8' },
    { id: 'build', label: '堆叠造陆', shortLabel: '堆陆', hex: '#34d399' },
    { id: 'smooth', label: '地形平滑', shortLabel: '平滑', hex: '#2dd4bf' },
    { id: 'water', label: '注入液态水', shortLabel: '注水', hex: '#0ea5e9' },
    { id: 'magma', label: '火山岩浆', shortLabel: '岩浆', hex: '#f97316' },
    { id: 'megaLaser', label: '聚能激光', shortLabel: '激光', hex: '#f43f5e' },
    { id: 'tractorBeam', label: '引力牵引', shortLabel: '牵引', hex: '#a78bfa' },
    { id: 'hammer', label: '地质采样锤', shortLabel: '采样锤', hex: '#fbbf24' },
  ];
  return quickTools.map((t) => ({
    id: `tool:${t.id}`,
    label: t.label,
    shortLabel: t.shortLabel,
    accentHex: t.hex,
    active: currentToolId === t.id,
  }));
}

export function buildUiHubRadialSectors(opts: {
  simPaused: boolean;
  isFullscreen: boolean;
  iconOnlyMode: boolean;
}): RadialSectorItem[] {
  return [
    {
      id: 'sub:camera',
      label: '相机模式圆环',
      shortLabel: '相机圆环',
      desc: '展开 7 种视角扇区',
      accentHex: '#38bdf8',
    },
    {
      id: 'sub:locomotion',
      label: '运动模式圆环',
      shortLabel: '运动圆环',
      desc: '步行 / 6DoF / 正交',
      accentHex: '#34d399',
    },
    {
      id: 'sub:overlay',
      label: '物理着色圆环',
      shortLabel: '物理场',
      desc: '温度/压力/代谢可视化',
      accentHex: '#f97316',
    },
    {
      id: 'sub:tools',
      label: '快捷工具圆环',
      shortLabel: '快捷工具',
      desc: '雕刻/水体/岩浆/激光',
      accentHex: '#a78bfa',
    },
    {
      id: 'sub:render_style',
      label: '渲染风格圆环',
      shortLabel: '渲染风格',
      desc: '地形算法 / 流体表面模态',
      accentHex: '#0ea5e9',
    },
    {
      id: 'action:share',
      label: '智能分享中心',
      shortLabel: '智能分享',
      desc: '复制直达链接/PWA分享',
      accentHex: '#22d3ee',
    },
    {
      id: 'action:fullscreen',
      label: opts.isFullscreen ? '退出全屏' : '强制全屏',
      shortLabel: opts.isFullscreen ? '退全屏' : '强全屏',
      desc: '切换软件/原生沉浸全屏',
      accentHex: '#10b981',
      active: opts.isFullscreen,
    },
    {
      id: 'action:sim_pause',
      label: opts.simPaused ? '恢复物理模拟' : '冻结物理模拟',
      shortLabel: opts.simPaused ? '恢复模拟' : '冻结模拟',
      accentHex: '#fbbf24',
      active: opts.simPaused,
    },
    {
      id: 'action:native_context_once',
      label: '显示浏览器原生菜单',
      shortLabel: '原生菜单',
      desc: '直接展开原生菜单并放行右键',
      accentHex: '#fbbf24',
    },
  ];
}

export function buildRenderStyleRadialSectors(opts: {
  terrainRenderMode: 'smooth' | 'blocky';
  smoothMeshAlgorithm: SmoothMeshAlgorithm;
  blockyRenderAlgorithm: BlockyRenderAlgorithm;
  fluidRenderStyle: FluidRenderStyle;
}): RadialSectorItem[] {
  const smoothMeta = getSmoothMeshMeta(opts.smoothMeshAlgorithm);
  const blockyMeta = getBlockyRenderMeta(opts.blockyRenderAlgorithm);
  return [
    {
      id: 'terrain_algo:smooth_cycle',
      label: `平滑等值面：${smoothMeta.label}`,
      shortLabel: `平滑·${smoothMeta.shortLabel}`,
      desc: '点击切换平滑地形并在 MC / Surface Nets / MT 间轮换',
      accentHex: smoothMeta.accentHex,
      active: opts.terrainRenderMode === 'smooth',
    },
    ...FLUID_RENDER_STYLE_OPTIONS.map((f) => ({
      id: `fluid:${f.id}`,
      label: f.label,
      shortLabel: f.shortLabel,
      desc: f.desc,
      accentHex: f.accentHex,
      active: opts.fluidRenderStyle === f.id,
    })),
    {
      id: 'terrain_algo:blocky_cycle',
      label: `方块体素：${blockyMeta.label}`,
      shortLabel: `方块·${blockyMeta.shortLabel}`,
      desc: '点击切换方块体素并在 三角面 / GPU实例化 / DDA 间轮换',
      accentHex: blockyMeta.accentHex,
      active: opts.terrainRenderMode === 'blocky',
    },
  ];
}
