import {
  BlockyRenderAlgorithm,
  BLOCKY_RENDER_ALGORITHM_OPTIONS,
  FluidRenderStyle,
  FLUID_RENDER_STYLE_OPTIONS,
  getBlockyRenderMeta,
  getSmoothMeshMeta,
  SmoothMeshAlgorithm,
  SMOOTH_MESH_ALGORITHM_OPTIONS,
} from './renderStyle';
import {
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from './locomotion';
import {
  UI_BUTTON_DISPLAY_MODES,
  UI_ICON_STYLES,
  UiButtonDisplayMode,
  UiIconStyle,
} from './persistence';
import { RENDER_QUALITY_PRESETS, RenderQualityPreset } from './renderQuality';
import { BUILTIN_TOOLS, PlanetToolDef } from './toolRegistry';
import { TerrainOverlayMode, TerrainRenderMode } from './voxelPlanet';
import { CameraMode } from './webgpuScene';

export type RadialMenuGroup =
  | 'camera'
  | 'locomotion'
  | 'overlay'
  | 'tools'
  | 'render_style'
  | 'ui_hub'
  | 'panels'
  | 'modals'
  | 'workspace';

export interface RadialSectorItem {
  id: string;
  label: string;
  shortLabel: string;
  desc?: string;
  accentHex: string;
  active?: boolean;
  disabled?: boolean;
  /** Optional hint for which concentric ring (0 = innermost) this item prefers in multi-ring mode */
  preferredRing?: number;
  /** Optional ToolIcon name for tool/icon rendering */
  toolIconName?: string;
}

export interface RadialGeometryResult {
  index: number;
  dist: number;
  angleRad: number;
  inDeadzone: boolean;
}

export interface RadialRingBandGeometry {
  layerIndex: number;
  innerR: number;
  outerR: number;
  labelR: number;
  slotCount: number;
}

export interface MultiRingRadialGeometry {
  layerCount: number;
  deadzoneR: number;
  innerHubR: number;
  outerR: number;
  svgSize: number;
  rings: RadialRingBandGeometry[];
}

export interface MultiRingSelectionResult {
  layerIndex: number;
  slotIndex: number;
  dist: number;
  angleRad: number;
  inDeadzone: boolean;
  hoveredOutside: boolean;
}

export interface RadialDistributionResult {
  rings: RadialSectorItem[][];
  pageIndex: number;
  pageCount: number;
  totalItems: number;
  visibleCount: number;
  totalCapacity: number;
}

export interface MultiLayerRadialContext {
  cameraMode: CameraMode;
  locomotionMode: PlayerLocomotionMode;
  terrainOverlay: TerrainOverlayMode;
  activeToolId: string;
  simPaused: boolean;
  isFullscreen: boolean;
  zenViewport: boolean;
  iconOnlyMode: boolean;
  buttonDisplayMode: UiButtonDisplayMode;
  uiLayoutMode: UiLayoutMode;
  iconStyle: UiIconStyle;
  terrainRenderMode: TerrainRenderMode;
  smoothMeshAlgorithm: SmoothMeshAlgorithm;
  blockyRenderAlgorithm: BlockyRenderAlgorithm;
  fluidRenderStyle: FluidRenderStyle;
  qualityPreset: RenderQualityPreset;
  touchEnabled: boolean;
  muted: boolean;
  fluidRadialDrag: boolean;
  leftDockOpen: boolean;
  bottomDockOpen: boolean;
  activeRightTab: string | null;
  showCoordGrid: boolean;
  showGravityVectors: boolean;
  wireframe: boolean;
  cutawayActive: boolean;
  orbitUnlocked: boolean;
  pointerLocked: boolean;
  mapsOpen: boolean;
  directorOpen: boolean;
  seedModalOpen: boolean;
  architectureOpen: boolean;
  debugInspectorOpen: boolean;
  customTools?: ReadonlyArray<PlanetToolDef>;
}

export const MIN_RADIAL_LAYERS = 1;
export const MAX_RADIAL_LAYERS = 8;
export const DEFAULT_RADIAL_LAYER_COUNT = 4;
export const MIN_RADIAL_SLOTS_PER_LAYER = 4;
export const MAX_RADIAL_SLOTS_PER_LAYER = 24;
export const DEFAULT_RADIAL_LAYER_SLOT_COUNTS: readonly [number, number, number, number] = [
  8, 12, 16, 18,
];

export interface RadialLayoutPreset {
  readonly id: 'compact_1' | 'dual_2' | 'triple_3' | 'dense_3' | 'quad_4' | 'hex_6' | 'octa_8';
  readonly label: string;
  readonly shortLabel: string;
  readonly layerCount: number;
  readonly slotCounts: readonly [number, number, number, number];
}

export const RADIAL_LAYOUT_PRESETS: ReadonlyArray<RadialLayoutPreset> = [
  {
    id: 'compact_1',
    label: '1级精简',
    shortLabel: '1级·18格',
    layerCount: 1,
    slotCounts: [8, 12, 16, 18],
  },
  {
    id: 'dual_2',
    label: '2级扩展',
    shortLabel: '2级·36格',
    layerCount: 2,
    slotCounts: [8, 12, 16, 18],
  },
  {
    id: 'triple_3',
    label: '3级标准',
    shortLabel: '3级·60格',
    layerCount: 3,
    slotCounts: [8, 12, 16, 18],
  },
  {
    id: 'dense_3',
    label: '3级高密',
    shortLabel: '3级·高密',
    layerCount: 3,
    slotCounts: [10, 16, 20, 22],
  },
  {
    id: 'quad_4',
    label: '4级全览 (默认)',
    shortLabel: '4级·90格',
    layerCount: 4,
    slotCounts: [8, 12, 16, 20],
  },
  {
    id: 'hex_6',
    label: '6级海量蜂窝',
    shortLabel: '6级·168格',
    layerCount: 6,
    slotCounts: [10, 14, 18, 22],
  },
  {
    id: 'octa_8',
    label: '8级极限蜂窝',
    shortLabel: '8级·270格',
    layerCount: 8,
    slotCounts: [12, 16, 20, 24],
  },
];

const TWO_PI = Math.PI * 2;

export function normalizeRadialLayerCount(raw: number | undefined): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) {
    return DEFAULT_RADIAL_LAYER_COUNT;
  }
  return Math.round(Math.min(MAX_RADIAL_LAYERS, Math.max(MIN_RADIAL_LAYERS, raw)));
}

export function normalizeRadialLayerSlotCounts(
  raw: readonly number[] | undefined,
): [number, number, number, number] {
  return [
    clampSlotCount(raw?.[0], DEFAULT_RADIAL_LAYER_SLOT_COUNTS[0]),
    clampSlotCount(raw?.[1], DEFAULT_RADIAL_LAYER_SLOT_COUNTS[1]),
    clampSlotCount(raw?.[2], DEFAULT_RADIAL_LAYER_SLOT_COUNTS[2]),
    clampSlotCount(raw?.[3], DEFAULT_RADIAL_LAYER_SLOT_COUNTS[3]),
  ];
}

function clampSlotCount(raw: number | undefined, fallback: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.round(
    Math.min(MAX_RADIAL_SLOTS_PER_LAYER, Math.max(MIN_RADIAL_SLOTS_PER_LAYER, raw)),
  );
}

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
 * Compute concentric multi-ring band geometry, auto-scaling smoothly if the viewport is compact.
 */
export function computeMultiRingRadialGeometry(opts: {
  layerCount?: number;
  layerSlotCounts?: readonly number[];
  viewportWidth?: number;
  viewportHeight?: number;
  deadzonePx?: number;
}): MultiRingRadialGeometry {
  const layers = normalizeRadialLayerCount(opts.layerCount);
  const slots = normalizeRadialLayerSlotCounts(opts.layerSlotCounts);
  const vw = opts.viewportWidth ?? 1280;
  const vh = opts.viewportHeight ?? 800;
  const baseDeadzone = opts.deadzonePx ?? 22;

  const baseBandsByLayer: Record<number, ReadonlyArray<[number, number]>> = {
    1: [[40, 136]],
    2: [
      [40, 98],
      [101, 166],
    ],
    3: [
      [38, 92],
      [95, 152],
      [155, 218],
    ],
    4: [
      [36, 84],
      [87, 137],
      [140, 193],
      [196, 252],
    ],
  };

  const baseBands: ReadonlyArray<[number, number]> =
    baseBandsByLayer[layers] ??
    Array.from({ length: layers }, (_, idx) => {
      const startR = 34;
      const totalSpan = Math.min(286, 180 + layers * 16);
      const gap = 2.5;
      const bandW = (totalSpan - startR - gap * (layers - 1)) / layers;
      const rIn = startR + idx * (bandW + gap);
      return [rIn, rIn + bandW] as [number, number];
    });
  const rawInnerHubR = baseBands[0][0] - 2;
  const rawOuterR = baseBands[baseBands.length - 1][1];

  // Keep enough vertical breathing room for header & bottom bar on smaller screens
  const maxAllowedR = Math.max(116, Math.min(vw * 0.45, vh * 0.43) - 18);
  const scale = rawOuterR > maxAllowedR ? maxAllowedR / rawOuterR : 1;

  const rings: RadialRingBandGeometry[] = baseBands.map(([rIn, rOut], idx) => {
    const innerR = Math.round(rIn * scale * 10) / 10;
    const outerR = Math.round(rOut * scale * 10) / 10;
    return {
      layerIndex: idx,
      innerR,
      outerR,
      labelR: Math.round(((innerR + outerR) * 0.5) * 10) / 10,
      slotCount: slots[idx] ?? Math.min(MAX_RADIAL_SLOTS_PER_LAYER, 18 + (idx - 3) * 2),
    };
  });

  const outerR = rings[rings.length - 1].outerR;
  const innerHubR = Math.round(rawInnerHubR * scale * 10) / 10;
  const deadzoneR = Math.max(12, Math.round(Math.min(innerHubR - 4, baseDeadzone * scale)));
  const svgSize = Math.ceil(outerR * 2 + 20);

  return {
    layerCount: layers,
    deadzoneR,
    innerHubR,
    outerR,
    svgSize,
    rings,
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
 * Map a pointer/touch position relative to the radial hub center to an active sector index (single ring).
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
 * Resolve pointer/touch coordinate across multiple concentric rings, hitting both ring layer and angular slot.
 */
export function resolveMultiRingRadialSelection(
  pointerX: number,
  pointerY: number,
  centerX: number,
  centerY: number,
  rings: ReadonlyArray<Pick<RadialRingBandGeometry, 'innerR' | 'outerR' | 'slotCount'>>,
  deadzonePx = 22,
): MultiRingSelectionResult {
  const dx = pointerX - centerX;
  const dy = pointerY - centerY;
  const dist = Math.hypot(dx, dy);
  const angleRad = Math.atan2(dy, dx);

  if (rings.length === 0 || dist < deadzonePx) {
    return {
      layerIndex: -1,
      slotIndex: -1,
      dist,
      angleRad,
      inDeadzone: true,
      hoveredOutside: false,
    };
  }

  let matchedLayer = rings.length - 1;
  for (let i = 0; i < rings.length; i++) {
    const nextInner = i + 1 < rings.length ? rings[i + 1].innerR : Number.POSITIVE_INFINITY;
    const midpointBoundary =
      i + 1 < rings.length ? (rings[i].outerR + nextInner) * 0.5 : Number.POSITIVE_INFINITY;
    if (dist <= midpointBoundary) {
      matchedLayer = i;
      break;
    }
  }

  const targetRing = rings[matchedLayer];
  const count = targetRing.slotCount;
  if (count <= 0) {
    return {
      layerIndex: matchedLayer,
      slotIndex: -1,
      dist,
      angleRad,
      inDeadzone: false,
      hoveredOutside: dist > rings[rings.length - 1].outerR,
    };
  }

  const step = TWO_PI / count;
  let cw = angleRad + Math.PI / 2;
  cw = ((cw % TWO_PI) + TWO_PI) % TWO_PI;
  const slotIndex = Math.floor(((cw + step * 0.5) % TWO_PI) / step) % count;

  return {
    layerIndex: matchedLayer,
    slotIndex,
    dist,
    angleRad,
    inDeadzone: false,
    hoveredOutside: dist > rings[rings.length - 1].outerR,
  };
}

/**
 * Distribute a list of RadialSectorItem items across 1..4 configurable concentric rings.
 * Respects exact per-layer button limits (`slotCounts[layerIdx]`) and paginates gracefully when overflowing.
 */
export function distributeSectorsIntoRings(
  items: ReadonlyArray<RadialSectorItem>,
  layerCount: number,
  layerSlotCounts: readonly number[],
  requestedPageIndex = 0,
): RadialDistributionResult {
  const safeLayers = normalizeRadialLayerCount(layerCount);
  const normalizedSlots = normalizeRadialLayerSlotCounts(layerSlotCounts);
  const activeCaps = Array.from(
    { length: safeLayers },
    (_, idx) => normalizedSlots[idx] ?? Math.min(MAX_RADIAL_SLOTS_PER_LAYER, 18 + (idx - 3) * 2),
  );
  const totalCapacity = activeCaps.reduce((acc, v) => acc + v, 0);

  const emptyRings: RadialSectorItem[][] = Array.from({ length: safeLayers }, () => []);
  if (items.length === 0 || totalCapacity <= 0) {
    return {
      rings: emptyRings,
      pageIndex: 0,
      pageCount: 1,
      totalItems: items.length,
      visibleCount: 0,
      totalCapacity,
    };
  }

  const pageCount = Math.max(1, Math.ceil(items.length / totalCapacity));
  const pageIndex = ((requestedPageIndex % pageCount) + pageCount) % pageCount;

  // If items fit within a single multi-layer wheel AND any item carries preferredRing metadata,
  // place them into their preferred concentric layer first and spill smoothly into remaining slots.
  const hasPreferredHints = pageCount === 1 && items.some((it) => it.preferredRing !== undefined);
  if (hasPreferredHints) {
    const rings: RadialSectorItem[][] = Array.from({ length: safeLayers }, () => []);
    const deferred: RadialSectorItem[] = [];
    for (const item of items) {
      const pref =
        typeof item.preferredRing === 'number'
          ? Math.max(0, Math.min(safeLayers - 1, Math.round(item.preferredRing)))
          : 0;
      if (rings[pref].length < activeCaps[pref]) {
        rings[pref].push(item);
      } else {
        deferred.push(item);
      }
    }
    for (const extra of deferred) {
      // Spill outward first, then inward
      let placed = false;
      for (let l = 0; l < safeLayers; l++) {
        if (rings[l].length < activeCaps[l]) {
          rings[l].push(extra);
          placed = true;
          break;
        }
      }
      if (!placed) break;
    }
    const visibleCount = rings.reduce((acc, arr) => acc + arr.length, 0);
    return {
      rings,
      pageIndex: 0,
      pageCount: 1,
      totalItems: items.length,
      visibleCount,
      totalCapacity,
    };
  }

  const start = pageIndex * totalCapacity;
  const slice = items.slice(start, start + totalCapacity);
  const rings: RadialSectorItem[][] = Array.from({ length: safeLayers }, () => []);
  let cursor = 0;
  for (let l = 0; l < safeLayers; l++) {
    const take = slice.slice(cursor, cursor + activeCaps[l]);
    rings[l] = take;
    cursor += take.length;
  }

  return {
    rings,
    pageIndex,
    pageCount,
    totalItems: items.length,
    visibleCount: slice.length,
    totalCapacity,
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
  const half = Math.max(0.03, step * 0.5 - gapRad * 0.5);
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

function isValidRadialGroup(raw: string | null): raw is RadialMenuGroup {
  return (
    raw === 'camera' ||
    raw === 'locomotion' ||
    raw === 'overlay' ||
    raw === 'tools' ||
    raw === 'render_style' ||
    raw === 'ui_hub' ||
    raw === 'panels' ||
    raw === 'modals' ||
    raw === 'workspace'
  );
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
  if (id.startsWith('rail-tab-') || id === 'right-activity-rail') {
    return 'panels';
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
      if (isValidRadialGroup(raw)) {
        return raw;
      }
    }
  }

  let depth = 0;
  while (cur && depth < 8) {
    if (typeof cur.getAttribute === 'function') {
      const explicit = cur.getAttribute('data-radial-group');
      if (isValidRadialGroup(explicit)) {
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
 * (camera, locomotion, overlay, tools, render_style, panels, workspace) where context/radial menus should
 * trigger rapidly; ordinary buttons and blank UI use lengthened thresholds.
 */
export function isSpecialContextTriggerTarget(target: EventTarget | null): boolean {
  const group = resolveRadialGroupFromTarget(target);
  return (
    group === 'camera' ||
    group === 'locomotion' ||
    group === 'overlay' ||
    group === 'tools' ||
    group === 'render_style' ||
    group === 'panels' ||
    group === 'workspace'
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

  const explicitPull =
    typeof triggerEl.closest === 'function' && Boolean(triggerEl.closest('[data-radial-pull="true"]'));

  // Any drag-scrollable toolbar/rail suppresses fluid radial pull-out for all pointers
  // so dragging icons smoothly scrolls instead of spawning the radial wheel.
  if (!explicitPull && Boolean(element.closest('[data-drag-scroll="true"]'))) {
    return false;
  }

  // On touch, allow vertical scroll lists/drawers to scroll normally unless explicitly marked [data-radial-pull="true"]
  if (pointerType === 'touch') {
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

// =============================================================================
// Classic Single-Ring Builders (preserved for backwards-compatible callers/tests)
// =============================================================================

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
    preferredRing: 0,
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
      preferredRing: 0,
    })),
    {
      id: 'action:level_horizon',
      label: '平视归正',
      shortLabel: '平视归正',
      desc: '一键校准地平线',
      accentHex: '#2dd4bf',
      preferredRing: 0,
    },
    {
      id: 'action:toggle_orbit_unlock',
      label: '极点解锁',
      shortLabel: '极点360°',
      desc: '切换极点俯仰限制',
      accentHex: '#fbbf24',
      preferredRing: 0,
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
    preferredRing: 0,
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
      desc: '展开 8 种视角扇区',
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

// =============================================================================
// Multi-Layer Full App Menu Backup Builders (every menu & tool in the app)
// =============================================================================

export function buildPanelsBackupSectors(ctx: MultiLayerRadialContext): RadialSectorItem[] {
  return [
    // Ring 0: Primary Scientific & Engineering Inspector Tabs
    {
      id: 'panel:observatory',
      label: '行星演化观测台',
      shortLabel: '演化观测',
      desc: '板块碰撞热图、因果通量网络、深时曲线',
      accentHex: '#22d3ee',
      active: ctx.activeRightTab === 'observatory',
      preferredRing: 0,
    },
    {
      id: 'panel:gravity',
      label: 'N体引力沙盘',
      shortLabel: '引力沙盘',
      desc: '拉格朗日点、洛希撕裂、行星吸积动力学',
      accentHex: '#38bdf8',
      active: ctx.activeRightTab === 'gravity',
      preferredRing: 0,
    },
    {
      id: 'panel:atmos',
      label: '大气散射与热力学',
      shortLabel: '大气热力',
      desc: '大气散射、积云与三维温度场',
      accentHex: '#0ea5e9',
      active: ctx.activeRightTab === 'atmos',
      preferredRing: 0,
    },
    {
      id: 'panel:metabolism',
      label: '欧拉代谢与地质演化',
      shortLabel: '代谢演化',
      desc: '碳水循环与地质代谢通量',
      accentHex: '#10b981',
      active: ctx.activeRightTab === 'metabolism',
      preferredRing: 0,
    },
    {
      id: 'panel:survey',
      label: '地质测绘工作站',
      shortLabel: '地质测绘',
      desc: '控制点、大圆剖面线、岩芯与罗盘产状',
      accentHex: '#2dd4bf',
      active: ctx.activeRightTab === 'survey',
      preferredRing: 0,
    },
    {
      id: 'panel:studio',
      label: '工具属性与工坊',
      shortLabel: '工具工坊',
      desc: '调节笔刷半径强度并创建自定义工具',
      accentHex: '#f59e0b',
      active: ctx.activeRightTab === 'studio',
      preferredRing: 0,
    },
    {
      id: 'panel:system',
      label: '全局系统设置面板',
      shortLabel: '系统设置',
      desc: '多语言、外设键位、图标风与引擎设置',
      accentHex: '#60a5fa',
      active: ctx.activeRightTab === 'system',
      preferredRing: 0,
    },
    {
      id: 'panel:debug',
      label: '性能与渲染诊断 [F3]',
      shortLabel: '性能诊断',
      desc: '实时帧率、GPU/CPU 管线与体素探针',
      accentHex: '#34d399',
      active: ctx.activeRightTab === 'debug',
      preferredRing: 0,
    },
    // Ring 1: Companion, Dock Controls & Cross-Menu Links
    {
      id: 'panel:companion',
      label: '亲子陪娃探索舱 [F6]',
      shortLabel: '亲子陪娃',
      desc: '儿童安全锁、绘本故事、寻宝与勋章',
      accentHex: '#fbbf24',
      active: ctx.activeRightTab === 'companion',
      preferredRing: 1,
    },
    {
      id: 'panel:close',
      label: '收起右侧检查器',
      shortLabel: '收起右栏',
      desc: '关闭当前展开的右侧工程检查面板',
      accentHex: '#94a3b8',
      active: ctx.activeRightTab === null,
      preferredRing: 1,
    },
    {
      id: 'action:toggle_left_dock',
      label: ctx.leftDockOpen ? '隐藏左侧工具栏' : '显示左侧工具栏',
      shortLabel: ctx.leftDockOpen ? '隐藏左栏' : '显示左栏',
      desc: '切换工作台左侧体素雕刻工具栏显隐',
      accentHex: '#38bdf8',
      active: ctx.leftDockOpen,
      preferredRing: 1,
    },
    {
      id: 'action:toggle_bottom_dock',
      label: ctx.bottomDockOpen ? '隐藏底部材质栏' : '显示底部材质栏',
      shortLabel: ctx.bottomDockOpen ? '隐藏底栏' : '显示底栏',
      desc: '切换工作台底部矿物、笔刷与快捷动作条',
      accentHex: '#34d399',
      active: ctx.bottomDockOpen,
      preferredRing: 1,
    },
    {
      id: 'sub:modals',
      label: '全部模态弹窗菜单',
      shortLabel: '弹窗总集',
      desc: '种子库/地图/导演/架构/图谱/暂停菜单',
      accentHex: '#a78bfa',
      preferredRing: 1,
    },
    {
      id: 'sub:workspace',
      label: '界面布局与图标风格',
      shortLabel: '界面风格',
      desc: '4套布局 / 10套图标风格 / 文字显隐',
      accentHex: '#f472b6',
      preferredRing: 1,
    },
    {
      id: 'sub:tools',
      label: '全套体素工具轮盘',
      shortLabel: '全部工具',
      desc: '浏览并切换全部 43+ 内置与自定义工具',
      accentHex: '#f97316',
      preferredRing: 1,
    },
    {
      id: 'sub:ui_hub',
      label: '返回总控备份圆盘',
      shortLabel: '返回总盘',
      desc: '回到多环总控中心',
      accentHex: '#cbd5e1',
      preferredRing: 1,
    },
  ];
}

export function buildModalsBackupSectors(ctx: MultiLayerRadialContext): RadialSectorItem[] {
  return [
    // Ring 0: Primary Modals
    {
      id: 'modal:seed',
      label: '星球种子与存档管理',
      shortLabel: '种子存档',
      desc: '生成新星球种子、读取/保存快照存档',
      accentHex: '#10b981',
      active: ctx.seedModalOpen,
      preferredRing: 0,
    },
    {
      id: 'modal:maps',
      label: '行星投影世界地图',
      shortLabel: '世界地图',
      desc: '等距投影地形图、控制点定位与瞬移',
      accentHex: '#38bdf8',
      active: ctx.mapsOpen,
      preferredRing: 0,
    },
    {
      id: 'modal:director',
      label: '导演运镜时间轴',
      shortLabel: '导演模式',
      desc: '关键帧摄像机运镜与高清成片录制',
      accentHex: '#f472b6',
      active: ctx.directorOpen,
      preferredRing: 0,
    },
    {
      id: 'modal:semantic_mesh',
      label: '语义网状图谱搜索 [Ctrl+K]',
      shortLabel: '网状图谱',
      desc: '全功能图谱节点检索与一键执行',
      accentHex: '#a78bfa',
      preferredRing: 0,
    },
    {
      id: 'modal:architecture',
      label: '仿真架构蓝图观测',
      shortLabel: '架构蓝图',
      desc: '实时查看并启停物理子系统耦合管线',
      accentHex: '#22d3ee',
      active: ctx.architectureOpen,
      preferredRing: 0,
    },
    {
      id: 'modal:pause',
      label: '暂停与会话总菜单 [Esc]',
      shortLabel: '暂停总单',
      desc: '打开完整暂停菜单与重置选项',
      accentHex: '#fbbf24',
      preferredRing: 0,
    },
    {
      id: 'modal:share',
      label: '智能分享与直达链接',
      shortLabel: '智能分享',
      desc: '复制当前种子直达 URL / PWA 安装分享',
      accentHex: '#0ea5e9',
      preferredRing: 0,
    },
    {
      id: 'modal:debug_inspector',
      label: 'UI 指针调试检视器',
      shortLabel: 'UI调试器',
      desc: '点选界面按钮微调排版与着色属性',
      accentHex: '#34d399',
      active: ctx.debugInspectorOpen,
      preferredRing: 0,
    },
    // Ring 1: Scene Actions & Safety Controls
    {
      id: 'action:quick_save',
      label: '一键快速保存存档',
      shortLabel: '快速保存',
      desc: '将当前体素行星与流体立即存入槽位',
      accentHex: '#10b981',
      preferredRing: 1,
    },
    {
      id: 'action:screenshot',
      label: '纯净无HUD截屏 [F10]',
      shortLabel: '纯净截屏',
      desc: '捕捉无界面遮挡的高清三维视口画面',
      accentHex: '#38bdf8',
      preferredRing: 1,
    },
    {
      id: 'action:undo',
      label: '撤销上一步操作 [Ctrl+Z]',
      shortLabel: '撤销',
      desc: '回退体素地形修改',
      accentHex: '#cbd5e1',
      preferredRing: 1,
    },
    {
      id: 'action:redo',
      label: '重做操作 [Ctrl+Y]',
      shortLabel: '重做',
      desc: '恢复已撤销的地形编辑',
      accentHex: '#cbd5e1',
      preferredRing: 1,
    },
    {
      id: 'action:clear_water',
      label: '一键抽干行星全部水体',
      shortLabel: '清空水体',
      desc: '移除当前全部 SPH 液态水粒子',
      accentHex: '#0ea5e9',
      preferredRing: 1,
    },
    {
      id: 'action:reset_planet',
      label: '按当前种子重置行星',
      shortLabel: '重置行星',
      desc: '重新生成原始未破坏行星地形',
      accentHex: '#f97316',
      preferredRing: 1,
    },
    {
      id: 'action:native_context_once',
      label: '浏览器原生右键菜单',
      shortLabel: '原生菜单',
      desc: '打开浏览器原生工具面板并放行下次右键',
      accentHex: '#fbbf24',
      preferredRing: 1,
    },
    {
      id: 'action:return_title',
      label: '返回初始开始界面',
      shortLabel: '返回标题',
      desc: '退出沙盒工作区回到开始引导页',
      accentHex: '#f43f5e',
      preferredRing: 1,
    },
    {
      id: 'sub:panels',
      label: '右侧检查器栏菜单',
      shortLabel: '检查器栏',
      accentHex: '#22d3ee',
      preferredRing: 2,
    },
    {
      id: 'sub:workspace',
      label: '界面布局与图标菜单',
      shortLabel: '界面风格',
      accentHex: '#a78bfa',
      preferredRing: 2,
    },
  ];
}

export function buildWorkspaceBackupSectors(ctx: MultiLayerRadialContext): RadialSectorItem[] {
  const layoutItems: RadialSectorItem[] = UI_LAYOUT_MODE_META.map((m) => ({
    id: `layout:${m.id}`,
    label: `布局：${m.label}`,
    shortLabel: m.shortLabel,
    desc: m.desc,
    accentHex: '#38bdf8',
    active: ctx.uiLayoutMode === m.id,
    preferredRing: 0,
  }));

  const displayItems: RadialSectorItem[] = UI_BUTTON_DISPLAY_MODES.map((d) => ({
    id: `display:${d.id}`,
    label: `按钮显隐：${d.label}`,
    shortLabel: d.shortLabel,
    desc: d.desc,
    accentHex: '#2dd4bf',
    active: ctx.buttonDisplayMode === d.id,
    preferredRing: 0,
  }));

  const systemToggles: RadialSectorItem[] = [
    {
      id: 'action:fullscreen',
      label: ctx.isFullscreen ? '退出全屏' : '强制全屏',
      shortLabel: ctx.isFullscreen ? '退全屏' : '强全屏',
      desc: '切换浏览器原生/沉浸软件全屏',
      accentHex: '#10b981',
      active: ctx.isFullscreen,
      preferredRing: 0,
    },
    {
      id: 'action:zen',
      label: ctx.zenViewport ? '退出纯享无HUD模式' : '进入纯享无HUD模式',
      shortLabel: ctx.zenViewport ? '退纯享' : '纯享视口',
      desc: '隐藏全部UI仅保留三维视口',
      accentHex: '#34d399',
      active: ctx.zenViewport,
      preferredRing: 1,
    },
    {
      id: 'action:mute',
      label: ctx.muted ? '取消静音 (恢复音效)' : '静音开关',
      shortLabel: ctx.muted ? '已静音' : '音效开',
      desc: '切换物理碰撞与环境音开关',
      accentHex: '#fbbf24',
      active: !ctx.muted,
      preferredRing: 1,
    },
    {
      id: 'action:touch_toggle',
      label: ctx.touchEnabled ? '关闭虚拟触屏摇杆' : '开启虚拟触屏摇杆',
      shortLabel: '触屏摇杆',
      desc: '切换屏幕双摇杆与快捷触控按钮叠加',
      accentHex: '#a78bfa',
      active: ctx.touchEnabled,
      preferredRing: 1,
    },
    {
      id: 'action:fluid_radial',
      label: ctx.fluidRadialDrag ? '流畅拖出圆环: 已开启' : '流畅拖出圆环: 已关闭',
      shortLabel: ctx.fluidRadialDrag ? '流畅拖:开' : '流畅拖:关',
      desc: '从UI按钮直接向外拉出圆环菜单',
      accentHex: '#22d3ee',
      active: ctx.fluidRadialDrag,
      preferredRing: 1,
    },
    {
      id: 'action:toggle_left_dock',
      label: ctx.leftDockOpen ? '收起左侧工具栏' : '展开左侧工具栏',
      shortLabel: '左侧工具',
      accentHex: '#38bdf8',
      active: ctx.leftDockOpen,
      preferredRing: 1,
    },
    {
      id: 'action:toggle_bottom_dock',
      label: ctx.bottomDockOpen ? '收起底部材质栏' : '展开底部材质栏',
      shortLabel: '底部材质',
      accentHex: '#10b981',
      active: ctx.bottomDockOpen,
      preferredRing: 1,
    },
    {
      id: 'panel:system',
      label: '打开完整系统设置',
      shortLabel: '系统设置',
      accentHex: '#60a5fa',
      preferredRing: 1,
    },
  ];

  // Ring 2+: All 10 UI Icon Styles!
  const iconStyleItems: RadialSectorItem[] = UI_ICON_STYLES.map((st) => ({
    id: `icon_style:${st.id}`,
    label: `图标风格：${st.label}`,
    shortLabel: `风·${st.shortLabel}`,
    desc: st.desc,
    accentHex:
      st.id === 'cad_eng'
        ? '#38bdf8'
        : st.id === 'cad_eng_light'
          ? '#0284c7'
          : st.id === 'geo_square'
            ? '#22d3ee'
            : st.id === 'stained_glass'
              ? '#f472b6'
              : st.id === 'full_art_tile'
                ? '#f59e0b'
                : st.id === 'gouache_print'
                  ? '#10b981'
                  : '#a78bfa',
    active: ctx.iconStyle === st.id,
    preferredRing: 2,
  }));

  return [...layoutItems, ...displayItems, ...systemToggles, ...iconStyleItems];
}

export function buildAllToolsMultiLayerSectors(
  activeToolId: string,
  customTools: ReadonlyArray<PlanetToolDef> = [],
): RadialSectorItem[] {
  const all = [...BUILTIN_TOOLS, ...customTools];
  const groupRing: Record<string, number> = {
    inspect: 0,
    sculpt: 1,
    pierce: 1,
    cataclysm: 2,
    paint: 2,
    custom: 3,
  };
  return all.map((t) => ({
    id: `tool:${t.id}`,
    label: t.name,
    shortLabel: t.name.slice(0, 4),
    desc: t.desc,
    accentHex: t.attributes.colorHex || '#38bdf8',
    active: activeToolId === t.id,
    preferredRing: groupRing[t.group] ?? 2,
    toolIconName: t.iconName,
  }));
}

export function buildFullUiHubBackupSectors(ctx: MultiLayerRadialContext): RadialSectorItem[] {
  // Layer 0 (Inner Ring, 8 items): Core Category Sub-Menus covering 100% of the app
  const ring0: RadialSectorItem[] = [
    {
      id: 'sub:tools',
      label: '全套工具轮盘 (43+)',
      shortLabel: '全套工具',
      desc: '覆盖雕刻/激光/天灾/水霜/测绘/星系全部工具',
      accentHex: '#f97316',
      preferredRing: 0,
    },
    {
      id: 'sub:panels',
      label: '工程检查器面板集',
      shortLabel: '检查面板',
      desc: '观测/引力/大气/代谢/测绘/工坊/系统/性能/陪娃',
      accentHex: '#22d3ee',
      preferredRing: 0,
    },
    {
      id: 'sub:modals',
      label: '全局弹窗与存档菜单',
      shortLabel: '弹窗总集',
      desc: '种子存档/世界地图/导演/图谱/架构/暂停/分享',
      accentHex: '#a78bfa',
      preferredRing: 0,
    },
    {
      id: 'sub:camera',
      label: '相机视角圆环',
      shortLabel: '相机视角',
      desc: '探索/第一人称/轨道/微距/FPS/降落/透视/复眼',
      accentHex: '#38bdf8',
      preferredRing: 0,
    },
    {
      id: 'sub:locomotion',
      label: '运动控制圆环',
      shortLabel: '运动模式',
      desc: '步行喷气/矢量6DoF/XYZ正交 + 平视/极点',
      accentHex: '#34d399',
      preferredRing: 0,
    },
    {
      id: 'sub:overlay',
      label: '物理场与透视可视化',
      shortLabel: '物理着色',
      desc: '材质/温度/压力/层析/LOD/代谢 + 剖面/网格',
      accentHex: '#fbbf24',
      preferredRing: 0,
    },
    {
      id: 'sub:render_style',
      label: '渲染管线与画质圆环',
      shortLabel: '渲染画质',
      desc: '平滑/方块算法 + 6种流体 + 5档画质预设',
      accentHex: '#0ea5e9',
      preferredRing: 0,
    },
    {
      id: 'sub:workspace',
      label: '界面布局与图标风格',
      shortLabel: '界面风格',
      desc: '4套布局 / 10套图标风格 / 文字显隐 / 视口开关',
      accentHex: '#f472b6',
      preferredRing: 0,
    },
  ];

  // Layer 1 (Middle Ring, 12 items): Direct Panel & Major Modal Shortcuts
  const ring1: RadialSectorItem[] = [
    {
      id: 'panel:observatory',
      label: '行星演化观测台',
      shortLabel: '演化观测',
      accentHex: '#22d3ee',
      active: ctx.activeRightTab === 'observatory',
      preferredRing: 1,
    },
    {
      id: 'panel:gravity',
      label: 'N体引力沙盘',
      shortLabel: '引力沙盘',
      accentHex: '#38bdf8',
      active: ctx.activeRightTab === 'gravity',
      preferredRing: 1,
    },
    {
      id: 'panel:atmos',
      label: '大气热力学',
      shortLabel: '大气热力',
      accentHex: '#0ea5e9',
      active: ctx.activeRightTab === 'atmos',
      preferredRing: 1,
    },
    {
      id: 'panel:metabolism',
      label: '欧拉代谢演化',
      shortLabel: '代谢演化',
      accentHex: '#10b981',
      active: ctx.activeRightTab === 'metabolism',
      preferredRing: 1,
    },
    {
      id: 'panel:survey',
      label: '地质测绘工作站',
      shortLabel: '地质测绘',
      accentHex: '#2dd4bf',
      active: ctx.activeRightTab === 'survey',
      preferredRing: 1,
    },
    {
      id: 'panel:studio',
      label: '工具属性工坊',
      shortLabel: '工具工坊',
      accentHex: '#f59e0b',
      active: ctx.activeRightTab === 'studio',
      preferredRing: 1,
    },
    {
      id: 'panel:system',
      label: '全局系统设置',
      shortLabel: '系统设置',
      accentHex: '#60a5fa',
      active: ctx.activeRightTab === 'system',
      preferredRing: 1,
    },
    {
      id: 'panel:debug',
      label: '性能诊断 [F3]',
      shortLabel: '性能诊断',
      accentHex: '#34d399',
      active: ctx.activeRightTab === 'debug',
      preferredRing: 1,
    },
    {
      id: 'modal:seed',
      label: '种子与存档库',
      shortLabel: '种子存档',
      accentHex: '#10b981',
      active: ctx.seedModalOpen,
      preferredRing: 1,
    },
    {
      id: 'modal:maps',
      label: '世界投影地图',
      shortLabel: '世界地图',
      accentHex: '#38bdf8',
      active: ctx.mapsOpen,
      preferredRing: 1,
    },
    {
      id: 'modal:director',
      label: '导演运镜工作室',
      shortLabel: '导演模式',
      accentHex: '#f472b6',
      active: ctx.directorOpen,
      preferredRing: 1,
    },
    {
      id: 'modal:semantic_mesh',
      label: '网状图谱搜索 [Ctrl+K]',
      shortLabel: '网状图谱',
      accentHex: '#a78bfa',
      preferredRing: 1,
    },
  ];

  // Layer 2 (Outer Ring, 16 items): High-frequency Quick Actions & Remaining Menus
  const ring2: RadialSectorItem[] = [
    {
      id: 'modal:architecture',
      label: '系统架构蓝图',
      shortLabel: '架构蓝图',
      accentHex: '#22d3ee',
      active: ctx.architectureOpen,
      preferredRing: 2,
    },
    {
      id: 'modal:pause',
      label: '暂停总菜单 [Esc]',
      shortLabel: '暂停菜单',
      accentHex: '#fbbf24',
      preferredRing: 2,
    },
    {
      id: 'modal:share',
      label: '智能分享中心',
      shortLabel: '智能分享',
      accentHex: '#0ea5e9',
      preferredRing: 2,
    },
    {
      id: 'panel:companion',
      label: '亲子陪娃探索舱 [F6]',
      shortLabel: '亲子陪娃',
      accentHex: '#fbbf24',
      active: ctx.activeRightTab === 'companion',
      preferredRing: 2,
    },
    {
      id: 'action:undo',
      label: '撤销操作',
      shortLabel: '撤销',
      accentHex: '#cbd5e1',
      preferredRing: 2,
    },
    {
      id: 'action:redo',
      label: '重做操作',
      shortLabel: '重做',
      accentHex: '#cbd5e1',
      preferredRing: 2,
    },
    {
      id: 'action:quick_save',
      label: '快速保存存档',
      shortLabel: '快速保存',
      accentHex: '#10b981',
      preferredRing: 2,
    },
    {
      id: 'action:screenshot',
      label: '纯净截屏 [F10]',
      shortLabel: '截屏',
      accentHex: '#38bdf8',
      preferredRing: 2,
    },
    {
      id: 'action:sim_pause',
      label: ctx.simPaused ? '恢复物理模拟' : '冻结物理模拟',
      shortLabel: ctx.simPaused ? '恢复模拟' : '冻结模拟',
      accentHex: '#fbbf24',
      active: ctx.simPaused,
      preferredRing: 2,
    },
    {
      id: 'action:step_once',
      label: '单步步进模拟',
      shortLabel: '单步步进',
      accentHex: '#34d399',
      preferredRing: 2,
    },
    {
      id: 'action:fullscreen',
      label: ctx.isFullscreen ? '退出全屏' : '强制全屏',
      shortLabel: ctx.isFullscreen ? '退全屏' : '强全屏',
      accentHex: '#10b981',
      active: ctx.isFullscreen,
      preferredRing: 2,
    },
    {
      id: 'action:zen',
      label: ctx.zenViewport ? '退出纯享全屏' : '纯享无HUD模式',
      shortLabel: ctx.zenViewport ? '退纯享' : '纯享视口',
      accentHex: '#2dd4bf',
      active: ctx.zenViewport,
      preferredRing: 2,
    },
    {
      id: 'action:cutaway',
      label: '切换行星剖面切片',
      shortLabel: '剖面切片',
      accentHex: '#e879f9',
      active: ctx.cutawayActive,
      preferredRing: 2,
    },
    {
      id: 'action:coord_grid',
      label: '切换球面经纬网格',
      shortLabel: '经纬网格',
      accentHex: '#38bdf8',
      active: ctx.showCoordGrid,
      preferredRing: 2,
    },
    {
      id: 'action:wireframe',
      label: '切换线框渲染模式',
      shortLabel: '线框模式',
      accentHex: '#f59e0b',
      active: ctx.wireframe,
      preferredRing: 2,
    },
    {
      id: 'action:native_context_once',
      label: '显示浏览器原生菜单',
      shortLabel: '原生菜单',
      accentHex: '#fbbf24',
      preferredRing: 2,
    },
  ];

  // Layer 3 (4th Ring when 4 layers enabled, or overflows cleanly to Page 2)
  const ring3: RadialSectorItem[] = [
    {
      id: 'action:cycle_layout',
      label: '轮换界面布局 [F4]',
      shortLabel: '切布局',
      accentHex: '#38bdf8',
      preferredRing: 3,
    },
    {
      id: 'action:cycle_icon_style',
      label: '轮换图标风格',
      shortLabel: '切图标风',
      accentHex: '#a78bfa',
      preferredRing: 3,
    },
    {
      id: 'action:cycle_btn_display',
      label: '轮换图标/文字显隐 [F8]',
      shortLabel: '显隐模式',
      accentHex: '#2dd4bf',
      preferredRing: 3,
    },
    {
      id: 'action:mute',
      label: ctx.muted ? '恢复音频音效' : '静音开关',
      shortLabel: ctx.muted ? '已静音' : '音效开',
      accentHex: '#fbbf24',
      active: !ctx.muted,
      preferredRing: 3,
    },
    {
      id: 'action:touch_toggle',
      label: '切换虚拟触屏摇杆',
      shortLabel: '触屏摇杆',
      accentHex: '#a78bfa',
      active: ctx.touchEnabled,
      preferredRing: 3,
    },
    {
      id: 'action:toggle_left_dock',
      label: ctx.leftDockOpen ? '隐藏左侧工具栏' : '显示左侧工具栏',
      shortLabel: '左工具栏',
      accentHex: '#38bdf8',
      active: ctx.leftDockOpen,
      preferredRing: 3,
    },
    {
      id: 'action:toggle_bottom_dock',
      label: ctx.bottomDockOpen ? '隐藏底部材质条' : '显示底部材质条',
      shortLabel: '底材质条',
      accentHex: '#10b981',
      active: ctx.bottomDockOpen,
      preferredRing: 3,
    },
    {
      id: 'action:level_horizon',
      label: '平视归正地平线 [\\]',
      shortLabel: '平视归正',
      accentHex: '#2dd4bf',
      preferredRing: 3,
    },
    {
      id: 'action:focus_camera',
      label: '聚焦指针处 [F]',
      shortLabel: '聚焦视角',
      accentHex: '#38bdf8',
      preferredRing: 3,
    },
    {
      id: 'action:pointer_lock',
      label: ctx.pointerLocked ? '解锁准星视角' : '锁定准星视角',
      shortLabel: ctx.pointerLocked ? '解锁准星' : '锁准星',
      accentHex: '#f59e0b',
      active: ctx.pointerLocked,
      preferredRing: 3,
    },
    {
      id: 'action:gravity_vectors',
      label: '切换重力矢量箭头',
      shortLabel: '重力矢量',
      accentHex: '#34d399',
      active: ctx.showGravityVectors,
      preferredRing: 3,
    },
    {
      id: 'modal:debug_inspector',
      label: 'UI 指针调试检视器',
      shortLabel: 'UI调试',
      accentHex: '#34d399',
      active: ctx.debugInspectorOpen,
      preferredRing: 3,
    },
    {
      id: 'action:clear_water',
      label: '抽干行星全部液态水',
      shortLabel: '清空水体',
      accentHex: '#0ea5e9',
      preferredRing: 3,
    },
    {
      id: 'action:reset_planet',
      label: '重置当前行星地形',
      shortLabel: '重置行星',
      accentHex: '#f97316',
      preferredRing: 3,
    },
    {
      id: 'action:return_title',
      label: '返回开始界面',
      shortLabel: '回标题页',
      accentHex: '#f43f5e',
      preferredRing: 3,
    },
    {
      id: 'tool:carve',
      label: '快捷工具：挖矿雕刻',
      shortLabel: '雕刻工具',
      accentHex: '#f97316',
      active: ctx.activeToolId === 'carve',
      preferredRing: 3,
    },
    {
      id: 'tool:water',
      label: '快捷工具：流体注水',
      shortLabel: '注水工具',
      accentHex: '#0ea5e9',
      active: ctx.activeToolId === 'water',
      preferredRing: 3,
    },
    {
      id: 'tool:probe',
      label: '快捷工具：吸管探针',
      shortLabel: '探针工具',
      accentHex: '#38bdf8',
      active: ctx.activeToolId === 'probe',
      preferredRing: 3,
    },
  ];

  return [...ring0, ...ring1, ...ring2, ...ring3];
}

export function buildMultiLayerRadialSectors(
  group: RadialMenuGroup,
  ctx: MultiLayerRadialContext,
): RadialSectorItem[] {
  switch (group) {
    case 'panels':
      return buildPanelsBackupSectors(ctx);
    case 'modals':
      return buildModalsBackupSectors(ctx);
    case 'workspace':
      return buildWorkspaceBackupSectors(ctx);
    case 'tools':
      return buildAllToolsMultiLayerSectors(ctx.activeToolId, ctx.customTools ?? []);
    case 'camera':
      return [
        ...buildCameraRadialSectors(ctx.cameraMode),
        {
          id: 'action:level_horizon',
          label: '平视归正地平线 [\\]',
          shortLabel: '平视归正',
          accentHex: '#2dd4bf',
          preferredRing: 1,
        },
        {
          id: 'action:focus_camera',
          label: '聚焦指针处 [F]',
          shortLabel: '聚焦此处',
          accentHex: '#38bdf8',
          preferredRing: 1,
        },
        {
          id: 'action:pointer_lock',
          label: ctx.pointerLocked ? '解锁准星视角' : '锁定准星视角',
          shortLabel: ctx.pointerLocked ? '解锁准星' : '锁准星',
          accentHex: '#f59e0b',
          active: ctx.pointerLocked,
          preferredRing: 1,
        },
        {
          id: 'action:toggle_orbit_unlock',
          label: '极点 360° 俯仰解锁',
          shortLabel: '极点解锁',
          accentHex: '#fbbf24',
          active: ctx.orbitUnlocked,
          preferredRing: 1,
        },
        {
          id: 'action:coord_grid',
          label: '球面经纬网格',
          shortLabel: '经纬网格',
          accentHex: '#38bdf8',
          active: ctx.showCoordGrid,
          preferredRing: 1,
        },
        {
          id: 'sub:locomotion',
          label: '切换至运动模式圆环',
          shortLabel: '运动圆环',
          accentHex: '#34d399',
          preferredRing: 1,
        },
        {
          id: 'sub:overlay',
          label: '切换至物理着色圆环',
          shortLabel: '物理着色',
          accentHex: '#f97316',
          preferredRing: 1,
        },
      ];
    case 'locomotion':
      return [
        ...buildLocomotionRadialSectors(ctx.locomotionMode),
        {
          id: 'action:focus_camera',
          label: '聚焦指针处 [F]',
          shortLabel: '聚焦此处',
          accentHex: '#38bdf8',
          preferredRing: 1,
        },
        {
          id: 'action:pointer_lock',
          label: ctx.pointerLocked ? '解锁准星' : '锁定准星',
          shortLabel: ctx.pointerLocked ? '解锁准星' : '锁准星',
          accentHex: '#f59e0b',
          active: ctx.pointerLocked,
          preferredRing: 1,
        },
        {
          id: 'action:touch_toggle',
          label: '触屏虚拟摇杆',
          shortLabel: '触屏摇杆',
          accentHex: '#a78bfa',
          active: ctx.touchEnabled,
          preferredRing: 1,
        },
        {
          id: 'sub:camera',
          label: '切换至相机视角圆环',
          shortLabel: '相机圆环',
          accentHex: '#38bdf8',
          preferredRing: 1,
        },
      ];
    case 'overlay':
      return [
        ...buildOverlayRadialSectors(ctx.terrainOverlay),
        {
          id: 'action:cutaway',
          label: '切换行星剖面切片',
          shortLabel: '剖面切片',
          accentHex: '#e879f9',
          active: ctx.cutawayActive,
          preferredRing: 1,
        },
        {
          id: 'action:coord_grid',
          label: '切换经纬网格',
          shortLabel: '经纬网格',
          accentHex: '#38bdf8',
          active: ctx.showCoordGrid,
          preferredRing: 1,
        },
        {
          id: 'action:wireframe',
          label: '切换线框模式',
          shortLabel: '线框模式',
          accentHex: '#f59e0b',
          active: ctx.wireframe,
          preferredRing: 1,
        },
        {
          id: 'action:gravity_vectors',
          label: '切换重力矢量箭头',
          shortLabel: '重力矢量',
          accentHex: '#34d399',
          active: ctx.showGravityVectors,
          preferredRing: 1,
        },
        {
          id: 'sub:render_style',
          label: '渲染管线与画质',
          shortLabel: '渲染画质',
          accentHex: '#0ea5e9',
          preferredRing: 1,
        },
      ];
    case 'render_style': {
      const base = buildRenderStyleRadialSectors({
        terrainRenderMode: ctx.terrainRenderMode,
        smoothMeshAlgorithm: ctx.smoothMeshAlgorithm,
        blockyRenderAlgorithm: ctx.blockyRenderAlgorithm,
        fluidRenderStyle: ctx.fluidRenderStyle,
      }).map((item) => ({ ...item, preferredRing: 0 }));

      const smoothExplicit: RadialSectorItem[] = SMOOTH_MESH_ALGORITHM_OPTIONS.map((opt) => ({
        id: `smooth_algo:${opt.id}`,
        label: `平滑：${opt.label}`,
        shortLabel: opt.shortLabel,
        desc: opt.desc,
        accentHex: opt.accentHex,
        active: ctx.terrainRenderMode === 'smooth' && ctx.smoothMeshAlgorithm === opt.id,
        preferredRing: 1,
      }));

      const blockyExplicit: RadialSectorItem[] = BLOCKY_RENDER_ALGORITHM_OPTIONS.map((opt) => ({
        id: `blocky_algo:${opt.id}`,
        label: `方块：${opt.label}`,
        shortLabel: opt.shortLabel,
        desc: opt.desc,
        accentHex: opt.accentHex,
        active: ctx.terrainRenderMode === 'blocky' && ctx.blockyRenderAlgorithm === opt.id,
        preferredRing: 1,
      }));

      const qualityItems: RadialSectorItem[] = RENDER_QUALITY_PRESETS.map((q) => ({
        id: `quality:${q.id}`,
        label: `画质预设：${q.label}`,
        shortLabel: q.shortLabel,
        desc: q.desc,
        accentHex:
          q.id === 'offline_raytraced'
            ? '#f43f5e'
            : q.id === 'cinematic'
              ? '#a855f7'
              : q.id === 'high'
                ? '#38bdf8'
                : q.id === 'balanced'
                  ? '#10b981'
                  : '#94a3b8',
        active: ctx.qualityPreset === q.id,
        preferredRing: 2,
      }));

      const extras: RadialSectorItem[] = [
        {
          id: 'action:wireframe',
          label: '线框几何叠加',
          shortLabel: '线框叠加',
          accentHex: '#f59e0b',
          active: ctx.wireframe,
          preferredRing: 2,
        },
        {
          id: 'action:cutaway',
          label: '剖面内部透视',
          shortLabel: '剖面切片',
          accentHex: '#e879f9',
          active: ctx.cutawayActive,
          preferredRing: 2,
        },
        {
          id: 'panel:debug',
          label: '打开图形诊断面板',
          shortLabel: '性能面板',
          accentHex: '#34d399',
          preferredRing: 2,
        },
      ];

      return [...base, ...smoothExplicit, ...blockyExplicit, ...qualityItems, ...extras];
    }
    case 'ui_hub':
    default:
      return buildFullUiHubBackupSectors(ctx);
  }
}

// =============================================================================
// Mode 2: Dense Fisheye Micro-Button Radial Constellation Engine
// =============================================================================

export interface FisheyeConstellationGeometry {
  layerCount: number;
  hexRingCount: number;
  hexPitch: number;
  deadzoneR: number;
  innerHubR: number;
  outerR: number;
  svgSize: number;
  ringRadii: number[];
  ringCapacities: number[];
  lensRadius: number;
  minScale: number;
  maxScale: number;
  baseButtonRadius: number;
  minGapPx: number;
}

export interface FisheyeNodeLayout {
  index: number;
  item: RadialSectorItem;
  layerIndex: number;
  slotIndex: number;
  slotCount: number;
  hexQ: number;
  hexR: number;
  baseX: number;
  baseY: number;
  radius: number;
  angleRad: number;
}

export interface FisheyeConstellationLayout {
  geometry: FisheyeConstellationGeometry;
  nodes: FisheyeNodeLayout[];
  pageIndex: number;
  pageCount: number;
  totalItems: number;
  totalCapacity: number;
}

export interface FisheyeNodeTransform {
  x: number;
  y: number;
  scale: number;
  focusWeight: number;
  distToPointer: number;
  zIndex: number;
}

export interface FisheyeSelectionResult {
  nodeIndex: number;
  dist: number;
  angleRad: number;
  inDeadzone: boolean;
  hoveredOutside: boolean;
}

const SQRT3_OVER_2 = Math.sqrt(3) * 0.5;
const HEX_WALK_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];

/**
 * Generate axial coordinates (q, r) for pointy-top hex ring k (k >= 1),
 * walking clockwise from the upper-left corner so each ring has exactly 6*k cells
 * forming an approximate circle around the origin.
 */
function generateHexRingCoords(ring: number): Array<[number, number]> {
  const coords: Array<[number, number]> = [];
  if (ring <= 0) {
    coords.push([0, 0]);
    return coords;
  }
  let q = 0;
  let r = -ring;
  for (let side = 0; side < 6; side++) {
    const [dq, dr] = HEX_WALK_DIRS[side];
    for (let step = 0; step < ring; step++) {
      coords.push([q, r]);
      q += dq;
      r += dr;
    }
  }
  return coords;
}

export function computeFisheyeConstellationGeometry(opts: {
  layerCount?: number;
  layerSlotCounts?: readonly number[];
  viewportWidth?: number;
  viewportHeight?: number;
  deadzonePx?: number;
}): FisheyeConstellationGeometry {
  const layers = normalizeRadialLayerCount(opts.layerCount);
  const vw = opts.viewportWidth ?? 1280;
  const vh = opts.viewportHeight ?? 800;
  const baseDeadzone = opts.deadzonePx ?? 20;

  // Map 1..8 user level settings to 2..9 concentric hexagonal rings:
  // 1=>18, 2=>36, 3=>60, 4=>90, 5=>126, 6=>168, 7=>216, 8=>270 hex cells
  const hexRingCount = Math.min(9, layers + 1);
  const ringCapacities = Array.from({ length: hexRingCount }, (_, i) => (i + 1) * 6);

  // Comfortable pointy-top hex center-to-center pitch at desktop scale (scales down smoothly on high rings)
  const rawPitch =
    hexRingCount >= 9
      ? 29
      : hexRingCount >= 8
        ? 32
        : hexRingCount >= 7
          ? 35
          : hexRingCount >= 6
            ? 39
            : hexRingCount === 5
              ? 43
              : hexRingCount === 4
                ? 46
                : 50;
  const rawBaseBtnR =
    hexRingCount >= 8 ? 10.5 : hexRingCount >= 6 ? 12 : hexRingCount === 5 ? 13.5 : 14;
  const rawOuterR = hexRingCount * rawPitch + rawBaseBtnR + 14;

  // Leave margin for magnified outer icons expanding slightly under pointer relaxation
  const maxAllowedR = Math.max(132, Math.min(vw * 0.45, vh * 0.43) - 22);
  const scale = rawOuterR > maxAllowedR ? maxAllowedR / rawOuterR : 1;

  const hexPitch = Math.round(rawPitch * scale * 10) / 10;
  const baseButtonRadius = Math.round(rawBaseBtnR * scale * 10) / 10;
  const ringRadii = Array.from({ length: hexRingCount }, (_, i) =>
    Math.round((i + 1) * hexPitch * 10) / 10,
  );
  const outerR = Math.round((hexRingCount * hexPitch + baseButtonRadius + 14 * scale) * 10) / 10;
  const innerHubR = Math.max(22, Math.round(hexPitch * 0.72 * 10) / 10);
  const deadzoneR = Math.max(12, Math.round(Math.min(innerHubR - 4, baseDeadzone * scale)));
  const minGapPx = Math.max(2, Math.round((hexRingCount >= 7 ? 3.5 : 4.5) * scale * 10) / 10);
  const svgSize = Math.ceil(outerR * 2 + 88);

  return {
    layerCount: layers,
    hexRingCount,
    hexPitch,
    deadzoneR,
    innerHubR,
    outerR,
    svgSize,
    ringRadii,
    ringCapacities,
    lensRadius: Math.round(Math.max(82, hexPitch * 2.55)),
    minScale: hexRingCount >= 7 ? 0.78 : 0.74,
    maxScale: hexRingCount >= 7 ? 1.62 : 1.76,
    baseButtonRadius,
    minGapPx,
  };
}

export function computeFisheyeConstellationLayout(opts: {
  items: ReadonlyArray<RadialSectorItem>;
  layerCount?: number;
  layerSlotCounts?: readonly number[];
  pageIndex?: number;
  viewportWidth?: number;
  viewportHeight?: number;
  deadzonePx?: number;
}): FisheyeConstellationLayout {
  const geometry = computeFisheyeConstellationGeometry({
    layerCount: opts.layerCount,
    layerSlotCounts: opts.layerSlotCounts,
    viewportWidth: opts.viewportWidth,
    viewportHeight: opts.viewportHeight,
    deadzonePx: opts.deadzonePx,
  });

  const totalCapacity = geometry.ringCapacities.reduce((acc, v) => acc + v, 0);
  const items = opts.items;

  if (items.length === 0 || totalCapacity <= 0) {
    return {
      geometry,
      nodes: [],
      pageIndex: 0,
      pageCount: 1,
      totalItems: items.length,
      totalCapacity,
    };
  }

  const pageCount = Math.max(1, Math.ceil(items.length / totalCapacity));
  const safePageIndex =
    (((opts.pageIndex ?? 0) % pageCount) + pageCount) % pageCount;
  const start = safePageIndex * totalCapacity;
  const slice = items.slice(start, start + totalCapacity);

  const ringBuckets: RadialSectorItem[][] = Array.from(
    { length: geometry.hexRingCount },
    () => [],
  );

  // Fill hex rings tightly from innermost outward (ring 1 -> hexRingCount) so the shape
  // always forms a balanced hexagonal cluster approximating a circle.
  if (pageCount === 1 && slice.some((it) => it.preferredRing !== undefined)) {
    const deferred: RadialSectorItem[] = [];
    for (const item of slice) {
      const pref =
        typeof item.preferredRing === 'number'
          ? Math.max(0, Math.min(geometry.hexRingCount - 1, Math.round(item.preferredRing)))
          : 0;
      if (ringBuckets[pref].length < geometry.ringCapacities[pref]) {
        ringBuckets[pref].push(item);
      } else {
        deferred.push(item);
      }
    }
    for (const extra of deferred) {
      for (let l = 0; l < geometry.hexRingCount; l++) {
        if (ringBuckets[l].length < geometry.ringCapacities[l]) {
          ringBuckets[l].push(extra);
          break;
        }
      }
    }
  } else {
    let cursor = 0;
    for (let l = 0; l < geometry.hexRingCount; l++) {
      const cap = geometry.ringCapacities[l];
      ringBuckets[l] = slice.slice(cursor, cursor + cap);
      cursor += cap;
    }
  }

  const nodes: FisheyeNodeLayout[] = [];
  for (let layerIdx = 0; layerIdx < geometry.hexRingCount; layerIdx++) {
    const bucket = ringBuckets[layerIdx];
    const count = bucket.length;
    if (count === 0) continue;
    const coords = generateHexRingCoords(layerIdx + 1);
    for (let slotIdx = 0; slotIdx < count; slotIdx++) {
      const [hexQ, hexR] = coords[slotIdx];
      const baseX = geometry.hexPitch * (hexQ + hexR * 0.5);
      const baseY = geometry.hexPitch * (SQRT3_OVER_2 * hexR);
      nodes.push({
        index: nodes.length,
        item: bucket[slotIdx],
        layerIndex: layerIdx,
        slotIndex: slotIdx,
        slotCount: count,
        hexQ,
        hexR,
        baseX,
        baseY,
        radius: Math.hypot(baseX, baseY),
        angleRad: Math.atan2(baseY, baseX),
      });
    }
  }

  return {
    geometry,
    nodes,
    pageIndex: safePageIndex,
    pageCount,
    totalItems: items.length,
    totalCapacity,
  };
}

/**
 * Compute smooth proximity-based magnification with iterative non-overlapping
 * relaxation on the hexagonal honeycomb grid:
 * - The focal node closest to the pointer stays anchored at rest (zero drift when d=0).
 * - Magnified nearby nodes smoothly push surrounding smaller nodes apart so no two icons
 *   ever overlap or occlude each other, even at maximum lens zoom.
 */
export function computeFisheyeNodeTransforms(opts: {
  nodes: ReadonlyArray<Pick<FisheyeNodeLayout, 'baseX' | 'baseY'>>;
  pointerRelX: number;
  pointerRelY: number;
  lensRadius: number;
  minScale: number;
  maxScale: number;
  inDeadzone?: boolean;
  maxPushPx?: number;
  baseButtonRadius?: number;
  minGapPx?: number;
  innerHubR?: number;
}): FisheyeNodeTransform[] {
  const nCount = opts.nodes.length;
  if (nCount === 0) return [];

  const lensR = Math.max(24, opts.lensRadius);
  const btnR = Math.max(6, opts.baseButtonRadius ?? 13.5);
  const minGap = Math.max(2, opts.minGapPx ?? 5.5);
  const minCenterDist = opts.innerHubR ?? 0;

  if (opts.inDeadzone) {
    return opts.nodes.map((n) => ({
      x: n.baseX,
      y: n.baseY,
      scale: 0.94,
      focusWeight: 0,
      distToPointer: Math.hypot(n.baseX - opts.pointerRelX, n.baseY - opts.pointerRelY),
      zIndex: 12,
    }));
  }

  // 1. Identify closest focal node (pinned during relaxation so it never slips away from pointer)
  let anchorIdx = -1;
  let anchorDistSq = Number.POSITIVE_INFINITY;
  const dists = new Float64Array(nCount);
  const weights = new Float64Array(nCount);
  const scales = new Float64Array(nCount);
  const radii = new Float64Array(nCount);
  const xs = new Float64Array(nCount);
  const ys = new Float64Array(nCount);
  const seedPush = opts.maxPushPx ?? 10;

  for (let i = 0; i < nCount; i++) {
    const n = opts.nodes[i];
    const dx = n.baseX - opts.pointerRelX;
    const dy = n.baseY - opts.pointerRelY;
    const dSq = dx * dx + dy * dy;
    const d = Math.sqrt(dSq);
    dists[i] = d;
    if (dSq < anchorDistSq) {
      anchorDistSq = dSq;
      anchorIdx = i;
    }

    const t = Math.min(1, d / lensR);
    const smoothCos = 0.5 * (1 + Math.cos(Math.PI * t));
    const focusWeight = Math.pow(smoothCos, 1.35);
    const scale = opts.minScale + (opts.maxScale - opts.minScale) * focusWeight;

    weights[i] = focusWeight;
    scales[i] = scale;
    radii[i] = btnR * scale;

    // Gentle outward seed displacement so iterative relaxation starts cleanly separated
    const pushMag = d > 1 ? seedPush * Math.sin(Math.PI * t) * Math.sqrt(Math.max(0, 1 - t)) : 0;
    xs[i] = n.baseX + (d > 1 ? (dx / d) * pushMag : 0);
    ys[i] = n.baseY + (d > 1 ? (dy / d) * pushMag : 0);
  }

  // Anchor node strictly starts at rest position (d=0 -> zero drift)
  if (anchorIdx >= 0) {
    xs[anchorIdx] = opts.nodes[anchorIdx].baseX;
    ys[anchorIdx] = opts.nodes[anchorIdx].baseY;
  }

  // 2. Iterative Gauss-Seidel collision resolution guaranteeing zero overlap between ANY pair
  const iterations = 14;
  for (let iter = 0; iter < iterations; iter++) {
    // Soft restoring spring toward resting hexagonal position (stronger on earlier passes, skipped on last 3 passes so zero-overlap wins strictly)
    if (iter < iterations - 3) {
      const pull = 0.08;
      for (let i = 0; i < nCount; i++) {
        if (i === anchorIdx) continue;
        xs[i] += (opts.nodes[i].baseX - xs[i]) * pull;
        ys[i] += (opts.nodes[i].baseY - ys[i]) * pull;
      }
    }

    // Keep inner ring icons from encroaching on the center deadzone hub
    if (minCenterDist > 0) {
      for (let i = 0; i < nCount; i++) {
        if (i === anchorIdx) continue;
        const rCenter = Math.hypot(xs[i], ys[i]);
        const minR = minCenterDist + radii[i] * 0.45;
        if (rCenter > 0.001 && rCenter < minR) {
          const factor = minR / rCenter;
          xs[i] *= factor;
          ys[i] *= factor;
        }
      }
    }

    for (let i = 0; i < nCount; i++) {
      for (let j = i + 1; j < nCount; j++) {
        const minDist = radii[i] + radii[j] + minGap;
        let dx = xs[j] - xs[i];
        let dy = ys[j] - ys[i];
        const distSq = dx * dx + dy * dy;
        if (distSq >= minDist * minDist) continue;

        let dist = Math.sqrt(distSq);
        if (dist < 0.001) {
          dx = opts.nodes[j].baseX - opts.nodes[i].baseX;
          dy = opts.nodes[j].baseY - opts.nodes[i].baseY;
          dist = Math.hypot(dx, dy);
          if (dist < 0.001) {
            dx = 1;
            dy = 0;
            dist = 1;
          }
        }
        const overlap = minDist - dist;
        const nx = dx / dist;
        const ny = dy / dist;

        // Focused/larger icons resist displacement slightly more than small peripheral icons
        const invI = i === anchorIdx ? 0 : 1.15 - 0.55 * weights[i];
        const invJ = j === anchorIdx ? 0 : 1.15 - 0.55 * weights[j];
        const sumInv = invI + invJ;
        if (sumInv <= 0) continue;

        xs[i] -= nx * overlap * (invI / sumInv);
        ys[i] -= ny * overlap * (invI / sumInv);
        xs[j] += nx * overlap * (invJ / sumInv);
        ys[j] += ny * overlap * (invJ / sumInv);
      }
    }
  }

  return opts.nodes.map((_, i) => ({
    x: xs[i],
    y: ys[i],
    scale: Math.round(scales[i] * 1000) / 1000,
    focusWeight: Math.round(weights[i] * 1000) / 1000,
    distToPointer: dists[i],
    zIndex: i === anchorIdx ? 46 : 10 + Math.round(weights[i] * 30),
  }));
}

export function resolveFisheyeRadialSelection(
  pointerX: number,
  pointerY: number,
  centerX: number,
  centerY: number,
  layout: Pick<FisheyeConstellationLayout, 'geometry' | 'nodes'>,
): FisheyeSelectionResult {
  const dx = pointerX - centerX;
  const dy = pointerY - centerY;
  const dist = Math.hypot(dx, dy);
  const angleRad = Math.atan2(dy, dx);

  if (layout.nodes.length === 0 || dist < layout.geometry.deadzoneR) {
    return {
      nodeIndex: -1,
      dist,
      angleRad,
      inDeadzone: true,
      hoveredOutside: false,
    };
  }

  let bestIndex = -1;
  let bestDistSq = Number.POSITIVE_INFINITY;
  for (let i = 0; i < layout.nodes.length; i++) {
    const n = layout.nodes[i];
    const ndx = dx - n.baseX;
    const ndy = dy - n.baseY;
    const dSq = ndx * ndx + ndy * ndy;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIndex = i;
    }
  }

  return {
    nodeIndex: bestIndex,
    dist,
    angleRad,
    inDeadzone: false,
    hoveredOutside: dist > layout.geometry.outerR + 8,
  };
}

export interface HexLoupeNeighborSlot {
  slotIndex: number;
  dq: number;
  dr: number;
  /** Relative offset in unit hex-pitch coordinates (center = 0,0) */
  unitX: number;
  unitY: number;
  node: FisheyeNodeLayout | null;
}

export interface HexLoupeNeighborhood {
  center: FisheyeNodeLayout;
  neighbors: HexLoupeNeighborSlot[];
  filledCount: number;
}

export type HexLoupeSide = 'right' | 'left' | 'bottom' | 'top';

export interface HexLoupePlacement {
  side: HexLoupeSide;
  centerX: number;
  centerY: number;
  loupePitch: number;
  tileWidth: number;
  tileHeight: number;
  loupeOuterR: number;
  gapFromMenuPx: number;
}

/**
 * Axial directions for the exact 6 immediate neighbors (1-ring) around any pointy-top hex cell.
 */
export const HEX_NEIGHBOR_DIRS: ReadonlyArray<readonly [number, number]> = [
  [1, 0],
  [0, 1],
  [-1, 1],
  [-1, 0],
  [0, -1],
  [1, -1],
];

/**
 * Extract the focal hex node plus ONLY its immediate 1-ring (up to 6) neighboring cells.
 */
export function extractHexNeighborhood(
  nodes: ReadonlyArray<FisheyeNodeLayout>,
  centerNodeIndex: number,
): HexLoupeNeighborhood | null {
  const center = nodes[centerNodeIndex];
  if (!center) return null;

  const coordMap = new Map<string, FisheyeNodeLayout>();
  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i];
    coordMap.set(`${n.hexQ},${n.hexR}`, n);
  }

  let filledCount = 1;
  const neighbors: HexLoupeNeighborSlot[] = HEX_NEIGHBOR_DIRS.map(([dq, dr], slotIndex) => {
    const found = coordMap.get(`${center.hexQ + dq},${center.hexR + dr}`) ?? null;
    if (found) filledCount += 1;
    return {
      slotIndex,
      dq,
      dr,
      unitX: dq + dr * 0.5,
      unitY: SQRT3_OVER_2 * dr,
      node: found,
    };
  });

  return { center, neighbors, filledCount };
}

/**
 * Compute a detached side/top/bottom hexagonal magnifier frame position that NEVER overlaps
 * or folds onto the main hexagonal honeycomb menu, picking the best viewport-safe cardinal side.
 */
export function computeHexLoupePlacement(opts: {
  menuCenterX: number;
  menuCenterY: number;
  mainOuterR: number;
  mainHexPitch: number;
  viewportWidth: number;
  viewportHeight: number;
  pointerRelX?: number;
  pointerRelY?: number;
  gapPx?: number;
  marginPx?: number;
}): HexLoupePlacement {
  const vw = Math.max(320, opts.viewportWidth || 1280);
  const vh = Math.max(320, opts.viewportHeight || 800);
  const gapPx = opts.gapPx ?? 20;
  const marginPx = opts.marginPx ?? 14;

  // Magnified loupe hex tile pitch (~1.8x main grid, comfortably legible on desktop & mobile)
  const desiredPitch = Math.max(54, Math.min(72, Math.round(opts.mainHexPitch * 1.78)));
  const maxLoupeRadiusFit = Math.max(
    74,
    Math.min(
      Math.max(vw - (opts.menuCenterX + opts.mainOuterR + gapPx + marginPx), opts.menuCenterX - opts.mainOuterR - gapPx - marginPx),
      Math.max(vh - (opts.menuCenterY + opts.mainOuterR + gapPx + marginPx), opts.menuCenterY - opts.mainOuterR - gapPx - marginPx),
    ) * 0.5,
  );
  // Allow a clean legible loupe even on tighter screens (at least 42px pitch)
  const loupePitch = Math.round(
    Math.max(42, Math.min(desiredPitch, maxLoupeRadiusFit > 76 ? desiredPitch : maxLoupeRadiusFit / 1.72)),
  );
  const tileWidth = loupePitch;
  const tileHeight = Math.round(loupePitch * (2 / Math.sqrt(3)) * 10) / 10;
  // Exact circumradius of center + 1 flush ring + subtle outer frame border
  const loupeOuterR = Math.round(loupePitch * 1.74);
  const sepDist = opts.mainOuterR + loupeOuterR + gapPx;

  const px = opts.pointerRelX ?? 0;
  const py = opts.pointerRelY ?? 0;

  const candidates: ReadonlyArray<{
    side: HexLoupeSide;
    cx: number;
    cy: number;
    bias: number;
  }> = [
    { side: 'right', cx: opts.menuCenterX + sepDist, cy: opts.menuCenterY, bias: px >= 0 ? 12 : 0 },
    { side: 'left', cx: opts.menuCenterX - sepDist, cy: opts.menuCenterY, bias: px < 0 ? 12 : 0 },
    { side: 'bottom', cx: opts.menuCenterX, cy: opts.menuCenterY + sepDist, bias: py >= 0 ? 8 : 0 },
    { side: 'top', cx: opts.menuCenterX, cy: opts.menuCenterY - sepDist, bias: py < 0 ? 8 : 0 },
  ];

  // Score each side by viewport clearance (overflow heavily penalized) + cursor-side preference
  let best = candidates[0];
  let bestScore = Number.NEGATIVE_INFINITY;
  for (const c of candidates) {
    const leftEdge = c.cx - loupeOuterR;
    const rightEdge = vw - (c.cx + loupeOuterR);
    const topEdge = c.cy - loupeOuterR;
    const bottomEdge = vh - (c.cy + loupeOuterR);
    const minClearance = Math.min(leftEdge, rightEdge, topEdge, bottomEdge);
    const overflowPenalty =
      Math.max(0, marginPx - leftEdge) +
      Math.max(0, marginPx - rightEdge) +
      Math.max(0, marginPx - topEdge) +
      Math.max(0, marginPx - bottomEdge);
    const score = (overflowPenalty === 0 ? 1000 : -overflowPenalty * 10) + minClearance + c.bias;
    if (score > bestScore) {
      bestScore = score;
      best = c;
    }
  }

  return {
    side: best.side,
    centerX: Math.round(best.cx),
    centerY: Math.round(best.cy),
    loupePitch,
    tileWidth,
    tileHeight,
    loupeOuterR,
    gapFromMenuPx: Math.round(sepDist - (opts.mainOuterR + loupeOuterR)),
  };
}

/**
 * Returns true if the radial item opens a nested multi-level submenu.
 */
export function isMultiLevelRadialItem(item: Pick<RadialSectorItem, 'id'>): boolean {
  return item.id.startsWith('sub:');
}

/**
 * Ensures icon pigment stays razor-sharp against opposite-theme hexagonal tile fills
 * (deepening bright hues on light tiles; lifting dark hues on dark tiles) while keeping hue.
 */
export function resolveContrastIconColor(hex: string, tileIsLight: boolean): string {
  const m = /^#([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return tileIsLight ? '#0f172a' : '#f1f5f9';
  const num = parseInt(m[1], 16);
  let r = (num >> 16) & 0xff;
  let g = (num >> 8) & 0xff;
  let b = num & 0xff;

  const srgbToLin = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  };
  const lum = 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);

  if (tileIsLight && lum > 0.22) {
    const factor = Math.max(0.36, Math.sqrt(0.18 / lum));
    r = Math.round(r * factor);
    g = Math.round(g * factor);
    b = Math.round(b * factor);
  } else if (!tileIsLight && lum < 0.3) {
    const lift = 0.45;
    r = Math.round(r + (255 - r) * lift);
    g = Math.round(g + (255 - g) * lift);
    b = Math.round(b + (255 - b) * lift);
  }

  const toHex = (c: number) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Returns true if the radial item is a dedicated menu self-navigation control
 * (back, pin-lock, home/hub, prev/next page, close).
 */
export function isMenuNavRadialItem(item: Pick<RadialSectorItem, 'id'>): boolean {
  return item.id.startsWith('nav:');
}

/**
 * Builds the 6 reserved menu self-navigation buttons occupying the innermost hexagonal
 * ring (Ring 0 = 6 cells) around the center hub so navigation & pin-lock are always reachable.
 */
export function buildRadialMenuNavItems(opts?: {
  locked?: boolean;
  canGoBack?: boolean;
  isAtHub?: boolean;
  pageCount?: number;
}): RadialSectorItem[] {
  const locked = Boolean(opts?.locked);
  const canGoBack = Boolean(opts?.canGoBack);
  const isAtHub = opts?.isAtHub !== false;
  const multiPage = (opts?.pageCount ?? 1) > 1;
  return [
    {
      id: 'nav:back',
      label: canGoBack ? '返回上一级菜单' : '返回 / 关闭',
      shortLabel: '返回',
      desc: canGoBack ? '退回上一个打开的菜单层级' : '当前已是最顶层，点击返回或关闭',
      accentHex: '#f59e0b',
      preferredRing: 0,
    },
    {
      id: 'nav:pin_lock',
      label: locked ? '已锁定常驻（点击解锁）' : '锁定常驻（松手不消失）',
      shortLabel: locked ? '已锁' : '锁定',
      desc: locked
        ? '松手、点击按钮或操作场景时菜单保持打开，点击解锁'
        : '锁定后放下鼠标、执行按钮或点击外部菜单依然保持显示',
      accentHex: locked ? '#06b6d4' : '#64748b',
      active: locked,
      preferredRing: 0,
    },
    {
      id: 'nav:hub',
      label: '回到主盘总控',
      shortLabel: '主盘',
      desc: '直接跳转回顶层主蜂窝菜单',
      accentHex: '#38bdf8',
      active: isAtHub,
      preferredRing: 0,
    },
    {
      id: 'nav:prev_page',
      label: '菜单上一页',
      shortLabel: '上页',
      desc: multiPage ? '切换到上一页图标' : '当前仅 1 页',
      accentHex: '#a78bfa',
      preferredRing: 0,
    },
    {
      id: 'nav:next_page',
      label: '菜单下一页',
      shortLabel: '下页',
      desc: multiPage ? '切换到下一页图标' : '当前仅 1 页',
      accentHex: '#a78bfa',
      preferredRing: 0,
    },
    {
      id: 'nav:close',
      label: '关闭环形菜单',
      shortLabel: '关闭',
      desc: '解除锁定并关闭当前环形菜单',
      accentHex: '#f43f5e',
      preferredRing: 0,
    },
  ];
}

/**
 * Dense item builder for Mode 2 ('fisheye_cluster'):
 * reserves Ring 0 (the 6 innermost hex cells) strictly for menu self-navigation
 * (back, pin-lock, hub, prev/next page, close), places multi-level submenu portals on Ring 1,
 * then aggregates EVERY panel, modal, camera, locomotion, overlay, terrain/fluid render
 * algorithm, quality preset, workspace control, action, and tool into outer rings.
 */
export function buildFisheyeDenseItems(
  group: RadialMenuGroup,
  ctx: MultiLayerRadialContext,
): RadialSectorItem[] {
  const navItems = buildRadialMenuNavItems({
    isAtHub: group === 'ui_hub',
    canGoBack: group !== 'ui_hub',
  });

  const submenuPortals: RadialSectorItem[] = [
    { id: 'sub:panels', label: '检视面板子盘', shortLabel: '面板', desc: '进入所有右侧检视面板多级菜单', accentHex: '#38bdf8', preferredRing: 1 },
    { id: 'sub:modals', label: '窗口与弹窗子盘', shortLabel: '窗口', desc: '进入种子/图集/导演/分享等多级菜单', accentHex: '#a78bfa', preferredRing: 1 },
    { id: 'sub:tools', label: '全部工具子盘', shortLabel: '工具', desc: '进入所有地形与自定义工具多级菜单', accentHex: '#f59e0b', preferredRing: 1 },
    { id: 'sub:camera', label: '相机视角子盘', shortLabel: '相机', desc: '进入所有相机与准星控制多级菜单', accentHex: '#2dd4bf', preferredRing: 1 },
    { id: 'sub:locomotion', label: '运动模式子盘', shortLabel: '运动', desc: '进入移动与摇杆控制多级菜单', accentHex: '#34d399', preferredRing: 1 },
    { id: 'sub:overlay', label: '物理着色子盘', shortLabel: '着色', desc: '进入叠加层与剖面线框多级菜单', accentHex: '#f97316', preferredRing: 1 },
    { id: 'sub:render_style', label: '渲染算法子盘', shortLabel: '渲染', desc: '进入平滑/方块/流体/画质多级菜单', accentHex: '#0ea5e9', preferredRing: 1 },
    { id: 'sub:workspace', label: '工作区与风格子盘', shortLabel: '风格', desc: '进入布局/图标风格/显示模式多级菜单', accentHex: '#e879f9', preferredRing: 1 },
  ];

  const merged: RadialSectorItem[] = [];
  const seen = new Set<string>();
  const pushUnique = (items: ReadonlyArray<RadialSectorItem>, fallbackRing?: number) => {
    for (const item of items) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      merged.push(
        fallbackRing !== undefined && item.preferredRing === undefined
          ? { ...item, preferredRing: fallbackRing }
          : item,
      );
    }
  };

  // ALWAYS reserve Ring 0 (6 innermost hex cells) strictly for menu navigation keys
  pushUnique(navItems);

  if (group !== 'ui_hub') {
    pushUnique(
      buildMultiLayerRadialSectors(group, ctx).map((it) => ({
        ...it,
        preferredRing: Math.max(1, (it.preferredRing ?? 0) + 1),
      })),
    );
    // Add sibling submenu jumps so users can traverse across multi-level branches seamlessly
    pushUnique(
      submenuPortals.filter((p) => p.id !== `sub:${group}`),
      1,
    );
    return merged;
  }

  // Ring 1: multi-level branch portals right outside the reserved navigation ring
  pushUnique(submenuPortals);
  pushUnique(
    buildFullUiHubBackupSectors(ctx).map((it) => ({
      ...it,
      preferredRing: Math.max(1, it.preferredRing ?? 1),
    })),
  );
  pushUnique(buildPanelsBackupSectors(ctx).map((it) => ({ ...it, preferredRing: 2 })));
  pushUnique(buildModalsBackupSectors(ctx).map((it) => ({ ...it, preferredRing: 2 })));
  pushUnique(buildMultiLayerRadialSectors('camera', ctx).map((it) => ({ ...it, preferredRing: 2 })));
  pushUnique(buildMultiLayerRadialSectors('locomotion', ctx).map((it) => ({ ...it, preferredRing: 2 })));
  pushUnique(buildMultiLayerRadialSectors('overlay', ctx).map((it) => ({ ...it, preferredRing: 2 })));
  pushUnique(
    buildMultiLayerRadialSectors('render_style', ctx).map((it) => ({ ...it, preferredRing: 3 })),
  );
  pushUnique(
    buildAllToolsMultiLayerSectors(ctx.activeToolId, ctx.customTools ?? []).map((it) => ({
      ...it,
      preferredRing: 3,
    })),
  );
  pushUnique(buildWorkspaceBackupSectors(ctx).map((it) => ({ ...it, preferredRing: 4 })));

  return merged;
}
