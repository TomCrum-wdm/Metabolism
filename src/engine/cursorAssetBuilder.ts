import { PointerReticleShape, UiCursorStyleId } from './pointerSystem';

export interface CursorBitmapSpec {
  readonly svg: string;
  readonly viewBox: string;
  readonly width: number;
  readonly height: number;
  readonly hotspotX: number;
  readonly hotspotY: number;
}

export interface HiDpiCursorPngSet {
  readonly entries: ReadonlyArray<{ dpr: number; uri: string }>;
}

const MAX_CURSOR_CSS_PX = 120;
const MIN_CURSOR_CSS_PX = 16;
const MAX_CACHE_ENTRIES = 512;

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function sanitizeColor(raw: string | undefined, fallback: string): string {
  if (typeof raw === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(raw.trim())) {
    return raw.trim();
  }
  return fallback;
}

/**
 * Returns the full set of supersampled DPR tiers to rasterize for the cursor cache.
 * Completely independent of WebGPU adaptive resolution, FPS, or simulation load:
 * always pre-builds sharp 1x/2x/3x/4x tiers (and higher if the device display exceeds 4x).
 */
export function getCursorRasterDprTiers(): ReadonlyArray<number> {
  const maxDisplayDpr =
    typeof window !== 'undefined' && Number.isFinite(window.devicePixelRatio)
      ? Math.max(1, Math.ceil(window.devicePixelRatio))
      : 1;
  const maxTier = Math.min(6, Math.max(4, maxDisplayDpr));
  const tiers: number[] = [];
  for (let d = 1; d <= maxTier; d++) {
    tiers.push(d);
  }
  return tiers;
}

function buildTagArcSvg(tagColors: ReadonlyArray<string>, radius: number): string {
  if (tagColors.length === 0) return '';
  if (tagColors.length === 1) {
    const col = sanitizeColor(tagColors[0], '#38BDF8');
    return `<circle cx="0" cy="0" r="${radius}" stroke="${col}" stroke-width="2.1" fill="none" opacity="0.92"/>`;
  }
  const n = tagColors.length;
  const gapRad = Math.min(0.24, Math.PI / (n * 2.6));
  const stepRad = (Math.PI * 2) / n;
  let out = '';
  for (let i = 0; i < n; i++) {
    const startAngle = -Math.PI / 2 + i * stepRad + gapRad * 0.5;
    const endAngle = -Math.PI / 2 + (i + 1) * stepRad - gapRad * 0.5;
    const x1 = Math.cos(startAngle) * radius;
    const y1 = Math.sin(startAngle) * radius;
    const x2 = Math.cos(endAngle) * radius;
    const y2 = Math.sin(endAngle) * radius;
    const largeArc = endAngle - startAngle > Math.PI ? 1 : 0;
    const col = sanitizeColor(tagColors[i], '#38BDF8');
    out += `<path d="M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${radius} ${radius} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}" stroke="${col}" stroke-width="2.1" fill="none" opacity="0.92"/>`;
  }
  return out;
}

/**
 * Replaces the SVG root width/height so the vector paths themselves are rasterized natively
 * at full physical pixel resolution (dpr * logical size) rather than upscaling a 1x bitmap.
 */
function buildSvgAtPhysicalSize(
  spec: CursorBitmapSpec,
  physWidth: number,
  physHeight: number,
): string {
  return spec.svg.replace(
    /^<svg([^>]*?)width="\d+"([^>]*?)height="\d+"/,
    `<svg$1width="${physWidth}"$2height="${physHeight}"`,
  );
}

/**
 * Generates a self-contained SVG cursor for any of the 6 modern UI cursor styles.
 * Uses strictly valid SVG attributes (no HTML/CSS drop-shadow filters) and safe integer hotspots
 * so Desktop and Android Chromium/Edge/Firefox/Safari render it identically in the native cursor layer.
 */
export function buildUiCursorSvg(
  styleId: UiCursorStyleId,
  accentColor: string,
  opts: {
    scale?: number;
    opacity?: number;
    interactive?: boolean;
    pressed?: boolean;
  } = {},
): CursorBitmapSpec {
  const accent = sanitizeColor(accentColor, '#38BDF8');
  const scale =
    Math.min(2.2, Math.max(0.6, opts.scale ?? 1)) *
    (opts.pressed ? 0.9 : opts.interactive ? 1.06 : 1);
  const opacity = Math.min(1, Math.max(0.25, opts.opacity ?? 0.96)).toFixed(2);
  const interactive = Boolean(opts.interactive);

  let baseW = 28;
  let baseH = 30;
  let vb = '-3 -3 28 30';
  let hxBase = 3;
  let hyBase = 3;
  let body = '';

  if (styleId === 'minimal_dot') {
    baseW = 28;
    baseH = 28;
    vb = '-14 -14 28 28';
    hxBase = 14;
    hyBase = 14;
    const rOuter = interactive ? 10 : 7;
    body = [
      `<circle cx="0" cy="0" r="${rOuter}" fill="${interactive ? `${accent}33` : 'rgba(226,232,240,0.12)'}" stroke="#020617" stroke-width="3" opacity="0.82"/>`,
      `<circle cx="0" cy="0" r="${rOuter}" fill="none" stroke="${interactive ? accent : '#E2E8F0'}" stroke-width="${interactive ? '1.6' : '1.25'}"/>`,
      `<circle cx="0" cy="0" r="${interactive ? 2.8 : 2.3}" fill="#020617"/>`,
      `<circle cx="0" cy="0" r="${interactive ? 2.0 : 1.7}" fill="${interactive ? accent : '#FFFFFF'}"/>`,
    ].join('');
  } else if (styleId === 'tactical_cross') {
    baseW = 28;
    baseH = 28;
    vb = '-14 -14 28 28';
    hxBase = 14;
    hyBase = 14;
    body = [
      `<path d="M -10 0 H -3.5 M 3.5 0 H 10 M 0 -10 V -3.5 M 0 3.5 V 10" stroke="#020617" stroke-width="3.6" stroke-linecap="round"/>`,
      `<path d="M -10 0 H -3.5 M 3.5 0 H 10 M 0 -10 V -3.5 M 0 3.5 V 10" stroke="${interactive ? accent : '#F8FAFC'}" stroke-width="1.5" stroke-linecap="round"/>`,
      `<circle cx="0" cy="0" r="${interactive ? 2.4 : 1.4}" fill="${interactive ? accent : '#FFFFFF'}" stroke="#020617" stroke-width="0.9"/>`,
    ].join('');
  } else if (styleId === 'classic_sharp') {
    baseW = 26;
    baseH = 28;
    vb = '-3 -3 26 28';
    hxBase = 3;
    hyBase = 3;
    body = [
      `<path d="M 0 0 L 0 18.5 L 5.1 13.7 L 8.9 21.1 L 11.7 19.7 L 7.9 12.4 L 14.5 12.0 Z" fill="#020617" stroke="#020617" stroke-width="2.6" stroke-linejoin="round" opacity="0.65"/>`,
      `<path d="M 0 0 L 0 18.5 L 5.1 13.7 L 8.9 21.1 L 11.7 19.7 L 7.9 12.4 L 14.5 12.0 Z" fill="${interactive ? '#F8FAFC' : '#0B101D'}" stroke="${interactive ? accent : '#F8FAFC'}" stroke-width="1.55" stroke-linejoin="round"/>`,
    ].join('');
  } else if (styleId === 'neon_wireframe') {
    baseW = 28;
    baseH = 30;
    vb = '-3 -3 28 30';
    hxBase = 3;
    hyBase = 3;
    body = [
      `<path d="M 0.5 0.5 L 3.4 18.0 L 8.0 13.4 L 12.3 20.6 L 13.7 19.8 L 9.8 12.9 L 16.0 12.1 Z" fill="none" stroke="#020617" stroke-width="3.6" stroke-linejoin="round" opacity="0.88"/>`,
      `<path d="M 0.5 0.5 L 3.4 18.0 L 8.0 13.4 L 12.3 20.6 L 13.7 19.8 L 9.8 12.9 L 16.0 12.1 Z" fill="${interactive ? `${accent}44` : 'rgba(2,6,23,0.62)'}" stroke="${accent}" stroke-width="${interactive ? '1.85' : '1.45'}" stroke-linejoin="round"/>`,
      `<path d="M 0.5 0.5 L 8.0 13.4" stroke="#FFFFFF" stroke-width="0.9" stroke-opacity="0.85"/>`,
      `<circle cx="0.9" cy="0.9" r="1.45" fill="#FFFFFF"/>`,
    ].join('');
  } else if (styleId === 'glass_halo') {
    baseW = 34;
    baseH = 36;
    vb = '-8 -8 34 36';
    hxBase = 8;
    hyBase = 8;
    body = [
      `<defs><linearGradient id="g" x1="0" y1="0" x2="14" y2="20" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.96"/><stop offset="55%" stop-color="#E2E8F0" stop-opacity="0.74"/><stop offset="100%" stop-color="${accent}" stop-opacity="0.85"/></linearGradient></defs>`,
      `<circle cx="0" cy="0" r="${interactive ? 7.2 : 5.4}" fill="${accent}26" stroke="${accent}" stroke-width="1.05" stroke-opacity="${interactive ? '0.92' : '0.58'}"/>`,
      `<path d="M 0 0 L 3.3 18.2 L 8.1 13.7 L 12.6 20.6 L 14.1 19.7 L 9.9 13.0 L 16.2 12.1 Z" fill="#020617" stroke="#020617" stroke-width="2.2" stroke-linejoin="round" opacity="0.6"/>`,
      `<path d="M 0 0 L 3.3 18.2 L 8.1 13.7 L 12.6 20.6 L 14.1 19.7 L 9.9 13.0 L 16.2 12.1 Z" fill="url(#g)" stroke="#FFFFFF" stroke-width="1.15" stroke-linejoin="round"/>`,
      `<circle cx="0.7" cy="0.7" r="1.2" fill="#FFFFFF"/>`,
    ].join('');
  } else {
    // aerospace_prism (default sculptural dual-facet cursor)
    baseW = 28;
    baseH = 30;
    vb = '-3 -3 28 30';
    hxBase = 3;
    hyBase = 3;
    body = [
      `<defs>`,
      `<linearGradient id="wl" x1="0" y1="0" x2="9" y2="18" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#FFFFFF"/><stop offset="60%" stop-color="#F1F5F9"/><stop offset="100%" stop-color="#CBD5E1"/></linearGradient>`,
      `<linearGradient id="wr" x1="2" y1="1" x2="15" y2="15" gradientUnits="userSpaceOnUse"><stop offset="0%" stop-color="#E2E8F0"/><stop offset="100%" stop-color="${interactive ? accent : '#94A3B8'}"/></linearGradient>`,
      `</defs>`,
      `<path d="M 0 0 L 2.9 18.8 C 3.05 19.75 4.2 20.1 4.9 19.45 L 8.55 15.95 L 11.45 21.4 C 11.8 22.05 12.6 22.3 13.25 21.95 L 14.3 21.4 C 14.95 21.05 15.2 20.25 14.85 19.6 L 11.95 14.2 L 16.95 13.55 C 17.9 13.42 18.3 12.25 17.6 11.58 L 1.75 -0.35 C 0.9 -0.98 -0.15 -0.3 0 0 Z" fill="#020617" fill-opacity="0.92"/>`,
      `<path d="M 0.9 1.1 L 3.7 17.7 L 8.2 13.4 L 12.5 20.5 L 13.6 19.9 L 9.9 13.1 L 15.9 12.3 Z" fill="url(#wr)" stroke="${interactive ? accent : '#0F172A'}" stroke-width="${interactive ? '1.1' : '0.7'}" stroke-linejoin="round"/>`,
      `<path d="M 0.9 1.1 L 3.7 17.7 L 8.2 13.4 Z" fill="url(#wl)"/>`,
      `<path d="M 0.9 1.1 L 8.2 13.4" stroke="#FFFFFF" stroke-width="0.7" stroke-opacity="0.92" stroke-linecap="round"/>`,
      `<circle cx="1.25" cy="1.35" r="${interactive ? '1.35' : '0.9'}" fill="${interactive ? accent : '#FFFFFF'}"/>`,
    ].join('');
  }

  const width = clampInt(baseW * scale, MIN_CURSOR_CSS_PX, MAX_CURSOR_CSS_PX);
  const height = clampInt(baseH * scale, MIN_CURSOR_CSS_PX, MAX_CURSOR_CSS_PX);
  const hotspotX = clampInt((hxBase / baseW) * width, 0, width - 1);
  const hotspotY = clampInt((hyBase / baseH) * height, 0, height - 1);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${vb}" fill="none" shape-rendering="geometricPrecision"><g opacity="${opacity}">${body}</g></svg>`;
  return { svg, viewBox: vb, width, height, hotspotX, hotspotY };
}

export function buildIBeamCursorSvg(
  accentColor: string,
  scale = 1,
  opacity = 0.96,
): CursorBitmapSpec {
  const accent = sanitizeColor(accentColor, '#38BDF8');
  const effScale = Math.min(2.0, Math.max(0.7, scale));
  const width = clampInt(20 * effScale, MIN_CURSOR_CSS_PX, MAX_CURSOR_CSS_PX);
  const height = clampInt(24 * effScale, MIN_CURSOR_CSS_PX, MAX_CURSOR_CSS_PX);
  const hotspotX = clampInt(width / 2, 0, width - 1);
  const hotspotY = clampInt(height / 2, 0, height - 1);
  const op = Math.min(1, Math.max(0.25, opacity)).toFixed(2);
  const vb = '-10 -12 20 24';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${vb}" fill="none" shape-rendering="geometricPrecision"><g opacity="${op}"><path d="M -4 -8.5 H 4 M -4 8.5 H 4 M 0 -8.5 V 8.5" stroke="#020617" stroke-width="3.8" stroke-linecap="round"/><path d="M -3.5 -8.5 H 3.5 M -3.5 8.5 H 3.5 M 0 -8.5 V 8.5" stroke="#F8FAFC" stroke-width="1.6" stroke-linecap="round"/><circle cx="0" cy="0" r="1.35" fill="${accent}"/></g></svg>`;
  return { svg, viewBox: vb, width, height, hotspotX, hotspotY };
}

export function buildReticleCursorSvg(
  shape: PointerReticleShape,
  primaryColor: string,
  secondaryColor: string,
  tagColors: ReadonlyArray<string>,
  opts: {
    scale?: number;
    opacity?: number;
    showTagArcs?: boolean;
  } = {},
): CursorBitmapSpec {
  const pCol = sanitizeColor(primaryColor, '#38BDF8');
  const sCol = sanitizeColor(secondaryColor, '#06B6D4');
  const effScale = Math.min(2.2, Math.max(0.6, opts.scale ?? 1));
  const op = Math.min(1, Math.max(0.25, opts.opacity ?? 0.96)).toFixed(2);
  const base = 44;
  const size = clampInt(base * effScale, 24, MAX_CURSOR_CSS_PX);
  const half = clampInt(size / 2, 0, size - 1);
  const vb = '-22 -22 44 44';

  const arcs = opts.showTagArcs ? buildTagArcSvg(tagColors, 16) : '';
  let shapeMarkup = '';

  if (shape === 'camera') {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.7" fill="none"><circle cx="0" cy="0" r="10.5" stroke-dasharray="3 3" opacity="0.9"/><path d="M -19 0 H -13 M 13 0 H 19 M 0 -19 V -13 M 0 13 V 19" stroke="${sCol}" stroke-width="1.8"/><path d="M -9 -5 V -9 H -5 M 5 -9 H 9 V -5 M -9 5 V 9 H -5 M 5 9 H 9 V 5"/><circle cx="0" cy="0" r="2.3" fill="${sCol}" stroke="#020617" stroke-width="0.6"/></g>`;
  } else if (shape === 'destroy') {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.75" fill="none"><polygon points="0,-13 13,0 0,13 -13,0" opacity="0.95"/><path d="M -19 -19 L -11 -11 M 19 -19 L 11 -11 M -19 19 L -11 11 M 19 19 L 11 11" stroke="${sCol}" stroke-width="1.9"/><path d="M -6 0 H -2 M 2 0 H 6 M 0 -6 V -2 M 0 2 V 6" stroke="#FFFFFF" stroke-width="1.4"/><circle cx="0" cy="0" r="1.8" fill="${pCol}" stroke="#020617" stroke-width="0.6"/></g>`;
  } else if (shape === 'survey') {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.55" fill="none"><circle cx="0" cy="0" r="9.5" opacity="0.9"/><path d="M -20 0 H -5 M 5 0 H 20 M 0 -20 V -5 M 0 5 V 20" stroke="${sCol}"/><path d="M -12 -2.5 V 2.5 M -8 -1.8 V 1.8 M 8 -1.8 V 1.8 M 12 -2.5 V 2.5" stroke="${pCol}"/><path d="M -2.5 -12 H 2.5 M -1.8 -8 H 1.8 M -1.8 8 H 1.8 M -2.5 12 H 2.5" stroke="${pCol}"/><circle cx="0" cy="0" r="1.9" fill="#FFFFFF" stroke="#020617" stroke-width="0.6"/></g>`;
  } else if (shape === 'create') {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.65" fill="none"><rect x="-9" y="-9" width="18" height="18" rx="2" opacity="0.92"/><path d="M -4 0 H 4 M 0 -4 V 4" stroke="#FFFFFF" stroke-width="1.7"/><path d="M 11 -15 H 17 M 14 -18 V -12" stroke="${sCol}" stroke-width="1.7"/></g>`;
  } else if (shape === 'cosmos') {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.6" fill="none"><ellipse cx="0" cy="0" rx="13.5" ry="6.5" transform="rotate(-24)" opacity="0.95"/><circle cx="-11" cy="5" r="2.2" fill="${sCol}" stroke="none"/><circle cx="11" cy="-5" r="2.2" fill="${pCol}" stroke="none"/><circle cx="0" cy="0" r="3" stroke="${sCol}"/></g>`;
  } else if (shape === 'debug') {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.65" fill="none"><path d="M -12 -6 V -12 H -6 M 6 -12 H 12 V -6 M -12 6 V 12 H -6 M 6 12 H 12 V 6"/><path d="M -19 0 H -13 M 13 0 H 19 M 0 -19 V -13 M 0 13 V 19" stroke="${sCol}" stroke-width="1.85"/><rect x="-4" y="-4" width="8" height="8" stroke="${sCol}" stroke-width="1.35"/><circle cx="0" cy="0" r="1.5" fill="#FFFFFF" stroke="#020617" stroke-width="0.5"/></g>`;
  } else {
    shapeMarkup = `<g stroke="${pCol}" stroke-width="1.65" fill="none"><path d="M -11 -4 L -17 0 L -11 4 M 11 -4 L 17 0 L 11 4" stroke="${sCol}" stroke-width="1.9"/><polygon points="0,-9 8,0 0,9 -8,0" opacity="0.92"/><circle cx="0" cy="0" r="2.1" fill="${pCol}" stroke="#020617" stroke-width="0.5"/></g>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="${vb}" fill="none" shape-rendering="geometricPrecision"><g opacity="${op}"><circle cx="0" cy="0" r="19" fill="rgba(2,6,23,0.18)"/>${arcs}${shapeMarkup}</g></svg>`;
  return { svg, viewBox: vb, width: size, height: size, hotspotX: half, hotspotY: half };
}

export function svgToDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

// Per-(key, dpr) raster PNG cache — decoupled from any adaptive resolution or compute budget
const pngTierCache = new Map<string, string>();
const inflightRasterTierKeys = new Set<string>();

function tierCacheKey(baseKey: string, dpr: number): string {
  return `${baseKey}@${dpr}x`;
}

export function getCachedHiDpiCursorSet(baseKey: string): HiDpiCursorPngSet | null {
  const tiers = getCursorRasterDprTiers();
  const entries: Array<{ dpr: number; uri: string }> = [];
  for (const dpr of tiers) {
    const uri = pngTierCache.get(tierCacheKey(baseKey, dpr));
    if (uri) {
      entries.push({ dpr, uri });
    }
  }
  return entries.length > 0 ? { entries } : null;
}

/**
 * Rasterizes the SVG natively at every HiDPI density tier (1x, 2x, 3x, 4x, and higher if display DPR > 4).
 * Vector paths are rendered straight at physical pixel size (spec.width * dpr) so edges stay razor sharp
 * on Retina desktop and high-DPI Android displays regardless of WebGPU compute throttling.
 */
export function ensureHiDpiCursorPngSet(
  baseKey: string,
  spec: CursorBitmapSpec,
  onReady: () => void,
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;
  const tiers = getCursorRasterDprTiers();

  for (const dpr of tiers) {
    const fullKey = tierCacheKey(baseKey, dpr);
    if (pngTierCache.has(fullKey) || inflightRasterTierKeys.has(fullKey)) continue;
    inflightRasterTierKeys.add(fullKey);

    const physW = spec.width * dpr;
    const physH = spec.height * dpr;
    const hiResSvg = dpr === 1 ? spec.svg : buildSvgAtPhysicalSize(spec, physW, physH);

    const img = new Image();
    img.onload = () => {
      inflightRasterTierKeys.delete(fullKey);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = physW;
        canvas.height = physH;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.clearRect(0, 0, physW, physH);
        ctx.drawImage(img, 0, 0, physW, physH);
        const pngUri = canvas.toDataURL('image/png');
        if (pngUri && pngUri.startsWith('data:image/png')) {
          if (pngTierCache.size >= MAX_CACHE_ENTRIES) {
            const oldest = pngTierCache.keys().next().value;
            if (oldest) pngTierCache.delete(oldest);
          }
          pngTierCache.set(fullKey, pngUri);
          onReady();
        }
      } catch {
        // Keep SVG vector URI fallback
      }
    };
    img.onerror = () => {
      inflightRasterTierKeys.delete(fullKey);
    };
    img.src = svgToDataUri(hiResSvg);
  }
}

/**
 * Generates ordered CSS cursor declarations combining:
 * 1) Direct lossless SVG vector URL fallback (instant on frame 0 and for browsers without image-set)
 * 2) -webkit-image-set(...) with full 1x..4x+ native-rasterized PNG bitmaps
 * 3) Standard image-set(...) with full 1x..4x+ native-rasterized PNG bitmaps
 */
export function buildCursorDeclarationList(
  spec: CursorBitmapSpec,
  hiDpiSet: HiDpiCursorPngSet | null,
  fallback: 'auto' | 'default' | 'pointer' | 'text' | 'crosshair',
): string {
  const hx = spec.hotspotX;
  const hy = spec.hotspotY;
  const svgUri = svgToDataUri(spec.svg);

  if (!hiDpiSet || hiDpiSet.entries.length === 0) {
    return `cursor: url("${svgUri}") ${hx} ${hy}, ${fallback} !important;`;
  }

  // Fallback url() uses the highest-res cached PNG at 1x? NO — url() renders at 1:1 CSS px,
  // so use lossless SVG for url() and full multi-DPR PNGs inside image-set()!
  const setParts = hiDpiSet.entries.map((e) => `url("${e.uri}") ${e.dpr}x`).join(', ');
  return [
    `cursor: url("${svgUri}") ${hx} ${hy}, ${fallback} !important;`,
    `cursor: -webkit-image-set(${setParts}) ${hx} ${hy}, ${fallback} !important;`,
    `cursor: image-set(${setParts}) ${hx} ${hy}, ${fallback} !important;`,
  ].join(' ');
}

export function buildDynamicCursorStylesheet(opts: {
  baseCursorDecls: string;
  uiDefaultCursorDecls: string;
  uiInteractiveCursorDecls: string;
  uiPressedCursorDecls: string;
  iBeamCursorDecls: string;
  isExplicitUiRole: boolean;
  isDebugMode: boolean;
  autoSwitchUiOnHover: boolean;
}): string {
  const rootSel = `html[data-ts-pointer-active='true']:not([data-ts-native-context-once='true'])`;
  const lines: string[] = [
    `${rootSel}, ${rootSel} body, ${rootSel} * { ${opts.baseCursorDecls} }`,
  ];

  const enableUiChromeCursors =
    !opts.isDebugMode && (opts.isExplicitUiRole || opts.autoSwitchUiOnHover);

  if (enableUiChromeCursors) {
    lines.push(
      `${rootSel} :is(header, aside, nav, [role="dialog"], [data-ui-viewport-shield="true"], button, a, select, input, label, [role="button"]), ${rootSel} :is(header, aside, nav, [role="dialog"], [data-ui-viewport-shield="true"]) * { ${opts.uiDefaultCursorDecls} }`,
    );
    lines.push(
      `${rootSel} :is(button, a, select, [role="button"], label, input[type="range"], input[type="checkbox"], input[type="radio"], input[type="color"]), ${rootSel} :is(button, a, select, [role="button"], label) * { ${opts.uiInteractiveCursorDecls} }`,
    );
    lines.push(
      `${rootSel} :is(button, a, select, [role="button"], label):active, ${rootSel} :is(button, a, select, [role="button"], label):active * { ${opts.uiPressedCursorDecls} }`,
    );
    lines.push(
      `${rootSel} :is(textarea, [contenteditable="true"], input[type="text"], input[type="number"], input[type="search"], input[type="email"], input[type="password"], input[type="url"], input[type="tel"], input:not([type])) { ${opts.iBeamCursorDecls} }`,
    );
  }

  // Native context menu pass-through unconditionally restores the OS cursor
  lines.push(
    `html[data-ts-native-context-once='true'], html[data-ts-native-context-once='true'] body, html[data-ts-native-context-once='true'] body * { cursor: auto !important; }`,
  );

  return lines.join('\n');
}
