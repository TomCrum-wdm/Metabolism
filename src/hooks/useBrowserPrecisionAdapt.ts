import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  applyBrowserAdaptToDocument,
  attemptExitNativeFullscreen,
  attemptNativeFullscreen,
  BrowserAdaptConfig,
  BrowserCapabilities,
  clampContextMenuPosition,
  detectBrowserCapabilities,
  FullscreenRuntimeMode,
  getActiveFullscreenElement,
  isEditableOrSelectableTarget,
  isNoContextMenuTarget,
  resolveBrowserAdaptConfig,
  resolveFullscreenStrategy,
  shouldBlockEdgeSwipeStart,
  syncVisualViewportCssVar,
} from '../engine/browserAdapt';
import {
  canFluidPullRadialFromTarget,
  clampRadialHubCenter,
  isRadialLongPressExemptTarget,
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
  trigger: 'longpress' | 'rightclick' | 'menu' | 'fluid_drag';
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
  contextMenu: CustomContextMenuState | null;
  radialMenu: RadialMenuState | null;
  nativeMenuPanel: { x: number; y: number } | null;
  nativeContextArmed: boolean;
  closeContextMenu: () => void;
  openRadialMenu: (
    group: RadialMenuGroup,
    rawX?: number,
    rawY?: number,
    trigger?: 'longpress' | 'rightclick' | 'menu' | 'fluid_drag',
  ) => void;
  switchRadialGroup: (
    group: RadialMenuGroup,
    opts?: { keepGestureActive?: boolean; recenterAtPointer?: boolean },
  ) => void;
  registerRadialGestureCallbacks: (cbs: RadialGestureCallbacks | null) => void;
  releaseRadialGesturePin: () => void;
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
const RADIAL_OUTER_CLAMP_RADIUS = 148;
const LONG_PRESS_DELAY_MS = 380;
const FLUID_PULL_THRESHOLD_PX = 14;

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
  const [contextMenu, setContextMenu] = useState<CustomContextMenuState | null>(null);
  const [radialMenu, setRadialMenu] = useState<RadialMenuState | null>(null);
  const [nativeMenuPanel, setNativeMenuPanel] = useState<{ x: number; y: number } | null>(null);
  const [nativeContextArmed, setNativeContextArmed] = useState(false);

  const radialMenuRef = useRef<RadialMenuState | null>(null);
  radialMenuRef.current = radialMenu;
  const radialGestureCallbacksRef = useRef<RadialGestureCallbacks | null>(null);

  const nativeContextArmedRef = useRef(false);
  const nativeContextArmTimerRef = useRef<number | null>(null);
  const suppressNextClickUntilRef = useRef<number>(0);
  const lastLongPressOpenAtRef = useRef<number>(0);
  const activeCanvasPrimaryPointersRef = useRef<Set<number>>(new Set());
  const lastCanvasToolEndAtRef = useRef<number>(0);

  const softwareFullscreenRef = useRef(false);
  const rightButtonGestureRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    moved: boolean;
    onCanvas: boolean;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    moved: false,
    onCanvas: false,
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
      trigger: 'longpress' | 'rightclick' | 'menu' | 'fluid_drag' = 'menu',
    ) => {
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const targetX = rawX ?? vw * 0.5;
      const targetY = rawY ?? vh * 0.5;
      const center = clampRadialHubCenter(
        targetX,
        targetY,
        RADIAL_OUTER_CLAMP_RADIUS,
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

  const switchRadialGroup = useCallback(
    (
      group: RadialMenuGroup,
      opts?: { keepGestureActive?: boolean; recenterAtPointer?: boolean },
    ) => {
      const cur = radialMenuRef.current;
      if (!cur) return;
      const vw = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
      const vh = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
      const nextCenter = opts?.recenterAtPointer
        ? clampRadialHubCenter(cur.pointerX, cur.pointerY, RADIAL_OUTER_CLAMP_RADIUS, vw, vh)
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

  const closeRadialMenu = useCallback(() => {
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

  // Listen to visualViewport / window resize & fullscreen changes
  useEffect(() => {
    const refreshViewport = () => {
      const dims = syncVisualViewportCssVar(adaptRef.current.visualViewportLock);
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
    document.addEventListener('fullscreenchange', handleFsChange);
    document.addEventListener('webkitfullscreenchange', handleFsChange);

    return () => {
      window.removeEventListener('resize', refreshViewport);
      window.visualViewport?.removeEventListener('resize', refreshViewport);
      document.removeEventListener('fullscreenchange', handleFsChange);
      document.removeEventListener('webkitfullscreenchange', handleFsChange);
    };
  }, []);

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

    const handleWheel = (e: WheelEvent) => {
      if (adaptRef.current.disableBrowserZoom && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (adaptRef.current.disableBrowserZoom && (e.ctrlKey || e.metaKey)) {
        if (
          (e.key === '+' || e.key === '=' || e.key === '-' || e.key === '_' || e.key === '0') &&
          !isEditableOrSelectableTarget(e.target)
        ) {
          e.preventDefault();
        }
      }
      if (e.key === 'Escape') {
        setContextMenu(null);
        setRadialMenu(null);
        setNativeMenuPanel(null);
      }
    };

    const handleGesture = (e: Event) => {
      if (adaptRef.current.disableBrowserZoom || adaptRef.current.disableBrowserGestures) {
        e.preventDefault();
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      const cfg = adaptRef.current;
      if (!cfg.disableBrowserZoom && !cfg.disableBrowserGestures) return;
      if (cfg.disableBrowserZoom && e.touches.length >= 2) {
        clearPendingLongPress();
        e.preventDefault();
        return;
      }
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
      if (cfg.disableBrowserZoom && e.touches.length >= 2) {
        clearPendingLongPress();
        e.preventDefault();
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
      const onCanvas = isCanvasTarget(e.target);

      if (
        onCanvas &&
        (e.button === 0 || e.pointerType === 'touch' || e.pointerType === 'pen')
      ) {
        activeCanvasPrimaryPointersRef.current.add(e.pointerId);
        clearPendingLongPress();
        radialMenuRef.current = null;
        setContextMenu(null);
        setRadialMenu(null);
        setNativeMenuPanel(null);
      }

      if (e.button === 2) {
        clearPendingLongPress();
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
        rightButtonGestureRef.current = {
          active: true,
          startX: e.clientX,
          startY: e.clientY,
          moved: false,
          onCanvas,
        };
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
          adaptRef.current.fluidRadialDrag &&
            canFluidPullRadialFromTarget(target, pointerType),
        );
        const timerId = window.setTimeout(() => {
          if (longPressRef.current.pointerId !== pointerId) return;
          longPressRef.current.timerId = null;
          const group: RadialMenuGroup = resolveRadialGroupFromTarget(target) ?? 'ui_hub';
          const vw = window.innerWidth || 1280;
          const vh = window.innerHeight || 800;
          const center = clampRadialHubCenter(
            startX,
            startY,
            RADIAL_OUTER_CLAMP_RADIUS,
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
        }, LONG_PRESS_DELAY_MS);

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
      const g = rightButtonGestureRef.current;
      if (g.active && !g.moved) {
        if (Math.hypot(e.clientX - g.startX, e.clientY - g.startY) >= 5) {
          g.moved = true;
        }
      }

      const lp = longPressRef.current;
      if (lp.timerId !== null && lp.pointerId === e.pointerId) {
        const moved = Math.hypot(e.clientX - lp.startX, e.clientY - lp.startY);
        if (lp.fluidEligible && adaptRef.current.fluidRadialDrag) {
          if (moved >= FLUID_PULL_THRESHOLD_PX) {
            const pullStartX = lp.startX;
            const pullStartY = lp.startY;
            const pullTarget = lp.target;
            clearPendingLongPress();
            const group: RadialMenuGroup = resolveRadialGroupFromTarget(pullTarget) ?? 'ui_hub';
            const vw = window.innerWidth || 1280;
            const vh = window.innerHeight || 800;
            const center = clampRadialHubCenter(
              pullStartX,
              pullStartY,
              RADIAL_OUTER_CLAMP_RADIUS,
              vw,
              vh,
            );
            suppressNextClickUntilRef.current = performance.now() + 800;
            lastLongPressOpenAtRef.current = performance.now();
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
        } else if (moved >= 10) {
          clearPendingLongPress();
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
      if (activeCanvasPrimaryPointersRef.current.delete(e.pointerId)) {
        lastCanvasToolEndAtRef.current = performance.now();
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
          performance.now() + 350,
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
      const g = rightButtonGestureRef.current;
      const onCanvas = isCanvasTarget(e.target);
      const draggedCanvas = g.onCanvas && g.moved;
      rightButtonGestureRef.current.active = false;

      // -1. Unconditionally block ALL context menus (custom, radial, native) on touch widgets/sliders
      if (isNoContextMenuTarget(e.target)) {
        e.preventDefault();
        e.stopPropagation();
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

      if (!adaptRef.current.customContextMenu) {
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
      if (radialMenuRef.current && performance.now() - lastLongPressOpenAtRef.current < 800) {
        return;
      }

      if (draggedCanvas) {
        return;
      }

      // 3. Right-click on multi-mode UI controls directly pops THAT module's Radial Marking Menu ("圆环")
      if (!onCanvas) {
        const radialGroup = resolveRadialGroupFromTarget(e.target);
        if (radialGroup) {
          const vw = window.innerWidth || 1280;
          const vh = window.innerHeight || 800;
          const center = clampRadialHubCenter(
            e.clientX,
            e.clientY,
            RADIAL_OUTER_CLAMP_RADIUS,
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
            pointerX: e.clientX,
            pointerY: e.clientY,
            gestureActive: false,
            activePointerId: null,
            trigger: 'rightclick',
          });
          return;
        }
      }

      // 4. Otherwise open context-aware CustomContextMenu (viewport menu on canvas vs UI menu on UI)
      if (typeof document !== 'undefined') {
        document.documentElement.dataset.tsMenuOpen = 'true';
      }
      setRadialMenu(null);
      setNativeMenuPanel(null);
      const vw = window.innerWidth || 1280;
      const vh = window.innerHeight || 800;
      const pos = clampContextMenuPosition(
        e.clientX,
        e.clientY,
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

    window.addEventListener('wheel', handleWheel, { passive: false, capture: true });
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
      window.removeEventListener('wheel', handleWheel, true);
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
  }, [clearPendingLongPress]);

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
    contextMenu,
    radialMenu,
    nativeMenuPanel,
    nativeContextArmed,
    closeContextMenu,
    openRadialMenu,
    switchRadialGroup,
    registerRadialGestureCallbacks,
    releaseRadialGesturePin,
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
