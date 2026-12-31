// Batch 1 Core Module: Unified System Science Hub
// Provides the 4 cross-scale backbones of TerraSphere:
//   1. ConservationKernel  — unified mass / energy / momentum / entropy accounting per domain
//   2. EventLedger         — dual-tier append-only event log (ring buffer + permanent milestones)
//   3. CausalGraph         — strict acyclic provenance DAG (causeIds -> effectId)
//   4. EntropyTimeline     — peak-preserving multi-channel dS/dt series + spike/drift detector
// Pure TypeScript, zero DOM dependencies, strictly numeric identifiers.

import type { CrossScaleAuditSnapshot } from './crossScaleCoupler';

export type ScienceDomain =
  | 'cosmos'
  | 'astrophysics'
  | 'geology'
  | 'atmosphere'
  | 'terrain'
  | 'fluid'
  | 'fvm'
  | 'evolution'
  | 'user';

export const SCIENCE_DOMAINS: ReadonlyArray<ScienceDomain> = [
  'cosmos',
  'astrophysics',
  'geology',
  'atmosphere',
  'terrain',
  'fluid',
  'fvm',
  'evolution',
  'user',
];

export const SCIENCE_DOMAIN_META: Record<
  ScienceDomain,
  { readonly label: string; readonly shortLabel: string; readonly colorHex: string; readonly laneIndex: number }
> = {
  cosmos: { label: '宇宙 N 体', shortLabel: '宇宙', colorHex: '#f59e0b', laneIndex: 0 },
  astrophysics: { label: '天体物理', shortLabel: '天体', colorHex: '#fb923c', laneIndex: 1 },
  geology: { label: '地质与火山', shortLabel: '地质', colorHex: '#f43f5e', laneIndex: 2 },
  atmosphere: { label: '大气与水文', shortLabel: '大气', colorHex: '#60a5fa', laneIndex: 3 },
  terrain: { label: '地形体素', shortLabel: '地形', colorHex: '#a78bfa', laneIndex: 4 },
  fluid: { label: '多相流体', shortLabel: '流体', colorHex: '#38bdf8', laneIndex: 5 },
  fvm: { label: 'FVM 代谢', shortLabel: '代谢', colorHex: '#06b6d4', laneIndex: 6 },
  evolution: { label: '通用演化', shortLabel: '演化', colorHex: '#10b981', laneIndex: 7 },
  user: { label: '用户操作', shortLabel: '操作', colorHex: '#94a3b8', laneIndex: 8 },
};

export type ScienceEventSeverity = 'info' | 'phase' | 'critical';

export type ConservationStatus = 'conserved' | 'warning' | 'violated' | 'open_boundary';

export enum ScienceEventCode {
  SCENE_LOAD = 100,
  BODY_LAUNCH = 101,
  BODY_REMOVE = 102,
  BODY_COLLISION = 103,
  ROCHE_DISRUPTION = 104,
  ACCRETION_BIRTH = 105,
  PRIMARY_LOCK_TOGGLE = 106,
  SOLAR_SHATTER = 107,
  FORMATION_SPAWN = 108,
  BELT_CHANGE = 109,
  EPOCH_TRANSITION = 200,
  STELLAR_SHIFT = 201,
  TIDAL_HEATING = 202,
  VOLCANO_ERUPTION = 300,
  TECTONIC_QUAKE = 301,
  PLATEAU_UPLIFT = 302,
  FLUVIAL_EROSION = 303,
  THERMAL_HOTSPOT = 304,
  MINERAL_DEPOSIT = 305,
  ACID_ETCH = 306,
  ATMOS_INJECTION = 350,
  ATMOS_DEGASSING = 351,
  EVAPORATION_PULSE = 352,
  CLOUD_CONDENSATION = 353,
  CLIMATE_FEEDBACK = 354,
  ICE_ALBEDO_SHIFT = 355,
  WEATHERING_DRAWDOWN = 356,
  TERRAIN_SCULPT = 400,
  POROSITY_SYNC = 401,
  FLUID_BURST = 500,
  FVM_BOUNDARY_MODE = 600,
  FVM_REACTION_MODE = 601,
  ENTROPY_SPIKE = 602,
  CONSERVATION_DRIFT = 603,
  EVOLUTION_EVENT = 700,
  USER_ACTION = 800,
}

export interface ScienceEventRecord {
  readonly id: number;
  readonly seq: number;
  readonly tick: number;
  readonly simTimeSec: number;
  readonly ageGa: number;
  readonly domain: ScienceDomain;
  readonly severity: ScienceEventSeverity;
  readonly code: ScienceEventCode;
  readonly label: string;
  readonly causeIds: ReadonlyArray<number>;
  readonly magnitude: number;
  readonly conservationRelErr: number | null;
  readonly metrics: Readonly<Record<string, number>>;
  readonly branchId: string;
  readonly pinned: boolean;
}

export interface RecordScienceEventInput {
  simTimeSec?: number;
  ageGa?: number;
  domain: ScienceDomain;
  severity?: ScienceEventSeverity;
  code: ScienceEventCode;
  label: string;
  causeIds?: ReadonlyArray<number>;
  magnitude?: number;
  conservationRelErr?: number | null;
  metrics?: Readonly<Record<string, number>>;
  branchId?: string;
}

export interface CausalEdge {
  readonly causeId: number;
  readonly effectId: number;
}

export interface DomainConservationEntry {
  readonly domain: ScienceDomain;
  readonly label: string;
  readonly massKg: number;
  readonly energyJ: number;
  readonly momentum: readonly [number, number, number];
  readonly entropyProdRate: number;
  readonly fluxInMassKg: number;
  readonly fluxOutMassKg: number;
  readonly absErr: number;
  readonly relErr: number;
  readonly openBoundary: boolean;
  readonly status: ConservationStatus;
  readonly note: string;
}

export interface ConservationLedgerSnapshot {
  readonly simTimeSec: number;
  readonly ageGa: number;
  readonly entries: ReadonlyArray<DomainConservationEntry>;
  readonly totalMassKg: number;
  readonly totalEnergyJ: number;
  readonly totalEntropyProdRate: number;
  readonly worstRelErr: number;
  readonly overallStatus: ConservationStatus;
  readonly anyOpenBoundary: boolean;
}

export interface EntropyChannels {
  readonly stellar: number;
  readonly tidal: number;
  readonly volcanic: number;
  readonly atmosphere?: number;
  readonly fluid: number;
  readonly reaction: number;
  readonly life: number;
}

export interface EntropyTimelineSample {
  readonly simTimeSec: number;
  readonly ageGa: number;
  readonly totalEntropyProdRate: number;
  readonly byDomain: EntropyChannels;
  readonly freeEnergyMargin: number;
  readonly conservationRelErr: number;
  readonly conservationStatus: ConservationStatus;
  readonly markerEventIds: ReadonlyArray<number>;
}

export interface SystemScienceSnapshot {
  readonly revision: number;
  readonly branchId: string;
  readonly simTimeSec: number;
  readonly ageGa: number;
  readonly totalEventsRecorded: number;
  readonly events: ReadonlyArray<ScienceEventRecord>;
  readonly edges: ReadonlyArray<CausalEdge>;
  readonly conservation: ConservationLedgerSnapshot;
  readonly timeline: ReadonlyArray<EntropyTimelineSample>;
  readonly timeRange: readonly [number, number];
  readonly crossScaleAudit?: CrossScaleAuditSnapshot;
}

export interface ConservationUpdateInput {
  simTimeSec: number;
  ageGa?: number;
  cosmos?: {
    bodyCount: number;
    totalMassKg?: number;
    kineticEnergyJ?: number;
    potentialEnergyJ?: number;
    energyDriftRel?: number;
    momentum?: readonly [number, number, number];
    tidalHeatRate?: number;
  };
  fvm?: {
    totalMassKg: number;
    totalEnergyJ: number;
    boundaryFeedMassKg: number;
    boundaryExhaustMassKg: number;
    absMassErrKg: number;
    relMassErr: number;
    openBoundary: boolean;
    entropyProdRate: number;
  };
  terrain?: {
    estimatedMassKg: number;
    deltaVolumeM3?: number;
    deltaMassKg?: number;
  };
  fluid?: {
    activeCount: number;
    meanTempK?: number;
    dissipationRate?: number;
  };
  atmosphere?: {
    massKg: number;
    thermalEnergyJ: number;
    latentHeatEntropyRate?: number;
    relErr?: number;
    openBoundary?: boolean;
    note?: string;
  };
  astrophysics?: {
    stellarFluxRate?: number;
    volcanicHeatRate?: number;
    lifeEntropyRate?: number;
    freeEnergyMargin?: number;
  };
}

export interface SystemScienceCompactTelemetry {
  readonly eventCount: number;
  readonly milestoneCount: number;
  readonly edgeCount: number;
  readonly totalEntropyProdRate: number;
  readonly worstRelErr: number;
  readonly overallStatus: ConservationStatus;
  readonly sampleCount: number;
}

export const EVENT_RING_CAPACITY = 2000;
export const MILESTONE_CAPACITY = 500;
export const TIMELINE_CAPACITY = 600;
export const CONSERVED_REL_THRESHOLD = 1e-5;
export const WARNING_REL_THRESHOLD = 1e-3;

export function classifyConservationStatus(
  relErr: number,
  openBoundary: boolean,
): ConservationStatus {
  const e = Number.isFinite(relErr) ? Math.abs(relErr) : 1;
  if (e >= WARNING_REL_THRESHOLD) return 'violated';
  if (openBoundary) return e > CONSERVED_REL_THRESHOLD ? 'warning' : 'open_boundary';
  if (e <= CONSERVED_REL_THRESHOLD) return 'conserved';
  return 'warning';
}

function worstStatus(a: ConservationStatus, b: ConservationStatus): ConservationStatus {
  const rank: Record<ConservationStatus, number> = {
    conserved: 0,
    open_boundary: 1,
    warning: 2,
    violated: 3,
  };
  return rank[b] > rank[a] ? b : a;
}

export function createEmptyConservationLedger(): ConservationLedgerSnapshot {
  return {
    simTimeSec: 0,
    ageGa: 0,
    entries: [],
    totalMassKg: 0,
    totalEnergyJ: 0,
    totalEntropyProdRate: 0,
    worstRelErr: 0,
    overallStatus: 'conserved',
    anyOpenBoundary: false,
  };
}

export function createEmptySystemScienceSnapshot(): SystemScienceSnapshot {
  return {
    revision: 0,
    branchId: 'main',
    simTimeSec: 0,
    ageGa: 0,
    totalEventsRecorded: 0,
    events: [],
    edges: [],
    conservation: createEmptyConservationLedger(),
    timeline: [],
    timeRange: [0, 1],
  };
}

export class SystemScienceHub {
  private nextEventId = 1;
  private seqCounter = 0;
  private tickCounter = 0;
  private revision = 1;
  private branchId = 'main';
  private simTimeSec = 0;
  private ageGa = 0;

  // Dual-tier storage: ordinary events ring + permanent milestone store
  private ordinaryEvents: ScienceEventRecord[] = [];
  private milestoneEvents: ScienceEventRecord[] = [];
  private eventMap = new Map<number, ScienceEventRecord>();

  // Strict DAG adjacency maps (cause -> effects, effect -> causes)
  private outgoing = new Map<number, number[]>();
  private incoming = new Map<number, number[]>();
  private edges: CausalEdge[] = [];

  // Conservation ledger
  private conservation: ConservationLedgerSnapshot = createEmptyConservationLedger();

  // Entropy production timeline (peak-preserving downsampling)
  private timeline: EntropyTimelineSample[] = [];
  private pendingMarkerIds: number[] = [];

  // Rolling Welford stats for automatic spike detection
  private entropyStatN = 0;
  private entropyStatMean = 0;
  private entropyStatM2 = 0;
  private lastSpikeAtSimSec = -999;
  private lastDriftAtSimSec = -999;
  private lastSampledSimSec = -999;
  private lastDomainEventByKind = new Map<string, number>();

  // Optional external limits (useful for deterministic unit tests)
  private readonly ringCap: number;
  private readonly milestoneCap: number;
  private readonly timelineCap: number;

  constructor(opts?: {
    branchId?: string;
    ringCapacity?: number;
    milestoneCapacity?: number;
    timelineCapacity?: number;
  }) {
    this.branchId = opts?.branchId ?? 'main';
    this.ringCap = Math.max(8, opts?.ringCapacity ?? EVENT_RING_CAPACITY);
    this.milestoneCap = Math.max(4, opts?.milestoneCapacity ?? MILESTONE_CAPACITY);
    this.timelineCap = Math.max(8, opts?.timelineCapacity ?? TIMELINE_CAPACITY);
  }

  public reset(branchId?: string): void {
    if (branchId) this.branchId = branchId;
    this.nextEventId = 1;
    this.seqCounter = 0;
    this.tickCounter = 0;
    this.simTimeSec = 0;
    this.ageGa = 0;
    this.ordinaryEvents = [];
    this.milestoneEvents = [];
    this.eventMap.clear();
    this.outgoing.clear();
    this.incoming.clear();
    this.edges = [];
    this.conservation = createEmptyConservationLedger();
    this.timeline = [];
    this.pendingMarkerIds = [];
    this.entropyStatN = 0;
    this.entropyStatMean = 0;
    this.entropyStatM2 = 0;
    this.lastSpikeAtSimSec = -999;
    this.lastDriftAtSimSec = -999;
    this.lastSampledSimSec = -999;
    this.lastDomainEventByKind.clear();
    this.revision++;
  }

  public getLastEventIdForDomain(domain: ScienceDomain): number | null {
    return this.lastDomainEventByKind.get(domain) ?? null;
  }

  public recordEvent(input: RecordScienceEventInput): ScienceEventRecord {
    const id = this.nextEventId++;
    const seq = ++this.seqCounter;
    const simTime = input.simTimeSec !== undefined && Number.isFinite(input.simTimeSec)
      ? Math.max(this.simTimeSec, input.simTimeSec)
      : this.simTimeSec;
    this.simTimeSec = simTime;
    if (input.ageGa !== undefined && Number.isFinite(input.ageGa)) {
      this.ageGa = input.ageGa;
    }

    const severity: ScienceEventSeverity = input.severity ?? 'info';
    // Strict DAG invariant: only accept strictly older existing event IDs (causeId < id)
    const cleanCauses: number[] = [];
    if (input.causeIds) {
      const seen = new Set<number>();
      for (const cid of input.causeIds) {
        if (cid > 0 && cid < id && this.eventMap.has(cid) && !seen.has(cid)) {
          seen.add(cid);
          cleanCauses.push(cid);
        }
      }
    }

    const pinned = severity === 'phase' || severity === 'critical';
    const record: ScienceEventRecord = {
      id,
      seq,
      tick: this.tickCounter,
      simTimeSec: simTime,
      ageGa: this.ageGa,
      domain: input.domain,
      severity,
      code: input.code,
      label: input.label,
      causeIds: cleanCauses,
      magnitude: Number.isFinite(input.magnitude) ? Number(input.magnitude) : 1,
      conservationRelErr:
        input.conservationRelErr !== undefined && input.conservationRelErr !== null && Number.isFinite(input.conservationRelErr)
          ? input.conservationRelErr
          : null,
      metrics: input.metrics ? { ...input.metrics } : {},
      branchId: input.branchId ?? this.branchId,
      pinned,
    };

    this.eventMap.set(id, record);
    this.lastDomainEventByKind.set(input.domain, id);

    if (pinned) {
      this.milestoneEvents.push(record);
      this.pendingMarkerIds.push(id);
      if (this.milestoneEvents.length > this.milestoneCap) {
        // Evict oldest 'phase' first before ever touching 'critical'
        const dropIdx = this.milestoneEvents.findIndex((e) => e.severity === 'phase');
        const removed = this.milestoneEvents.splice(dropIdx >= 0 ? dropIdx : 0, 1)[0];
        if (removed) this.evictEventEdges(removed.id);
      }
    } else {
      this.ordinaryEvents.push(record);
      if (this.ordinaryEvents.length > this.ringCap) {
        const removed = this.ordinaryEvents.shift();
        if (removed) this.evictEventEdges(removed.id);
      }
    }

    // Incrementally attach strict DAG edges
    if (cleanCauses.length > 0) {
      this.incoming.set(id, [...cleanCauses]);
      for (const cid of cleanCauses) {
        const arr = this.outgoing.get(cid);
        if (arr) arr.push(id);
        else this.outgoing.set(cid, [id]);
        this.edges.push({ causeId: cid, effectId: id });
      }
    }

    this.revision++;
    return record;
  }

  private evictEventEdges(evId: number): void {
    this.eventMap.delete(evId);
    this.incoming.delete(evId);
    this.outgoing.delete(evId);
    if (this.edges.length > 0) {
      this.edges = this.edges.filter((e) => e.causeId !== evId && e.effectId !== evId);
    }
  }

  public updateConservationAndSample(
    input: ConservationUpdateInput,
    opts?: { forceSample?: boolean; minSampleIntervalSec?: number },
  ): void {
    this.tickCounter++;
    const t = Number.isFinite(input.simTimeSec) ? Math.max(this.simTimeSec, input.simTimeSec) : this.simTimeSec;
    this.simTimeSec = t;
    if (input.ageGa !== undefined && Number.isFinite(input.ageGa)) {
      this.ageGa = input.ageGa;
    }

    const entries: DomainConservationEntry[] = [];
    let totalMassKg = 0;
    let totalEnergyJ = 0;
    let worstRelErr = 0;
    let overallStatus: ConservationStatus = 'conserved';
    let anyOpenBoundary = false;

    const stellarRate = Math.max(0, input.astrophysics?.stellarFluxRate ?? 0);
    const tidalRate = Math.max(0, input.cosmos?.tidalHeatRate ?? 0);
    const volcanicRate = Math.max(0, input.astrophysics?.volcanicHeatRate ?? 0);
    const atmosRate = Math.max(0, input.atmosphere?.latentHeatEntropyRate ?? 0);
    const fluidRate = Math.max(0, input.fluid?.dissipationRate ?? 0);
    const reactionRate = Math.max(0, input.fvm?.entropyProdRate ?? 0);
    const lifeRate = Math.max(0, input.astrophysics?.lifeEntropyRate ?? 0);

    if (input.cosmos) {
      const c = input.cosmos;
      const m = c.totalMassKg ?? 0;
      const e = (c.kineticEnergyJ ?? 0) + (c.potentialEnergyJ ?? 0);
      const rel = Math.abs(c.energyDriftRel ?? 0);
      const status = classifyConservationStatus(rel, false);
      entries.push({
        domain: 'cosmos',
        label: '宇宙 N 体',
        massKg: m,
        energyJ: e,
        momentum: c.momentum ?? [0, 0, 0],
        entropyProdRate: tidalRate,
        fluxInMassKg: 0,
        fluxOutMassKg: 0,
        absErr: rel * Math.max(1, Math.abs(e)),
        relErr: rel,
        openBoundary: false,
        status,
        note: `${c.bodyCount} 天体 · 辛积分能量漂移`,
      });
      totalMassKg += m;
      totalEnergyJ += e;
      worstRelErr = Math.max(worstRelErr, rel);
      overallStatus = worstStatus(overallStatus, status);
    }

    if (input.fvm) {
      const f = input.fvm;
      const rel = Math.abs(f.relMassErr);
      const status = classifyConservationStatus(rel, f.openBoundary);
      if (f.openBoundary) anyOpenBoundary = true;
      entries.push({
        domain: 'fvm',
        label: 'FVM 反应代谢',
        massKg: f.totalMassKg,
        energyJ: f.totalEnergyJ,
        momentum: [0, 0, 0],
        entropyProdRate: reactionRate,
        fluxInMassKg: f.boundaryFeedMassKg,
        fluxOutMassKg: f.boundaryExhaustMassKg,
        absErr: Math.abs(f.absMassErrKg),
        relErr: rel,
        openBoundary: f.openBoundary,
        status,
        note: f.openBoundary ? '开放系统通量入账' : '闭环质量守恒审计',
      });
      totalMassKg += f.totalMassKg;
      totalEnergyJ += f.totalEnergyJ;
      worstRelErr = Math.max(worstRelErr, rel);
      overallStatus = worstStatus(overallStatus, status);
    }

    if (input.terrain) {
      const tr = input.terrain;
      const dm = Math.abs(tr.deltaMassKg ?? 0);
      const rel = tr.estimatedMassKg > 0 ? dm / tr.estimatedMassKg : 0;
      const open = dm > 1e-6;
      const status = classifyConservationStatus(rel, open);
      if (open) anyOpenBoundary = true;
      entries.push({
        domain: 'terrain',
        label: '地形体素壳层',
        massKg: tr.estimatedMassKg,
        energyJ: 0,
        momentum: [0, 0, 0],
        entropyProdRate: volcanicRate,
        fluxInMassKg: (tr.deltaMassKg ?? 0) > 0 ? tr.deltaMassKg ?? 0 : 0,
        fluxOutMassKg: (tr.deltaMassKg ?? 0) < 0 ? Math.abs(tr.deltaMassKg ?? 0) : 0,
        absErr: dm,
        relErr: rel,
        openBoundary: open,
        status,
        note: open ? '存在地形改造/撞击质量转移' : '静态参考质量场',
      });
      totalMassKg += tr.estimatedMassKg;
      worstRelErr = Math.max(worstRelErr, rel);
      overallStatus = worstStatus(overallStatus, status);
    }

    if (input.fluid) {
      const fl = input.fluid;
      entries.push({
        domain: 'fluid',
        label: '多相流体 SPH',
        massKg: fl.activeCount * 1000,
        energyJ: 0,
        momentum: [0, 0, 0],
        entropyProdRate: fluidRate,
        fluxInMassKg: 0,
        fluxOutMassKg: 0,
        absErr: 0,
        relErr: 0,
        openBoundary: true,
        status: 'open_boundary',
        note: `${fl.activeCount} 活跃流体粒子`,
      });
      anyOpenBoundary = true;
    }

    if (input.atmosphere) {
      const at = input.atmosphere;
      const rel = Math.abs(at.relErr ?? 0);
      const isOpen = Boolean(at.openBoundary);
      const status = classifyConservationStatus(rel, isOpen);
      if (isOpen) anyOpenBoundary = true;
      entries.push({
        domain: 'atmosphere',
        label: '大气与水文储库',
        massKg: at.massKg,
        energyJ: at.thermalEnergyJ,
        momentum: [0, 0, 0],
        entropyProdRate: atmosRate,
        fluxInMassKg: 0,
        fluxOutMassKg: 0,
        absErr: rel * Math.max(1, at.massKg),
        relErr: rel,
        openBoundary: isOpen,
        status,
        note: at.note ?? '挥发分闭环 · 潜热与辐射对账',
      });
      totalMassKg += at.massKg;
      totalEnergyJ += at.thermalEnergyJ;
      worstRelErr = Math.max(worstRelErr, rel);
      overallStatus = worstStatus(overallStatus, status);
    }

    const totalEntropy = stellarRate + tidalRate + volcanicRate + atmosRate + fluidRate + reactionRate + lifeRate;
    const freeEnergyMargin = input.astrophysics?.freeEnergyMargin ?? Math.max(0, stellarRate + volcanicRate - reactionRate * 0.15);

    this.conservation = {
      simTimeSec: t,
      ageGa: this.ageGa,
      entries,
      totalMassKg,
      totalEnergyJ,
      totalEntropyProdRate: totalEntropy,
      worstRelErr,
      overallStatus,
      anyOpenBoundary,
    };

    const minInterval = opts?.minSampleIntervalSec ?? 0.25;
    if (!opts?.forceSample && t - this.lastSampledSimSec < minInterval && this.timeline.length > 0) {
      return;
    }
    this.lastSampledSimSec = t;

    // Automatic entropy spike / conservation drift detection
    if (this.entropyStatN >= 8 && t - this.lastSpikeAtSimSec > 2.5) {
      const variance = this.entropyStatM2 / Math.max(1, this.entropyStatN - 1);
      const std = Math.sqrt(Math.max(0, variance));
      if (totalEntropy > this.entropyStatMean + Math.max(std * 3.0, this.entropyStatMean * 0.55 + 0.05)) {
        const causes = this.getRecentEventIds(t - 3.5, 4);
        this.recordEvent({
          simTimeSec: t,
          ageGa: this.ageGa,
          domain: 'fvm',
          severity: 'phase',
          code: ScienceEventCode.ENTROPY_SPIKE,
          label: `熵产尖峰 (${totalEntropy.toFixed(2)})`,
          causeIds: causes,
          magnitude: totalEntropy,
          conservationRelErr: worstRelErr,
          metrics: { totalEntropy, mean: this.entropyStatMean, std },
        });
        this.lastSpikeAtSimSec = t;
      }
    }
    if (overallStatus === 'violated' && t - this.lastDriftAtSimSec > 4.0) {
      const causes = this.getRecentEventIds(t - 4.0, 4);
      this.recordEvent({
        simTimeSec: t,
        ageGa: this.ageGa,
        domain: 'cosmos',
        severity: 'critical',
        code: ScienceEventCode.CONSERVATION_DRIFT,
        label: `守恒残差越界 (${(worstRelErr * 100).toFixed(3)}%)`,
        causeIds: causes,
        magnitude: worstRelErr,
        conservationRelErr: worstRelErr,
        metrics: { worstRelErr },
      });
      this.lastDriftAtSimSec = t;
    }

    // Update Welford rolling stats
    this.entropyStatN++;
    const delta = totalEntropy - this.entropyStatMean;
    this.entropyStatMean += delta / this.entropyStatN;
    const delta2 = totalEntropy - this.entropyStatMean;
    this.entropyStatM2 += delta * delta2;

    const markers = this.pendingMarkerIds;
    this.pendingMarkerIds = [];

    this.timeline.push({
      simTimeSec: t,
      ageGa: this.ageGa,
      totalEntropyProdRate: totalEntropy,
      byDomain: {
        stellar: stellarRate,
        tidal: tidalRate,
        volcanic: volcanicRate,
        atmosphere: atmosRate,
        fluid: fluidRate,
        reaction: reactionRate,
        life: lifeRate,
      },
      freeEnergyMargin,
      conservationRelErr: worstRelErr,
      conservationStatus: overallStatus,
      markerEventIds: markers,
    });

    if (this.timeline.length > this.timelineCap) {
      this.downsampleTimelinePeakPreserving();
    }
    this.revision++;
  }

  /**
   * Peak-preserving pairwise downsampling: compresses the oldest half of samples
   * so high-frequency entropy spikes and conservation violations are never flattened away.
   */
  private downsampleTimelinePeakPreserving(): void {
    const half = Math.floor(this.timeline.length * 0.5);
    const compressed: EntropyTimelineSample[] = [];
    for (let i = 0; i < half; i += 2) {
      const a = this.timeline[i];
      const b = this.timeline[i + 1];
      if (!b) {
        compressed.push(a);
        break;
      }
      const pick = b.totalEntropyProdRate >= a.totalEntropyProdRate ? b : a;
      const worstErr = Math.max(a.conservationRelErr, b.conservationRelErr);
      const mergedMarkers =
        a.markerEventIds.length === 0
          ? b.markerEventIds
          : b.markerEventIds.length === 0
            ? a.markerEventIds
            : [...a.markerEventIds, ...b.markerEventIds];
      compressed.push({
        simTimeSec: pick.simTimeSec,
        ageGa: pick.ageGa,
        totalEntropyProdRate: pick.totalEntropyProdRate,
        byDomain: pick.byDomain,
        freeEnergyMargin: pick.freeEnergyMargin,
        conservationRelErr: worstErr,
        conservationStatus: worstStatus(a.conservationStatus, b.conservationStatus),
        markerEventIds: mergedMarkers,
      });
    }
    this.timeline = compressed.concat(this.timeline.slice(half));
  }

  public getRecentEventIds(minSimTimeSec: number, limit = 4): number[] {
    const all = this.getAllEventsSorted();
    const out: number[] = [];
    for (let i = all.length - 1; i >= 0 && out.length < limit; i--) {
      const e = all[i];
      if (e.simTimeSec < minSimTimeSec) break;
      if (e.code === ScienceEventCode.ENTROPY_SPIKE || e.code === ScienceEventCode.CONSERVATION_DRIFT) continue;
      out.push(e.id);
    }
    return out;
  }

  public getAncestors(eventId: number, maxDepth = 12): number[] {
    const visited = new Set<number>();
    const queue: Array<{ id: number; d: number }> = [{ id: eventId, d: 0 }];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.d >= maxDepth) continue;
      const parents = this.incoming.get(cur.id);
      if (!parents) continue;
      for (const pid of parents) {
        if (!visited.has(pid) && this.eventMap.has(pid)) {
          visited.add(pid);
          queue.push({ id: pid, d: cur.d + 1 });
        }
      }
    }
    return Array.from(visited).sort((a, b) => a - b);
  }

  public getDescendants(eventId: number, maxDepth = 12): number[] {
    const visited = new Set<number>();
    const queue: Array<{ id: number; d: number }> = [{ id: eventId, d: 0 }];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      if (cur.d >= maxDepth) continue;
      const kids = this.outgoing.get(cur.id);
      if (!kids) continue;
      for (const kid of kids) {
        if (!visited.has(kid) && this.eventMap.has(kid)) {
          visited.add(kid);
          queue.push({ id: kid, d: cur.d + 1 });
        }
      }
    }
    return Array.from(visited).sort((a, b) => a - b);
  }

  public getAllEventsSorted(): ScienceEventRecord[] {
    const combined = [...this.milestoneEvents, ...this.ordinaryEvents];
    combined.sort((a, b) => a.seq - b.seq);
    return combined;
  }

  public getCompactTelemetry(): SystemScienceCompactTelemetry {
    return {
      eventCount: this.ordinaryEvents.length + this.milestoneEvents.length,
      milestoneCount: this.milestoneEvents.length,
      edgeCount: this.edges.length,
      totalEntropyProdRate: this.conservation.totalEntropyProdRate,
      worstRelErr: this.conservation.worstRelErr,
      overallStatus: this.conservation.overallStatus,
      sampleCount: this.timeline.length,
    };
  }

  public getSnapshot(): SystemScienceSnapshot {
    const events = this.getAllEventsSorted();
    const minT =
      this.timeline.length > 0
        ? this.timeline[0].simTimeSec
        : events.length > 0
          ? events[0].simTimeSec
          : 0;
    const maxT = Math.max(
      minT + 1,
      this.simTimeSec,
      this.timeline.length > 0 ? this.timeline[this.timeline.length - 1].simTimeSec : 0,
      events.length > 0 ? events[events.length - 1].simTimeSec : 0,
    );
    return {
      revision: this.revision,
      branchId: this.branchId,
      simTimeSec: this.simTimeSec,
      ageGa: this.ageGa,
      totalEventsRecorded: this.seqCounter,
      events,
      edges: this.edges.slice(),
      conservation: this.conservation,
      timeline: this.timeline.slice(),
      timeRange: [minT, maxT],
    };
  }
}

export function exportLedgerAsJsonl(snapshot: SystemScienceSnapshot): string {
  const lines: string[] = [];
  lines.push(
    JSON.stringify({
      type: 'header',
      schema: 'terrasphere.system_science.v1',
      branchId: snapshot.branchId,
      simTimeSec: snapshot.simTimeSec,
      ageGa: snapshot.ageGa,
      totalEventsRecorded: snapshot.totalEventsRecorded,
      conservationOverallStatus: snapshot.conservation.overallStatus,
      worstRelErr: snapshot.conservation.worstRelErr,
    }),
  );
  for (const e of snapshot.events) {
    lines.push(JSON.stringify({ type: 'event', ...e }));
  }
  for (const edge of snapshot.edges) {
    lines.push(JSON.stringify({ type: 'causal_edge', ...edge }));
  }
  if (snapshot.crossScaleAudit) {
    lines.push(
      JSON.stringify({
        type: 'cross_scale_closure',
        isStrictlyClosed: snapshot.crossScaleAudit.isStrictlyClosed,
        globalClosedMassRelErr: snapshot.crossScaleAudit.globalClosedMassRelErr,
        globalClosedEnergyRelErr: snapshot.crossScaleAudit.globalClosedEnergyRelErr,
        totalInternalMassTransferredKg: snapshot.crossScaleAudit.totalInternalMassTransferredKg,
        totalInternalEnergyTransferredJ: snapshot.crossScaleAudit.totalInternalEnergyTransferredJ,
        closureMatrix: snapshot.crossScaleAudit.closureMatrix,
      }),
    );
  }
  return lines.join('\n');
}

function escapeCsvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '';
  const s = String(v);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function exportEntropyTimelineAsCsv(snapshot: SystemScienceSnapshot): string {
  const header = [
    'simTimeSec',
    'ageGa',
    'totalEntropyProdRate',
    'stellar',
    'tidal',
    'volcanic',
    'atmosphere',
    'fluid',
    'reaction',
    'life',
    'freeEnergyMargin',
    'conservationRelErr',
    'conservationStatus',
    'markerEventIds',
  ];
  const rows: string[] = [header.join(',')];
  for (const s of snapshot.timeline) {
    rows.push(
      [
        s.simTimeSec.toFixed(4),
        s.ageGa.toFixed(6),
        s.totalEntropyProdRate.toFixed(6),
        s.byDomain.stellar.toFixed(6),
        s.byDomain.tidal.toFixed(6),
        s.byDomain.volcanic.toFixed(6),
        (s.byDomain.atmosphere ?? 0).toFixed(6),
        s.byDomain.fluid.toFixed(6),
        s.byDomain.reaction.toFixed(6),
        s.byDomain.life.toFixed(6),
        s.freeEnergyMargin.toFixed(6),
        s.conservationRelErr.toExponential(4),
        s.conservationStatus,
        s.markerEventIds.join(';'),
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return rows.join('\n');
}
