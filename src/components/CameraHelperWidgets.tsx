import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronUp,
  Compass,
  GripHorizontal,
  Minus,
  Move,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';

export interface CameraHelperPlacement {
  dx: number;
  dy: number;
  collapsed: boolean;
}

export type CameraHelperLayoutMap = Record<string, CameraHelperPlacement>;

const DEFAULT_PLACEMENT: CameraHelperPlacement = { dx: 0, dy: 0, collapsed: false };
const LONG_PRESS_MS = 420;
const LONG_PRESS_MOVE_CANCEL_PX = 8;

const suppressContextMenu = (e: React.SyntheticEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

/**
 * Shared right-click + long-press detector to reveal helper chrome (background & buttons)
 * while keeping helpers completely frameless and button-free by default.
 */
export function useHelperContextReveal(containerRef: React.RefObject<HTMLElement | null>) {
  const [menuOpen, setMenuOpen] = useState(false);
  const lpTimerRef = useRef<number | null>(null);
  const lpOriginRef = useRef<{ x: number; y: number } | null>(null);

  const cancelLongPress = useCallback(() => {
    if (lpTimerRef.current !== null) {
      window.clearTimeout(lpTimerRef.current);
      lpTimerRef.current = null;
    }
    lpOriginRef.current = null;
  }, []);

  useEffect(() => () => cancelLongPress(), [cancelLongPress]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutside = (e: PointerEvent) => {
      const el = containerRef.current;
      if (el && e.target instanceof Node && el.contains(e.target)) return;
      setMenuOpen(false);
    };
    window.addEventListener('pointerdown', handleOutside, true);
    return () => window.removeEventListener('pointerdown', handleOutside, true);
  }, [menuOpen, containerRef]);

  const bindLongPress = {
    onContextMenu: (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      cancelLongPress();
      setMenuOpen(true);
    },
    onPointerDownCapture: (e: React.PointerEvent) => {
      if (e.button === 2) {
        e.preventDefault();
        e.stopPropagation();
        cancelLongPress();
        setMenuOpen(true);
        return;
      }
      cancelLongPress();
      lpOriginRef.current = { x: e.clientX, y: e.clientY };
      lpTimerRef.current = window.setTimeout(() => {
        lpTimerRef.current = null;
        lpOriginRef.current = null;
        setMenuOpen(true);
      }, LONG_PRESS_MS);
    },
    onPointerMoveCapture: (e: React.PointerEvent) => {
      const origin = lpOriginRef.current;
      if (!origin) return;
      if (
        Math.hypot(e.clientX - origin.x, e.clientY - origin.y) >
        LONG_PRESS_MOVE_CANCEL_PX
      ) {
        cancelLongPress();
      }
    },
    onPointerUpCapture: () => {
      cancelLongPress();
    },
    onPointerCancelCapture: () => {
      cancelLongPress();
    },
  };

  return { menuOpen, setMenuOpen, cancelLongPress, bindLongPress };
}

export interface HelperLayoutOptions {
  /** Helper IDs whose collapsed/hidden state must NOT be persisted across reloads */
  nonPersistentCollapseIds?: ReadonlyArray<string>;
}

export function useHelperLayoutState(
  storageKey: string,
  options?: HelperLayoutOptions,
) {
  const nonPersistSetRef = useRef<Set<string>>(
    new Set(options?.nonPersistentCollapseIds ?? []),
  );
  useEffect(() => {
    nonPersistSetRef.current = new Set(options?.nonPersistentCollapseIds ?? []);
  }, [options?.nonPersistentCollapseIds]);

  const [layout, setLayout] = useState<CameraHelperLayoutMap>(() => {
    const nonPersist = new Set(options?.nonPersistentCollapseIds ?? []);
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as unknown;
      if (!parsed || typeof parsed !== 'object') return {};
      const clean: CameraHelperLayoutMap = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        if (!v || typeof v !== 'object') continue;
        const obj = v as Record<string, unknown>;
        clean[k] = {
          dx: typeof obj.dx === 'number' && Number.isFinite(obj.dx) ? Math.round(obj.dx) : 0,
          dy: typeof obj.dy === 'number' && Number.isFinite(obj.dy) ? Math.round(obj.dy) : 0,
          collapsed: nonPersist.has(k) ? false : Boolean(obj.collapsed),
        };
      }
      return clean;
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      const nonPersist = nonPersistSetRef.current;
      const toStore: CameraHelperLayoutMap = {};
      for (const [k, v] of Object.entries(layout)) {
        toStore[k] = nonPersist.has(k) ? { ...v, collapsed: false } : v;
      }
      localStorage.setItem(storageKey, JSON.stringify(toStore));
    } catch {
      // ignore storage quota errors
    }
  }, [storageKey, layout]);

  const getPlacement = useCallback(
    (id: string): CameraHelperPlacement => layout[id] ?? DEFAULT_PLACEMENT,
    [layout],
  );

  const setOffset = useCallback((id: string, dx: number, dy: number) => {
    setLayout((prev) => {
      const cur = prev[id] ?? DEFAULT_PLACEMENT;
      const nx = Math.round(dx);
      const ny = Math.round(dy);
      if (cur.dx === nx && cur.dy === ny) return prev;
      return { ...prev, [id]: { ...cur, dx: nx, dy: ny } };
    });
  }, []);

  const toggleCollapsed = useCallback((id: string) => {
    setLayout((prev) => {
      const cur = prev[id] ?? DEFAULT_PLACEMENT;
      return { ...prev, [id]: { ...cur, collapsed: !cur.collapsed } };
    });
  }, []);

  const resetOne = useCallback((id: string) => {
    setLayout((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  const resetAll = useCallback(() => {
    setLayout({});
  }, []);

  const hasCustomLayout = Object.values(layout).some(
    (p) => Math.abs(p.dx) > 1 || Math.abs(p.dy) > 1 || p.collapsed,
  );

  return {
    layout,
    getPlacement,
    setOffset,
    toggleCollapsed,
    resetOne,
    resetAll,
    hasCustomLayout,
  };
}

export interface CameraHelperFrameProps {
  helperId: string;
  label: string;
  accentHex?: string;
  icon?: React.ReactNode;
  placement: CameraHelperPlacement;
  onMoveOffset: (dx: number, dy: number) => void;
  onToggleCollapse: () => void;
  onResetOffset: () => void;
  onResetAll?: () => void;
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
  iconOnly?: boolean;
  /** Align revealed context toolbar to left or right edge */
  menuAlign?: 'left' | 'right';
  children: React.ReactNode;
}

/**
 * Ultra-compact frameless Helper wrapper:
 * - Default: NO background, NO border, NO header, NO buttons — 100% of space is the helper itself.
 * - Right-click or long-press: reveals compact floating toolbar (drag handle, collapse, reset, close).
 */
export const CameraHelperFrame: React.FC<CameraHelperFrameProps> = ({
  helperId,
  label,
  accentHex = '#38bdf8',
  icon,
  placement,
  onMoveOffset,
  onToggleCollapse,
  onResetOffset,
  onResetAll,
  className = '',
  style,
  menuAlign = 'left',
  children,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { menuOpen, setMenuOpen, bindLongPress } = useHelperContextReveal(hostRef);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originDx: number;
    originDy: number;
  } | null>(null);
  const [dragging, setDragging] = useState(false);

  const clampDelta = (dx: number, dy: number) => {
    const maxW = typeof window !== 'undefined' ? window.innerWidth - 36 : 1200;
    const maxH = typeof window !== 'undefined' ? window.innerHeight - 36 : 800;
    return {
      dx: Math.max(-maxW, Math.min(maxW, dx)),
      dy: Math.max(-maxH, Math.min(maxH, dy)),
    };
  };

  const handleGripPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originDx: placement.dx,
      originDy: placement.dy,
    };
    setDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }
  };

  const handleGripPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const clamped = clampDelta(
      d.originDx + (e.clientX - d.startX),
      d.originDy + (e.clientY - d.startY),
    );
    onMoveOffset(clamped.dx, clamped.dy);
  };

  const handleGripPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.stopPropagation();
    dragRef.current = null;
    setDragging(false);
  };

  const combinedTransform = [
    style?.transform,
    `translate(${placement.dx}px, ${placement.dy}px)`,
  ]
    .filter(Boolean)
    .join(' ');

  const hasPositionClass =
    Boolean(style?.position) ||
    /\b(absolute|fixed|sticky|static|relative)\b/.test(className);

  return (
    <div
      ref={hostRef}
      data-testid={`camera-helper-${helperId}`}
      data-helper-collapsed={placement.collapsed ? 'true' : 'false'}
      data-helper-menu-open={menuOpen ? 'true' : 'false'}
      data-no-context-menu="true"
      data-radial-ignore="true"
      data-ui-viewport-shield="true"
      {...bindLongPress}
      style={{
        ...style,
        touchAction: 'none',
        transform: combinedTransform,
      }}
      className={`pointer-events-auto ${hasPositionClass ? '' : 'relative'} p-0 m-0 select-none ${
        menuOpen || dragging
          ? 'z-[28] outline outline-1 outline-cyan-400/60 bg-[#060a14]/65 backdrop-blur-[1px]'
          : 'bg-transparent border-0'
      } ${className}`}
    >
      {/* Revealed Chrome Bar — hidden unless right-clicked or long-pressed */}
      {menuOpen && (
        <div
          data-testid={`camera-helper-menu-${helperId}`}
          onPointerDown={(e) => e.stopPropagation()}
          onContextMenu={suppressContextMenu}
          className={`absolute -top-6 ${
            menuAlign === 'right' ? 'right-0' : 'left-0'
          } h-5 px-1 flex items-center gap-0.5 bg-[#060a14]/95 border border-cyan-500/70 shadow-2xl whitespace-nowrap z-[30]`}
        >
          <div
            data-testid={`camera-helper-grip-${helperId}`}
            title={`按住拖动 ${label} Helper`}
            onPointerDown={handleGripPointerDown}
            onPointerMove={handleGripPointerMove}
            onPointerUp={handleGripPointerUp}
            onPointerCancel={handleGripPointerUp}
            onLostPointerCapture={handleGripPointerUp}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onResetOffset();
            }}
            className="flex items-center gap-0.5 px-0.5 h-full cursor-grab active:cursor-grabbing text-[9px]"
            style={{ color: accentHex }}
          >
            <GripHorizontal className="w-2.5 h-2.5 shrink-0" />
            <span className="text-slate-100 font-medium">{label}</span>
          </div>
          <button
            type="button"
            tabIndex={-1}
            data-testid={`camera-helper-reset-${helperId}`}
            title="复位此 Helper 位置"
            onClick={(e) => {
              e.stopPropagation();
              onResetOffset();
            }}
            className="w-4 h-4 flex items-center justify-center text-slate-300 hover:text-emerald-300 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
          {onResetAll && (
            <button
              type="button"
              tabIndex={-1}
              data-testid={`camera-helper-reset-all-${helperId}`}
              title="复位全部 Helper"
              onClick={(e) => {
                e.stopPropagation();
                onResetAll();
                setMenuOpen(false);
              }}
              className="h-4 px-0.5 text-[8px] text-cyan-300 hover:text-white cursor-pointer"
            >
              全复
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            data-testid={`camera-helper-collapse-${helperId}`}
            title={placement.collapsed ? `展开 ${label}` : `折叠 ${label}`}
            onClick={(e) => {
              e.stopPropagation();
              onToggleCollapse();
            }}
            className="w-4 h-4 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            {placement.collapsed ? (
              <ChevronUp className="w-2.5 h-2.5 rotate-180" />
            ) : (
              <Minus className="w-2.5 h-2.5" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="隐藏控制栏"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
            }}
            className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-rose-300 cursor-pointer"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      )}

      {/* Body: 100% pure helper area, zero padding */}
      {placement.collapsed ? (
        <button
          type="button"
          tabIndex={-1}
          title={`${label} (点击展开，右键/长按调整)`}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse();
          }}
          className="w-7 h-7 flex items-center justify-center bg-transparent opacity-75 hover:opacity-100 hover:bg-slate-900/50 cursor-pointer"
          style={{ color: accentHex }}
        >
          {icon ?? <Compass className="w-4 h-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" />}
        </button>
      ) : (
        <div className="p-0 m-0">{children}</div>
      )}
    </div>
  );
};

export interface ViewportMouseDragHelperProps {
  paneId: string;
  paneLabel: string;
  isActivePane: boolean;
  /** True for independent split panes (top/front/right/etc.) with yaw/pitch/orthoZoom overrides */
  isIndependentPane: boolean;
  yawDeg?: number;
  pitchDeg?: number;
  zoom?: number;
  panOffset?: readonly [number, number, number];
  compact?: boolean;
  onDragRotate: (dxPx: number, dyPx: number) => void;
  onDragPan?: (dxPx: number, dyPx: number) => void;
  onDragPanEnd?: () => void;
  onZoomDelta: (delta: number) => void;
  onResetCamera: () => void;
}

/**
 * Per-viewport ultra-compact frameless mouse-drag camera helper.
 * - Default: NO background, NO borders, NO header, NO buttons — just raw drag glyphs (orbit / pan / zoom).
 * - Right-click or long-press: reveals control bar (move grip, reset camera, collapse/expand, close).
 */
export const ViewportMouseDragHelper: React.FC<ViewportMouseDragHelperProps> = ({
  paneId,
  paneLabel,
  isActivePane,
  isIndependentPane,
  yawDeg = 0,
  pitchDeg = 0,
  zoom = 1,
  panOffset,
  onDragRotate,
  onDragPan,
  onDragPanEnd,
  onZoomDelta,
  onResetCamera,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const { menuOpen, setMenuOpen, cancelLongPress, bindLongPress } =
    useHelperContextReveal(hostRef);
  const [collapsed, setCollapsed] = useState(false);
  const [cardOffset, setCardOffset] = useState<{ dx: number; dy: number }>({ dx: 0, dy: 0 });
  const [orbitActive, setOrbitActive] = useState(false);
  const [panActive, setPanActive] = useState(false);
  const [zoomActive, setZoomActive] = useState(false);
  const [orbitNub, setOrbitNub] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [zoomShift, setZoomShift] = useState(0);

  const gripDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    originDx: number;
    originDy: number;
  } | null>(null);
  const orbitDragRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const panDragRef = useRef<{
    pointerId: number;
    lastX: number;
    lastY: number;
  } | null>(null);
  const zoomDragRef = useRef<{
    pointerId: number;
    startX: number;
    lastX: number;
  } | null>(null);

  const accent = isIndependentPane ? '#38bdf8' : isActivePane ? '#22d3ee' : '#cbd5e1';
  const anyDragging = orbitActive || panActive || zoomActive;

  const handleGripDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    gripDragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originDx: cardOffset.dx,
      originDy: cardOffset.dy,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleGripMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const g = gripDragRef.current;
    if (!g || g.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = Math.max(-480, Math.min(40, g.originDx + (e.clientX - g.startX)));
    const dy = Math.max(-360, Math.min(360, g.originDy + (e.clientY - g.startY)));
    setCardOffset({ dx, dy });
  };

  const handleGripUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!gripDragRef.current || gripDragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    gripDragRef.current = null;
  };

  const handleOrbitDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    orbitDragRef.current = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    setOrbitActive(true);
    setOrbitNub({ x: 0, y: 0 });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleOrbitMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = orbitDragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (Math.hypot(dx, dy) > 1) cancelLongPress();
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    onDragRotate(dx, dy);
    setOrbitNub((prev) => ({
      x: Math.max(-10, Math.min(10, prev.x + dx * 0.45)),
      y: Math.max(-10, Math.min(10, prev.y + dy * 0.45)),
    }));
  };

  const handleOrbitUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!orbitDragRef.current || orbitDragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    orbitDragRef.current = null;
    setOrbitActive(false);
    setOrbitNub({ x: 0, y: 0 });
  };

  const handlePanDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    if (!onDragPan) return;
    panDragRef.current = { pointerId: e.pointerId, lastX: e.clientX, lastY: e.clientY };
    setPanActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handlePanMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = panDragRef.current;
    if (!d || d.pointerId !== e.pointerId || !onDragPan) return;
    e.stopPropagation();
    const dx = e.clientX - d.lastX;
    const dy = e.clientY - d.lastY;
    if (Math.hypot(dx, dy) > 1) cancelLongPress();
    d.lastX = e.clientX;
    d.lastY = e.clientY;
    onDragPan(dx, dy);
  };

  const handlePanUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!panDragRef.current || panDragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    panDragRef.current = null;
    setPanActive(false);
    onDragPanEnd?.();
  };

  const handleZoomDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    zoomDragRef.current = { pointerId: e.pointerId, startX: e.clientX, lastX: e.clientX };
    setZoomActive(true);
    setZoomShift(0);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleZoomMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = zoomDragRef.current;
    if (!d || d.pointerId !== e.pointerId) return;
    e.stopPropagation();
    const dxStep = e.clientX - d.lastX;
    if (Math.abs(dxStep) > 1) cancelLongPress();
    d.lastX = e.clientX;
    if (Math.abs(dxStep) > 0) {
      onZoomDelta(-dxStep * 0.14);
    }
    setZoomShift(Math.max(-10, Math.min(10, (e.clientX - d.startX) * 0.4)));
  };

  const handleZoomUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!zoomDragRef.current || zoomDragRef.current.pointerId !== e.pointerId) return;
    e.stopPropagation();
    zoomDragRef.current = null;
    setZoomActive(false);
    setZoomShift(0);
  };

  return (
    <div
      ref={hostRef}
      data-testid={`vp-mouse-helper-${paneId}`}
      data-helper-collapsed={collapsed ? 'true' : 'false'}
      data-helper-menu-open={menuOpen ? 'true' : 'false'}
      data-ui-viewport-shield="true"
      data-radial-ignore="true"
      data-no-context-menu="true"
      {...bindLongPress}
      onPointerDown={(e) => e.stopPropagation()}
      onWheel={(e) => {
        e.stopPropagation();
        onZoomDelta(e.deltaY > 0 ? 1.4 : -1.4);
      }}
      style={{
        touchAction: 'none',
        transform: `translate(${cardOffset.dx}px, calc(-50% + ${cardOffset.dy}px))`,
      }}
      className={`pointer-events-auto absolute top-1/2 right-1 z-[22] select-none p-0 m-0 ${
        menuOpen
          ? 'bg-[#060a14]/70 outline outline-1 outline-cyan-400/60'
          : 'bg-transparent border-0'
      }`}
    >
      {/* Revealed on Right-Click / Long-Press only */}
      {menuOpen && (
        <div
          data-testid={`vp-mouse-helper-menu-${paneId}`}
          onPointerDown={(e) => e.stopPropagation()}
          onContextMenu={suppressContextMenu}
          className="absolute -top-6 right-0 h-5 px-1 flex items-center gap-0.5 bg-[#060a14]/95 border border-cyan-500/70 shadow-2xl whitespace-nowrap z-[30]"
        >
          <div
            title={`按住拖动 ${paneLabel} Helper 位置，双击复位`}
            onPointerDown={handleGripDown}
            onPointerMove={handleGripMove}
            onPointerUp={handleGripUp}
            onPointerCancel={handleGripUp}
            onDoubleClick={(e) => {
              e.stopPropagation();
              setCardOffset({ dx: 0, dy: 0 });
            }}
            className="flex items-center gap-0.5 px-0.5 h-full cursor-grab active:cursor-grabbing text-[8.5px] font-mono-tabular"
            style={{ color: accent }}
          >
            <GripHorizontal className="w-2.5 h-2.5 shrink-0" />
            <span>{paneLabel}</span>
            {isIndependentPane && (
              <span className="text-slate-400">
                {Math.round(yawDeg)}°/{Math.round(pitchDeg)}°
              </span>
            )}
          </div>
          <button
            type="button"
            tabIndex={-1}
            data-testid={`vp-mouse-helper-reset-${paneId}`}
            title={isIndependentPane ? '归零此视口角度、平移与缩放' : '平视归正主相机并复位平移'}
            onClick={(e) => {
              e.stopPropagation();
              onResetCamera();
            }}
            className="w-4 h-4 flex items-center justify-center text-slate-300 hover:text-emerald-300 cursor-pointer"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid={`vp-mouse-helper-toggle-${paneId}`}
            title={collapsed ? '展开 Helper' : '折叠为单图标'}
            onClick={(e) => {
              e.stopPropagation();
              setCollapsed((v) => !v);
            }}
            className="w-4 h-4 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
          >
            {collapsed ? (
              <ChevronUp className="w-2.5 h-2.5 rotate-180" />
            ) : (
              <Minus className="w-2.5 h-2.5" />
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="隐藏控制栏"
            onClick={(e) => {
              e.stopPropagation();
              setMenuOpen(false);
            }}
            className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-rose-300 cursor-pointer"
          >
            <X className="w-2.5 h-2.5" />
          </button>
        </div>
      )}

      {/* Active drag readout only while actively dragging */}
      {anyDragging && (
        <div className="absolute right-full mr-1 top-1/2 -translate-y-1/2 text-[8px] font-mono-tabular leading-none text-cyan-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pointer-events-none whitespace-nowrap">
          {isIndependentPane
            ? zoomActive
              ? `${zoom.toFixed(2)}×`
              : panActive
                ? panOffset
                  ? `平移 ${Math.hypot(panOffset[0], panOffset[1], panOffset[2]).toFixed(2)}R`
                  : '平移'
                : `${Math.round(yawDeg)}°/${Math.round(pitchDeg)}°`
            : orbitActive
              ? '旋转'
              : panActive
                ? '平移'
                : '缩放'}
        </div>
      )}

      {collapsed ? (
        <button
          type="button"
          tabIndex={-1}
          title={`${paneLabel} 相机 Helper (点击展开，右键/长按管理)`}
          onClick={(e) => {
            e.stopPropagation();
            setCollapsed(false);
          }}
          className="w-6 h-6 flex items-center justify-center bg-transparent hover:opacity-100 opacity-70 cursor-pointer"
          style={{ color: accent }}
        >
          <Compass className="w-4 h-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]" />
        </button>
      ) : (
        /* Ultra-compact frameless vertical drag glyphs along right-middle edge */
        <div className="flex flex-col items-center gap-0.5 p-0 bg-transparent">
          {/* Orbit Drag Reticle */}
          <div
            data-testid={`vp-mouse-helper-orbit-${paneId}`}
            title={`${paneLabel} · 左键拖动旋转 (右键/长按显示控制)`}
            onPointerDown={handleOrbitDown}
            onPointerMove={handleOrbitMove}
            onPointerUp={handleOrbitUp}
            onPointerCancel={handleOrbitUp}
            onLostPointerCapture={handleOrbitUp}
            className="relative w-7 h-7 flex items-center justify-center cursor-grab active:cursor-grabbing opacity-65 hover:opacity-100 transition-opacity"
          >
            <div className="w-px h-5 bg-white/20 absolute pointer-events-none" />
            <div className="h-px w-5 bg-white/20 absolute pointer-events-none" />
            <Compass
              className="w-4 h-4 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] pointer-events-none"
              style={{
                color: orbitActive ? '#67e8f9' : accent,
                transform: `translate(${orbitNub.x}px, ${orbitNub.y}px)`,
              }}
            />
          </div>

          {/* Pan Drag Glyph (active viewport) */}
          {onDragPan && (
            <div
              data-testid={`vp-mouse-helper-pan-${paneId}`}
              title="左键拖动平移相机"
              onPointerDown={handlePanDown}
              onPointerMove={handlePanMove}
              onPointerUp={handlePanUp}
              onPointerCancel={handlePanUp}
              onLostPointerCapture={handlePanUp}
              className={`w-6 h-7 flex items-center justify-center cursor-move transition-opacity ${
                panActive ? 'opacity-100 text-emerald-300' : 'opacity-60 hover:opacity-100 text-slate-100'
              }`}
            >
              <Move className="w-3.5 h-3.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)] pointer-events-none" />
            </div>
          )}

          {/* Frameless Zoom Drag Glyph */}
          <div
            data-testid={`vp-mouse-helper-zoom-${paneId}`}
            title="左右拖动或滚轮缩放"
            onPointerDown={handleZoomDown}
            onPointerMove={handleZoomMove}
            onPointerUp={handleZoomUp}
            onPointerCancel={handleZoomUp}
            onLostPointerCapture={handleZoomUp}
            className={`w-7 h-7 flex items-center justify-center cursor-ew-resize transition-opacity ${
              zoomActive ? 'opacity-100 text-cyan-200' : 'opacity-60 hover:opacity-100 text-slate-100'
            }`}
          >
            <div
              className="flex items-center -space-x-1 pointer-events-none drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]"
              style={{ transform: `translateX(${zoomShift}px)` }}
            >
              <ZoomOut className="w-3 h-3" />
              <ZoomIn className="w-3 h-3" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
