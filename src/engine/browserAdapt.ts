import { buildNewTabLaunchUrl } from './persistence';
import { PlanetSeedConfig } from './voxelPlanet';

export type UiZoomMode = 'locked' | 'native' | 'smooth';

export type RadialMenuDisplayMode = 'concentric_rings' | 'fisheye_cluster';

export interface BrowserAdaptConfig {
  disableBrowserZoom: boolean;
  /** Smoothly animate UI zoom transitions and sync with browser UI zoom (pinch / Ctrl+± / viewport scale) */
  smoothUiZoom: boolean;
  disableTextSelection: boolean;
  customContextMenu: boolean;
  disableBrowserGestures: boolean;
  forceFullscreenFallback: boolean;
  visualViewportLock: boolean;
  fluidRadialDrag: boolean;
  /** Visual & interaction layout mode for radial menus: concentric wedges vs dense proximity-scaled fisheye micro-buttons */
  radialMenuMode: RadialMenuDisplayMode;
  /** Number of concentric layers / hex level depth in radial marking menus (1..8, default 4) */
  radialLayerCount: number;
  /** Number of small buttons/sectors placed on each concentric layer (4..24 per layer) */
  radialLayerSlotCounts: [number, number, number, number];
  /** Directly block context/radial triggers when pointer swiping, dragging, or scrolling is detected */
  blockContextMenuOnSwipe: boolean;
  /** Movement threshold in px that classifies a pointer gesture as a swipe/drag and cancels context triggers */
  swipeGuardDistancePx: number;
  /** Long-press delay (ms) for specialized multi-function module buttons (camera/locomotion/overlay/tools) */
  specialButtonTriggerMs: number;
  /** Lengthened long-press delay (ms) for non-special buttons and blank UI surfaces */
  generalContextTriggerMs: number;
  /** Desktop right-click hold threshold (ms) for non-special buttons and blank surfaces (special buttons stay 0ms) */
  generalRightClickHoldMs: number;
}

export const DEFAULT_BROWSER_ADAPT_CONFIG: BrowserAdaptConfig = {
  disableBrowserZoom: false,
  smoothUiZoom: true,
  disableTextSelection: true,
  customContextMenu: true,
  disableBrowserGestures: true,
  forceFullscreenFallback: true,
  visualViewportLock: true,
  fluidRadialDrag: true,
  radialMenuMode: 'fisheye_cluster',
  radialLayerCount: 4,
  radialLayerSlotCounts: [8, 12, 16, 18],
  blockContextMenuOnSwipe: true,
  swipeGuardDistancePx: 10,
  specialButtonTriggerMs: 320,
  generalContextTriggerMs: 900,
  generalRightClickHoldMs: 360,
};

export type FullscreenRuntimeMode = 'off' | 'native' | 'software';

export interface BrowserCapabilities {
  isStandalonePwa: boolean;
  isInIframe: boolean;
  isMobileEdge: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  nativeFullscreenSupported: boolean;
  webShareSupported: boolean;
  clipboardSupported: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

export interface SmartSharePayload {
  title: string;
  text: string;
  directUrl: string;
  homeUrl: string;
  copyBundleText: string;
}

export interface BrowserCapabilityProbeEnv {
  userAgent?: string;
  standalone?: boolean;
  displayModeStandalone?: boolean;
  inIframe?: boolean;
  fullscreenEnabled?: boolean;
  hasRequestFullscreen?: boolean;
  hasNavigatorShare?: boolean;
  hasClipboardWrite?: boolean;
  viewportWidth?: number;
  viewportHeight?: number;
}

function clampFiniteInt(raw: number | undefined, fallback: number, min: number, max: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return fallback;
  return Math.round(Math.min(max, Math.max(min, raw)));
}

function resolveRadialSlotTuple(
  raw: readonly number[] | undefined,
): [number, number, number, number] {
  const def = DEFAULT_BROWSER_ADAPT_CONFIG.radialLayerSlotCounts;
  return [
    clampFiniteInt(raw?.[0], def[0], 4, 24),
    clampFiniteInt(raw?.[1], def[1], 4, 24),
    clampFiniteInt(raw?.[2], def[2], 4, 24),
    clampFiniteInt(raw?.[3], def[3], 4, 24),
  ];
}

export function resolveBrowserAdaptConfig(
  partial?: Partial<BrowserAdaptConfig> | null,
): BrowserAdaptConfig {
  const specialMs = clampFiniteInt(
    partial?.specialButtonTriggerMs,
    DEFAULT_BROWSER_ADAPT_CONFIG.specialButtonTriggerMs,
    150,
    800,
  );
  const generalMs = clampFiniteInt(
    partial?.generalContextTriggerMs,
    DEFAULT_BROWSER_ADAPT_CONFIG.generalContextTriggerMs,
    400,
    2500,
  );
  return {
    disableBrowserZoom:
      partial?.disableBrowserZoom ?? DEFAULT_BROWSER_ADAPT_CONFIG.disableBrowserZoom,
    smoothUiZoom: partial?.smoothUiZoom ?? DEFAULT_BROWSER_ADAPT_CONFIG.smoothUiZoom,
    disableTextSelection:
      partial?.disableTextSelection ?? DEFAULT_BROWSER_ADAPT_CONFIG.disableTextSelection,
    customContextMenu:
      partial?.customContextMenu ?? DEFAULT_BROWSER_ADAPT_CONFIG.customContextMenu,
    disableBrowserGestures:
      partial?.disableBrowserGestures ??
      DEFAULT_BROWSER_ADAPT_CONFIG.disableBrowserGestures,
    forceFullscreenFallback:
      partial?.forceFullscreenFallback ??
      DEFAULT_BROWSER_ADAPT_CONFIG.forceFullscreenFallback,
    visualViewportLock:
      partial?.visualViewportLock ?? DEFAULT_BROWSER_ADAPT_CONFIG.visualViewportLock,
    fluidRadialDrag:
      partial?.fluidRadialDrag ?? DEFAULT_BROWSER_ADAPT_CONFIG.fluidRadialDrag,
    radialMenuMode:
      partial?.radialMenuMode === 'concentric_rings' ? 'concentric_rings' : 'fisheye_cluster',
    radialLayerCount: clampFiniteInt(
      partial?.radialLayerCount,
      DEFAULT_BROWSER_ADAPT_CONFIG.radialLayerCount,
      1,
      8,
    ),
    radialLayerSlotCounts: resolveRadialSlotTuple(partial?.radialLayerSlotCounts),
    blockContextMenuOnSwipe:
      partial?.blockContextMenuOnSwipe ??
      DEFAULT_BROWSER_ADAPT_CONFIG.blockContextMenuOnSwipe,
    swipeGuardDistancePx: clampFiniteInt(
      partial?.swipeGuardDistancePx,
      DEFAULT_BROWSER_ADAPT_CONFIG.swipeGuardDistancePx,
      4,
      32,
    ),
    specialButtonTriggerMs: specialMs,
    generalContextTriggerMs: Math.max(specialMs + 80, generalMs),
    generalRightClickHoldMs: clampFiniteInt(
      partial?.generalRightClickHoldMs,
      DEFAULT_BROWSER_ADAPT_CONFIG.generalRightClickHoldMs,
      0,
      1200,
    ),
  };
}

export function resolveContextMenuTriggerTiming(opts: {
  isSpecialTarget: boolean;
  adaptConfig: Pick<
    BrowserAdaptConfig,
    'specialButtonTriggerMs' | 'generalContextTriggerMs' | 'generalRightClickHoldMs'
  >;
}): { longPressMs: number; rightClickHoldMs: number } {
  if (opts.isSpecialTarget) {
    return {
      longPressMs: opts.adaptConfig.specialButtonTriggerMs,
      rightClickHoldMs: 0,
    };
  }
  return {
    longPressMs: opts.adaptConfig.generalContextTriggerMs,
    rightClickHoldMs: opts.adaptConfig.generalRightClickHoldMs,
  };
}

export function shouldSuppressContextMenuForSwipe(opts: {
  blockOnSwipe: boolean;
  movedDistancePx: number;
  swipeGuardDistancePx: number;
  onCanvas: boolean;
  nowMs: number;
  lastSwipeOrScrollAtMs: number;
  swipeCooldownMs?: number;
}): boolean {
  // Always protect 3D canvas orbit right-drag regardless of swipe guard setting
  if (opts.onCanvas && opts.movedDistancePx >= Math.min(5, opts.swipeGuardDistancePx)) {
    return true;
  }
  if (!opts.blockOnSwipe) {
    return false;
  }
  if (opts.movedDistancePx >= opts.swipeGuardDistancePx) {
    return true;
  }
  const cooldown = opts.swipeCooldownMs ?? 450;
  if (opts.lastSwipeOrScrollAtMs > 0 && opts.nowMs - opts.lastSwipeOrScrollAtMs < cooldown) {
    return true;
  }
  return false;
}

export function shouldAllowRightClickContextTrigger(opts: {
  isSpecialTarget: boolean;
  requiredHoldMs: number;
  heldDurationMs: number;
  buttonStillDown: boolean;
  holdConfirmed: boolean;
  fromKeyboardShortcut?: boolean;
}): 'open_now' | 'defer_until_hold' | 'suppress' {
  if (opts.fromKeyboardShortcut) {
    return 'open_now';
  }
  if (opts.isSpecialTarget || opts.requiredHoldMs <= 0) {
    return 'open_now';
  }
  if (opts.buttonStillDown) {
    return opts.holdConfirmed ? 'open_now' : 'defer_until_hold';
  }
  return opts.heldDurationMs >= opts.requiredHoldMs ? 'open_now' : 'suppress';
}

export function detectBrowserCapabilities(
  env?: BrowserCapabilityProbeEnv,
): BrowserCapabilities {
  const hasWin = typeof window !== 'undefined';
  const hasDoc = typeof document !== 'undefined';
  const hasNav = typeof navigator !== 'undefined';

  const ua = env?.userAgent ?? (hasNav ? navigator.userAgent : '');
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isMobileEdge =
    /EdgA|EdgiOS/i.test(ua) || (/Edg\//i.test(ua) && (isAndroid || isIOS || /Mobile/i.test(ua)));

  const displayModeStandalone =
    env?.displayModeStandalone ??
    (hasWin && typeof window.matchMedia === 'function'
      ? window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(display-mode: fullscreen)').matches
      : false);

  const navStandalone =
    env?.standalone ??
    (hasNav ? Boolean((navigator as { standalone?: boolean }).standalone) : false);

  const isStandalonePwa = Boolean(displayModeStandalone || navStandalone);

  let isInIframe = false;
  if (env?.inIframe !== undefined) {
    isInIframe = env.inIframe;
  } else if (hasWin) {
    try {
      isInIframe = window.self !== window.top;
    } catch {
      isInIframe = true;
    }
  }

  const root = hasDoc
    ? (document.documentElement as HTMLElement & {
        webkitRequestFullscreen?: () => Promise<void> | void;
        mozRequestFullScreen?: () => Promise<void> | void;
        msRequestFullscreen?: () => Promise<void> | void;
      })
    : null;

  const docFlags = hasDoc
    ? (document as Document & {
        webkitFullscreenEnabled?: boolean;
        mozFullScreenEnabled?: boolean;
        msFullscreenEnabled?: boolean;
      })
    : null;

  const hasReqFs =
    env?.hasRequestFullscreen ??
    Boolean(
      root &&
        (typeof root.requestFullscreen === 'function' ||
          typeof root.webkitRequestFullscreen === 'function' ||
          typeof root.mozRequestFullScreen === 'function' ||
          typeof root.msRequestFullscreen === 'function'),
    );

  const fsEnabledFlag =
    env?.fullscreenEnabled ??
    Boolean(
      docFlags &&
        (docFlags.fullscreenEnabled ??
          docFlags.webkitFullscreenEnabled ??
          docFlags.mozFullScreenEnabled ??
          docFlags.msFullscreenEnabled ??
          false),
    );

  // iOS Safari (and iOS Edge WebKit wrapper) never supports element Fullscreen API reliably
  const nativeFullscreenSupported = Boolean(hasReqFs && fsEnabledFlag && !isIOS);

  const webShareSupported =
    env?.hasNavigatorShare ?? (hasNav && typeof navigator.share === 'function');
  const clipboardSupported =
    env?.hasClipboardWrite ??
    (hasNav && Boolean(navigator.clipboard && typeof navigator.clipboard.writeText === 'function'));

  const vv = hasWin ? window.visualViewport : null;
  const viewportWidth =
    env?.viewportWidth ?? Math.round(vv?.width ?? (hasWin ? window.innerWidth : 1280));
  const viewportHeight =
    env?.viewportHeight ?? Math.round(vv?.height ?? (hasWin ? window.innerHeight : 800));

  return {
    isStandalonePwa,
    isInIframe,
    isMobileEdge,
    isIOS,
    isAndroid,
    nativeFullscreenSupported,
    webShareSupported,
    clipboardSupported,
    viewportWidth,
    viewportHeight,
  };
}

export function resolveFullscreenStrategy(
  caps: Pick<BrowserCapabilities, 'nativeFullscreenSupported' | 'isMobileEdge' | 'isInIframe'>,
  forceFullscreenFallback: boolean,
): 'native' | 'software_forced' | 'none' {
  if (caps.nativeFullscreenSupported) {
    return 'native';
  }
  return forceFullscreenFallback ? 'software_forced' : 'none';
}

export const MIN_UI_ZOOM_SCALE = 0.5;
export const MAX_UI_ZOOM_SCALE = 2.5;

export function resolveUiZoomMode(
  cfg: Pick<BrowserAdaptConfig, 'disableBrowserZoom' | 'smoothUiZoom'>,
): UiZoomMode {
  if (cfg.smoothUiZoom) return 'smooth';
  if (cfg.disableBrowserZoom) return 'locked';
  return 'native';
}

export function clampUiZoomScale(raw: number | undefined, fallback = 1): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    return Math.min(MAX_UI_ZOOM_SCALE, Math.max(MIN_UI_ZOOM_SCALE, fallback));
  }
  return Math.min(MAX_UI_ZOOM_SCALE, Math.max(MIN_UI_ZOOM_SCALE, raw));
}

export function detectBrowserZoomScale(opts?: {
  visualViewportScale?: number;
  devicePixelRatio?: number;
  baselineDpr?: number;
}): number {
  const vvScale =
    opts?.visualViewportScale ??
    (typeof window !== 'undefined' ? window.visualViewport?.scale : undefined);
  const currentDpr =
    opts?.devicePixelRatio ??
    (typeof window !== 'undefined' ? window.devicePixelRatio : undefined);
  const baseDpr = opts?.baselineDpr;

  const pinchRatio =
    typeof vvScale === 'number' && Number.isFinite(vvScale) && vvScale > 0 ? vvScale : 1;
  const dprRatio =
    typeof currentDpr === 'number' &&
    Number.isFinite(currentDpr) &&
    currentDpr > 0 &&
    typeof baseDpr === 'number' &&
    Number.isFinite(baseDpr) &&
    baseDpr > 0
      ? currentDpr / baseDpr
      : 1;

  // Combine desktop browser zoom (DPR delta) with pinch/viewport scale cleanly
  return clampUiZoomScale(Math.round(pinchRatio * dprRatio * 1000) / 1000, 1);
}

export interface SmoothZoomIntegratorState {
  position: number;
  target: number;
  velocity: number;
  active: boolean;
}

export function createSmoothZoomIntegratorState(initialZoom = 1): SmoothZoomIntegratorState {
  const z = clampUiZoomScale(initialZoom, 1);
  return { position: z, target: z, velocity: 0, active: false };
}

export function setSmoothZoomTarget(
  state: SmoothZoomIntegratorState,
  nextTarget: number,
): SmoothZoomIntegratorState {
  const target = clampUiZoomScale(nextTarget, state.target);
  const active = Math.abs(target - state.position) > 0.001 || Math.abs(state.velocity) > 0.002;
  return { ...state, target, active };
}

/**
 * Critically damped semi-implicit Euler integrator for smooth UI zoom transitions.
 * Sub-steps when dt is large to stay unconditionally stable across dropped frames.
 */
export function stepSmoothZoomIntegrator(
  state: SmoothZoomIntegratorState,
  dtSec: number,
  params?: { stiffness?: number; damping?: number; epsilonPos?: number; epsilonVel?: number },
): SmoothZoomIntegratorState {
  const stiffness = params?.stiffness ?? 140;
  const damping = params?.damping ?? 23.7; // ~critically damped for k=140 (2*sqrt(140)≈23.66)
  const epsPos = params?.epsilonPos ?? 0.001;
  const epsVel = params?.epsilonVel ?? 0.002;

  const clampedDt = Math.min(0.05, Math.max(0, Number.isFinite(dtSec) ? dtSec : 0));
  if (clampedDt <= 0) {
    return state;
  }

  let pos = state.position;
  let vel = state.velocity;
  const target = clampUiZoomScale(state.target, 1);
  const steps = clampedDt > 0.016 ? Math.ceil(clampedDt / 0.008) : 1;
  const subDt = clampedDt / steps;

  for (let i = 0; i < steps; i++) {
    const accel = (target - pos) * stiffness - vel * damping;
    vel += accel * subDt;
    pos += vel * subDt;
  }

  if (Math.abs(target - pos) <= epsPos && Math.abs(vel) <= epsVel) {
    return { position: target, target, velocity: 0, active: false };
  }

  return {
    position: clampUiZoomScale(pos, target),
    target,
    velocity: vel,
    active: true,
  };
}

/**
 * Computes the visual compensation transform scale applied to UI overlay layers while
 * browser zoom transitions smoothly (e.g. browser jumped 1.0 -> 1.25: starts at 0.80
 * and springs smoothly to 1.00 so there is no jarring pop).
 */
export function computeUiZoomCompensationScale(
  currentDisplayZoom: number,
  browserZoomScale: number,
): number {
  const safeBrowser = clampUiZoomScale(browserZoomScale, 1);
  const safeDisplay = clampUiZoomScale(currentDisplayZoom, safeBrowser);
  return Math.min(MAX_UI_ZOOM_SCALE, Math.max(MIN_UI_ZOOM_SCALE, safeDisplay / safeBrowser));
}

export function buildViewportMetaContent(
  disableBrowserZoom: boolean,
  smoothUiZoom = false,
): string {
  if (disableBrowserZoom && !smoothUiZoom) {
    return 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover';
  }
  return 'width=device-width, initial-scale=1.0, viewport-fit=cover';
}

export function shouldBlockEdgeSwipeStart(
  clientX: number,
  viewportWidth: number,
  edgeThresholdPx = 22,
): boolean {
  if (viewportWidth <= 0) return false;
  return clientX <= edgeThresholdPx || clientX >= viewportWidth - edgeThresholdPx;
}

export function isEditableOrSelectableTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement & { nodeType?: number; parentElement?: HTMLElement | null };
  const element: HTMLElement | null =
    el.nodeType === 3 ? el.parentElement ?? null : (el as HTMLElement);
  if (!element || typeof element.tagName !== 'string') return false;
  const tag = element.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'OPTION') {
    return true;
  }
  if (element.isContentEditable) return true;
  if (typeof element.closest === 'function') {
    if (
      element.closest(
        'input, textarea, select, [contenteditable="true"], [data-allow-select="true"], [data-native-context="true"]',
      )
    ) {
      return true;
    }
  }
  return false;
}

export function isNoContextMenuTarget(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement & { nodeType?: number; parentElement?: HTMLElement | null };
  const element: HTMLElement | null =
    el.nodeType === 3 ? el.parentElement ?? null : (el as HTMLElement);
  if (!element || typeof element.closest !== 'function') return false;
  return Boolean(
    element.closest('[data-no-context-menu="true"], [data-testid="touch-controls-overlay"]'),
  );
}

export function shouldBlockViewportStartOrWheel(
  targetIsCanvas: boolean,
  viewportBlockedByUi: boolean,
): boolean {
  return viewportBlockedByUi || !targetIsCanvas;
}

export function shouldBlockViewportMove(
  targetIsCanvas: boolean,
  viewportBlockedByUi: boolean,
  hasActiveCanvasDrag: boolean,
): boolean {
  if (viewportBlockedByUi) return true;
  if (!hasActiveCanvasDrag && !targetIsCanvas) return true;
  return false;
}

export function clampContextMenuPosition(
  clientX: number,
  clientY: number,
  menuWidth: number,
  menuHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  marginPx = 8,
): { x: number; y: number } {
  const maxX = Math.max(marginPx, viewportWidth - menuWidth - marginPx);
  const maxY = Math.max(marginPx, viewportHeight - menuHeight - marginPx);
  return {
    x: Math.round(Math.min(Math.max(marginPx, clientX), maxX)),
    y: Math.round(Math.min(Math.max(marginPx, clientY), maxY)),
  };
}

export function buildHomeAppUrl(baseHref?: string): string {
  const href =
    baseHref ?? (typeof window !== 'undefined' ? window.location.href : 'https://terrasphere.app/');
  try {
    const url = new URL(href);
    url.search = '';
    url.hash = '';
    return url.toString();
  } catch {
    return '/';
  }
}

export function buildSmartSharePayload(
  seedCfg: PlanetSeedConfig,
  opts?: {
    slotId?: string;
    waterParticles?: number;
    baseHref?: string;
  },
): SmartSharePayload {
  const directUrl =
    opts?.baseHref !== undefined
      ? (() => {
          try {
            const u = new URL(opts.baseHref);
            u.searchParams.set('autostart', '1');
            u.searchParams.set('seed', String(seedCfg.seed));
            return u.toString();
          } catch {
            return buildNewTabLaunchUrl(seedCfg, opts?.slotId);
          }
        })()
      : buildNewTabLaunchUrl(seedCfg, opts?.slotId);

  const homeUrl = buildHomeAppUrl(opts?.baseHref);
  const waterInfo =
    opts?.waterParticles !== undefined
      ? ` · 水体 ${Math.round(opts.waterParticles)}`
      : ` · 含水 ${Math.round(seedCfg.waterFill * 100)}%`;

  const title = `Metabolism · 种子 #${seedCfg.seed}`;
  const text = `我在 Metabolism 构建了一颗行星（种子 #${seedCfg.seed} · R=${seedCfg.radius}m${waterInfo}），点击链接即可直接进入三维体素与代谢流体沙盒：`;
  const copyBundleText = `${title}\n${text}\n${directUrl}`;

  return {
    title,
    text,
    directUrl,
    homeUrl,
    copyBundleText,
  };
}

export async function copyTextReliable(text: string): Promise<boolean> {
  if (!text) return false;
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below (handles restricted PWA / iframe / HTTP contexts)
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.setAttribute('data-allow-select', 'true');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.left = '-9999px';
    ta.style.opacity = '0';
    ta.style.userSelect = 'text';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function triggerSmartNativeShare(
  payload: Pick<SmartSharePayload, 'title' | 'text' | 'directUrl'>,
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return 'unsupported';
  }
  try {
    await navigator.share({
      title: payload.title,
      text: payload.text,
      url: payload.directUrl,
    });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    return 'unsupported';
  }
}

export function getActiveFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as Document & {
    webkitFullscreenElement?: Element | null;
    mozFullScreenElement?: Element | null;
    msFullscreenElement?: Element | null;
  };
  return (
    doc.fullscreenElement ??
    doc.webkitFullscreenElement ??
    doc.mozFullScreenElement ??
    doc.msFullscreenElement ??
    null
  );
}

export async function attemptNativeFullscreen(): Promise<boolean> {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: (opts?: { navigationUI?: 'hide' | 'show' | 'auto' }) => Promise<void> | void;
    mozRequestFullScreen?: () => Promise<void> | void;
    msRequestFullscreen?: () => Promise<void> | void;
  };
  try {
    if (typeof el.requestFullscreen === 'function') {
      try {
        await el.requestFullscreen({ navigationUI: 'hide' });
      } catch {
        await el.requestFullscreen();
      }
      return Boolean(getActiveFullscreenElement());
    }
    if (typeof el.webkitRequestFullscreen === 'function') {
      await el.webkitRequestFullscreen({ navigationUI: 'hide' });
      return Boolean(getActiveFullscreenElement());
    }
    if (typeof el.mozRequestFullScreen === 'function') {
      await el.mozRequestFullScreen();
      return Boolean(getActiveFullscreenElement());
    }
    if (typeof el.msRequestFullscreen === 'function') {
      await el.msRequestFullscreen();
      return Boolean(getActiveFullscreenElement());
    }
    return false;
  } catch {
    return false;
  }
}

export async function attemptExitNativeFullscreen(): Promise<void> {
  if (typeof document === 'undefined') return;
  if (!getActiveFullscreenElement()) return;
  const doc = document as Document & {
    webkitExitFullscreen?: () => Promise<void> | void;
    mozCancelFullScreen?: () => Promise<void> | void;
    msExitFullscreen?: () => Promise<void> | void;
  };
  try {
    if (typeof doc.exitFullscreen === 'function') {
      await doc.exitFullscreen();
    } else if (typeof doc.webkitExitFullscreen === 'function') {
      await doc.webkitExitFullscreen();
    } else if (typeof doc.mozCancelFullScreen === 'function') {
      await doc.mozCancelFullScreen();
    } else if (typeof doc.msExitFullscreen === 'function') {
      await doc.msExitFullscreen();
    }
  } catch {
    // ignore browser errors while exiting
  }
}

export function syncVisualViewportCssVar(lockEnabled: boolean): { width: number; height: number } {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return { width: 1280, height: 800 };
  }
  const vv = window.visualViewport;
  const width = Math.round(vv?.width ?? window.innerWidth);
  const height = Math.round(vv?.height ?? window.innerHeight);
  const root = document.documentElement;
  if (lockEnabled && height > 0) {
    root.style.setProperty('--ts-vh', `${height}px`);
    root.style.setProperty('--ts-vw', `${width}px`);
    root.setAttribute('data-ts-vv-lock', 'true');
  } else {
    root.style.removeProperty('--ts-vh');
    root.style.removeProperty('--ts-vw');
    root.removeAttribute('data-ts-vv-lock');
  }
  return { width, height };
}

export function applyBrowserAdaptToDocument(
  cfg: BrowserAdaptConfig,
  fullscreenMode: FullscreenRuntimeMode,
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const zoomMode = resolveUiZoomMode(cfg);
  const lockBrowserZoom = zoomMode === 'locked';

  const meta = document.querySelector('meta[name="viewport"]');
  if (meta) {
    meta.setAttribute('content', buildViewportMetaContent(cfg.disableBrowserZoom, cfg.smoothUiZoom));
  }

  root.setAttribute('data-ts-no-zoom', lockBrowserZoom ? 'true' : 'false');
  root.setAttribute('data-ts-smooth-zoom', zoomMode === 'smooth' ? 'true' : 'false');
  root.setAttribute('data-ts-ui-zoom-mode', zoomMode);
  root.setAttribute('data-ts-no-select', cfg.disableTextSelection ? 'true' : 'false');
  root.setAttribute('data-ts-no-gestures', cfg.disableBrowserGestures ? 'true' : 'false');
  root.setAttribute('data-ts-fluid-radial', cfg.fluidRadialDrag ? 'true' : 'false');
  root.setAttribute(
    'data-ts-forced-fullscreen',
    fullscreenMode === 'software' || fullscreenMode === 'native' ? 'true' : 'false',
  );
}
