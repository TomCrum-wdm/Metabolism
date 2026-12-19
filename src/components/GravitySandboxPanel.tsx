import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Box,
  CircleDot,
  Compass,
  Crosshair,
  Eye,
  Flame,
  Layers,
  Lock,
  Move,
  Orbit,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Sun,
  Target,
  Trash2,
  Wand2,
  X,
  Zap,
} from 'lucide-react';
import {
  BodyComposition,
  BodyKind,
  BodyStatePatch,
  computeCircularSpeed,
  computeRocheLimits,
  ELBoundaryEventKind,
  EvolutionStage,
  GalaxyGenerationOptions,
  GalaxyStyle,
  GravitySandboxSnapshot,
  GravityScenarioId,
  HohmannTransferPlan,
  KeplerianElements,
  LagrangianBody,
  LagrangeRegimeLabel,
  LaunchBodyOptions,
  PLANET_ARCHETYPE_PRESETS,
  PlanetArchetype,
  SPECTRAL_CLASS_PRESETS,
  SpectralClass,
  transformLockedFrameToWorld,
  transformWorldToLockedFrame,
} from '../engine/gravitySandbox';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { CelestialStrataDiagram, CosmosTelemetryCharts } from './CosmosObservatoryCharts';

export interface GravitySandboxPanelProps {
  snapshot: GravitySandboxSnapshot;
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onLoadScenario: (scenario: GravityScenarioId) => void;
  onGenerateGalaxy: (opts?: GalaxyGenerationOptions) => void;
  onUpdateBodyState: (id: string, patch: BodyStatePatch) => void;
  onLaunchBody: (opts: LaunchBodyOptions) => void;
  onSpawnSwarm: (
    x: number,
    y: number,
    z: number,
    count: number,
    spreadRadius?: number,
    composition?: BodyComposition,
    orbitalBoost?: number,
  ) => void;
  onClearSandbox: () => void;
  onSelectBody: (id: string | null) => void;
  onFocusBody: (id: string | null) => void;
  onLockFrame?: (bodyId: string | null, corotating?: boolean) => void;
  onEvolveBody: (id: string) => void;
  onRemoveBody: (id: string) => void;
  onCircularizeBody: (id: string) => void;
  onRebuildMassGrid: () => void;
  onSelectLaunchTool?: (toolId: string) => void;
  onApplyRTNImpulse?: (id: string, dvT: number, dvN: number, dvR: number) => void;
  onComputeKeplerian?: (id: string) => KeplerianElements | null;
  onApplyKeplerian?: (
    id: string,
    patch: Partial<
      Pick<KeplerianElements, 'a' | 'e' | 'incDeg' | 'omegaBigDeg' | 'omegaSmallDeg' | 'nuDeg'>
    >,
  ) => void;
  onComputeHohmann?: (srcId: string, targetIdOrRadius: string | number) => HohmannTransferPlan;
  onExecuteHohmann?: (srcId: string, targetIdOrRadius: string | number) => void;
  onTriggerShatter?: (id: string, intensityMult?: number, yieldCount?: number) => void;
  onClose: () => void;
}

const CELESTIAL_SCENARIOS: ReadonlyArray<{
  id: GravityScenarioId;
  label: string;
  desc: string;
}> = [
  { id: 'solar_system', label: '完整行星系', desc: 'G型恒星 + 熔岩/气态巨行星环/冰巨星 + TerraSphere卫星系' },
  { id: 'binary_stars', label: '双星系统', desc: 'G型主星与K型橙矮星互绕并牵引多行星稳态公转' },
  { id: 'planetary_collision', label: '行星巨撞', desc: '巨型岩态行星超高速相撞碎裂并喷发炽热熔岩碎屑环' },
  { id: 'stellar_endgame', label: '恒星演灭', desc: '低燃料红巨星临近坍缩超新星爆裂并冲击周围带环行星' },
];

const MECHANICS_SCENARIOS: ReadonlyArray<{
  id: GravityScenarioId;
  label: string;
  desc: string;
}> = [
  { id: 'binary_moon', label: '双卫共轨', desc: '内铁核卫 + 外冰晶卫与 L1–L5 同步势阱' },
  { id: 'roche_ring', label: '洛希撕裂', desc: '冰质彗星俯冲穿越流体/刚体洛希极限解体成环' },
  { id: 'accretion_disk', label: '吸积成星', desc: '自引力碎屑盘碰撞凝聚，诞生新一代岩态卫星' },
  { id: 'l4_trojan', label: 'L4 特洛伊', desc: '主卫 +60° 拉格朗日驻留小行星共轨演示' },
  { id: 'hollow_anomaly', label: '质量畸变', desc: '近极地探星感知体素隧道/山脉引起的质心偏移' },
];

const REGIME_META: Record<LagrangeRegimeLabel, { label: string; glyph: string; cls: string }> = {
  free_orbit: {
    label: '开普勒自由',
    glyph: '○',
    cls: 'border-[#1E293B] bg-[#07090E] text-slate-300',
  },
  stellar_primary: {
    label: '主序恒星井',
    glyph: '☀',
    cls: 'border-[#F59E0B]/75 bg-amber-950/60 text-amber-200',
  },
  heliocentric_orbit: {
    label: '绕恒星公转',
    glyph: '◎',
    cls: 'border-[#F59E0B]/60 bg-amber-950/40 text-amber-200',
  },
  L4_trojan: {
    label: 'L4 共轨',
    glyph: '▲',
    cls: 'border-[#10B981]/75 bg-emerald-950/55 text-emerald-300',
  },
  L5_trojan: {
    label: 'L5 共轨',
    glyph: '▼',
    cls: 'border-[#10B981]/75 bg-emerald-950/55 text-emerald-300',
  },
  roche_fluid_stress: {
    label: '流体洛希带',
    glyph: '◆',
    cls: 'border-[#06B6D4]/75 bg-cyan-950/60 text-cyan-200',
  },
  roche_rigid_breakup: {
    label: '刚体解体带',
    glyph: '!',
    cls: 'border-[#F43F5E]/80 bg-rose-950/75 text-rose-200',
  },
  aerobraking: {
    label: '气动烧蚀',
    glyph: '▲',
    cls: 'border-[#F59E0B]/75 bg-amber-950/60 text-amber-200',
  },
  accreting: {
    label: '吸积生长',
    glyph: '+',
    cls: 'border-[#10B981]/75 bg-emerald-950/55 text-emerald-200',
  },
  attractor: {
    label: '奇点/斥力',
    glyph: '✦',
    cls: 'border-[#06B6D4]/75 bg-cyan-950/65 text-cyan-200',
  },
};

const EVOLUTION_LABEL: Record<EvolutionStage, string> = {
  protostar: '原恒星吸积',
  main_sequence: '主序核聚变',
  red_giant: '红巨星膨胀',
  white_dwarf: '简并白矮星',
  neutron_star: '中子脉冲星',
  black_hole: '引力黑洞',
  frozen_world: '极寒冰封世界',
  ocean_world: '宜居海洋世界',
  temperate_rock: '温带岩质行星',
  magma_ocean: '炽热熔岩炼狱',
  gas_giant: '气/冰巨行星',
  minor_body: '小天体/彗星',
};

const EVENT_LABEL: Record<ELBoundaryEventKind, string> = {
  roche_disruption: 'E→L 洛希解体',
  accretion_birth: 'L→L 吸积成星',
  body_merger: 'L→L 质量并合',
  giant_collision: 'L→L 行星巨撞',
  stellar_evolution: '★ 恒星演化跃迁',
  planetary_evolution: '◆ 行星相变演化',
  aerothermal_ablation: 'L→E 烧蚀汽化',
  impact_to_voxel: 'L→E 撞击成坑',
  settling_accretion: 'L→E 碎屑沉降',
};

function fmtMassKg(kg: number): string {
  if (!Number.isFinite(kg) || Math.abs(kg) < 1e-6) return '0 kg';
  const abs = Math.abs(kg);
  const exp = Math.floor(Math.log10(abs));
  if (exp < 5) return `${kg.toFixed(0)} kg`;
  const mant = kg / Math.pow(10, exp);
  return `${mant.toFixed(2)}e${exp} kg`;
}

function fallbackComputeKeplerian(
  b: Omit<LagrangianBody, 'trail'>,
  snapshot: GravitySandboxSnapshot,
): KeplerianElements {
  const parent = b.orbitalParentId
    ? snapshot.bodies.find((p) => p.id === b.orbitalParentId) ?? null
    : null;
  const mu = Math.max(
    1e-4,
    parent ? parent.mu + Math.max(0, b.mu) : snapshot.planetMu + (b.kind === 'star' ? b.mu : 0),
  );
  const rx = b.x - (parent ? parent.x : 0);
  const ry = b.y - (parent ? parent.y : 0);
  const rz = b.z - (parent ? parent.z : 0);
  const r = Math.max(1e-4, Math.hypot(rx, ry, rz));
  const rvx = b.vx - (parent ? parent.vx : 0);
  const rvy = b.vy - (parent ? parent.vy : 0);
  const rvz = b.vz - (parent ? parent.vz : 0);
  const v2 = rvx * rvx + rvy * rvy + rvz * rvz;
  const rDotV = rx * rvx + ry * rvy + rz * rvz;
  const hx = ry * rvz - rz * rvy;
  const hy = rz * rvx - rx * rvz;
  const hz = rx * rvy - ry * rvx;
  const h = Math.hypot(hx, hy, hz);
  const c1 = v2 - mu / r;
  const ex = (c1 * rx - rDotV * rvx) / mu;
  const ey = (c1 * ry - rDotV * rvy) / mu;
  const ez = (c1 * rz - rDotV * rvz) / mu;
  const e = Math.min(2.5, Math.hypot(ex, ey, ez));
  const specEnergy = 0.5 * v2 - mu / r;
  const a = Math.abs(specEnergy) > 1e-6 ? -mu / (2 * specEnergy) : r * 1000;
  const periodSec = a > 0 && e < 0.999 ? 2 * Math.PI * Math.sqrt(Math.pow(a, 3) / mu) : 0;
  const cosI = h > 1e-6 ? Math.max(-1, Math.min(1, hy / h)) : 1;
  const incDeg = (Math.acos(cosI) * 180) / Math.PI;
  const nodeX = hz;
  const nodeZ = -hx;
  const nodeMag = Math.hypot(nodeX, nodeZ);
  let omegaBigDeg = nodeMag > 1e-6 ? ((Math.atan2(nodeZ, nodeX) * 180) / Math.PI + 360) % 360 : 0;
  let omegaSmallDeg = 0;
  if (e > 1e-4) {
    if (nodeMag > 1e-6) {
      const cosW = Math.max(-1, Math.min(1, (nodeX * ex + nodeZ * ez) / (nodeMag * e)));
      omegaSmallDeg = (Math.acos(cosW) * 180) / Math.PI;
      if (ey < 0) omegaSmallDeg = 360 - omegaSmallDeg;
    } else {
      omegaSmallDeg = ((Math.atan2(ez, ex) * 180) / Math.PI + 360) % 360;
    }
  }
  let nuDeg = 0;
  if (e > 1e-4) {
    const cosNu = Math.max(-1, Math.min(1, (ex * rx + ey * ry + ez * rz) / (e * r)));
    nuDeg = (Math.acos(cosNu) * 180) / Math.PI;
    if (rDotV < 0) nuDeg = 360 - nuDeg;
  } else {
    nuDeg = ((Math.atan2(rz, rx) * 180) / Math.PI + 360) % 360;
  }
  const parentMass = parent ? Math.max(1e-4, parent.mu) : snapshot.planetMu;
  const bodyMass = Math.max(0, b.mu);
  const hillR =
    a > 0
      ? a * (1 - Math.min(0.95, e)) * Math.cbrt(bodyMass / (3 * (bodyMass + parentMass)))
      : 0;
  const vCirc = computeCircularSpeed(mu, r);
  const omegaSyn = Math.sqrt(mu / Math.pow(Math.max(0.5, a > 0 ? a : r), 3));
  return {
    a,
    e,
    incDeg,
    omegaBigDeg,
    omegaSmallDeg,
    nuDeg,
    orbitalPeriodSec: periodSec,
    parentId: parent ? parent.id : null,
    parentName: parent ? parent.name : 'TerraSphere',
    parentMu: mu,
    hillSphereRadius: hillR,
    circularSpeed: vCirc,
    escapeSpeed: Math.SQRT2 * vCirc,
    specificEnergy: specEnergy,
    jacobiConstant: -2 * specEnergy + 2 * omegaSyn * h * cosI,
  };
}

function fallbackComputeHohmann(
  src: Omit<LagrangianBody, 'trail'>,
  target: string | number,
  snapshot: GravitySandboxSnapshot,
): HohmannTransferPlan {
  const parent = src.orbitalParentId
    ? snapshot.bodies.find((p) => p.id === src.orbitalParentId) ?? null
    : null;
  const mu = Math.max(
    1e-4,
    parent ? parent.mu + Math.max(0, src.mu) : snapshot.planetMu + (src.kind === 'star' ? src.mu : 0),
  );
  const px = parent ? parent.x : 0;
  const py = parent ? parent.y : 0;
  const pz = parent ? parent.z : 0;
  const r1 = Math.max(0.2, Math.hypot(src.x - px, src.y - py, src.z - pz));
  let r2 = r1 * 1.6;
  let targetLabel = `${r2.toFixed(1)}m 轨道`;
  let curPhase = 0;

  if (typeof target === 'number') {
    r2 = Math.max(snapshot.planetRadius * 0.5, target);
    targetLabel = `${r2.toFixed(1)}m 预设半径`;
  } else {
    const tgt = snapshot.bodies.find((b) => b.id === target);
    if (!tgt || tgt.id === src.id) {
      return {
        valid: false,
        reason: '请选择另一颗共轨或同主星天体作为目标',
        sourceId: src.id,
        targetLabel: '--',
        parentName: parent ? parent.name : 'TerraSphere',
        parentMu: mu,
        r1,
        r2: r1,
        transferSemiMajor: r1,
        dv1: 0,
        dv2: 0,
        totalDv: 0,
        transferTimeSec: 0,
        requiredPhaseDeg: 0,
        currentPhaseDeg: 0,
      };
    }
    r2 = Math.max(0.2, Math.hypot(tgt.x - px, tgt.y - py, tgt.z - pz));
    targetLabel = tgt.name;
    const a1 = Math.atan2(src.z - pz, src.x - px);
    const a2 = Math.atan2(tgt.z - pz, tgt.x - px);
    curPhase = (((a2 - a1) * 180) / Math.PI + 360) % 360;
  }

  const aT = 0.5 * (r1 + r2);
  const dv1 = Math.sqrt(mu * (2 / r1 - 1 / aT)) - Math.sqrt(mu / r1);
  const dv2 = Math.sqrt(mu / r2) - Math.sqrt(mu * (2 / r2 - 1 / aT));
  const tTrans = Math.PI * Math.sqrt(Math.pow(aT, 3) / mu);
  const reqPhase = ((180 * (1 - Math.pow(aT / r2, 1.5))) % 360 + 360) % 360;
  return {
    valid: true,
    sourceId: src.id,
    targetLabel,
    parentName: parent ? parent.name : 'TerraSphere',
    parentMu: mu,
    r1,
    r2,
    transferSemiMajor: aT,
    dv1,
    dv2,
    totalDv: Math.abs(dv1) + Math.abs(dv2),
    transferTimeSec: tTrans,
    requiredPhaseDeg: reqPhase,
    currentPhaseDeg: curPhase,
  };
}

export const GravitySandboxPanel: React.FC<GravitySandboxPanelProps> = ({
  snapshot,
  config,
  onUpdateConfig,
  onLoadScenario,
  onGenerateGalaxy,
  onUpdateBodyState,
  onLaunchBody,
  onSpawnSwarm,
  onClearSandbox,
  onSelectBody,
  onFocusBody,
  onLockFrame,
  onEvolveBody,
  onRemoveBody,
  onCircularizeBody,
  onRebuildMassGrid,
  onSelectLaunchTool,
  onComputeKeplerian,
  onApplyKeplerian,
  onComputeHohmann,
  onExecuteHohmann,
  onTriggerShatter,
  onClose,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [subTab, setSubTab] = useState<'forge' | 'orbit' | 'telemetry' | 'frames'>('forge');
  const [galaxyStyle, setGalaxyStyle] = useState<GalaxyStyle>(config.galaxyGenStyle ?? 'random');
  const [galaxyBelt, setGalaxyBelt] = useState<boolean>(true);
  const [launchKind, setLaunchKind] = useState<BodyKind>('planet');
  const [launchComp, setLaunchComp] = useState<BodyComposition>(
    config.gravityLaunchComposition ?? 'silicate',
  );
  const [launchSpectral, setLaunchSpectral] = useState<SpectralClass>(
    config.gravityLaunchSpectral ?? 'G',
  );
  const [launchPlanetType, setLaunchPlanetType] = useState<PlanetArchetype>(
    config.gravityLaunchPlanetType ?? 'rocky',
  );
  const [launchHasRing, setLaunchHasRing] = useState<boolean>(Boolean(config.gravityLaunchHasRing));
  const [launchDistR, setLaunchDistR] = useState<number>(12.0);
  const [launchAngleDeg, setLaunchAngleDeg] = useState<number>(25);
  const [launchSpeedMult, setLaunchSpeedMult] = useState<number>(
    config.gravityLaunchSpeedMult ?? 1.0,
  );
  const [hohmannMode, setHohmannMode] = useState<'radius' | 'body'>('radius');
  const [hohmannTargetRadius, setHohmannTargetRadius] = useState<number>(
    snapshot.planetRadius * 18,
  );
  const [hohmannTargetBodyId, setHohmannTargetBodyId] = useState<string>('');
  const canvasDragRef = useRef<{
    bodyId: string;
    mode: 'move' | 'velocity';
    planeNormalOffsetY: number;
  } | null>(null);
  const [slingshotArrow, setSlingshotArrow] = useState<{
    bx: number;
    by: number;
    tx: number;
    ty: number;
  } | null>(null);
  const [hoverProbe, setHoverProbe] = useState<{
    u: number;
    v: number;
    rRatio: number;
    phiEff: number;
    inFluidRoche: boolean;
    inRigidRoche: boolean;
  } | null>(null);

  const ledger = snapshot.ledger;
  const syn = snapshot.synodic;
  const comShiftMag = Math.hypot(
    ledger.eulerianComShiftM[0],
    ledger.eulerianComShiftM[1],
    ledger.eulerianComShiftM[2],
  );
  const massRatioPct = (ledger.eulerianVoxelMassRatio * 100).toFixed(1);
  const conservPct = (ledger.massConservationErrorRel * 100).toFixed(4);

  const selectedBody =
    snapshot.bodies.find((item) => item.id === snapshot.selectedBodyId) ??
    snapshot.bodies[0] ??
    null;

  const keplerian = useMemo(() => {
    if (!selectedBody) return null;
    if (onComputeKeplerian) {
      return onComputeKeplerian(selectedBody.id) ?? fallbackComputeKeplerian(selectedBody, snapshot);
    }
    return fallbackComputeKeplerian(selectedBody, snapshot);
  }, [selectedBody, snapshot, onComputeKeplerian]);

  const effectiveHohmannTarget: string | number = useMemo(() => {
    if (hohmannMode === 'body') {
      if (hohmannTargetBodyId && hohmannTargetBodyId !== selectedBody?.id) {
        return hohmannTargetBodyId;
      }
      const other = snapshot.bodies.find((b) => b.id !== selectedBody?.id);
      if (other) return other.id;
    }
    return hohmannTargetRadius;
  }, [hohmannMode, hohmannTargetBodyId, hohmannTargetRadius, selectedBody?.id, snapshot.bodies]);

  const hohmannPlan = useMemo(() => {
    if (!selectedBody) return null;
    if (onComputeHohmann) {
      return onComputeHohmann(selectedBody.id, effectiveHohmannTarget);
    }
    return fallbackComputeHohmann(selectedBody, effectiveHohmannTarget, snapshot);
  }, [selectedBody, effectiveHohmannTarget, snapshot, onComputeHohmann]);

  const rochePreview = useMemo(
    () =>
      computeRocheLimits(
        snapshot.planetRadius,
        snapshot.planetDensityKgM3,
        launchComp === 'iron'
          ? 7850
          : launchComp === 'icy'
            ? 940
            : launchComp === 'exotic'
              ? 16000
              : 3150,
      ),
    [snapshot.planetRadius, snapshot.planetDensityKgM3, launchComp],
  );

  // Draw 2D Synodic Equipotential, Roche Double Rings & L1-L5 Observatory Canvas (when in frames tab)
  useEffect(() => {
    if (subTab !== 'frames') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const halfPx = W * 0.5;
    const halfExt = Math.max(snapshot.planetRadius * 2.5, syn.halfExtent);
    const scalePx = (halfPx - 10) / halfExt;
    const toPx = (u: number, v: number): [number, number] => [
      halfPx + u * scalePx,
      H * 0.5 - v * scalePx,
    ];

    ctx.fillStyle = '#07090E';
    ctx.fillRect(0, 0, W, H);

    const gN = syn.gridSize;
    const pot = syn.potentialGrid;
    const spanPhi = Math.max(1e-4, syn.maxPhi - syn.minPhi);
    if (gN >= 2 && pot.length === gN * gN) {
      const cellW = (W - 20) / (gN - 1);
      const cellH = (H - 20) / (gN - 1);
      for (let j = 0; j < gN - 1; j++) {
        for (let i = 0; i < gN - 1; i++) {
          const val = pot[j * gN + i];
          const norm = Math.max(0, Math.min(1, (val - syn.minPhi) / spanPhi));
          const rC = Math.round(7 + (1 - norm) * 14);
          const gC = Math.round(11 + Math.pow(norm, 1.4) * 32);
          const bC = Math.round(18 + Math.sin(norm * Math.PI) * 52);
          ctx.fillStyle = `rgb(${rC},${gC},${bC})`;
          const px = 10 + i * cellW;
          const py = H - 10 - (j + 1) * cellH;
          ctx.fillRect(px, py, cellW + 0.8, cellH + 0.8);
        }
      }
    }

    ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(10, H * 0.5);
    ctx.lineTo(W - 10, H * 0.5);
    ctx.moveTo(W * 0.5, 10);
    ctx.lineTo(W * 0.5, H - 10);
    ctx.stroke();

    for (const seg of syn.contourSegments) {
      const [x1, y1] = toPx(seg.u1, seg.v1);
      const [x2, y2] = toPx(seg.u2, seg.v2);
      ctx.strokeStyle = `rgba(6, 182, 212, ${0.24 + seg.levelNorm * 0.55})`;
      ctx.lineWidth = seg.levelNorm > 0.75 ? 1.25 : 0.85;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }

    const [cx, cy] = toPx(0, 0);
    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, syn.rocheFluidPlanetR * scalePx, 0, Math.PI * 2);
    ctx.stroke();

    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = '#F59E0B';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(cx, cy, syn.rocheRigidPlanetR * scalePx, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    const isFrameLocked = snapshot.frame.bodyId !== null;
    const terraRx = -syn.origin[0];
    const terraRy = -syn.origin[1];
    const terraRz = -syn.origin[2];
    const terraU = terraRx * syn.axisU[0] + terraRy * syn.axisU[1] + terraRz * syn.axisU[2];
    const terraV = terraRx * syn.axisV[0] + terraRy * syn.axisV[1] + terraRz * syn.axisV[2];
    const [terraPxX, terraPxY] = toPx(terraU, terraV);
    const planetPxR = Math.max(4, snapshot.planetRadius * scalePx);
    const grad = ctx.createRadialGradient(
      terraPxX - planetPxR * 0.25,
      terraPxY - planetPxR * 0.25,
      1,
      terraPxX,
      terraPxY,
      planetPxR,
    );
    grad.addColorStop(0, '#38BDF8');
    grad.addColorStop(0.55, '#0F766E');
    grad.addColorStop(1, '#1E293B');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(terraPxX, terraPxY, planetPxR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#94A3B8';
    ctx.font = '9px monospace';
    ctx.fillText('TerraSphere', terraPxX + planetPxR + 3, terraPxY);

    if (isFrameLocked) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cx - 10, cy);
      ctx.lineTo(cx + 10, cy);
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx, cy + 10);
      ctx.stroke();
      ctx.fillStyle = '#FDE68A';
      ctx.fillText(`${snapshot.frame.bodyName} [锁系]`, cx + 9, cy - 7);
    }

    const comU =
      ledger.eulerianComShiftM[0] * syn.axisU[0] +
      ledger.eulerianComShiftM[1] * syn.axisU[1] +
      ledger.eulerianComShiftM[2] * syn.axisU[2];
    const comV =
      ledger.eulerianComShiftM[0] * syn.axisV[0] +
      ledger.eulerianComShiftM[1] * syn.axisV[1] +
      ledger.eulerianComShiftM[2] * syn.axisV[2];
    if (Math.hypot(comU, comV) > 0.02) {
      const [mx, my] = toPx(comU, comV);
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(mx - 4, my);
      ctx.lineTo(mx + 4, my);
      ctx.moveTo(mx, my - 4);
      ctx.lineTo(mx, my + 4);
      ctx.stroke();
    }

    ctx.font = '10px monospace';
    ctx.textBaseline = 'middle';
    for (const lp of syn.lagrangePoints) {
      const [lx, ly] = toPx(lp.u, lp.v);
      ctx.fillStyle = lp.stable ? '#10B981' : '#F59E0B';
      ctx.strokeStyle = '#07090E';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (lp.stable) {
        ctx.moveTo(lx, ly - 5);
        ctx.lineTo(lx + 4.5, ly + 3.5);
        ctx.lineTo(lx - 4.5, ly + 3.5);
        ctx.closePath();
      } else {
        ctx.moveTo(lx, ly - 4.5);
        ctx.lineTo(lx + 4.5, ly);
        ctx.lineTo(lx, ly + 4.5);
        ctx.lineTo(lx - 4.5, ly);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = lp.stable ? '#A7F3D0' : '#FDE68A';
      ctx.fillText(lp.id, lx + 6, ly - 4);
    }

    for (const b of snapshot.bodies) {
      const parent = b.orbitalParentId
        ? snapshot.bodies.find((p) => p.id === b.orbitalParentId)
        : undefined;
      const prx = parent ? parent.x - syn.origin[0] : -syn.origin[0];
      const pry = parent ? parent.y - syn.origin[1] : -syn.origin[1];
      const prz = parent ? parent.z - syn.origin[2] : -syn.origin[2];
      const pu = prx * syn.axisU[0] + pry * syn.axisU[1] + prz * syn.axisU[2];
      const pv = prx * syn.axisV[0] + pry * syn.axisV[1] + prz * syn.axisV[2];
      const rx = b.x - syn.origin[0];
      const ry = b.y - syn.origin[1];
      const rz = b.z - syn.origin[2];
      const bu = rx * syn.axisU[0] + ry * syn.axisU[1] + rz * syn.axisU[2];
      const bv = rx * syn.axisV[0] + ry * syn.axisV[1] + rz * syn.axisV[2];
      const [bx, by] = toPx(bu, bv);
      const isSel = b.id === snapshot.selectedBodyId;
      const br = Math.max(
        b.kind === 'star' ? 6.5 : b.kind === 'planet' ? 4.4 : 3.0,
        b.radius * scalePx,
      );

      const orbitRelR = Math.hypot(bu - pu, bv - pv) * scalePx;
      if (orbitRelR > 4 && b.eccentricity < 0.96) {
        const [ppx, ppy] = toPx(pu, pv);
        ctx.strokeStyle =
          b.kind === 'star'
            ? 'rgba(253, 224, 71, 0.25)'
            : b.kind === 'planet'
              ? 'rgba(56, 189, 248, 0.24)'
              : 'rgba(148, 163, 184, 0.16)';
        ctx.lineWidth = 0.85;
        ctx.beginPath();
        ctx.arc(ppx, ppy, orbitRelR, 0, Math.PI * 2);
        ctx.stroke();
      }

      if (b.kind === 'star' || b.temperatureK > 1400) {
        const glowR = br * (b.kind === 'star' ? 2.6 : 1.7);
        const halo = ctx.createRadialGradient(bx, by, br * 0.3, bx, by, glowR);
        halo.addColorStop(0, b.colorHex || '#fde047');
        halo.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(bx, by, glowR, 0, Math.PI * 2);
        ctx.fill();
      }

      if (b.hasRing) {
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.65)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(bx, by, br * 2.1, br * 0.78, -0.35, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.fillStyle =
        b.colorHex ||
        (b.kind === 'repulsor'
          ? '#22D3EE'
          : b.kind === 'singularity'
            ? '#A855F7'
            : b.composition === 'icy'
              ? '#7DD3FC'
              : b.composition === 'iron'
                ? '#CBD5E1'
                : '#F59E0B');
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();

      if (isSel) {
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(bx, by, br + 3, 0, Math.PI * 2);
        ctx.stroke();

        const vu = b.vx * syn.axisU[0] + b.vy * syn.axisU[1] + b.vz * syn.axisU[2];
        const vv = b.vx * syn.axisV[0] + b.vy * syn.axisV[1] + b.vz * syn.axisV[2];
        const vScalePx = Math.min(48, Math.max(12, scalePx * 1.35));
        const ax = bx + vu * vScalePx;
        const ay = by - vv * vScalePx;
        if (Math.hypot(ax - bx, ay - by) > 3) {
          ctx.strokeStyle = '#22D3EE';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(ax, ay);
          ctx.stroke();
          ctx.fillStyle = '#22D3EE';
          ctx.beginPath();
          ctx.arc(ax, ay, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.fillStyle = '#E2E8F0';
      ctx.fillText(b.name.slice(0, 8), bx + br + 4, by);
    }

    if (slingshotArrow) {
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(slingshotArrow.bx, slingshotArrow.by);
      ctx.lineTo(slingshotArrow.tx, slingshotArrow.ty);
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(11, 14, 23, 0.78)';
    ctx.fillRect(8, 8, 134, 34);
    ctx.strokeStyle = '#1E293B';
    ctx.strokeRect(8, 8, 134, 34);
    ctx.fillStyle = '#38BDF8';
    ctx.fillText(`流体洛希 ${syn.rocheFluidPlanetR.toFixed(1)}m`, 14, 19);
    ctx.fillStyle = '#F59E0B';
    ctx.fillText(`刚体洛希 ${syn.rocheRigidPlanetR.toFixed(1)}m`, 14, 32);
  }, [subTab, snapshot, syn, ledger.eulerianComShiftM, slingshotArrow]);

  const pickOrbitParent = (wx: number, wy: number, wz: number) => {
    const stars = snapshot.bodies.filter((b) => b.kind === 'star');
    if (stars.length === 0) return null;
    let bestStar: (typeof stars)[number] | null = null;
    let bestDist = Infinity;
    for (const s of stars) {
      const d = Math.hypot(wx - s.x, wy - s.y, wz - s.z);
      if (d < bestDist) {
        bestDist = d;
        bestStar = s;
      }
    }
    if (!bestStar) return null;
    const distTerra = Math.hypot(wx, wy, wz);
    const starSep = Math.max(1e-3, Math.hypot(bestStar.x, bestStar.y, bestStar.z));
    const hillTerra =
      starSep * Math.pow(snapshot.planetMu / Math.max(1e-4, 3 * bestStar.mu), 1 / 3);
    return distTerra <= hillTerra * 0.9 ? null : bestStar;
  };

  const launchAtCoords = (wx: number, wy: number, wz: number) => {
    const nx = syn.axisN[0];
    const ny = syn.axisN[1];
    const nz = syn.axisN[2];
    const parent = launchKind === 'star' ? null : pickOrbitParent(wx, wy, wz);
    const cx = parent ? parent.x : 0;
    const cy = parent ? parent.y : 0;
    const cz = parent ? parent.z : 0;
    const cvx = parent ? parent.vx : 0;
    const cvy = parent ? parent.vy : 0;
    const cvz = parent ? parent.vz : 0;
    const parentMu = parent ? parent.mu : snapshot.planetMu;

    const dx = wx - cx;
    const dy = wy - cy;
    const dz = wz - cz;
    const r = Math.max(snapshot.planetRadius * 1.15, Math.hypot(dx, dy, dz));
    const rx = dx / r;
    const ry = dy / r;
    const rz = dz / r;
    let tx = ny * rz - nz * ry;
    let ty = nz * rx - nx * rz;
    let tz = nx * ry - ny * rx;
    const tLen = Math.hypot(tx, ty, tz) || 1;
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;
    const vCirc = computeCircularSpeed(parentMu, r) * launchSpeedMult;

    if (launchKind === 'star') {
      onLaunchBody({
        kind: 'star',
        spectralClass: launchSpectral,
        x: wx,
        y: wy,
        z: wz,
        vx: tx * vCirc,
        vy: ty * vCirc,
        vz: tz * vCirc,
      });
    } else if (launchKind === 'planet') {
      onLaunchBody({
        kind: 'planet',
        planetType: launchPlanetType,
        hasRing: launchHasRing,
        x: wx,
        y: wy,
        z: wz,
        vx: cvx + tx * vCirc,
        vy: cvy + ty * vCirc,
        vz: cvz + tz * vCirc,
      });
    } else if (launchKind === 'comet') {
      onLaunchBody({
        kind: 'comet',
        composition: launchComp,
        x: wx,
        y: wy,
        z: wz,
        vx: cvx + (tx * 0.85 - rx * 0.34) * vCirc,
        vy: cvy + (ty * 0.85 - ry * 0.34) * vCirc,
        vz: cvz + (tz * 0.85 - rz * 0.34) * vCirc,
      });
    } else {
      onLaunchBody({
        kind: launchKind,
        composition: launchComp,
        x: wx,
        y: wy,
        z: wz,
        vx: cvx + tx * vCirc,
        vy: cvy + ty * vCirc,
        vz: cvz + tz * vCirc,
      });
    }
  };

  const canvasCoordsToPlane = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * canvas.width;
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * canvas.height;
    const halfExt = Math.max(snapshot.planetRadius * 2.5, syn.halfExtent);
    const scalePx = (canvas.width * 0.5 - 10) / halfExt;
    const u = (px - canvas.width * 0.5) / scalePx;
    const v = (canvas.height * 0.5 - py) / scalePx;
    return { canvas, px, py, halfExt, scalePx, u, v, r: Math.hypot(u, v) };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasCoordsToPlane(e);
    if (!c) return;

    let hitBody: (typeof snapshot.bodies)[number] | null = null;
    let bestPxDist = Infinity;
    for (const b of snapshot.bodies) {
      const rx = b.x - syn.origin[0];
      const ry = b.y - syn.origin[1];
      const rz = b.z - syn.origin[2];
      const bu = rx * syn.axisU[0] + ry * syn.axisU[1] + rz * syn.axisU[2];
      const bv = rx * syn.axisV[0] + ry * syn.axisV[1] + rz * syn.axisV[2];
      const dPx = Math.hypot((bu - c.u) * c.scalePx, (bv - c.v) * c.scalePx);
      const hitPx = Math.max(11, b.radius * c.scalePx + 5);
      if (dPx <= hitPx && dPx < bestPxDist) {
        bestPxDist = dPx;
        hitBody = b;
      }
    }

    if (hitBody) {
      onSelectBody(hitBody.id);
      const mode: 'move' | 'velocity' = e.shiftKey ? 'velocity' : 'move';
      const normOff =
        (hitBody.x - syn.origin[0]) * syn.axisN[0] +
        (hitBody.y - syn.origin[1]) * syn.axisN[1] +
        (hitBody.z - syn.origin[2]) * syn.axisN[2];
      canvasDragRef.current = {
        bodyId: hitBody.id,
        mode,
        planeNormalOffsetY: normOff,
      };
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }

    if (e.shiftKey && snapshot.selectedBodyId) {
      const sel = snapshot.bodies.find((b) => b.id === snapshot.selectedBodyId);
      if (sel) {
        const srx = sel.x - syn.origin[0];
        const sry = sel.y - syn.origin[1];
        const srz = sel.z - syn.origin[2];
        const bu = srx * syn.axisU[0] + sry * syn.axisU[1] + srz * syn.axisU[2];
        const bv = srx * syn.axisV[0] + sry * syn.axisV[1] + srz * syn.axisV[2];
        canvasDragRef.current = {
          bodyId: sel.id,
          mode: 'velocity',
          planeNormalOffsetY: 0,
        };
        setSlingshotArrow({
          bx: c.canvas.width * 0.5 + bu * c.scalePx,
          by: c.canvas.height * 0.5 - bv * c.scalePx,
          tx: c.px,
          ty: c.py,
        });
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
    }

    if (c.r >= snapshot.planetRadius * 1.15) {
      const wx = syn.origin[0] + syn.axisU[0] * c.u + syn.axisV[0] * c.v;
      const wy = syn.origin[1] + syn.axisU[1] * c.u + syn.axisV[1] * c.v;
      const wz = syn.origin[2] + syn.axisU[2] * c.u + syn.axisV[2] * c.v;
      launchAtCoords(wx, wy, wz);
    }
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasCoordsToPlane(e);
    if (!c) return;

    const gN = syn.gridSize;
    let phiEff = -snapshot.planetMu / Math.max(0.5, c.r);
    if (gN >= 2 && syn.potentialGrid.length === gN * gN) {
      const gx = Math.max(
        0,
        Math.min(gN - 1, Math.round(((c.u / c.halfExt + 1) * 0.5) * (gN - 1))),
      );
      const gy = Math.max(
        0,
        Math.min(gN - 1, Math.round(((c.v / c.halfExt + 1) * 0.5) * (gN - 1))),
      );
      phiEff = syn.potentialGrid[gy * gN + gx];
    }

    setHoverProbe({
      u: c.u,
      v: c.v,
      rRatio: c.r / Math.max(0.1, snapshot.planetRadius),
      phiEff,
      inFluidRoche: c.r <= rochePreview.fluidRocheR,
      inRigidRoche: c.r <= rochePreview.rigidRocheR,
    });

    const drag = canvasDragRef.current;
    if (!drag) return;
    const body = snapshot.bodies.find((b) => b.id === drag.bodyId);
    if (!body) {
      canvasDragRef.current = null;
      setSlingshotArrow(null);
      return;
    }

    if (drag.mode === 'move') {
      const wx =
        syn.origin[0] +
        syn.axisU[0] * c.u +
        syn.axisV[0] * c.v +
        syn.axisN[0] * drag.planeNormalOffsetY;
      const wy =
        syn.origin[1] +
        syn.axisU[1] * c.u +
        syn.axisV[1] * c.v +
        syn.axisN[1] * drag.planeNormalOffsetY;
      const wz =
        syn.origin[2] +
        syn.axisU[2] * c.u +
        syn.axisV[2] * c.v +
        syn.axisN[2] * drag.planeNormalOffsetY;
      onUpdateBodyState(body.id, { x: wx, y: wy, z: wz, resetTrail: true });
    } else {
      const brx = body.x - syn.origin[0];
      const bry = body.y - syn.origin[1];
      const brz = body.z - syn.origin[2];
      const bu = brx * syn.axisU[0] + bry * syn.axisU[1] + brz * syn.axisU[2];
      const bv = brx * syn.axisV[0] + bry * syn.axisV[1] + brz * syn.axisV[2];
      const du = c.u - bu;
      const dv = c.v - bv;
      const gain = Math.max(
        0.28,
        computeCircularSpeed(snapshot.planetMu, snapshot.planetRadius * 2.5) /
          Math.max(1.5, c.halfExt * 0.22),
      );
      const vNormComp = body.vx * syn.axisN[0] + body.vy * syn.axisN[1] + body.vz * syn.axisN[2];
      const vu = du * gain;
      const vv = dv * gain;
      onUpdateBodyState(body.id, {
        vx: syn.axisU[0] * vu + syn.axisV[0] * vv + syn.axisN[0] * vNormComp,
        vy: syn.axisU[1] * vu + syn.axisV[1] * vv + syn.axisN[1] * vNormComp,
        vz: syn.axisU[2] * vu + syn.axisV[2] * vv + syn.axisN[2] * vNormComp,
      });
      setSlingshotArrow({
        bx: c.canvas.width * 0.5 + bu * c.scalePx,
        by: c.canvas.height * 0.5 - bv * c.scalePx,
        tx: c.px,
        ty: c.py,
      });
    }
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (canvasDragRef.current) {
      canvasDragRef.current = null;
      setSlingshotArrow(null);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleManualLaunch = () => {
    const r = snapshot.planetRadius * launchDistR;
    const rad = (launchAngleDeg * Math.PI) / 180;
    launchAtCoords(Math.cos(rad) * r, 0, Math.sin(rad) * r);
    setLaunchAngleDeg((a) => (a + 45) % 360);
  };

  return (
    <div
      data-testid="gravity-sandbox-panel"
      className="h-full flex flex-col bg-[#07090E] text-[#F8FAFC] select-none min-h-0"
    >
      {/* Top Aerospace Instrument Header */}
      <div className="shrink-0 px-3 py-2 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Orbit className="w-4 h-4 text-[#06B6D4] shrink-0" />
          <div className="min-w-0">
            <div className="text-[12px] font-semibold tracking-tight text-slate-100 truncate">
              {snapshot.systemName || '深空测控与天体力学工坊'}
            </div>
            <div className="text-[10px] font-mono tabular-nums text-[#94A3B8] truncate">
              N体 {snapshot.bodies.length} · 碎屑 {snapshot.fragmentCount} · 畸变元{' '}
              {snapshot.anomalyCellCount} · 误差 {conservPct}%
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭引力沙盘面板"
          className="p-1 border border-[#1E293B] text-[#94A3B8] hover:text-white hover:border-slate-500 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4-Tab Aerospace Workbench Navigation */}
      <div className="shrink-0 px-2 py-1.5 border-b border-[#1E293B] bg-[#090D16] grid grid-cols-4 gap-1">
        {(
          [
            { id: 'forge', label: '星体构造' },
            { id: 'orbit', label: '轨道与转移' },
            { id: 'telemetry', label: '守恒与遥测' },
            { id: 'frames', label: '参考系矩阵' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            data-testid={`cosmos-tab-${tab.id}`}
            onClick={() => setSubTab(tab.id)}
            className={`py-1 px-1 border text-[10px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
              subTab === tab.id
                ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-100 font-semibold'
                : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Compact Global Bar: One-Click Galaxy Generator + Frame Lock Selector */}
      <div className="shrink-0 px-2.5 py-2 border-b border-[#1E293B] bg-[#080B12] space-y-1.5">
        <div className="flex items-center gap-1.5">
          <select
            aria-label="星系结构风格"
            data-testid="gravity-galaxy-style-select"
            value={galaxyStyle}
            onChange={(e) => {
              const s = e.target.value as GalaxyStyle;
              setGalaxyStyle(s);
              onUpdateConfig({ galaxyGenStyle: s });
            }}
            className="flex-1 min-w-0 px-1.5 py-1 border border-[#1E293B] bg-[#0B0E17] text-[10.5px] text-slate-100"
          >
            <option value="random">随机星系演化架构</option>
            <option value="single_star_system">单主序恒星 · 多层行星系</option>
            <option value="binary_resonant">双恒星共振 · 环双星行星</option>
            <option value="ringed_giants">多环气/冰巨星 · 卫星群</option>
            <option value="mini_galaxy_cluster">多恒星旋臂微星团</option>
          </select>
          <button
            type="button"
            onClick={() => setGalaxyBelt((b) => !b)}
            title="是否同时生成小行星碎屑带"
            className={`px-1.5 py-1 border text-[10px] cursor-pointer shrink-0 whitespace-nowrap ${
              galaxyBelt
                ? 'border-[#10B981]/60 bg-emerald-950/40 text-emerald-300'
                : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8]'
            }`}
          >
            碎屑带
          </button>
          <button
            type="button"
            data-testid="gravity-generate-galaxy-btn"
            onClick={() => onGenerateGalaxy({ style: galaxyStyle, includeBelt: galaxyBelt })}
            className="px-2.5 py-1 border border-[#F59E0B]/80 bg-amber-950/60 hover:bg-amber-900/70 text-[10.5px] font-semibold text-amber-100 cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap"
          >
            <Sparkles className="w-3 h-3 text-[#F59E0B]" />
            <span>一键生成星系</span>
          </button>
        </div>

        {/* Manual Multi-Target Coordinate Frame Lock Card */}
        <div
          data-testid="gravity-coordinate-frame-card"
          className="px-2 py-1.5 border border-[#1E293B] bg-[#0B0E17] space-y-1 text-[10px]"
        >
          <div className="flex items-center justify-between gap-1">
            <span className="font-semibold text-[#F59E0B] flex items-center gap-1 truncate">
              <Compass className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
              <span className="truncate">锁定参考系：{snapshot.frame.bodyName}</span>
            </span>
            <div className="flex items-center gap-1 font-mono tabular-nums shrink-0">
              {snapshot.frame.bodyId !== null && (
                <button
                  type="button"
                  data-testid="gravity-frame-corot-btn"
                  onClick={() =>
                    onLockFrame?.(snapshot.frame.bodyId, !snapshot.frame.corotating)
                  }
                  className={`px-1.5 py-0.5 border text-[9px] cursor-pointer whitespace-nowrap ${
                    snapshot.frame.corotating
                      ? 'border-[#F59E0B] bg-amber-950/70 text-amber-200 font-semibold'
                      : 'border-[#1E293B] bg-[#07090E] text-[#06B6D4]'
                  }`}
                >
                  {snapshot.frame.corotating ? '共转 [同步]' : '平动 [惯性]'}
                </button>
              )}
              {snapshot.frame.bodyId !== null ? (
                <button
                  type="button"
                  data-testid="gravity-frame-unlock-btn"
                  onClick={() => onLockFrame?.(null, false)}
                  className="px-1.5 py-0.5 border border-[#F43F5E]/50 bg-[#07090E] text-[#F43F5E] hover:border-[#F43F5E] cursor-pointer text-[9px] whitespace-nowrap"
                >
                  解锁回原点
                </button>
              ) : (
                <span className="text-[9px] text-[#94A3B8] font-mono tabular-nums">原点基准</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <select
              aria-label="选择锁定参考系"
              data-testid="gravity-frame-select"
              value={snapshot.frame.bodyId ?? ''}
              onChange={(e) => {
                const val = e.target.value === '' ? null : e.target.value;
                onLockFrame?.(val, snapshot.frame.corotating);
              }}
              className="flex-1 min-w-0 px-1.5 py-1 border border-[#1E293B] bg-[#07090E] text-[10px] text-slate-200 font-mono tabular-nums"
            >
              <option value="">TerraSphere [系统原点基准]</option>
              <option value="barycenter">双星/系统公共质心 [Barycenter]</option>
              {syn.lagrangePoints.length > 0 && (
                <optgroup label="会合系拉格朗日点 (L1-L5)">
                  {syn.lagrangePoints.map((lp) => (
                    <option key={lp.id} value={`lagrange:${lp.id}`}>
                      {lp.id} 平衡点 ({lp.stable ? '稳定' : '鞍点'})
                    </option>
                  ))}
                </optgroup>
              )}
              {snapshot.bodies.length > 0 && (
                <optgroup label="N体天体坐标系">
                  {snapshot.bodies.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.kind === 'star' ? '恒星' : b.kind === 'planet' ? '行星' : '卫星'})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            <span className="text-[9px] font-mono tabular-nums text-[#94A3B8] shrink-0">
              {snapshot.frame.corotating
                ? `ω=${(snapshot.frame.omegaRadS * 1000).toFixed(2)}mrad/s`
                : `[${snapshot.frame.origin.map((v) => v.toFixed(0)).join(',')}]`}
            </span>
          </div>
        </div>
      </div>

      {/* Main Scrollable Content per Tab */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-2 space-y-2.5">
        {/* TAB 1: FORGE (Star & Planet Builder + Interior Strata + Scenarios) */}
        {subTab === 'forge' && (
          <>
            {/* Quick Scenarios */}
            <div className="border border-[#1E293B] bg-[#0B0E17] p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] text-[#94A3B8] font-mono tabular-nums">
                <span>宇宙演化预设 · 快速重构</span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onRebuildMassGrid}
                    className="px-1.5 py-0.5 border border-[#1E293B] bg-[#07090E] text-[#06B6D4] hover:border-[#06B6D4] flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-2.5 h-2.5" />
                    畸变场
                  </button>
                  <button
                    type="button"
                    onClick={onClearSandbox}
                    className="px-1.5 py-0.5 border border-[#1E293B] bg-[#07090E] text-[#F43F5E] hover:border-[#F43F5E] flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    清空
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1">
                {CELESTIAL_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    title={sc.desc}
                    data-testid={`gravity-scenario-${sc.id}`}
                    onClick={() => onLoadScenario(sc.id)}
                    className="py-1 px-1 border border-[#F59E0B]/40 bg-[#12101A] hover:border-[#F59E0B] text-[10px] font-medium text-amber-200 truncate cursor-pointer text-center"
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-5 gap-1">
                {MECHANICS_SCENARIOS.map((sc) => (
                  <button
                    key={sc.id}
                    type="button"
                    title={sc.desc}
                    data-testid={`gravity-scenario-${sc.id}`}
                    onClick={() => onLoadScenario(sc.id)}
                    className="py-1 px-1 border border-[#1E293B] bg-[#07090E] hover:border-[#06B6D4] text-[9.5px] text-slate-300 truncate cursor-pointer text-center"
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Orbital & Celestial Creator Form */}
            <div className="border border-[#1E293B] bg-[#0B0E17] p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="text-[11px] font-semibold text-slate-200 flex items-center gap-1 shrink-0">
                  <Plus className="w-3.5 h-3.5 text-[#06B6D4]" />
                  天体构造工坊
                </span>
                {onSelectLaunchTool && (
                  <div className="flex items-center gap-1 flex-wrap justify-end">
                    {[
                      { id: 'manipulateBody', label: '3D操控' },
                      { id: 'launchStar', label: '造恒星' },
                      { id: 'launchPlanet', label: '造行星' },
                      { id: 'launchMoon', label: '发卫星' },
                      { id: 'launchComet', label: '发彗星' },
                    ].map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => onSelectLaunchTool(t.id)}
                        className={`px-1.5 py-0.5 border text-[9px] cursor-pointer whitespace-nowrap ${
                          config.tool === t.id
                            ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
                            : 'border-[#1E293B] bg-[#07090E] text-[#94A3B8] hover:text-white'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
                <label className="space-y-0.5">
                  <span className="text-[#94A3B8] block">天体大类</span>
                  <select
                    data-testid="gravity-launch-kind-select"
                    value={launchKind}
                    onChange={(e) => {
                      const nextK = e.target.value as BodyKind;
                      setLaunchKind(nextK);
                      if (nextK === 'star' && launchDistR < 15) setLaunchDistR(42);
                      else if (nextK === 'planet' && launchDistR < 8) setLaunchDistR(18);
                      else if (nextK === 'moon' && launchDistR > 10) setLaunchDistR(3.2);
                    }}
                    className="w-full px-1.5 py-1 border border-[#1E293B] bg-[#07090E] text-slate-100"
                  >
                    <option value="planet">独立行星 (Planet)</option>
                    <option value="star">恒星 / 致密天体 (Star)</option>
                    <option value="moon">N体卫星 (Moon)</option>
                    <option value="comet">洛希冰彗星 (Comet)</option>
                    <option value="asteroid">小行星 (Asteroid)</option>
                    <option value="singularity">引力奇点 (Singularity)</option>
                    <option value="repulsor">负引力白洞 (Repulsor)</option>
                  </select>
                </label>

                {launchKind === 'star' ? (
                  <label className="space-y-0.5">
                    <span className="text-[#94A3B8] block">恒星光谱 / 演化类型</span>
                    <select
                      value={launchSpectral}
                      onChange={(e) => {
                        const v = e.target.value as SpectralClass;
                        setLaunchSpectral(v);
                        onUpdateConfig({ gravityLaunchSpectral: v });
                      }}
                      className="w-full px-1.5 py-1 border border-[#1E293B] bg-[#07090E] text-slate-100"
                    >
                      {(Object.keys(SPECTRAL_CLASS_PRESETS) as SpectralClass[]).map((sc) => (
                        <option key={sc} value={sc}>
                          {SPECTRAL_CLASS_PRESETS[sc].label} ({SPECTRAL_CLASS_PRESETS[sc].tempK}K)
                        </option>
                      ))}
                    </select>
                  </label>
                ) : launchKind === 'planet' ? (
                  <label className="space-y-0.5">
                    <span className="text-[#94A3B8] block">行星原型</span>
                    <select
                      value={launchPlanetType}
                      onChange={(e) => {
                        const v = e.target.value as PlanetArchetype;
                        const meta = PLANET_ARCHETYPE_PRESETS[v];
                        setLaunchPlanetType(v);
                        setLaunchHasRing(meta.defaultRing);
                        onUpdateConfig({
                          gravityLaunchPlanetType: v,
                          gravityLaunchHasRing: meta.defaultRing,
                        });
                      }}
                      className="w-full px-1.5 py-1 border border-[#1E293B] bg-[#07090E] text-slate-100"
                    >
                      {(Object.keys(PLANET_ARCHETYPE_PRESETS) as PlanetArchetype[]).map((pt) => (
                        <option key={pt} value={pt}>
                          {PLANET_ARCHETYPE_PRESETS[pt].label}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <label className="space-y-0.5">
                    <span className="text-[#94A3B8] block">内部物性组分</span>
                    <select
                      value={launchComp}
                      onChange={(e) => {
                        const v = e.target.value as BodyComposition;
                        setLaunchComp(v);
                        onUpdateConfig({ gravityLaunchComposition: v });
                      }}
                      className="w-full px-1.5 py-1 border border-[#1E293B] bg-[#07090E] text-slate-100"
                    >
                      <option value="silicate">硅酸盐岩质 (3150 kg/m³)</option>
                      <option value="icy">挥发水冰质 (940 kg/m³)</option>
                      <option value="iron">高密度铁核 (7850 kg/m³)</option>
                      <option value="gas">超临界氢氦 (1320 kg/m³)</option>
                      <option value="exotic">超致密奇异态 (不解体)</option>
                    </select>
                  </label>
                )}
              </div>

              {launchKind === 'planet' && (
                <label className="flex items-center justify-between px-2 py-1 border border-[#1E293B] bg-[#07090E] text-[10px] text-slate-300 cursor-pointer">
                  <span>附带行星环系统 (土星/天王星型冰岩环)</span>
                  <input
                    type="checkbox"
                    checked={launchHasRing}
                    onChange={(e) => {
                      const c = e.target.checked;
                      setLaunchHasRing(c);
                      onUpdateConfig({ gravityLaunchHasRing: c });
                    }}
                    className="accent-[#06B6D4]"
                  />
                </label>
              )}

              <div className="grid grid-cols-2 gap-2 text-[10px] font-mono tabular-nums">
                <label className="space-y-0.5">
                  <span className="text-[#94A3B8] flex justify-between">
                    <span>轨道半径</span>
                    <span className="text-[#06B6D4]">{launchDistR.toFixed(1)} R₀</span>
                  </span>
                  <input
                    type="range"
                    min={1.4}
                    max={launchKind === 'star' || launchKind === 'planet' ? 95 : 14}
                    step={launchKind === 'star' || launchKind === 'planet' ? 1.0 : 0.1}
                    value={launchDistR}
                    onChange={(e) => setLaunchDistR(Number(e.target.value))}
                    className="w-full accent-[#06B6D4]"
                  />
                </label>

                <label className="space-y-0.5">
                  <span className="text-[#94A3B8] flex justify-between">
                    <span>切向速度倍率</span>
                    <span className="text-[#06B6D4]">{launchSpeedMult.toFixed(2)}×v_c</span>
                  </span>
                  <input
                    type="range"
                    min={0.25}
                    max={1.55}
                    step={0.05}
                    value={launchSpeedMult}
                    onChange={(e) => {
                      const v = Number(e.target.value);
                      setLaunchSpeedMult(v);
                      onUpdateConfig({ gravityLaunchSpeedMult: v });
                    }}
                    className="w-full accent-[#06B6D4]"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  data-testid="gravity-launch-btn"
                  onClick={handleManualLaunch}
                  className="flex-1 py-1.5 px-2 border border-[#06B6D4] bg-cyan-950/60 hover:bg-cyan-900/70 text-[11px] font-medium text-cyan-100 cursor-pointer flex items-center justify-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>创建入轨 (r={launchDistR.toFixed(1)}R₀)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const r = snapshot.planetRadius * Math.min(launchDistR, 8);
                    const rad = (launchAngleDeg * Math.PI) / 180;
                    onSpawnSwarm(
                      Math.cos(rad) * r,
                      0,
                      Math.sin(rad) * r,
                      36,
                      snapshot.planetRadius * 0.34,
                      launchComp,
                      launchSpeedMult,
                    );
                    setLaunchAngleDeg((a) => (a + 75) % 360);
                  }}
                  className="py-1.5 px-2.5 border border-[#10B981]/70 bg-emerald-950/50 hover:bg-emerald-900/60 text-[11px] font-medium text-emerald-200 cursor-pointer flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>吸积云</span>
                </button>
              </div>
            </div>

            {/* Selected Body Internal Structure, Volatiles, Atmosphere & Tidal Roche Workshop */}
            {selectedBody && (
              <div className="border border-[#1E293B] bg-[#0B0E17] p-2.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[11px] font-semibold text-slate-100 flex items-center gap-1 truncate">
                    <Box className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    天体内部结构与物性工坊 · {selectedBody.name}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    {(selectedBody.kind === 'star' || selectedBody.kind === 'planet') && (
                      <button
                        type="button"
                        onClick={() => onEvolveBody(selectedBody.id)}
                        className="px-1.5 py-0.5 border border-[#F59E0B]/60 bg-[#07090E] text-[#F59E0B] hover:border-[#F59E0B] text-[9.5px] cursor-pointer whitespace-nowrap"
                      >
                        演化跃迁
                      </button>
                    )}
                    {onTriggerShatter && (
                      <button
                        type="button"
                        onClick={() => onTriggerShatter(selectedBody.id, 1.7, 26)}
                        className="px-1.5 py-0.5 border border-[#F43F5E]/60 bg-[#07090E] text-[#F43F5E] hover:border-[#F43F5E] text-[9.5px] cursor-pointer whitespace-nowrap"
                      >
                        巨撞碎裂
                      </button>
                    )}
                  </div>
                </div>

                <CelestialStrataDiagram body={selectedBody} />

                <div className="grid grid-cols-2 gap-1.5 text-[9.5px] font-mono tabular-nums">
                  <label className="space-y-0.5">
                    <span className="text-[#94A3B8] flex justify-between">
                      <span>质量 μ/μ₀</span>
                      <span className="text-[#06B6D4]">
                        {(selectedBody.mu / Math.max(1e-6, snapshot.planetMu)).toFixed(3)}×
                      </span>
                    </span>
                    <input
                      type="range"
                      min={selectedBody.kind === 'star' ? 5 : 0.01}
                      max={selectedBody.kind === 'star' ? 120 : 12}
                      step={selectedBody.kind === 'star' ? 1 : 0.05}
                      value={Math.min(
                        selectedBody.kind === 'star' ? 120 : 12,
                        Math.max(0.01, Math.abs(selectedBody.mu / Math.max(1e-6, snapshot.planetMu))),
                      )}
                      onChange={(e) =>
                        onUpdateBodyState(selectedBody.id, {
                          massMultRelative: Number(e.target.value),
                        })
                      }
                      className="w-full accent-[#06B6D4]"
                    />
                  </label>

                  <label className="space-y-0.5">
                    <span className="text-[#94A3B8] flex justify-between">
                      <span>半径 R</span>
                      <span className="text-[#06B6D4]">{selectedBody.radius.toFixed(2)}m</span>
                    </span>
                    <input
                      type="range"
                      min={Number((snapshot.planetRadius * 0.05).toFixed(2))}
                      max={Number((snapshot.planetRadius * 2.5).toFixed(2))}
                      step={0.1}
                      value={Math.min(snapshot.planetRadius * 2.5, selectedBody.radius)}
                      onChange={(e) =>
                        onUpdateBodyState(selectedBody.id, { radius: Number(e.target.value) })
                      }
                      className="w-full accent-[#06B6D4]"
                    />
                  </label>

                  <label className="space-y-0.5">
                    <span className="text-[#94A3B8] flex justify-between">
                      <span>挥发冰/气含量</span>
                      <span className="text-[#10B981]">
                        {(selectedBody.volatileFraction * 100).toFixed(0)}%
                      </span>
                    </span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={2}
                      value={Math.round(selectedBody.volatileFraction * 100)}
                      onChange={(e) =>
                        onUpdateBodyState(selectedBody.id, {
                          volatileFraction: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-[#10B981]"
                    />
                  </label>

                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBodyState(selectedBody.id, { hasRing: !selectedBody.hasRing })
                      }
                      className={`w-full py-1 px-2 border text-[9.5px] cursor-pointer whitespace-nowrap ${
                        selectedBody.hasRing
                          ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
                          : 'border-[#1E293B] bg-[#07090E] text-[#94A3B8]'
                      }`}
                    >
                      {selectedBody.hasRing ? '◎ 洛希行星环: 开启' : '○ 洛希行星环: 关闭'}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* TAB 2: ORBIT & HOHMANN TRANSFER PLANNER */}
        {subTab === 'orbit' && (
          <div className="space-y-2.5">
            {!selectedBody || !keplerian ? (
              <div className="border border-[#1E293B] bg-[#0B0E17] p-4 text-center text-[11px] text-[#94A3B8]">
                当前无选中天体，请先在「星体构造」或左侧工具栏发射或生成星系。
              </div>
            ) : (
              <>
                {/* Selected Body Bar */}
                <div className="border border-[#06B6D4]/70 bg-[#0B0E17] p-2 space-y-2">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-[11px] font-semibold text-cyan-200 flex items-center gap-1 truncate">
                      <Orbit className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                      {selectedBody.name} · 开普勒六根数 (中心: {keplerian.parentName})
                    </span>
                    <button
                      type="button"
                      data-testid={`gravity-lock-sel-body-${selectedBody.id}`}
                      onClick={() =>
                        onLockFrame?.(
                          snapshot.frame.bodyId === selectedBody.id ? null : selectedBody.id,
                          snapshot.frame.corotating,
                        )
                      }
                      className={`px-1.5 py-0.5 border text-[9px] font-mono tabular-nums cursor-pointer whitespace-nowrap ${
                        snapshot.frame.bodyId === selectedBody.id
                          ? 'border-[#F59E0B] bg-amber-950/75 text-amber-200 font-semibold'
                          : 'border-[#1E293B] bg-[#07090E] text-slate-300 hover:border-[#F59E0B]'
                      }`}
                    >
                      {snapshot.frame.bodyId === selectedBody.id ? '已锁系' : '锁定该星系'}
                    </button>
                  </div>

                  {/* Read-only Orbit Metrics */}
                  <div className="grid grid-cols-4 gap-1 text-[9.5px] font-mono tabular-nums">
                    <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                      <div className="text-[#94A3B8] text-[8.5px]">轨道周期 T</div>
                      <div className="text-slate-100">{keplerian.orbitalPeriodSec.toFixed(1)}s</div>
                    </div>
                    <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                      <div className="text-[#94A3B8] text-[8.5px]">希尔球 R_H</div>
                      <div className="text-[#10B981]">{keplerian.hillSphereRadius.toFixed(2)}m</div>
                    </div>
                    <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                      <div className="text-[#94A3B8] text-[8.5px]">圆轨速度 v_c</div>
                      <div className="text-[#06B6D4]">{keplerian.circularSpeed.toFixed(2)}</div>
                    </div>
                    <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                      <div className="text-[#94A3B8] text-[8.5px]">雅可比常数 C_J</div>
                      <div className="text-[#F59E0B]">{keplerian.jacobiConstant.toFixed(1)}</div>
                    </div>
                  </div>

                  {/* 6 Classical Keplerian Elements Editable Grid */}
                  <div
                    data-testid="cosmos-keplerian-editor"
                    className="grid grid-cols-3 gap-1.5 text-[9.5px] font-mono tabular-nums"
                  >
                    {(
                      [
                        { key: 'a', label: '半长轴 a (m)', val: keplerian.a, step: 2.0, min: snapshot.planetRadius * 0.6 },
                        { key: 'e', label: '离心率 e', val: keplerian.e, step: 0.02, min: 0, max: 0.95 },
                        { key: 'incDeg', label: '倾角 i (°)', val: keplerian.incDeg, step: 1, min: 0, max: 179 },
                        { key: 'omegaBigDeg', label: '升交点 Ω (°)', val: keplerian.omegaBigDeg, step: 5, min: 0, max: 360 },
                        { key: 'omegaSmallDeg', label: '近拱点 ω (°)', val: keplerian.omegaSmallDeg, step: 5, min: 0, max: 360 },
                        { key: 'nuDeg', label: '真近点角 ν (°)', val: keplerian.nuDeg, step: 5, min: 0, max: 360 },
                      ] as const
                    ).map((item) => (
                      <label key={item.key} className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1 space-y-0.5">
                        <span className="text-[#94A3B8] block text-[8.5px]">{item.label}</span>
                        <input
                          type="number"
                          step={item.step}
                          value={Number(item.val.toFixed(item.key === 'e' ? 3 : 1))}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n) && onApplyKeplerian) {
                              onApplyKeplerian(selectedBody.id, { [item.key]: n });
                            }
                          }}
                          className="w-full bg-transparent text-cyan-200 outline-none text-right font-semibold"
                        />
                      </label>
                    ))}
                  </div>
                </div>

                {/* Hohmann Transfer Delta-V Planner */}
                {hohmannPlan && (
                  <div
                    data-testid="cosmos-hohmann-planner"
                    className="border border-[#1E293B] bg-[#0B0E17] p-2 space-y-2 text-[10px]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[11px] font-semibold text-[#F59E0B] flex items-center gap-1">
                        <Zap className="w-3.5 h-3.5 text-[#F59E0B]" />
                        霍曼转移轨道与 Δv 规划器
                      </span>
                      <div className="flex items-center gap-1 font-mono tabular-nums">
                        <button
                          type="button"
                          onClick={() => setHohmannMode('radius')}
                          className={`px-1.5 py-0.5 border text-[9px] cursor-pointer ${
                            hohmannMode === 'radius'
                              ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
                              : 'border-[#1E293B] bg-[#07090E] text-[#94A3B8]'
                          }`}
                        >
                          目标半径
                        </button>
                        <button
                          type="button"
                          onClick={() => setHohmannMode('body')}
                          className={`px-1.5 py-0.5 border text-[9px] cursor-pointer ${
                            hohmannMode === 'body'
                              ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
                              : 'border-[#1E293B] bg-[#07090E] text-[#94A3B8]'
                          }`}
                        >
                          交会天体
                        </button>
                      </div>
                    </div>

                    {hohmannMode === 'radius' ? (
                      <div className="flex items-center gap-2 font-mono tabular-nums">
                        <span className="text-[#94A3B8] shrink-0">目标轨道半径 r₂:</span>
                        <input
                          type="range"
                          min={Math.round(snapshot.planetRadius * 1.6)}
                          max={Math.round(snapshot.planetRadius * 80)}
                          step={1}
                          value={hohmannTargetRadius}
                          onChange={(e) => setHohmannTargetRadius(Number(e.target.value))}
                          className="flex-1 accent-[#F59E0B]"
                        />
                        <span className="text-[#F59E0B] w-14 text-right">
                          {hohmannTargetRadius.toFixed(0)}m
                        </span>
                      </div>
                    ) : (
                      <select
                        aria-label="选择霍曼交会目标天体"
                        value={
                          typeof effectiveHohmannTarget === 'string' ? effectiveHohmannTarget : ''
                        }
                        onChange={(e) => setHohmannTargetBodyId(e.target.value)}
                        className="w-full px-1.5 py-1 border border-[#1E293B] bg-[#07090E] text-[10px] text-slate-100 font-mono tabular-nums"
                      >
                        {snapshot.bodies
                          .filter((b) => b.id !== selectedBody.id)
                          .map((b) => (
                            <option key={b.id} value={b.id}>
                              {b.name} (r≈{Math.hypot(b.x, b.y, b.z).toFixed(1)}m)
                            </option>
                          ))}
                      </select>
                    )}

                    {hohmannPlan.valid ? (
                      <>
                        <div className="grid grid-cols-3 gap-1 font-mono tabular-nums text-[9.5px]">
                          <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                            <span className="text-[#94A3B8] block text-[8.5px]">切入脉冲 Δv₁</span>
                            <span className="text-[#06B6D4] font-semibold">
                              {hohmannPlan.dv1 >= 0 ? '+' : ''}
                              {hohmannPlan.dv1.toFixed(2)} m/s
                            </span>
                          </div>
                          <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                            <span className="text-[#94A3B8] block text-[8.5px]">圆化脉冲 Δv₂</span>
                            <span className="text-[#F59E0B] font-semibold">
                              {hohmannPlan.dv2 >= 0 ? '+' : ''}
                              {hohmannPlan.dv2.toFixed(2)} m/s
                            </span>
                          </div>
                          <div className="border border-[#1E293B] bg-[#07090E] px-1.5 py-1">
                            <span className="text-[#94A3B8] block text-[8.5px]">总 Δv / 时长</span>
                            <span className="text-[#10B981]">
                              {hohmannPlan.totalDv.toFixed(2)} · {hohmannPlan.transferTimeSec.toFixed(1)}s
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono tabular-nums">
                          <span className="text-[#94A3B8]">
                            转移半长轴 a_T={hohmannPlan.transferSemiMajor.toFixed(1)}m · 需相位{' '}
                            {hohmannPlan.requiredPhaseDeg.toFixed(1)}°
                          </span>
                          <button
                            type="button"
                            data-testid="cosmos-hohmann-burn-btn"
                            disabled={!onExecuteHohmann}
                            onClick={() =>
                              onExecuteHohmann?.(selectedBody.id, effectiveHohmannTarget)
                            }
                            className="px-2.5 py-1 border border-[#F59E0B] bg-amber-950/60 hover:bg-amber-900/70 disabled:opacity-40 text-amber-100 font-semibold cursor-pointer whitespace-nowrap"
                          >
                            执行霍曼点火 (+Δv₁)
                          </button>
                        </div>
                      </>
                    ) : (
                      <div className="text-[9.5px] text-[#F43F5E] font-mono tabular-nums">
                        {hohmannPlan.reason}
                      </div>
                    )}
                  </div>
                )}

                {/* Direct Cartesian & Locked-Frame Kinematics Inspector */}
                <div
                  data-testid="gravity-body-kinematics-inspector"
                  className="border border-[#1E293B] bg-[#0B0E17] p-2 space-y-2 text-[9.5px] font-mono tabular-nums"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-200 font-semibold flex items-center gap-1">
                      <Move className="w-3.5 h-3.5 text-[#06B6D4]" />
                      笛卡尔坐标与动量直控
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onCircularizeBody(selectedBody.id)}
                        className="px-1.5 py-0.5 border border-[#1E293B] bg-[#07090E] text-[#06B6D4] hover:border-[#06B6D4] cursor-pointer"
                      >
                        圆轨化
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateBodyState(selectedBody.id, { zeroVelocity: true })}
                        className="px-1.5 py-0.5 border border-[#1E293B] bg-[#07090E] text-slate-300 hover:border-[#F43F5E] cursor-pointer"
                      >
                        悬停
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveBody(selectedBody.id)}
                        className="p-0.5 border border-[#1E293B] bg-[#07090E] text-[#F43F5E] hover:border-[#F43F5E] cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* World X Y Z */}
                  <div className="grid grid-cols-3 gap-1">
                    {(['x', 'y', 'z'] as const).map((axis) => (
                      <label key={axis} className="flex items-center gap-1 bg-[#07090E] border border-[#1E293B] px-1.5 py-0.5">
                        <span className="text-[#94A3B8] uppercase">{axis}</span>
                        <input
                          type="number"
                          step={2.0}
                          value={Number(selectedBody[axis].toFixed(2))}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n)) {
                              onUpdateBodyState(selectedBody.id, { [axis]: n, resetTrail: true });
                            }
                          }}
                          className="w-full bg-transparent text-slate-100 outline-none text-right"
                        />
                      </label>
                    ))}
                  </div>

                  {/* World VX VY VZ */}
                  <div className="grid grid-cols-3 gap-1">
                    {(['vx', 'vy', 'vz'] as const).map((axis) => (
                      <label key={axis} className="flex items-center gap-1 bg-[#07090E] border border-[#1E293B] px-1.5 py-0.5">
                        <span className="text-[#94A3B8]">{axis}</span>
                        <input
                          type="number"
                          step={0.5}
                          value={Number(selectedBody[axis].toFixed(2))}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            if (Number.isFinite(n)) {
                              onUpdateBodyState(selectedBody.id, { [axis]: n });
                            }
                          }}
                          className="w-full bg-transparent text-cyan-200 outline-none text-right"
                        />
                      </label>
                    ))}
                  </div>

                  {/* Locked Frame Relative Coordinates */}
                  {snapshot.frame.bodyId !== null && (
                    <div className="p-1.5 border border-[#F59E0B]/40 bg-[#070B14] space-y-1">
                      <div className="text-[#F59E0B] flex justify-between">
                        <span>相对锁定系坐标 [{snapshot.frame.bodyName}]</span>
                        <span>{snapshot.frame.corotating ? '共转系' : '平动系'}</span>
                      </div>
                      {(() => {
                        const rel = transformWorldToLockedFrame(
                          selectedBody.x,
                          selectedBody.y,
                          selectedBody.z,
                          selectedBody.vx,
                          selectedBody.vy,
                          selectedBody.vz,
                          snapshot.frame,
                        );
                        return (
                          <div className="grid grid-cols-3 gap-1">
                            {(['x', 'y', 'z'] as const).map((ax) => (
                              <input
                                key={ax}
                                aria-label={`锁定系相对坐标 Δ${ax}`}
                                type="number"
                                step={2}
                                value={Number(rel[ax].toFixed(2))}
                                onChange={(e) => {
                                  const v = Number(e.target.value);
                                  if (Number.isFinite(v)) {
                                    const nextRel = { ...rel, [ax]: v };
                                    const w = transformLockedFrameToWorld(
                                      nextRel.x,
                                      nextRel.y,
                                      nextRel.z,
                                      nextRel.vx,
                                      nextRel.vy,
                                      nextRel.vz,
                                      snapshot.frame,
                                    );
                                    onUpdateBodyState(selectedBody.id, {
                                      x: w.x,
                                      y: w.y,
                                      z: w.z,
                                      resetTrail: true,
                                    });
                                  }
                                }}
                                className="w-full bg-[#0B0E17] border border-[#1E293B] px-1 py-0.5 text-amber-200 text-right outline-none"
                              />
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* TAB 3: TELEMETRY CHARTS & E <-> L CONSERVATION LEDGER */}
        {subTab === 'telemetry' && (
          <>
            <CosmosTelemetryCharts history={snapshot.history} />

            {/* Explicit Eulerian <-> Lagrangian Boundary Coupling Diagram */}
            <div
              data-testid="gravity-el-boundary-diagram"
              className="border border-[#1E293B] bg-[#0B0E17] p-2.5 space-y-2"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-100 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#06B6D4]" />
                  欧拉 (Eulerian) ↔ 拉格朗日 (Lagrangian) 耦合账本
                </span>
                <span className="font-mono tabular-nums text-[10px] px-1.5 py-0.5 border border-[#10B981]/60 bg-emerald-950/50 text-emerald-300">
                  守恒误差 {conservPct}%
                </span>
              </div>

              <svg viewBox="0 0 340 138" className="w-full h-auto block border border-[#1E293B] bg-[#07090E]">
                <rect x="8" y="10" width="118" height="118" rx="1" fill="#0B1220" stroke="#06B6D4" strokeWidth="1" />
                <text x="15" y="25" fill="#22D3EE" fontSize="9.5" fontWeight="600">EULERIAN 固定场域</text>
                <text x="15" y="40" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">体素质量比: {massRatioPct}%</text>
                <text x="15" y="54" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">质心偏移: {comShiftMag.toFixed(2)}m</text>
                <text x="15" y="68" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">畸变体元: {snapshot.anomalyCellCount}</text>
                <text x="15" y="82" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">四极矩 J₂: {ledger.eulerianQuadrupoleNorm.toExponential(1)}</text>
                <text x="15" y="100" fill="#38BDF8" fontSize="8" fontFamily="monospace">Φ(x) · g(x) · T_ij(x)</text>
                <text x="15" y="114" fill="#34D399" fontSize="8" fontFamily="monospace">FVM挥发增: {fmtMassKg(ledger.eulerianAtmosVolatileGainKg)}</text>

                <line x1="170" y1="6" x2="170" y2="132" stroke="#F59E0B" strokeWidth="1.2" strokeDasharray="3 3" />
                <rect x="142" y="4" width="56" height="14" rx="1" fill="#07090E" stroke="#F59E0B" strokeWidth="0.8" />
                <text x="170" y="14" textAnchor="middle" fill="#FBBF24" fontSize="8" fontFamily="monospace">E↔L 分界面</text>

                <path d="M 128 38 L 210 38" stroke="#06B6D4" strokeWidth="1.6" />
                <polygon points="210,38 203,34.5 203,41.5" fill="#06B6D4" />
                <text x="170" y="33" textAnchor="middle" fill="#67E8F9" fontSize="7.5" fontFamily="monospace">场力 / 洛希潮汐 / 气阻</text>

                <path d="M 212 72 L 130 72" stroke="#F59E0B" strokeWidth="1.6" />
                <polygon points="130,72 137,68.5 137,75.5" fill="#F59E0B" />
                <text x="170" y="67" textAnchor="middle" fill="#FDE68A" fontSize="7.5" fontFamily="monospace">烧蚀入FVM: {fmtMassKg(ledger.lToE_ablationVaporRateKgS)}/s</text>

                <path d="M 212 104 L 130 104" stroke="#EF4444" strokeWidth="1.6" />
                <polygon points="130,104 137,100.5 137,107.5" fill="#EF4444" />
                <text x="170" y="99" textAnchor="middle" fill="#FCA5A5" fontSize="7.5" fontFamily="monospace">撞击回体素: {ledger.cumulativeVoxelImpacts}次</text>

                <rect x="214" y="10" width="118" height="118" rx="1" fill="#130E1D" stroke="#F59E0B" strokeWidth="1" />
                <text x="221" y="25" fill="#FBBF24" fontSize="9.5" fontWeight="600">LAGRANGIAN 随体质点</text>
                <text x="221" y="40" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">辛积分天体: {snapshot.bodies.length} 颗</text>
                <text x="221" y="54" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">碎屑群粒子: {snapshot.fragmentCount} 颗</text>
                <text x="221" y="68" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">潮汐解体次: {ledger.cumulativeTidalDisruptions}</text>
                <text x="221" y="82" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">吸积新生星: {ledger.cumulativeAccretionBirths}</text>
                <text x="221" y="96" fill="#94A3B8" fontSize="8.5" fontFamily="monospace">天体并合次: {ledger.cumulativeBodyMergers}</text>
                <text x="221" y="114" fill="#FDE68A" fontSize="8" fontFamily="monospace">总质量: {fmtMassKg(ledger.lagrangianBodiesMassKg + ledger.lagrangianFragmentsMassKg)}</text>
              </svg>
            </div>

            {/* Recent Events Log */}
            <div className="border border-[#1E293B] bg-[#0B0E17] p-2.5 space-y-1.5">
              <div className="text-[11px] font-semibold text-slate-200 flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5 text-[#F59E0B]" />
                跨边界耦合事件实时日志
              </div>
              {snapshot.recentEvents.length === 0 ? (
                <div className="text-[10.5px] text-[#94A3B8] py-3 text-center font-mono tabular-nums">
                  暂无跨界传输事件
                </div>
              ) : (
                <div className="space-y-1 max-h-40 overflow-y-auto">
                  {snapshot.recentEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="px-2 py-1 border border-[#1E293B] bg-[#07090E] text-[10px] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="font-mono tabular-nums text-[#06B6D4] mr-1.5">
                          [{EVENT_LABEL[ev.kind]}]
                        </span>
                        <span className="text-slate-200 truncate">{ev.label}</span>
                      </div>
                      <span className="font-mono tabular-nums text-[#F59E0B] shrink-0">
                        {fmtMassKg(ev.massKg)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {/* TAB 4: SYNODIC FRAMES & LAGRANGE / HILL / BARYCENTER MATRIX */}
        {subTab === 'frames' && (
          <>
            {/* Interactive 2D Synodic Plane Canvas */}
            <div className="border border-[#1E293B] bg-[#0B0E17] p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-[#06B6D4] flex items-center gap-1">
                  <Target className="w-3.5 h-3.5" />
                  会合势场平面 · 拖拽改位 / Shift拖改速度
                </span>
                <span className="font-mono tabular-nums text-[9.5px] text-[#94A3B8]">
                  {syn.valid ? `参考: ${syn.referenceBodyName}` : '单主星惯性平面'}
                </span>
              </div>

              <canvas
                ref={canvasRef}
                width={336}
                height={252}
                data-testid="gravity-synodic-canvas"
                onPointerDown={handleCanvasPointerDown}
                onPointerMove={handleCanvasPointerMove}
                onPointerUp={handleCanvasPointerUp}
                onPointerLeave={() => {
                  setHoverProbe(null);
                  canvasDragRef.current = null;
                  setSlingshotArrow(null);
                }}
                className="w-full aspect-[4/3] border border-[#1E293B] cursor-crosshair block touch-none"
              />

              <div className="text-[10px] font-mono tabular-nums text-[#94A3B8]">
                {hoverProbe ? (
                  <span>
                    (U={hoverProbe.u.toFixed(1)}, V={hoverProbe.v.toFixed(1)}) · r=
                    {hoverProbe.rRatio.toFixed(2)}R₀ · Φ={hoverProbe.phiEff.toFixed(0)}
                    {hoverProbe.inRigidRoche
                      ? ' [刚体解体带]'
                      : hoverProbe.inFluidRoche
                        ? ' [流体撕裂带]'
                        : ''}
                  </span>
                ) : (
                  <span>拖拽天体改位置 · Shift+拖拽拉动速度动量矢 · 点击空处发射入轨</span>
                )}
              </div>
            </div>

            {/* Lagrange & Barycenter Matrix Table */}
            <div
              data-testid="cosmos-lagrange-matrix"
              className="border border-[#1E293B] bg-[#0B0E17] p-2 space-y-1.5"
            >
              <div className="flex items-center justify-between text-[10.5px] font-mono tabular-nums">
                <span className="font-semibold text-slate-100">拉格朗日点与同步参考系矩阵</span>
                <span className="text-[#94A3B8]">ω={(syn.omegaRadS * 1000).toFixed(2)} mrad/s</span>
              </div>

              <div className="border border-[#1E293B] bg-[#07090E] divide-y divide-[#1E293B] text-[9.5px] font-mono tabular-nums">
                {/* Barycenter Row */}
                <div className="px-2 py-1 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-[#F59E0B] font-semibold">BARYCENTER</span>
                    <span className="text-[#94A3B8] ml-2">系统双星公共质心</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLockFrame?.('barycenter', snapshot.frame.corotating)}
                    className={`px-1.5 py-0.5 border cursor-pointer ${
                      snapshot.frame.bodyId === 'barycenter'
                        ? 'border-[#F59E0B] bg-amber-950/70 text-amber-200'
                        : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#F59E0B]'
                    }`}
                  >
                    {snapshot.frame.bodyId === 'barycenter' ? '已锁' : '锁系'}
                  </button>
                </div>

                {syn.lagrangePoints.length === 0 ? (
                  <div className="px-2 py-2 text-[#94A3B8] text-center">
                    至少添加 1 颗环绕天体后自动求解 L1–L5 平衡点坐标
                  </div>
                ) : (
                  syn.lagrangePoints.map((lp) => {
                    const frameKey = `lagrange:${lp.id}`;
                    const locked = snapshot.frame.bodyId === frameKey;
                    return (
                      <div key={lp.id} className="px-2 py-1 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className={lp.stable ? 'text-[#10B981] font-semibold' : 'text-[#F59E0B] font-semibold'}>
                            {lp.id}
                          </span>
                          <span className="text-slate-300">
                            ({lp.u.toFixed(1)}, {lp.v.toFixed(1)})
                          </span>
                          <span className="text-[#94A3B8] truncate">
                            Φ={lp.effectivePhi.toFixed(0)} · {lp.stable ? '稳定' : '鞍点'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onLockFrame?.(locked ? null : frameKey, true)}
                          className={`px-1.5 py-0.5 border cursor-pointer shrink-0 ${
                            locked
                              ? 'border-[#10B981] bg-emerald-950/70 text-emerald-200'
                              : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#10B981]'
                          }`}
                        >
                          {locked ? '已锁' : '锁系'}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* All Bodies Quick Matrix */}
            <div className="space-y-1">
              {snapshot.bodies.map((b) => {
                const isSel = b.id === snapshot.selectedBodyId;
                const isFocused = b.id === config.gravityFocusBodyId;
                const reg = REGIME_META[b.regime] ?? REGIME_META.free_orbit;
                const evoLabel = EVOLUTION_LABEL[b.evolutionStage] ?? b.evolutionStage;
                return (
                  <div
                    key={b.id}
                    onClick={() => onSelectBody(b.id)}
                    className={`border p-2 space-y-1 cursor-pointer transition-colors ${
                      isSel
                        ? 'border-[#06B6D4] bg-cyan-950/25'
                        : 'border-[#1E293B] bg-[#0B0E17] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1.5 min-w-0">
                        {b.kind === 'star' ? (
                          <Sun className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                        ) : (
                          <CircleDot className="w-3.5 h-3.5 shrink-0" style={{ color: b.colorHex || '#06B6D4' }} />
                        )}
                        <span className="text-[11px] font-semibold text-slate-100 truncate">{b.name}</span>
                        <span className={`px-1 py-0.5 border text-[9px] font-mono tabular-nums shrink-0 ${reg.cls}`}>
                          {reg.glyph} {reg.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const isLocked = b.id === snapshot.frame.bodyId;
                            onLockFrame?.(isLocked ? null : b.id, snapshot.frame.corotating);
                          }}
                          className={`px-1.5 py-0.5 border text-[9px] font-mono tabular-nums cursor-pointer ${
                            b.id === snapshot.frame.bodyId
                              ? 'border-[#F59E0B] bg-amber-950/75 text-amber-200'
                              : 'border-[#1E293B] bg-[#07090E] text-slate-300'
                          }`}
                        >
                          {b.id === snapshot.frame.bodyId ? '已锁' : '锁系'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onFocusBody(isFocused ? null : b.id);
                          }}
                          className={`px-1.5 py-0.5 border text-[9px] cursor-pointer flex items-center gap-0.5 ${
                            isFocused
                              ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-200'
                              : 'border-[#1E293B] bg-[#07090E] text-slate-300'
                          }`}
                        >
                          <Crosshair className="w-2.5 h-2.5" />
                          {isFocused ? '追踪' : '聚焦'}
                        </button>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1 text-[9.5px] font-mono tabular-nums text-[#94A3B8]">
                      <span>阶段: {evoLabel}</span>
                      <span>e={b.eccentricity.toFixed(2)}</span>
                      <span>T={b.temperatureK.toFixed(0)}K</span>
                      <span>r/d_R={b.rocheFluidRatio.toFixed(2)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
