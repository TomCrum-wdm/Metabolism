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

export interface ScrubTargetResult {
  fraction: number; // clamped 0..1
  targetScrollOffset: number; // continuous pixel offset 0..maxScroll
  targetPageIndex: number; // 0..totalPages-1
  targetPage: number; // 1..totalPages
  progressPercent: number; // 0..100 rounded integer
}

/**
 * Maps a continuous scrubber drag/tap fraction [0..1] into a continuous scroll offset
 * and nearest page command payload for floating mini pager/scrubber controls.
 */
export function computeScrubTargetFromFraction(
  metrics: PagedScrollMetrics,
  fraction: number,
): ScrubTargetResult {
  const clamped = clampNum(fraction, 0, 1);
  if (!metrics.hasOverflow || metrics.maxScroll <= 0) {
    return {
      fraction: 0,
      targetScrollOffset: 0,
      targetPageIndex: 0,
      targetPage: 1,
      progressPercent: 0,
    };
  }
  const targetScrollOffset = clamped * metrics.maxScroll;
  const targetPageIndex = resolveClosestPageIndexFromStops(
    metrics.pageStops,
    targetScrollOffset,
    metrics.maxScroll,
  );
  return {
    fraction: clamped,
    targetScrollOffset,
    targetPageIndex,
    targetPage: targetPageIndex + 1,
    progressPercent: Math.round(clamped * 100),
  };
}

export interface ContentProgressMaxScrollInput {
  clientSize: number;
  scrollSize: number;
  overscrollTailSpanPx?: number;
  sectionOffsets?: ReadonlyArray<number>;
}

/**
 * Computes the effective scroll ceiling representing 100% of real UI content/tiles,
 * excluding any passive bottom overscroll sanctuary space so reaching the last tile
 * (or end of real content) reports 100% cleanly rather than treating blank/art
 * overscroll breathing room as unfinished scroll progress.
 */
export function computeContentProgressMaxScroll(input: ContentProgressMaxScrollInput): number {
  const safeClient = Math.max(1, Number.isFinite(input.clientSize) ? input.clientSize : 1);
  const safeScroll = Math.max(
    safeClient,
    Number.isFinite(input.scrollSize) ? input.scrollSize : safeClient,
  );
  const physicalMax = Math.max(0, safeScroll - safeClient);
  if (physicalMax <= 0) return 0;

  const tailSpan =
    typeof input.overscrollTailSpanPx === 'number' && Number.isFinite(input.overscrollTailSpanPx)
      ? Math.max(0, input.overscrollTailSpanPx)
      : 0;
  const contentScrollSize = Math.max(safeClient, safeScroll - tailSpan);
  const preOverscrollMax = Math.max(0, contentScrollSize - safeClient);

  let lastSectionOffset = 0;
  if (input.sectionOffsets && input.sectionOffsets.length > 0) {
    for (const rawOffset of input.sectionOffsets) {
      if (Number.isFinite(rawOffset)) {
        lastSectionOffset = Math.max(lastSectionOffset, rawOffset);
      }
    }
  }
  const clampedLastSection = Math.min(physicalMax, lastSectionOffset);
  if (input.sectionOffsets && input.sectionOffsets.length > 0) {
    return Math.min(physicalMax, Math.max(clampedLastSection, preOverscrollMax));
  }
  return Math.min(physicalMax, preOverscrollMax);
}

/**
 * Maps current scroll offset onto [0..1] progress using contentProgressMaxScroll so
 * scrolling into bottom overscroll sanctuary stays cleanly clamped at 1 (100%).
 */
export function computeContentProgress(scrollPos: number, contentProgressMaxScroll: number): number {
  const safeMax = Number.isFinite(contentProgressMaxScroll) ? contentProgressMaxScroll : 0;
  if (safeMax <= 0) return 0;
  const safePos = Number.isFinite(scrollPos) ? scrollPos : 0;
  return clampNum(safePos / safeMax, 0, 1);
}

/**
 * Measures the total trailing span occupied by `[data-overscroll-sanctuary="true"]`
 * inside a vertical scroll container.
 */
export function measureOverscrollTailSpanPx(
  scroller: HTMLElement,
  scrollSize: number,
  selector = '[data-overscroll-sanctuary="true"]',
): number {
  if (typeof scroller.querySelectorAll !== 'function') return 0;
  const scrollerRect = scroller.getBoundingClientRect();
  const sanctuaries = scroller.querySelectorAll<HTMLElement>(selector);
  let tailStart = Number.POSITIVE_INFINITY;
  sanctuaries.forEach((node) => {
    if (node.offsetParent === null) return;
    const rect = node.getBoundingClientRect();
    const topPx = Math.max(0, Math.round(rect.top - scrollerRect.top + scroller.scrollTop));
    if (topPx < tailStart) {
      tailStart = topPx;
    }
  });
  if (!Number.isFinite(tailStart)) return 0;
  return Math.max(0, Math.round(scrollSize - tailStart));
}

export interface ScrollSectionStop {
  id: string;
  label: string;
  offsetPx: number;
  fraction: number; // 0..1 along maxScroll
  spanPx?: number;
  startFraction?: number; // 0..1 along full document content height
  endFraction?: number; // 0..1 along full document content height
}

export interface SectionScrubTargetResult extends ScrubTargetResult {
  sectionIndex: number;
  sectionCount: number;
  sectionLabel: string | null;
}

/**
 * Converts DOM content block measurements ({ label, offsetPx, spanPx }) into sorted,
 * clamped, deduplicated section stops mapped onto [0..maxScroll] and proportional
 * [startFraction..endFraction] bands across totalScrollSize for block-aware scrubber ticks.
 */
export function buildSectionStops(
  rawSections: ReadonlyArray<{ id?: string; label: string; offsetPx: number; spanPx?: number }>,
  maxScroll: number,
  totalScrollSize?: number,
): ScrollSectionStop[] {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  if (rawSections.length === 0) return [];

  const normalized = rawSections
    .map((sec, idx) => {
      const rawOffset = Math.max(0, Number.isFinite(sec.offsetPx) ? sec.offsetPx : 0);
      const rawSpan =
        typeof sec.spanPx === 'number' && Number.isFinite(sec.spanPx) && sec.spanPx > 0
          ? sec.spanPx
          : undefined;
      return {
        id: sec.id ?? `sec-${idx}`,
        label: sec.label.trim() || `栏 ${idx + 1}`,
        rawOffset,
        rawSpan,
        offsetPx: Math.round(clampNum(sec.offsetPx, 0, safeMax)),
        order: idx,
      };
    })
    .sort((a, b) => a.offsetPx - b.offsetPx || a.rawOffset - b.rawOffset || a.order - b.order);

  const dedupedRaw: typeof normalized = [];
  for (const item of normalized) {
    const prev = dedupedRaw[dedupedRaw.length - 1];
    if (prev && Math.abs(item.offsetPx - prev.offsetPx) <= 2 && safeMax > 2) {
      // Merge span into previous stop if co-located at the same scroll offset
      if (item.rawSpan && (!prev.rawSpan || item.rawSpan > prev.rawSpan)) {
        prev.rawSpan = Math.max(prev.rawSpan ?? 0, item.rawOffset + item.rawSpan - prev.rawOffset);
      }
      continue;
    }
    dedupedRaw.push({ ...item });
  }

  const last = dedupedRaw[dedupedRaw.length - 1];
  const inferredTotal = Math.max(
    1,
    totalScrollSize && Number.isFinite(totalScrollSize) ? totalScrollSize : 0,
    last ? last.rawOffset + (last.rawSpan ?? 0) : 0,
    safeMax,
  );
  const hasExplicitSpans = dedupedRaw.some((d) => typeof d.rawSpan === 'number' && d.rawSpan > 0);

  return dedupedRaw.map((item, idx) => {
    const fraction = safeMax > 0 ? item.offsetPx / safeMax : dedupedRaw.length > 1 ? idx / (dedupedRaw.length - 1) : 0;
    let startFraction: number;
    let endFraction: number;
    if (hasExplicitSpans) {
      startFraction = clampNum(item.rawOffset / inferredTotal, 0, 1);
      const nextOffset = dedupedRaw[idx + 1]?.rawOffset ?? inferredTotal;
      const effectiveSpan = item.rawSpan ?? Math.max(12, nextOffset - item.rawOffset);
      endFraction = clampNum((item.rawOffset + effectiveSpan) / inferredTotal, startFraction + 0.015, 1);
    } else {
      startFraction = clampNum(idx / Math.max(1, dedupedRaw.length), 0, 1);
      endFraction = clampNum((idx + 1) / Math.max(1, dedupedRaw.length), startFraction + 0.015, 1);
    }
    return {
      id: item.id,
      label: item.label,
      offsetPx: item.offsetPx,
      fraction,
      spanPx: item.rawSpan,
      startFraction,
      endFraction,
    };
  });
}

/**
 * Resolves which content block stop corresponds to the current scroll position.
 */
export function resolveActiveSectionIndex(
  stops: ReadonlyArray<ScrollSectionStop>,
  scrollPos: number,
  maxScroll: number,
): number {
  if (stops.length <= 1) return 0;
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  const pos = clampNum(scrollPos, 0, safeMax);
  if (safeMax > 0 && pos >= safeMax - 3) return stops.length - 1;

  let active = 0;
  for (let i = 0; i < stops.length; i++) {
    if (stops[i].offsetPx <= pos + 14) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

/**
 * Maps a continuous scrubber fraction [0..1] into both continuous scroll offset
 * and the active content block metadata.
 */
export function computeSectionScrubTarget(
  metrics: PagedScrollMetrics,
  stops: ReadonlyArray<ScrollSectionStop>,
  fraction: number,
): SectionScrubTargetResult {
  const base = computeScrubTargetFromFraction(metrics, fraction);
  if (stops.length === 0) {
    return {
      ...base,
      sectionIndex: base.targetPageIndex,
      sectionCount: metrics.totalPages,
      sectionLabel: null,
    };
  }
  const idx = resolveActiveSectionIndex(stops, base.targetScrollOffset, metrics.maxScroll);
  return {
    ...base,
    targetPageIndex: idx,
    targetPage: idx + 1,
    sectionIndex: idx,
    sectionCount: stops.length,
    sectionLabel: stops[idx]?.label ?? null,
  };
}

/**
 * Clamps a discrete tile index into [0, Math.max(0, total - 1)].
 */
export function clampTileIndex(index: number, total: number): number {
  if (total <= 0 || !Number.isFinite(index)) return 0;
  return Math.max(0, Math.min(total - 1, Math.round(index)));
}

/**
 * Maps a continuous normalized scrubber fraction [0..1] to the nearest discrete tile index.
 */
export function resolveTileIndexFromFraction(fraction: number, total: number): number {
  if (total <= 1) return 0;
  const clamped = clampNum(fraction, 0, 1);
  return clampTileIndex(clamped * (total - 1), total);
}

/**
 * Converts a discrete tile index into normalized scrubber progress [0..1].
 */
export function computeTileIndexProgress(index: number, total: number): number {
  if (total <= 1) return 0;
  return clampTileIndex(index, total) / (total - 1);
}

/**
 * Resolves the active tile index from element top offsets relative to the scroll viewport.
 */
export function resolveActiveTileIndexFromOffsets(
  offsetsPx: ReadonlyArray<number>,
  scrollPos: number,
  maxScroll: number,
): number {
  if (offsetsPx.length <= 1) return 0;
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  if (safeMax <= 0) return 0;
  const pos = clampNum(scrollPos, 0, safeMax);
  if (pos >= safeMax - 3) return offsetsPx.length - 1;

  let active = 0;
  for (let i = 0; i < offsetsPx.length; i++) {
    if (offsetsPx[i] <= pos + 16) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

export type UiScrollMode = 'instant' | 'smooth' | 'simulated';
export const UI_SCROLL_MODE_STORAGE_KEY = 'metabolism_ui_scroll_mode';
const UI_SCROLL_MODE_EVENT = 'metabolism:ui-scroll-mode-change';

export interface SmoothScrollPhysicsParams {
  /** Spring/acceleration coefficient (s^-2). Higher = quicker initial acceleration toward target. */
  acceleration: number;
  /** Viscous damping coefficient (s^-1). Higher = faster settle, less coasting overshoot. */
  damping: number;
  /** Input impulse multiplier applied per discrete wheel notch / step. */
  impulseGain: number;
  /** Velocity clamp in px/s to keep rapid wheel spinning smooth and bounded. */
  maxVelocityPxPerSec: number;
  /** Settle epsilon for position (px). */
  epsilonPosPx: number;
  /** Settle epsilon for velocity (px/s). */
  epsilonVelPxPerSec: number;
  /** Bypass mouse acceleration and velocity integration when scrolling via trackpad. */
  disableTrackpadPhysics: boolean;
}

export const DEFAULT_SMOOTH_SCROLL_PHYSICS: SmoothScrollPhysicsParams = {
  acceleration: 95,
  damping: 19.5,
  impulseGain: 1.0,
  maxVelocityPxPerSec: 3600,
  epsilonPosPx: 0.2,
  epsilonVelPxPerSec: 2.5,
  disableTrackpadPhysics: true,
};

export const SMOOTH_SCROLL_PHYSICS_PRESETS: ReadonlyArray<{
  id: 'silky' | 'responsive' | 'glide';
  label: string;
  desc: string;
  params: Pick<SmoothScrollPhysicsParams, 'acceleration' | 'damping' | 'impulseGain'>;
}> = [
  {
    id: 'silky',
    label: '丝滑均衡',
    desc: '临界阻尼加速积分，起停柔和顺滑且无回弹',
    params: { acceleration: 95, damping: 19.5, impulseGain: 1.0 },
  },
  {
    id: 'responsive',
    label: '跟手迅捷',
    desc: '较高加速度与阻尼，响应更快仍保持平滑减速',
    params: { acceleration: 185, damping: 27, impulseGain: 1.0 },
  },
  {
    id: 'glide',
    label: '惯性滑行',
    desc: '低阻尼长惯性滑行，明显减速停稳',
    params: { acceleration: 65, damping: 11.5, impulseGain: 1.3 },
  },
];

export const SMOOTH_SCROLL_PHYSICS_STORAGE_KEY = 'metabolism_smooth_scroll_physics';
const SMOOTH_SCROLL_PHYSICS_EVENT = 'metabolism:smooth-scroll-physics-change';

export function normalizeSmoothScrollPhysics(
  raw?: Partial<SmoothScrollPhysicsParams> | null,
): SmoothScrollPhysicsParams {
  return {
    acceleration: clampNum(
      raw?.acceleration ?? DEFAULT_SMOOTH_SCROLL_PHYSICS.acceleration,
      30,
      480,
    ),
    damping: clampNum(raw?.damping ?? DEFAULT_SMOOTH_SCROLL_PHYSICS.damping, 5, 45),
    impulseGain: clampNum(raw?.impulseGain ?? DEFAULT_SMOOTH_SCROLL_PHYSICS.impulseGain, 0.4, 2.5),
    maxVelocityPxPerSec: clampNum(
      raw?.maxVelocityPxPerSec ?? DEFAULT_SMOOTH_SCROLL_PHYSICS.maxVelocityPxPerSec,
      800,
      10000,
    ),
    epsilonPosPx: clampNum(raw?.epsilonPosPx ?? DEFAULT_SMOOTH_SCROLL_PHYSICS.epsilonPosPx, 0.05, 2),
    epsilonVelPxPerSec: clampNum(
      raw?.epsilonVelPxPerSec ?? DEFAULT_SMOOTH_SCROLL_PHYSICS.epsilonVelPxPerSec,
      0.5,
      30,
    ),
    disableTrackpadPhysics:
      typeof raw?.disableTrackpadPhysics === 'boolean'
        ? raw.disableTrackpadPhysics
        : DEFAULT_SMOOTH_SCROLL_PHYSICS.disableTrackpadPhysics,
  };
}

export function loadSmoothScrollPhysics(): SmoothScrollPhysicsParams {
  if (typeof window === 'undefined') return { ...DEFAULT_SMOOTH_SCROLL_PHYSICS };
  try {
    const raw = window.localStorage.getItem(SMOOTH_SCROLL_PHYSICS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SMOOTH_SCROLL_PHYSICS };
    return normalizeSmoothScrollPhysics(JSON.parse(raw) as Partial<SmoothScrollPhysicsParams>);
  } catch {
    return { ...DEFAULT_SMOOTH_SCROLL_PHYSICS };
  }
}

export function saveSmoothScrollPhysics(params: SmoothScrollPhysicsParams): void {
  const normalized = normalizeSmoothScrollPhysics(params);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SMOOTH_SCROLL_PHYSICS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota/privacy errors
  }
  try {
    window.dispatchEvent(
      new CustomEvent<SmoothScrollPhysicsParams>(SMOOTH_SCROLL_PHYSICS_EVENT, {
        detail: normalized,
      }),
    );
  } catch {
    // Ignore environments without CustomEvent
  }
}

export function subscribeSmoothScrollPhysics(
  onChange: (params: SmoothScrollPhysicsParams) => void,
): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleCustom = (ev: Event) => {
    const custom = ev as CustomEvent<SmoothScrollPhysicsParams>;
    onChange(normalizeSmoothScrollPhysics(custom.detail));
  };
  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === SMOOTH_SCROLL_PHYSICS_STORAGE_KEY) {
      try {
        onChange(
          ev.newValue
            ? normalizeSmoothScrollPhysics(JSON.parse(ev.newValue) as Partial<SmoothScrollPhysicsParams>)
            : { ...DEFAULT_SMOOTH_SCROLL_PHYSICS },
        );
      } catch {
        onChange({ ...DEFAULT_SMOOTH_SCROLL_PHYSICS });
      }
    }
  };
  window.addEventListener(SMOOTH_SCROLL_PHYSICS_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(SMOOTH_SCROLL_PHYSICS_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

export interface SmoothScrollIntegratorState {
  position: number;
  velocity: number;
  acceleration: number;
  targetPosition: number;
  maxScroll: number;
  isMoving: boolean;
}

export function createSmoothScrollIntegratorState(
  initialPos = 0,
  maxScroll = 0,
): SmoothScrollIntegratorState {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  const clamped = clampNum(initialPos, 0, safeMax);
  return {
    position: clamped,
    velocity: 0,
    acceleration: 0,
    targetPosition: clamped,
    maxScroll: safeMax,
    isMoving: false,
  };
}

/**
 * Applies a discrete input impulse (e.g. a mouse wheel notch in px) to the integrator state.
 * Stacks cleanly on both targetPosition and velocity so rapid ticks build smooth momentum.
 */
export function applySmoothScrollImpulse(
  state: SmoothScrollIntegratorState,
  deltaPx: number,
  params: SmoothScrollPhysicsParams = DEFAULT_SMOOTH_SCROLL_PHYSICS,
): SmoothScrollIntegratorState {
  const safeDelta = Number.isFinite(deltaPx) ? deltaPx : 0;
  const safeMax = Math.max(0, Number.isFinite(state.maxScroll) ? state.maxScroll : 0);
  const scaledDelta = safeDelta * params.impulseGain;
  const nextTarget = clampNum(state.targetPosition + scaledDelta, 0, safeMax);
  const kickedVel = clampNum(
    state.velocity + scaledDelta * 1.2,
    -params.maxVelocityPxPerSec,
    params.maxVelocityPxPerSec,
  );
  const displacement = nextTarget - state.position;
  const isMoving =
    Math.abs(displacement) > params.epsilonPosPx || Math.abs(kickedVel) > params.epsilonVelPxPerSec;

  return {
    position: clampNum(state.position, 0, safeMax),
    velocity: isMoving ? kickedVel : 0,
    acceleration: isMoving ? params.acceleration * displacement - params.damping * kickedVel : 0,
    targetPosition: nextTarget,
    maxScroll: safeMax,
    isMoving,
  };
}

/**
 * Directs the integrator smoothly toward an absolute scroll offset (for page/section jumps).
 */
export function setSmoothScrollTarget(
  state: SmoothScrollIntegratorState,
  targetPx: number,
  params: SmoothScrollPhysicsParams = DEFAULT_SMOOTH_SCROLL_PHYSICS,
): SmoothScrollIntegratorState {
  const safeMax = Math.max(0, Number.isFinite(state.maxScroll) ? state.maxScroll : 0);
  const nextTarget = clampNum(targetPx, 0, safeMax);
  const displacement = nextTarget - state.position;
  const isMoving =
    Math.abs(displacement) > params.epsilonPosPx ||
    Math.abs(state.velocity) > params.epsilonVelPxPerSec;
  return {
    position: clampNum(state.position, 0, safeMax),
    velocity: isMoving ? state.velocity : 0,
    acceleration: isMoving
      ? params.acceleration * displacement - params.damping * state.velocity
      : 0,
    targetPosition: nextTarget,
    maxScroll: safeMax,
    isMoving,
  };
}

/**
 * Sub-stepped semi-implicit Euler integrator (spring acceleration - viscous damping).
 * Keeps integration unconditionally stable even if frame delta spikes up to 50ms.
 */
export function stepSmoothScrollIntegrator(
  state: SmoothScrollIntegratorState,
  dtSec: number,
  params: SmoothScrollPhysicsParams = DEFAULT_SMOOTH_SCROLL_PHYSICS,
): SmoothScrollIntegratorState {
  const safeMax = Math.max(0, Number.isFinite(state.maxScroll) ? state.maxScroll : 0);
  const totalDt = clampNum(Number.isFinite(dtSec) ? dtSec : 0, 0, 0.05);
  const target = clampNum(state.targetPosition, 0, safeMax);

  if (totalDt <= 0) {
    return { ...state, maxScroll: safeMax, targetPosition: target };
  }

  let pos = clampNum(state.position, 0, safeMax);
  let vel = state.velocity;
  let acc = state.acceleration;

  const subStepMax = 1 / 120;
  const subSteps = Math.max(1, Math.ceil(totalDt / subStepMax));
  const h = totalDt / subSteps;

  for (let i = 0; i < subSteps; i++) {
    const displacement = target - pos;
    acc = params.acceleration * displacement - params.damping * vel;
    vel = clampNum(vel + acc * h, -params.maxVelocityPxPerSec, params.maxVelocityPxPerSec);
    pos += vel * h;

    if (pos <= 0) {
      pos = 0;
      if (vel < 0) vel = 0;
    } else if (pos >= safeMax) {
      pos = safeMax;
      if (vel > 0) vel = 0;
    }
  }

  const remaining = target - pos;
  if (Math.abs(remaining) <= params.epsilonPosPx && Math.abs(vel) <= params.epsilonVelPxPerSec) {
    return {
      position: target,
      velocity: 0,
      acceleration: 0,
      targetPosition: target,
      maxScroll: safeMax,
      isMoving: false,
    };
  }

  return {
    position: pos,
    velocity: vel,
    acceleration: acc,
    targetPosition: target,
    maxScroll: safeMax,
    isMoving: true,
  };
}

export interface TrackpadWheelDetectInput {
  deltaMode: number;
  deltaX: number;
  deltaY: number;
  wheelDeltaY?: number;
  /** Milliseconds elapsed since previous wheel event on the same host (optional). */
  dtMs?: number;
  /** Milliseconds elapsed since last confirmed trackpad event (optional gesture latch). */
  msSinceLastTrackpad?: number;
}

/**
 * Distinguishes continuous trackpad two-finger scroll events from discrete notched
 * mouse wheel events so acceleration/velocity integration can be bypassed on trackpads.
 */
export function detectTrackpadWheelEvent(input: TrackpadWheelDetectInput): boolean {
  if (input.deltaMode !== 0) return false;
  const dx = Number.isFinite(input.deltaX) ? input.deltaX : 0;
  const dy = Number.isFinite(input.deltaY) ? input.deltaY : 0;
  const absX = Math.abs(dx);
  const absY = Math.abs(dy);
  const absPrimary = Math.max(absX, absY);
  if (absPrimary < 0.01) return false;

  const isPureSingleAxis = absX < 0.5 || absY < 0.5;
  const wheelDeltaYAbs =
    typeof input.wheelDeltaY === 'number' && Number.isFinite(input.wheelDeltaY)
      ? Math.abs(Math.round(input.wheelDeltaY))
      : 0;

  // Strong mouse-wheel proof: discrete ±120 wheelDeltaY notches on a single axis
  // (stays accurate even when Windows DPI scaling or browser zoom produces fractional deltaY!)
  if (isPureSingleAxis && wheelDeltaYAbs >= 120 && wheelDeltaYAbs % 120 === 0 && absPrimary >= 28) {
    return false;
  }

  // Strong mouse-wheel proof: classic pure single-axis 100/120 integer step notches
  const roundedPrimary = Math.round(absPrimary);
  const isCleanInt = Math.abs(absPrimary - roundedPrimary) < 0.05;
  if (
    isPureSingleAxis &&
    isCleanInt &&
    roundedPrimary >= 95 &&
    (roundedPrimary % 100 === 0 || roundedPrimary % 120 === 0)
  ) {
    return false;
  }

  // Genuine trackpad signal #1: simultaneous two-axis motion
  if (absX > 1 && absY > 1) return true;

  // Genuine trackpad signal #2: tiny continuous sub-notch deltas (< 28px)
  if (absPrimary < 28) return true;

  // Genuine trackpad signal #3: non-120 wheelDeltaY stream with sub-notch delta magnitude
  if (wheelDeltaYAbs > 0 && wheelDeltaYAbs % 120 !== 0 && absPrimary < 75) {
    return true;
  }

  // Short mid-gesture latch ONLY for irregular sub-notch events right after a confirmed trackpad event
  if (
    typeof input.msSinceLastTrackpad === 'number' &&
    input.msSinceLastTrackpad >= 0 &&
    input.msSinceLastTrackpad < 160 &&
    absPrimary < 85 &&
    !(isPureSingleAxis && wheelDeltaYAbs >= 120 && wheelDeltaYAbs % 120 === 0)
  ) {
    return true;
  }

  // High-frequency non-notched pixel stream (e.g. smooth continuous trackpad flick)
  if (
    typeof input.dtMs === 'number' &&
    input.dtMs >= 0 &&
    input.dtMs < 28 &&
    absPrimary < 64 &&
    wheelDeltaYAbs < 120
  ) {
    return true;
  }

  return false;
}

/**
 * Normalizes tile/section edge offsets into a sorted, deduplicated array in [0, maxScroll]
 * always anchored at 0 and maxScroll.
 */
export function normalizeSnapEdgeStops(
  rawOffsets: ReadonlyArray<number>,
  maxScroll: number,
  dedupePx = 4,
): number[] {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? Math.round(maxScroll) : 0);
  if (safeMax <= 1) return [0];

  const merged: number[] = [0, safeMax];
  for (const raw of rawOffsets) {
    if (!Number.isFinite(raw)) continue;
    merged.push(Math.round(clampNum(raw, 0, safeMax)));
  }
  merged.sort((a, b) => a - b);

  const out: number[] = [];
  for (const val of merged) {
    const prev = out[out.length - 1];
    if (prev === undefined || val - prev > dedupePx) {
      out.push(val);
    }
  }
  if (out[out.length - 1] !== safeMax) {
    if (out.length > 1 && safeMax - out[out.length - 1] <= dedupePx) {
      out[out.length - 1] = safeMax;
    } else {
      out.push(safeMax);
    }
  }
  return out;
}

/**
 * Computes fixed page boundary offsets across [0, maxScroll].
 */
export function computeFixedPageStops(
  clientSize: number,
  maxScroll: number,
  overlapPx = 16,
): number[] {
  const safeClient = Math.max(1, Number.isFinite(clientSize) ? clientSize : 1);
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  if (safeMax <= 1) return [0];
  const metrics = computePagedScrollMetrics({
    scrollPos: 0,
    clientSize: safeClient,
    scrollSize: safeClient + safeMax,
    pageOverlapPx: overlapPx,
  });
  return normalizeSnapEdgeStops(metrics.pageStops, safeMax, 2);
}

/**
 * Resolves the next/previous snap stop strictly beyond currentPos (stopping cleanly at the
 * edge of the next/previous tile or page without crossing through it).
 */
export function resolveDirectionalSnapOffset(
  stops: ReadonlyArray<number>,
  currentPos: number,
  maxScroll: number,
  direction: -1 | 1,
  tolerancePx = 4,
): number {
  const normalized = normalizeSnapEdgeStops(stops, maxScroll);
  const safeMax = normalized[normalized.length - 1] ?? 0;
  const pos = clampNum(currentPos, 0, safeMax);
  if (normalized.length <= 1) return 0;

  if (direction > 0) {
    for (let i = 0; i < normalized.length; i++) {
      if (normalized[i] > pos + tolerancePx) {
        return normalized[i];
      }
    }
    return safeMax;
  }

  for (let i = normalized.length - 1; i >= 0; i--) {
    if (normalized[i] < pos - tolerancePx) {
      return normalized[i];
    }
  }
  return 0;
}

/**
 * Resolves the nearest snap stop edge to currentPos (used when settling after trackpad/touch scroll).
 */
export function resolveNearestSnapOffset(
  stops: ReadonlyArray<number>,
  currentPos: number,
  maxScroll: number,
): number {
  const normalized = normalizeSnapEdgeStops(stops, maxScroll);
  const safeMax = normalized[normalized.length - 1] ?? 0;
  const pos = clampNum(currentPos, 0, safeMax);
  let best = normalized[0] ?? 0;
  let bestDist = Infinity;
  for (const stop of normalized) {
    const dist = Math.abs(stop - pos);
    if (dist < bestDist) {
      bestDist = dist;
      best = stop;
    }
  }
  return best;
}

/**
 * Normalizes real tile/section edge offsets in [0, maxScroll] anchored at 0,
 * WITHOUT artificially injecting maxScroll at the tail so extra bottom overscroll
 * space never turns into a single-jump snap stop that flings the last tile off-screen.
 */
export function normalizeTileEdgeStops(
  rawOffsets: ReadonlyArray<number>,
  maxScroll: number,
  dedupePx = 4,
): number[] {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? Math.round(maxScroll) : 0);
  if (safeMax <= 1) return [0];

  const merged: number[] = [0];
  for (const raw of rawOffsets) {
    if (!Number.isFinite(raw)) continue;
    merged.push(Math.round(clampNum(raw, 0, safeMax)));
  }
  merged.sort((a, b) => a - b);

  const out: number[] = [];
  for (const val of merged) {
    const prev = out[out.length - 1];
    if (prev === undefined || val - prev > dedupePx) {
      out.push(val);
    }
  }
  return out.length > 0 ? out : [0];
}

export interface SnapTileWheelStepResult {
  mode: 'snap' | 'normal';
  targetOffset: number;
  lastTileStop: number;
  tileStops: number[];
}

/**
 * Resolves wheel/step movement under `snap_tile` mode:
 * - Snaps cleanly to tile edges up through `lastTileStop` (so the last tile docks at viewport top).
 * - Once the last tile has reached or passed the top of the viewport, switches to normal pixel
 *   scrolling so the user is never flung into empty bottom overscroll space in a single snap.
 */
export function resolveSnapTileWheelStep(params: {
  rawSectionStops: ReadonlyArray<number>;
  anchorPos: number;
  maxScroll: number;
  clientSize: number;
  pageOverlapPx?: number;
  direction: -1 | 1;
  normalDeltaPx: number;
  tolerancePx?: number;
}): SnapTileWheelStepResult {
  const {
    rawSectionStops,
    anchorPos,
    maxScroll,
    clientSize,
    pageOverlapPx = 16,
    direction,
    normalDeltaPx,
    tolerancePx = 4,
  } = params;

  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? Math.round(maxScroll) : 0);
  const pos = clampNum(anchorPos, 0, safeMax);
  const hasRealTiles = rawSectionStops.length > 0;
  const tileStops = hasRealTiles
    ? normalizeTileEdgeStops(rawSectionStops, safeMax)
    : computeFixedPageStops(clientSize, safeMax, pageOverlapPx);
  const lastTileStop = tileStops[tileStops.length - 1] ?? 0;
  const stepAbs = Math.max(1, Math.abs(Number.isFinite(normalDeltaPx) ? normalDeltaPx : 96));

  if (direction > 0) {
    if (pos < lastTileStop - tolerancePx) {
      const targetOffset = resolveDirectionalSnapOffset(
        tileStops,
        pos,
        lastTileStop,
        1,
        tolerancePx,
      );
      return {
        mode: 'snap',
        targetOffset,
        lastTileStop,
        tileStops,
      };
    }
    return {
      mode: 'normal',
      targetOffset: Math.round(clampNum(pos + stepAbs, 0, safeMax)),
      lastTileStop,
      tileStops,
    };
  }

  if (pos > lastTileStop + tolerancePx) {
    return {
      mode: 'normal',
      targetOffset: Math.round(clampNum(Math.max(lastTileStop, pos - stepAbs), 0, safeMax)),
      lastTileStop,
      tileStops,
    };
  }

  const targetOffset = resolveDirectionalSnapOffset(
    tileStops,
    pos,
    lastTileStop,
    -1,
    tolerancePx,
  );
  return {
    mode: 'snap',
    targetOffset,
    lastTileStop,
    tileStops,
  };
}

export interface ScrollJumpCue {
  fromIndex: number;
  toIndex: number;
  fromFraction: number;
  toFraction: number;
  spanStartFraction: number;
  spanEndFraction: number;
  direction: 'forward' | 'backward' | 'none';
  arrow: '↓' | '↑' | '';
  label: string;
  timestamp: number;
}

/**
 * Formats a 0-based index into a compact 2-digit 1-based label (e.g. 0 -> "01").
 */
function formatIndex2(idx: number): string {
  const oneBased = Math.max(1, Math.round(idx) + 1);
  return String(oneBased).padStart(2, '0');
}

/**
 * Computes a deterministic, zero-animation directional line-span continuity cue
 * representing a jump from one stop/page/tile to another.
 */
export function computeScrollJumpCue(params: {
  fromIndex: number;
  toIndex: number;
  fromFraction: number;
  toFraction: number;
  totalCount: number;
  timestamp?: number;
}): ScrollJumpCue | null {
  const safeTotal = Math.max(1, Math.round(params.totalCount));
  const fromIdx = clampTileIndex(params.fromIndex, safeTotal);
  const toIdx = clampTileIndex(params.toIndex, safeTotal);
  const fromFrac = clampNum(params.fromFraction, 0, 1);
  const toFrac = clampNum(params.toFraction, 0, 1);

  if (fromIdx === toIdx && Math.abs(toFrac - fromFrac) < 0.01) {
    return null;
  }

  const isForward = toIdx > fromIdx || (toIdx === fromIdx && toFrac > fromFrac);
  const isBackward = toIdx < fromIdx || (toIdx === fromIdx && toFrac < fromFrac);
  const direction: ScrollJumpCue['direction'] = isForward
    ? 'forward'
    : isBackward
      ? 'backward'
      : 'none';
  const arrow: ScrollJumpCue['arrow'] = isForward ? '↓' : isBackward ? '↑' : '';

  const spanStartFraction = Math.min(fromFrac, toFrac);
  const spanEndFraction = Math.max(fromFrac, toFrac);
  const label = `${formatIndex2(fromIdx)}→${formatIndex2(toIdx)}${arrow}`;

  return {
    fromIndex: fromIdx,
    toIndex: toIdx,
    fromFraction: fromFrac,
    toFraction: toFrac,
    spanStartFraction,
    spanEndFraction,
    direction,
    arrow,
    label,
    timestamp: params.timestamp ?? Date.now(),
  };
}

/**
 * Resolves the effective DOM ScrollBehavior based on user paging scroll mode
 * and system prefers-reduced-motion accessibility preference.
 * Note: 'simulated' returns 'auto' because our rAF physics integrator drives scroll offsets directly.
 */
export function resolveEffectiveScrollBehavior(
  mode: UiScrollMode,
  prefersReducedMotion: boolean,
): ScrollBehavior {
  if (mode === 'smooth' && !prefersReducedMotion) {
    return 'smooth';
  }
  return 'auto';
}

export function getSystemPrefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

export function parseUiScrollMode(raw: string | null | undefined): UiScrollMode {
  if (raw === 'smooth') return 'smooth';
  if (raw === 'simulated') return 'simulated';
  return 'instant';
}

export function cycleUiScrollMode(current: UiScrollMode): UiScrollMode {
  if (current === 'instant') return 'simulated';
  if (current === 'simulated') return 'smooth';
  return 'instant';
}

export function loadUiScrollMode(): UiScrollMode {
  if (typeof window === 'undefined') return 'instant';
  try {
    return parseUiScrollMode(window.localStorage.getItem(UI_SCROLL_MODE_STORAGE_KEY));
  } catch {
    return 'instant';
  }
}

export function saveUiScrollMode(mode: UiScrollMode): void {
  if (typeof window === 'undefined') return;
  const safe = parseUiScrollMode(mode);
  try {
    window.localStorage.setItem(UI_SCROLL_MODE_STORAGE_KEY, safe);
  } catch {
    // Ignore storage quota/privacy errors
  }
  try {
    window.dispatchEvent(new CustomEvent<UiScrollMode>(UI_SCROLL_MODE_EVENT, { detail: safe }));
  } catch {
    // Ignore environments without CustomEvent
  }
}

export function subscribeUiScrollMode(onChange: (mode: UiScrollMode) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleCustom = (ev: Event) => {
    const custom = ev as CustomEvent<UiScrollMode>;
    onChange(parseUiScrollMode(custom.detail));
  };
  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === UI_SCROLL_MODE_STORAGE_KEY) {
      onChange(parseUiScrollMode(ev.newValue));
    }
  };
  window.addEventListener(UI_SCROLL_MODE_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(UI_SCROLL_MODE_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

export type ScrubberDockSide = 'top' | 'bottom' | 'left' | 'right';
export type ScrubberScrollStrategy = 'snap_tile' | 'continuous_px' | 'page';
export type ScrubberVisualVariant = 'standard' | 'compact' | 'fullwidth' | 'ruler';
export type ScrubberJumpTrackingMode = 'seam_banner' | 'left_anchor_slide' | 'off';

export interface JumpTrackingRule {
  mode: ScrubberJumpTrackingMode;
  showSeamAndBannerCues: boolean;
  animateLeftAnchorOnly: boolean;
}

export function resolveJumpTrackingRule(
  mode: ScrubberJumpTrackingMode = 'seam_banner',
): JumpTrackingRule {
  if (mode === 'left_anchor_slide') {
    return {
      mode: 'left_anchor_slide',
      showSeamAndBannerCues: false,
      animateLeftAnchorOnly: true,
    };
  }
  if (mode === 'off') {
    return {
      mode: 'off',
      showSeamAndBannerCues: false,
      animateLeftAnchorOnly: false,
    };
  }
  return {
    mode: 'seam_banner',
    showSeamAndBannerCues: true,
    animateLeftAnchorOnly: false,
  };
}

export interface ScrubberRailPrefs {
  dockSide: ScrubberDockSide;
  variant: ScrubberVisualVariant;
  scrollStrategy: ScrubberScrollStrategy;
  jumpTrackingMode: ScrubberJumpTrackingMode;
  stepPx: number;
  gestureModeSwitch: boolean;
  showPercentTicks: boolean;
  showTileTicks: boolean;
  showQuarterLabels: boolean;
}

export const SCRUBBER_RAIL_PREFS_STORAGE_KEY = 'metabolism_scrubber_rail_prefs';
const SCRUBBER_RAIL_PREFS_EVENT = 'metabolism:scrubber-rail-prefs-change';

export const MIN_SCRUBBER_STEP_PX = 8;
export const MAX_SCRUBBER_STEP_PX = 640;

export const DEFAULT_SCRUBBER_RAIL_PREFS: ScrubberRailPrefs = {
  dockSide: 'top',
  variant: 'standard',
  scrollStrategy: 'snap_tile',
  jumpTrackingMode: 'left_anchor_slide',
  stepPx: 96,
  gestureModeSwitch: true,
  showPercentTicks: true,
  showTileTicks: true,
  showQuarterLabels: true,
};

export function clampScrubberStepPx(stepPx: number): number {
  if (!Number.isFinite(stepPx)) return DEFAULT_SCRUBBER_RAIL_PREFS.stepPx;
  return Math.max(MIN_SCRUBBER_STEP_PX, Math.min(MAX_SCRUBBER_STEP_PX, Math.round(stepPx)));
}

export function normalizeScrubberRailPrefs(raw?: Partial<ScrubberRailPrefs> | null): ScrubberRailPrefs {
  const dock = raw?.dockSide;
  const validDock: ScrubberDockSide =
    dock === 'top' || dock === 'bottom' || dock === 'left' || dock === 'right'
      ? dock
      : DEFAULT_SCRUBBER_RAIL_PREFS.dockSide;

  const variant = raw?.variant;
  const validVariant: ScrubberVisualVariant =
    variant === 'standard' || variant === 'compact' || variant === 'fullwidth' || variant === 'ruler'
      ? variant
      : DEFAULT_SCRUBBER_RAIL_PREFS.variant;

  const strategy = raw?.scrollStrategy;
  const validStrategy: ScrubberScrollStrategy =
    strategy === 'snap_tile' || strategy === 'continuous_px' || strategy === 'page'
      ? strategy
      : DEFAULT_SCRUBBER_RAIL_PREFS.scrollStrategy;

  const jumpMode = raw?.jumpTrackingMode;
  const validJumpTrackingMode: ScrubberJumpTrackingMode =
    jumpMode === 'seam_banner' || jumpMode === 'left_anchor_slide' || jumpMode === 'off'
      ? jumpMode
      : DEFAULT_SCRUBBER_RAIL_PREFS.jumpTrackingMode;

  return {
    dockSide: validDock,
    variant: validVariant,
    scrollStrategy: validStrategy,
    jumpTrackingMode: validJumpTrackingMode,
    stepPx: clampScrubberStepPx(raw?.stepPx ?? DEFAULT_SCRUBBER_RAIL_PREFS.stepPx),
    gestureModeSwitch:
      typeof raw?.gestureModeSwitch === 'boolean'
        ? raw.gestureModeSwitch
        : DEFAULT_SCRUBBER_RAIL_PREFS.gestureModeSwitch,
    showPercentTicks:
      typeof raw?.showPercentTicks === 'boolean'
        ? raw.showPercentTicks
        : DEFAULT_SCRUBBER_RAIL_PREFS.showPercentTicks,
    showTileTicks:
      typeof raw?.showTileTicks === 'boolean'
        ? raw.showTileTicks
        : DEFAULT_SCRUBBER_RAIL_PREFS.showTileTicks,
    showQuarterLabels:
      typeof raw?.showQuarterLabels === 'boolean'
        ? raw.showQuarterLabels
        : DEFAULT_SCRUBBER_RAIL_PREFS.showQuarterLabels,
  };
}

export function loadScrubberRailPrefs(): ScrubberRailPrefs {
  if (typeof window === 'undefined') return { ...DEFAULT_SCRUBBER_RAIL_PREFS };
  try {
    const raw = window.localStorage.getItem(SCRUBBER_RAIL_PREFS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SCRUBBER_RAIL_PREFS };
    return normalizeScrubberRailPrefs(JSON.parse(raw) as Partial<ScrubberRailPrefs>);
  } catch {
    return { ...DEFAULT_SCRUBBER_RAIL_PREFS };
  }
}

export function saveScrubberRailPrefs(prefs: ScrubberRailPrefs): void {
  const normalized = normalizeScrubberRailPrefs(prefs);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SCRUBBER_RAIL_PREFS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota/privacy errors
  }
  try {
    window.dispatchEvent(
      new CustomEvent<ScrubberRailPrefs>(SCRUBBER_RAIL_PREFS_EVENT, { detail: normalized }),
    );
  } catch {
    // Ignore environments without CustomEvent
  }
}

export function subscribeScrubberRailPrefs(onChange: (prefs: ScrubberRailPrefs) => void): () => void {
  if (typeof window === 'undefined') return () => {};
  const handleCustom = (ev: Event) => {
    const custom = ev as CustomEvent<ScrubberRailPrefs>;
    onChange(normalizeScrubberRailPrefs(custom.detail));
  };
  const handleStorage = (ev: StorageEvent) => {
    if (ev.key === SCRUBBER_RAIL_PREFS_STORAGE_KEY) {
      try {
        onChange(
          ev.newValue
            ? normalizeScrubberRailPrefs(JSON.parse(ev.newValue) as Partial<ScrubberRailPrefs>)
            : { ...DEFAULT_SCRUBBER_RAIL_PREFS },
        );
      } catch {
        onChange({ ...DEFAULT_SCRUBBER_RAIL_PREFS });
      }
    }
  };
  window.addEventListener(SCRUBBER_RAIL_PREFS_EVENT, handleCustom);
  window.addEventListener('storage', handleStorage);
  return () => {
    window.removeEventListener(SCRUBBER_RAIL_PREFS_EVENT, handleCustom);
    window.removeEventListener('storage', handleStorage);
  };
}

/**
 * Computes the next scroll offset for continuous fixed-pixel scrolling (no forced snap to tiles).
 */
export function computeFixedPixelStepOffset(
  currentScrollPos: number,
  maxScroll: number,
  delta: -1 | 1,
  stepPx: number,
): number {
  const safeMax = Math.max(0, Number.isFinite(maxScroll) ? maxScroll : 0);
  if (safeMax <= 0) return 0;
  const safeStep = clampScrubberStepPx(stepPx);
  const current = clampNum(currentScrollPos, 0, safeMax);
  return Math.round(clampNum(current + delta * safeStep, 0, safeMax));
}

export type RulerTickTier = 'major' | 'medium' | 'minor';

export interface RulerTickSpec {
  fraction: number; // 0..1
  label: string;
  isMajor: boolean;
  tier: RulerTickTier;
  percent: number;
}

/**
 * Standard precision ruler ticks: major ticks at 0/25/50/75/100%, minor hairlines at 12.5/37.5/62.5/87.5%.
 */
export function resolveScrubberQuarterTicks(): ReadonlyArray<RulerTickSpec> {
  return [
    { fraction: 0, label: '0%', isMajor: true, tier: 'major', percent: 0 },
    { fraction: 0.125, label: '', isMajor: false, tier: 'minor', percent: 12.5 },
    { fraction: 0.25, label: '25%', isMajor: true, tier: 'major', percent: 25 },
    { fraction: 0.375, label: '', isMajor: false, tier: 'minor', percent: 37.5 },
    { fraction: 0.5, label: '50%', isMajor: true, tier: 'major', percent: 50 },
    { fraction: 0.625, label: '', isMajor: false, tier: 'minor', percent: 62.5 },
    { fraction: 0.75, label: '75%', isMajor: true, tier: 'major', percent: 75 },
    { fraction: 0.875, label: '', isMajor: false, tier: 'minor', percent: 87.5 },
    { fraction: 1, label: '100%', isMajor: true, tier: 'major', percent: 100 },
  ];
}

/**
 * Three-tier high-density precision ticks along [0..100%] at 2.5% steps (41 marks):
 * - major: 0%, 25%, 50%, 75%, 100%
 * - medium: 10%, 20%, 30%, 40%, 60%, 70%, 80%, 90%
 * - minor: all remaining 2.5% micro ticks
 */
export function resolveThreeTierPrecisionTicks(): ReadonlyArray<RulerTickSpec> {
  const ticks: RulerTickSpec[] = [];
  for (let i = 0; i <= 40; i++) {
    const percent = Number((i * 2.5).toFixed(1));
    const fraction = i / 40;
    const isMajor = i === 0 || i === 10 || i === 20 || i === 30 || i === 40;
    const isMedium = !isMajor && i % 4 === 0; // multiples of 10% not already major (10,20,30,40,60,70,80,90)
    const tier: RulerTickTier = isMajor ? 'major' : isMedium ? 'medium' : 'minor';
    const label = isMajor || isMedium ? `${percent}%` : '';
    ticks.push({
      fraction,
      label,
      isMajor,
      tier,
      percent,
    });
  }
  return ticks;
}

export type ScrubberHueSlotId = 'cobalt' | 'amber' | 'emerald' | 'violet' | 'rose';

export interface ScrubberHueSlotSpec {
  slotId: ScrubberHueSlotId;
  hueDeg: number;
  label: string;
}

/**
 * Non-adjacent hue wheel sequence (>= 80deg circular separation between consecutive slots
 * including wrap-around 4 -> 0) so neighboring tile bands never visually bleed into each other.
 */
export const SCRUBBER_NON_ADJACENT_HUE_SLOTS: ReadonlyArray<ScrubberHueSlotSpec> = [
  { slotId: 'cobalt', hueDeg: 216, label: '钴蓝' },
  { slotId: 'amber', hueDeg: 36, label: '琥珀' },
  { slotId: 'emerald', hueDeg: 156, label: '翡翠' },
  { slotId: 'violet', hueDeg: 270, label: '紫罗兰' },
  { slotId: 'rose', hueDeg: 350, label: '珊瑚红' },
];

export function resolveNonAdjacentHueSlot(index: number): ScrubberHueSlotSpec {
  const count = SCRUBBER_NON_ADJACENT_HUE_SLOTS.length;
  const safeIdx = ((Math.round(index) % count) + count) % count;
  return SCRUBBER_NON_ADJACENT_HUE_SLOTS[safeIdx];
}

export type ScrubberGestureMode = 'idle' | 'undecided' | 'scrubbing' | 'gesture_mode_switch';

export const SCRUBBER_STRATEGY_ORDER: ReadonlyArray<ScrubberScrollStrategy> = [
  'snap_tile',
  'continuous_px',
  'page',
];

export function cycleScrubberStrategy(
  current: ScrubberScrollStrategy,
  delta: -1 | 1,
): ScrubberScrollStrategy {
  const idx = SCRUBBER_STRATEGY_ORDER.indexOf(current);
  const safeIdx = idx >= 0 ? idx : 0;
  const len = SCRUBBER_STRATEGY_ORDER.length;
  return SCRUBBER_STRATEGY_ORDER[(safeIdx + delta + len) % len];
}

export interface ScrubberGestureEvaluation {
  nextMode: ScrubberGestureMode;
  primaryDeltaPx: number;
  crossDeltaPx: number;
  switchDirection: -1 | 0 | 1;
  previewStrategy: ScrubberScrollStrategy | null;
}

/**
 * Computes the cross-axis pull distance (toward the opposite-edge orbs) required before
 * scrubbing yields to magnetic orb selection. Keeps scrubbing active until the pointer
 * gets genuinely close to the orbs.
 */
export function computeScrubberOrbSwitchThresholdPx(orbDistancePx: number): number {
  const safeSpan = Math.max(120, Number.isFinite(orbDistancePx) ? orbDistancePx : 320);
  const nearOrbMarginPx = Math.min(140, Math.max(72, safeSpan * 0.22));
  return Math.max(96, safeSpan - nearOrbMarginPx);
}

/**
 * Pure multi-axis pointer gesture arbiter separating longitudinal scrubbing from orthogonal
 * cross-axis swipes used to cycle scroll strategies (snap_tile <-> continuous_px <-> page).
 * - Non-orb side perpendicular movement ALWAYS stays in scrubbing mode.
 * - Orb-side perpendicular movement keeps scrubbing until the pointer approaches the orbs.
 */
export function evaluateScrubberDragGesture(params: {
  dx: number;
  dy: number;
  isVerticalRail: boolean;
  gestureModeSwitchEnabled: boolean;
  currentMode: ScrubberGestureMode;
  currentStrategy: ScrubberScrollStrategy;
  dockSide?: ScrubberDockSide;
  orbDistancePx?: number;
}): ScrubberGestureEvaluation {
  const dx = Number.isFinite(params.dx) ? params.dx : 0;
  const dy = Number.isFinite(params.dy) ? params.dy : 0;
  const primaryDeltaPx = params.isVerticalRail ? dy : dx;
  const crossDeltaPx = params.isVerticalRail ? dx : dy;
  const absPrimary = Math.abs(primaryDeltaPx);
  const absCross = Math.abs(crossDeltaPx);
  const dist = Math.hypot(dx, dy);

  if (!params.gestureModeSwitchEnabled) {
    return {
      nextMode: dist > 4 || params.currentMode === 'scrubbing' ? 'scrubbing' : 'undecided',
      primaryDeltaPx,
      crossDeltaPx,
      switchDirection: 0,
      previewStrategy: null,
    };
  }

  // Determine whether the perpendicular offset moves toward the opposite-edge orbs
  // (top -> down +y, bottom -> up -y, left -> right +x, right -> left -x).
  const hasDockSide =
    params.dockSide === 'top' ||
    params.dockSide === 'bottom' ||
    params.dockSide === 'left' ||
    params.dockSide === 'right';
  const towardOrbsSign =
    params.dockSide === 'top' || params.dockSide === 'left'
      ? 1
      : params.dockSide === 'bottom' || params.dockSide === 'right'
        ? -1
        : 0;
  const towardOrbsPx = hasDockSide ? crossDeltaPx * towardOrbsSign : absCross;
  const switchThresholdPx =
    typeof params.orbDistancePx === 'number' && Number.isFinite(params.orbDistancePx)
      ? computeScrubberOrbSwitchThresholdPx(params.orbDistancePx)
      : 240;

  let nextMode: ScrubberGestureMode = params.currentMode;

  if (nextMode === 'idle' || nextMode === 'undecided') {
    if (towardOrbsPx >= switchThresholdPx) {
      nextMode = 'gesture_mode_switch';
    } else if (absPrimary >= 6 || dist >= 6) {
      // Allow perpendicular scrubbing on the non-orb side and keep scrubbing on the orb side
      // until the pointer approaches the orbs.
      nextMode = 'scrubbing';
    } else {
      nextMode = 'undecided';
    }
  } else if (nextMode === 'scrubbing') {
    // Never abort scrubbing on the non-orb side; on the orb side wait until close to the orbs.
    if (towardOrbsPx >= switchThresholdPx) {
      nextMode = 'gesture_mode_switch';
    }
  }

  if (nextMode === 'gesture_mode_switch') {
    const switchDirection: -1 | 0 | 1 =
      crossDeltaPx >= 30 ? 1 : crossDeltaPx <= -30 ? -1 : 0;
    const previewStrategy =
      switchDirection === 0 ? null : cycleScrubberStrategy(params.currentStrategy, switchDirection);
    return {
      nextMode,
      primaryDeltaPx,
      crossDeltaPx,
      switchDirection,
      previewStrategy,
    };
  }

  return {
    nextMode,
    primaryDeltaPx,
    crossDeltaPx,
    switchDirection: 0,
    previewStrategy: null,
  };
}

export interface ScrubberMagneticOrb {
  strategy: ScrubberScrollStrategy;
  x: number;
  y: number;
  distPx: number;
  proximity: number;
  scale: number;
  contentOpacity: number;
  labelOpacity: number;
  highlighted: boolean;
  isCurrent: boolean;
}

export interface ScrubberMagneticOrbField {
  orbs: ScrubberMagneticOrb[];
  highlightedStrategy: ScrubberScrollStrategy | null;
  centerX: number;
  centerY: number;
  pullDir: 'up' | 'down' | 'left' | 'right';
}

/**
 * Pure 2D magnetic proximity math for perpendicular mode-switch edge hemispheres.
 * Places 3 ultra-thin edge-flush strips/hemispheres directly on the opposite border
 * of the viewport from the scrubber dock position (dock top -> bottom y=vh, dock bottom -> top y=0,
 * dock left -> right x=vw, dock right -> left x=0). At rest they sit flush as subtle lines;
 * when the pointer drags close to the opposite border (within 220px), they smoothly emerge
 * as hemispheres (0.28 -> 1.28) and progressively reveal icon + label text.
 */
export function computeScrubberMagneticOrbs(params: {
  anchorX: number;
  anchorY: number;
  pointerX: number;
  pointerY: number;
  dockSide: ScrubberDockSide;
  viewportWidth: number;
  viewportHeight: number;
  currentStrategy: ScrubberScrollStrategy;
  crossDeltaPx?: number;
}): ScrubberMagneticOrbField {
  const vw = Math.max(240, Number.isFinite(params.viewportWidth) ? params.viewportWidth : 1024);
  const vh = Math.max(240, Number.isFinite(params.viewportHeight) ? params.viewportHeight : 768);
  const ax = clampNum(Number.isFinite(params.anchorX) ? params.anchorX : vw * 0.5, 24, vw - 24);
  const ay = clampNum(Number.isFinite(params.anchorY) ? params.anchorY : 72, 24, vh - 24);
  const px = Number.isFinite(params.pointerX) ? params.pointerX : ax;
  const py = Number.isFinite(params.pointerY) ? params.pointerY : ay;

  let pullDir: 'up' | 'down' | 'left' | 'right';
  let targetCenterX: number;
  let targetCenterY: number;
  let rawCoords: Array<{ strategy: ScrubberScrollStrategy; x: number; y: number }>;

  if (params.dockSide === 'top') {
    // Scrubber is docked at top -> hemispheres sit flush on the very bottom edge
    pullDir = 'down';
    targetCenterX = clampNum(ax, 140, vw - 140);
    targetCenterY = vh;
    rawCoords = [
      { strategy: 'snap_tile', x: targetCenterX - 84, y: targetCenterY },
      { strategy: 'continuous_px', x: targetCenterX, y: targetCenterY },
      { strategy: 'page', x: targetCenterX + 84, y: targetCenterY },
    ];
  } else if (params.dockSide === 'bottom') {
    // Scrubber is docked at bottom -> hemispheres sit flush on the very top edge
    pullDir = 'up';
    targetCenterX = clampNum(ax, 140, vw - 140);
    targetCenterY = 0;
    rawCoords = [
      { strategy: 'snap_tile', x: targetCenterX - 84, y: targetCenterY },
      { strategy: 'continuous_px', x: targetCenterX, y: targetCenterY },
      { strategy: 'page', x: targetCenterX + 84, y: targetCenterY },
    ];
  } else if (params.dockSide === 'left') {
    // Scrubber is docked at left -> hemispheres sit flush on the very right edge
    pullDir = 'right';
    targetCenterX = vw;
    targetCenterY = clampNum(ay, 140, vh - 140);
    rawCoords = [
      { strategy: 'snap_tile', x: targetCenterX, y: targetCenterY - 84 },
      { strategy: 'continuous_px', x: targetCenterX, y: targetCenterY },
      { strategy: 'page', x: targetCenterX, y: targetCenterY + 84 },
    ];
  } else {
    // Scrubber is docked at right -> hemispheres sit flush on the very left edge
    pullDir = 'left';
    targetCenterX = 0;
    targetCenterY = clampNum(ay, 140, vh - 140);
    rawCoords = [
      { strategy: 'snap_tile', x: targetCenterX, y: targetCenterY - 84 },
      { strategy: 'continuous_px', x: targetCenterX, y: targetCenterY },
      { strategy: 'page', x: targetCenterX, y: targetCenterY + 84 },
    ];
  }

  const captureRadiusPx = 72;
  const influenceRadiusPx = 220;
  let closestIdx = -1;
  let closestDist = Infinity;

  const baseOrbs: ScrubberMagneticOrb[] = rawCoords.map((c, idx) => {
    const x = Math.round(c.x);
    const y = Math.round(c.y);
    const distPx = Math.hypot(px - x, py - y);
    if (distPx <= captureRadiusPx && distPx < closestDist) {
      closestDist = distPx;
      closestIdx = idx;
    }
    const proximity = clampNum(1 - distPx / influenceRadiusPx, 0, 1);
    const eased = Math.pow(proximity, 1.25);
    const scale = Number((0.28 + 0.98 * eased).toFixed(3));
    const contentOpacity = Number(clampNum((proximity - 0.28) / 0.44, 0, 1).toFixed(3));
    const labelOpacity = Number(clampNum((proximity - 0.52) / 0.32, 0, 1).toFixed(3));
    return {
      strategy: c.strategy,
      x,
      y,
      distPx: Number(distPx.toFixed(1)),
      proximity: Number(proximity.toFixed(3)),
      scale,
      contentOpacity,
      labelOpacity,
      highlighted: false,
      isCurrent: c.strategy === params.currentStrategy,
    };
  });

  if (closestIdx >= 0) {
    baseOrbs[closestIdx].highlighted = true;
    baseOrbs[closestIdx].scale = Math.max(baseOrbs[closestIdx].scale, 1.28);
    baseOrbs[closestIdx].contentOpacity = 1;
    baseOrbs[closestIdx].labelOpacity = 1;
  }

  return {
    orbs: baseOrbs,
    highlightedStrategy: closestIdx >= 0 ? baseOrbs[closestIdx].strategy : null,
    centerX: Math.round(targetCenterX),
    centerY: Math.round(targetCenterY),
    pullDir,
  };
}

export interface ScrubberTrackClickResolution {
  action: 'step_px' | 'scrub_fraction';
  delta: -1 | 1;
  targetFraction: number;
  targetOffsetPx: number | null;
}

/**
 * Resolves an empty-rail click under the active scroll strategy:
 * - continuous_px: steps strictly by ±stepPx toward the clicked side (never snaps)
 * - snap_tile / page: jumps directly to the clicked track fraction
 */
export function resolveScrubberTrackClickAction(params: {
  clickFraction: number;
  currentProgress: number;
  strategy: ScrubberScrollStrategy;
  currentScrollPos: number;
  maxScroll: number;
  stepPx: number;
}): ScrubberTrackClickResolution {
  const clickFrac = clampNum(params.clickFraction, 0, 1);
  const currProg = clampNum(params.currentProgress, 0, 1);
  const delta: -1 | 1 = clickFrac < currProg ? -1 : 1;
  const safeMax = Math.max(0, Number.isFinite(params.maxScroll) ? params.maxScroll : 0);

  if (params.strategy === 'continuous_px') {
    const targetOffsetPx = computeFixedPixelStepOffset(
      params.currentScrollPos,
      safeMax,
      delta,
      params.stepPx,
    );
    const targetFraction = safeMax > 0 ? targetOffsetPx / safeMax : clickFrac;
    return {
      action: 'step_px',
      delta,
      targetFraction,
      targetOffsetPx,
    };
  }

  return {
    action: 'scrub_fraction',
    delta,
    targetFraction: clickFrac,
    targetOffsetPx: safeMax > 0 ? Math.round(clickFrac * safeMax) : null,
  };
}

export interface CompositeRulerTileMarker {
  index: number;
  id: string;
  indexNum: string;
  shortLabel: string;
  fraction: number;
  bandStartFraction: number;
  bandEndFraction: number;
  bandColorSlot: ScrubberHueSlotId;
  bandHueDeg: number;
  overlapsViewport: boolean;
  overlapStartFraction: number;
  overlapEndFraction: number;
  overlapRatio: number;
  active: boolean;
  isOrigin: boolean;
  isTarget: boolean;
}

export interface CompositeRulerSnapshot {
  progress: number;
  viewportStartFraction: number;
  viewportSpanFraction: number;
  viewportEndFraction: number;
  quarterTicks: ReadonlyArray<RulerTickSpec>;
  precisionTicks: ReadonlyArray<RulerTickSpec>;
  tileMarkers: CompositeRulerTileMarker[];
  nearestQuarterPercent: number | null;
}

/**
 * Fuses viewport visible window, quarter & 3-tier ruler ticks (25% / 10% / 2.5%),
 * proportional non-adjacent hue tile/section range bands, and viewport intersection state
 * into a single normalized [0..1] coordinate space.
 */
export function computeCompositeRulerTicks(params: {
  progress: number;
  viewportSpanFraction: number;
  tileStops: ReadonlyArray<{
    id: string;
    label: string;
    fraction: number;
    startFraction?: number;
    endFraction?: number;
  }>;
  activeIndex: number;
  jumpCue?: ScrollJumpCue | null;
}): CompositeRulerSnapshot {
  const prog = clampNum(params.progress, 0, 1);
  const span = clampNum(params.viewportSpanFraction, 0.06, 1);
  const travel = Math.max(0, 1 - span);
  const viewportStartFraction = prog * travel;
  const viewportEndFraction = clampNum(viewportStartFraction + span, viewportStartFraction, 1);

  const count = Math.max(1, params.tileStops.length);
  const tileMarkers: CompositeRulerTileMarker[] = params.tileStops.map((stop, idx) => {
    const rawParts = stop.label.split('·');
    const hasNumPrefix = rawParts.length > 1 && /^\d+$/.test(rawParts[0].trim());
    const indexNum = hasNumPrefix ? rawParts[0].trim() : String(idx + 1).padStart(2, '0');
    const shortLabel = hasNumPrefix
      ? rawParts.slice(1).join('·').trim() || stop.label
      : stop.label;
    const clampedFrac = clampNum(stop.fraction, 0, 1);
    const hueSpec = resolveNonAdjacentHueSlot(idx);

    let bandStartFraction: number;
    let bandEndFraction: number;
    if (
      typeof stop.startFraction === 'number' &&
      Number.isFinite(stop.startFraction) &&
      typeof stop.endFraction === 'number' &&
      Number.isFinite(stop.endFraction)
    ) {
      bandStartFraction = clampNum(stop.startFraction, 0, 1);
      bandEndFraction = clampNum(stop.endFraction, Math.min(1, bandStartFraction + 0.01), 1);
    } else {
      // Fallback: derive proportional slices evenly partitioned around stops
      bandStartFraction = clampNum(idx / count, 0, 1);
      bandEndFraction = clampNum((idx + 1) / count, Math.min(1, bandStartFraction + 0.01), 1);
    }

    const intStart = Math.max(bandStartFraction, viewportStartFraction);
    const intEnd = Math.min(bandEndFraction, viewportEndFraction);
    const bandLen = Math.max(0.001, bandEndFraction - bandStartFraction);
    const overlapsViewport = intEnd - intStart > 0.002;
    const overlapRatio = overlapsViewport ? clampNum((intEnd - intStart) / bandLen, 0, 1) : 0;

    return {
      index: idx,
      id: stop.id,
      indexNum,
      shortLabel,
      fraction: clampedFrac,
      bandStartFraction,
      bandEndFraction,
      bandColorSlot: hueSpec.slotId,
      bandHueDeg: hueSpec.hueDeg,
      overlapsViewport,
      overlapStartFraction: overlapsViewport ? intStart : 0,
      overlapEndFraction: overlapsViewport ? intEnd : 0,
      overlapRatio,
      active: idx === params.activeIndex,
      isOrigin: Boolean(params.jumpCue && params.jumpCue.fromIndex === idx && params.jumpCue.toIndex !== idx),
      isTarget: Boolean(params.jumpCue && params.jumpCue.toIndex === idx),
    };
  });

  const milestones = [0, 0.25, 0.5, 0.75, 1];
  let nearestQuarterPercent: number | null = null;
  for (const m of milestones) {
    if (Math.abs(prog - m) <= 0.025) {
      nearestQuarterPercent = Math.round(m * 100);
      break;
    }
  }

  return {
    progress: prog,
    viewportStartFraction,
    viewportSpanFraction: span,
    viewportEndFraction,
    quarterTicks: resolveScrubberQuarterTicks(),
    precisionTicks: resolveThreeTierPrecisionTicks(),
    tileMarkers,
    nearestQuarterPercent,
  };
}


