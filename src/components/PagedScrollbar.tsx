import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import { BottomOverscrollSanctuary } from './BottomOverscrollSanctuary';
import {
  applySmoothScrollImpulse,
  buildSectionStops,
  computeContentProgressMaxScroll,
  computeDragScrollFromDelta,
  computeExpandedScrollbarThicknessPx,
  computeFixedPageStops,
  computeFixedPixelStepOffset,
  computePagedScrollMetrics,
  computeRestingScrollbarThicknessPx,
  computeScrollJumpCue,
  computeScrubTargetFromFraction,
  computeSectionScrubTarget,
  computeSteppedPageOffset,
  computeTrackClickPageJump,
  createSmoothScrollIntegratorState,
  cycleUiScrollMode,
  DEFAULT_SCRUBBER_RAIL_PREFS,
  detectTrackpadWheelEvent,
  getSystemPrefersReducedMotion,
  loadScrubberRailPrefs,
  loadSmoothScrollPhysics,
  loadUiScrollMode,
  measureOverscrollTailSpanPx,
  normalizeSmoothScrollPhysics,
  normalizeSnapEdgeStops,
  normalizeTileEdgeStops,
  PagedScrollMetrics,
  resolveActiveSectionIndex,
  resolveDirectionalSnapOffset,
  resolveEffectiveScrollBehavior,
  resolveJumpTrackingRule,
  resolveNearestSnapOffset,
  resolvePageTargetOffset,
  resolveSnapTileWheelStep,
  saveSmoothScrollPhysics,
  saveUiScrollMode,
  ScrollJumpCue,
  ScrollSectionStop,
  ScrubberRailPrefs,
  ScrubberScrollStrategy,
  ScrubTargetResult,
  setSmoothScrollTarget,
  SmoothScrollIntegratorState,
  SmoothScrollPhysicsParams,
  stepSmoothScrollIntegrator,
  subscribeScrubberRailPrefs,
  subscribeSmoothScrollPhysics,
  subscribeUiScrollMode,
  UiScrollMode,
} from '../engine/customScrollbar';

export type ScrollbarOutwardSide = 'right' | 'left' | 'bottom' | 'top';
export type PagerPlacement = 'none' | 'ends' | 'footer' | 'floating_scrubber';

export interface UiScrollModeState {
  mode: UiScrollMode;
  prefersReducedMotion: boolean;
  effectiveBehavior: ScrollBehavior;
  simulatedActive: boolean;
  physics: SmoothScrollPhysicsParams;
  setMode: (next: UiScrollMode) => void;
  toggleMode: () => void;
  updatePhysics: (patch: Partial<SmoothScrollPhysicsParams>) => void;
}

/**
 * React hook keeping UI paging scroll behavior & simulated smooth physics synchronized across components.
 * Defaults to 'instant' (effectiveBehavior: 'auto') for zero GPU animation cost,
 * accessibility, and deterministic script/AI control.
 */
export function useUiScrollMode(): UiScrollModeState {
  const [mode, setModeState] = useState<UiScrollMode>(() => loadUiScrollMode());
  const [physics, setPhysicsState] = useState<SmoothScrollPhysicsParams>(() =>
    loadSmoothScrollPhysics(),
  );
  const [prefersReducedMotion, setPrefersReducedMotion] = useState<boolean>(() =>
    getSystemPrefersReducedMotion(),
  );

  useEffect(() => {
    const unsubMode = subscribeUiScrollMode((next) => setModeState(next));
    const unsubPhysics = subscribeSmoothScrollPhysics((next) => setPhysicsState(next));
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return () => {
        unsubMode();
        unsubPhysics();
      };
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleMq = () => setPrefersReducedMotion(mq.matches);
    handleMq();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', handleMq);
      return () => {
        unsubMode();
        unsubPhysics();
        mq.removeEventListener('change', handleMq);
      };
    }
    return () => {
      unsubMode();
      unsubPhysics();
    };
  }, []);

  const setMode = useCallback((next: UiScrollMode) => {
    setModeState(next);
    saveUiScrollMode(next);
  }, []);

  const toggleMode = useCallback(() => {
    setModeState((prev) => {
      const next = cycleUiScrollMode(prev);
      saveUiScrollMode(next);
      return next;
    });
  }, []);

  const updatePhysics = useCallback((patch: Partial<SmoothScrollPhysicsParams>) => {
    setPhysicsState((prev) => {
      const next = normalizeSmoothScrollPhysics({ ...prev, ...patch });
      saveSmoothScrollPhysics(next);
      return next;
    });
  }, []);

  const effectiveBehavior = useMemo(
    () => resolveEffectiveScrollBehavior(mode, prefersReducedMotion),
    [mode, prefersReducedMotion],
  );
  // Respect explicit user choice when 'simulated' physics scrolling is picked
  const simulatedActive = mode === 'simulated';

  return {
    mode,
    prefersReducedMotion,
    effectiveBehavior,
    simulatedActive,
    physics,
    setMode,
    toggleMode,
    updatePhysics,
  };
}

export interface SimulatedSmoothScrollController {
  active: boolean;
  applyImpulse: (deltaPx: number) => void;
  scrollToTarget: (targetPx: number) => void;
  cancelMomentum: () => void;
}

function hasScrollableInnerAncestor(
  target: EventTarget | null,
  boundaryEl: HTMLElement,
  isVertical: boolean,
  delta: number,
): boolean {
  let node: HTMLElement | null = target instanceof HTMLElement ? target : null;
  while (node && node !== boundaryEl) {
    if (typeof window !== 'undefined') {
      const style = window.getComputedStyle(node);
      const ov = isVertical ? style.overflowY : style.overflowX;
      if (ov === 'auto' || ov === 'scroll') {
        const maxInner = isVertical
          ? node.scrollHeight - node.clientHeight
          : node.scrollWidth - node.clientWidth;
        if (maxInner > 6) {
          const pos = isVertical ? node.scrollTop : node.scrollLeft;
          if ((delta < 0 && pos > 1) || (delta > 0 && pos < maxInner - 1)) {
            return true;
          }
        }
      }
    }
    node = node.parentElement;
  }
  return false;
}

/**
 * Intercepts wheel events to enforce all three scroll strategies consistently across
 * instant / simulated / smooth modes while bypassing mouse acceleration & integration
 * on trackpads when physics.disableTrackpadPhysics is enabled.
 */
export function useSimulatedSmoothScroll(
  scrollRef: React.RefObject<HTMLElement | null>,
  options: {
    axis?: 'vertical' | 'horizontal';
    enabled: boolean;
    physics: SmoothScrollPhysicsParams;
    scrollStrategy?: ScrubberScrollStrategy;
    stepPx?: number;
    pageOverlapPx?: number;
    wheelBehavior?: ScrollBehavior;
    getSectionStops?: () => number[];
    onFrameScroll?: (positionPx: number, maxScrollPx: number) => void;
  },
): SimulatedSmoothScrollController {
  const {
    axis = 'vertical',
    enabled,
    physics,
    scrollStrategy = 'snap_tile',
    stepPx = DEFAULT_SCRUBBER_RAIL_PREFS.stepPx,
    pageOverlapPx = 16,
    wheelBehavior = 'auto',
    getSectionStops,
    onFrameScroll,
  } = options;
  const isVertical = axis === 'vertical';

  const rafRef = useRef<number | null>(null);
  const lastTsRef = useRef<number | null>(null);
  const lastWheelTsRef = useRef<number>(0);
  const lastTrackpadTsRef = useRef<number>(0);
  const trackpadSettleTimerRef = useRef<number | null>(null);
  const trackpadGestureOriginRef = useRef<number | null>(null);
  const trackpadGestureDirRef = useRef<-1 | 0 | 1>(0);
  const trackpadPageCooldownUntilRef = useRef<number>(0);
  const trackpadPageLastDirRef = useRef<-1 | 0 | 1>(0);
  const stateRef = useRef<SmoothScrollIntegratorState>(createSmoothScrollIntegratorState(0, 0));
  const physicsRef = useRef(physics);
  physicsRef.current = physics;
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;
  const strategyRef = useRef(scrollStrategy);
  strategyRef.current = scrollStrategy;
  const stepPxRef = useRef(stepPx);
  stepPxRef.current = stepPx;
  const pageOverlapRef = useRef(pageOverlapPx);
  pageOverlapRef.current = pageOverlapPx;
  const wheelBehaviorRef = useRef(wheelBehavior);
  wheelBehaviorRef.current = wheelBehavior;
  const getSectionStopsRef = useRef(getSectionStops);
  getSectionStopsRef.current = getSectionStops;
  const onFrameScrollRef = useRef(onFrameScroll);
  onFrameScrollRef.current = onFrameScroll;

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null && typeof window !== 'undefined') {
      window.cancelAnimationFrame(rafRef.current);
    }
    rafRef.current = null;
    lastTsRef.current = null;
  }, []);

  const ensureLoop = useCallback(() => {
    if (rafRef.current !== null || typeof window === 'undefined') return;
    const tick = (now: number) => {
      const el = scrollRef.current;
      if (!el) {
        stopLoop();
        return;
      }
      const maxScroll = Math.max(
        0,
        isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
      );
      const prev = stateRef.current;
      const lastTs = lastTsRef.current ?? now - 16.67;
      lastTsRef.current = now;
      const dtSec = Math.max(0.001, Math.min(0.05, (now - lastTs) / 1000));

      const next = stepSmoothScrollIntegrator(
        { ...prev, maxScroll },
        dtSec,
        physicsRef.current,
      );
      stateRef.current = next;

      if (isVertical) {
        el.scrollTop = next.position;
      } else {
        el.scrollLeft = next.position;
      }
      onFrameScrollRef.current?.(next.position, maxScroll);

      if (next.isMoving) {
        rafRef.current = window.requestAnimationFrame(tick);
      } else {
        stopLoop();
      }
    };
    rafRef.current = window.requestAnimationFrame(tick);
  }, [isVertical, scrollRef, stopLoop]);

  const cancelMomentum = useCallback(() => {
    stopLoop();
    const el = scrollRef.current;
    if (!el) return;
    const pos = isVertical ? el.scrollTop : el.scrollLeft;
    const maxScroll = Math.max(
      0,
      isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
    );
    stateRef.current = createSmoothScrollIntegratorState(pos, maxScroll);
  }, [isVertical, scrollRef, stopLoop]);

  const applyImpulse = useCallback(
    (deltaPx: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const maxScroll = Math.max(
        0,
        isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
      );
      if (maxScroll <= 1) return;
      const currentPos = isVertical ? el.scrollTop : el.scrollLeft;
      const base: SmoothScrollIntegratorState = stateRef.current.isMoving
        ? { ...stateRef.current, maxScroll }
        : createSmoothScrollIntegratorState(currentPos, maxScroll);
      stateRef.current = applySmoothScrollImpulse(base, deltaPx, physicsRef.current);
      if (stateRef.current.isMoving) {
        ensureLoop();
      }
    },
    [ensureLoop, isVertical, scrollRef],
  );

  const scrollToTarget = useCallback(
    (targetPx: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const pos = isVertical ? el.scrollTop : el.scrollLeft;
      const maxScroll = Math.max(
        0,
        isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
      );
      const base: SmoothScrollIntegratorState = stateRef.current.isMoving
        ? { ...stateRef.current, maxScroll }
        : createSmoothScrollIntegratorState(pos, maxScroll);
      stateRef.current = setSmoothScrollTarget(base, targetPx, physicsRef.current);
      if (stateRef.current.isMoving) {
        ensureLoop();
      }
    },
    [ensureLoop, isVertical, scrollRef],
  );

  const shouldInterceptWheel =
    enabled ||
    scrollStrategy === 'continuous_px' ||
    scrollStrategy === 'snap_tile' ||
    scrollStrategy === 'page';

  useEffect(() => {
    if (!shouldInterceptWheel || typeof document === 'undefined') {
      stopLoop();
      return;
    }

    const applyDirectScroll = (el: HTMLElement, targetPos: number, maxScroll: number) => {
      const clamped = Math.max(0, Math.min(maxScroll, targetPos));
      if (wheelBehaviorRef.current === 'smooth' && typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? clamped : undefined,
          left: !isVertical ? clamped : undefined,
          behavior: 'smooth',
        });
      } else {
        if (isVertical) el.scrollTop = clamped;
        else el.scrollLeft = clamped;
      }
      stateRef.current = createSmoothScrollIntegratorState(clamped, maxScroll);
      onFrameScrollRef.current?.(clamped, maxScroll);
    };

    const clearTrackpadTimers = () => {
      if (trackpadSettleTimerRef.current !== null) {
        window.clearTimeout(trackpadSettleTimerRef.current);
        trackpadSettleTimerRef.current = null;
      }
      trackpadGestureOriginRef.current = null;
      trackpadGestureDirRef.current = 0;
    };

    const scheduleTrackpadSnapSettle = (el: HTMLElement, stops: number[], lastTileStop: number) => {
      if (trackpadSettleTimerRef.current !== null) {
        window.clearTimeout(trackpadSettleTimerRef.current);
      }
      trackpadSettleTimerRef.current = window.setTimeout(() => {
        trackpadSettleTimerRef.current = null;
        const startPos = trackpadGestureOriginRef.current;
        const gestureDir = trackpadGestureDirRef.current;
        trackpadGestureOriginRef.current = null;
        trackpadGestureDirRef.current = 0;
        if (strategyRef.current !== 'snap_tile') return;
        const maxS = Math.max(
          0,
          isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
        );
        if (maxS <= 1) return;
        const cur = isVertical ? el.scrollTop : el.scrollLeft;
        // Once past the last tile top edge, keep normal free-scroll position (never snap away into empty space)
        if (cur >= lastTileStop - 4) return;

        let snapped = resolveNearestSnapOffset(stops, cur, lastTileStop);
        // Never rubber-band backward to the origin edge when the user clearly scrolled forward/backward
        if (
          startPos !== null &&
          gestureDir !== 0 &&
          Math.abs(cur - startPos) > 20 &&
          (gestureDir > 0 ? snapped <= startPos + 4 : snapped >= startPos - 4)
        ) {
          snapped = resolveDirectionalSnapOffset(stops, startPos, lastTileStop, gestureDir, 4);
        }
        if (Math.abs(snapped - cur) > 1.5) {
          applyDirectScroll(el, snapped, maxS);
        }
      }, 160);
    };

    const handleWheel = (ev: WheelEvent) => {
      if (ev.ctrlKey || ev.metaKey || ev.defaultPrevented) return;
      const el = scrollRef.current;
      if (!el || !ev.target || !(ev.target instanceof Node) || !el.contains(ev.target)) return;

      const clientSize = isVertical ? el.clientHeight : el.clientWidth;
      const maxScroll = Math.max(
        0,
        isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
      );
      if (maxScroll <= 1) return;

      let rawDelta = isVertical
        ? ev.deltaY
        : Math.abs(ev.deltaX) > Math.abs(ev.deltaY)
          ? ev.deltaX
          : ev.shiftKey
            ? ev.deltaY
            : 0;
      if (Math.abs(rawDelta) < 0.01) return;

      // Let nested overflow containers scroll first if they still have travel remaining
      if (hasScrollableInnerAncestor(ev.target, el, isVertical, rawDelta)) return;

      const nowMs = performance.now();
      const dtMs = lastWheelTsRef.current > 0 ? nowMs - lastWheelTsRef.current : 1000;
      const msSinceLastTrackpad =
        lastTrackpadTsRef.current > 0 ? nowMs - lastTrackpadTsRef.current : 1000;
      lastWheelTsRef.current = nowMs;

      const wheelDeltaY = (ev as WheelEvent & { wheelDeltaY?: number }).wheelDeltaY;
      const isTrackpad = detectTrackpadWheelEvent({
        deltaMode: ev.deltaMode,
        deltaX: ev.deltaX,
        deltaY: ev.deltaY,
        wheelDeltaY,
        dtMs,
        msSinceLastTrackpad,
      });
      if (isTrackpad) {
        lastTrackpadTsRef.current = nowMs;
      } else {
        // Instantly clear trackpad latches/timers the moment a real mouse wheel event arrives
        lastTrackpadTsRef.current = 0;
        trackpadPageCooldownUntilRef.current = 0;
        trackpadPageLastDirRef.current = 0;
        clearTrackpadTimers();
      }

      const bypassPhysicsForTrackpad =
        isTrackpad && physicsRef.current.disableTrackpadPhysics;

      const isLineOrPage = ev.deltaMode !== 0;
      if (ev.deltaMode === 1) rawDelta *= 32; // DOM_DELTA_LINE
      else if (ev.deltaMode === 2) rawDelta *= Math.max(100, clientSize * 0.9); // DOM_DELTA_PAGE

      const dir: -1 | 1 = rawDelta > 0 ? 1 : -1;
      const currentPos = isVertical ? el.scrollTop : el.scrollLeft;
      const base = stateRef.current.isMoving
        ? { ...stateRef.current, maxScroll }
        : createSmoothScrollIntegratorState(currentPos, maxScroll);
      const activeStrategy = strategyRef.current;

      // Let scroll bubble to ancestor container if already firmly at boundary
      if (
        (dir < 0 && base.targetPosition <= 0.5 && currentPos <= 0.5) ||
        (dir > 0 && base.targetPosition >= maxScroll - 0.5 && currentPos >= maxScroll - 0.5)
      ) {
        return;
      }

      const configuredStep = Math.max(1, stepPxRef.current);
      const wheelDeltaPx =
        isLineOrPage || Math.abs(rawDelta) >= 24
          ? dir * configuredStep
          : (rawDelta / 100) * configuredStep;

      // 1. Tile edge snap mode: snap cleanly up to the last tile top, then fall back to normal scrolling
      if (activeStrategy === 'snap_tile') {
        const rawStops = getSectionStopsRef.current?.() ?? [];
        const tileStops =
          rawStops.length > 0
            ? normalizeTileEdgeStops(rawStops, maxScroll)
            : computeFixedPageStops(clientSize, maxScroll, pageOverlapRef.current);
        const lastTileStop = tileStops[tileStops.length - 1] ?? 0;

        if (bypassPhysicsForTrackpad) {
          // Trackpad bypass: if last tile already reached/passed viewport top, allow 1:1 normal scrolling
          if (currentPos >= lastTileStop - 4 && (dir > 0 || currentPos > lastTileStop + 4)) {
            clearTrackpadTimers();
            cancelMomentum();
            return;
          }
          if (trackpadGestureOriginRef.current === null) {
            trackpadGestureOriginRef.current = currentPos;
          }
          trackpadGestureDirRef.current = dir;
          cancelMomentum();
          scheduleTrackpadSnapSettle(el, tileStops, lastTileStop);
          return;
        }

        ev.preventDefault();
        const anchorPos = base.isMoving ? base.targetPosition : currentPos;
        const stepResult = resolveSnapTileWheelStep({
          rawSectionStops: rawStops,
          anchorPos,
          maxScroll,
          clientSize,
          pageOverlapPx: pageOverlapRef.current,
          direction: dir,
          normalDeltaPx: wheelDeltaPx,
          tolerancePx: 4,
        });

        if (stepResult.mode === 'normal') {
          if (enabledRef.current) {
            if (dir < 0) {
              // When scrolling up inside bottom tail, dock cleanly onto lastTileStop before snapping upward
              const nextUpTarget = Math.max(lastTileStop, base.targetPosition - Math.abs(wheelDeltaPx));
              stateRef.current = setSmoothScrollTarget(base, nextUpTarget, physicsRef.current);
            } else {
              stateRef.current = applySmoothScrollImpulse(base, wheelDeltaPx, physicsRef.current);
            }
            if (stateRef.current.isMoving) {
              ensureLoop();
            }
          } else {
            applyDirectScroll(el, stepResult.targetOffset, maxScroll);
          }
          return;
        }

        if (enabledRef.current) {
          stateRef.current = setSmoothScrollTarget(base, stepResult.targetOffset, physicsRef.current);
          if (stateRef.current.isMoving) {
            ensureLoop();
          }
        } else {
          applyDirectScroll(el, stepResult.targetOffset, maxScroll);
        }
        return;
      }

      // 2. Fixed page mode: step cleanly one full page stop per wheel notch / trackpad swipe
      if (activeStrategy === 'page') {
        const pageStops = computeFixedPageStops(clientSize, maxScroll, pageOverlapRef.current);
        ev.preventDefault();

        if (bypassPhysicsForTrackpad) {
          if (dir === trackpadPageLastDirRef.current && nowMs < trackpadPageCooldownUntilRef.current) {
            return;
          }
          trackpadPageLastDirRef.current = dir;
          trackpadPageCooldownUntilRef.current = nowMs + 220;
          cancelMomentum();
          const targetPage = resolveDirectionalSnapOffset(pageStops, currentPos, maxScroll, dir, 4);
          applyDirectScroll(el, targetPage, maxScroll);
          return;
        }

        const anchorPos = base.isMoving ? base.targetPosition : currentPos;
        const targetPage = resolveDirectionalSnapOffset(pageStops, anchorPos, maxScroll, dir, 4);

        if (enabledRef.current) {
          stateRef.current = setSmoothScrollTarget(base, targetPage, physicsRef.current);
          if (stateRef.current.isMoving) {
            ensureLoop();
          }
        } else {
          applyDirectScroll(el, targetPage, maxScroll);
        }
        return;
      }

      // 3. Continuous fixed-pixel mode: trackpad bypasses acceleration/integration for 1:1 feel
      if (bypassPhysicsForTrackpad) {
        cancelMomentum();
        return;
      }

      ev.preventDefault();

      if (enabledRef.current) {
        stateRef.current = applySmoothScrollImpulse(base, wheelDeltaPx, physicsRef.current);
        if (stateRef.current.isMoving) {
          ensureLoop();
        }
        return;
      }

      applyDirectScroll(el, currentPos + wheelDeltaPx, maxScroll);
    };

    const handlePointerDown = (ev: PointerEvent) => {
      const el = scrollRef.current;
      if (!el || !ev.target || !(ev.target instanceof Node) || !el.contains(ev.target)) return;
      if (trackpadSettleTimerRef.current !== null) {
        window.clearTimeout(trackpadSettleTimerRef.current);
        trackpadSettleTimerRef.current = null;
      }
      if (stateRef.current.isMoving) {
        cancelMomentum();
      }
    };

    document.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      document.removeEventListener('wheel', handleWheel);
      document.removeEventListener('pointerdown', handlePointerDown);
      if (trackpadSettleTimerRef.current !== null) {
        window.clearTimeout(trackpadSettleTimerRef.current);
        trackpadSettleTimerRef.current = null;
      }
      stopLoop();
    };
  }, [cancelMomentum, ensureLoop, isVertical, scrollRef, shouldInterceptWheel, stopLoop]);

  return {
    active: enabled,
    applyImpulse,
    scrollToTarget,
    cancelMomentum,
  };
}

export interface ScrollContinuitySeamLineProps {
  progress: number;
  jumpCue?: ScrollJumpCue | null;
  tickFractions?: ReadonlyArray<number>;
  activeIndex?: number;
  isLight?: boolean;
  testId?: string;
}

/**
 * Ultra-thin (2px) static continuity seam pinned directly beneath a fixed header.
 * Visualizes current scroll position and any recent jump span without GPU animations.
 */
export const ScrollContinuitySeamLine: React.FC<ScrollContinuitySeamLineProps> = ({
  progress,
  jumpCue = null,
  tickFractions = [],
  activeIndex = 0,
  isLight = false,
  testId = 'scroll-continuity-seam',
}) => {
  const clampedProg = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const fillPct = clampedProg * 100;
  const spanStartPct = jumpCue ? jumpCue.spanStartFraction * 100 : 0;
  const spanWidthPct = jumpCue
    ? Math.max(1.5, (jumpCue.spanEndFraction - jumpCue.spanStartFraction) * 100)
    : 0;
  const originPct = jumpCue ? jumpCue.fromFraction * 100 : 0;
  const destPct = jumpCue ? jumpCue.toFraction * 100 : 0;

  return (
    <div
      data-testid={testId}
      data-progress={Math.round(fillPct)}
      data-jump-direction={jumpCue?.direction ?? 'none'}
      data-jump-label={jumpCue?.label ?? undefined}
      aria-hidden="true"
      className={`pointer-events-none relative z-20 shrink-0 w-full h-[2px] overflow-visible ${
        isLight ? 'bg-slate-200/95' : 'bg-slate-900/95'
      }`}
    >
      {/* Base continuous scroll progress line */}
      <div
        style={{ width: `${fillPct}%` }}
        className={`absolute inset-y-0 left-0 ${
          isLight ? 'bg-sky-600/80' : 'bg-sky-400/75'
        }`}
      />

      {/* Index / section notch ticks along seam */}
      {tickFractions.map((frac, idx) => {
        const pct = Math.max(0.5, Math.min(99.5, frac * 100));
        const isActive = idx === activeIndex;
        return (
          <span
            key={idx}
            style={{ left: `${pct}%` }}
            className={`absolute -top-[1px] h-[4px] -translate-x-1/2 ${
              isActive
                ? isLight
                  ? 'w-[2px] bg-sky-800'
                  : 'w-[2px] bg-amber-300'
                : isLight
                  ? 'w-px bg-slate-500/60'
                  : 'w-px bg-slate-600/80'
            }`}
          />
        );
      })}

      {/* Directional jump span bridge (origin -> destination) */}
      {jumpCue && (
        <>
          <div
            data-testid={`${testId}-span`}
            style={{ left: `${spanStartPct}%`, width: `${spanWidthPct}%` }}
            className={`absolute -top-[0.5px] h-[3px] ${
              isLight ? 'bg-amber-500' : 'bg-amber-300'
            }`}
          />
          <span
            style={{ left: `${originPct}%` }}
            className={`absolute -top-[2px] w-[3px] h-[6px] -translate-x-1/2 border ${
              isLight
                ? 'border-amber-700 bg-white'
                : 'border-amber-200 bg-slate-950'
            }`}
          />
          <span
            style={{ left: `${destPct}%` }}
            className={`absolute -top-[2px] w-[4px] h-[6px] -translate-x-1/2 ${
              isLight ? 'bg-sky-700' : 'bg-cyan-300'
            }`}
          />
        </>
      )}
    </div>
  );
};

export interface PagedScrollBridge {
  metrics: PagedScrollMetrics;
  sectionStops: ScrollSectionStop[];
  activeSectionIndex: number;
  activeSectionLabel: string | null;
  usesSections: boolean;
  jumpCue?: ScrollJumpCue | null;
  stepPage: (delta: -1 | 1) => void;
  goToPage: (pageIdx: number) => void;
  scrubToFraction: (fraction: number) => ScrubTargetResult;
}

export interface PagedScrollAxisProps {
  scrollRef: React.RefObject<HTMLElement | null>;
  axis?: 'vertical' | 'horizontal';
  outwardSide?: ScrollbarOutwardSide;
  pageOverlapPx?: number;
  metrics: PagedScrollMetrics;
  crossSpanPx: number;
  maxRestingPx?: number;
  zIndexClass?: string;
}

export const PagedScrollTrack: React.FC<PagedScrollAxisProps> = ({
  scrollRef,
  axis = 'vertical',
  outwardSide = axis === 'vertical' ? 'right' : 'bottom',
  metrics,
  crossSpanPx,
  maxRestingPx = 3.5,
  zIndexClass = 'z-30',
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const dragStateRef = useRef<{
    startPointer: number;
    startScrollPos: number;
    trackLength: number;
    moved: boolean;
  } | null>(null);

  const isVertical = axis === 'vertical';
  const { effectiveBehavior } = useUiScrollMode();
  const restingPx = computeRestingScrollbarThicknessPx(crossSpanPx, maxRestingPx);
  const expandedPx = computeExpandedScrollbarThicknessPx(restingPx, 8, 10);
  const activeThicknessPx = isDragging ? expandedPx : restingPx;

  const scrollToOffset = useCallback(
    (targetPx: number, preferSmooth: boolean) => {
      const el = scrollRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(metrics.maxScroll, targetPx));
      const behavior: ScrollBehavior = preferSmooth ? effectiveBehavior : 'auto';
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? clamped : undefined,
          left: !isVertical ? clamped : undefined,
          behavior,
        });
      } else {
        if (isVertical) el.scrollTop = clamped;
        else el.scrollLeft = clamped;
      }
    },
    [effectiveBehavior, isVertical, metrics.maxScroll, scrollRef],
  );

  useEffect(() => {
    if (!isDragging) return;

    const handleMove = (ev: PointerEvent) => {
      const ds = dragStateRef.current;
      const el = scrollRef.current;
      if (!ds || !el) return;
      const pointer = isVertical ? ev.clientY : ev.clientX;
      const delta = pointer - ds.startPointer;
      if (Math.abs(delta) > 1.5) ds.moved = true;
      const nextPos = computeDragScrollFromDelta({
        startScrollPos: ds.startScrollPos,
        pointerDeltaPx: delta,
        trackLengthPx: ds.trackLength,
        thumbFraction: metrics.thumbFraction,
        maxScroll: metrics.maxScroll,
      });
      if (isVertical) el.scrollTop = nextPos;
      else el.scrollLeft = nextPos;
    };

    const handleEnd = () => {
      dragStateRef.current = null;
      setIsDragging(false);
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [isDragging, isVertical, metrics.maxScroll, metrics.thumbFraction, scrollRef]);

  if (!metrics.hasOverflow) return null;

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const el = scrollRef.current;
    const trackEl = trackRef.current;
    if (!el || !trackEl) return;

    e.preventDefault();
    e.stopPropagation();

    const rect = trackEl.getBoundingClientRect();
    const trackLength = Math.max(1, isVertical ? rect.height : rect.width);
    const pointerCoord = isVertical ? e.clientY : e.clientX;
    const trackOrigin = isVertical ? rect.top : rect.left;
    const clickFrac = Math.max(0, Math.min(1, (pointerCoord - trackOrigin) / trackLength));

    const thumbStartPx = metrics.thumbStartFraction * trackLength;
    const thumbLenPx = Math.max(14, metrics.thumbFraction * trackLength);
    const localOffset = pointerCoord - trackOrigin;
    const hitThumb =
      localOffset >= thumbStartPx - 6 && localOffset <= thumbStartPx + thumbLenPx + 6;

    if (!hitThumb) {
      const jumpOffset = computeTrackClickPageJump({
        clickFraction: clickFrac,
        metrics,
      });
      scrollToOffset(jumpOffset, true);
    }

    const startScrollPos = isVertical ? el.scrollTop : el.scrollLeft;
    dragStateRef.current = {
      startPointer: pointerCoord,
      startScrollPos,
      trackLength,
      moved: false,
    };
    setIsDragging(true);
  };

  // Outward anchor positioning:
  // Resting bar fits strictly <= 1% on the border edge.
  // When actively dragged, expansion grows 100% OUTWARD away from content (0px inward occlusion).
  const trackStyle: React.CSSProperties = isVertical
    ? outwardSide === 'left'
      ? {
          top: 0,
          bottom: 0,
          right: `calc(100% - ${restingPx}px)`,
          width: `${activeThicknessPx}px`,
        }
      : {
          top: 0,
          bottom: 0,
          left: `calc(100% - ${restingPx}px)`,
          width: `${activeThicknessPx}px`,
        }
    : outwardSide === 'top'
      ? {
          left: 0,
          right: 0,
          bottom: `calc(100% - ${restingPx}px)`,
          height: `${activeThicknessPx}px`,
        }
      : {
          left: 0,
          right: 0,
          top: `calc(100% - ${restingPx}px)`,
          height: `${activeThicknessPx}px`,
        };

  // Hit-zone straddles mostly outward (only ~2px along edge border) so content buttons are never blocked
  const hitAreaStyle: React.CSSProperties = isVertical
    ? outwardSide === 'left'
      ? { top: 0, bottom: 0, right: -2, width: '10px' }
      : { top: 0, bottom: 0, left: -2, width: '10px' }
    : outwardSide === 'top'
      ? { left: 0, right: 0, bottom: -2, height: '10px' }
      : { left: 0, right: 0, top: -2, height: '10px' };

  const thumbStartPct = metrics.thumbStartFraction * 100;
  const thumbSpanPct = metrics.thumbFraction * 100;

  return (
    <div
      ref={trackRef}
      role="scrollbar"
      aria-orientation={axis}
      aria-valuemin={0}
      aria-valuemax={Math.round(metrics.maxScroll)}
      aria-valuenow={Math.round(metrics.scrollPos)}
      aria-label={`自定义分页滚动条 · 第 ${metrics.currentPage}/${metrics.totalPages} 页`}
      data-testid="custom-paged-scrollbar"
      data-radial-ignore="true"
      data-dragging={isDragging ? 'true' : 'false'}
      data-resting-px={restingPx}
      data-content-ratio={Number((restingPx / Math.max(1, crossSpanPx)).toFixed(4))}
      data-page={`${metrics.currentPage}/${metrics.totalPages}`}
      onPointerDown={handleTrackPointerDown}
      style={{ ...trackStyle, touchAction: 'none' }}
      className={`pointer-events-auto absolute ${zIndexClass} select-none transition-[width,height,background-color] duration-150 ease-out ${
        isDragging
          ? 'bg-[#081122]/92 shadow-[0_0_12px_rgba(14,165,233,0.28)] border border-sky-400/50 rounded-xs'
          : 'bg-slate-800/30 hover:bg-slate-700/45'
      }`}
    >
      {/* Invisible outward-biased grab zone so <=1% resting bar stays ultra-slim until actively dragged */}
      <div
        aria-hidden="true"
        style={hitAreaStyle}
        className={`absolute ${isVertical ? 'cursor-ns-resize' : 'cursor-ew-resize'}`}
      />

      {/* Page stop notch ticks along track */}
      {metrics.totalPages > 1 &&
        metrics.pageTickFractions.slice(1).map((frac, idx) => {
          const posPct = Math.min(98.5, Math.max(1.5, (frac + metrics.thumbFraction * 0.5) * 100));
          return (
            <span
              key={idx}
              aria-hidden="true"
              style={isVertical ? { top: `${posPct}%` } : { left: `${posPct}%` }}
              className={`pointer-events-none absolute ${
                isVertical ? 'left-0 right-0 h-[1px]' : 'top-0 bottom-0 w-[1px]'
              } ${isDragging ? 'bg-amber-300/60' : 'bg-slate-950/85'}`}
            />
          );
        })}

      {/* Continuous Scroll Thumb */}
      <div
        style={
          isVertical
            ? { top: `${thumbStartPct}%`, height: `${thumbSpanPct}%`, minHeight: '12px' }
            : { left: `${thumbStartPct}%`, width: `${thumbSpanPct}%`, minWidth: '14px' }
        }
        className={`pointer-events-none absolute rounded-xs transition-colors duration-150 ${
          isVertical ? 'inset-x-0' : 'inset-y-0'
        } ${
          isDragging
            ? 'bg-sky-400 shadow-[0_0_8px_rgba(56,189,248,0.65)]'
            : 'bg-sky-400/75 hover:bg-sky-300'
        }`}
      />

      {/* Outward Page Readout Callout visible ONLY during active drag */}
      {isDragging && (
        <div
          style={
            isVertical
              ? {
                  top: `${Math.min(88, Math.max(4, thumbStartPct + thumbSpanPct * 0.5))}%`,
                  transform: 'translateY(-50%)',
                  ...(outwardSide === 'left' ? { right: `${expandedPx + 6}px` } : { left: `${expandedPx + 6}px` }),
                }
              : {
                  left: `${Math.min(88, Math.max(4, thumbStartPct + thumbSpanPct * 0.5))}%`,
                  transform: 'translateX(-50%)',
                  ...(outwardSide === 'top' ? { bottom: `${expandedPx + 6}px` } : { top: `${expandedPx + 6}px` }),
                }
          }
          className="pointer-events-none fixed sm:absolute z-50 px-1.5 py-0.5 rounded-xs border border-sky-400/70 bg-[#060c18]/95 text-[9.5px] font-mono-tabular text-sky-100 whitespace-nowrap shadow-lg"
        >
          第 {metrics.currentPage}/{metrics.totalPages} 页 · {Math.round(metrics.progress * 100)}%
        </div>
      )}
    </div>
  );
};

interface FloatingScrubberPagerProps {
  metrics: PagedScrollMetrics;
  sectionStops?: ReadonlyArray<ScrollSectionStop>;
  activeSectionIndex?: number;
  jumpCue?: ScrollJumpCue | null;
  testId?: string;
  className?: string;
  onStepPage: (delta: -1 | 1) => void;
  onScrubToOffset: (target: ScrubTargetResult) => void;
}

/**
 * Compact all-in-one floating mini pager & continuous draggable scrubber slider.
 * Supports real content-block section stops when provided, falling back to fixed page stops.
 */
const FloatingScrubberPager: React.FC<FloatingScrubberPagerProps> = ({
  metrics,
  sectionStops,
  activeSectionIndex = 0,
  jumpCue = null,
  testId,
  className = '',
  onStepPage,
  onScrubToOffset,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPreview, setDragPreview] = useState<ScrubTargetResult | null>(null);
  const usesSections = Boolean(sectionStops && sectionStops.length > 1);

  const emitFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const width = Math.max(1, rect.width);
      const frac = Math.max(0, Math.min(1, (clientX - rect.left) / width));
      const target = usesSections && sectionStops
        ? computeSectionScrubTarget(metrics, sectionStops, frac)
        : computeScrubTargetFromFraction(metrics, frac);
      setDragPreview(target);
      onScrubToOffset(target);
    },
    [metrics, onScrubToOffset, sectionStops, usesSections],
  );

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (ev: PointerEvent) => {
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) return;
      emitFromClientX(ev.clientX);
    };
    const handleEnd = (ev: PointerEvent) => {
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) return;
      activePointerIdRef.current = null;
      setIsDragging(false);
      setDragPreview(null);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [emitFromClientX, isDragging]);

  const totalCount = usesSections && sectionStops ? sectionStops.length : metrics.totalPages;
  const currentIdx = usesSections ? activeSectionIndex : metrics.currentPageIndex;
  const activeFraction = isDragging && dragPreview ? dragPreview.fraction : metrics.progress;
  const activePage = isDragging && dragPreview
    ? dragPreview.targetPage
    : (usesSections ? currentIdx + 1 : metrics.currentPage);
  const activePct = isDragging && dragPreview
    ? dragPreview.progressPercent
    : Math.round(metrics.progress * 100);
  const activeLabel = usesSections && sectionStops
    ? (isDragging && dragPreview
        ? sectionStops[resolveActiveSectionIndex(sectionStops, dragPreview.targetScrollOffset, metrics.maxScroll)]?.label
        : sectionStops[currentIdx]?.label) ?? null
    : null;
  const fillPct = Math.max(0, Math.min(100, activeFraction * 100));

  const tickFractions = usesSections && sectionStops
    ? sectionStops.map((s) => s.fraction)
    : (metrics.totalPages > 1 && metrics.totalPages <= 24 && metrics.maxScroll > 0
        ? metrics.pageStops.slice(1, -1).map((stop) => stop / metrics.maxScroll)
        : []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events
    }
    setIsDragging(true);
    emitFromClientX(e.clientX);
  };

  return (
    <div
      data-testid={testId ? `${testId}-floating-scrubber` : 'floating-page-scrubber'}
      data-radial-ignore="true"
      data-mode={usesSections ? 'sections' : 'pages'}
      data-dragging={isDragging ? 'true' : 'false'}
      data-page={`${activePage}/${totalCount}`}
      data-section={activeLabel ?? undefined}
      data-progress={activePct}
      className={`pointer-events-auto absolute bottom-1 left-1/2 -translate-x-1/2 z-30 h-7 w-[min(324px,calc(100%-8px))] px-1 rounded-xs border transition-[border-color,box-shadow,background-color] duration-150 flex items-center gap-1 select-none ${
        isDragging
          ? 'border-cyan-300/80 bg-[#060d1c]/96 shadow-[0_6px_22px_rgba(14,165,233,0.34)]'
          : 'border-sky-400/40 bg-[#070d1a]/92 backdrop-blur-md shadow-[0_4px_14px_rgba(0,0,0,0.52)]'
      } ${className}`}
    >
      {/* Prev */}
      <button
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={testId ? `${testId}-scrub-prev` : undefined}
        disabled={currentIdx <= 0}
        aria-label={usesSections ? '上一栏' : '上一页'}
        onClick={() => onStepPage(-1)}
        className="w-5.5 h-5.5 shrink-0 rounded-xs border border-slate-700/80 bg-[#0d1527] hover:border-sky-400 text-slate-200 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center cursor-pointer transition-colors"
      >
        <ChevronLeft className="w-3 h-3" />
      </button>

      {/* Continuous Draggable Scrubber Track + Live Bubble */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={`拖动定位，当前 ${activePage}/${totalCount}${activeLabel ? ` ${activeLabel}` : ''}`}
        aria-valuemin={1}
        aria-valuemax={totalCount}
        aria-valuenow={activePage}
        aria-valuetext={`${activePage}/${totalCount}${activeLabel ? ` ${activeLabel}` : ''} · ${activePct}%`}
        data-testid={testId ? `${testId}-scrub-track` : undefined}
        data-radial-ignore="true"
        onPointerDown={handleTrackPointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            onStepPage(-1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            onStepPage(1);
          }
        }}
        style={{ touchAction: 'none' }}
        className="relative flex-1 min-w-[72px] h-6 flex items-center cursor-ew-resize"
      >
        {isDragging && (
          <div
            data-testid={testId ? `${testId}-scrub-bubble` : undefined}
            style={{
              left: `${Math.min(82, Math.max(18, fillPct))}%`,
              transform: 'translateX(-50%)',
            }}
            className="pointer-events-none absolute bottom-full mb-1.5 px-1.5 py-0.5 rounded-xs border border-cyan-300/85 bg-[#050b18]/96 text-[10px] font-mono-tabular tabular-nums font-semibold text-cyan-100 whitespace-nowrap shadow-[0_4px_14px_rgba(6,182,212,0.35)]"
          >
            {activePage}/{totalCount}
            {activeLabel ? ` · ${activeLabel}` : ''} · {activePct}%
          </div>
        )}

        <div className="relative w-full h-1.5 rounded-full bg-slate-800/95 overflow-hidden">
          <div
            style={{ width: `${fillPct}%` }}
            className={`absolute inset-y-0 left-0 rounded-full ${
              isDragging
                ? 'bg-gradient-to-r from-sky-400 to-cyan-200'
                : 'bg-sky-400/90'
            }`}
          />
          {jumpCue && !isDragging && (
            <div
              data-testid={testId ? `${testId}-scrub-jump-span` : undefined}
              data-jump-label={jumpCue.label}
              aria-hidden="true"
              style={{
                left: `${jumpCue.spanStartFraction * 100}%`,
                width: `${Math.max(2, (jumpCue.spanEndFraction - jumpCue.spanStartFraction) * 100)}%`,
              }}
              className="pointer-events-none absolute inset-y-0 bg-amber-300/90"
            />
          )}
          {tickFractions.map((frac, idx) => {
            const tickPct = Math.max(0.5, Math.min(99.5, frac * 100));
            const isActiveTick = usesSections && idx === activePage - 1;
            const isOriginTick = Boolean(jumpCue && !isDragging && usesSections && idx === jumpCue.fromIndex);
            return (
              <span
                key={idx}
                aria-hidden="true"
                style={{ left: `${tickPct}%` }}
                className={`pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 ${
                  isActiveTick
                    ? 'w-[2px] bg-amber-300'
                    : isOriginTick
                      ? 'w-[2px] bg-amber-200'
                      : 'w-px bg-sky-100/65'
                }`}
              />
            );
          })}
        </div>

        {jumpCue && !isDragging && (
          <span
            aria-hidden="true"
            style={{
              left: `${jumpCue.fromFraction * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className="pointer-events-none absolute top-1/2 w-1.5 h-3 border border-amber-300 bg-slate-950"
          />
        )}

        <span
          aria-hidden="true"
          style={{
            left: `${fillPct}%`,
            transform: `translate(-50%, -50%) scale(${isDragging ? 1.15 : 1})`,
          }}
          className={`pointer-events-none absolute top-1/2 w-3 h-3 rounded-full border-2 border-slate-950 ${
            isDragging ? 'bg-cyan-200' : 'bg-sky-300'
          }`}
        />
      </div>

      {/* Inline Live Info */}
      <span
        data-testid={testId ? `${testId}-scrub-readout` : undefined}
        className={`shrink-0 px-1 h-4.5 rounded-xs font-mono-tabular tabular-nums text-[9px] leading-4.5 whitespace-nowrap max-w-[116px] truncate ${
          isDragging
            ? 'bg-cyan-500/25 text-cyan-100 border border-cyan-400/60 font-semibold'
            : jumpCue
              ? 'bg-[#1a1306] text-amber-100 border border-amber-400/70 font-semibold'
              : 'bg-slate-900/90 text-sky-200 border border-slate-700/70'
        }`}
      >
        {jumpCue && !isDragging
          ? jumpCue.label
          : `${activePage}/${totalCount}${activeLabel ? `·${activeLabel}` : `·${activePct}%`}`}
      </span>

      {/* Next */}
      <button
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={testId ? `${testId}-scrub-next` : undefined}
        disabled={currentIdx >= totalCount - 1}
        aria-label={usesSections ? '下一栏' : '下一页'}
        onClick={() => onStepPage(1)}
        className="w-5.5 h-5.5 shrink-0 rounded-xs border border-slate-700/80 bg-[#0d1527] hover:border-sky-400 text-slate-200 hover:text-white disabled:opacity-30 disabled:pointer-events-none flex items-center justify-center cursor-pointer transition-colors"
      >
        <ChevronRight className="w-3 h-3" />
      </button>
    </div>
  );
};

export interface InlineExpandablePageScrubberProps {
  bridge: PagedScrollBridge | null;
  isLight?: boolean;
  testId?: string;
  onDragStateChange?: (dragging: boolean) => void;
}

/**
 * Ultra-compact page scrubber embedded directly inside a fused mobile top bar.
 * At rest it fits between sibling header icons; the instant the user presses/drags
 * the track, its container expands to cover the entire parent <header> row for
 * high-precision full-width continuous scrubbing.
 */
export const InlineExpandablePageScrubber: React.FC<InlineExpandablePageScrubberProps> = ({
  bridge,
  isLight = false,
  testId = 'fused-header-scrubber',
  onDragStateChange,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragPreview, setDragPreview] = useState<ScrubTargetResult | null>(null);
  const bridgeRef = useRef(bridge);
  bridgeRef.current = bridge;

  const setDragging = useCallback(
    (next: boolean) => {
      setIsDragging(next);
      onDragStateChange?.(next);
    },
    [onDragStateChange],
  );

  const emitFromClientX = useCallback((clientX: number) => {
    const activeBridge = bridgeRef.current;
    const track = trackRef.current;
    if (!activeBridge || !track) return;
    const rect = track.getBoundingClientRect();
    const width = Math.max(1, rect.width);
    const frac = Math.max(0, Math.min(1, (clientX - rect.left) / width));
    const target = activeBridge.scrubToFraction(frac);
    setDragPreview(target);
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const handleMove = (ev: PointerEvent) => {
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) return;
      emitFromClientX(ev.clientX);
    };
    const handleEnd = (ev: PointerEvent) => {
      if (activePointerIdRef.current !== null && ev.pointerId !== activePointerIdRef.current) return;
      activePointerIdRef.current = null;
      setDragging(false);
      setDragPreview(null);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [emitFromClientX, isDragging, setDragging]);

  const metrics = bridge?.metrics;
  const usesSections = Boolean(bridge?.usesSections && bridge.sectionStops.length > 1);
  const stops = usesSections ? bridge!.sectionStops : [];
  const hasOverflow = Boolean(metrics?.hasOverflow);
  const jumpCue = bridge?.jumpCue ?? null;
  const totalCount = usesSections ? stops.length : (metrics?.totalPages ?? 1);
  const currentIdx = usesSections
    ? (bridge?.activeSectionIndex ?? 0)
    : (metrics?.currentPageIndex ?? 0);
  const activeFraction = isDragging && dragPreview ? dragPreview.fraction : (metrics?.progress ?? 0);
  const activePage = isDragging && dragPreview
    ? dragPreview.targetPage
    : (usesSections ? currentIdx + 1 : (metrics?.currentPage ?? 1));
  const activePct = isDragging && dragPreview
    ? dragPreview.progressPercent
    : Math.round((metrics?.progress ?? 0) * 100);
  const activeLabel = usesSections
    ? (isDragging && dragPreview && metrics
        ? stops[resolveActiveSectionIndex(stops, dragPreview.targetScrollOffset, metrics.maxScroll)]?.label
        : bridge?.activeSectionLabel) ?? null
    : null;
  const fillPct = Math.max(0, Math.min(100, activeFraction * 100));

  const tickFractions = usesSections
    ? stops.map((s) => s.fraction)
    : (totalCount > 1 && totalCount <= 24 && metrics && metrics.maxScroll > 0
        ? metrics.pageStops.slice(1, -1).map((stop) => stop / metrics.maxScroll)
        : []);

  const handleTrackPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!hasOverflow) return;
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    e.preventDefault();
    e.stopPropagation();
    activePointerIdRef.current = e.pointerId;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore pointer capture errors on synthetic events
    }
    setDragging(true);
    emitFromClientX(e.clientX);
  };

  if (!hasOverflow) {
    return (
      <div
        data-testid={testId}
        data-overflow="false"
        className={`flex-1 min-w-[36px] h-7 px-1 rounded-xs border flex items-center justify-center font-mono-tabular tabular-nums text-[10px] whitespace-nowrap select-none ${
          isLight
            ? 'border-slate-300/80 bg-slate-100/80 text-slate-500'
            : 'border-slate-800 bg-[#070b14]/80 text-slate-400'
        }`}
      >
        {bridge?.activeSectionLabel ? `1/1·${bridge.activeSectionLabel}` : '1/1'}
      </div>
    );
  }

  return (
    <div
      data-testid={testId}
      data-overflow="true"
      data-mode={usesSections ? 'sections' : 'pages'}
      data-dragging={isDragging ? 'true' : 'false'}
      data-page={`${activePage}/${totalCount}`}
      data-section={activeLabel ?? undefined}
      data-progress={activePct}
      data-radial-ignore="true"
      className={
        isDragging
          ? isLight
            ? 'pointer-events-auto absolute inset-0 z-50 px-1 flex items-center gap-1 bg-white/98 border-b border-sky-600 shadow-[0_6px_22px_rgba(2,132,199,0.22)] select-none text-slate-950'
            : 'pointer-events-auto absolute inset-0 z-50 px-1 flex items-center gap-1 bg-[#060d1c]/98 border-b border-cyan-400/75 shadow-[0_6px_22px_rgba(14,165,233,0.34)] select-none'
          : `relative flex-1 min-w-[78px] h-7 px-0.5 rounded-xs border flex items-center gap-0.5 select-none transition-colors ${
              isLight
                ? 'border-slate-300 bg-slate-100/95 text-slate-900'
                : 'border-sky-400/35 bg-[#070d1a]/92 text-sky-100'
            }`
      }
    >
      {/* Prev Block / Page */}
      <button
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={`${testId}-prev`}
        disabled={currentIdx <= 0}
        aria-label={usesSections ? '上一栏' : '上一页'}
        onClick={() => bridge?.stepPage(-1)}
        className={`shrink-0 rounded-xs flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none transition-colors ${
          isDragging
            ? isLight
              ? 'w-7 h-7 border border-slate-300 bg-slate-100 hover:border-sky-600 text-slate-900'
              : 'w-7 h-7 border border-slate-700 bg-[#0d1527] hover:border-cyan-400 text-slate-100'
            : isLight
              ? 'w-5 h-6 hover:bg-slate-200 text-slate-700'
              : 'w-5 h-6 hover:bg-slate-800 text-sky-200'
        }`}
      >
        <ChevronLeft className={isDragging ? 'w-4 h-4' : 'w-3 h-3'} />
      </button>

      {/* Single Persistent Track Node (pointer capture stays intact across resting -> expanded!) */}
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label={
          usesSections
            ? `拖动定位内容栏，当前 ${activePage}/${totalCount}${activeLabel ? ` ${activeLabel}` : ''}`
            : `拖动切换页面，当前第 ${activePage} 页，共 ${totalCount} 页`
        }
        aria-valuemin={1}
        aria-valuemax={totalCount}
        aria-valuenow={activePage}
        aria-valuetext={`${activePage}/${totalCount}${activeLabel ? ` ${activeLabel}` : ''} · ${activePct}%`}
        data-testid={`${testId}-track`}
        data-radial-ignore="true"
        onPointerDown={handleTrackPointerDown}
        onKeyDown={(e) => {
          if (e.key === 'ArrowLeft') {
            e.preventDefault();
            bridge?.stepPage(-1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            bridge?.stepPage(1);
          }
        }}
        style={{ touchAction: 'none' }}
        className={`relative flex-1 min-w-[34px] flex items-center cursor-ew-resize ${
          isDragging ? 'h-8' : 'h-6'
        }`}
      >
        {/* Rail */}
        <div
          className={`relative w-full rounded-full overflow-hidden ${
            isDragging
              ? 'h-2 bg-slate-800/95'
              : isLight
                ? 'h-1.5 bg-slate-300'
                : 'h-1.5 bg-slate-800'
          }`}
        >
          <div
            style={{ width: `${fillPct}%` }}
            className={`absolute inset-y-0 left-0 rounded-full ${
              isDragging
                ? 'bg-gradient-to-r from-sky-400 to-cyan-200'
                : isLight
                  ? 'bg-sky-600'
                  : 'bg-sky-400'
            }`}
          />
          {/* Low-GPU Directional Jump Span Line (origin -> destination) */}
          {jumpCue && !isDragging && (
            <div
              data-testid={`${testId}-jump-span`}
              data-jump-label={jumpCue.label}
              aria-hidden="true"
              style={{
                left: `${jumpCue.spanStartFraction * 100}%`,
                width: `${Math.max(2, (jumpCue.spanEndFraction - jumpCue.spanStartFraction) * 100)}%`,
              }}
              className={`pointer-events-none absolute inset-y-0 ${
                isLight ? 'bg-amber-500/90' : 'bg-amber-300/90'
              }`}
            />
          )}
          {tickFractions.map((frac, idx) => {
            const tickPct = Math.max(0.5, Math.min(99.5, frac * 100));
            const isActiveTick = usesSections && idx === activePage - 1;
            const isOriginTick = Boolean(jumpCue && !isDragging && usesSections && idx === jumpCue.fromIndex);
            return (
              <span
                key={idx}
                aria-hidden="true"
                style={{ left: `${tickPct}%` }}
                className={`pointer-events-none absolute top-0 bottom-0 -translate-x-1/2 ${
                  isActiveTick
                    ? isLight
                      ? 'w-[2px] bg-sky-900'
                      : 'w-[2px] bg-amber-300'
                    : isOriginTick
                      ? isLight
                        ? 'w-[2px] bg-amber-700'
                        : 'w-[2px] bg-amber-200'
                      : isDragging
                        ? 'w-[1.5px] bg-cyan-100/75'
                        : isLight
                          ? 'w-px bg-slate-700/70'
                          : 'w-px bg-sky-100/65'
                }`}
              />
            );
          })}
        </div>

        {/* Origin Anchor Marker when jumpCue is active */}
        {jumpCue && !isDragging && (
          <span
            aria-hidden="true"
            style={{
              left: `${jumpCue.fromFraction * 100}%`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`pointer-events-none absolute top-1/2 w-1.5 h-3 border ${
              isLight
                ? 'border-amber-700 bg-white'
                : 'border-amber-300 bg-slate-950'
            }`}
          />
        )}

        {/* Knob */}
        <span
          aria-hidden="true"
          style={{
            left: `${fillPct}%`,
            transform: `translate(-50%, -50%) scale(${isDragging ? 1.15 : 1})`,
          }}
          className={`pointer-events-none absolute top-1/2 rounded-full ${
            isDragging
              ? 'w-4 h-4 border-2 border-slate-950 bg-cyan-200'
              : isLight
                ? 'w-2.5 h-2.5 border border-white bg-sky-700'
                : 'w-2.5 h-2.5 border border-slate-950 bg-sky-300'
          }`}
        />

        {/* Resting Inline Compact Readout (shows jump direction like 01→04↓ briefly after jumping) */}
        {!isDragging && (
          <span
            data-testid={`${testId}-readout`}
            className={`pointer-events-none absolute right-0.5 -top-[1px] font-mono-tabular tabular-nums text-[8.5px] leading-none whitespace-nowrap px-0.5 rounded-[2px] ${
              jumpCue
                ? isLight
                  ? 'text-amber-950 bg-amber-100 font-semibold border border-amber-500/70'
                  : 'text-amber-100 bg-[#1a1306]/95 font-semibold border border-amber-400/70'
                : isLight
                  ? 'text-slate-700 bg-slate-100/90'
                  : 'text-sky-200/95 bg-[#070d1a]/88'
            }`}
          >
            {jumpCue ? jumpCue.label : `${activePage}/${totalCount}`}
          </span>
        )}
      </div>

      {/* Expanded Live Block Readout (visible during drag) */}
      {isDragging && (
        <span
          data-testid={`${testId}-expanded-readout`}
          className={`shrink-0 px-1.5 h-6 rounded-xs border font-mono-tabular tabular-nums text-[10px] leading-6 font-semibold whitespace-nowrap max-w-[160px] truncate ${
            isLight
              ? 'border-sky-600/70 bg-sky-100 text-sky-950'
              : 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
          }`}
        >
          {activePage}/{totalCount}
          {activeLabel ? `·${activeLabel}` : ''}
          {`·${activePct}%`}
        </span>
      )}

      {/* Next Block / Page */}
      <button
        type="button"
        tabIndex={-1}
        data-btn-raw="true"
        data-radial-ignore="true"
        data-testid={`${testId}-next`}
        disabled={currentIdx >= totalCount - 1}
        aria-label={usesSections ? '下一栏' : '下一页'}
        onClick={() => bridge?.stepPage(1)}
        className={`shrink-0 rounded-xs flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:pointer-events-none transition-colors ${
          isDragging
            ? isLight
              ? 'w-7 h-7 border border-slate-300 bg-slate-100 hover:border-sky-600 text-slate-900'
              : 'w-7 h-7 border border-slate-700 bg-[#0d1527] hover:border-cyan-400 text-slate-100'
            : isLight
              ? 'w-5 h-6 hover:bg-slate-200 text-slate-700'
              : 'w-5 h-6 hover:bg-slate-800 text-sky-200'
        }`}
      >
        <ChevronRight className={isDragging ? 'w-4 h-4' : 'w-3 h-3'} />
      </button>
    </div>
  );
};

export interface PagedScrollContainerProps {
  children: React.ReactNode;
  axis?: 'vertical' | 'horizontal';
  outwardSide?: ScrollbarOutwardSide;
  pagerPlacement?: PagerPlacement;
  /** CSS selector matching content block elements (e.g. "[data-scrub-section]") for block-aware scrubber stops */
  sectionSelector?: string;
  /** When true, < md uses the floating mini capsule pager & continuous scrubber while md:+ keeps pagerPlacement */
  mobileFloatingScrubber?: boolean;
  /** When true, suppresses rendering the bottom floating capsule on < md (used when fused top bar hosts the scrubber) */
  hideMobileFloatingScrubber?: boolean;
  /** Emits a live paging/scrub bridge for external fused headers */
  onMetricsBridgeChange?: (bridge: PagedScrollBridge | null) => void;
  /** Emitted continuously when scrubbing or stepping pages via the floating scrubber */
  onPageScrub?: (target: ScrubTargetResult) => void;
  /** Optional stepping strategy override (snap_tile | continuous_px | page) */
  scrollStrategy?: ScrubberScrollStrategy;
  /** Pixel step increment when scrollStrategy === 'continuous_px' */
  stepPx?: number;
  pageOverlapPx?: number;
  maxRestingPx?: number;
  /** Wrapper classes (controls outer flex/size/background/border; NEVER put overflow-hidden here when outward drag is desired) */
  className?: string;
  /** Inner scroll viewport classes (padding/spacing/gap; overflow + no-scrollbar applied automatically) */
  viewportClassName?: string;
  testId?: string;
  ariaLabel?: string;
  scrollRefExternal?: React.RefObject<HTMLDivElement | null>;
  dataRadialGroup?: string;
  dataRadialScrollHost?: boolean;
  /** Allow dragging anywhere inside the scrollport (even over buttons) to scroll without triggering fluid radial drag */
  dragToScroll?: boolean;
  /** Append serene extra bottom overscroll art space so the final item can always scroll to the top */
  bottomOverscroll?: boolean;
}

export const PagedScrollContainer: React.FC<PagedScrollContainerProps> = ({
  children,
  axis = 'vertical',
  outwardSide = axis === 'vertical' ? 'right' : 'bottom',
  pagerPlacement = 'footer',
  sectionSelector,
  mobileFloatingScrubber = false,
  hideMobileFloatingScrubber = false,
  onMetricsBridgeChange,
  onPageScrub,
  scrollStrategy = 'snap_tile',
  stepPx = DEFAULT_SCRUBBER_RAIL_PREFS.stepPx,
  pageOverlapPx = 16,
  maxRestingPx = 3.5,
  className = '',
  viewportClassName = '',
  testId,
  ariaLabel,
  scrollRefExternal,
  dataRadialGroup,
  dataRadialScrollHost,
  dragToScroll = false,
  bottomOverscroll = false,
}) => {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = scrollRefExternal ?? internalRef;
  const dragScrollStateRef = useRef<{
    pointerId: number;
    startCoord: number;
    startCross: number;
    startScrollPos: number;
    maxScroll: number;
    engaged: boolean;
  } | null>(null);
  const suppressDragClickUntilRef = useRef<number>(0);
  const [dragArmed, setDragArmed] = useState(false);
  const [isDragScrolling, setIsDragScrolling] = useState(false);

  const [snapshot, setSnapshot] = useState({
    scrollPos: 0,
    clientSize: 100,
    scrollSize: 100,
    overscrollTailSpanPx: 0,
    crossSpanPx: 100,
    rawSections: [] as Array<{ id: string; label: string; offsetPx: number; spanPx: number }>,
  });

  const isVertical = axis === 'vertical';

  const measure = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nextScrollPos = isVertical ? el.scrollTop : el.scrollLeft;
    const nextClientSize = Math.max(1, isVertical ? el.clientHeight : el.clientWidth);
    const nextScrollSize = Math.max(nextClientSize, isVertical ? el.scrollHeight : el.scrollWidth);
    const nextCrossSpan = Math.max(1, isVertical ? el.clientWidth : el.clientHeight);
    const nextOverscrollTailSpanPx =
      isVertical && bottomOverscroll
        ? measureOverscrollTailSpanPx(el, nextScrollSize)
        : 0;

    let nextRawSections: Array<{ id: string; label: string; offsetPx: number; spanPx: number }> = [];
    if (sectionSelector && isVertical) {
      const containerRect = el.getBoundingClientRect();
      const nodes = el.querySelectorAll<HTMLElement>(sectionSelector);
      nodes.forEach((node, idx) => {
        if (node.offsetParent === null) return;
        const rect = node.getBoundingClientRect();
        const offsetPx = rect.top - containerRect.top + el.scrollTop;
        const spanPx = Math.max(12, rect.height);
        const label =
          node.getAttribute('data-scrub-section')?.trim() ||
          node.getAttribute('aria-label')?.trim() ||
          `栏 ${idx + 1}`;
        nextRawSections.push({
          id: node.id || `sec-${idx}-${label}`,
          label,
          offsetPx,
          spanPx,
        });
      });
    }

    setSnapshot((prev) => {
      const sectionsSame =
        prev.rawSections.length === nextRawSections.length &&
        prev.rawSections.every(
          (s, i) =>
            s.label === nextRawSections[i].label &&
            Math.abs(s.offsetPx - nextRawSections[i].offsetPx) < 1 &&
            Math.abs(s.spanPx - nextRawSections[i].spanPx) < 1,
        );
      if (
        Math.abs(prev.scrollPos - nextScrollPos) < 0.5 &&
        prev.clientSize === nextClientSize &&
        prev.scrollSize === nextScrollSize &&
        prev.overscrollTailSpanPx === nextOverscrollTailSpanPx &&
        prev.crossSpanPx === nextCrossSpan &&
        sectionsSame
      ) {
        return prev;
      }
      return {
        scrollPos: nextScrollPos,
        clientSize: nextClientSize,
        scrollSize: nextScrollSize,
        overscrollTailSpanPx: nextOverscrollTailSpanPx,
        crossSpanPx: nextCrossSpan,
        rawSections: sectionsSame ? prev.rawSections : nextRawSections,
      };
    });
  }, [bottomOverscroll, isVertical, scrollRef, sectionSelector]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    measure();

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => measure());
      ro.observe(el);
    }
    let mo: MutationObserver | null = null;
    if (typeof MutationObserver !== 'undefined') {
      mo = new MutationObserver(() => measure());
      mo.observe(el, { childList: true, subtree: true, attributes: false });
    }
    window.addEventListener('resize', measure);
    return () => {
      ro?.disconnect();
      mo?.disconnect();
      window.removeEventListener('resize', measure);
    };
  }, [measure, scrollRef]);

  const progressMaxScroll = useMemo(
    () =>
      computeContentProgressMaxScroll({
        clientSize: snapshot.clientSize,
        scrollSize: snapshot.scrollSize,
        overscrollTailSpanPx: snapshot.overscrollTailSpanPx,
        sectionOffsets: sectionSelector
          ? snapshot.rawSections.map((s) => s.offsetPx)
          : undefined,
      }),
    [
      sectionSelector,
      snapshot.clientSize,
      snapshot.overscrollTailSpanPx,
      snapshot.rawSections,
      snapshot.scrollSize,
    ],
  );

  const effectiveContentScrollSize = useMemo(
    () =>
      progressMaxScroll > 0
        ? Math.max(
            snapshot.clientSize + progressMaxScroll,
            snapshot.scrollSize - snapshot.overscrollTailSpanPx,
          )
        : snapshot.clientSize,
    [
      progressMaxScroll,
      snapshot.clientSize,
      snapshot.overscrollTailSpanPx,
      snapshot.scrollSize,
    ],
  );

  const metrics = useMemo(
    () =>
      computePagedScrollMetrics({
        scrollPos: snapshot.scrollPos,
        clientSize: snapshot.clientSize,
        scrollSize: effectiveContentScrollSize,
        pageOverlapPx,
      }),
    [effectiveContentScrollSize, pageOverlapPx, snapshot.clientSize, snapshot.scrollPos],
  );

  const sectionStops = useMemo(
    () =>
      sectionSelector
        ? buildSectionStops(
            snapshot.rawSections,
            metrics.maxScroll,
            effectiveContentScrollSize,
          )
        : [],
    [effectiveContentScrollSize, metrics.maxScroll, sectionSelector, snapshot.rawSections],
  );

  const usesSections = sectionStops.length > 1;
  const activeSectionIndex = useMemo(
    () =>
      sectionStops.length > 0
        ? resolveActiveSectionIndex(sectionStops, snapshot.scrollPos, metrics.maxScroll)
        : 0,
    [metrics.maxScroll, sectionStops, snapshot.scrollPos],
  );
  const activeSectionLabel = sectionStops[activeSectionIndex]?.label ?? null;

  const { effectiveBehavior, simulatedActive, physics } = useUiScrollMode();
  const simScroll = useSimulatedSmoothScroll(scrollRef, {
    axis,
    enabled: simulatedActive,
    physics,
    scrollStrategy,
    stepPx,
    pageOverlapPx,
    wheelBehavior: effectiveBehavior,
    getSectionStops: () => sectionStops.map((s) => s.offsetPx),
    onFrameScroll: measure,
  });
  const [railPrefs, setRailPrefs] = useState<ScrubberRailPrefs>(() => loadScrubberRailPrefs());
  useEffect(() => subscribeScrubberRailPrefs((next) => setRailPrefs(next)), []);
  const jumpTrackingRule = resolveJumpTrackingRule(railPrefs.jumpTrackingMode);
  const [jumpCue, setJumpCue] = useState<ScrollJumpCue | null>(null);
  const jumpCueTimerRef = useRef<number | null>(null);
  const programmaticScrollRef = useRef(false);
  const programmaticScrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (jumpCueTimerRef.current !== null) window.clearTimeout(jumpCueTimerRef.current);
      if (programmaticScrollTimerRef.current !== null) window.clearTimeout(programmaticScrollTimerRef.current);
    };
  }, []);

  const emitJumpCue = useCallback(
    (fromIdx: number, toIdx: number, fromFrac: number, toFrac: number, total: number) => {
      const cue = computeScrollJumpCue({
        fromIndex: fromIdx,
        toIndex: toIdx,
        fromFraction: fromFrac,
        toFraction: toFrac,
        totalCount: total,
      });
      if (!cue) return;
      setJumpCue(cue);
      if (jumpCueTimerRef.current !== null) window.clearTimeout(jumpCueTimerRef.current);
      jumpCueTimerRef.current = window.setTimeout(() => {
        setJumpCue(null);
        jumpCueTimerRef.current = null;
      }, 1800);
    },
    [],
  );

  const markProgrammatic = useCallback((durationMs: number) => {
    programmaticScrollRef.current = true;
    if (programmaticScrollTimerRef.current !== null) {
      window.clearTimeout(programmaticScrollTimerRef.current);
    }
    programmaticScrollTimerRef.current = window.setTimeout(() => {
      programmaticScrollRef.current = false;
      programmaticScrollTimerRef.current = null;
    }, durationMs);
  }, []);

  const goToPage = useCallback(
    (pageIdx: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const total = usesSections ? sectionStops.length : metrics.totalPages;
      const fromIdx = usesSections ? activeSectionIndex : metrics.currentPageIndex;
      const targetIdx = Math.max(0, Math.min(total - 1, Math.round(pageIdx)));
      const offset = usesSections
        ? (sectionStops[targetIdx]?.offsetPx ?? 0)
        : resolvePageTargetOffset(metrics, targetIdx);
      const fromFrac = metrics.progress;
      const toFrac = metrics.maxScroll > 0 ? Math.max(0, Math.min(1, offset / metrics.maxScroll)) : 0;
      emitJumpCue(fromIdx, targetIdx, fromFrac, toFrac, total);
      markProgrammatic(effectiveBehavior === 'smooth' || simulatedActive ? 460 : 80);
      if (simulatedActive) {
        simScroll.scrollToTarget(offset);
        return;
      }
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? offset : undefined,
          left: !isVertical ? offset : undefined,
          behavior: effectiveBehavior,
        });
      } else {
        if (isVertical) el.scrollTop = offset;
        else el.scrollLeft = offset;
      }
      if (effectiveBehavior === 'auto') measure();
    },
    [
      activeSectionIndex,
      effectiveBehavior,
      emitJumpCue,
      isVertical,
      markProgrammatic,
      measure,
      metrics,
      scrollRef,
      sectionStops,
      simScroll,
      simulatedActive,
      usesSections,
    ],
  );

  const stepPage = useCallback(
    (delta: -1 | 1) => {
      const el = scrollRef.current;
      if (!el) return;
      const total = usesSections ? sectionStops.length : metrics.totalPages;
      const fromIdx = usesSections ? activeSectionIndex : metrics.currentPageIndex;

      let offset = 0;
      let targetIdx = fromIdx;
      if (scrollStrategy === 'continuous_px') {
        offset = computeFixedPixelStepOffset(
          Math.min(snapshot.scrollPos, metrics.maxScroll),
          metrics.maxScroll,
          delta,
          stepPx,
        );
        targetIdx = usesSections
          ? resolveActiveSectionIndex(sectionStops, offset, metrics.maxScroll)
          : Math.max(0, Math.min(total - 1, fromIdx + delta));
      } else if (scrollStrategy === 'page' || !usesSections) {
        offset = computeSteppedPageOffset(metrics, delta);
        targetIdx = usesSections
          ? resolveActiveSectionIndex(sectionStops, offset, metrics.maxScroll)
          : Math.max(0, Math.min(total - 1, fromIdx + delta));
      } else {
        targetIdx = Math.max(0, Math.min(total - 1, fromIdx + delta));
        offset = sectionStops[targetIdx]?.offsetPx ?? 0;
      }

      const fromFrac = metrics.progress;
      const toFrac = metrics.maxScroll > 0 ? Math.max(0, Math.min(1, offset / metrics.maxScroll)) : 0;
      emitJumpCue(fromIdx, targetIdx, fromFrac, toFrac, total);
      markProgrammatic(effectiveBehavior === 'smooth' || simulatedActive ? 560 : 80);
      if (simulatedActive) {
        if (scrollStrategy === 'continuous_px') {
          simScroll.applyImpulse(delta * stepPx);
        } else {
          simScroll.scrollToTarget(offset);
        }
        return;
      }
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? offset : undefined,
          left: !isVertical ? offset : undefined,
          behavior: effectiveBehavior,
        });
      } else {
        if (isVertical) el.scrollTop = offset;
        else el.scrollLeft = offset;
      }
      if (effectiveBehavior === 'auto') measure();
    },
    [
      activeSectionIndex,
      effectiveBehavior,
      emitJumpCue,
      isVertical,
      markProgrammatic,
      measure,
      metrics,
      scrollRef,
      scrollStrategy,
      sectionStops,
      simScroll,
      simulatedActive,
      snapshot.scrollPos,
      stepPx,
      usesSections,
    ],
  );

  const handleScrubToOffset = useCallback(
    (target: ScrubTargetResult) => {
      const el = scrollRef.current;
      const total = usesSections ? sectionStops.length : metrics.totalPages;
      const fromIdx = usesSections ? activeSectionIndex : metrics.currentPageIndex;
      const toIdx = usesSections
        ? resolveActiveSectionIndex(sectionStops, target.targetScrollOffset, metrics.maxScroll)
        : target.targetPageIndex;
      emitJumpCue(fromIdx, toIdx, metrics.progress, target.fraction, total);
      markProgrammatic(120);
      simScroll.cancelMomentum();
      if (el) {
        const clamped = Math.max(0, Math.min(metrics.maxScroll, target.targetScrollOffset));
        if (isVertical) el.scrollTop = clamped;
        else el.scrollLeft = clamped;
      }
      measure();
      onPageScrub?.(target);
    },
    [
      activeSectionIndex,
      emitJumpCue,
      isVertical,
      markProgrammatic,
      measure,
      metrics.currentPageIndex,
      metrics.maxScroll,
      metrics.progress,
      metrics.totalPages,
      onPageScrub,
      scrollRef,
      sectionStops,
      simScroll,
      usesSections,
    ],
  );

  const scrubToFraction = useCallback(
    (fraction: number): ScrubTargetResult => {
      const target = usesSections
        ? computeSectionScrubTarget(metrics, sectionStops, fraction)
        : computeScrubTargetFromFraction(metrics, fraction);
      handleScrubToOffset(target);
      return target;
    },
    [handleScrubToOffset, metrics, sectionStops, usesSections],
  );

  useEffect(() => {
    if (!onMetricsBridgeChange) return;
    onMetricsBridgeChange({
      metrics,
      sectionStops,
      activeSectionIndex,
      activeSectionLabel,
      usesSections,
      jumpCue,
      stepPage,
      goToPage,
      scrubToFraction,
    });
  }, [
    activeSectionIndex,
    activeSectionLabel,
    goToPage,
    jumpCue,
    metrics,
    onMetricsBridgeChange,
    scrubToFraction,
    sectionStops,
    stepPage,
    usesSections,
  ]);

  useEffect(() => {
    if (!onMetricsBridgeChange) return;
    return () => {
      onMetricsBridgeChange(null);
    };
  }, [onMetricsBridgeChange]);

  useEffect(() => {
    if (!dragArmed || !dragToScroll) return;
    const handleMove = (ev: PointerEvent) => {
      const ds = dragScrollStateRef.current;
      const el = scrollRef.current;
      if (!ds || !el || ev.pointerId !== ds.pointerId) return;
      const coord = isVertical ? ev.clientY : ev.clientX;
      const cross = isVertical ? ev.clientX : ev.clientY;
      const delta = coord - ds.startCoord;
      const crossDelta = cross - ds.startCross;
      if (!ds.engaged) {
        if (Math.abs(delta) >= 5 && Math.abs(delta) >= Math.abs(crossDelta) * 0.8) {
          ds.engaged = true;
          setIsDragScrolling(true);
          simScroll.cancelMomentum();
        }
      }
      if (ds.engaged) {
        const nextPos = Math.max(0, Math.min(ds.maxScroll, ds.startScrollPos - delta));
        if (isVertical) el.scrollTop = nextPos;
        else el.scrollLeft = nextPos;
        measure();
      }
    };
    const handleEnd = (ev: PointerEvent) => {
      const ds = dragScrollStateRef.current;
      if (!ds || ev.pointerId !== ds.pointerId) return;
      if (ds.engaged) {
        suppressDragClickUntilRef.current = performance.now() + 260;
      }
      dragScrollStateRef.current = null;
      setDragArmed(false);
      setIsDragScrolling(false);
    };
    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [dragArmed, dragToScroll, isVertical, measure, scrollRef, simScroll]);

  const handleViewportPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!dragToScroll) return;
      // Native touch pan handles touch scrolling seamlessly via touch-action; handle mouse/pen drag here
      if (e.pointerType === 'touch' || e.button !== 0) return;
      const target = e.target as Element | null;
      if (
        target &&
        target.closest(
          'input, textarea, select, [contenteditable="true"], [role="slider"], [data-slider-workbench-host="true"], [data-radial-pull="true"], [data-testid="custom-paged-scrollbar"]',
        )
      ) {
        return;
      }
      const el = scrollRef.current;
      if (!el) return;
      const maxScroll = Math.max(
        0,
        isVertical ? el.scrollHeight - el.clientHeight : el.scrollWidth - el.clientWidth,
      );
      if (maxScroll <= 1) return;
      dragScrollStateRef.current = {
        pointerId: e.pointerId,
        startCoord: isVertical ? e.clientY : e.clientX,
        startCross: isVertical ? e.clientX : e.clientY,
        startScrollPos: isVertical ? el.scrollTop : el.scrollLeft,
        maxScroll,
        engaged: false,
      };
      setDragArmed(true);
    },
    [dragToScroll, isVertical, scrollRef],
  );

  const handleViewportClickCapture = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (performance.now() < suppressDragClickUntilRef.current) {
      suppressDragClickUntilRef.current = 0;
      e.preventDefault();
      e.stopPropagation();
    }
  }, []);

  const showEnds = pagerPlacement === 'ends' && metrics.hasOverflow;
  const showFooter = pagerPlacement === 'footer' && metrics.hasOverflow;
  const showFloatingAlways = pagerPlacement === 'floating_scrubber' && metrics.hasOverflow;
  const showFloatingMobile =
    mobileFloatingScrubber &&
    !hideMobileFloatingScrubber &&
    !showFloatingAlways &&
    metrics.hasOverflow;

  return (
    <div
      data-testid={testId}
      data-drag-scroll={dragToScroll ? 'true' : undefined}
      data-drag-scroll-axis={dragToScroll ? axis : undefined}
      data-allow-edge-scroll={dragToScroll ? 'true' : undefined}
      className={`relative flex ${isVertical ? 'flex-col' : 'flex-row items-center'} min-h-0 min-w-0 ${className}`}
    >
      {/* Top / Left Quick Page-Back Button (for narrow tool rails & strips) */}
      {showEnds && (
        <button
          type="button"
          tabIndex={-1}
          data-radial-ignore="true"
          disabled={metrics.currentPageIndex <= 0}
          data-testid={testId ? `${testId}-page-prev` : undefined}
          title={`上一页 (${metrics.currentPage}/${metrics.totalPages})`}
          aria-label="上一页"
          onClick={() => stepPage(-1)}
          className={`shrink-0 p-0 m-0 flex items-center justify-center bg-[#0b111f] text-sky-300 hover:bg-sky-950/80 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer ${
            isVertical
              ? 'w-full h-4 px-0 py-0 border-b border-slate-800/90'
              : 'h-full w-4 border-r border-slate-800/90'
          }`}
        >
          {isVertical ? <ChevronUp className="w-3 h-3" /> : <ChevronLeft className="w-3 h-3" />}
        </button>
      )}

      {/* Main Scrollport (hides native OS scrollbar completely via .no-scrollbar) */}
      <div className="relative flex-1 min-h-0 min-w-0 flex flex-col">
        <div
          ref={scrollRef}
          aria-label={ariaLabel}
          onScroll={() => {
            measure();
          }}
          onPointerDown={handleViewportPointerDown}
          onClickCapture={handleViewportClickCapture}
          data-radial-group={dataRadialGroup}
          data-radial-scroll-host={dataRadialScrollHost || dragToScroll ? 'true' : undefined}
          data-drag-scroll={dragToScroll ? 'true' : undefined}
          data-drag-scroll-axis={dragToScroll ? axis : undefined}
          data-allow-edge-scroll={dragToScroll ? 'true' : undefined}
          className={`flex-1 min-h-0 min-w-0 no-scrollbar ${
            isVertical ? 'overflow-y-auto overflow-x-hidden' : 'overflow-x-auto overflow-y-hidden'
          } ${isDragScrolling ? 'cursor-grabbing' : ''} ${viewportClassName}`}
        >
          {children}
          {isVertical && bottomOverscroll && (
            <BottomOverscrollSanctuary
              compact
              testId={testId ? `${testId}-overscroll` : undefined}
            />
          )}
        </div>

        {/* Custom <=1% Resting Outward-Expanding Scrollbar Track */}
        <PagedScrollTrack
          scrollRef={scrollRef}
          axis={axis}
          outwardSide={outwardSide}
          pageOverlapPx={pageOverlapPx}
          metrics={metrics}
          crossSpanPx={snapshot.crossSpanPx}
          maxRestingPx={maxRestingPx}
        />
      </div>

      {/* Bottom / Right Quick Page-Next + Page Counter (for narrow tool rails & strips) */}
      {showEnds && (
        <button
          type="button"
          tabIndex={-1}
          data-radial-ignore="true"
          data-testid={testId ? `${testId}-page-next` : undefined}
          title={
            metrics.currentPage < metrics.totalPages
              ? `下一页 (${metrics.currentPage}/${metrics.totalPages})`
              : `回到第 1 页 (${metrics.currentPage}/${metrics.totalPages})`
          }
          aria-label="翻页"
          onClick={() => {
            if (metrics.currentPageIndex >= metrics.totalPages - 1) {
              goToPage(0);
            } else {
              stepPage(1);
            }
          }}
          className={`shrink-0 p-0 m-0 flex items-center justify-center gap-0.5 bg-[#0b111f] text-sky-300 hover:bg-sky-950/80 hover:text-white transition-colors cursor-pointer font-mono-tabular text-[8.5px] ${
            isVertical
              ? 'w-full h-4.5 px-0 py-0 border-t border-slate-800/90'
              : 'h-full px-1 border-l border-slate-800/90'
          }`}
        >
          <span>
            {metrics.currentPage}/{metrics.totalPages}
          </span>
          {isVertical ? (
            <ChevronDown className="w-2.5 h-2.5 shrink-0" />
          ) : (
            <ChevronRight className="w-2.5 h-2.5 shrink-0" />
          )}
        </button>
      )}

      {/* Dedicated Non-Overlapping Footer Pager Strip for Multi-Page / Section-Indexed Inspectors */}
      {showFooter && (
        <div
          data-testid={testId ? `${testId}-pager-footer` : undefined}
          data-radial-ignore="true"
          className={`shrink-0 h-[22px] border-t border-slate-800/90 bg-[#070b14] px-1 items-center justify-between gap-1 text-[9.5px] select-none ${
            mobileFloatingScrubber ? 'hidden md:flex' : 'flex'
          }`}
        >
          <button
            type="button"
            tabIndex={-1}
            disabled={(usesSections ? activeSectionIndex : metrics.currentPageIndex) <= 0}
            onClick={() => stepPage(-1)}
            className="h-4 px-1 rounded-xs border border-slate-800 bg-[#0b111f] hover:border-sky-400/70 text-slate-300 hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ChevronLeft className="w-2.5 h-2.5" />
            <span>{usesSections ? '上栏' : '上页'}</span>
          </button>

          <div className="flex items-center gap-0.5 min-w-0 overflow-x-auto no-scrollbar">
            {usesSections ? (
              sectionStops.map((stop, idx) => {
                const active = idx === activeSectionIndex;
                return (
                  <button
                    key={stop.id}
                    type="button"
                    tabIndex={-1}
                    title={`跳至「${stop.label}」`}
                    onClick={() => goToPage(idx)}
                    className={`h-4 px-1.5 rounded-xs font-mono-tabular text-[9px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
                    }`}
                  >
                    {idx + 1}·{stop.label}
                  </button>
                );
              })
            ) : metrics.totalPages <= 7 ? (
              metrics.pageStops.map((_, idx) => {
                const active = idx === metrics.currentPageIndex;
                return (
                  <button
                    key={idx}
                    type="button"
                    tabIndex={-1}
                    title={`跳至第 ${idx + 1} 页`}
                    onClick={() => goToPage(idx)}
                    className={`h-3.5 min-w-[16px] px-1 rounded-xs font-mono-tabular text-[9px] cursor-pointer transition-colors ${
                      active
                        ? 'bg-sky-500 text-slate-950 font-bold'
                        : 'bg-slate-800/80 text-slate-400 hover:text-white hover:bg-slate-700'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })
            ) : (
              <span className="font-mono-tabular text-[10px] text-cyan-200 whitespace-nowrap">
                第 {metrics.currentPage} / {metrics.totalPages} 页
              </span>
            )}
          </div>

          <button
            type="button"
            tabIndex={-1}
            disabled={
              usesSections
                ? activeSectionIndex >= sectionStops.length - 1
                : metrics.currentPageIndex >= metrics.totalPages - 1
            }
            onClick={() => stepPage(1)}
            className="h-4 px-1 rounded-xs border border-slate-800 bg-[#0b111f] hover:border-sky-400/70 text-slate-300 hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{usesSections ? '下栏' : '下页'}</span>
            <ChevronRight className="w-2.5 h-2.5" />
          </button>
        </div>
      )}

      {/* Compact All-in-One Floating Mini Pager & Continuous Scrubber Slider */}
      {(showFloatingAlways || showFloatingMobile) && (
        <FloatingScrubberPager
          metrics={metrics}
          sectionStops={usesSections ? sectionStops : undefined}
          activeSectionIndex={usesSections ? activeSectionIndex : undefined}
          jumpCue={jumpTrackingRule.showSeamAndBannerCues ? jumpCue : null}
          testId={testId}
          className={showFloatingMobile ? 'flex md:hidden' : 'flex'}
          onStepPage={(delta) => {
            if (usesSections) {
              const nextIdx = Math.max(
                0,
                Math.min(sectionStops.length - 1, activeSectionIndex + delta),
              );
              const offset = sectionStops[nextIdx]?.offsetPx ?? 0;
              const frac = metrics.maxScroll > 0 ? offset / metrics.maxScroll : 0;
              onPageScrub?.(computeSectionScrubTarget(metrics, sectionStops, frac));
              stepPage(delta);
              return;
            }
            const nextIdx = Math.max(
              0,
              Math.min(metrics.pageStops.length - 1, metrics.currentPageIndex + delta),
            );
            const offset = metrics.pageStops[nextIdx] ?? 0;
            const frac = metrics.maxScroll > 0 ? offset / metrics.maxScroll : 0;
            onPageScrub?.(computeScrubTargetFromFraction(metrics, frac));
            stepPage(delta);
          }}
          onScrubToOffset={handleScrubToOffset}
        />
      )}
    </div>
  );
};
