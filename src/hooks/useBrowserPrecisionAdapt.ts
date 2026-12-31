import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyBrowserAdaptToDocument,
  attemptExitNativeFullscreen,
  attemptNativeFullscreen,
  BrowserAdaptConfig,
  BrowserCapabilities,
  clampContextMenuPosition,
  clampUiZoomScale,
  computeUiZoomCompensationScale,
  createSmoothZoomIntegratorState,
  detectBrowserCapabilities,
  detectBrowserZoomScale,
  FullscreenRuntimeMode,
  getActiveFullscreenElement,
  isEditableOrSelectableTarget,
  isNoContextMenuTarget,
  resolveBrowserAdaptConfig,
  resolveContextMenuTriggerTiming,
  resolveFullscreenStrategy,
  resolveUiZoomMode,
  setSmoothZoomTarget,
  shouldAllowRightClickContextTrigger,
  shouldBlockEdgeSwipeStart,
  shouldSuppressContextMenuForSwipe,
  SmoothZoomIntegratorState,
  stepSmoothZoomIntegrator,
  syncVisualViewportCssVar,
  UiZoomMode,
} from '../engine/browserAdapt';
import {
  canFluidPullRadialFromTarget,
  clampRadialHubCenter,
  computeFisheyeConstellationGeometry,
  computeMultiRingRadialGeometry,
  isRadialLongPressExemptTarget,
  isSpecialContextTriggerTarget,
  RadialMenuGroup,
  resolveRadialGroupFromTarget,
  shouldAllowUiRadialGestureStart,
} from '../engine/radialMenu';

export interface CustomContextMenuState {
  x: number;
  y: number;
  onCanvas: boolean;
}

export interface RadialMenuState {
  group: RadialMenuGroup;
  centerX: number;
  centerY: number;
  pointerX: number;
  pointerY: number;
  gestureActive: boolean;
  activePointerId: number | null;
  trigger: 'longpress' | 'rightclick' | 'menu' | 'fluid_drag' | 'gamepad';
}

export interface RadialGestureCallbacks {
  onRelease: (clientX: number, clientY: number, pointerId: number) => void;
  onCancel: (pointerId: number) => void;
}

export interface BrowserPrecisionAdaptState {
  adaptConfig: BrowserAdaptConfig;
  capabilities: BrowserCapabilities;
  fullscreenMode: FullscreenRuntimeMode;
  zenViewport: boolean;
  uiZoomMode: UiZoomMode;
  browserZoomScale: number;
  manualUiZoomScale: number;
  uiZoomDisplayScale: number;
  setManualUiZoomScale: (scale: number) => void;
  resetUiZoom: () => void;
  contextMenu: CustomContextMenuState | null;
  radialMenu: RadialMenuState | null;
  nativeMenuPanel: { x: number; y: number } | null;
  nativeContextArmed: boolean;
  closeContextMenu: () => void;
  openRadialMenu: (
    group: RadialMenuGroup,
    rawX?: number,
    rawY?: number,
    trigger?: 'longpress' | 'rightclick' | 'menu' | 'fluid_drag' | 'gamepad',
  ) => void;
  updateRadialPointer: (pointerX: number, pointerY: number) => void;
  switchRadialGroup: (
    group: RadialMenuGroup,
    opts?: { keepGestureActive?: boolean; recenterAtPointer?: boolean },
  ) => void;
  registerRadialGestureCallbacks: (cbs: RadialGestureCallbacks | null) => void;
  releaseRadialGesturePin: () => void;
  setRadialMenuLocked: (locked: boolean) => void;
  closeRadialMenu: () => void;
  openNativeBrowserMenuPanel: (rawX?: number, rawY?: number) => void;
  closeNativeMenuPanel: () => void;
  armNativeContextMenuOnce: () => void;
  cancelNativeContextArm: () => void;
  enterFullscreen: (preferZen?: boolean) => Promise<FullscreenRuntimeMode>;
  exitFullscreen: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
  toggleZenViewport: () => Promise<void>;
}

const CONTEXT_MENU_EST_WIDTH = 276;
const CONTEXT_MENU_EST_HEIGHT = 360;
const FLUID_PULL_THRESHOLD_PX = 14;

function getDynamicRadialClampRadius(
  cfg: Pick<
    BrowserAdaptConfig,
    'radialMenuMode' | 'radialLayerCount' | 'radialLayerSlotCounts'
  >,
  vw: number,
  vh: number,
): number {
  if (cfg.radialMenuMode === 'fisheye_cluster') {
    const geom = computeFisheyeConstellationGeometry({
      layerCount: cfg.radialLayerCount,
      layerSlotCounts: cfg.radialLayerSlotCounts,
      viewportWidth: vw,
      viewportHeight: vh,
    });
    return Math.round(geom.outerR + 18);
  }
  const geom = computeMultiRingRadialGeometry({
    layerCount: cfg.radialLayerCount,
    layerSlotCounts: cfg.radialLayerSlotCounts,
    viewportWidth: vw,
    viewportHeight: vh,
  });
  return Math.round(geom.outerR + 14);
}

export function useBrowserPrecisionAdapt(
  partialConfig: Partial<BrowserAdaptConfig> | undefined,
  onNotify?: (msg: string) => void,
): BrowserPrecisionAdaptState {
  const adaptConfig = useMemo(
    () => resolveBrowserAdaptConfig(partialConfig),
    [partialConfig],
  );
  const adaptRef = useRef<BrowserAdaptConfig>(adaptConfig);
  adaptRef.current = adaptConfig;

  const notifyRef = useRef(onNotify);
  notifyRef.current = onNotify;

  const [capabilities, setCapabilities] = useState<BrowserCapabilities>(() =>
    detectBrowserCapabilities(),
  );
  const [fullscreenMode, setFullscreenMode] = useState<FullscreenRuntimeMode>(() =>
    getActiveFullscreenElement() ? 'native' : 'off',
  );
  const [zenViewport, setZenViewport] = useState(false);
  const baselineDprRef = useRef<number>(
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0
      ? window.devicePixelRatio
      : 1,
  );
  const [browserZoomScale, setBrowserZoomScale] = useState<number>(() =>
    detectBrowserZoomScale({ baselineDpr: baselineDprRef.current }),
  );
  const [manualUiZoomScale, setManualUiZoomScaleState] = useState<number>(1);
  const [uiZoomDisplayScale, setUiZoomDisplayScale] = useState<number>(() =>
    detectBrowserZoomScale({ baselineDpr: baselineDprRef.current }),
  );
  const browserZoomRef = useRef<number>(browserZoomScale);
  browserZoomRef.current = browserZoomScale;
  const manualZoomRef = useRef<number>(manualUiZoomScale);
  manualZoomRef.current = manualUiZoomScale;
  const zoomIntegratorRef = useRef<SmoothZoomIntegratorState>(
    createSmoothZoomIntegratorState(browserZoomScale),
  );
  const zoomRafRef = useRef<number | null>(null);
  const zoomLastTimeRef = useRef<number>(0);

  const uiZoomMode = resolveUiZoomMode(adaptConfig);

  const applyZoomCssVars = useCallback(
    (displayScale: number, curBrowserScale: number, activeMode: UiZoomMode) => {
      if (typeof document === 'undefined') return;
      const root = document.documentElement;
      const compensation = computeUiZoomCompensationScale(displayScale, curBrowserScale);
      root.style.setProperty('--ts-browser-zoom', curBrowserScale.toFixed(4));
      root.style.setProperty('--ts-ui-zoom', displayScale.toFixed(4));
      root.style.setProperty('--ts-ui-zoom-scale', compensation.toFixed(4));
      if (activeMode !== 'locked' && Math.abs(compensation - 1) > 0.001) {
        root.setAttribute('data-ts-ui-zoom-active', 'true');
      } else {
        root.removeAttribute('data-ts-ui-zoom-active');
      }
    },
    [],
  );

  const stopZoomAnimation = useCallback(() => {
    if (zoomRafRef.current !== null) {
      cancelAnimationFrame(zoomRafRef.current);
      zoomRafRef.current = null;
    }
    zoomLastTimeRef.current = 0;
  }, []);

  const scheduleZoomAnimation = useCallback(
    (nextTargetZoom: number, curBrowserScale: number) => {
      const mode = resolveUiZoomMode(adaptRef.current);
      if (mode !== 'smooth') {
        stopZoomAnimation();
        zoomIntegratorRef.current = createSmoothZoomIntegratorState(nextTargetZoom);
        applyZoomCssVars(nextTargetZoom, curBrowserScale, mode);
        setUiZoomDisplayScale(nextTargetZoom);
        return;
      }

      zoomIntegratorRef.current = setSmoothZoomTarget(zoomIntegratorRef.current, nextTargetZoom);
      if (!zoomIntegratorRef.current.active) {
        applyZoomCssVars(zoomIntegratorRef.current.position, curBrowserScale, mode);
        setUiZoomDisplayScale(zoomIntegratorRef.current.position);
        return;
      }

      if (zoomRafRef.current !== null) return;
      zoomLastTimeRef.current = performance.now();

      const tick = (now: number) => {
        const dtSec = Math.max(0, (now - zoomLastTimeRef.current) / 1000);
        zoomLastTimeRef.current = now;
        const next = stepSmoothZoomIntegrator(zoomIntegratorRef.current, dtSec);
        zoomIntegratorRef.current = next;
        const liveMode = resolveUiZoomMode(adaptRef.current);
        applyZoomCssVars(next.position, browserZoomRef.current, liveMode);
        setUiZoomDisplayScale(Math.round(next.position * 1000) / 1000);

        if (next.active && liveMode === 'smooth') {
          zoomRafRef.current = requestAnimationFrame(tick);
        } else {
          zoomRafRef.current = null;
          zoomLastTimeRef.current = 0;
          if (!next.active) {
            applyZoomCssVars(next.target, browserZoomRef.current, liveMode);
          }
        }
      };

      zoomRafRef.current = requestAnimationFrame(tick);
    },
    [applyZoomCssVars, stopZoomAnimation],
  );

  const setManualUiZoomScale = useCallback(
    (scale: number) => {
      const clamped = clampUiZoomScale(scale, 1);
      manualZoomRef.current = clamped;
      setManualUiZoomScaleState(clamped);
      const target = clampUiZoomScale(browserZoomRef.current * clamped, 1);
      scheduleZoomAnimation(target, browserZoomRef.current);
    },
    [scheduleZoomAnimation],
  );

  const resetUiZoom = useCallback(() => {
    if (typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio) && window.devicePixelRatio > 0) {
      baselineDprRef.current = window.devicePixelRatio;
    }
    const nextBrowser = detectBrowserZoomScale({ baselineDpr: baselineDprRef.current });
    browserZoomRef.current = nextBrowser;
    setBrowserZoomScale(nextBrowser);
    manualZoomRef.current = 1;
    setManualUiZoomScaleState(1);
    scheduleZoomAnimation(nextBrowser, nextBrowser);
  }, [scheduleZoomAnimation]);

  const [contextMenu, setContextMenu] = useState<CustomContextMenuState | null>(null);
  const [radialMenu, setRadialMenu] = useState<RadialMenuState | null>(null);
  const [nativeMenuPanel, setNativeMenuPanel] = useState<{ x: number; y: number } | null>(null);
  const [nativeContextArmed, setNativeContextArmed] = useState(false);

  const radialMenuRef = useRef<RadialMenuState | null>(null);
  radialMenuRef.current = radialMenu;
  const radialMenuLockedRef = useRef(false);
  const radialGestureCallbacksRef = useRef<RadialGestureCallbacks | null>(null);

  const nativeContextArmedRef = useRef(false);
  const nativeContextArmTimerRef = useRef<number | null>(null);
  const suppressNextClickUntilRef = useRef<number>(0);
  const lastLongPressOpenAtRef = useRef<number>(0);
  const lastSwipeOrScrollAtRef = useRef<number>(0);
  const activeCanvasPrimaryPointersRef = useRef<Set<number>>(new Set());
  const activePointerDownOriginsRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const lastCanvasToolEndAtRef = useRef<number>(0);

  const softwareFullscreenRef = useRef(false);
  const rightButtonGestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    downAt: number;
    lastDownAt: number;
    lastUpAt: number;
    startX: number;
    startY: number;
    moved: boolean;
    movedDist: number;
    onCanvas: boolean;
    isSpecial: boolean;
    target: EventTarget | null;
    holdConfirmed: boolean;
    sawEarlyContextMenu: boolean;
    deferredMenuOpened: boolean;
    holdTimerId: number | null;
  }>({
    active: false,
    pointerId: null,
    downAt: 0,
    lastDownAt: 0,
    lastUpAt: 0,
    startX: 0,
    startY: 0,
    moved: false,
    movedDist: 0,
    onCanvas: false,
    isSpecial: false,
    target: null,
    holdConfirmed: false,
    sawEarlyContextMenu: false,
    deferredMenuOpened: false,
    holdTimerId: null,
  });

  const longPressRef = useRef<{
    timerId: number | null;
    pointerId: number | null;
    startX: number;
    startY: number;
    pointerType: string;
    target: EventTarget | null;
    fluidEligible: boolean;
  }>({
    timerId: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    pointerType: 'mouse',
    target: null,
    fluidEligible: false,
  });

  const clearPendingLongPress = useCallback(() => {
    if (longPressRef.current.timerId !== null) {
      window.clearTimeout(longPressRef.current.timerId);
      longPressRef.current.timerId = null;
    }
    longPressRef.current.pointerId = null;
    longPressRef.current.target = null;
    longPressRef.current.fluidEligible = false;
  }, []);

  const clearPendingRightHold = useCallback(() => {
    if (rightButtonGestureRef.current.holdTimerId !== null) {
      window.clearTimeout(rightButtonGestureRef.current.holdTimerId);
      rightButtonGestureRef.current.holdTimerId = null;
    }
  }, []);

  const clearNativeContextArm = useCallback(() => {
    nativeContextArmedRef.current = false;
    setNativeContextArmed(false);
    if (nativeContextArmTimerRef.current !== null) {
      window.clearTimeout(nativeContextArmTimerRef.current);
      nativeContextArmTimerRef.current = null;
    }
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.tsNativeContextOnce;
    }
  }, []);

  const armNativeContextMenuOnce = useCallback(() => {
    clearPendingLongPress();
    setContextMenu(null);
    setRadialMenu(null);
    nativeContextArmedRef.current = true;
    setNativeContextArmed(true);
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.tsNativeContextOnce = 'true';
    }
    if (nativeContextArmTimerRef.current !== null) {
      window.clearTimeout(nativeContextArmTimerRef.current);
    }
    nativeContextArmTimerRef.current = window.setTimeout(() => {
      clearNativeContextArm();
    }, 15000);
  }, [clearNativeContextArm, clearPendingLongPress]);

  const openNativeBrowserMenuPanel = useCallback(
    (rawX?: number, rawY?: number) => {
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const pos = clampContextMenuPosition(
        rawX ?? vw * 0.5 - 138,
        rawY ?? vh * 0.5 - 120,
        280,
        270,
        vw,
        vh,
      );
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.tsMenuOpen = 'true';
      }
      armNativeContextMenuOnce();
      setNativeMenuPanel({ x: pos.x, y: pos.y });
    },
    [armNativeContextMenuOnce],
  );

  const closeNativeMenuPanel = useCallback(() => {
    setNativeMenuPanel(null);
  }, []);

  const openRadialMenu = useCallback(
    (
      group: RadialMenuGroup,
      rawX?: number,
      rawY?: number,
      trigger: 'longpress' | 'rightclick' | 'menu' | 'fluid_drag' | 'gamepad' = 'menu',
    ) => {
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const targetX = rawX ?? vw * 0.5;
      const targetY = rawY ?? vh * 0.5;
      const clampR = getDynamicRadialClampRadius(adaptRef.current, vw, vh);
      const center = clampRadialHubCenter(
        targetX,
        targetY,
        clampR,
        vw,
        vh,
      );
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.tsMenuOpen = 'true';
        if (trigger === 'longpress' || trigger === 'fluid_drag') {
          document.documentElement.dataset.tsRadialActive = 'true';
        }
      }
      const nextRadial: RadialMenuState = {
        group,
        centerX: center.x,
        centerY: center.y,
        pointerX: targetX,
        pointerY: targetY,
        gestureActive: trigger === 'longpress' || trigger === 'fluid_drag',
        activePointerId: null,
        trigger,
      };
      radialMenuRef.current = nextRadial;
      setContextMenu(null);
      setRadialMenu(nextRadial);
    },
    [],
  );

  const updateRadialPointer = useCallback((pointerX: number, pointerY: number) => {
    const cur = radialMenuRef.current;
    if (!cur) return;
    if (Math.abs(cur.pointerX - pointerX) < 0.5 && Math.abs(cur.pointerY - pointerY) < 0.5) {
      return;
    }
    const next: RadialMenuState = { ...cur, pointerX, pointerY };
    radialMenuRef.current = next;
    setRadialMenu(next);
  }, []);

  const switchRadialGroup = useCallback(
    (
      group: RadialMenuGroup,
      opts?: { keepGestureActive?: boolean; recenterAtPointer?: boolean },
    ) => {
      const cur = radialMenuRef.current;
      if (!cur) return;
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const clampR = getDynamicRadialClampRadius(adaptRef.current, vw, vh);
      const nextCenter = opts?.recenterAtPointer
        ? clampRadialHubCenter(cur.pointerX, cur.pointerY, clampR, vw, vh)
        : { x: cur.centerX, y: cur.centerY };
      const keep = Boolean(opts?.keepGestureActive && cur.gestureActive);
      const next: RadialMenuState = {
        ...cur,
        group,
        centerX: nextCenter.x,
        centerY: nextCenter.y,
        pointerX: opts?.recenterAtPointer ? cur.pointerX : nextCenter.x,
        pointerY: opts?.recenterAtPointer ? cur.pointerY : nextCenter.y,
        gestureActive: keep,
        activePointerId: keep ? cur.activePointerId : null,
      };
      radialMenuRef.current = next;
      if (!keep && typeof document !== 'undefined') {
        delete document.documentElement.dataset.tsRadialActive;
      }
      setRadialMenu(next);
    },
    [],
  );

  const registerRadialGestureCallbacks = useCallback((cbs: RadialGestureCallbacks | null) => {
    radialGestureCallbacksRef.current = cbs;
  }, []);

  const releaseRadialGesturePin = useCallback(() => {
    const cur = radialMenuRef.current;
    if (!cur) return;
    const next: RadialMenuState = {
      ...cur,
      gestureActive: false,
      activePointerId: null,
    };
    radialMenuRef.current = next;
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.tsRadialActive;
    }
    setRadialMenu(next);
  }, []);

  const setRadialMenuLocked = useCallback((locked: boolean) => {
    radialMenuLockedRef.current = locked;
  }, []);

  const closeRadialMenu = useCallback(() => {
    radialMenuLockedRef.current = false;
    radialMenuRef.current = null;
    if (typeof document !== 'undefined') {
      delete document.documentElement.dataset.tsRadialActive;
    }
    setRadialMenu(null);
  }, []);

  // Apply root attributes, viewport meta, and VisualViewport dimensions
  useEffect(() => {
    applyBrowserAdaptToDocument(adaptConfig, fullscreenMode);
    const dims = syncVisualViewportCssVar(adaptConfig.visualViewportLock);
    setCapabilities({
      ...detectBrowserCapabilities(),
      viewportWidth: dims.width,
      viewportHeight: dims.height,
    });
  }, [adaptConfig, fullscreenMode]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (radialMenu || contextMenu || nativeMenuPanel) {
      document.documentElement.dataset.tsMenuOpen = 'true';
    } else {
      delete document.documentElement.dataset.tsMenuOpen;
    }
    return () => {
      delete document.documentElement.dataset.tsMenuOpen;
    };
  }, [contextMenu, nativeMenuPanel, radialMenu]);

  useEffect(() => {
    if (typeof document === 'undefined') return;
    if (radialMenu?.gestureActive) {
      document.documentElement.dataset.tsRadialActive = 'true';
    } else {
      delete document.documentElement.dataset.tsRadialActive;
    }
    return () => {
      delete document.documentElement.dataset.tsRadialActive;
    };
  }, [radialMenu?.gestureActive]);

  // Keep smooth UI zoom CSS variables synced when mode changes
  useEffect(() => {
    const target = clampUiZoomScale(browserZoomRef.current * manualZoomRef.current, 1);
    scheduleZoomAnimation(target, browserZoomRef.current);
    return () => stopZoomAnimation();
  }, [scheduleZoomAnimation, stopZoomAnimation, uiZoomMode]);

  // Listen to visualViewport / window resize & fullscreen changes
  useEffect(() => {
    const refreshViewport = () => {
      const dims = syncVisualViewportCssVar(adaptRef.current.visualViewportLock);
      const nextBrowserZoom = detectBrowserZoomScale({ baselineDpr: baselineDprRef.current });
      if (Math.abs(nextBrowserZoom - browserZoomRef.current) > 0.002) {
        browserZoomRef.current = nextBrowserZoom;
        setBrowserZoomScale(nextBrowserZoom);
        const target = clampUiZoomScale(nextBrowserZoom * manualZoomRef.current, 1);
        scheduleZoomAnimation(target, nextBrowserZoom);
      }
      setCapabilities({
        ...detectBrowserCapabilities(),
        viewportWidth: dims.width,
        viewportHeight: dims.height,
      });
    };

    const handleFsChange = () => {
      const activeEl = getActiveFullscreenElement();
      if (activeEl) {
        softwareFullscreenRef.current = false;
        setFullscreenMode('native');
      } else if (softwareFullscreenRef.current && adaptRef.current.forceFullscreenFallback) {
        setFullscreenMode('software');
      } else {
        softwareFullscreenRef.current = false;
        setFullscreenMode('off');
        setZenViewport(false);
      }
      refreshViewport();
    };

    window.addEventListener('resize', refreshViewport);
    window.visualViewport?.addEventListener('resize', refreshViewport);
    window.visualViewport?.addEventListener('scroll', refreshViewport);
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    return () => {
      window.removeEventListener('resize', refreshViewport);
      window.visualViewport?.removeEventListener('resize', refreshViewport);
      window.visualViewport?.removeEventListener('scroll', refreshViewport);
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, [scheduleZoomAnimation]);

  // Global browser precision guards (Zoom, Selection, Gestures, Right-Click Menu, Radial Long-Press)
  useEffect(() => {
    const isCanvasTarget = (target: EventTarget | null): boolean => {
      if (!target || typeof target !== 'object') return false;
      const el = target as HTMLElement;
      return Boolean(
        typeof el.closest === 'function' && el.closest('[data-testid="planet-canvas-mount"]'),
      );
    };

    const isInsideFloatingMenu = (target: EventTarget | null): boolean => {
      if (!target || typeof target !== 'object') return false;
      const el = target as HTMLElement;
      return Boolean(
        typeof el.closest === 'function' &&
          el.closest(
            '[data-testid="radial-marking-menu"], [data-testid="custom-context-menu"], [data-testid="native-browser-menu-panel"]',
          ),
      );
    };

    const openContextOrModuleRadial = (
      target: EventTarget | null,
      clientX: number,
      clientY: number,
      onCanvas: boolean,
    ) => {
      // Right-click on multi-mode UI controls directly pops THAT module's Radial Marking Menu
      if (!onCanvas) {
        const radialGroup = resolveRadialGroupFromTarget(target);
        if (radialGroup) {
          const vw = window.innerWidth || 1280;
          const vh = window.innerHeight || 800;
          const clampR = getDynamicRadialClampRadius(adaptRef.current, vw, vh);
          const center = clampRadialHubCenter(
            clientX,
            clientY,
            clampR,
            vw,
            vh,
          );
          if (typeof document !== 'undefined') {
            document.documentElement.dataset.tsMenuOpen = 'true';
          }
          setContextMenu(null);
          setNativeMenuPanel(null);
          setRadialMenu({
            group: radialGroup,
            centerX: center.x,
            centerY: center.y,
            pointerX: clientX,
            pointerY: clientY,
            gestureActive: false,
            activePointerId: null,
            trigger: 'rightclick',
          });
          return;
        }
      }

      // Otherwise open context-aware CustomContextMenu (viewport menu on canvas vs UI menu on UI)
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.tsMenuOpen = 'true';
      }
      setRadialMenu(null);
      setNativeMenuPanel(null);
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const pos = clampContextMenuPosition(
        clientX,
        clientY,
        CONTEXT_MENU_EST_WIDTH,
        CONTEXT_MENU_EST_HEIGHT,
        vw,
        vh,
      );
      setContextMenu({
        x: pos.x,
        y: pos.y,
        onCanvas,
      });
    };

    const handleWheel = (e: WheelEvent) => {
      const zoomLocked = resolveUiZoomMode(adaptRef.current) === 'locked';
      if (zoomLocked && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        return;
      }
      if (adaptRef.current.blockContextMenuOnSwipe) {
        lastSwipeOrScrollAtRef.current = performance.now();
        clearPendingLongPress();
        clearPendingRightHold();
      }
    };

    const handleScroll = () => {
      if (!adaptRef.current.blockContextMenuOnSwipe) return;
      lastSwipeOrScrollAtRef.current = performance.now();
      clearPendingLongPress();
      clearPendingRightHold();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      const zoomLocked = resolveUiZoomMode(adaptRef.current) === 'locked';
      if (zoomLocked && (e.ctrlKey || e.metaKey)) {
        if (
          (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_' || e.key === '0') &&
          !isEditableOrSelectableTarget(e.target)
        ) {
          e.preventDefault();
        }
      }
      if (e.key === 'Escape') {
        radialMenuLockedRef.current = false;
        setContextMenu(null);
        setRadialMenu(null);
        setNativeMenuPanel(null);
      }
    };

    const handleGesture = (e: Event) => {
      const zoomLocked = resolveUiZoomMode(adaptRef.current) === 'locked';
      if (zoomLocked || adaptRef.current.disableBrowserGestures) {
        // When smooth/native zoom is active, allow pinch/gesture zoom to sync with browser UI zoom
        if (zoomLocked) {
          e.preventDefault();
        }
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      const cfg = adaptRef.current;
      const zoomLocked = resolveUiZoomMode(cfg) === 'locked';
      if (zoomLocked && e.touches.length >= 2) {
        lastSwipeOrScrollAtRef.current = performance.now();
        clearPendingLongPress();
        clearPendingRightHold();
        e.preventDefault();
        return;
      }
      if (!zoomLocked && !cfg.disableBrowserGestures) return;
      if (cfg.disableBrowserGestures && e.touches.length === 1) {
        const touch = e.touches[0];
        const vw = window.innerWidth || document.documentElement.clientWidth;
        if (
          shouldBlockEdgeSwipeStart(touch.clientX, vw, 22) &&
          !(
            touch.target instanceof HTMLElement &&
            touch.target.closest('[data-allow-edge-scroll="true"]')
          )
        ) {
          e.preventDefault();
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (radialMenuRef.current?.gestureActive) {
        e.preventDefault();
        return;
      }
      const cfg = adaptRef.current;
      const zoomLocked = resolveUiZoomMode(cfg) === 'locked';
      if (e.touches.length >= 2) {
        lastSwipeOrScrollAtRef.current = performance.now();
        clearPendingLongPress();
        clearPendingRightHold();
        if (zoomLocked) {
          e.preventDefault();
        }
      }
    };

    const handleDragStart = (e: DragEvent) => {
      if (radialMenuRef.current?.gestureActive || longPressRef.current.fluidEligible) {
        e.preventDefault();
        return;
      }
      if (!adaptRef.current.disableBrowserGestures) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.draggable || target.closest('[draggable="true"]'))) {
        return;
      }
      e.preventDefault();
    };

    const handleSelectStart = (e: Event) => {
      if (nativeContextArmedRef.current) return;
      if (!adaptRef.current.disableTextSelection) return;
      if (!isEditableOrSelectableTarget(e.target)) {
        e.preventDefault();
      }
    };

    const isToolUsageActive = (buttons?: number): boolean => {
      if (buttons !== undefined && (buttons & 1) !== 0) return true;
      if (activeCanvasPrimaryPointersRef.current.size > 0) return true;
      if (performance.now() - lastCanvasToolEndAtRef.current < 450) return true;
      if (typeof document !== 'undefined' && document.documentElement.dataset.tsToolActive === 'true') {
        return true;
      }
      return false;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const now = performance.now();
      suppressNextClickUntilRef.current = 0;
      const cfg = adaptRef.current;
      const onCanvas = isCanvasTarget(e.target);

      activePointerDownOriginsRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
      });

      if (
        onCanvas &&
        (e.button === 0 || e.pointerType === 'touch' || e.pointerType === 'pen')
      ) {
        activeCanvasPrimaryPointersRef.current.add(e.pointerId);
        clearPendingLongPress();
        setContextMenu(null);
        if (!radialMenuLockedRef.current) {
          radialMenuRef.current = null;
          setRadialMenu(null);
        }
        setNativeMenuPanel(null);
      }

      if (e.button === 2) {
        clearPendingLongPress();
        clearPendingRightHold();
        if (isNoContextMenuTarget(e.target)) {
          e.preventDefault();
          e.stopPropagation();
          rightButtonGestureRef.current.active = false;
          radialMenuRef.current = null;
          setContextMenu(null);
          setRadialMenu(null);
          setNativeMenuPanel(null);
          return;
        }
        if (isToolUsageActive(e.buttons)) {
          rightButtonGestureRef.current.active = false;
          radialMenuRef.current = null;
          setContextMenu(null);
          setRadialMenu(null);
          setNativeMenuPanel(null);
          return;
        }

        const isSpecial = isSpecialContextTriggerTarget(e.target);
        const timing = resolveContextMenuTriggerTiming({
          isSpecialTarget: isSpecial,
          adaptConfig: cfg,
        });
        const startX = e.clientX;
        const startY = e.clientY;
        const pointerId = e.pointerId;
        const target = e.target;

        rightButtonGestureRef.current = {
          active: true,
          pointerId,
          downAt: now,
          lastDownAt: now,
          lastUpAt: rightButtonGestureRef.current.lastUpAt,
          startX,
          startY,
          moved: false,
          movedDist: 0,
          onCanvas,
          isSpecial,
          target,
          holdConfirmed: isSpecial || timing.rightClickHoldMs <= 0,
          sawEarlyContextMenu: false,
          deferredMenuOpened: false,
          holdTimerId: null,
        };

        if (
          !isSpecial &&
          timing.rightClickHoldMs > 0 &&
          cfg.customContextMenu &&
          !isEditableOrSelectableTarget(target) &&
          !nativeContextArmedRef.current
        ) {
          rightButtonGestureRef.current.holdTimerId = window.setTimeout(() => {
            const g = rightButtonGestureRef.current;
            g.holdTimerId = null;
            if (!g.active || g.pointerId !== pointerId || g.moved) return;
            if (isToolUsageActive()) return;
            if (
              shouldSuppressContextMenuForSwipe({
                blockOnSwipe: adaptRef.current.blockContextMenuOnSwipe,
                movedDistancePx: g.movedDist,
                swipeGuardDistancePx: adaptRef.current.swipeGuardDistancePx,
                onCanvas: g.onCanvas,
                nowMs: performance.now(),
                lastSwipeOrScrollAtMs: lastSwipeOrScrollAtRef.current,
              })
            ) {
              return;
            }
            g.holdConfirmed = true;
            if (g.sawEarlyContextMenu) {
              g.deferredMenuOpened = true;
              openContextOrModuleRadial(g.target, g.startX, g.startY, g.onCanvas);
            }
          }, timing.rightClickHoldMs);
        }
        return;
      }

      // Suppress radial long-press during immediate post-scroll / post-swipe cooldown
      if (
        cfg.blockContextMenuOnSwipe &&
        lastSwipeOrScrollAtRef.current > 0 &&
        now - lastSwipeOrScrollAtRef.current < 450
      ) {
        clearPendingLongPress();
        return;
      }

      // Long-press or immediate fluid pull-out on UI triggers Radial Marking Menu ("多功能圆盘")
      if (
        shouldAllowUiRadialGestureStart({
          nativeContextArmed: nativeContextArmedRef.current,
          activeCanvasToolPointers: activeCanvasPrimaryPointersRef.current.size,
          domToolActive:
            typeof document !== 'undefined' &&
            document.documentElement.dataset.tsToolActive === 'true',
          button: e.button,
          pointerType: e.pointerType,
          isPrimary: e.isPrimary,
          insideFloatingMenu: isInsideFloatingMenu(e.target),
          exemptTarget: isRadialLongPressExemptTarget(e.target),
          onCanvas,
        })
      ) {
        clearPendingLongPress();
        const startX = e.clientX;
        const startY = e.clientY;
        const pointerId = e.pointerId;
        const pointerType = e.pointerType;
        const target = e.target;
        const fluidEligible = Boolean(
          cfg.fluidRadialDrag &&
            canFluidPullRadialFromTarget(target, pointerType),
        );
        const isSpecial = isSpecialContextTriggerTarget(target);
        const timing = resolveContextMenuTriggerTiming({
          isSpecialTarget: isSpecial,
          adaptConfig: cfg,
        });

        const timerId = window.setTimeout(() => {
          if (longPressRef.current.pointerId !== pointerId) return;
          longPressRef.current.timerId = null;
          if (
            typeof document !== 'undefined' &&
            document.documentElement.dataset.tsToolActive === 'true'
          ) {
            return;
          }
          if (
            adaptRef.current.blockContextMenuOnSwipe &&
            lastSwipeOrScrollAtRef.current > 0 &&
            performance.now() - lastSwipeOrScrollAtRef.current < 450
          ) {
            return;
          }
          const group: RadialMenuGroup = resolveRadialGroupFromTarget(target) ?? 'ui_hub';
          const vw = window.innerWidth || 1280;
          const vh = window.innerHeight || 800;
          const clampR = getDynamicRadialClampRadius(adaptRef.current, vw, vh);
          const center = clampRadialHubCenter(
            startX,
            startY,
            clampR,
            vw,
            vh,
          );
          suppressNextClickUntilRef.current = performance.now() + 650;
          lastLongPressOpenAtRef.current = performance.now();
          if (typeof document !== 'undefined') {
            document.documentElement.dataset.tsMenuOpen = 'true';
            document.documentElement.dataset.tsRadialActive = 'true';
          }
          const nextRadial: RadialMenuState = {
            group,
            centerX: center.x,
            centerY: center.y,
            pointerX: startX,
            pointerY: startY,
            gestureActive: true,
            activePointerId: pointerId,
            trigger: 'longpress',
          };
          radialMenuRef.current = nextRadial;
          setContextMenu(null);
          setRadialMenu(nextRadial);
        }, timing.longPressMs);

        longPressRef.current = {
          timerId,
          pointerId,
          startX,
          startY,
          pointerType,
          target,
          fluidEligible,
        };
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const cfg = adaptRef.current;
      const now = performance.now();
      const g = rightButtonGestureRef.current;
      if (g.active) {
        const rightDist = Math.hypot(e.clientX - g.startX, e.clientY - g.startY);
        g.movedDist = Math.max(g.movedDist, rightDist);
        const moveLimit = g.onCanvas
          ? Math.min(5, cfg.swipeGuardDistancePx)
          : cfg.swipeGuardDistancePx;
        if (!g.moved && rightDist >= moveLimit) {
          g.moved = true;
          clearPendingRightHold();
          if (cfg.blockContextMenuOnSwipe) {
            lastSwipeOrScrollAtRef.current = now;
          }
        }
      }

      const lp = longPressRef.current;
      const origin = activePointerDownOriginsRef.current.get(e.pointerId);
      if (
        origin &&
        !radialMenuRef.current?.gestureActive &&
        !lp.fluidEligible &&
        (e.buttons !== 0 || e.pointerType === 'touch' || e.pointerType === 'pen')
      ) {
        const downMoved = Math.hypot(e.clientX - origin.x, e.clientY - origin.y);
        if (downMoved >= cfg.swipeGuardDistancePx && cfg.blockContextMenuOnSwipe) {
          lastSwipeOrScrollAtRef.current = now;
        }
      }

      if (lp.timerId !== null && lp.pointerId === e.pointerId) {
        if (
          typeof document !== 'undefined' &&
          document.documentElement.dataset.tsToolActive === 'true'
        ) {
          clearPendingLongPress();
          return;
        }
        const moved = Math.hypot(e.clientX - lp.startX, e.clientY - lp.startY);
        if (lp.fluidEligible && cfg.fluidRadialDrag) {
          if (moved >= FLUID_PULL_THRESHOLD_PX) {
            const pullStartX = lp.startX;
            const pullStartY = lp.startY;
            const pullTarget = lp.target;
            clearPendingLongPress();
            const group: RadialMenuGroup = resolveRadialGroupFromTarget(pullTarget) ?? 'ui_hub';
            const vw = window.innerWidth || 1280;
            const vh = window.innerHeight || 800;
            const clampR = getDynamicRadialClampRadius(adaptRef.current, vw, vh);
            const center = clampRadialHubCenter(
              pullStartX,
              pullStartY,
              clampR,
              vw,
              vh,
            );
            suppressNextClickUntilRef.current = now + 800;
            lastLongPressOpenAtRef.current = now;
            if (typeof document !== 'undefined') {
              document.documentElement.dataset.tsMenuOpen = 'true';
              document.documentElement.dataset.tsRadialActive = 'true';
            }
            const nextRadial: RadialMenuState = {
              group,
              centerX: center.x,
              centerY: center.y,
              pointerX: e.clientX,
              pointerY: e.clientY,
              gestureActive: true,
              activePointerId: e.pointerId,
              trigger: 'fluid_drag',
            };
            radialMenuRef.current = nextRadial;
            setContextMenu(null);
            setNativeMenuPanel(null);
            setRadialMenu(nextRadial);
            return;
          }
        } else {
          const inDragScroll =
            lp.target instanceof Element &&
            Boolean(lp.target.closest('[data-drag-scroll="true"]'));
          const cancelDist = inDragScroll
            ? Math.min(5, cfg.swipeGuardDistancePx)
            : cfg.swipeGuardDistancePx;
          if (moved >= cancelDist) {
            clearPendingLongPress();
            if (cfg.blockContextMenuOnSwipe) {
              lastSwipeOrScrollAtRef.current = now;
            }
          }
        }
      }

      const rm = radialMenuRef.current;
      if (rm) {
        if (!rm.gestureActive || rm.activePointerId === e.pointerId || rm.activePointerId === null) {
          const nextRm: RadialMenuState = {
            ...rm,
            pointerX: e.clientX,
            pointerY: e.clientY,
          };
          radialMenuRef.current = nextRm;
          setRadialMenu(nextRm);
        }
      }
    };

    const handlePointerUpOrCancel = (e: PointerEvent) => {
      activePointerDownOriginsRef.current.delete(e.pointerId);
      if (activeCanvasPrimaryPointersRef.current.delete(e.pointerId)) {
        lastCanvasToolEndAtRef.current = performance.now();
      }
      if (
        rightButtonGestureRef.current.active &&
        (e.button === 2 || rightButtonGestureRef.current.pointerId === e.pointerId)
      ) {
        rightButtonGestureRef.current.active = false;
        rightButtonGestureRef.current.lastUpAt = performance.now();
        clearPendingRightHold();
      }
      if (longPressRef.current.pointerId === e.pointerId) {
        clearPendingLongPress();
      }
      const rm = radialMenuRef.current;
      if (
        rm?.gestureActive &&
        (rm.activePointerId === null || rm.activePointerId === e.pointerId)
      ) {
        suppressNextClickUntilRef.current = Math.max(
          suppressNextClickUntilRef.current,
          performance.now() + 140,
        );
        if (e.type === 'pointercancel') {
          radialGestureCallbacksRef.current?.onCancel(e.pointerId);
        } else {
          radialGestureCallbacksRef.current?.onRelease(e.clientX, e.clientY, e.pointerId);
        }
      }
    };

    const handleSuppressedClick = (e: MouseEvent) => {
      if (performance.now() < suppressNextClickUntilRef.current) {
        suppressNextClickUntilRef.current = 0;
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleContextMenu = (e: MouseEvent) => {
      const now = performance.now();
      const cfg = adaptRef.current;
      const g = rightButtonGestureRef.current;
      const onCanvas = isCanvasTarget(e.target);

      // -1. Unconditionally block ALL context menus (custom, radial, native) on touch widgets/sliders
      if (isNoContextMenuTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
        clearPendingRightHold();
        g.active = false;
        radialMenuRef.current = null;
        setContextMenu(null);
        setRadialMenu(null);
        setNativeMenuPanel(null);
        return;
      }

      // 0. While actively using a tool (left-hold / touch sculpt / tractor / active stroke),
      // NEVER allow ANY right-click menu (custom, radial, or native) to pop up.
      if (isToolUsageActive(e.buttons)) {
        e.preventDefault();
        e.stopPropagation();
        clearPendingRightHold();
        g.active = false;
        setContextMenu(null);
        setRadialMenu(null);
        setNativeMenuPanel(null);
        return;
      }

      // 1. Direct pass-through on explicit native-context triggers (e.g. right-clicking the Native Menu button)
      if (
        e.target instanceof Element &&
        e.target.closest('[data-native-context-target="true"]')
      ) {
        return;
      }

      // 2. One-shot browser native context menu authorization
      if (nativeContextArmedRef.current) {
        nativeContextArmedRef.current = false;
        setNativeContextArmed(false);
        setNativeMenuPanel(null);
        if (nativeContextArmTimerRef.current !== null) {
          window.clearTimeout(nativeContextArmTimerRef.current);
          nativeContextArmTimerRef.current = null;
        }
        window.setTimeout(() => {
          if (typeof document !== 'undefined') {
            delete document.documentElement.dataset.tsNativeContextOnce;
          }
        }, 0);
        return;
      }

      if (!cfg.customContextMenu) {
        return;
      }
      if (isEditableOrSelectableTarget(e.target)) {
        return;
      }
      e.preventDefault();

      // Yield right-click to SmartRangeSlider's own workbench toggle
      if (
        e.target instanceof Element &&
        e.target.closest('[data-slider-workbench-host="true"]')
      ) {
        return;
      }

      // Suppress duplicate OS long-press contextmenu event right after radial ring opened
      if (radialMenuRef.current && now - lastLongPressOpenAtRef.current < 800) {
        return;
      }

      // Deferred menu already opened when hold threshold completed
      if (g.deferredMenuOpened) {
        g.deferredMenuOpened = false;
        return;
      }

      // Block suspected swipe / drag / scroll gestures so they never accidentally pop a context menu
      const pointerDist = g.lastDownAt > 0 && now - g.lastDownAt < 5000 ? g.movedDist : 0;
      const movedDistancePx = Math.max(
        pointerDist,
        g.moved ? cfg.swipeGuardDistancePx : 0,
      );
      if (
        shouldSuppressContextMenuForSwipe({
          blockOnSwipe: cfg.blockContextMenuOnSwipe,
          movedDistancePx,
          swipeGuardDistancePx: cfg.swipeGuardDistancePx,
          onCanvas,
          nowMs: now,
          lastSwipeOrScrollAtMs: lastSwipeOrScrollAtRef.current,
        })
      ) {
        clearPendingRightHold();
        return;
      }

      // Lengthened right-click threshold for ordinary buttons & blank interfaces vs instant for special buttons
      const isSpecial = isSpecialContextTriggerTarget(e.target);
      const timing = resolveContextMenuTriggerTiming({
        isSpecialTarget: isSpecial,
        adaptConfig: cfg,
      });
      const fromRightPointer =
        g.active ||
        e.button === 2 ||
        (g.lastDownAt > 0 && now - g.lastDownAt < 4000);
      const heldDurationMs = g.lastDownAt > 0 ? Math.max(0, now - g.lastDownAt) : 0;
      const decision = shouldAllowRightClickContextTrigger({
        isSpecialTarget: isSpecial,
        requiredHoldMs: timing.rightClickHoldMs,
        heldDurationMs,
        buttonStillDown: g.active,
        holdConfirmed: g.holdConfirmed,
        fromKeyboardShortcut: !fromRightPointer,
      });

      if (decision === 'defer_until_hold') {
        g.sawEarlyContextMenu = true;
        g.target = e.target;
        return;
      }
      if (decision === 'suppress') {
        return;
      }

      openContextOrModuleRadial(e.target, e.clientX, e.clientY, onCanvas);
    };

    window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    window.addEventListener('scroll', handleScroll, { capture: true, passive: true });
    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('gesturestart', handleGesture, { passive: false });
    window.addEventListener('gesturechange', handleGesture, { passive: false });
    window.addEventListener('gestureend', handleGesture, { passive: false });
    window.addEventListener('touchstart', handleTouchStart, { passive: false });
    window.addEventListener('touchmove', handleTouchMove, { passive: false });
    window.addEventListener('dragstart', handleDragStart, { capture: true });
    document.addEventListener('selectstart', handleSelectStart, { capture: true });
    window.addEventListener('pointerdown', handlePointerDown, { capture: true });
    window.addEventListener('pointermove', handlePointerMove, { capture: true });
    window.addEventListener('pointerup', handlePointerUpOrCancel, { capture: true });
    window.addEventListener('pointercancel', handlePointerUpOrCancel, { capture: true });
    window.addEventListener('click', handleSuppressedClick, { capture: true });
    window.addEventListener('contextmenu', handleContextMenu, { capture: true });

    return () => {
      clearPendingLongPress();
      clearPendingRightHold();
      window.removeEventListener('wheel', handleWheel, true);
      window.removeEventListener('scroll', handleScroll, true);
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('gesturestart', handleGesture);
      window.removeEventListener('gesturechange', handleGesture);
      window.removeEventListener('gestureend', handleGesture);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('dragstart', handleDragStart, true);
      document.removeEventListener('selectstart', handleSelectStart, true);
      window.removeEventListener('pointerdown', handlePointerDown, true);
      window.removeEventListener('pointermove', handlePointerMove, true);
      window.removeEventListener('pointerup', handlePointerUpOrCancel, true);
      window.removeEventListener('pointercancel', handlePointerUpOrCancel, true);
      window.removeEventListener('click', handleSuppressedClick, true);
      window.removeEventListener('contextmenu', handleContextMenu, true);
    };
  }, [clearPendingLongPress, clearPendingRightHold]);

  useEffect(() => {
    return () => {
      clearNativeContextArm();
    };
  }, [clearNativeContextArm]);

  const enterFullscreen = useCallback(
    async (preferZen = false): Promise<FullscreenRuntimeMode> => {
      const caps = detectBrowserCapabilities();
      const strategy = resolveFullscreenStrategy(
        caps,
        adaptRef.current.forceFullscreenFallback,
      );

      let activeMode: FullscreenRuntimeMode = 'off';
      if (strategy === 'native') {
        const nativeOk = await attemptNativeFullscreen();
        if (nativeOk) {
          softwareFullscreenRef.current = false;
          activeMode = 'native';
        }
      }

      if (activeMode === 'off' && adaptRef.current.forceFullscreenFallback) {
        softwareFullscreenRef.current = true;
        activeMode = 'software';
        if (!caps.isInIframe) {
          try {
            window.scrollTo(0, 1);
          } catch {
            // ignore scroll restriction
          }
        }
      }

      setFullscreenMode(activeMode);
      if (preferZen && activeMode !== 'off') {
        setZenViewport(true);
      }

      if (activeMode === 'native') {
        notifyRef.current?.('已进入系统全屏模式');
      } else if (activeMode === 'software') {
        notifyRef.current?.(
          caps.isMobileEdge
            ? '检测到移动端 Edge 全屏受限，已自动启用软件强制沉浸全屏视口'
            : '当前环境限制原生全屏，已启用软件强制沉浸全屏视口',
        );
      } else {
        notifyRef.current?.('当前浏览器拒绝全屏且已关闭软件全屏接管');
      }

      window.setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 60);

      return activeMode;
    },
    [],
  );

  const exitFullscreen = useCallback(async (): Promise<void> => {
    softwareFullscreenRef.current = false;
    setZenViewport(false);
    await attemptExitNativeFullscreen();
    setFullscreenMode('off');
    window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
  }, []);

  const toggleFullscreen = useCallback(async (): Promise<void> => {
    if (fullscreenMode !== 'off') {
      await exitFullscreen();
      notifyRef.current?.('已退出全屏模式');
    } else {
      await enterFullscreen(false);
    }
  }, [enterFullscreen, exitFullscreen, fullscreenMode]);

  const toggleZenViewport = useCallback(async (): Promise<void> => {
    if (zenViewport) {
      setZenViewport(false);
      notifyRef.current?.('已恢复工程界面控件');
      window.setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 40);
      return;
    }
    if (fullscreenMode === 'off') {
      await enterFullscreen(true);
    } else {
      setZenViewport(true);
      window.setTimeout(() => {
        window.dispatchEvent(new Event('resize'));
      }, 40);
    }
  }, [enterFullscreen, fullscreenMode, zenViewport]);

  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  return {
    adaptConfig,
    capabilities,
    fullscreenMode,
    zenViewport,
    uiZoomMode,
    browserZoomScale,
    manualUiZoomScale,
    uiZoomDisplayScale,
    setManualUiZoomScale,
    resetUiZoom,
    contextMenu,
    radialMenu,
    nativeMenuPanel,
    nativeContextArmed,
    closeContextMenu,
    openRadialMenu,
    updateRadialPointer,
    switchRadialGroup,
    registerRadialGestureCallbacks,
    releaseRadialGesturePin,
    setRadialMenuLocked,
    closeRadialMenu,
    openNativeBrowserMenuPanel,
    closeNativeMenuPanel,
    armNativeContextMenuOnce,
    cancelNativeContextArm: clearNativeContextArm,
    enterFullscreen,
    exitFullscreen,
    toggleFullscreen,
    toggleZenViewport,
  };
}
