export const MAX_SCROLLBAR_CONTENT_RATIO = 0.01;
export const DEFAULT_EXPANDED_SCROLLBAR_PX = 9;

export interface PagedScrollInput {
  scrollPos: number;
  clientSize: number;
  scrollSize: number;
  pageOverlapPx?: number;
}

export interface PagedScrollMetrics {
  hasOverflow: boolean;
  scrollPos: number;
  clientSize: number;
  scrollSize: number;
  maxScroll: number;
  pageStride: number;
  totalPages: number;
  currentPage: number; // 1-indexed: 1..totalPages
  currentPageIndex: number; // 0-indexed: 0..totalPages-1
  progress: number; // 0..1
  thumbFraction: number; // fraction of track length [0..1]
  thumbStartFraction: number; // start position along track [0..1-thumbFraction]
  pageStops: number[]; // pixel scroll offsets for pages 0..totalPages-1
  pageTickFractions: number[]; // track start fractions corresponding to each page stop
}

function clampNum(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

/**
 * Computes the resting thickness of the custom scrollbar so that it never exceeds
 * 1% (0.01) of the scrolled content's cross-axis dimension.
 */
export function computeRestingScrollbarThicknessPx(
  contentCrossSpanPx: number,
  maxCapPx = 3.5,
): number {
  const safeSpan = Math.max(1, Number.isFinite(contentCrossSpanPx) ? contentCrossSpanPx : 100);
  const onePercent = safeSpan * MAX_SCROLLBAR_CONTENT_RATIO;
  return Math.min(maxCapPx, Number(onePercent.toFixed(3)));
}

/**
 * Computes expanded thickness when actively dragging (extends strictly outward
 * from the content border without occluding any inner content).
 */
export function computeExpandedScrollbarThicknessPx(
  restingPx: number,
  minExpandedPx = 8,
  maxExpandedPx = 11,
): number {
  const base = Number.isFinite(restingPx) ? restingPx : 1;
  return Math.round(clampNum(base * 2 + 7, minExpandedPx, maxExpandedPx));
}

/**
 * Computes unified pagination stops, page indicator index, and continuous scrollbar
 * thumb geometry for a scrollable viewport.
 */
export function computePagedScrollMetrics(input: PagedScrollInput): PagedScrollMetrics {
  const safeClient = Math.max(1, Number.isFinite(input.clientSize) ? input.clientSize : 1);
  const safeScroll = Math.max(
    safeClient,
    Number.isFinite(input.scrollSize) ? input.scrollSize : safeClient,
  );
  const maxScroll = Math.max(0, safeScroll - safeClient);
  const hasOverflow = maxScroll > 2;
  const clampedScroll = clampNum(input.scrollPos, 0, maxScroll);

  const rawOverlap = Number.isFinite(input.pageOverlapPx) ? (input.pageOverlapPx as number) : 16;
  const effectiveOverlap = clampNum(rawOverlap, 0, Math.floor(safeClient * 0.25));
  const pageStride = Math.max(1, safeClient - effectiveOverlap);

  const pageStops: number[] = [0];
  if (hasOverflow) {
    let cursor = pageStride;
    let safety = 0;
    while (cursor < maxScroll - 2 && safety < 512) {
      pageStops.push(Math.round(cursor));
      cursor += pageStride;
      safety += 1;
    }
    const lastStop = Math.round(maxScroll);
    if (lastStop - pageStops[pageStops.length - 1] > 2) {
      pageStops.push(lastStop);
    } else if (pageStops.length > 1) {
      pageStops[pageStops.length - 1] = lastStop;
    } else {
      pageStops.push(lastStop);
    }
  }

  const totalPages = pageStops.length;
  const currentPageIndex = resolveClosestPageIndexFromStops(pageStops, clampedScroll, maxScroll);
  const currentPage = currentPageIndex + 1;
  const progress = maxScroll > 0 ? clampedScroll / maxScroll : 0;

  const thumbFraction = hasOverflow ? clampNum(safeClient / safeScroll, 0.08, 0.92) : 1;
  const travelFraction = Math.max(0, 1 - thumbFraction);
  const thumbStartFraction = hasOverflow ? progress * travelFraction : 0;

  const pageTickFractions = pageStops.map((stop) =>
    maxScroll > 0 ? (stop / maxScroll) * travelFraction : 0,
  );

  return {
    hasOverflow,
    scrollPos: clampedScroll,
    clientSize: safeClient,
    scrollSize: safeScroll,
    maxScroll,
    pageStride,
    totalPages,
    currentPage,
    currentPageIndex,
    progress,
    thumbFraction,
    thumbStartFraction,
    pageStops,
    pageTickFractions,
  };
}

export function resolveClosestPageIndexFromStops(
  pageStops: ReadonlyArray<number>,
  scrollPos: number,
  maxScroll: number,
): number {
  if (pageStops.length <= 1 || maxScroll <= 0) return 0;
  if (scrollPos <= 2) return 0;
  if (scrollPos >= maxScroll - 2) return pageStops.length - 1;

  let bestIdx = 0;
  let bestDist = Infinity;
  for (let i = 0; i < pageStops.length; i++) {
    const dist = Math.abs(pageStops[i] - scrollPos);
    if (dist <= bestDist) {
      bestDist = dist;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function resolvePageTargetOffset(
  metrics: PagedScrollMetrics,
  targetPageIndex: number,
): number {
  if (!metrics.hasOverflow || metrics.pageStops.length <= 1) return 0;
  const idx = Math.max(0, Math.min(metrics.pageStops.length - 1, Math.round(targetPageIndex)));
  return metrics.pageStops[idx];
}

export function computeSteppedPageOffset(
  metrics: PagedScrollMetrics,
  deltaPages: -1 | 1,
): number {
  if (!metrics.hasOverflow || metrics.pageStops.length <= 1) return 0;
  const nextIdx = Math.max(
    0,
    Math.min(metrics.pageStops.length - 1, metrics.currentPageIndex + deltaPages),
  );
  return metrics.pageStops[nextIdx];
}

export function computeDragScrollFromDelta(params: {
  startScrollPos: number;
  pointerDeltaPx: number;
  trackLengthPx: number;
  thumbFraction: number;
  maxScroll: number;
}): number {
  if (params.maxScroll <= 0) return 0;
  const usableTrack = Math.max(1, params.trackLengthPx * (1 - params.thumbFraction));
  const scrollDelta = (params.pointerDeltaPx / usableTrack) * params.maxScroll;
  return clampNum(params.startScrollPos + scrollDelta, 0, params.maxScroll);
}

export function computeTrackClickPageJump(params: {
  clickFraction: number; // 0..1 along track
  metrics: PagedScrollMetrics;
}): number {
  const { clickFraction, metrics } = params;
  if (!metrics.hasOverflow) return 0;
  const thumbEnd = metrics.thumbStartFraction + metrics.thumbFraction;
  if (clickFraction < metrics.thumbStartFraction) {
    return computeSteppedPageOffset(metrics, -1);
  }
  if (clickFraction > thumbEnd) {
    return computeSteppedPageOffset(metrics, 1);
  }
  return metrics.scrollPos;
}
