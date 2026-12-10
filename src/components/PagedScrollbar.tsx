import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from 'lucide-react';
import {
  computeDragScrollFromDelta,
  computeExpandedScrollbarThicknessPx,
  computePagedScrollMetrics,
  computeRestingScrollbarThicknessPx,
  computeSteppedPageOffset,
  computeTrackClickPageJump,
  PagedScrollMetrics,
  resolvePageTargetOffset,
} from '../engine/customScrollbar';

export type ScrollbarOutwardSide = 'right' | 'left' | 'bottom' | 'top';
export type PagerPlacement = 'none' | 'ends' | 'footer';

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
  const restingPx = computeRestingScrollbarThicknessPx(crossSpanPx, maxRestingPx);
  const expandedPx = computeExpandedScrollbarThicknessPx(restingPx, 8, 10);
  const activeThicknessPx = isDragging ? expandedPx : restingPx;

  const scrollToOffset = useCallback(
    (targetPx: number, smooth: boolean) => {
      const el = scrollRef.current;
      if (!el) return;
      const clamped = Math.max(0, Math.min(metrics.maxScroll, targetPx));
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? clamped : undefined,
          left: !isVertical ? clamped : undefined,
          behavior: smooth ? 'smooth' : 'auto',
        });
      } else {
        if (isVertical) el.scrollTop = clamped;
        else el.scrollLeft = clamped;
      }
    },
    [isVertical, metrics.maxScroll, scrollRef],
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

export interface PagedScrollContainerProps {
  children: React.ReactNode;
  axis?: 'vertical' | 'horizontal';
  outwardSide?: ScrollbarOutwardSide;
  pagerPlacement?: PagerPlacement;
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
}

export const PagedScrollContainer: React.FC<PagedScrollContainerProps> = ({
  children,
  axis = 'vertical',
  outwardSide = axis === 'vertical' ? 'right' : 'bottom',
  pagerPlacement = 'footer',
  pageOverlapPx = 16,
  maxRestingPx = 3.5,
  className = '',
  viewportClassName = '',
  testId,
  ariaLabel,
  scrollRefExternal,
  dataRadialGroup,
  dataRadialScrollHost,
}) => {
  const internalRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = scrollRefExternal ?? internalRef;

  const [snapshot, setSnapshot] = useState({
    scrollPos: 0,
    clientSize: 100,
    scrollSize: 100,
    crossSpanPx: 100,
  });

  const isVertical = axis === 'vertical';

  const measure = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const nextScrollPos = isVertical ? el.scrollTop : el.scrollLeft;
    const nextClientSize = Math.max(1, isVertical ? el.clientHeight : el.clientWidth);
    const nextScrollSize = Math.max(nextClientSize, isVertical ? el.scrollHeight : el.scrollWidth);
    const nextCrossSpan = Math.max(1, isVertical ? el.clientWidth : el.clientHeight);
    setSnapshot((prev) => {
      if (
        Math.abs(prev.scrollPos - nextScrollPos) < 0.5 &&
        prev.clientSize === nextClientSize &&
        prev.scrollSize === nextScrollSize &&
        prev.crossSpanPx === nextCrossSpan
      ) {
        return prev;
      }
      return {
        scrollPos: nextScrollPos,
        clientSize: nextClientSize,
        scrollSize: nextScrollSize,
        crossSpanPx: nextCrossSpan,
      };
    });
  }, [isVertical, scrollRef]);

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

  const metrics = useMemo(
    () =>
      computePagedScrollMetrics({
        scrollPos: snapshot.scrollPos,
        clientSize: snapshot.clientSize,
        scrollSize: snapshot.scrollSize,
        pageOverlapPx,
      }),
    [pageOverlapPx, snapshot.clientSize, snapshot.scrollPos, snapshot.scrollSize],
  );

  const goToPage = useCallback(
    (pageIdx: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const offset = resolvePageTargetOffset(metrics, pageIdx);
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? offset : undefined,
          left: !isVertical ? offset : undefined,
          behavior: 'smooth',
        });
      } else {
        if (isVertical) el.scrollTop = offset;
        else el.scrollLeft = offset;
      }
    },
    [isVertical, metrics, scrollRef],
  );

  const stepPage = useCallback(
    (delta: -1 | 1) => {
      const el = scrollRef.current;
      if (!el) return;
      const offset = computeSteppedPageOffset(metrics, delta);
      if (typeof el.scrollTo === 'function') {
        el.scrollTo({
          top: isVertical ? offset : undefined,
          left: !isVertical ? offset : undefined,
          behavior: 'smooth',
        });
      } else {
        if (isVertical) el.scrollTop = offset;
        else el.scrollLeft = offset;
      }
    },
    [isVertical, metrics, scrollRef],
  );

  const showEnds = pagerPlacement === 'ends' && metrics.hasOverflow;
  const showFooter = pagerPlacement === 'footer' && metrics.hasOverflow;

  return (
    <div
      data-testid={testId}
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
          className={`shrink-0 flex items-center justify-center bg-[#0b111f] text-sky-300 hover:bg-sky-950/80 hover:text-white disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer ${
            isVertical
              ? 'w-full h-4 border-b border-slate-800/90'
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
          onScroll={measure}
          data-radial-group={dataRadialGroup}
          data-radial-scroll-host={dataRadialScrollHost ? 'true' : undefined}
          className={`flex-1 min-h-0 min-w-0 no-scrollbar ${
            isVertical ? 'overflow-y-auto overflow-x-hidden' : 'overflow-x-auto overflow-y-hidden'
          } ${viewportClassName}`}
        >
          {children}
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
          className={`shrink-0 flex items-center justify-center gap-0.5 bg-[#0b111f] text-sky-300 hover:bg-sky-950/80 hover:text-white transition-colors cursor-pointer font-mono-tabular text-[8.5px] ${
            isVertical
              ? 'w-full h-4.5 border-t border-slate-800/90'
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

      {/* Dedicated Non-Overlapping Footer Pager Strip for Multi-Page Inspectors & Drawers */}
      {showFooter && (
        <div
          data-testid={testId ? `${testId}-pager-footer` : undefined}
          data-radial-ignore="true"
          className="shrink-0 h-[22px] border-t border-slate-800/90 bg-[#070b14] px-2 flex items-center justify-between gap-1.5 text-[10px] select-none"
        >
          <button
            type="button"
            tabIndex={-1}
            disabled={metrics.currentPageIndex <= 0}
            onClick={() => stepPage(-1)}
            className="h-4 px-1.5 rounded-xs border border-slate-800 bg-[#0b111f] hover:border-sky-400/70 text-slate-300 hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
          >
            <ChevronLeft className="w-2.5 h-2.5" />
            <span>上页</span>
          </button>

          <div className="flex items-center gap-1 min-w-0 overflow-hidden">
            {metrics.totalPages <= 7 ? (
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
            disabled={metrics.currentPageIndex >= metrics.totalPages - 1}
            onClick={() => stepPage(1)}
            className="h-4 px-1.5 rounded-xs border border-slate-800 bg-[#0b111f] hover:border-sky-400/70 text-slate-300 hover:text-white disabled:opacity-35 disabled:pointer-events-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
          >
            <span>下页</span>
            <ChevronRight className="w-2.5 h-2.5" />
          </button>
        </div>
      )}
    </div>
  );
};
