export type ViewportFitTier = 'normal' | 'compact' | 'ultra';

export interface TileViewportFitResult {
  tier: ViewportFitTier;
  effectiveHeightPx: number;
  maxTileHeightPx: number;
  zoom: number;
  fitted: boolean;
  simplifyPrimary: boolean;
}

/**
 * Determines whether the effective viewport height is so tight (due to browser zoom,
 * in-app UI zoom, or a short split window) that the primary hero tile should simplify
 * its secondary clutter and enlarge primary text instead of shrinking fonts down.
 */
export function shouldSimplifyPrimaryTile(
  effectiveViewportHeightPx: number,
  uiZoomScale = 1,
): boolean {
  const safeZoom = Number.isFinite(uiZoomScale) ? Math.max(1, uiZoomScale) : 1;
  const safeH = Number.isFinite(effectiveViewportHeightPx)
    ? Math.max(0, effectiveViewportHeightPx)
    : 0;
  if (safeZoom >= 1.55) return true;
  return safeH > 0 && safeH < 420;
}

/**
 * Computes the effective CSS viewport height accounting for in-app smooth UI zoom scale.
 */
export function computeEffectiveViewportHeight(
  scrollportHeightPx: number,
  uiZoomScale = 1,
): number {
  const safeH = Number.isFinite(scrollportHeightPx) ? Math.max(0, scrollportHeightPx) : 0;
  const safeZoom = Number.isFinite(uiZoomScale) ? Math.max(1, uiZoomScale) : 1;
  if (safeH <= 0) return 0;
  return Math.max(80, Math.round(safeH / safeZoom));
}

/**
 * Classifies the visible scroll viewport height into a responsive density tier
 * so launcher tiles automatically tighten or simplify before any zoom scaling is needed.
 */
export function resolveViewportFitTier(effectiveViewportHeightPx: number): ViewportFitTier {
  const safeH = Number.isFinite(effectiveViewportHeightPx)
    ? Math.max(0, effectiveViewportHeightPx)
    : 0;
  if (safeH > 0 && safeH < 420) return 'ultra';
  if (safeH > 0 && safeH < 600) return 'compact';
  return 'normal';
}

/**
 * Computes the maximum allowed height for a single tile so the entire tile fits cleanly
 * inside the visible scroll viewport without being sliced top/bottom.
 */
export function computeTileViewportMaxHeight(
  scrollportHeightPx: number,
  reservePx = 10,
): number {
  const safeH = Number.isFinite(scrollportHeightPx) ? Math.max(0, scrollportHeightPx) : 0;
  const safeReserve = Number.isFinite(reservePx) ? Math.max(0, reservePx) : 0;
  if (safeH <= 0) return 0;
  return Math.max(84, Math.floor(safeH - safeReserve));
}

/**
 * Computes a gentle proportional CSS zoom factor (clamped to [minZoom, 1]) so tiles fit
 * without crushing typography into unreadable micro-text.
 */
export function computeTileFitZoom(
  naturalHeightPx: number,
  maxTileHeightPx: number,
  minZoom = 0.72,
): number {
  if (
    !Number.isFinite(naturalHeightPx) ||
    !Number.isFinite(maxTileHeightPx) ||
    naturalHeightPx <= 0 ||
    maxTileHeightPx <= 0
  ) {
    return 1;
  }
  if (naturalHeightPx <= maxTileHeightPx) return 1;
  const safeMin = Math.max(0.5, Math.min(1, Number.isFinite(minZoom) ? minZoom : 0.72));
  const rawRatio = maxTileHeightPx / naturalHeightPx;
  return Math.max(safeMin, Math.min(1, Math.floor(rawRatio * 1000) / 1000));
}

/**
 * Resolves the complete viewport-fit policy for a single launcher tile.
 * When `isPrimaryTile` is true and zoom is high / viewport is short, it prioritizes
 * `simplifyPrimary: true` with `zoom: 1` (enlarged readable fonts) instead of shrinking.
 */
export function resolveTileViewportFit(
  scrollportHeightPx: number,
  naturalHeightPx: number,
  reservePx = 10,
  minZoom = 0.72,
  options?: { isPrimaryTile?: boolean; uiZoomScale?: number },
): TileViewportFitResult {
  const uiZoomScale = options?.uiZoomScale ?? 1;
  const isPrimaryTile = options?.isPrimaryTile ?? false;
  const effectiveHeightPx = computeEffectiveViewportHeight(scrollportHeightPx, uiZoomScale);
  const simplifyPrimary = shouldSimplifyPrimaryTile(effectiveHeightPx, uiZoomScale);
  const tier = simplifyPrimary ? 'ultra' : resolveViewportFitTier(effectiveHeightPx);
  const maxTileHeightPx = computeTileViewportMaxHeight(scrollportHeightPx, reservePx);

  if (isPrimaryTile && simplifyPrimary) {
    return {
      tier,
      effectiveHeightPx,
      maxTileHeightPx,
      zoom: 1,
      fitted: false,
      simplifyPrimary: true,
    };
  }

  const zoom = computeTileFitZoom(naturalHeightPx, maxTileHeightPx, minZoom);
  return {
    tier,
    effectiveHeightPx,
    maxTileHeightPx,
    zoom,
    fitted: zoom < 0.995,
    simplifyPrimary,
  };
}
