import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Axis3d,
  Compass,
  Eye,
  Footprints,
  Hammer,
  Hand,
  Lock,
  Rocket,
  RotateCcw,
  Unlock,
  Wind,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PlayerLocomotionMode, UiLayoutMode } from '../engine/locomotion';
import {
  computeTapDragAxisValue,
  computeZoomSliderDelta,
  normToSensitivity,
  resolveJoystickStyleProfile,
  sensitivityToNorm,
  stepDetailSensitivity,
} from '../engine/touchWidgets';
import {
  resolveTouchConfig,
  TouchAdaptationConfig,
} from '../engine/inputDevices';
import { normalizeStickVector } from '../engine/stickCameraControl';
import { CameraMode } from '../engine/webgpuScene';
import { CameraHelperFrame, useHelperLayoutState } from './CameraHelperWidgets';

interface TouchControlsOverlayProps {
  cameraMode: CameraMode;
  locomotionMode: PlayerLocomotionMode;
  uiLayoutMode?: UiLayoutMode;
  isCompactMobile?: boolean;
  /** Offset from left edge so touch controls clear docked left toolbars/decks */
  leftInsetPx?: number;
  /** True only in compact mobile landscape split layout where bottom dock is omitted */
  isLandscapeLayout?: boolean;
  iconOnlyMode?: boolean;
  touchActionMode: 'sculpt' | 'look';
  dockOpen: boolean;
  orbitCameraUnlocked?: boolean;
  detailJoystickSensitivity?: number;
  onChangeDetailJoystickSensitivity?: (value: number) => void;
  onChangeTouchActionMode: (mode: 'sculpt' | 'look') => void;
  onJoystickMove: (x: number, y: number) => void;
  onLookDelta?: (dxPx: number, dyPx: number) => void;
  onLevelHorizon?: () => void;
  onToggleOrbitUnlock?: () => void;
  onVerticalChange: (up: boolean, down: boolean) => void;
  onOrthoMove?: (x: number, y: number, z: number) => void;
  onJump: () => void;
  onZoomDelta?: (delta: number) => void;
  onCycleLocomotion?: () => void;
  touchOverlayConfig?: TouchAdaptationConfig;
}

const JOYSTICK_RADIUS = 40;
const DRAG_ACTIVATION_PX = 6;

const suppressContextMenu = (e: React.SyntheticEvent) => {
  e.preventDefault();
  e.stopPropagation();
};

interface HybridZoomSliderProps {
  onZoomDelta: (delta: number) => void;
  compact?: boolean;
}

const HybridZoomSlider: React.FC<HybridZoomSliderProps> = ({ onZoomDelta, compact = false }) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const lastXRef = useRef(0);
  const maxMovedRef = useRef(0);
  const tapSideRef = useRef<'out' | 'in' | 'center'>('center');
  const normRef = useRef(0);
  const rafRef = useRef<number | null>(null);
  const handledPointerTapAtRef = useRef(0);
  const onZoomRef = useRef(onZoomDelta);
  onZoomRef.current = onZoomDelta;

  const [thumbNorm, setThumbNorm] = useState(0);
  const [dragging, setDragging] = useState(false);

  const stopAutoRate = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => () => stopAutoRate(), [stopAutoRate]);

  const startAutoRateIfNeeded = useCallback(() => {
    if (rafRef.current !== null) return;
    let lastTs = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      const n = normRef.current;
      if (Math.abs(n) > 0.52) {
        const edgeForce = ((Math.abs(n) - 0.52) / 0.48) * Math.sign(n);
        // Right (+) = zoom in (negative delta), Left (-) = zoom out (positive delta)
        onZoomRef.current(-edgeForce * 10.5 * dt);
      }
      if (pointerIdRef.current !== null) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, []);

  const resetSlider = useCallback(() => {
    pointerIdRef.current = null;
    normRef.current = 0;
    setThumbNorm(0);
    setDragging(false);
    stopAutoRate();
  }, [stopAutoRate]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    if (pointerIdRef.current !== null) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const rel = (e.clientX - rect.left) / Math.max(1, rect.width);
    tapSideRef.current = rel < 0.36 ? 'out' : rel > 0.64 ? 'in' : 'center';
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    lastXRef.current = e.clientX;
    maxMovedRef.current = 0;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dxStep = e.clientX - lastXRef.current;
    lastXRef.current = e.clientX;
    const totalDx = e.clientX - startXRef.current;
    maxMovedRef.current = Math.max(maxMovedRef.current, Math.abs(totalDx));

    if (maxMovedRef.current >= DRAG_ACTIVATION_PX) {
      if (!dragging) setDragging(true);
      const halfTravel = Math.max(20, rect.width * 0.42);
      const norm = computeTapDragAxisValue(totalDx, halfTravel, 2);
      normRef.current = norm;
      setThumbNorm(norm);
      const delta = computeZoomSliderDelta(dxStep, 0.14);
      if (delta !== 0) onZoomDelta(delta);
      startAutoRateIfNeeded();
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const wasTap = maxMovedRef.current < DRAG_ACTIVATION_PX;
    const side = tapSideRef.current;
    resetSlider();
    if (wasTap) {
      handledPointerTapAtRef.current = performance.now();
      if (side === 'out') onZoomDelta(2.2);
      else if (side === 'in') onZoomDelta(-2.2);
    }
  };

  const thumbShiftPx = thumbNorm * (compact ? 30 : 38);

  return (
    <div
      ref={trackRef}
      data-testid="touch-zoom-slider"
      data-no-context-menu="true"
      data-radial-ignore="true"
      onContextMenu={suppressContextMenu}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetSlider();
      }}
      onLostPointerCapture={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        resetSlider();
      }}
      title="点按 - / + 步进缩放，或按住左右拖动连续缩放"
      style={{ touchAction: 'none' }}
      className={`relative h-7 rounded-none border-0 bg-transparent flex items-center justify-between px-0 select-none cursor-ew-resize transition-opacity ${
        compact ? 'w-20' : 'w-24'
      } ${dragging ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
    >
      {/* Subtle center guide line */}
      <div className="absolute left-2 right-2 h-px bg-white/30 pointer-events-none" />

      <button
        type="button"
        tabIndex={-1}
        data-testid="touch-zoom-out-btn"
        data-no-context-menu="true"
        data-radial-ignore="true"
        aria-label="拉远视角"
        onContextMenu={suppressContextMenu}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.blur();
          if (performance.now() - handledPointerTapAtRef.current > 200) {
            onZoomDelta(2.2);
          }
        }}
        className="relative z-10 w-5 h-5 flex items-center justify-center text-slate-100 hover:text-cyan-300 cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
      >
        <ZoomOut className="w-3.5 h-3.5" />
      </button>

      {/* Movable Shuttle Thumb */}
      <div
        style={{ transform: `translateX(${thumbShiftPx * 0.65}px)` }}
        className={`relative z-10 w-5 h-4 flex items-center justify-center pointer-events-none transition-transform duration-75 ${
          dragging ? 'text-cyan-100 scale-110' : 'text-cyan-300'
        }`}
      >
        <span className="text-[9px] font-mono-tabular font-semibold leading-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
          {dragging ? (thumbNorm > 0.05 ? '+' : thumbNorm < -0.05 ? '-' : '•') : 'Z'}
        </span>
      </div>

      <button
        type="button"
        tabIndex={-1}
        data-testid="touch-zoom-in-btn"
        data-no-context-menu="true"
        data-radial-ignore="true"
        aria-label="放大视角"
        onContextMenu={suppressContextMenu}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          e.currentTarget.blur();
          if (performance.now() - handledPointerTapAtRef.current > 200) {
            onZoomDelta(-2.2);
          }
        }}
        className="relative z-10 w-5 h-5 flex items-center justify-center text-cyan-300 cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
      >
        <ZoomIn className="w-3.5 h-3.5" />
      </button>
    </div>
  );
};

interface HybridAxisSliderProps {
  axis: 'X' | 'Y' | 'Z';
  colorScheme: 'rose' | 'emerald' | 'sky';
  onAxisChange: (value: number) => void;
  compact?: boolean;
}

const AXIS_THEME = {
  rose: {
    border: 'border-rose-500/55',
    activeBorder: 'border-rose-400 bg-rose-950/70',
    text: 'text-rose-200',
    thumb: 'border-rose-300 bg-rose-500/50 text-white',
    idleThumb: 'border-rose-500/60 bg-slate-900/95 text-rose-200',
  },
  emerald: {
    border: 'border-emerald-500/55',
    activeBorder: 'border-emerald-400 bg-emerald-950/70',
    text: 'text-emerald-200',
    thumb: 'border-emerald-300 bg-emerald-500/50 text-white',
    idleThumb: 'border-emerald-500/60 bg-slate-900/95 text-emerald-200',
  },
  sky: {
    border: 'border-sky-500/55',
    activeBorder: 'border-sky-400 bg-sky-950/70',
    text: 'text-sky-200',
    thumb: 'border-sky-300 bg-sky-500/50 text-white',
    idleThumb: 'border-sky-500/60 bg-slate-900/95 text-sky-200',
  },
} as const;

const HybridOrthoAxisSlider: React.FC<HybridAxisSliderProps> = ({
  axis,
  colorScheme,
  onAxisChange,
  compact = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const maxMovedRef = useRef(0);
  const holdTimerRef = useRef<number | null>(null);
  const pulseTimerRef = useRef<number | null>(null);
  const sideRef = useRef<-1 | 0 | 1>(0);
  const [val, setVal] = useState(0);
  const [active, setActive] = useState(false);

  const theme = AXIS_THEME[colorScheme];

  const clearTimers = useCallback(() => {
    if (holdTimerRef.current !== null) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (pulseTimerRef.current !== null) {
      window.clearTimeout(pulseTimerRef.current);
      pulseTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearTimers(), [clearTimers]);

  const stopAxis = useCallback(() => {
    clearTimers();
    pointerIdRef.current = null;
    sideRef.current = 0;
    setVal(0);
    setActive(false);
    onAxisChange(0);
  }, [clearTimers, onAxisChange]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.button === 2) {
      e.preventDefault();
      return;
    }
    if (pointerIdRef.current !== null) return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    clearTimers();
    pointerIdRef.current = e.pointerId;
    startXRef.current = e.clientX;
    maxMovedRef.current = 0;
    const rel = (e.clientX - rect.left) / Math.max(1, rect.width);
    const side: -1 | 0 | 1 = rel < 0.36 ? -1 : rel > 0.64 ? 1 : 0;
    sideRef.current = side;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore synthetic pointer capture failure
    }

    if (side !== 0) {
      // Long-hold or immediate press on -X / +X cap smoothly activates that direction while held
      holdTimerRef.current = window.setTimeout(() => {
        if (pointerIdRef.current === e.pointerId && maxMovedRef.current < DRAG_ACTIVATION_PX) {
          setVal(side);
          setActive(true);
          onAxisChange(side);
        }
      }, 95);
    } else {
      setActive(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    const dx = e.clientX - startXRef.current;
    maxMovedRef.current = Math.max(maxMovedRef.current, Math.abs(dx));

    if (maxMovedRef.current >= DRAG_ACTIVATION_PX) {
      if (holdTimerRef.current !== null) {
        window.clearTimeout(holdTimerRef.current);
        holdTimerRef.current = null;
      }
      const halfTravel = Math.max(18, rect.width * 0.42);
      const next = computeTapDragAxisValue(dx, halfTravel, 2);
      setVal(next);
      setActive(true);
      onAxisChange(next);
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerIdRef.current !== e.pointerId) return;
    e.stopPropagation();
    const wasTap = maxMovedRef.current < DRAG_ACTIVATION_PX;
    const side = sideRef.current;
    if (wasTap && side !== 0) {
      // Quick tap step pulse so single-clicking -X/+X reliably steps
      clearTimers();
      pointerIdRef.current = null;
      setVal(side);
      setActive(true);
      onAxisChange(side);
      pulseTimerRef.current = window.setTimeout(() => {
        setVal(0);
        setActive(false);
        onAxisChange(0);
      }, 150);
    } else {
      stopAxis();
    }
  };

  const thumbShiftPx = val * (compact ? 28 : 34);

  return (
    <div
      ref={trackRef}
      data-testid={`touch-xyz-axis-${axis}`}
      data-no-context-menu="true"
      data-radial-ignore="true"
      onContextMenu={suppressContextMenu}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={(e) => {
        if (pointerIdRef.current !== e.pointerId) return;
        stopAxis();
      }}
      title={`点击 -${axis}/+${axis} 步进，或按住滑块左右拖动连续微调`}
      style={{ touchAction: 'none' }}
      className={`relative h-5 rounded-none border-0 bg-transparent flex items-center justify-between px-0 select-none cursor-ew-resize transition-opacity ${
        compact ? 'w-22' : 'w-26'
      } ${active ? 'opacity-100' : 'opacity-70 hover:opacity-100'}`}
    >
      <div className="absolute left-2 right-2 h-px bg-white/25 pointer-events-none" />

      <span
        data-testid={`touch-xyz-minus-${axis}`}
        className={`relative z-10 px-0.5 font-mono-tabular text-[9px] font-semibold pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${theme.text}`}
      >
        -{axis}
      </span>

      <div
        style={{ transform: `translateX(${thumbShiftPx * 0.65}px)` }}
        className={`relative z-10 min-w-[20px] h-4 px-0.5 rounded-none border-0 flex items-center justify-center font-mono-tabular text-[9px] font-semibold pointer-events-none transition-transform duration-75 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${theme.text}`}
      >
        {active && Math.abs(val) > 0.02
          ? `${val > 0 ? '+' : ''}${val.toFixed(1)}`
          : axis}
      </div>

      <span
        data-testid={`touch-xyz-plus-${axis}`}
        className={`relative z-10 px-0.5 font-mono-tabular text-[9px] font-semibold pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${theme.text}`}
      >
        +{axis}
      </span>
    </div>
  );
};

interface DetailSensitivityControlProps {
  value: number;
  onChange: (value: number) => void;
  compact?: boolean;
}

const DetailSensitivityControl: React.FC<DetailSensitivityControlProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const norm = sensitivityToNorm(value);
  const pct = Math.round(norm * 100);

  const applyFromClientX = useCallback(
    (clientX: number) => {
      const rect = trackRef.current?.getBoundingClientRect();
      if (!rect) return;
      const rel = (clientX - rect.left) / Math.max(1, rect.width);
      onChange(normToSensitivity(rel));
    },
    [onChange],
  );

  return (
    <div
      data-testid="touch-detail-sensitivity"
      data-no-context-menu="true"
      data-radial-ignore="true"
      onContextMenu={suppressContextMenu}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (e.button === 2) e.preventDefault();
      }}
      style={{ touchAction: 'none' }}
      className={`relative ${
        compact ? 'w-[86px] px-0 py-0' : 'w-[98px] px-0 py-0'
      } rounded-none border-0 bg-transparent flex flex-col gap-0 select-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]`}
    >
      <div className="flex items-center justify-between gap-1">
        <span className="text-[9px] font-medium text-cyan-200/85 whitespace-nowrap">
          摇杆灵敏度
        </span>
        <button
          type="button"
          tabIndex={-1}
          data-testid="touch-detail-sens-reset"
          data-no-context-menu="true"
          data-radial-ignore="true"
          title="点按恢复 1.00x 默认灵敏度"
          onContextMenu={suppressContextMenu}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.button === 2) e.preventDefault();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
            onChange(1.0);
          }}
          className="text-[9.5px] font-mono-tabular font-semibold text-cyan-300 hover:text-white cursor-pointer"
        >
          {value.toFixed(2)}x
        </button>
      </div>

      <div className="flex items-center gap-1">
        <button
          type="button"
          tabIndex={-1}
          data-testid="touch-detail-sens-dec"
          data-no-context-menu="true"
          data-radial-ignore="true"
          aria-label="降低摇杆灵敏度"
          title="降低微距摇杆灵敏度"
          onContextMenu={suppressContextMenu}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.button === 2) e.preventDefault();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
            onChange(stepDetailSensitivity(value, -1));
          }}
          className="w-4 h-4 shrink-0 bg-transparent border-0 hover:text-white text-cyan-200 text-xs font-mono-tabular leading-none flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
        >
          -
        </button>

        <div
          ref={trackRef}
          data-testid="touch-detail-sens-slider"
          data-no-context-menu="true"
          data-radial-ignore="true"
          title="按住左右拖动精细调节微距摇杆灵敏度 (0.05x - 3.00x)"
          onContextMenu={suppressContextMenu}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.button === 2) {
              e.preventDefault();
              return;
            }
            if (pointerIdRef.current !== null) return;
            pointerIdRef.current = e.pointerId;
            setDragging(true);
            try {
              e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
              // ignore
            }
            applyFromClientX(e.clientX);
          }}
          onPointerMove={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            applyFromClientX(e.clientX);
          }}
          onPointerUp={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            e.stopPropagation();
            pointerIdRef.current = null;
            setDragging(false);
          }}
          onPointerCancel={(e) => {
            if (pointerIdRef.current !== e.pointerId) return;
            pointerIdRef.current = null;
            setDragging(false);
          }}
          style={{ touchAction: 'none' }}
          className="relative flex-1 h-4 flex items-center cursor-ew-resize"
        >
          <div className="w-full h-1 bg-white/20 overflow-hidden pointer-events-none">
            <div
              style={{ width: `${pct}%` }}
              className="h-full bg-cyan-400/90 transition-[width] duration-75"
            />
          </div>
          <div
            style={{ left: `calc(${pct}% - 4px)` }}
            className={`absolute w-2 h-3 pointer-events-none ${
              dragging
                ? 'bg-cyan-200 shadow-[0_0_8px_rgba(34,211,238,0.9)]'
                : 'bg-cyan-400'
            }`}
          />
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-testid="touch-detail-sens-inc"
          data-no-context-menu="true"
          data-radial-ignore="true"
          aria-label="提高摇杆灵敏度"
          title="提高微距摇杆灵敏度"
          onContextMenu={suppressContextMenu}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.button === 2) e.preventDefault();
          }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            e.currentTarget.blur();
            onChange(stepDetailSensitivity(value, 1));
          }}
          className="w-4 h-4 shrink-0 bg-transparent border-0 hover:text-white text-cyan-200 text-xs font-mono-tabular leading-none flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
        >
          +
        </button>
      </div>
    </div>
  );
};

export const TouchControlsOverlay: React.FC<TouchControlsOverlayProps> = ({
  cameraMode,
  locomotionMode,
  uiLayoutMode = 'workstation',
  isCompactMobile = false,
  leftInsetPx = 0,
  isLandscapeLayout = false,
  iconOnlyMode = false,
  touchActionMode,
  dockOpen,
  orbitCameraUnlocked = false,
  detailJoystickSensitivity = 1.0,
  onChangeDetailJoystickSensitivity,
  onChangeTouchActionMode,
  onJoystickMove,
  onLookDelta,
  onLevelHorizon,
  onToggleOrbitUnlock,
  onVerticalChange,
  onOrthoMove,
  onJump,
  onZoomDelta,
  onCycleLocomotion,
  touchOverlayConfig,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const lookPointerId = useRef<number | null>(null);
  const lookLastPos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const orthoVecRef = useRef<{ x: number; y: number; z: number }>({ x: 0, y: 0, z: 0 });
  const [lookNub, setLookNub] = useState<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const [knobOffset, setKnobOffset] = useState<{ x: number; y: number }>({
    x: 0,
    y: 0,
  });
  const [stickExpanded, setStickExpanded] = useState(false);
  const [miniDragActive, setMiniDragActive] = useState(false);
  const stickPressOriginRef = useRef<{
    x: number;
    y: number;
    moved: boolean;
    source: 'mini' | 'pad';
  } | null>(null);
  const windowStickCleanupRef = useRef<(() => void) | null>(null);
  const onJoystickMoveRef = useRef(onJoystickMove);
  onJoystickMoveRef.current = onJoystickMove;
  const [upHeld, setUpHeld] = useState(false);
  const [downHeld, setDownHeld] = useState(false);

  const {
    getPlacement,
    setOffset,
    toggleCollapsed,
    resetOne,
    resetAll,
  } = useHelperLayoutState('terrasphere_touch_helpers_v1', {
    nonPersistentCollapseIds: ['joystick'],
  });

  const resolvedTouch = useMemo(
    () => resolveTouchConfig(touchOverlayConfig),
    [touchOverlayConfig],
  );
  const leftHandedLayout = resolvedTouch.layout === 'left_handed';
  const effectiveCompact = isCompactMobile || resolvedTouch.layout === 'compact';

  const triggerTouchHaptic = useCallback(
    (ms = 12) => {
      if (!resolvedTouch.hapticFeedback) return;
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          navigator.vibrate(ms);
        }
      } catch {
        // ignore vibration permission errors
      }
    },
    [resolvedTouch.hapticFeedback],
  );

  const stickProfile = useMemo(
    () => resolveJoystickStyleProfile(cameraMode, locomotionMode),
    [cameraMode, locomotionMode],
  );

  const updateStickFromClient = useCallback(
    (clientX: number, clientY: number) => {
      const el = padRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxRadius = Math.max(18, rect.width * 0.42);
      let dx = clientX - cx;
      let dy = clientY - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        const s = maxRadius / dist;
        dx *= s;
        dy *= s;
      }
      setKnobOffset({ x: dx, y: dy });
      const sample = normalizeStickVector(dx / maxRadius, -dy / maxRadius, 0.06, 1.0);
      onJoystickMoveRef.current(sample.x, sample.y);
    },
    [],
  );

  const stopWindowStickListeners = useCallback(() => {
    if (windowStickCleanupRef.current) {
      windowStickCleanupRef.current();
      windowStickCleanupRef.current = null;
    }
  }, []);

  const releaseStick = useCallback(() => {
    stopWindowStickListeners();
    activePointerId.current = null;
    stickPressOriginRef.current = null;
    setMiniDragActive(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMoveRef.current(0, 0);
  }, [stopWindowStickListeners]);

  const releaseLookPad = useCallback(() => {
    lookPointerId.current = null;
    setLookNub({ x: 0, y: 0, active: false });
  }, []);

  const updateOrthoAxis = useCallback(
    (axis: 'x' | 'y' | 'z', value: number) => {
      orthoVecRef.current = { ...orthoVecRef.current, [axis]: value };
      const { x, y, z } = orthoVecRef.current;
      onOrthoMove?.(x, y, z);
    },
    [onOrthoMove],
  );

  const hasLeftInset = leftInsetPx > 0;
  const isLandscapeInset = isLandscapeLayout || (effectiveCompact && hasLeftInset);
  const bottomOffset = isLandscapeInset
    ? 'bottom-3'
    : effectiveCompact
      ? 'bottom-13'
      : uiLayoutMode === 'spore'
        ? 'bottom-56 sm:bottom-52'
        : dockOpen
          ? 'bottom-36 sm:bottom-28'
          : 'bottom-10';

  const isFreeFlight =
    cameraMode === 'fps' ||
    locomotionMode === 'vector_flight' ||
    locomotionMode === 'xyz_ortho';

  const stickEdgeClass = leftHandedLayout
    ? effectiveCompact
      ? 'right-3'
      : 'right-4'
    : effectiveCompact
      ? 'left-3'
      : 'left-4';
  const updateStickFromOrigin = useCallback(
    (clientX: number, clientY: number, originX: number, originY: number) => {
      const maxRadius = effectiveCompact ? 38 : 46;
      let dx = clientX - originX;
      let dy = clientY - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > maxRadius) {
        const s = maxRadius / dist;
        dx *= s;
        dy *= s;
      }
      setKnobOffset({ x: dx, y: dy });
      const sample = normalizeStickVector(dx / maxRadius, -dy / maxRadius, 0.06, 1.0);
      onJoystickMoveRef.current(sample.x, sample.y);
    },
    [effectiveCompact],
  );

  const finishStickGesture = useCallback(
    (collapseOnFinish: boolean) => {
      stopWindowStickListeners();
      activePointerId.current = null;
      stickPressOriginRef.current = null;
      setMiniDragActive(false);
      setKnobOffset({ x: 0, y: 0 });
      onJoystickMoveRef.current(0, 0);
      if (collapseOnFinish) {
        setStickExpanded(false);
      }
    },
    [stopWindowStickListeners],
  );

  const startWindowStickListeners = useCallback(
    (pointerId: number, source: 'mini' | 'pad') => {
      stopWindowStickListeners();
      const handleMove = (ev: PointerEvent) => {
        if (activePointerId.current !== pointerId || ev.pointerId !== pointerId) return;
        // Safety release if a mouse button was released outside the iframe/window
        if (ev.pointerType === 'mouse' && ev.buttons === 0) {
          finishStickGesture(source === 'mini');
          return;
        }
        const origin = stickPressOriginRef.current;
        if (!origin) return;
        if (source === 'mini') {
          const dist = Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y);
          if (!origin.moved && dist >= 5) {
            origin.moved = true;
            setMiniDragActive(true);
            setStickExpanded(true);
          }
          if (origin.moved) {
            updateStickFromOrigin(ev.clientX, ev.clientY, origin.x, origin.y);
          }
        } else {
          const dist = Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y);
          if (!origin.moved && dist >= 3) {
            origin.moved = true;
          }
          updateStickFromClient(ev.clientX, ev.clientY);
        }
      };
      const handleUp = (ev: PointerEvent) => {
        if (activePointerId.current !== pointerId || ev.pointerId !== pointerId) return;
        const origin = stickPressOriginRef.current;
        const wasDrag = origin?.moved ?? false;
        if (source === 'mini') {
          finishStickGesture(wasDrag);
          if (!wasDrag) {
            setStickExpanded(true);
          }
        } else {
          finishStickGesture(!wasDrag);
        }
      };
      const handleCancel = (ev: PointerEvent) => {
        if (activePointerId.current !== pointerId || ev.pointerId !== pointerId) return;
        finishStickGesture(source === 'mini');
      };
      const handleBlurOrHide = () => {
        if (activePointerId.current === null) return;
        finishStickGesture(source === 'mini');
      };
      const handleVisibility = () => {
        if (document.visibilityState !== 'visible') {
          handleBlurOrHide();
        }
      };
      window.addEventListener('pointermove', handleMove, { passive: true });
      window.addEventListener('pointerup', handleUp, { passive: true });
      window.addEventListener('pointercancel', handleCancel, { passive: true });
      window.addEventListener('blur', handleBlurOrHide);
      document.addEventListener('visibilitychange', handleVisibility);
      windowStickCleanupRef.current = () => {
        window.removeEventListener('pointermove', handleMove);
        window.removeEventListener('pointerup', handleUp);
        window.removeEventListener('pointercancel', handleCancel);
        window.removeEventListener('blur', handleBlurOrHide);
        document.removeEventListener('visibilitychange', handleVisibility);
      };
    },
    [finishStickGesture, stopWindowStickListeners, updateStickFromClient, updateStickFromOrigin],
  );

  useEffect(() => {
    return () => {
      stopWindowStickListeners();
      if (activePointerId.current !== null) {
        activePointerId.current = null;
        stickPressOriginRef.current = null;
        onJoystickMoveRef.current(0, 0);
      }
    };
  }, [stopWindowStickListeners]);

  const stickPadSizeClass = effectiveCompact ? 'w-22 h-22' : 'w-28 h-28';
  const clusterEdgeClass = leftHandedLayout
    ? effectiveCompact
      ? 'left-2 items-start'
      : 'left-3 items-start'
    : effectiveCompact
      ? 'right-2 items-end'
      : 'right-3 items-end';

  return (
    <div
      data-testid="touch-controls-overlay"
      data-touch-layout={resolvedTouch.layout}
      data-no-context-menu="true"
      data-radial-ignore="true"
      onContextMenu={suppressContextMenu}
      style={{
        ...(hasLeftInset ? { left: `${leftInsetPx}px` } : {}),
        opacity: resolvedTouch.opacity,
      }}
      className="fixed top-0 right-0 bottom-0 left-0 z-[15] pointer-events-none select-none"
    >
      {/* Bottom-Left: Mini Button Virtual Joystick (expands only on click or drag) */}
      <CameraHelperFrame
        helperId="joystick"
        label={stickProfile.shortTag}
        accentHex={stickProfile.accentHex}
        icon={<Compass className="w-3 h-3" />}
        placement={getPlacement('joystick')}
        onMoveOffset={(dx, dy) => setOffset('joystick', dx, dy)}
        onToggleCollapse={() => toggleCollapsed('joystick')}
        onResetOffset={() => resetOne('joystick')}
        onResetAll={resetAll}
        compact={effectiveCompact}
        iconOnly
        menuAlign={leftHandedLayout ? 'right' : 'left'}
        className={`absolute ${stickEdgeClass} ${bottomOffset}`}
        style={{
          transform: `scale(${resolvedTouch.padScale})`,
          transformOrigin: leftHandedLayout ? 'bottom right' : 'bottom left',
        }}
      >
        {/* Keep mini button mounted (visually hidden) while an active mini-drag expands so touch/pointer streams are never dropped mid-gesture */}
        {(!stickExpanded || miniDragActive) && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="touch-joystick-mini-btn"
            data-joystick-variant={stickProfile.variant}
            data-no-context-menu="true"
            data-radial-ignore="true"
            aria-label={`虚拟摇杆 (${stickProfile.shortTag})`}
            aria-hidden={stickExpanded && miniDragActive ? true : undefined}
            title={`点击展开 / 按住直接拖动摇杆 (${stickProfile.shortTag})，右键/长按调整位置`}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.button === 2) {
                e.preventDefault();
                return;
              }
              if (activePointerId.current !== null) {
                finishStickGesture(false);
              }
              activePointerId.current = e.pointerId;
              stickPressOriginRef.current = {
                x: e.clientX,
                y: e.clientY,
                moved: false,
                source: 'mini',
              };
              startWindowStickListeners(e.pointerId, 'mini');
            }}
            style={{ touchAction: 'none', color: stickProfile.accentHex }}
            className={`w-8 h-8 rounded-full border border-white/40 bg-slate-950/45 hover:bg-slate-900/70 flex items-center justify-center cursor-grab active:cursor-grabbing shadow-md ${
              stickExpanded && miniDragActive
                ? `absolute bottom-0 ${leftHandedLayout ? 'right-0' : 'left-0'} opacity-0 pointer-events-none`
                : 'opacity-85 hover:opacity-100 transition-opacity'
            }`}
          >
            <Compass className="w-4 h-4 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] pointer-events-none" />
          </button>
        )}
        {stickExpanded && (
          <div className="relative flex flex-col items-center gap-0.5">
            {/* Compact Camera Mode Badge (shown only while expanded) */}
            <div
              data-testid="touch-joystick-mode-badge"
              style={{ borderColor: `${stickProfile.accentHex}66`, color: stickProfile.accentHex }}
              className="px-1 py-0 rounded-none bg-transparent text-[8px] leading-tight font-mono-tabular whitespace-nowrap pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            >
              {stickProfile.shortTag}
            </div>

            <div
              ref={padRef}
              data-testid="touch-joystick"
              data-joystick-variant={stickProfile.variant}
              data-no-context-menu="true"
              data-radial-ignore="true"
              onContextMenu={suppressContextMenu}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button === 2) {
                  e.preventDefault();
                  return;
                }
                if (activePointerId.current !== null) {
                  finishStickGesture(false);
                }
                activePointerId.current = e.pointerId;
                stickPressOriginRef.current = {
                  x: e.clientX,
                  y: e.clientY,
                  moved: false,
                  source: 'pad',
                };
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore capture failure
                }
                startWindowStickListeners(e.pointerId, 'pad');
                updateStickFromClient(e.clientX, e.clientY);
              }}
              onLostPointerCapture={(e) => {
                if (activePointerId.current !== e.pointerId) return;
                // Only release if the browser isn't still tracking via window listeners
                if (e.pointerType === 'mouse' && e.buttons === 0) {
                  releaseStick();
                }
              }}
              style={{
                touchAction: 'none',
                backgroundColor: stickProfile.bgRgba,
              }}
              className={`relative ${stickPadSizeClass} ${stickProfile.shellShapeClass} border ${stickProfile.borderClass} flex items-center justify-center transition-colors`}
              aria-label={`虚拟摇杆 (${stickProfile.shortTag})`}
            >
              {/* Camera-Specific Guide Geometry */}
              {stickProfile.guidePattern === 'compass' && (
                <>
                  <div className="absolute inset-2.5 rounded-full border border-sky-400/25 pointer-events-none" />
                  <div className="w-px h-full bg-sky-500/20 absolute pointer-events-none" />
                  <div className="h-px w-full bg-sky-500/20 absolute pointer-events-none" />
                </>
              )}
              {stickProfile.guidePattern === 'cross_wasd' && (
                <>
                  <div className="absolute inset-3 rounded-full border border-dashed border-emerald-400/30 pointer-events-none" />
                  <div className="w-0.5 h-3/4 bg-emerald-400/30 absolute pointer-events-none" />
                  <div className="h-0.5 w-3/4 bg-emerald-400/30 absolute pointer-events-none" />
                </>
              )}
              {stickProfile.guidePattern === 'meridian' && (
                <>
                  <div className="absolute inset-2 rounded-full border border-indigo-400/35 pointer-events-none" />
                  <div className="absolute inset-x-4 inset-y-1.5 rounded-full border border-indigo-400/25 pointer-events-none" />
                  <div className="absolute inset-y-4 inset-x-1.5 rounded-full border border-indigo-400/25 pointer-events-none" />
                </>
              )}
              {stickProfile.guidePattern === 'micro_grid' && (
                <>
                  <div className="absolute inset-2.5 rounded-lg border border-cyan-400/35 pointer-events-none" />
                  <div className="absolute inset-6 rounded-sm border border-cyan-300/25 pointer-events-none" />
                  <div className="w-px h-full bg-cyan-400/25 absolute pointer-events-none" />
                  <div className="h-px w-full bg-cyan-400/25 absolute pointer-events-none" />
                </>
              )}
              {stickProfile.guidePattern === 'thruster' && (
                <>
                  <div className="absolute inset-2 rounded-xl border border-amber-400/35 rotate-45 pointer-events-none" />
                  <div className="w-px h-full bg-amber-400/25 absolute pointer-events-none" />
                  <div className="h-px w-full bg-amber-400/25 absolute pointer-events-none" />
                </>
              )}
              {stickProfile.guidePattern === 'radar' && (
                <>
                  <div className="absolute inset-2 rounded-full border border-pink-400/35 pointer-events-none" />
                  <div className="absolute inset-6 rounded-full border border-pink-400/30 pointer-events-none" />
                  <div className="w-px h-full bg-pink-400/25 absolute pointer-events-none" />
                  <div className="h-px w-full bg-pink-400/25 absolute pointer-events-none" />
                </>
              )}
              {stickProfile.guidePattern === 'cinema' && (
                <>
                  <div className="absolute inset-2.5 rounded-md border border-violet-400/35 pointer-events-none" />
                  <div className="w-px h-2/3 bg-violet-400/25 absolute pointer-events-none" />
                  <div className="h-px w-2/3 bg-violet-400/25 absolute pointer-events-none" />
                </>
              )}

              {/* Thumb knob */}
              <div
                className={`w-9 h-9 ${stickProfile.knobShapeClass} border ${stickProfile.knobClass} pointer-events-none transition-colors`}
                style={{
                  transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)`,
                }}
              />
            </div>
          </div>
        )}
      </CameraHelperFrame>

      {/* Beside Left Joystick (Detail Precision Camera Only): Sensitivity Slider Helper */}
      {cameraMode === 'detail' && onChangeDetailJoystickSensitivity && (
        <CameraHelperFrame
          helperId="detail_sens"
          label="灵敏度"
          accentHex="#22d3ee"
          placement={getPlacement('detail_sens')}
          onMoveOffset={(dx, dy) => setOffset('detail_sens', dx, dy)}
          onToggleCollapse={() => toggleCollapsed('detail_sens')}
          onResetOffset={() => resetOne('detail_sens')}
          onResetAll={resetAll}
          compact={isCompactMobile}
          iconOnly
          className={`absolute ${
            isCompactMobile ? 'left-[52px]' : 'left-[60px]'
          } ${bottomOffset}`}
        >
          <DetailSensitivityControl
            value={detailJoystickSensitivity}
            onChange={onChangeDetailJoystickSensitivity}
            compact={isCompactMobile}
          />
        </CameraHelperFrame>
      )}

      {/* Bottom-Right / Left-Handed Mirrored Ultra-Compact Frameless Helper Stack */}
      <div
        data-no-context-menu="true"
        onContextMenu={suppressContextMenu}
        className={`pointer-events-none absolute ${clusterEdgeClass} ${bottomOffset} flex flex-col gap-0.5 max-w-[calc(100%-4rem)] transition-all`}
        style={{
          transform: `scale(${resolvedTouch.padScale})`,
          transformOrigin: leftHandedLayout ? 'bottom left' : 'bottom right',
        }}
      >
        {/* Dedicated Right-Thumb Look Trackpad Helper */}
        {onLookDelta && (
          <CameraHelperFrame
            helperId="look_pad"
            label="视角"
            accentHex="#22d3ee"
            icon={<Eye className="w-3 h-3" />}
            placement={getPlacement('look_pad')}
            onMoveOffset={(dx, dy) => setOffset('look_pad', dx, dy)}
            onToggleCollapse={() => toggleCollapsed('look_pad')}
            onResetOffset={() => resetOne('look_pad')}
            onResetAll={resetAll}
            compact={effectiveCompact}
            iconOnly
            menuAlign={leftHandedLayout ? 'left' : 'right'}
          >
            <div
              data-testid="touch-look-pad"
              data-no-context-menu="true"
              data-radial-ignore="true"
              aria-label="右拇指视角转向触控盘"
              title="拖动旋转视角，右键/长按显示控制"
              onContextMenu={suppressContextMenu}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button === 2) {
                  e.preventDefault();
                  return;
                }
                if (lookPointerId.current !== null) return;
                lookPointerId.current = e.pointerId;
                lookLastPos.current = { x: e.clientX, y: e.clientY };
                try {
                  e.currentTarget.setPointerCapture(e.pointerId);
                } catch {
                  // ignore
                }
                setLookNub({ x: 0, y: 0, active: true });
              }}
              onPointerMove={(e) => {
                if (lookPointerId.current !== e.pointerId) return;
                e.stopPropagation();
                const dx = e.clientX - lookLastPos.current.x;
                const dy = e.clientY - lookLastPos.current.y;
                lookLastPos.current = { x: e.clientX, y: e.clientY };
                onLookDelta(dx * 1.45, dy * 1.45);
                setLookNub((prev) => ({
                  active: true,
                  x: Math.max(-14, Math.min(14, prev.x + dx * 0.4)),
                  y: Math.max(-10, Math.min(10, prev.y + dy * 0.4)),
                }));
              }}
              onPointerUp={(e) => {
                if (lookPointerId.current !== e.pointerId) return;
                e.stopPropagation();
                releaseLookPad();
              }}
              onPointerCancel={(e) => {
                if (lookPointerId.current !== e.pointerId) return;
                releaseLookPad();
              }}
              onLostPointerCapture={(e) => {
                if (lookPointerId.current !== e.pointerId) return;
                releaseLookPad();
              }}
              style={{ touchAction: 'none' }}
              className={`relative w-14 h-9 rounded-none border-0 bg-transparent flex items-center justify-center overflow-hidden cursor-grab active:cursor-grabbing transition-opacity ${
                lookNub.active ? 'opacity-100' : 'opacity-65 hover:opacity-100'
              }`}
            >
              <div className="w-px h-full bg-white/20 absolute pointer-events-none" />
              <div className="h-px w-full bg-white/20 absolute pointer-events-none" />
              <div
                className="flex items-center text-cyan-200 pointer-events-none drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                style={{
                  transform: `translate(${lookNub.x}px, ${lookNub.y}px)`,
                }}
              >
                <Eye className="w-4 h-4 shrink-0" />
              </div>
            </div>
          </CameraHelperFrame>
        )}

        {/* Quick Camera Controls & Zoom Slider Helper */}
        <CameraHelperFrame
          helperId="zoom_bar"
          label="缩放/视角"
          accentHex="#38bdf8"
          icon={<ZoomIn className="w-3 h-3" />}
          placement={getPlacement('zoom_bar')}
          onMoveOffset={(dx, dy) => setOffset('zoom_bar', dx, dy)}
          onToggleCollapse={() => toggleCollapsed('zoom_bar')}
          onResetOffset={() => resetOne('zoom_bar')}
          onResetAll={resetAll}
          compact={effectiveCompact}
          iconOnly
          menuAlign={leftHandedLayout ? 'left' : 'right'}
        >
          <div className="flex flex-wrap items-center justify-end gap-0.5 bg-transparent">
          {onLevelHorizon && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="touch-level-horizon-btn"
              data-no-context-menu="true"
              data-radial-ignore="true"
              title="一键平视归正"
              aria-label="平视归正"
              onContextMenu={suppressContextMenu}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button === 2) e.preventDefault();
              }}
              onClick={(e) => {
                e.currentTarget.blur();
                onLevelHorizon();
              }}
              className="w-7 h-7 rounded-none border-0 bg-transparent opacity-70 hover:opacity-100 text-emerald-300 flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          {onToggleOrbitUnlock && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="touch-orbit-unlock-btn"
              data-no-context-menu="true"
              data-radial-ignore="true"
              aria-pressed={orbitCameraUnlocked}
              title={
                orbitCameraUnlocked
                  ? '极点环绕已解锁 (点击恢复锁定)'
                  : '解锁环绕极点限制 (允许360°无限越极环绕)'
              }
              aria-label="环绕极点解锁"
              onContextMenu={suppressContextMenu}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button === 2) e.preventDefault();
              }}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleOrbitUnlock();
              }}
              className={`w-7 h-7 rounded-none border-0 bg-transparent flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] transition-opacity ${
                orbitCameraUnlocked
                  ? 'text-cyan-200 opacity-100'
                  : 'text-slate-200 opacity-65 hover:opacity-100'
              }`}
            >
              {orbitCameraUnlocked ? (
                <Unlock className="w-4 h-4" />
              ) : (
                <Lock className="w-4 h-4" />
              )}
            </button>
          )}

          {onZoomDelta && (
            <HybridZoomSlider onZoomDelta={onZoomDelta} compact={isCompactMobile} />
          )}

          {onCycleLocomotion && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="touch-locomotion-btn"
              data-no-context-menu="true"
              data-radial-ignore="true"
              title={`切换机动模式：${locomotionMode}`}
              aria-label="切换机动模式"
              onContextMenu={suppressContextMenu}
              onPointerDown={(e) => {
                e.stopPropagation();
                if (e.button === 2) e.preventDefault();
              }}
              onClick={(e) => {
                e.currentTarget.blur();
                onCycleLocomotion();
              }}
              className="w-7 h-7 rounded-none border-0 bg-transparent opacity-70 hover:opacity-100 text-emerald-300 flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
            >
              {locomotionMode === 'walk_jetpack' ? (
                <Footprints className="w-4 h-4" />
              ) : locomotionMode === 'vector_flight' ? (
                <Wind className="w-4 h-4" />
              ) : (
                <Axis3d className="w-4 h-4" />
              )}
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="touch-action-mode-btn"
            data-no-context-menu="true"
            data-radial-ignore="true"
            title={
              touchActionMode === 'sculpt'
                ? '当前触屏模式：雕刻/注水 (点击切换旋转)'
                : '当前触屏模式：旋转视角 (点击切换雕刻)'
            }
            aria-label={touchActionMode === 'sculpt' ? '触屏雕刻模式' : '触屏旋转视角模式'}
            onContextMenu={suppressContextMenu}
            onPointerDown={(e) => {
              e.stopPropagation();
              if (e.button === 2) e.preventDefault();
            }}
            onClick={(e) => {
              e.currentTarget.blur();
              onChangeTouchActionMode(
                touchActionMode === 'sculpt' ? 'look' : 'sculpt',
              );
            }}
            className={`w-7 h-7 rounded-none border-0 bg-transparent opacity-75 hover:opacity-100 flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] ${
              touchActionMode === 'sculpt' ? 'text-orange-300' : 'text-sky-300'
            }`}
          >
            {touchActionMode === 'sculpt' ? (
              <Hammer className="w-4 h-4 shrink-0" />
            ) : (
              <Compass className="w-4 h-4 shrink-0" />
            )}
          </button>
          </div>
        </CameraHelperFrame>

        {/* Bottom Action Row: XYZ Ortho Sliders Helper OR Ascend/Descend/Jetpack/Jump Helper */}
        {locomotionMode === 'xyz_ortho' && cameraMode !== 'fps' ? (
          <CameraHelperFrame
            helperId="xyz_ortho"
            label="XYZ轴"
            accentHex="#34d399"
            icon={<Axis3d className="w-3 h-3" />}
            placement={getPlacement('xyz_ortho')}
            onMoveOffset={(dx, dy) => setOffset('xyz_ortho', dx, dy)}
            onToggleCollapse={() => toggleCollapsed('xyz_ortho')}
            onResetOffset={() => resetOne('xyz_ortho')}
            onResetAll={resetAll}
            compact={effectiveCompact}
            iconOnly
            menuAlign={leftHandedLayout ? 'left' : 'right'}
          >
            <div
              className="flex flex-col items-end gap-0.5 bg-transparent"
              data-testid="touch-xyz-ortho-pad"
              data-no-context-menu="true"
              onContextMenu={suppressContextMenu}
            >
              <HybridOrthoAxisSlider
                axis="X"
                colorScheme="rose"
                compact={isCompactMobile}
                onAxisChange={(v) => updateOrthoAxis('x', v)}
              />
              <HybridOrthoAxisSlider
                axis="Y"
                colorScheme="emerald"
                compact={isCompactMobile}
                onAxisChange={(v) => updateOrthoAxis('y', v)}
              />
              <HybridOrthoAxisSlider
                axis="Z"
                colorScheme="sky"
                compact={isCompactMobile}
                onAxisChange={(v) => updateOrthoAxis('z', v)}
              />
            </div>
          </CameraHelperFrame>
        ) : (
          <CameraHelperFrame
            helperId="actions"
            label="机动"
            accentHex="#f59e0b"
            icon={<Rocket className="w-3 h-3" />}
            placement={getPlacement('actions')}
            onMoveOffset={(dx, dy) => setOffset('actions', dx, dy)}
            onToggleCollapse={() => toggleCollapsed('actions')}
            onResetOffset={() => resetOne('actions')}
            onResetAll={resetAll}
            compact={effectiveCompact}
            iconOnly
            menuAlign={leftHandedLayout ? 'left' : 'right'}
          >
            <div
              className="flex items-center gap-0.5 bg-transparent"
              data-no-context-menu="true"
              onContextMenu={suppressContextMenu}
            >
            {isFreeFlight ? (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-descend-btn"
                  data-no-context-menu="true"
                  data-radial-ignore="true"
                  title={locomotionMode === 'vector_flight' ? '俯冲下降' : '下降'}
                  aria-label="下降"
                  onContextMenu={suppressContextMenu}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.button === 2) {
                      e.preventDefault();
                      return;
                    }
                    setDownHeld(true);
                    onVerticalChange(upHeld, true);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setDownHeld(false);
                    onVerticalChange(upHeld, false);
                  }}
                  onPointerCancel={() => {
                    setDownHeld(false);
                    onVerticalChange(upHeld, false);
                  }}
                  onPointerLeave={() => {
                    if (downHeld) {
                      setDownHeld(false);
                      onVerticalChange(upHeld, false);
                    }
                  }}
                  className={`w-7 h-7 rounded-none border-0 bg-transparent flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] transition-opacity ${
                    downHeld ? 'text-sky-200 opacity-100 scale-110' : 'text-slate-100 opacity-70 hover:opacity-100'
                  }`}
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-ascend-btn"
                  data-no-context-menu="true"
                  data-radial-ignore="true"
                  title={locomotionMode === 'vector_flight' ? '矢量爬升' : '上升'}
                  aria-label="上升"
                  onContextMenu={suppressContextMenu}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.button === 2) {
                      e.preventDefault();
                      return;
                    }
                    setUpHeld(true);
                    onVerticalChange(true, downHeld);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setUpHeld(false);
                    onVerticalChange(false, downHeld);
                  }}
                  onPointerCancel={() => {
                    setUpHeld(false);
                    onVerticalChange(false, downHeld);
                  }}
                  onPointerLeave={() => {
                    if (upHeld) {
                      setUpHeld(false);
                      onVerticalChange(false, downHeld);
                    }
                  }}
                  className={`w-7 h-7 rounded-none border-0 bg-transparent flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] transition-opacity ${
                    upHeld ? 'text-emerald-200 opacity-100 scale-110' : 'text-slate-100 opacity-70 hover:opacity-100'
                  }`}
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-jetpack-btn"
                  data-no-context-menu="true"
                  data-radial-ignore="true"
                  title="长按喷气推进"
                  aria-label="喷气"
                  onContextMenu={suppressContextMenu}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.button === 2) {
                      e.preventDefault();
                      return;
                    }
                    setUpHeld(true);
                    onVerticalChange(true, false);
                  }}
                  onPointerUp={(e) => {
                    e.stopPropagation();
                    setUpHeld(false);
                    onVerticalChange(false, false);
                  }}
                  onPointerCancel={() => {
                    setUpHeld(false);
                    onVerticalChange(false, false);
                  }}
                  onPointerLeave={() => {
                    if (upHeld) {
                      setUpHeld(false);
                      onVerticalChange(false, false);
                    }
                  }}
                  className={`w-7 h-7 rounded-none border-0 bg-transparent flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)] transition-opacity ${
                    upHeld ? 'text-amber-200 opacity-100 scale-110' : 'text-amber-300 opacity-70 hover:opacity-100'
                  }`}
                >
                  <Rocket className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="touch-jump-btn"
                  data-no-context-menu="true"
                  data-radial-ignore="true"
                  title="跳跃"
                  aria-label="跳跃"
                  onContextMenu={suppressContextMenu}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    if (e.button === 2) {
                      e.preventDefault();
                      return;
                    }
                    triggerTouchHaptic(14);
                    onJump();
                  }}
                  className="w-7 h-7 rounded-none border-0 bg-transparent opacity-75 hover:opacity-100 active:scale-110 text-sky-200 flex items-center justify-center cursor-pointer drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]"
                >
                  <Hand className="w-4 h-4" />
                </button>
              </>
            )}
            </div>
          </CameraHelperFrame>
        )}
      </div>
    </div>
  );
};
