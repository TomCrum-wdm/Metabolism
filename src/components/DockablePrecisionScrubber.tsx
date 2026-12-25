import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Columns2,
  Maximize,
  Minimize2,
  MoveHorizontal,
  MoveVertical,
  PanelBottom,
  PanelLeft,
  PanelRight,
  PanelTop,
  Ruler,
  SlidersHorizontal,
} from 'lucide-react';
import {
  clampScrubberStepPx,
  computeCompositeRulerTicks,
  computeScrubberMagneticOrbs,
  evaluateScrubberDragGesture,
  loadScrubberRailPrefs,
  MAX_SCRUBBER_STEP_PX,
  MIN_SCRUBBER_STEP_PX,
  resolveJumpTrackingRule,
  resolveScrubberTrackClickAction,
  resolveTileIndexFromFraction,
  saveScrubberRailPrefs,
  ScrubberDockSide,
  ScrubberGestureMode,
  ScrubberHueSlotId,
  ScrubberJumpTrackingMode,
  ScrubberRailPrefs,
  ScrubberScrollStrategy,
  ScrubberVisualVariant,
  ScrollJumpCue,
  SMOOTH_SCROLL_PHYSICS_PRESETS,
  subscribeScrubberRailPrefs,
  UiScrollMode,
} from '../engine/customScrollbar';
import { PagedScrollBridge, useUiScrollMode } from './PagedScrollbar';

export interface ScrubberRailPrefsState {
  prefs: ScrubberRailPrefs;
  updatePrefs: (patch: Partial<ScrubberRailPrefs>) => void;
  setDockSide: (side: ScrubberDockSide) => void;
  setVariant: (variant: ScrubberVisualVariant) => void;
  setStrategy: (strategy: ScrubberScrollStrategy) => void;
  setStepPx: (px: number) => void;
}

export function useScrubberRailPrefs(): ScrubberRailPrefsState {
  const [prefs, setPrefs] = useState<ScrubberRailPrefs>(() => loadScrubberRailPrefs());

  useEffect(() => subscribeScrubberRailPrefs((next) => setPrefs(next)), []);

  const updatePrefs = useCallback((patch: Partial<ScrubberRailPrefs>) => {
    setPrefs((prev) => {
      const next: ScrubberRailPrefs = {
        ...prev,
        ...patch,
        stepPx: patch.stepPx !== undefined ? clampScrubberStepPx(patch.stepPx) : prev.stepPx,
      };
      saveScrubberRailPrefs(next);
      return next;
    });
  }, []);

  const setDockSide = useCallback((dockSide: ScrubberDockSide) => updatePrefs({ dockSide }), [updatePrefs]);
  const setVariant = useCallback((variant: ScrubberVisualVariant) => updatePrefs({ variant }), [updatePrefs]);
  const setStrategy = useCallback(
    (scrollStrategy: ScrubberScrollStrategy) => updatePrefs({ scrollStrategy }),
    [updatePrefs],
  );
  const setStepPx = useCallback((stepPx: number) => updatePrefs({ stepPx }), [updatePrefs]);

  return { prefs, updatePrefs, setDockSide, setVariant, setStrategy, setStepPx };
}

export const SCRUBBER_DOCK_OPTIONS: ReadonlyArray<{
  id: ScrubberDockSide;
  label: string;
  title: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'top', label: '上', title: '停靠顶部单行栏', Icon: PanelTop },
  { id: 'bottom', label: '下', title: '停靠底部常驻栏', Icon: PanelBottom },
  { id: 'left', label: '左', title: '停靠左侧纵向滑轨', Icon: PanelLeft },
  { id: 'right', label: '右', title: '停靠右侧纵向滑轨（类传统滚动条）', Icon: PanelRight },
];

export const SCRUBBER_VARIANT_OPTIONS: ReadonlyArray<{
  id: ScrubberVisualVariant;
  label: string;
  short: string;
  desc: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'standard', label: '标准', short: '标准', desc: '均衡尺寸滑块与主刻度指示', Icon: Columns2 },
  { id: 'compact', label: '紧凑窄条', short: '紧凑', desc: '上下全宽且极矮、左右全高且极窄，只压缩垂直交叉厚度', Icon: Minimize2 },
  { id: 'fullwidth', label: '全框通栏', short: '全框', desc: '整条通栏全填充气泡滑块，色彩铺满整块滑道边界', Icon: Maximize },
  { id: 'ruler', label: '精密标尺', short: '标尺', desc: '全宽全高双通道游标卡尺，展示 25% / 10% / 2.5% 三级精密刻度', Icon: Ruler },
];

export const SCRUBBER_STRATEGY_OPTIONS: ReadonlyArray<{
  id: ScrubberScrollStrategy;
  label: string;
  short: string;
  desc: string;
}> = [
  { id: 'snap_tile', label: '磁贴吸附', short: '磁', desc: '按 01–05 磁贴序号精准对齐跳转' },
  { id: 'continuous_px', label: '连续像素', short: 'px', desc: '自由连续滚动，不强制对齐磁贴，按固定像素步进' },
  { id: 'page', label: '固定分页', short: '页', desc: '按当前可视区高度翻页' },
];

export const SCRUBBER_JUMP_TRACKING_OPTIONS: ReadonlyArray<{
  id: ScrubberJumpTrackingMode;
  label: string;
  short: string;
  desc: string;
}> = [
  { id: 'seam_banner', label: '导轨全显', short: '导轨', desc: '导轨高亮跳变跨度，磁贴保留角标与虚线提示' },
  {
    id: 'left_anchor_slide',
    label: '左标微滑',
    short: '左标',
    desc: '分页突变时仅每个磁贴/标题最左侧图标或序号独立滑动，其余部件不展示',
  },
  { id: 'off', label: '关闭追踪', short: '关闭', desc: '关闭所有分页跳变追踪提示与滑动动画' },
];

export const PIXEL_STEP_PRESETS = [24, 64, 96, 160, 240] as const;

interface HueBandClasses {
  lightBase: string;
  lightActive: string;
  lightOverlap: string;
  lightFullFill: string;
  lightFullFillActive: string;
  lightChip: string;
  lightChipActive: string;
  darkBase: string;
  darkActive: string;
  darkOverlap: string;
  darkFullFill: string;
  darkFullFillActive: string;
  darkChip: string;
  darkChipActive: string;
}

/**
 * Functional channel separation + non-adjacent multi-hue classes:
 * Cobalt (216deg) -> Amber (36deg) -> Emerald (156deg) -> Violet (270deg) -> Rose (350deg).
 */
const HUE_BAND_PALETTE: Record<ScrubberHueSlotId, HueBandClasses> = {
  cobalt: {
    lightBase: 'bg-blue-600/20 border-blue-700/65',
    lightActive: 'bg-blue-600/35 border-blue-800',
    lightOverlap: 'bg-blue-600/28',
    lightFullFill: 'bg-blue-500/28 border-blue-700/45',
    lightFullFillActive: 'bg-blue-600/48 border-blue-900/75',
    lightChip: 'text-blue-950 bg-blue-50/95 border-blue-600/65',
    lightChipActive: 'bg-blue-700 text-white border-blue-950 font-bold',
    darkBase: 'bg-sky-400/18 border-sky-400/55',
    darkActive: 'bg-sky-400/32 border-sky-300',
    darkOverlap: 'bg-sky-400/26',
    darkFullFill: 'bg-sky-500/26 border-sky-300/40',
    darkFullFillActive: 'bg-sky-400/45 border-sky-200/80',
    darkChip: 'text-sky-100 bg-sky-950/90 border-sky-400/55',
    darkChipActive: 'bg-sky-400 text-slate-950 border-sky-100 font-bold',
  },
  amber: {
    lightBase: 'bg-amber-500/22 border-amber-700/65',
    lightActive: 'bg-amber-500/38 border-amber-800',
    lightOverlap: 'bg-amber-500/28',
    lightFullFill: 'bg-amber-400/32 border-amber-700/45',
    lightFullFillActive: 'bg-amber-500/52 border-amber-900/75',
    lightChip: 'text-amber-950 bg-amber-50/95 border-amber-600/65',
    lightChipActive: 'bg-amber-600 text-white border-amber-950 font-bold',
    darkBase: 'bg-amber-400/18 border-amber-300/55',
    darkActive: 'bg-amber-400/32 border-amber-200',
    darkOverlap: 'bg-amber-300/24',
    darkFullFill: 'bg-amber-400/26 border-amber-300/40',
    darkFullFillActive: 'bg-amber-400/44 border-amber-100/80',
    darkChip: 'text-amber-100 bg-[#231804]/90 border-amber-400/55',
    darkChipActive: 'bg-amber-400 text-slate-950 border-amber-100 font-bold',
  },
  emerald: {
    lightBase: 'bg-emerald-600/20 border-emerald-700/65',
    lightActive: 'bg-emerald-600/35 border-emerald-800',
    lightOverlap: 'bg-emerald-600/26',
    lightFullFill: 'bg-emerald-500/28 border-emerald-700/45',
    lightFullFillActive: 'bg-emerald-600/46 border-emerald-900/75',
    lightChip: 'text-emerald-950 bg-emerald-50/95 border-emerald-600/65',
    lightChipActive: 'bg-emerald-700 text-white border-emerald-950 font-bold',
    darkBase: 'bg-emerald-400/18 border-emerald-400/55',
    darkActive: 'bg-emerald-400/32 border-emerald-200',
    darkOverlap: 'bg-emerald-400/24',
    darkFullFill: 'bg-emerald-500/26 border-emerald-300/40',
    darkFullFillActive: 'bg-emerald-400/44 border-emerald-100/80',
    darkChip: 'text-emerald-100 bg-emerald-950/90 border-emerald-400/55',
    darkChipActive: 'bg-emerald-400 text-slate-950 border-emerald-100 font-bold',
  },
  violet: {
    lightBase: 'bg-purple-600/20 border-purple-700/65',
    lightActive: 'bg-purple-600/35 border-purple-800',
    lightOverlap: 'bg-purple-600/26',
    lightFullFill: 'bg-purple-500/26 border-purple-700/45',
    lightFullFillActive: 'bg-purple-600/46 border-purple-900/75',
    lightChip: 'text-purple-950 bg-purple-50/95 border-purple-600/65',
    lightChipActive: 'bg-purple-700 text-white border-purple-950 font-bold',
    darkBase: 'bg-violet-400/18 border-violet-400/55',
    darkActive: 'bg-violet-400/34 border-violet-200',
    darkOverlap: 'bg-violet-400/26',
    darkFullFill: 'bg-violet-500/26 border-violet-300/40',
    darkFullFillActive: 'bg-violet-400/44 border-violet-100/80',
    darkChip: 'text-violet-100 bg-violet-950/90 border-violet-400/55',
    darkChipActive: 'bg-violet-400 text-slate-950 border-violet-100 font-bold',
  },
  rose: {
    lightBase: 'bg-rose-600/20 border-rose-700/65',
    lightActive: 'bg-rose-600/35 border-rose-800',
    lightOverlap: 'bg-rose-600/26',
    lightFullFill: 'bg-rose-500/26 border-rose-700/45',
    lightFullFillActive: 'bg-rose-600/46 border-rose-900/75',
    lightChip: 'text-rose-950 bg-rose-50/95 border-rose-600/65',
    lightChipActive: 'bg-rose-700 text-white border-rose-950 font-bold',
    darkBase: 'bg-rose-400/18 border-rose-400/55',
    darkActive: 'bg-rose-400/34 border-rose-200',
    darkOverlap: 'bg-rose-400/26',
    darkFullFill: 'bg-rose-500/26 border-rose-300/40',
    darkFullFillActive: 'bg-rose-400/44 border-rose-100/80',
    darkChip: 'text-rose-100 bg-rose-950/90 border-rose-400/55',
    darkChipActive: 'bg-rose-400 text-slate-950 border-rose-100 font-bold',
  },
};

function getStrategyAccentClasses(strategy: ScrubberScrollStrategy, isLight: boolean): string {
  if (strategy === 'snap_tile') {
    return isLight
      ? 'border-sky-700 bg-sky-600 text-white'
      : 'border-sky-400 bg-sky-500/30 text-sky-100';
  }
  if (strategy === 'continuous_px') {
    return isLight
      ? 'border-emerald-700 bg-emerald-600 text-white'
      : 'border-emerald-400 bg-emerald-500/30 text-emerald-100';
  }
  return isLight
    ? 'border-fuchsia-700 bg-fuchsia-600 text-white'
    : 'border-fuchsia-400 bg-fuchsia-500/30 text-fuchsia-100';
}

export interface DockablePrecisionScrubberProps {
  bridge: PagedScrollBridge;
  prefs: ScrubberRailPrefs;
  onUpdatePrefs: (patch: Partial<ScrubberRailPrefs>) => void;
  viewportSpanFraction: number;
  rawScrollPos: number;
  rawMaxScroll: number;
  jumpCue?: ScrollJumpCue | null;
  isLight?: boolean;
  compact?: boolean;
  className?: string;
  testId?: string;
  onDragStateChange?: (dragging: boolean) => void;
}

/**
 * Multi-dock (top / bottom / left / right), multi-variant precision scrubber:
 * - compact: minimal outer footprint (tight capsule/strip, zero wasted border padding)
 * - standard: balanced desktop/mobile rail
 * - fullwidth: full-bleed bubble slider (colored segments & progress capsule fill 100% edge-to-edge)
 * - ruler: expanded scientific dual-lane caliper with 25% / 10% / 2.5% ticks
 * Continuous silky dragging via live pointer-tracked progress (`liveDragFrac`) without frame skipping.
 */
export const DockablePrecisionScrubber: React.FC<DockablePrecisionScrubberProps> = ({
  bridge,
  prefs,
  onUpdatePrefs,
  viewportSpanFraction,
  rawScrollPos,
  rawMaxScroll,
  jumpCue = null,
  isLight = false,
  compact = false,
  className = '',
  testId = 'precision-scrubber',
  onDragStateChange,
}) => {
  const isVertical = prefs.dockSide === 'left' || prefs.dockSide === 'right';
  const variant = prefs.variant;
  const isCompactVariant = variant === 'compact';
  const isFullWidthVariant = variant === 'fullwidth';
  const isRulerVariant = variant === 'ruler';
  const denseLayout = isCompactVariant || (compact && variant === 'standard');

  const trackRef = useRef<HTMLDivElement | null>(null);
  const configBtnRef = useRef<HTMLButtonElement | null>(null);
  const modeOrbBtnRef = useRef<HTMLButtonElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const dragOriginRef = useRef<{
    x: number;
    y: number;
    mode: ScrubberGestureMode;
    previewStrategy: ScrubberScrollStrategy | null;
    crossDeltaPx: number;
    switchDirection: -1 | 0 | 1;
  } | null>(null);
  const gestureBannerTimerRef = useRef<number | null>(null);

  const [pointerActive, setPointerActive] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  // Real-time continuous pointer fraction during active drag so thumb & fill NEVER step or lag
  const [liveDragFrac, setLiveDragFrac] = useState<number | null>(null);
  const [hoverFrac, setHoverFrac] = useState<number | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [orbOverlay, setOrbOverlay] = useState<{
    mode: 'drag' | 'menu';
    anchorX: number;
    anchorY: number;
    pointerX: number;
    pointerY: number;
    crossDeltaPx: number;
  } | null>(null);
  const [gestureToast, setGestureToast] = useState<{
    strategy: ScrubberScrollStrategy;
    text: string;
  } | null>(null);

  const uiScrollModeState = useUiScrollMode();

  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const rawScrollRef = useRef({ pos: rawScrollPos, max: rawMaxScroll });
  rawScrollRef.current = { pos: rawScrollPos, max: rawMaxScroll };

  useEffect(() => {
    return () => {
      if (gestureBannerTimerRef.current !== null) {
        window.clearTimeout(gestureBannerTimerRef.current);
      }
    };
  }, []);

  const showStrategyToast = useCallback((strategy: ScrubberScrollStrategy, prefix: string) => {
    const meta = SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === strategy) ?? SCRUBBER_STRATEGY_OPTIONS[0];
    const suffix =
      strategy === 'continuous_px' ? ` (±${prefsRef.current.stepPx}px)` : '';
    setGestureToast({ strategy, text: `${prefix} ${meta.label}${suffix}` });
    if (gestureBannerTimerRef.current !== null) {
      window.clearTimeout(gestureBannerTimerRef.current);
    }
    gestureBannerTimerRef.current = window.setTimeout(() => {
      setGestureToast(null);
    }, 1600);
  }, []);

  const setDragging = useCallback(
    (next: boolean) => {
      setIsDragging(next);
      onDragStateChange?.(next);
    },
    [onDragStateChange],
  );

  const computeFractionFromPointer = useCallback(
    (clientX: number, clientY: number): number => {
      const track = trackRef.current;
      if (!track) return 0;
      const rect = track.getBoundingClientRect();
      if (isVertical) {
        const len = Math.max(1, rect.height);
        return Math.max(0, Math.min(1, (clientY - rect.top) / len));
      }
      const len = Math.max(1, rect.width);
      return Math.max(0, Math.min(1, (clientX - rect.left) / len));
    },
    [isVertical],
  );

  const emitScrubFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const frac = computeFractionFromPointer(clientX, clientY);
      setLiveDragFrac(frac);
      bridgeRef.current.scrubToFraction(frac);
    },
    [computeFractionFromPointer],
  );

  useEffect(() => {
    if (!pointerActive) return;
    const handleMove = (ev: PointerEvent) => {
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) return;
      const origin = dragOriginRef.current;
      if (!origin) return;

      const curPrefs = prefsRef.current;
      const dx = ev.clientX - origin.x;
      const dy = ev.clientY - origin.y;
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const orbDistancePx =
        curPrefs.dockSide === 'top'
          ? Math.max(120, vh - origin.y)
          : curPrefs.dockSide === 'bottom'
            ? Math.max(120, origin.y)
            : curPrefs.dockSide === 'left'
              ? Math.max(120, vw - origin.x)
              : Math.max(120, origin.x);
      const evaluated = evaluateScrubberDragGesture({
        dx,
        dy,
        isVerticalRail: isVertical,
        gestureModeSwitchEnabled: curPrefs.gestureModeSwitch,
        currentMode: origin.mode,
        currentStrategy: curPrefs.scrollStrategy,
        dockSide: curPrefs.dockSide,
        orbDistancePx,
      });

      origin.mode = evaluated.nextMode;
      origin.crossDeltaPx = evaluated.crossDeltaPx;
      origin.switchDirection = evaluated.switchDirection;
      origin.previewStrategy = evaluated.previewStrategy;

      if (evaluated.nextMode === 'gesture_mode_switch') {
        setDragging(false);
        setLiveDragFrac(null);
        setHoverFrac(null);
        setOrbOverlay({
          mode: 'drag',
          anchorX: origin.x,
          anchorY: origin.y,
          pointerX: ev.clientX,
          pointerY: ev.clientY,
          crossDeltaPx: evaluated.crossDeltaPx,
        });
        return;
      }

      if (evaluated.nextMode === 'scrubbing') {
        setOrbOverlay(null);
        setDragging(true);
        emitScrubFromPointer(ev.clientX, ev.clientY);
      }
    };

    const handleEnd = (ev: PointerEvent) => {
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) return;
      const origin = dragOriginRef.current;
      activePointerIdRef.current = null;
      dragOriginRef.current = null;
      setPointerActive(false);
      setDragging(false);
      setOrbOverlay(null);

      if (!origin) {
        setLiveDragFrac(null);
        return;
      }

      if (origin.mode === 'scrubbing') {
        // Final continuous flush directly at pointer release position so there's zero drift
        if (ev.type === 'pointerup') {
          const finalFrac = computeFractionFromPointer(ev.clientX, ev.clientY);
          bridgeRef.current.scrubToFraction(finalFrac);
        }
        setLiveDragFrac(null);
        return;
      }

      setLiveDragFrac(null);

      if (origin.mode === 'gesture_mode_switch') {
        if (ev.type === 'pointerup') {
          const curPrefs = prefsRef.current;
          const orbField = computeScrubberMagneticOrbs({
            anchorX: origin.x,
            anchorY: origin.y,
            pointerX: ev.clientX,
            pointerY: ev.clientY,
            dockSide: curPrefs.dockSide,
            viewportWidth: window.innerWidth,
            viewportHeight: window.innerHeight,
            currentStrategy: curPrefs.scrollStrategy,
            crossDeltaPx: origin.crossDeltaPx,
          });
          const picked = orbField.highlightedStrategy;
          if (picked && picked !== curPrefs.scrollStrategy) {
            onUpdatePrefs({ scrollStrategy: picked });
            showStrategyToast(picked, '小球选定→');
          } else if (picked && picked === curPrefs.scrollStrategy) {
            showStrategyToast(picked, '保持当前·');
          }
        }
        return;
      }

      if (origin.mode === 'undecided' && ev.type === 'pointerup') {
        const clickFrac = computeFractionFromPointer(ev.clientX, ev.clientY);
        const curPrefs = prefsRef.current;
        const resolution = resolveScrubberTrackClickAction({
          clickFraction: clickFrac,
          currentProgress: bridgeRef.current.metrics.progress,
          strategy: curPrefs.scrollStrategy,
          currentScrollPos: rawScrollRef.current.pos,
          maxScroll: rawScrollRef.current.max,
          stepPx: curPrefs.stepPx,
        });
        if (resolution.action === 'step_px') {
          bridgeRef.current.stepPage(resolution.delta);
        } else {
          bridgeRef.current.scrubToFraction(resolution.targetFraction);
        }
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [
    computeFractionFromPointer,
    emitScrubFromPointer,
    isVertical,
    onUpdatePrefs,
    pointerActive,
    setDragging,
    showStrategyToast,
  ]);

  useEffect(() => {
    if (orbOverlay?.mode !== 'menu') return;
    const onMove = (ev: PointerEvent) => {
      setOrbOverlay((prev) =>
        prev && prev.mode === 'menu'
          ? { ...prev, pointerX: ev.clientX, pointerY: ev.clientY }
          : prev,
      );
    };
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') setOrbOverlay(null);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('keydown', onKey);
    };
  }, [orbOverlay?.mode]);

  // Live drag fraction overrides bridge.metrics.progress during active drag for true 1:1 continuous motion
  const effectiveProgress = liveDragFrac !== null ? liveDragFrac : bridge.metrics.progress;
  const activeIdx =
    liveDragFrac !== null
      ? resolveTileIndexFromFraction(
          liveDragFrac,
          Math.max(1, bridge.sectionStops.length || bridge.metrics.totalPages),
        )
      : bridge.activeSectionIndex;
  const totalCount = Math.max(1, bridge.sectionStops.length || bridge.metrics.totalPages);
  const progressPct = Math.round(effectiveProgress * 100);
  const strategyMeta =
    SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === prefs.scrollStrategy) ?? SCRUBBER_STRATEGY_OPTIONS[0];
  const variantMeta =
    SCRUBBER_VARIANT_OPTIONS.find((v) => v.id === prefs.variant) ?? SCRUBBER_VARIANT_OPTIONS[0];
  const jumpTrackingRule = resolveJumpTrackingRule(prefs.jumpTrackingMode);
  const visibleJumpCue = jumpTrackingRule.showSeamAndBannerCues ? jumpCue : null;

  const ruler = useMemo(
    () =>
      computeCompositeRulerTicks({
        progress: effectiveProgress,
        viewportSpanFraction,
        tileStops: bridge.sectionStops,
        activeIndex: activeIdx,
        jumpCue: visibleJumpCue,
      }),
    [activeIdx, bridge.sectionStops, effectiveProgress, viewportSpanFraction, visibleJumpCue],
  );

  // Filter 3-tier graduations cleanly per visual variant
  const visibleTicks = useMemo(() => {
    return ruler.precisionTicks.filter((tick) => {
      if (tick.tier === 'major') return true;
      if (tick.tier === 'medium') return !isCompactVariant;
      return isRulerVariant || isFullWidthVariant || !denseLayout;
    });
  }, [denseLayout, isCompactVariant, isFullWidthVariant, isRulerVariant, ruler.precisionTicks]);

  const hoverTileIdx =
    hoverFrac !== null ? resolveTileIndexFromFraction(hoverFrac, totalCount) : null;
  const hoverPx =
    hoverFrac !== null ? Math.round(hoverFrac * Math.max(0, rawMaxScroll)) : null;

  const atStart =
    prefs.scrollStrategy === 'snap_tile'
      ? activeIdx <= 0
      : rawMaxScroll > 4
        ? rawScrollPos <= 1
        : effectiveProgress <= 0.001;
  const atEnd =
    prefs.scrollStrategy === 'snap_tile'
      ? activeIdx >= totalCount - 1
      : rawMaxScroll > 4
        ? rawScrollPos >= rawMaxScroll - 1
        : effectiveProgress >= 0.999;

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    setConfigOpen(false);
    activePointerIdRef.current = e.pointerId;
    dragOriginRef.current = {
      x: e.clientX,
      y: e.clientY,
      mode: 'undecided',
      previewStrategy: null,
      crossDeltaPx: 0,
      switchDirection: 0,
    };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic event errors
    }
    setPointerActive(true);
  };

  const handleTrackDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (prefsRef.current.scrollStrategy !== 'snap_tile') {
      onUpdatePrefs({ scrollStrategy: 'snap_tile' });
    }
    showStrategyToast('snap_tile', '双击重置→');
  };

  const handleTrackPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    setHoverFrac(computeFractionFromPointer(e.clientX, e.clientY));
  };

  const popoverAlignClass =
    prefs.dockSide === 'right'
      ? 'right-full mr-1.5 top-0'
      : prefs.dockSide === 'left'
        ? 'left-full ml-1.5 top-0'
        : prefs.dockSide === 'bottom'
          ? 'right-0 bottom-full mb-1.5'
          : 'right-0 top-full mt-1.5';

  const surfaceClass = isLight
    ? 'border-slate-300 bg-white/96 text-slate-900'
    : 'border-slate-700/80 bg-[#070d1a]/95 text-slate-100';

  const subtleBtnClass = isLight
    ? 'border-slate-300 bg-slate-100 hover:border-sky-600 text-slate-800'
    : 'border-slate-700/80 bg-[#0d1527] hover:border-sky-400 text-slate-200';

  const openModeOrbMenu = () => {
    setConfigOpen(false);
    if (orbOverlay?.mode === 'menu') {
      setOrbOverlay(null);
      return;
    }
    const btn = modeOrbBtnRef.current;
    const rect = btn?.getBoundingClientRect();
    const anchorX = rect ? rect.left + rect.width / 2 : window.innerWidth * 0.5;
    const anchorY = rect ? rect.top + rect.height / 2 : 72;
    setOrbOverlay({
      mode: 'menu',
      anchorX,
      anchorY,
      pointerX: anchorX,
      pointerY: anchorY,
      crossDeltaPx: 0,
    });
  };

  const renderGestureHud = () => {
    if (!prefs.gestureModeSwitch) return null;

    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;

    if (!orbOverlay) {
      // Resting state: 3 tiny micro-dots positioned directly on the opposite side of the viewport
      const track = trackRef.current;
      const rect = track?.getBoundingClientRect();
      const anchorX = rect ? rect.left + rect.width / 2 : vw * 0.5;
      const anchorY = rect ? rect.top + rect.height / 2 : prefs.dockSide === 'top' ? 24 : vh - 24;
      const field = computeScrubberMagneticOrbs({
        anchorX,
        anchorY,
        pointerX: anchorX,
        pointerY: anchorY,
        dockSide: prefs.dockSide,
        viewportWidth: vw,
        viewportHeight: vh,
        currentStrategy: prefs.scrollStrategy,
      });

      const restingIsHorizEdge = prefs.dockSide === 'top' || prefs.dockSide === 'bottom';
      const restingEdgePosStyle = (orbX: number, orbY: number): React.CSSProperties =>
        prefs.dockSide === 'top'
          ? { left: `${orbX}px`, bottom: 0 }
          : prefs.dockSide === 'bottom'
            ? { left: `${orbX}px`, top: 0 }
            : prefs.dockSide === 'left'
              ? { right: 0, top: `${orbY}px` }
              : { left: 0, top: `${orbY}px` };
      const restingAlignClass = restingIsHorizEdge ? '-translate-x-1/2' : '-translate-y-1/2';
      const restingShapeClass = (isCurrent: boolean) => {
        if (prefs.dockSide === 'top') {
          return `rounded-t-full border border-b-0 ${isCurrent ? 'w-10 h-[6px]' : 'w-8 h-[4px]'}`;
        }
        if (prefs.dockSide === 'bottom') {
          return `rounded-b-full border border-t-0 ${isCurrent ? 'w-10 h-[6px]' : 'w-8 h-[4px]'}`;
        }
        if (prefs.dockSide === 'left') {
          return `rounded-l-full border border-r-0 ${isCurrent ? 'w-[6px] h-10' : 'w-[4px] h-8'}`;
        }
        return `rounded-r-full border border-l-0 ${isCurrent ? 'w-[6px] h-10' : 'w-[4px] h-8'}`;
      };

      const restingNodes = (
        <div
          data-testid={`${testId}-resting-orbs`}
          data-dock-opposite={prefs.dockSide}
          className="pointer-events-none fixed inset-0 z-[9985]"
        >
          {field.orbs.map((orb) => {
            const meta =
              SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === orb.strategy) ??
              SCRUBBER_STRATEGY_OPTIONS[0];
            const activeColor =
              orb.strategy === 'snap_tile'
                ? 'bg-sky-400 border-sky-200 shadow-[0_0_8px_rgba(56,189,248,0.85)]'
                : orb.strategy === 'continuous_px'
                  ? 'bg-emerald-400 border-emerald-200 shadow-[0_0_8px_rgba(52,211,153,0.85)]'
                  : 'bg-fuchsia-400 border-fuchsia-200 shadow-[0_0_8px_rgba(232,121,249,0.85)]';
            const inactiveColor =
              orb.strategy === 'snap_tile'
                ? 'bg-sky-500/45 border-sky-400/50 hover:bg-sky-400/85 hover:border-sky-200'
                : orb.strategy === 'continuous_px'
                  ? 'bg-emerald-500/45 border-emerald-400/50 hover:bg-emerald-400/85 hover:border-emerald-200'
                  : 'bg-fuchsia-500/45 border-fuchsia-400/50 hover:bg-fuchsia-400/85 hover:border-fuchsia-200';

            return (
              <div
                key={`resting-${orb.strategy}`}
                data-testid={`${testId}-resting-orb-${orb.strategy}`}
                data-orb-active={orb.isCurrent ? 'true' : 'false'}
                style={restingEdgePosStyle(orb.x, orb.y)}
                className={`fixed ${restingAlignClass} flex items-center justify-center pointer-events-none`}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  title={`${meta.label} (${meta.desc}) · 点击快速切换`}
                  aria-label={`${meta.label}模式切换条`}
                  onClick={(e) => {
                    e.stopPropagation();
                    onUpdatePrefs({ scrollStrategy: orb.strategy });
                    showStrategyToast(orb.strategy, '边缘直选→');
                  }}
                  className={`pointer-events-auto cursor-pointer touch-pan-y touch-pan-x select-none transition-all duration-150 ${restingShapeClass(
                    orb.isCurrent,
                  )} ${orb.isCurrent ? activeColor : inactiveColor}`}
                />
              </div>
            );
          })}
        </div>
      );

      if (typeof document !== 'undefined') {
        return createPortal(restingNodes, document.body);
      }
      return restingNodes;
    }

    if (orbOverlay) {
      const field = computeScrubberMagneticOrbs({
        anchorX: orbOverlay.anchorX,
        anchorY: orbOverlay.anchorY,
        pointerX: orbOverlay.pointerX,
        pointerY: orbOverlay.pointerY,
        dockSide: prefs.dockSide,
        viewportWidth: vw,
        viewportHeight: vh,
        currentStrategy: prefs.scrollStrategy,
        crossDeltaPx: orbOverlay.crossDeltaPx,
      });

      const highlightedOrb = field.orbs.find((o) => o.highlighted) ?? null;

      const overlayNodes = (
        <>
          {orbOverlay.mode === 'menu' && (
            <div
              aria-hidden="true"
              onClick={() => setOrbOverlay(null)}
              className="fixed inset-0 z-[9980] bg-transparent"
            />
          )}
          <div
            data-testid={`${testId}-gesture-orbs`}
            data-gesture-mode={orbOverlay.mode}
            className="pointer-events-none fixed inset-0 z-[9990]"
          >
            {/* Anchor indicator: tiny non-blocking dot at rest, compact pill only when an orb is captured (no connecting lines) */}
            {highlightedOrb ? (
              <div
                style={{
                  left: `${Math.min(vw - 84, Math.max(84, orbOverlay.anchorX))}px`,
                  top: `${Math.min(vh - 28, Math.max(20, orbOverlay.anchorY))}px`,
                }}
                className={`pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full border font-mono-tabular text-[9.5px] font-semibold whitespace-nowrap shadow-lg ${getStrategyAccentClasses(
                  highlightedOrb.strategy,
                  isLight,
                )}`}
              >
                {orbOverlay.mode === 'drag'
                  ? `松手选定 · ${SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === highlightedOrb.strategy)?.label}`
                  : `点击切换 · ${SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === highlightedOrb.strategy)?.label}`}
              </div>
            ) : (
              <span
                aria-hidden="true"
                style={{
                  left: `${orbOverlay.anchorX}px`,
                  top: `${orbOverlay.anchorY}px`,
                }}
                className={`pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border opacity-60 ${
                  isLight ? 'border-slate-700 bg-white' : 'border-slate-300 bg-slate-900'
                }`}
              />
            )}

            {/* 3 Edge-Flush Hemisphere Strategy Orbs on opposite border: emerge inward as half-moons when approached */}
            {field.orbs.map((orb) => {
              const meta =
                SCRUBBER_STRATEGY_OPTIONS.find((s) => s.id === orb.strategy) ??
                SCRUBBER_STRATEGY_OPTIONS[0];
              const orbCircleColor =
                orb.strategy === 'snap_tile'
                  ? orb.highlighted
                    ? 'bg-sky-500 border-white text-white shadow-[0_0_24px_rgba(56,189,248,0.85)]'
                    : isLight
                      ? 'bg-sky-600/95 border-sky-200 text-white shadow-sm'
                      : 'bg-sky-500/85 border-sky-200/80 text-slate-950 shadow-sm'
                  : orb.strategy === 'continuous_px'
                    ? orb.highlighted
                      ? 'bg-emerald-500 border-white text-white shadow-[0_0_24px_rgba(52,211,153,0.85)]'
                      : isLight
                        ? 'bg-emerald-600/95 border-emerald-200 text-white shadow-sm'
                        : 'bg-emerald-400/90 border-emerald-100/80 text-slate-950 shadow-sm'
                    : orb.highlighted
                      ? 'bg-fuchsia-500 border-white text-white shadow-[0_0_24px_rgba(232,121,249,0.85)]'
                      : isLight
                        ? 'bg-fuchsia-600/95 border-fuchsia-200 text-white shadow-sm'
                        : 'bg-fuchsia-400/90 border-fuchsia-100/80 text-slate-950 shadow-sm';

              const edgeStyle: React.CSSProperties =
                prefs.dockSide === 'top'
                  ? { left: `${orb.x}px`, bottom: 0 }
                  : prefs.dockSide === 'bottom'
                    ? { left: `${orb.x}px`, top: 0 }
                    : prefs.dockSide === 'left'
                      ? { right: 0, top: `${orb.y}px` }
                      : { left: 0, top: `${orb.y}px` };

              const wrapperClass =
                prefs.dockSide === 'top'
                  ? '-translate-x-1/2 flex-col-reverse items-center gap-1.5'
                  : prefs.dockSide === 'bottom'
                    ? '-translate-x-1/2 flex-col items-center gap-1.5'
                    : prefs.dockSide === 'left'
                      ? '-translate-y-1/2 flex-row-reverse items-center gap-1.5'
                      : '-translate-y-1/2 flex-row items-center gap-1.5';

              const hemisphereClass =
                prefs.dockSide === 'top'
                  ? 'w-16 h-9 rounded-t-full border-2 border-b-0 pt-1 origin-bottom'
                  : prefs.dockSide === 'bottom'
                    ? 'w-16 h-9 rounded-b-full border-2 border-t-0 pb-1 origin-top'
                    : prefs.dockSide === 'left'
                      ? 'w-9 h-16 rounded-l-full border-2 border-r-0 pl-1 origin-right'
                      : 'w-9 h-16 rounded-r-full border-2 border-l-0 pr-1 origin-left';

              const checkBadgePosClass =
                prefs.dockSide === 'top'
                  ? '-top-1.5 right-1.5'
                  : prefs.dockSide === 'bottom'
                    ? '-bottom-1.5 right-1.5'
                    : prefs.dockSide === 'left'
                      ? 'top-1.5 -left-1.5'
                      : 'top-1.5 -right-1.5';

              return (
                <div
                  key={orb.strategy}
                  data-testid={`${testId}-orb-${orb.strategy}`}
                  data-orb-scale={orb.scale.toFixed(2)}
                  data-orb-content-opacity={orb.contentOpacity.toFixed(2)}
                  data-orb-label-opacity={orb.labelOpacity.toFixed(2)}
                  data-orb-highlighted={orb.highlighted ? 'true' : 'false'}
                  style={edgeStyle}
                  className={`fixed flex ${wrapperClass}`}
                >
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onUpdatePrefs({ scrollStrategy: orb.strategy });
                      showStrategyToast(orb.strategy, '边缘切换→');
                      setOrbOverlay(null);
                    }}
                    style={{
                      transform: `scale(${orb.scale})`,
                      opacity: orb.highlighted ? 1 : 0.45 + 0.55 * orb.proximity,
                    }}
                    className={`${
                      orbOverlay.mode === 'menu' ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
                    } relative ${hemisphereClass} flex flex-col items-center justify-center font-mono-tabular transition-[transform,opacity] duration-75 ${orbCircleColor} ${
                      orb.isCurrent && orb.proximity > 0.25
                        ? 'ring-2 ring-amber-300 ring-offset-1 ring-offset-slate-950'
                        : ''
                    }`}
                  >
                    <span
                      style={{ opacity: orb.contentOpacity }}
                      className="flex flex-col items-center justify-center transition-opacity duration-75"
                    >
                      <span className="text-[11px] font-extrabold leading-none">{meta.short}</span>
                      {orb.strategy === 'continuous_px' && (
                        <span className="text-[7px] font-bold opacity-90 leading-none mt-0.5">
                          ±{prefs.stepPx}
                        </span>
                      )}
                    </span>
                    {orb.isCurrent && orb.contentOpacity > 0.2 && (
                      <span
                        aria-hidden="true"
                        style={{ opacity: orb.contentOpacity }}
                        className={`absolute ${checkBadgePosClass} w-3.5 h-3.5 rounded-full bg-amber-300 text-slate-950 flex items-center justify-center border border-slate-950`}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </span>
                    )}
                  </button>
                  <span
                    style={{
                      transform: `scale(${orb.highlighted ? 1.04 : 0.92})`,
                      opacity: orb.labelOpacity,
                    }}
                    className={`pointer-events-none px-1.5 py-0.5 rounded-full border font-mono-tabular text-[9px] whitespace-nowrap shadow-md transition-opacity duration-75 ${
                      orb.highlighted
                        ? getStrategyAccentClasses(orb.strategy, isLight)
                        : isLight
                          ? 'border-slate-300 bg-white/95 text-slate-800'
                          : 'border-slate-700 bg-[#080f20]/95 text-slate-200'
                    }`}
                  >
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
        </>
      );

      if (typeof document !== 'undefined') {
        return createPortal(overlayNodes, document.body);
      }
      return overlayNodes;
    }

    if (gestureToast) {
      const posClass =
        prefs.dockSide === 'right'
          ? 'right-full mr-2 top-1/2 -translate-y-1/2'
          : prefs.dockSide === 'left'
            ? 'left-full ml-2 top-1/2 -translate-y-1/2'
            : prefs.dockSide === 'bottom'
              ? 'bottom-full mb-1.5 left-1/2 -translate-x-1/2'
              : 'top-full mt-1.5 left-1/2 -translate-x-1/2';
      return (
        <div
          data-testid={`${testId}-gesture-toast`}
          className={`pointer-events-none absolute z-50 ${posClass} px-2 py-1 rounded-full border shadow-xl font-mono-tabular text-[10px] font-bold whitespace-nowrap ${getStrategyAccentClasses(
            gestureToast.strategy,
            isLight,
          )}`}
        >
          {gestureToast.text}
        </div>
      );
    }

    return null;
  };

  const renderModeOrbButton = (verticalLayout: boolean) => {
    const orbDotColor =
      prefs.scrollStrategy === 'snap_tile'
        ? 'bg-sky-300'
        : prefs.scrollStrategy === 'continuous_px'
          ? 'bg-emerald-300'
          : 'bg-fuchsia-300';
    const cueText = isVertical ? '↔切' : '↕切';
    const hintTitle = `切换滑动方式（点击呼出悬浮小球，或在滑轨上${
      isVertical ? '左右横拉' : '上下纵拉'
    }靠近小球放大选择） · 当前：${strategyMeta.label}`;

    if (verticalLayout) {
      return (
        <button
          ref={modeOrbBtnRef}
          type="button"
          tabIndex={-1}
          data-btn-raw="true"
          data-radial-ignore="true"
          data-testid={`${testId}-mode-orb-btn`}
          aria-expanded={orbOverlay?.mode === 'menu'}
          title={hintTitle}
          onClick={openModeOrbMenu}
          className={`w-full ${
            isCompactVariant
              ? 'h-[16px] border-0 border-t rounded-none px-0'
              : isFullWidthVariant
                ? 'h-6 rounded-full border px-0.5'
                : 'h-6 rounded-xs border px-0.5'
          } font-mono-tabular flex items-center justify-center gap-0.5 cursor-pointer ${getStrategyAccentClasses(
            prefs.scrollStrategy,
            isLight,
          )}`}
        >
          <span className={`w-2 h-2 rounded-full shrink-0 ${orbDotColor} ring-1 ring-white/70`} />
          {!isCompactVariant && (
            <>
              <span className="text-[8px] font-bold leading-none">{strategyMeta.short}</span>
              <MoveHorizontal className="w-2.5 h-2.5 shrink-0 opacity-90" />
            </>
          )}
        </button>
      );
    }

    return (
      <button
        ref={modeOrbBtnRef}
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={`${testId}-mode-orb-btn`}
        aria-expanded={orbOverlay?.mode === 'menu'}
        title={hintTitle}
        onClick={openModeOrbMenu}
        className={`shrink-0 ${
          isCompactVariant
            ? 'h-[14px] px-1 text-[8px] rounded-xs gap-0.5'
            : isFullWidthVariant
              ? 'h-6 px-2 text-[9.5px] rounded-full gap-1'
              : 'h-5 px-1.5 text-[9px] rounded-xs gap-1'
        } border font-mono-tabular font-semibold flex items-center cursor-pointer whitespace-nowrap ${getStrategyAccentClasses(
          prefs.scrollStrategy,
          isLight,
        )}`}
      >
        <span className={`w-2 h-2 rounded-full shrink-0 ${orbDotColor} ring-1 ring-white/70`} />
        <span>
          {isCompactVariant
            ? `${strategyMeta.short}${cueText}`
            : prefs.scrollStrategy === 'continuous_px'
              ? `±${prefs.stepPx}px`
              : strategyMeta.short}
        </span>
        {!isCompactVariant && (
          <span className="inline-flex items-center gap-0.5 text-[8px] opacity-90">
            <MoveVertical className="w-2.5 h-2.5 shrink-0" />
            <span className="hidden md:inline">拉出选球</span>
          </span>
        )}
      </button>
    );
  };

  const renderConfigPopover = () => {
    if (!configOpen) return null;
    return (
      <>
        <div
          aria-hidden="true"
          onClick={() => setConfigOpen(false)}
          className="fixed inset-0 z-40 bg-black/20"
        />
        <div
          role="dialog"
          aria-label="滑块样式、位置、滚动模式与刻度手势设置"
          data-testid={`${testId}-config-popover`}
          data-radial-ignore="true"
          className={`absolute ${popoverAlignClass} z-50 w-[min(296px,calc(100vw-68px))] max-h-[calc(100dvh-20px)] overflow-y-auto p-2 rounded-xs border shadow-2xl space-y-2 text-[11px] ${
            isLight
              ? 'border-slate-300 bg-white text-slate-900'
              : 'border-slate-700 bg-[#080d1a] text-slate-100'
          }`}
        >
          {/* 1. Dock Side 4-Way Control */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[10px]">
              <span className={isLight ? 'text-slate-600 font-medium' : 'text-slate-400 font-medium'}>
                滑块停靠位置
              </span>
              <span className="font-mono-tabular text-[10px]">
                {SCRUBBER_DOCK_OPTIONS.find((d) => d.id === prefs.dockSide)?.label}侧 · {variantMeta.label}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {SCRUBBER_DOCK_OPTIONS.map((opt) => {
                const Icon = opt.Icon;
                const active = prefs.dockSide === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`${testId}-dock-${opt.id}`}
                    title={opt.title}
                    onClick={() => onUpdatePrefs({ dockSide: opt.id })}
                    className={`h-7 px-1 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer ${
                      active
                        ? isLight
                          ? 'bg-sky-700 border-sky-800 text-white'
                          : 'bg-sky-500/25 border-sky-400 text-sky-100'
                        : subtleBtnClass
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. 4 Scrubber Visual Variants */}
          <div className={`pt-1.5 border-t space-y-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className={`text-[10px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              滑块外观样式（四款）
            </div>
            <div className="grid grid-cols-2 gap-1">
              {SCRUBBER_VARIANT_OPTIONS.map((opt) => {
                const Icon = opt.Icon;
                const active = prefs.variant === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`${testId}-variant-${opt.id}`}
                    title={opt.desc}
                    onClick={() => onUpdatePrefs({ variant: opt.id })}
                    className={`h-7 px-1.5 rounded-xs border text-[10.5px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      active
                        ? isLight
                          ? 'bg-indigo-700 border-indigo-800 text-white'
                          : 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                        : subtleBtnClass
                    }`}
                  >
                    <Icon className="w-3 h-3 shrink-0" />
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Scroll Strategy Selector (Per-Strategy Distinct Hue) */}
          <div className={`pt-1.5 border-t space-y-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className="flex items-center justify-between text-[10px]">
              <span className={isLight ? 'text-slate-600 font-medium' : 'text-slate-400 font-medium'}>
                滚动模式
              </span>
              <span className="text-slate-500">
                {isVertical ? '横拉呼出小球 · 双击重置' : '纵拉呼出小球 · 双击重置'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {SCRUBBER_STRATEGY_OPTIONS.map((opt) => {
                const active = prefs.scrollStrategy === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`${testId}-strategy-${opt.id}`}
                    title={opt.desc}
                    onClick={() => onUpdatePrefs({ scrollStrategy: opt.id })}
                    className={`h-7 px-1 rounded-xs border text-[10.5px] font-medium cursor-pointer whitespace-nowrap ${
                      active ? getStrategyAccentClasses(opt.id, isLight) : subtleBtnClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Continuous Fixed Pixel Step Control */}
          <div className={`pt-1.5 border-t space-y-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className="flex items-center justify-between gap-2 text-[10px]">
              <span className={isLight ? 'text-slate-600 font-medium' : 'text-slate-400 font-medium'}>
                连续滚动像素步长
              </span>
              <label className="inline-flex items-center gap-1 font-mono-tabular font-semibold">
                <span>±</span>
                <input
                  type="number"
                  min={MIN_SCRUBBER_STEP_PX}
                  max={MAX_SCRUBBER_STEP_PX}
                  step={8}
                  value={prefs.stepPx}
                  aria-label="输入连续像素步长"
                  data-testid={`${testId}-step-px-input`}
                  onChange={(e) => {
                    const parsed = Number(e.target.value);
                    if (Number.isFinite(parsed)) {
                      onUpdatePrefs({ stepPx: parsed });
                    }
                  }}
                  className={`w-12 h-5 px-1 rounded-xs border text-right font-mono-tabular text-[10px] ${
                    isLight
                      ? 'border-slate-300 bg-white text-slate-900'
                      : 'border-slate-700 bg-[#0b111f] text-sky-100'
                  }`}
                />
                <span>px</span>
              </label>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="减小像素步长"
                onClick={() => onUpdatePrefs({ stepPx: prefs.stepPx - 8 })}
                className={`w-6 h-6 rounded-xs border text-xs font-bold cursor-pointer ${subtleBtnClass}`}
              >
                -
              </button>
              <input
                type="range"
                min={MIN_SCRUBBER_STEP_PX}
                max={MAX_SCRUBBER_STEP_PX}
                step={8}
                value={prefs.stepPx}
                aria-label="连续滚动像素步长滑块"
                data-testid={`${testId}-step-px-range`}
                onChange={(e) => onUpdatePrefs({ stepPx: Number(e.target.value) })}
                className="flex-1 accent-emerald-500 cursor-pointer"
              />
              <button
                type="button"
                aria-label="增大像素步长"
                onClick={() => onUpdatePrefs({ stepPx: prefs.stepPx + 8 })}
                className={`w-6 h-6 rounded-xs border text-xs font-bold cursor-pointer ${subtleBtnClass}`}
              >
                +
              </button>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {PIXEL_STEP_PRESETS.map((preset) => {
                const active = prefs.stepPx === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    data-testid={`${testId}-step-preset-${preset}`}
                    onClick={() => onUpdatePrefs({ stepPx: preset })}
                    className={`h-5.5 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                      active
                        ? isLight
                          ? 'bg-emerald-700 border-emerald-800 text-white font-semibold'
                          : 'bg-emerald-500/30 border-emerald-400 text-emerald-100 font-semibold'
                        : subtleBtnClass
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Complex Indicator Layer Toggles + Gesture Mode Switch Toggle */}
          <div className={`pt-1.5 border-t space-y-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className={`text-[10px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              分级刻度图层与手势识别
            </div>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-testid={`${testId}-toggle-tile-ticks`}
                onClick={() => onUpdatePrefs({ showTileTicks: !prefs.showTileTicks })}
                className={`h-6.5 px-1.5 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  prefs.showTileTicks
                    ? isLight
                      ? 'bg-slate-900 border-slate-950 text-white'
                      : 'bg-teal-500/20 border-teal-400 text-teal-100'
                    : subtleBtnClass
                }`}
              >
                跨色相磁贴段
              </button>
              <button
                type="button"
                data-testid={`${testId}-toggle-percent-ticks`}
                onClick={() => onUpdatePrefs({ showPercentTicks: !prefs.showPercentTicks })}
                className={`h-6.5 px-1.5 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  prefs.showPercentTicks
                    ? isLight
                      ? 'bg-slate-900 border-slate-950 text-white'
                      : 'bg-teal-500/20 border-teal-400 text-teal-100'
                    : subtleBtnClass
                }`}
              >
                25/10/2.5% 刻度
              </button>
              <button
                type="button"
                data-testid={`${testId}-toggle-quarter-labels`}
                onClick={() => onUpdatePrefs({ showQuarterLabels: !prefs.showQuarterLabels })}
                className={`h-6.5 px-1.5 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  prefs.showQuarterLabels
                    ? isLight
                      ? 'bg-slate-900 border-slate-950 text-white'
                      : 'bg-teal-500/20 border-teal-400 text-teal-100'
                    : subtleBtnClass
                }`}
              >
                百分比读数标签
              </button>
              <button
                type="button"
                data-testid={`${testId}-toggle-gesture-switch`}
                onClick={() => onUpdatePrefs({ gestureModeSwitch: !prefs.gestureModeSwitch })}
                className={`h-6.5 px-1.5 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  prefs.gestureModeSwitch
                    ? isLight
                      ? 'bg-fuchsia-700 border-fuchsia-800 text-white'
                      : 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-100'
                    : subtleBtnClass
                }`}
              >
                跨轴手势切模式
              </button>
            </div>
          </div>

          {/* 5b. Pagination Jump Tracking Style */}
          <div className={`pt-1.5 border-t space-y-1 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className={`text-[10px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              分页跳变追踪模式
            </div>
            <div className="grid grid-cols-3 gap-1">
              {SCRUBBER_JUMP_TRACKING_OPTIONS.map((opt) => {
                const active = prefs.jumpTrackingMode === opt.id;
                const activeCls =
                  opt.id === 'left_anchor_slide'
                    ? isLight
                      ? 'border-amber-700 bg-amber-600 text-white'
                      : 'border-amber-400 bg-amber-500/25 text-amber-100 font-semibold'
                    : opt.id === 'seam_banner'
                      ? isLight
                        ? 'border-indigo-700 bg-indigo-600 text-white'
                        : 'border-violet-400 bg-violet-500/25 text-violet-100 font-semibold'
                      : isLight
                        ? 'border-slate-700 bg-slate-800 text-white'
                        : 'border-slate-500 bg-slate-700/60 text-slate-100 font-semibold';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`${testId}-jump-tracking-${opt.id}`}
                    title={opt.desc}
                    onClick={() => onUpdatePrefs({ jumpTrackingMode: opt.id })}
                    className={`h-6.5 px-1 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                      active ? activeCls : subtleBtnClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Instant vs Simulated Smooth (Physics) vs Native Smooth */}
          <div className={`pt-1.5 border-t space-y-1.5 ${isLight ? 'border-slate-200' : 'border-slate-800'}`}>
            <div className="flex items-center justify-between gap-2">
              <span className={`text-[10px] font-medium ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                滚动动画与滚轮积分
              </span>
              {uiScrollModeState.prefersReducedMotion && (
                <span className="font-mono-tabular text-[9px] text-amber-400">减少动态已启</span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'instant', label: '即时', title: '零动画开销，即时跳转' },
                  {
                    id: 'simulated',
                    label: '模拟平滑',
                    title: '将鼠标离散 px 滚轮输入经加速度与速度积分模拟平滑滚动',
                  },
                  { id: 'smooth', label: '原生平滑', title: '使用浏览器原生 smooth 滚动行为' },
                ] as ReadonlyArray<{ id: UiScrollMode; label: string; title: string }>
              ).map((opt) => {
                const active = uiScrollModeState.mode === opt.id;
                const activeCls =
                  opt.id === 'simulated'
                    ? isLight
                      ? 'bg-emerald-700 border-emerald-800 text-white font-semibold'
                      : 'bg-emerald-500/30 border-emerald-400 text-emerald-100 font-semibold'
                    : isLight
                      ? 'bg-sky-700 border-sky-800 text-white font-semibold'
                      : 'bg-sky-500/30 border-sky-400 text-sky-100 font-semibold';
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`${testId}-scroll-mode-${opt.id}`}
                    title={opt.title}
                    onClick={() => uiScrollModeState.setMode(opt.id)}
                    className={`h-6.5 px-1 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                      active ? activeCls : subtleBtnClass
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              data-testid={`${testId}-toggle-trackpad-bypass`}
              onClick={() =>
                uiScrollModeState.updatePhysics({
                  disableTrackpadPhysics: !uiScrollModeState.physics.disableTrackpadPhysics,
                })
              }
              title="开启后，在触控板双指滚动时自动停用鼠标加速度和速度积分，保持原生跟手不重叠惯性"
              className={`w-full h-6.5 px-2 rounded-xs border text-[10px] flex items-center justify-between gap-2 cursor-pointer ${
                uiScrollModeState.physics.disableTrackpadPhysics
                  ? isLight
                    ? 'border-emerald-700 bg-emerald-50 text-emerald-900 font-medium'
                    : 'border-emerald-400/70 bg-emerald-950/45 text-emerald-100 font-medium'
                  : subtleBtnClass
              }`}
            >
              <span>触控板停用加速度/积分</span>
              <span className="font-mono-tabular text-[9.5px]">
                {uiScrollModeState.physics.disableTrackpadPhysics ? '开' : '关'}
              </span>
            </button>

            {uiScrollModeState.mode === 'simulated' && (
              <div
                data-testid={`${testId}-simulated-physics`}
                className={`p-1.5 rounded-xs border space-y-1.5 ${
                  isLight ? 'border-emerald-300 bg-emerald-50/60' : 'border-emerald-500/35 bg-emerald-950/25'
                }`}
              >
                <div className="grid grid-cols-3 gap-1">
                  {SMOOTH_SCROLL_PHYSICS_PRESETS.map((preset) => {
                    const matched =
                      Math.abs(uiScrollModeState.physics.acceleration - preset.params.acceleration) < 2 &&
                      Math.abs(uiScrollModeState.physics.damping - preset.params.damping) < 0.5;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        title={preset.desc}
                        onClick={() => uiScrollModeState.updatePhysics(preset.params)}
                        className={`h-5.5 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap ${
                          matched
                            ? isLight
                              ? 'bg-emerald-700 border-emerald-800 text-white font-semibold'
                              : 'bg-emerald-500/35 border-emerald-300 text-emerald-100 font-semibold'
                            : subtleBtnClass
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9px] font-mono-tabular">
                    <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>加速度 (k)</span>
                    <span>{Math.round(uiScrollModeState.physics.acceleration)}</span>
                  </div>
                  <input
                    type="range"
                    min={30}
                    max={480}
                    step={5}
                    value={uiScrollModeState.physics.acceleration}
                    onChange={(e) =>
                      uiScrollModeState.updatePhysics({ acceleration: Number(e.target.value) })
                    }
                    className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9px] font-mono-tabular">
                    <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>阻尼摩擦 (c)</span>
                    <span>{uiScrollModeState.physics.damping.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={45}
                    step={0.5}
                    value={uiScrollModeState.physics.damping}
                    onChange={(e) =>
                      uiScrollModeState.updatePhysics({ damping: Number(e.target.value) })
                    }
                    className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                  />
                </label>
                <label className="block space-y-0.5">
                  <div className="flex justify-between text-[9px] font-mono-tabular">
                    <span className={isLight ? 'text-slate-600' : 'text-slate-400'}>滚轮冲量倍率</span>
                    <span>{uiScrollModeState.physics.impulseGain.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.4}
                    max={2.5}
                    step={0.05}
                    value={uiScrollModeState.physics.impulseGain}
                    onChange={(e) =>
                      uiScrollModeState.updatePhysics({ impulseGain: Number(e.target.value) })
                    }
                    className="w-full h-1.5 accent-emerald-400 cursor-pointer"
                  />
                </label>
              </div>
            )}
          </div>
        </div>
      </>
    );
  };

  /* ══════════════════════════════════════════════════════════════════════════
   * VERTICAL DOCKED RAIL (Left / Right)
   * - compact: 22px ultra-slim horizontal width while stretching full vertical height
   * - fullwidth: 44px rounded-full vertical bubble capsule where bands + fill occupy 100% width
   * - ruler: 64px precision caliper rail
   * - standard: 46px balanced rail
   * ══════════════════════════════════════════════════════════════════════════ */
  if (isVertical) {
    const verticalWidthCls = isCompactVariant
      ? 'w-[22px] sm:w-[24px] px-0 py-0.5 gap-0.5'
      : isFullWidthVariant
        ? 'w-[42px] sm:w-[46px] p-[3px] gap-1'
        : isRulerVariant
          ? 'w-[60px] sm:w-[66px] px-0.5 py-1 gap-1'
          : 'w-[44px] sm:w-[48px] px-0.5 py-1 gap-1';

    return (
      <aside
        aria-label={`纵向精密滑轨（${prefs.dockSide === 'right' ? '右侧' : '左侧'}停靠 · ${variantMeta.label}）`}
        data-testid={testId}
        data-dock={prefs.dockSide}
        data-variant={prefs.variant}
        data-strategy={prefs.scrollStrategy}
        data-step-px={prefs.stepPx}
        data-dragging={isDragging ? 'true' : 'false'}
        data-radial-ignore="true"
        className={`relative shrink-0 ${
          configOpen || isDragging || hoverFrac !== null || Boolean(orbOverlay) || gestureToast
            ? 'z-50'
            : 'z-30'
        } ${verticalWidthCls} flex flex-col items-center justify-between select-none ${
          prefs.dockSide === 'right' ? 'border-l' : 'border-r'
        } ${surfaceClass}`}
      >
        {/* Top cluster: Config popover trigger + Prev (Up) button */}
        <div
          className={`relative flex flex-col items-center shrink-0 w-full ${
            isCompactVariant ? 'gap-[1px]' : 'gap-1'
          }`}
        >
          <button
            ref={configBtnRef}
            type="button"
            data-testid={`${testId}-config-btn`}
            aria-expanded={configOpen}
            title={`滑块设置 · ${variantMeta.label} · ${strategyMeta.label}`}
            onClick={() => setConfigOpen((v) => !v)}
            className={`w-full ${
              isCompactVariant
                ? 'h-[17px] border-0 border-b rounded-none'
                : isFullWidthVariant
                  ? 'h-6 rounded-full border'
                  : 'h-6 rounded-xs border'
            } flex items-center justify-center cursor-pointer ${
              configOpen
                ? isLight
                  ? 'bg-indigo-700 border-indigo-800 text-white'
                  : 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
                : subtleBtnClass
            }`}
          >
            <SlidersHorizontal className={isCompactVariant ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid={`${testId}-prev`}
            disabled={atStart}
            aria-label={
              prefs.scrollStrategy === 'continuous_px'
                ? `向上滚动 ${prefs.stepPx}px`
                : '上一项'
            }
            onClick={() => bridge.stepPage(-1)}
            className={`w-full ${
              isCompactVariant
                ? 'h-[15px] border-0 border-b rounded-none'
                : isFullWidthVariant
                  ? 'h-6 rounded-full border'
                  : 'h-6 rounded-xs border'
            } flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${subtleBtnClass}`}
          >
            <ChevronUp className={isCompactVariant ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          </button>

          {renderConfigPopover()}
        </div>

        {/* Center Full-Height Track */}
        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-orientation="vertical"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={progressPct}
          aria-valuetext={`${progressPct}% · 磁贴 ${activeIdx + 1}/${totalCount} · ${strategyMeta.label} · ${variantMeta.label}`}
          data-testid={`${testId}-track`}
          onPointerDown={handleTrackPointerDown}
          onPointerMove={handleTrackPointerMove}
          onPointerLeave={() => setHoverFrac(null)}
          onDoubleClick={handleTrackDoubleClick}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'PageUp') {
              e.preventDefault();
              bridge.stepPage(-1);
            } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
              e.preventDefault();
              bridge.stepPage(1);
            } else if (e.key === 'Home') {
              e.preventDefault();
              bridge.scrubToFraction(0);
            } else if (e.key === 'End') {
              e.preventDefault();
              bridge.scrubToFraction(1);
            }
          }}
          style={{ touchAction: 'none' }}
          className={`relative flex-1 min-h-[110px] w-full flex justify-center cursor-ns-resize ${
            isCompactVariant || isFullWidthVariant ? 'py-0' : 'py-0.5'
          }`}
        >
          {renderGestureHud()}

          {/* Central Rail Body: fullwidth = 100% edge-to-edge rounded-full bubble housing! */}
          <div
            className={`relative h-full ${
              isFullWidthVariant
                ? `w-full rounded-full overflow-hidden border ${
                    isLight ? 'bg-slate-200 border-slate-400/80 shadow-inner' : 'bg-[#091224] border-slate-600/80 shadow-inner'
                  }`
                : isCompactVariant
                  ? `w-[10px] rounded-full overflow-visible ${
                      isLight ? 'bg-slate-200/90 border border-slate-300' : 'bg-slate-900/95 border border-slate-700'
                    }`
                  : isRulerVariant
                    ? `w-[14px] rounded-xs overflow-visible ${
                        isLight ? 'bg-slate-200/85 border border-slate-300' : 'bg-slate-900/95 border border-slate-800'
                      }`
                    : `w-[8px] rounded-xs overflow-visible ${
                        isLight ? 'bg-slate-200/85 border border-slate-300' : 'bg-slate-900/95 border border-slate-800'
                      }`
            }`}
          >
            {/* Lane A: Non-Adjacent Hue-Rotated Tile/Section Range Bands */}
            {prefs.showTileTicks &&
              ruler.tileMarkers.map((m) => {
                const pal = HUE_BAND_PALETTE[m.bandColorSlot];
                return (
                  <React.Fragment key={`vband-${m.id}`}>
                    <div
                      data-testid={`${testId}-band-${m.indexNum}`}
                      data-hue-slot={m.bandColorSlot}
                      data-overlap={m.overlapsViewport ? 'true' : 'false'}
                      style={{
                        top: `${m.bandStartFraction * 100}%`,
                        height: `${Math.max(1.5, (m.bandEndFraction - m.bandStartFraction) * 100)}%`,
                      }}
                      className={`pointer-events-none absolute ${
                        isFullWidthVariant ? 'inset-x-0 border-b' : 'inset-x-[0.5px] border-b'
                      } ${
                        isFullWidthVariant
                          ? m.active
                            ? isLight
                              ? pal.lightFullFillActive
                              : pal.darkFullFillActive
                            : isLight
                              ? pal.lightFullFill
                              : pal.darkFullFill
                          : m.active
                            ? isLight
                              ? pal.lightActive
                              : pal.darkActive
                            : isLight
                              ? pal.lightBase
                              : pal.darkBase
                      }`}
                    />
                    {m.overlapsViewport && !isFullWidthVariant && (
                      <div
                        aria-hidden="true"
                        style={{
                          top: `${m.overlapStartFraction * 100}%`,
                          height: `${Math.max(1.5, (m.overlapEndFraction - m.overlapStartFraction) * 100)}%`,
                        }}
                        className={`pointer-events-none absolute inset-x-0 ${
                          isLight ? pal.lightOverlap : pal.darkOverlap
                        }`}
                      />
                    )}
                  </React.Fragment>
                );
              })}

            {/* Fullwidth Bubble Progress Fill Capsule spanning full inner width! */}
            {isFullWidthVariant && (
              <div
                aria-hidden="true"
                style={{ height: `${ruler.progress * 100}%` }}
                className={`pointer-events-none absolute inset-x-0 top-0 rounded-b-full ${
                  isLight
                    ? 'bg-gradient-to-b from-slate-900/20 via-sky-600/30 to-sky-700/45 border-b-2 border-slate-950/60'
                    : 'bg-gradient-to-b from-white/15 via-sky-400/25 to-cyan-300/40 border-b-2 border-white/75'
                }`}
              />
            )}

            {/* Lane B: Viewport Visible Extent Frame (Dedicated Teal/Cyan Channel) */}
            <div
              data-testid={`${testId}-viewport-band`}
              style={{
                top: `${ruler.viewportStartFraction * 100}%`,
                height: `${ruler.viewportSpanFraction * 100}%`,
              }}
              className={`pointer-events-none absolute ${
                isFullWidthVariant
                  ? `inset-x-[1px] rounded-full border-[2px] ${
                      isLight ? 'border-teal-700 bg-teal-500/12' : 'border-cyan-300 bg-cyan-300/12'
                    }`
                  : `-inset-x-[2px] rounded-xs border-[1.5px] ${
                      isLight ? 'border-teal-700 bg-teal-500/10' : 'border-cyan-300 bg-cyan-400/10'
                    }`
              }`}
            />

            {/* Lane D: Directional Jump-Cue Span along Outer Edge (Indigo/Violet, seam_banner mode only) */}
            {visibleJumpCue && !isDragging && (
              <div
                data-testid={`${testId}-jump-span`}
                style={{
                  top: `${visibleJumpCue.spanStartFraction * 100}%`,
                  height: `${Math.max(2, (visibleJumpCue.spanEndFraction - visibleJumpCue.spanStartFraction) * 100)}%`,
                }}
                className={`pointer-events-none absolute w-[2.5px] ${
                  prefs.dockSide === 'right' ? 'left-0' : 'right-0'
                } ${isLight ? 'bg-indigo-600' : 'bg-violet-400'}`}
              />
            )}
          </div>

          {/* Lane C: 3-Tier Physical Slate Ruler Ticks */}
          {prefs.showPercentTicks &&
            visibleTicks.map((tick) => {
              const isNearCurrent = Math.abs(ruler.progress - tick.fraction) <= 0.025;
              if (tick.tier !== 'major') {
                const isMed = tick.tier === 'medium';
                return (
                  <div
                    key={`vt-${tick.percent}`}
                    data-testid={isMed ? `${testId}-medium-${tick.percent}` : undefined}
                    data-tick-tier={tick.tier}
                    aria-hidden="true"
                    style={{ top: `${tick.fraction * 100}%` }}
                    className="pointer-events-none absolute inset-x-0 -translate-y-1/2 flex items-center"
                  >
                    <span
                      className={`absolute ${
                        prefs.dockSide === 'right' ? 'right-[2px]' : 'left-[2px]'
                      } ${
                        isMed
                          ? `w-[7px] h-[1px] ${isLight ? 'bg-slate-700/85' : 'bg-slate-300/80'}`
                          : `w-[4px] h-px ${isLight ? 'bg-slate-500/75' : 'bg-slate-500/75'}`
                      }`}
                    />
                  </div>
                );
              }
              return (
                <button
                  key={`vmaj-${tick.percent}`}
                  type="button"
                  tabIndex={-1}
                  data-radial-ignore="true"
                  data-testid={`${testId}-quarter-${tick.percent}`}
                  data-tick-tier="major"
                  title={`直达 ${tick.percent}% 位置`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    bridge.scrubToFraction(tick.fraction);
                  }}
                  style={{ top: `${tick.fraction * 100}%` }}
                  className={`absolute -translate-y-1/2 cursor-pointer flex items-center z-10 px-0.5 py-1 group ${
                    prefs.dockSide === 'right' ? 'right-0 justify-end' : 'left-0 justify-start'
                  }`}
                >
                  <span
                    className={`block ${
                      isCompactVariant ? 'w-[6px]' : isRulerVariant ? 'w-[12px]' : 'w-[9px]'
                    } h-[1.5px] ${
                      isNearCurrent
                        ? isLight
                          ? 'bg-slate-950'
                          : 'bg-white'
                        : isLight
                          ? 'bg-slate-700 group-hover:bg-teal-700'
                          : 'bg-slate-300 group-hover:bg-cyan-300'
                    }`}
                  />
                  {prefs.showQuarterLabels && !isCompactVariant && tick.percent > 0 && tick.percent < 100 && (
                    <span
                      className={`pointer-events-none absolute font-mono-tabular text-[7.5px] leading-none ${
                        prefs.dockSide === 'right' ? 'right-[2px] -mt-[11px]' : 'left-[2px] -mt-[11px]'
                      } ${
                        isNearCurrent
                          ? isLight
                            ? 'text-slate-950 font-bold'
                            : 'text-white font-bold'
                          : isLight
                            ? 'text-slate-800 group-hover:text-teal-800'
                            : 'text-slate-200 group-hover:text-cyan-200'
                      }`}
                    >
                      {tick.percent}
                    </span>
                  )}
                </button>
              );
            })}

          {/* Clickable Non-Adjacent Colored Tile Position Markers */}
          {prefs.showTileTicks &&
            !isCompactVariant &&
            ruler.tileMarkers.map((m) => {
              const pal = HUE_BAND_PALETTE[m.bandColorSlot];
              return (
                <button
                  key={m.id}
                  type="button"
                  tabIndex={-1}
                  data-radial-ignore="true"
                  data-testid={`${testId}-tile-${m.indexNum}`}
                  data-hue-slot={m.bandColorSlot}
                  data-overlap={m.overlapsViewport ? 'true' : 'false'}
                  title={`直达 ${m.indexNum}·${m.shortLabel}${m.overlapsViewport ? ` · 视口交集 ${Math.round(m.overlapRatio * 100)}%` : ''}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    bridge.goToPage(m.index);
                  }}
                  style={{ top: `${Math.min(96, Math.max(4, m.fraction * 100))}%` }}
                  className={`absolute -translate-y-1/2 z-10 font-mono-tabular text-[7.5px] px-0.5 leading-none py-[1px] rounded-full border whitespace-nowrap cursor-pointer ${
                    isFullWidthVariant
                      ? 'left-1/2 -translate-x-1/2'
                      : prefs.dockSide === 'right'
                        ? 'left-[1px]'
                        : 'right-[1px]'
                  } ${
                    m.active
                      ? isLight
                        ? pal.lightChipActive
                        : pal.darkChipActive
                      : isLight
                        ? pal.lightChip
                        : pal.darkChip
                  }`}
                >
                  {m.indexNum}
                </button>
              );
            })}

          {/* Origin Anchor Marker (Indigo/Violet JumpCue Channel, seam_banner mode only) */}
          {visibleJumpCue && !isDragging && (
            <span
              aria-hidden="true"
              style={{ top: `${visibleJumpCue.fromFraction * 100}%` }}
              className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-3 h-1.5 border ${
                isLight ? 'border-indigo-700 bg-white' : 'border-violet-300 bg-slate-950'
              }`}
            />
          )}

          {/* Hover Precision Crosshair */}
          {hoverFrac !== null && !isDragging && !orbOverlay && (
            <div
              aria-hidden="true"
              style={{ top: `${hoverFrac * 100}%` }}
              className={`pointer-events-none absolute inset-x-0 h-px -translate-y-1/2 ${
                isLight ? 'bg-slate-900/70' : 'bg-white/75'
              }`}
            >
              <span
                className={`absolute top-1/2 -translate-y-1/2 px-1 py-0.5 rounded-xs border font-mono-tabular text-[9px] whitespace-nowrap shadow-md ${
                  prefs.dockSide === 'right' ? 'right-full mr-1.5' : 'left-full ml-1.5'
                } ${
                  isLight
                    ? 'border-slate-500 bg-white text-slate-950'
                    : 'border-slate-400 bg-[#060d1c] text-white'
                }`}
              >
                {Math.round(hoverFrac * 100)}% · 0{(hoverTileIdx ?? 0) + 1}
                {rawMaxScroll > 4 && hoverPx !== null ? ` · ${hoverPx}px` : ''}
                {prefs.gestureModeSwitch ? ' · ↔横拉小球切模式' : ''}
              </span>
            </div>
          )}

          {/* Lane E: Continuous Caliper / Bubble Thumb (zero transition lag during drag) */}
          <span
            aria-hidden="true"
            style={{ top: `${ruler.progress * 100}%` }}
            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 -translate-y-1/2 shadow-sm ${
              isFullWidthVariant
                ? `w-[calc(100%-4px)] ${isDragging ? 'h-3.5' : 'h-3'} rounded-full border-2 ${
                    isDragging
                      ? isLight
                        ? 'border-white bg-orange-600'
                        : 'border-slate-950 bg-amber-300'
                      : isLight
                        ? 'border-orange-500 bg-slate-950'
                        : 'border-amber-400 bg-white'
                  }`
                : isCompactVariant
                  ? `w-[16px] h-[7px] rounded-full border ${
                      isDragging
                        ? isLight
                          ? 'border-white bg-orange-600'
                          : 'border-slate-950 bg-amber-300'
                        : isLight
                          ? 'border-orange-500 bg-slate-950'
                          : 'border-amber-400 bg-white'
                    }`
                  : `rounded-xs border ${
                      isDragging
                        ? isLight
                          ? 'w-5 h-2.5 border-white bg-orange-600'
                          : 'w-5 h-2.5 border-slate-950 bg-amber-300'
                        : isLight
                          ? 'w-4 h-2 border-orange-500 bg-slate-950'
                          : 'w-4 h-2 border-amber-400 bg-white'
                    }`
            }`}
          >
            {prefs.gestureModeSwitch && !isCompactVariant && (
              <>
                <span className={`absolute -left-[3px] top-1/2 -translate-y-1/2 w-[2px] h-[3px] rounded-full ${isLight ? 'bg-sky-700' : 'bg-cyan-300'}`} />
                <span className={`absolute -right-[3px] top-1/2 -translate-y-1/2 w-[2px] h-[3px] rounded-full ${isLight ? 'bg-sky-700' : 'bg-cyan-300'}`} />
              </>
            )}
          </span>
        </div>

        {/* Bottom cluster: Next (Down) button + compact fused readout */}
        <div
          className={`flex flex-col items-center shrink-0 w-full ${
            isCompactVariant ? 'gap-[1px]' : 'gap-0.5'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid={`${testId}-next`}
            disabled={atEnd}
            aria-label={
              prefs.scrollStrategy === 'continuous_px'
                ? `向下滚动 ${prefs.stepPx}px`
                : '下一项'
            }
            onClick={() => bridge.stepPage(1)}
            className={`w-full ${
              isCompactVariant
                ? 'h-[15px] border-0 border-t rounded-none'
                : isFullWidthVariant
                  ? 'h-6 rounded-full border'
                  : 'h-6 rounded-xs border'
            } flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${subtleBtnClass}`}
          >
            <ChevronDown className={isCompactVariant ? 'w-3 h-3' : 'w-3.5 h-3.5'} />
          </button>

          {renderModeOrbButton(true)}

          <div
            data-testid={`${testId}-readout`}
            className={`w-full ${
              isCompactVariant
                ? 'rounded-none py-[1px] border-0 border-t'
                : isFullWidthVariant
                  ? 'rounded-full py-0.5 border'
                  : 'rounded-xs py-0.5 border'
            } text-center font-mono-tabular tabular-nums leading-tight ${
              visibleJumpCue
                ? isLight
                  ? 'border-indigo-700 bg-indigo-50 text-indigo-950 font-semibold'
                  : 'border-violet-400 bg-violet-950/75 text-violet-100 font-semibold'
                : isLight
                  ? 'border-slate-300 bg-slate-50 text-slate-900'
                  : 'border-slate-700 bg-[#0b111f] text-slate-100'
            }`}
          >
            {!isCompactVariant && (
              <div className="text-[8.5px] font-bold">
                {visibleJumpCue ? visibleJumpCue.label : `${activeIdx + 1}/${totalCount}`}
              </div>
            )}
            <div className={isCompactVariant ? 'text-[7px] font-bold' : 'text-[8px] font-bold'}>
              {progressPct}%
            </div>
            {!isCompactVariant && (
              <div className="text-[7px] opacity-85">
                {prefs.scrollStrategy === 'continuous_px' ? `±${prefs.stepPx}` : strategyMeta.short}
              </div>
            )}
          </div>
        </div>
      </aside>
    );
  }

  /* ══════════════════════════════════════════════════════════════════════════
   * HORIZONTAL DOCKED BAR (Top / Bottom)
   * - compact: flex-1 w-full h-[18px] — utilizes ALL horizontal width while staying ultra-slim vertically!
   * - standard: flex-1 w-full h-7
   * - fullwidth: w-full h-[36px] rounded-full full-bleed bubble slider (fill occupies 100% height edge-to-edge)
   * - ruler: w-full h-[42px] full-width expanded caliper bar
   * IMPORTANT: ZERO position/size jump during dragging so pointer coordinates stay locked 1:1.
   * ══════════════════════════════════════════════════════════════════════════ */
  const horizContainerClass = isCompactVariant
    ? 'flex-1 w-full min-w-[90px] h-[18px] px-0.5 gap-0.5 rounded-xs border'
    : isFullWidthVariant
      ? 'flex-1 w-full h-[36px] p-[3px] gap-1 rounded-full border'
      : isRulerVariant
        ? 'flex-1 w-full min-w-[160px] h-[42px] px-1 gap-1 rounded-xs border'
        : `flex-1 w-full ${compact ? 'min-w-[88px]' : 'min-w-[116px]'} h-7 px-0.5 gap-0.5 rounded-xs border`;

  return (
    <div
      data-testid={testId}
      data-dock={prefs.dockSide}
      data-variant={prefs.variant}
      data-strategy={prefs.scrollStrategy}
      data-step-px={prefs.stepPx}
      data-dragging={isDragging ? 'true' : 'false'}
      data-page={`${activeIdx + 1}/${totalCount}`}
      data-progress={progressPct}
      data-radial-ignore="true"
      className={`relative ${
        configOpen || isDragging || Boolean(orbOverlay) || gestureToast ? 'z-50' : ''
      } flex items-center select-none ${horizContainerClass} ${surfaceClass} ${className}`}
    >
      {/* Prev */}
      <button
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={`${testId}-prev`}
        disabled={atStart}
        aria-label={
          prefs.scrollStrategy === 'continuous_px'
            ? `向上滚动 ${prefs.stepPx}px`
            : '上一项'
        }
        onClick={() => bridge.stepPage(-1)}
        className={`shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
          isCompactVariant
            ? 'w-3.5 h-[14px] rounded-xs'
            : isFullWidthVariant
              ? 'w-7 h-7 rounded-full border'
              : 'w-5 h-6 rounded-xs'
        } ${
          isFullWidthVariant
            ? subtleBtnClass
            : isLight
              ? 'hover:bg-slate-200 text-slate-800'
              : 'hover:bg-slate-800 text-slate-200'
        }`}
      >
        <ChevronLeft className={isFullWidthVariant ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
      </button>

      {/* Precision Horizontal Track */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-orientation="horizontal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progressPct}
        aria-valuetext={`${progressPct}% · 磁贴 ${activeIdx + 1}/${totalCount} · ${strategyMeta.label} · ${variantMeta.label}`}
        data-testid={`${testId}-track`}
        data-radial-ignore="true"
        onPointerDown={handleTrackPointerDown}
        onPointerMove={handleTrackPointerMove}
        onPointerLeave={() => setHoverFrac(null)}
        onDoubleClick={handleTrackDoubleClick}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft' || e.key === 'ArrowUp' || e.key === 'PageUp') {
            e.preventDefault();
            bridge.stepPage(-1);
          } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown' || e.key === 'PageDown') {
            e.preventDefault();
            bridge.stepPage(1);
          } else if (e.key === 'Home') {
            e.preventDefault();
            bridge.scrubToFraction(0);
          } else if (e.key === 'End') {
            e.preventDefault();
            bridge.scrubToFraction(1);
          }
        }}
        style={{ touchAction: 'none' }}
        className={`relative flex-1 ${
          isCompactVariant ? 'min-w-[48px] h-[14px]' : isFullWidthVariant ? 'min-w-[80px] h-full' : 'min-w-[54px] h-full'
        } flex items-center cursor-ew-resize`}
      >
        {renderGestureHud()}

        {/* Rail Body: fullwidth = 100%-height full-fill bubble bar! */}
        <div
          className={`relative w-full overflow-hidden ${
            isFullWidthVariant
              ? `h-full rounded-full border ${
                  isLight
                    ? 'bg-slate-200/95 border-slate-400/80 shadow-inner'
                    : 'bg-[#091224] border-slate-600/80 shadow-inner'
                }`
              : isCompactVariant
                ? `h-[8px] rounded-full ${
                    isLight ? 'bg-slate-200/95 border border-slate-300' : 'bg-slate-900/95 border border-slate-700'
                  }`
                : isRulerVariant
                  ? `h-[11px] rounded-xs ${
                      isLight ? 'bg-slate-200/90 border border-slate-300' : 'bg-slate-900/95 border border-slate-800'
                    }`
                  : `h-[7px] rounded-xs ${
                      isLight ? 'bg-slate-200/90 border border-slate-300/80' : 'bg-slate-900/95 border border-slate-800'
                    }`
          }`}
        >
          {/* Lane A: Proportional Non-Adjacent Multi-Hue Bands */}
          {prefs.showTileTicks &&
            ruler.tileMarkers.map((m) => {
              const pal = HUE_BAND_PALETTE[m.bandColorSlot];
              return (
                <React.Fragment key={`hband-${m.id}`}>
                  <div
                    data-testid={`${testId}-band-${m.indexNum}`}
                    data-hue-slot={m.bandColorSlot}
                    data-overlap={m.overlapsViewport ? 'true' : 'false'}
                    style={{
                      left: `${m.bandStartFraction * 100}%`,
                      width: `${Math.max(1.5, (m.bandEndFraction - m.bandStartFraction) * 100)}%`,
                    }}
                    className={`pointer-events-none absolute ${
                      isFullWidthVariant ? 'inset-y-0 border-r' : 'inset-y-[0.5px] border-r'
                    } ${
                      isFullWidthVariant
                        ? m.active
                          ? isLight
                            ? pal.lightFullFillActive
                            : pal.darkFullFillActive
                          : isLight
                            ? pal.lightFullFill
                            : pal.darkFullFill
                        : m.active
                          ? isLight
                            ? pal.lightActive
                            : pal.darkActive
                          : isLight
                            ? pal.lightBase
                            : pal.darkBase
                    }`}
                  />
                  {m.overlapsViewport && !isFullWidthVariant && (
                    <div
                      aria-hidden="true"
                      style={{
                        left: `${m.overlapStartFraction * 100}%`,
                        width: `${Math.max(1.5, (m.overlapEndFraction - m.overlapStartFraction) * 100)}%`,
                      }}
                      className={`pointer-events-none absolute inset-y-0 ${
                        isLight ? pal.lightOverlap : pal.darkOverlap
                      }`}
                    />
                  )}
                </React.Fragment>
              );
            })}

          {/* Fullwidth Bubble Progress Fill Capsule sweeping full height 0% -> progress */}
          {isFullWidthVariant && (
            <div
              aria-hidden="true"
              style={{ width: `${ruler.progress * 100}%` }}
              className={`pointer-events-none absolute inset-y-0 left-0 rounded-r-full ${
                isLight
                  ? 'bg-gradient-to-r from-slate-900/18 via-sky-600/28 to-sky-700/42 border-r-2 border-slate-950/60'
                  : 'bg-gradient-to-r from-white/12 via-sky-400/24 to-cyan-300/38 border-r-2 border-white/75'
              }`}
            />
          )}

          {/* Lane B: Transparent Teal/Cyan Viewport Lens Frame */}
          <div
            data-testid={`${testId}-viewport-band`}
            style={{
              left: `${ruler.viewportStartFraction * 100}%`,
              width: `${ruler.viewportSpanFraction * 100}%`,
            }}
            className={`pointer-events-none absolute ${
              isFullWidthVariant
                ? `inset-y-[1px] rounded-full border-[2px] ${
                    isLight ? 'border-teal-700 bg-teal-500/10' : 'border-cyan-300 bg-cyan-300/10'
                  }`
                : `inset-y-0 border-x-[1.5px] border-y ${
                    isLight ? 'border-teal-700 bg-teal-500/10' : 'border-cyan-300 bg-cyan-400/10'
                  }`
            }`}
          />

          {/* Lane D: Directional Jump-Cue Span along top edge (seam_banner mode only) */}
          {visibleJumpCue && !isDragging && (
            <div
              data-testid={`${testId}-jump-span`}
              style={{
                left: `${visibleJumpCue.spanStartFraction * 100}%`,
                width: `${Math.max(2, (visibleJumpCue.spanEndFraction - visibleJumpCue.spanStartFraction) * 100)}%`,
              }}
              className={`pointer-events-none absolute top-0 h-[3px] ${
                isLight ? 'bg-indigo-600' : 'bg-violet-400'
              }`}
            />
          )}
        </div>

        {/* Lane C: Top Neutral 3-Tier Ruler Scale (etched on rim in fullwidth/compact, above track in standard/ruler) */}
        {prefs.showPercentTicks && (
          <div
            className={`pointer-events-none absolute inset-x-0 ${
              isCompactVariant ? 'top-[1px] h-[6px]' : isFullWidthVariant ? 'top-[1px] h-[13px]' : 'top-0 h-[13px]'
            }`}
          >
            {visibleTicks.map((tick) => {
              const isNear = Math.abs(ruler.progress - tick.fraction) <= 0.025;
              if (tick.tier !== 'major') {
                const isMed = tick.tier === 'medium';
                return (
                  <span
                    key={`ht-${tick.percent}`}
                    data-testid={isMed ? `${testId}-medium-${tick.percent}` : undefined}
                    data-tick-tier={tick.tier}
                    aria-hidden="true"
                    style={{ left: `${tick.fraction * 100}%` }}
                    className={`absolute top-0 -translate-x-1/2 ${
                      isMed
                        ? `w-px ${isRulerVariant || isFullWidthVariant ? 'h-[5px]' : 'h-[3.5px]'} ${
                            isLight ? 'bg-slate-700/80' : 'bg-slate-300/75'
                          }`
                        : `w-px ${isCompactVariant ? 'h-[2px]' : 'h-[2.5px]'} ${
                            isLight ? 'bg-slate-500/75' : 'bg-slate-500/70'
                          }`
                    }`}
                  />
                );
              }
              return (
                <button
                  key={`hmaj-${tick.percent}`}
                  type="button"
                  tabIndex={-1}
                  data-radial-ignore="true"
                  data-testid={`${testId}-quarter-${tick.percent}`}
                  data-tick-tier="major"
                  title={`直达 ${tick.percent}% 位置`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    bridge.scrubToFraction(tick.fraction);
                  }}
                  style={{ left: `${Math.min(98, Math.max(2, tick.fraction * 100))}%` }}
                  className={`pointer-events-auto absolute top-0 -translate-x-1/2 ${
                    isCompactVariant ? 'h-[8px]' : 'h-[13px]'
                  } px-1 flex flex-col items-center cursor-pointer z-10 group`}
                >
                  <span
                    className={`w-[1.5px] ${
                      isCompactVariant ? 'h-[4px]' : isRulerVariant || isFullWidthVariant ? 'h-[5px]' : 'h-[4.5px]'
                    } ${
                      isNear
                        ? isLight
                          ? 'bg-slate-950'
                          : 'bg-white'
                        : isLight
                          ? 'bg-slate-800 group-hover:bg-teal-700'
                          : 'bg-slate-200 group-hover:bg-cyan-300'
                    }`}
                  />
                  {prefs.showQuarterLabels &&
                    !isCompactVariant &&
                    (tick.percent === 25 || tick.percent === 50 || tick.percent === 75) && (
                      <span
                        className={`hidden sm:inline-block font-mono-tabular text-[7px] leading-[7px] mt-[1px] px-0.5 whitespace-nowrap ${
                          isNear
                            ? isLight
                              ? 'text-slate-950 font-bold'
                              : 'text-white font-bold'
                            : isLight
                              ? 'text-slate-800 group-hover:text-teal-800'
                              : 'text-slate-200 group-hover:text-cyan-200'
                        }`}
                      >
                        {tick.percent}%
                      </span>
                    )}
                </button>
              );
            })}
          </div>
        )}

        {/* Bottom Clickable Colored Tile Position Markers */}
        {prefs.showTileTicks &&
          !isCompactVariant &&
          ruler.tileMarkers.map((m) => {
            const pal = HUE_BAND_PALETTE[m.bandColorSlot];
            return (
              <React.Fragment key={m.id}>
                <span
                  aria-hidden="true"
                  style={{ left: `${m.fraction * 100}%` }}
                  className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 ${
                    isFullWidthVariant
                      ? m.active
                        ? isLight
                          ? 'w-[2px] h-[calc(100%-6px)] bg-slate-950/60'
                          : 'w-[2px] h-[calc(100%-6px)] bg-white/60'
                        : 'w-px h-[60%] bg-slate-500/35'
                      : m.active
                        ? isLight
                          ? 'w-[2.5px] h-[11px] bg-slate-950'
                          : 'w-[2.5px] h-[11px] bg-white'
                        : m.isOrigin
                          ? isLight
                            ? 'w-[2px] h-[9px] bg-indigo-600'
                            : 'w-[2px] h-[9px] bg-violet-300'
                          : isLight
                            ? 'w-px h-[7px] bg-slate-600/75'
                            : 'w-px h-[7px] bg-slate-400/65'
                  }`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  data-radial-ignore="true"
                  data-testid={`${testId}-tile-${m.indexNum}`}
                  data-hue-slot={m.bandColorSlot}
                  data-overlap={m.overlapsViewport ? 'true' : 'false'}
                  title={`直达 ${m.indexNum}·${m.shortLabel}${m.overlapsViewport ? ` · 视口交集 ${Math.round(m.overlapRatio * 100)}%` : ''}`}
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation();
                    bridge.goToPage(m.index);
                  }}
                  style={{ left: `${Math.min(97, Math.max(3, m.fraction * 100))}%` }}
                  className={`pointer-events-auto absolute ${
                    isFullWidthVariant ? 'bottom-[1.5px] rounded-full' : 'bottom-[0.5px] rounded-[2px]'
                  } -translate-x-1/2 z-10 font-mono-tabular text-[7px] leading-none px-1 py-[1px] border whitespace-nowrap cursor-pointer ${
                    m.active
                      ? isLight
                        ? pal.lightChipActive
                        : pal.darkChipActive
                      : isLight
                        ? pal.lightChip
                        : pal.darkChip
                  }`}
                >
                  {m.indexNum}
                </button>
              </React.Fragment>
            );
          })}

        {/* Origin Anchor Marker (seam_banner mode only) */}
        {visibleJumpCue && !isDragging && (
          <span
            aria-hidden="true"
            style={{ left: `${visibleJumpCue.fromFraction * 100}%` }}
            className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-3 border ${
              isLight ? 'border-indigo-700 bg-white' : 'border-violet-300 bg-slate-950'
            }`}
          />
        )}

        {/* Hover Crosshair Preview */}
        {hoverFrac !== null && !isDragging && !orbOverlay && (
          <div
            aria-hidden="true"
            style={{ left: `${hoverFrac * 100}%` }}
            className={`pointer-events-none absolute inset-y-0 w-px -translate-x-1/2 ${
              isLight ? 'bg-slate-900/75' : 'bg-white/80'
            }`}
          >
            <span
              className={`absolute left-1/2 -translate-x-1/2 px-1 py-0.5 rounded-xs border font-mono-tabular text-[9px] whitespace-nowrap shadow-md ${
                prefs.dockSide === 'bottom' ? 'bottom-full mb-1' : 'top-full mt-1'
              } ${
                isLight
                  ? 'border-slate-500 bg-white text-slate-950'
                  : 'border-slate-400 bg-[#060d1c] text-white'
              }`}
            >
              {Math.round(hoverFrac * 100)}% · 0{(hoverTileIdx ?? 0) + 1}
              {rawMaxScroll > 4 && hoverPx !== null ? ` · ${hoverPx}px` : ''}
              {prefs.gestureModeSwitch ? ' · ↕纵拉小球切模式' : ''}
            </span>
          </div>
        )}

        {/* Lane E: Continuous High-Contrast Bubble / Caliper Thumb (no CSS transition lag) */}
        <span
          aria-hidden="true"
          style={{ left: `${ruler.progress * 100}%` }}
          className={`pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 shadow-sm ${
            isFullWidthVariant
              ? `h-[calc(100%-4px)] ${isDragging ? 'w-4' : 'w-3.5'} rounded-full border-2 ${
                  isDragging
                    ? isLight
                      ? 'border-white bg-orange-600'
                      : 'border-slate-950 bg-amber-300'
                    : isLight
                      ? 'border-orange-500 bg-slate-950'
                      : 'border-amber-400 bg-white'
                }`
              : isCompactVariant
                ? `w-[7px] h-[13px] rounded-full border ${
                    isDragging
                      ? isLight
                        ? 'border-white bg-orange-600'
                        : 'border-slate-950 bg-amber-300'
                      : isLight
                        ? 'border-orange-500 bg-slate-950'
                        : 'border-amber-400 bg-white'
                  }`
                : `rounded-xs border ${
                    isDragging
                      ? isLight
                        ? 'w-3 h-4 border-white bg-orange-600'
                        : 'w-3 h-4 border-slate-950 bg-amber-300'
                      : isLight
                        ? 'w-2 h-3 border-orange-500 bg-slate-950'
                        : 'w-2 h-3 border-amber-400 bg-white'
                  }`
          }`}
        >
          {prefs.gestureModeSwitch && !isCompactVariant && (
            <>
              <span className={`absolute -top-[3px] left-1/2 -translate-x-1/2 w-[3px] h-[2px] rounded-full ${isLight ? 'bg-sky-700' : 'bg-cyan-300'}`} />
              <span className={`absolute -bottom-[3px] left-1/2 -translate-x-1/2 w-[3px] h-[2px] rounded-full ${isLight ? 'bg-sky-700' : 'bg-cyan-300'}`} />
            </>
          )}
        </span>
      </div>

      {/* Integrated Compact Live Telemetry Chip */}
      <span
        data-testid={`${testId}-readout`}
        className={`shrink-0 font-mono-tabular tabular-nums whitespace-nowrap ${
          isCompactVariant
            ? 'px-1 h-[14px] text-[8px] leading-[14px] rounded-xs border'
            : isFullWidthVariant
              ? 'px-2 h-6 text-[9.5px] leading-6 rounded-full border font-semibold'
              : 'px-1 h-5 text-[9px] leading-5 rounded-xs border'
        } ${
          visibleJumpCue
            ? isLight
              ? 'border-indigo-700 bg-indigo-50 text-indigo-950 font-semibold'
              : 'border-violet-400 bg-violet-950/75 text-violet-100 font-semibold'
            : ruler.nearestQuarterPercent !== null && prefs.showPercentTicks
              ? isLight
                ? 'border-teal-700 bg-teal-50 text-teal-950 font-semibold'
                : 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
              : isLight
                ? 'border-slate-300 bg-slate-50 text-slate-900'
                : 'border-slate-700 bg-[#0b111f] text-slate-100'
        }`}
      >
        {isCompactVariant
          ? `${progressPct}%`
          : visibleJumpCue
            ? visibleJumpCue.label
            : prefs.scrollStrategy === 'continuous_px'
              ? `${Math.round(rawScrollPos)}px·${progressPct}%`
              : `${activeIdx + 1}/${totalCount}·${progressPct}%`}
      </span>

      {/* Dedicated Interactive Mode Orb Trigger (click or drag perpendicular on track) */}
      {renderModeOrbButton(false)}

      {/* Quick Dock / Variant / Strategy Popover Trigger */}
      <div className="relative shrink-0">
        <button
          ref={configBtnRef}
          type="button"
          data-btn-raw="true"
          data-radial-ignore="true"
          data-testid={`${testId}-config-btn`}
          aria-expanded={configOpen}
          title={`滑块设置 · ${variantMeta.label} · ${strategyMeta.label}`}
          onClick={() => {
            setOrbOverlay(null);
            setConfigOpen((v) => !v);
          }}
          className={`${
            isCompactVariant
              ? 'h-[14px] px-1 text-[8px] rounded-xs'
              : isFullWidthVariant
                ? 'h-6 px-2 text-[9.5px] rounded-full'
                : 'h-5 px-1 text-[9px] rounded-xs'
          } border font-mono-tabular flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
            configOpen
              ? isLight
                ? 'bg-indigo-700 border-indigo-800 text-white'
                : 'bg-indigo-500/30 border-indigo-400 text-indigo-100'
              : subtleBtnClass
          }`}
        >
          <SlidersHorizontal className="w-2.5 h-2.5 shrink-0" />
          {!isCompactVariant && <span className="hidden lg:inline">滑块设置</span>}
        </button>
        {renderConfigPopover()}
      </div>

      {/* Next */}
      <button
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={`${testId}-next`}
        disabled={atEnd}
        aria-label={
          prefs.scrollStrategy === 'continuous_px'
            ? `向下滚动 ${prefs.stepPx}px`
            : '下一项'
        }
        onClick={() => bridge.stepPage(1)}
        className={`shrink-0 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none ${
          isCompactVariant
            ? 'w-3.5 h-[14px] rounded-xs'
            : isFullWidthVariant
              ? 'w-7 h-7 rounded-full border'
              : 'w-5 h-6 rounded-xs'
        } ${
          isFullWidthVariant
            ? subtleBtnClass
            : isLight
              ? 'hover:bg-slate-200 text-slate-800'
              : 'hover:bg-slate-800 text-slate-200'
        }`}
      >
        <ChevronRight className={isFullWidthVariant ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
      </button>
    </div>
  );
};
