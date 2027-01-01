// Async Chunk Meshing Scheduler, Hysteresis LOD Helper & Geometry Buffer Recycler
// Prevents main-thread spikes when zooming or flying across LOD boundaries by imposing
// strict per-frame millisecond budgets, priority ordering, and shadow-casting gates.

export type SmartChunkLod = 0 | 1 | 2;

export interface SmartLodParams {
  readonly dist: number;
  readonly prevLod: number;
  readonly lod0Dist: number;
  readonly lod1Dist: number;
  readonly planetScale: number;
  readonly fovFactor?: number;
}

/**
 * Computes chunk LOD with scale-invariant hysteresis band so zooming smoothly
 * never thrashes or flickers chunks across threshold boundaries.
 */
export function computeSmartLodWithHysteresis(p: SmartLodParams): SmartChunkLod {
  const fovMul = Math.max(0.5, Math.min(2.0, p.fovFactor ?? 1.0));
  const effDist = p.dist * fovMul;
  const h = Math.max(0.6, 2.2 * Math.max(0.25, p.planetScale));
  const t0 = p.prevLod === 0 ? p.lod0Dist + h : p.lod0Dist - h * 0.25;
  const t1 = p.prevLod === 2 ? p.lod1Dist - h : p.prevLod === 1 ? p.lod1Dist + h * 0.6 : p.lod1Dist;

  if (effDist < t0) return 0;
  if (effDist < t1) return 1;
  return 2;
}

/**
 * Decides whether a chunk should incur expensive real-time shadow-map draw cost.
 * Only close-up LOD0 chunks (or focused hero chunks) cast shadows; far LOD chunks and
 * the macro planet shell skip shadow casting to cut frame time drastically.
 */
export function shouldChunkCastShadow(
  lod: SmartChunkLod,
  dist: number,
  planetRadius: number,
  macroBlendActive: boolean,
): boolean {
  if (macroBlendActive) return false;
  if (lod !== 0) return false;
  return dist < Math.max(18, planetRadius * 3.4);
}

/**
 * Computes smooth cross-fade blend factor [0..1] between close voxel chunks (0)
 * and the single-draw-call high-detail Macro Planet Shell (1) as the camera zooms out.
 */
export function computeMacroShellBlend(
  cameraDistFromCenter: number,
  planetRadius: number,
  macroShellEnabled: boolean,
  hasBakedShell: boolean,
  cutawayActive: boolean,
): {
  readonly macroOpacity: number;
  readonly showMacroShell: boolean;
  readonly showVoxelChunks: boolean;
} {
  if (!macroShellEnabled || !hasBakedShell || cutawayActive) {
    return { macroOpacity: 0, showMacroShell: false, showVoxelChunks: true };
  }
  const r = Math.max(1, planetRadius);
  const fadeStart = r * 2.55;
  const fadeEnd = r * 3.45;
  if (cameraDistFromCenter <= fadeStart) {
    return { macroOpacity: 0, showMacroShell: false, showVoxelChunks: true };
  }
  if (cameraDistFromCenter >= fadeEnd) {
    return { macroOpacity: 1, showMacroShell: true, showVoxelChunks: false };
  }
  const t = (cameraDistFromCenter - fadeStart) / (fadeEnd - fadeStart);
  const smooth = t * t * (3 - 2 * t);
  return {
    macroOpacity: smooth,
    showMacroShell: smooth > 0.02,
    showVoxelChunks: smooth < 0.96,
  };
}

export interface ChunkWorkItem {
  readonly ci: number;
  readonly cx: number;
  readonly cy: number;
  readonly cz: number;
  readonly lod: SmartChunkLod;
  readonly prio: number;
  readonly dist: number;
}

/**
 * Computes a priority score where lower = higher urgency:
 *   dirty user/impact edits > chunks inside camera forward cone > nearest distance.
 */
export function scoreChunkWorkPriority(opts: {
  dirty: boolean;
  distSq: number;
  dotForward: number;
}): number {
  const base = opts.dirty ? 0 : 1e6;
  const frustumPenalty = opts.dotForward < -0.15 ? 4.0e5 : opts.dotForward < 0.2 ? 8.0e4 : 0;
  return base + frustumPenalty + opts.distSq;
}

/**
 * Lightweight frame-time-budgeted executor that prevents synchronous LOD rebuild spikes.
 * Tracks EWMA build duration to expose clean telemetry and automatically throttle work
 * during fast camera zoom bursts.
 */
export class FrameBudgetMeshingTracker {
  public ewmaMsPerChunk = 0.6;
  public lastFrameBuilt = 0;
  public lastFrameElapsedMs = 0;
  public pendingCount = 0;

  public computeEffectiveBudget(baseBudget: number, targetMs = 2.8, cameraMovingFast = false): number {
    const safeMs = cameraMovingFast ? Math.min(targetMs, 1.8) : targetMs;
    const est = Math.max(0.25, this.ewmaMsPerChunk);
    const adaptive = Math.floor(safeMs / est);
    return Math.max(1, Math.min(baseBudget, Math.max(2, adaptive)));
  }

  public recordFrame(built: number, elapsedMs: number, pending: number): void {
    this.lastFrameBuilt = built;
    this.lastFrameElapsedMs = elapsedMs;
    this.pendingCount = pending;
    if (built > 0 && elapsedMs > 0) {
      const sample = elapsedMs / built;
      this.ewmaMsPerChunk = this.ewmaMsPerChunk * 0.78 + Math.min(12, Math.max(0.08, sample)) * 0.22;
    }
  }
}

export type SseLodPresetId = 'ultra' | 'uniform' | 'eco';

export interface SseLodPresetMeta {
  readonly id: SseLodPresetId;
  readonly label: string;
  readonly targetPx: number;
  readonly desc: string;
}

export const SSE_LOD_PRESETS: ReadonlyArray<SseLodPresetMeta> = [
  {
    id: 'ultra',
    label: '极清',
    targetPx: 5.5,
    desc: '全视野超细像素误差阈值，极高精度（显卡负载较高）',
  },
  {
    id: 'uniform',
    label: '均匀',
    targetPx: 9.0,
    desc: '按屏幕像素误差全局均匀分级，消除中心靶心圈与亚像素浪费',
  },
  {
    id: 'eco',
    label: '省电',
    targetPx: 14.0,
    desc: '更宽松的全局像素误差阈值，大幅降低顶点数提升移动端帧率',
  },
];

export function resolveSseLodPreset(raw: unknown): SseLodPresetId {
  if (raw === 'ultra' || raw === 'eco' || raw === 'uniform') return raw;
  return 'uniform';
}

export function resolveSseTargetPx(presetOrPx?: SseLodPresetId | number): number {
  if (typeof presetOrPx === 'number' && Number.isFinite(presetOrPx)) {
    return Math.max(2.5, Math.min(32, presetOrPx));
  }
  const id = resolveSseLodPreset(presetOrPx);
  return SSE_LOD_PRESETS.find((p) => p.id === id)?.targetPx ?? 9.0;
}

/**
 * Computes the projected screen-space pixel span of a voxel/chunk step at distance `distToCamera`
 * using exact perspective projection. Uniform across the ENTIRE frustum — zero bullseye center bias!
 */
export function computeUniformSsePixelSize(
  stepSize: number,
  distToCamera: number,
  viewportHeightPx: number,
  fovDeg: number,
): number {
  const safeFovDeg = Math.max(15, Math.min(140, fovDeg));
  const halfFovRad = (safeFovDeg * Math.PI) / 360;
  const projScale = Math.max(120, viewportHeightPx) / Math.max(0.12, 2 * Math.tan(halfFovRad));
  const safeDist = Math.max(distToCamera, stepSize * 0.25, 1e-6);
  return (stepSize * projScale) / safeDist;
}

/**
 * Maps sparse octree `scaleMult` (1, 2, 4, 8, 16...) to distinct diagnostic RGB colors
 * so users can visually inspect LOD uniformity and verify zero bullseye rings.
 */
export function getLodHeatmapRgb(scaleMult: number): [number, number, number] {
  const level = Math.max(0, Math.round(Math.log2(Math.max(1, scaleMult))));
  switch (level) {
    case 0: return [0.06, 0.92, 0.78]; // native 1:1 cyan-mint
    case 1: return [0.22, 0.85, 0.36]; // 2x emerald
    case 2: return [0.76, 0.90, 0.16]; // 4x lime-yellow
    case 3: return [0.98, 0.65, 0.14]; // 8x amber
    case 4: return [0.96, 0.32, 0.24]; // 16x coral-red
    default: return [0.72, 0.28, 0.96]; // 32x+ magenta
  }
}

