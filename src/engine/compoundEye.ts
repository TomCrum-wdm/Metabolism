/**
 * Genuine Multi-Viewpoint Biological Compound Eye (Ommatidia) Optics Engine.
 * Computes curved corneal dome facet coordinates, per-ommatidium optical axes,
 * corneal pupil parallax offsets, atlas packing bounds, and configuration presets.
 */

export type CompoundEyePresetId =
  | 'dragonfly_dense'
  | 'bee_wide'
  | 'mantis_parallax'
  | 'primitive_lowres';

export interface CompoundEyeConfig {
  /** Target ommatidia count visible across the compound eye dome [7..217] */
  ommatidiaCount: number;
  /** Per-ommatidium micro-render resolution in pixels [4..64] */
  cellResolution: number;
  /** Angular divergence step per facet step in degrees [0.2..14] */
  interOmmatidialAngleDeg: number;
  /** Field of view of each individual ommatidium microlens [12..88 deg] */
  perEyeFovDeg: number;
  /** Corneal dome pupil baseline multiplier producing parallax between near & far objects [0..4.0] */
  parallaxBaseline: number;
  /** Compound eye mosaic coverage of viewport [25..100 %] */
  coveragePct: number;
  /** Per-ommatidium radial barrel/pincushion lens distortion [0..0.75] */
  lensDistortion: number;
  /** Subtle deterministic photoreceptor luminance/tint variance across facets [0..0.45] */
  brightnessVariance: number;
  /** Inter-facet dark chitin septum & edge vignette width [0.02..0.28] */
  septumWidth: number;
}

export const DEFAULT_COMPOUND_EYE_CONFIG: CompoundEyeConfig = {
  ommatidiaCount: 61,
  cellResolution: 20,
  interOmmatidialAngleDeg: 3.4,
  perEyeFovDeg: 34,
  parallaxBaseline: 1.25,
  coveragePct: 92,
  lensDistortion: 0.34,
  brightnessVariance: 0.16,
  septumWidth: 0.08,
};

export interface CompoundEyePresetSpec {
  id: CompoundEyePresetId;
  label: string;
  desc: string;
  config: CompoundEyeConfig;
}

export const COMPOUND_EYE_PRESETS: ReadonlyArray<CompoundEyePresetSpec> = [
  {
    id: 'dragonfly_dense',
    label: '蜻蜓复眼 (高密广域)',
    desc: '大量紧致小眼拼合全景，平滑细微视差',
    config: {
      ommatidiaCount: 127,
      cellResolution: 18,
      interOmmatidialAngleDeg: 2.6,
      perEyeFovDeg: 28,
      parallaxBaseline: 1.0,
      coveragePct: 100,
      lensDistortion: 0.28,
      brightnessVariance: 0.12,
      septumWidth: 0.06,
    },
  },
  {
    id: 'bee_wide',
    label: '蜜蜂复眼 (广角穹顶)',
    desc: '经典六角穹顶覆盖与显著单眼桶形畸变',
    config: { ...DEFAULT_COMPOUND_EYE_CONFIG },
  },
  {
    id: 'mantis_parallax',
    label: '螳螂复眼 (强立体视差)',
    desc: '增大角膜基线间距与单眼交叠，前景后景错位明显',
    config: {
      ommatidiaCount: 49,
      cellResolution: 26,
      interOmmatidialAngleDeg: 2.2,
      perEyeFovDeg: 38,
      parallaxBaseline: 2.8,
      coveragePct: 86,
      lensDistortion: 0.38,
      brightnessVariance: 0.18,
      septumWidth: 0.09,
    },
  },
  {
    id: 'primitive_lowres',
    label: '原始虫眼 (极低分辨率)',
    desc: '每只小眼仅 8×8 像素，强感光差与粗粝复眼视觉',
    config: {
      ommatidiaCount: 37,
      cellResolution: 8,
      interOmmatidialAngleDeg: 4.8,
      perEyeFovDeg: 42,
      parallaxBaseline: 1.5,
      coveragePct: 76,
      lensDistortion: 0.52,
      brightnessVariance: 0.28,
      septumWidth: 0.13,
    },
  },
];

function clampNum(v: unknown, fallback: number, lo: number, hi: number): number {
  const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
  return n < lo ? lo : n > hi ? hi : n;
}

export function clampCompoundEyeConfig(
  raw?: Partial<CompoundEyeConfig> | null,
): CompoundEyeConfig {
  const src = raw ?? {};
  return {
    ommatidiaCount: Math.round(
      clampNum(src.ommatidiaCount, DEFAULT_COMPOUND_EYE_CONFIG.ommatidiaCount, 7, 217),
    ),
    cellResolution: Math.round(
      clampNum(src.cellResolution, DEFAULT_COMPOUND_EYE_CONFIG.cellResolution, 4, 64),
    ),
    interOmmatidialAngleDeg: Number(
      clampNum(
        src.interOmmatidialAngleDeg,
        DEFAULT_COMPOUND_EYE_CONFIG.interOmmatidialAngleDeg,
        0.2,
        14.0,
      ).toFixed(2),
    ),
    perEyeFovDeg: Math.round(
      clampNum(src.perEyeFovDeg, DEFAULT_COMPOUND_EYE_CONFIG.perEyeFovDeg, 12, 88),
    ),
    parallaxBaseline: Number(
      clampNum(
        src.parallaxBaseline,
        DEFAULT_COMPOUND_EYE_CONFIG.parallaxBaseline,
        0.0,
        4.0,
      ).toFixed(2),
    ),
    coveragePct: Math.round(
      clampNum(src.coveragePct, DEFAULT_COMPOUND_EYE_CONFIG.coveragePct, 25, 100),
    ),
    lensDistortion: Number(
      clampNum(src.lensDistortion, DEFAULT_COMPOUND_EYE_CONFIG.lensDistortion, 0.0, 0.75).toFixed(
        2,
      ),
    ),
    brightnessVariance: Number(
      clampNum(
        src.brightnessVariance,
        DEFAULT_COMPOUND_EYE_CONFIG.brightnessVariance,
        0.0,
        0.45,
      ).toFixed(2),
    ),
    septumWidth: Number(
      clampNum(src.septumWidth, DEFAULT_COMPOUND_EYE_CONFIG.septumWidth, 0.02, 0.28).toFixed(3),
    ),
  };
}

export interface OmmatidiumCellSpec {
  /** Lattice column index (can be negative, centered at 0) */
  ix: number;
  /** Lattice row index (can be negative, centered at 0; even rows aligned, odd rows +0.5*hexScale) */
  iy: number;
  /** Packed atlas column index [0 .. atlasCols - 1] */
  tileCol: number;
  /** Packed atlas row index [0 .. atlasRows - 1] (0 = top of atlasRenderTarget) */
  tileRow: number;
  /** Normalized screen center in aspect-corrected centered space (cx in [-0.5*aspect..0.5*aspect], cy in [-0.5..0.5]) */
  centerX: number;
  centerY: number;
  /** Normalized dome coordinates in [-1..+1] relative to coverage radius */
  domeNx: number;
  domeNy: number;
  /** Horizontal & vertical optical axis divergence angles (radians) relative to main camera forward */
  yawOffsetRad: number;
  pitchOffsetRad: number;
  /** Unit pupil displacement weights on curved cornea dome (scaled by world baseline at render time) */
  pupilWeightRight: number;
  pupilWeightUp: number;
  pupilWeightBack: number;
  /** Deterministic photoreceptor gain matching GPU shader hash */
  brightnessGain: number;
}

export interface CompoundEyeLayout {
  config: CompoundEyeConfig;
  aspect: number;
  hexScale: number;
  minIx: number;
  maxIx: number;
  minIy: number;
  maxIy: number;
  atlasCols: number;
  atlasRows: number;
  effectiveCellRes: number;
  atlasWidth: number;
  atlasHeight: number;
  coverageNorm: number;
  cells: OmmatidiumCellSpec[];
}

const SQRT3 = Math.sqrt(3);
const SQRT3_HALF = SQRT3 * 0.5;
const DEG_TO_RAD = Math.PI / 180;

function fractJs(v: number): number {
  return v - Math.floor(v);
}

/** Deterministic per-ommatidium hash matching TSL shader formula 1:1 */
export function ommatidiumHash01(ix: number, iy: number): number {
  return fractJs(Math.sin(ix * 127.1 + iy * 311.7) * 43758.5453);
}

function collectLatticeCellsForScale(
  hexScale: number,
  aspect: number,
  coverageNorm: number,
): Array<{ ix: number; iy: number; cx: number; cy: number }> {
  const rowStepY = hexScale * SQRT3_HALF;
  const fullScreen = coverageNorm >= 0.995;
  const halfW = 0.5 * aspect;
  const halfH = 0.5;
  const padX = hexScale * 0.55;
  const padY = hexScale * 0.62;
  const maxAbsIy = Math.ceil((halfH + padY) / rowStepY) + 1;
  const maxAbsIx = Math.ceil((halfW + padX) / hexScale) + 1;

  const out: Array<{ ix: number; iy: number; cx: number; cy: number }> = [];
  for (let iy = -maxAbsIy; iy <= maxAbsIy; iy++) {
    const isOdd = Math.abs(iy - 2 * Math.floor(iy * 0.5));
    const cy = iy * rowStepY;
    for (let ix = -maxAbsIx; ix <= maxAbsIx; ix++) {
      const cx = (ix + 0.5 * isOdd) * hexScale;
      if (Math.abs(cx) > halfW + padX || Math.abs(cy) > halfH + padY) {
        continue;
      }
      if (!fullScreen) {
        const domeDist = Math.hypot(cx / Math.max(0.001, halfW), cy / halfH);
        if (domeDist > coverageNorm) {
          continue;
        }
      }
      out.push({ ix, iy, cx, cy });
    }
  }
  return out;
}

/**
 * Compute exact pointy-top hexagonal lattice & atlas tile packing matching the TSL composite pass 1:1.
 */
export function buildCompoundEyeLayout(
  rawConfig: Partial<CompoundEyeConfig> | CompoundEyeConfig,
  aspectRatio: number,
  maxTextureDim = 2048,
): CompoundEyeLayout {
  const cfg = clampCompoundEyeConfig(rawConfig);
  const aspect = Math.max(0.35, Math.min(4.0, Number.isFinite(aspectRatio) ? aspectRatio : 16 / 9));
  const coverageNorm = clampNum(cfg.coveragePct / 100, DEFAULT_COMPOUND_EYE_CONFIG.coveragePct / 100, 0.25, 1.0);
  const fullScreen = coverageNorm >= 0.995;

  const area = fullScreen
    ? aspect
    : Math.PI * (0.5 * aspect * coverageNorm) * (0.5 * coverageNorm);
  let hexScale = Math.sqrt(Math.max(1e-5, area) / (cfg.ommatidiaCount * SQRT3_HALF));
  hexScale = clampNum(hexScale, hexScale, 0.032, 0.65);

  // Refine hexScale slightly (3 iterations) so yielded lattice count sits tightly near cfg.ommatidiaCount
  let rawCells = collectLatticeCellsForScale(hexScale, aspect, coverageNorm);
  for (let iter = 0; iter < 3; iter++) {
    if (rawCells.length === 0) {
      hexScale *= 0.72;
    } else {
      const ratio = rawCells.length / cfg.ommatidiaCount;
      if (Math.abs(ratio - 1.0) <= 0.08) break;
      hexScale = clampNum(hexScale * Math.sqrt(ratio), hexScale, 0.032, 0.65);
    }
    rawCells = collectLatticeCellsForScale(hexScale, aspect, coverageNorm);
  }
  if (rawCells.length === 0) {
    rawCells = [{ ix: 0, iy: 0, cx: 0, cy: 0 }];
  }

  let minIx = Infinity;
  let maxIx = -Infinity;
  let minIy = Infinity;
  let maxIy = -Infinity;
  for (let i = 0; i < rawCells.length; i++) {
    const c = rawCells[i];
    if (c.ix < minIx) minIx = c.ix;
    if (c.ix > maxIx) maxIx = c.ix;
    if (c.iy < minIy) minIy = c.iy;
    if (c.iy > maxIy) maxIy = c.iy;
  }

  const atlasCols = Math.max(1, maxIx - minIx + 1);
  const atlasRows = Math.max(1, maxIy - minIy + 1);
  const maxDim = Math.max(256, Math.floor(maxTextureDim));
  const maxCellAllowed = Math.max(4, Math.floor(maxDim / Math.max(atlasCols, atlasRows)));
  const effectiveCellRes = Math.max(4, Math.min(cfg.cellResolution, maxCellAllowed));
  const atlasWidth = atlasCols * effectiveCellRes;
  const atlasHeight = atlasRows * effectiveCellRes;

  const halfW = 0.5 * aspect * coverageNorm;
  const halfH = 0.5 * coverageNorm;
  const stepAngleRad = cfg.interOmmatidialAngleDeg * DEG_TO_RAD;

  const cells: OmmatidiumCellSpec[] = new Array(rawCells.length);
  for (let i = 0; i < rawCells.length; i++) {
    const c = rawCells[i];
    const tileCol = c.ix - minIx;
    const tileRow = maxIy - c.iy; // Top row in screen UV (maxIy) maps to tileRow = 0 (top of RenderTarget)
    const domeNx = clampNum(c.cx / Math.max(0.05, halfW), 0, -1.35, 1.35);
    const domeNy = clampNum(c.cy / Math.max(0.05, halfH), 0, -1.35, 1.35);

    // Lattice steps from optical center (cx / hexScale, cy / (hexScale * SQRT3_HALF))
    const stepX = c.cx / hexScale;
    const stepY = c.cy / hexScale;
    const yawOffsetRad = stepX * stepAngleRad;
    const pitchOffsetRad = stepY * stepAngleRad;

    // Curved dome sag: peripheral ommatidia sit slightly recessed back along the corneal sphere
    const domeR2 = Math.min(1.4, domeNx * domeNx + domeNy * domeNy);
    const sagBack = domeR2 * 0.42;
    const h = ommatidiumHash01(c.ix, c.iy);
    const brightnessGain = 1.0 + (h - 0.5) * 2.0 * cfg.brightnessVariance;

    cells[i] = {
      ix: c.ix,
      iy: c.iy,
      tileCol,
      tileRow,
      centerX: c.cx,
      centerY: c.cy,
      domeNx,
      domeNy,
      yawOffsetRad,
      pitchOffsetRad,
      pupilWeightRight: domeNx,
      pupilWeightUp: domeNy,
      pupilWeightBack: sagBack,
      brightnessGain,
    };
  }

  return {
    config: cfg,
    aspect,
    hexScale,
    minIx,
    maxIx,
    minIy,
    maxIy,
    atlasCols,
    atlasRows,
    effectiveCellRes,
    atlasWidth,
    atlasHeight,
    coverageNorm,
    cells,
  };
}

export interface OmmatidiumWorldPose {
  position: [number, number, number];
  lookAt: [number, number, number];
  up: [number, number, number];
  fovDeg: number;
}

/**
 * Compute world-space micro-camera pose for a single biological ommatidium:
 * combines curved corneal dome spatial translation (genuine parallax) with
 * radial optical axis divergence (inter-ommatidial angle).
 */
export function computeOmmatidiumWorldPose(
  basePos: readonly [number, number, number],
  baseForward: readonly [number, number, number],
  baseUp: readonly [number, number, number],
  baseRight: readonly [number, number, number],
  cell: OmmatidiumCellSpec,
  worldBaselineMeters: number,
  perEyeFovDeg: number,
  lookDistanceMeters: number,
): OmmatidiumWorldPose {
  const b = Math.max(0, worldBaselineMeters);
  const px =
    basePos[0] +
    baseRight[0] * (cell.pupilWeightRight * b) +
    baseUp[0] * (cell.pupilWeightUp * b) -
    baseForward[0] * (cell.pupilWeightBack * b);
  const py =
    basePos[1] +
    baseRight[1] * (cell.pupilWeightRight * b) +
    baseUp[1] * (cell.pupilWeightUp * b) -
    baseForward[1] * (cell.pupilWeightBack * b);
  const pz =
    basePos[2] +
    baseRight[2] * (cell.pupilWeightRight * b) +
    baseUp[2] * (cell.pupilWeightUp * b) -
    baseForward[2] * (cell.pupilWeightBack * b);

  // Rotate optical axis smoothly on spherical cornea tangent:
  // yawOffsetRad > 0 (right side of eye) steers toward +baseRight;
  // pitchOffsetRad > 0 (top side of eye) steers toward +baseUp.
  const yaw = Math.max(-1.35, Math.min(1.35, cell.yawOffsetRad));
  const pitch = Math.max(-1.35, Math.min(1.35, cell.pitchOffsetRad));

  const cosY = Math.cos(yaw);
  const sinY = Math.sin(yaw);
  // Step 1: yaw in (baseForward, baseRight) plane
  const fx1 = baseForward[0] * cosY + baseRight[0] * sinY;
  const fy1 = baseForward[1] * cosY + baseRight[1] * sinY;
  const fz1 = baseForward[2] * cosY + baseRight[2] * sinY;

  // Step 2: pitch toward baseUp
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);
  let dx = fx1 * cosP + baseUp[0] * sinP;
  let dy = fy1 * cosP + baseUp[1] * sinP;
  let dz = fz1 * cosP + baseUp[2] * sinP;
  const dLen = Math.hypot(dx, dy, dz) || 1;
  dx /= dLen;
  dy /= dLen;
  dz /= dLen;

  // Corresponding rotated up vector orthogonalized cleanly
  let ux = baseUp[0] * cosP - fx1 * sinP;
  let uy = baseUp[1] * cosP - fy1 * sinP;
  let uz = baseUp[2] * cosP - fz1 * sinP;
  const uLen = Math.hypot(ux, uy, uz) || 1;
  ux /= uLen;
  uy /= uLen;
  uz /= uLen;

  const span = Math.max(1.0, lookDistanceMeters);
  return {
    position: [px, py, pz],
    lookAt: [px + dx * span, py + dy * span, pz + dz * span],
    up: [ux, uy, uz],
    fovDeg: Math.max(12, Math.min(88, perEyeFovDeg)),
  };
}
