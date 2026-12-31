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
