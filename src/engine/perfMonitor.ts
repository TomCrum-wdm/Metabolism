export type GraphicsBackendKind = 'WebGPU' | 'WebGL2';

export type GpuAdapterTier = 'discrete' | 'integrated' | 'software' | 'unknown';

export type DowngradeSeverity = 'none' | 'warn' | 'critical';

export type GpuTimestampSource =
  | 'WebGPU timestamp-query'
  | 'WebGL2 EXT_disjoint_timer_query'
  | '不可用 (仅CPU提交计时)';

export interface HardwareEncoderSupport {
  probed: boolean;
  av1Hw: boolean;
  vp9Hw: boolean;
  vp8Hw: boolean;
  preferredCodecLabel: string;
}

export interface BackendDiagnosticInfo {
  backend: GraphicsBackendKind;
  gpuTier: GpuAdapterTier;
  navigatorGpuAvailable: boolean;
  webgpuAttempted: boolean;
  isDowngraded: boolean;
  downgradeSeverity: DowngradeSeverity;
  downgradeReason: string;
  adapterLabel: string;
  adapterVendor: string;
  adapterArchitecture: string;
  isCompatibilityMode: boolean;
  isSoftwareRenderer: boolean;
  gpuTimestampSupported: boolean;
  gpuTimestampSource: GpuTimestampSource;
  maxTextureDim: number;
}

export interface BackendClassificationInput {
  isWebGPUBackend: boolean;
  navigatorGpuAvailable: boolean;
  webgpuAttempted?: boolean;
  isCompatibilityMode?: boolean;
  isSoftwareRenderer?: boolean;
  gpuTimestampSupported?: boolean;
  adapterLabel?: string;
  adapterVendor?: string;
  adapterArchitecture?: string;
  fallbackProbeReason?: string;
  maxTextureDim?: number;
}

export function isSoftwareAdapterString(label: string): boolean {
  if (!label) return false;
  return /swiftshader|llvmpipe|softpipe|microsoft basic render|warp|software/i.test(label);
}

export function classifyAdapterGpuTier(
  adapterLabel: string,
  adapterVendor = '',
  isSoftwareRenderer = false,
): GpuAdapterTier {
  const combined = `${adapterLabel} ${adapterVendor}`.trim();
  if (isSoftwareRenderer || isSoftwareAdapterString(combined)) {
    return 'software';
  }
  if (!combined) return 'unknown';

  // Discrete desktop/workstation GPUs & Apple Pro/Max/Ultra Silicon
  if (
    /geforce|\brtx\b|\bgtx\b|quadro|titan|tesla|nvidia|radeon\s*rx|radeon\s*pro|radeon\s*vii|\brx\s*[45679]\d{2,3}|vega\s*(?:56|64)|arc\s*[ab]\d{3}|intel\s*arc|apple\s*m\d+\s*(?:pro|max|ultra)/i.test(
      combined,
    )
  ) {
    return 'discrete';
  }

  // Integrated & mobile SoC GPUs
  if (
    /\buhd\b|\biris\b|hd\s*graphics|xe\s*graphics|radeon\s*\(tm\)\s*graphics|\bradeon\s*graphics\b|vega\s*[3678]\b|\bmali\b|\badreno\b|powervr|apple\s*m\d+\s*(?:gpu)?\b|integrated/i.test(
      combined,
    )
  ) {
    return 'integrated';
  }

  return 'unknown';
}

export async function probeHardwareVideoEncoders(
  width = 1920,
  height = 1080,
  fps = 60,
): Promise<HardwareEncoderSupport> {
  const g = globalThis as unknown as {
    VideoEncoder?: {
      isConfigSupported?: (cfg: Record<string, unknown>) => Promise<{ supported?: boolean }>;
    };
  };
  if (typeof g.VideoEncoder?.isConfigSupported !== 'function') {
    return {
      probed: false,
      av1Hw: false,
      vp9Hw: false,
      vp8Hw: false,
      preferredCodecLabel: 'WebCodecs 不可用',
    };
  }

  const w = Math.max(256, Math.round(width));
  const h = Math.max(256, Math.round(height));
  const bitrate = Math.round(w * h * Math.min(fps, 60) * 0.12);

  const checkOne = async (codec: string): Promise<boolean> => {
    try {
      const res = await g.VideoEncoder!.isConfigSupported!({
        codec,
        width: w,
        height: h,
        bitrate,
        framerate: fps,
        hardwareAcceleration: 'prefer-hardware',
        latencyMode: 'realtime',
      });
      return Boolean(res?.supported);
    } catch {
      return false;
    }
  };

  const [av1A, av1B, vp9A, vp9B, vp8Hw] = await Promise.all([
    checkOne('av01.0.08M.08'),
    checkOne('av01.0.04M.08'),
    checkOne('vp09.00.51.08'),
    checkOne('vp09.00.41.08'),
    checkOne('vp8'),
  ]);

  const av1Hw = av1A || av1B;
  const vp9Hw = vp9A || vp9B;
  const preferredCodecLabel = av1Hw
    ? 'AV1 硬件加速'
    : vp9Hw
      ? 'VP9 硬件加速'
      : vp8Hw
        ? 'VP8 硬件加速'
        : 'WebCodecs 软件兼容回退';

  return {
    probed: true,
    av1Hw,
    vp9Hw,
    vp8Hw,
    preferredCodecLabel,
  };
}

export function classifyBackendDiagnostic(
  input: BackendClassificationInput,
): BackendDiagnosticInfo {
  const backend: GraphicsBackendKind = input.isWebGPUBackend ? 'WebGPU' : 'WebGL2';
  const adapterLabel = (input.adapterLabel || '').trim() || (backend === 'WebGPU' ? 'WebGPU Adapter' : 'WebGL2 Context');
  const adapterVendor = (input.adapterVendor || '').trim() || '未知厂商';
  const adapterArchitecture = (input.adapterArchitecture || '').trim() || '-';
  const isCompatibilityMode = Boolean(input.isCompatibilityMode);
  const isSoftwareRenderer =
    Boolean(input.isSoftwareRenderer) || isSoftwareAdapterString(adapterLabel);
  const gpuTier = classifyAdapterGpuTier(adapterLabel, adapterVendor, isSoftwareRenderer);
  const gpuTimestampSupported = Boolean(input.gpuTimestampSupported);
  const maxTextureDim = input.maxTextureDim && input.maxTextureDim > 0 ? input.maxTextureDim : 8192;

  const gpuTimestampSource: GpuTimestampSource = gpuTimestampSupported
    ? backend === 'WebGPU'
      ? 'WebGPU timestamp-query'
      : 'WebGL2 EXT_disjoint_timer_query'
    : '不可用 (仅CPU提交计时)';

  if (backend === 'WebGPU') {
    if (isSoftwareRenderer) {
      return {
        backend,
        gpuTier: 'software',
        navigatorGpuAvailable: input.navigatorGpuAvailable,
        webgpuAttempted: input.webgpuAttempted ?? true,
        isDowngraded: false,
        downgradeSeverity: 'warn',
        downgradeReason:
          '当前运行在 WebGPU 软光栅/回退适配器上，硬件 GPU 不可用，高分辨率体素渲染性能受限。',
        adapterLabel,
        adapterVendor,
        adapterArchitecture,
        isCompatibilityMode,
        isSoftwareRenderer: true,
        gpuTimestampSupported,
        gpuTimestampSource,
        maxTextureDim,
      };
    }

    if (isCompatibilityMode) {
      return {
        backend,
        gpuTier,
        navigatorGpuAvailable: input.navigatorGpuAvailable,
        webgpuAttempted: input.webgpuAttempted ?? true,
        isDowngraded: false,
        downgradeSeverity: 'warn',
        downgradeReason:
          '当前 WebGPU 处于兼容性限制模式 (compatibilityMode)，多重采样(MSAA)等特性已自动降级。',
        adapterLabel,
        adapterVendor,
        adapterArchitecture,
        isCompatibilityMode: true,
        isSoftwareRenderer: false,
        gpuTimestampSupported,
        gpuTimestampSource,
        maxTextureDim,
      };
    }

    return {
      backend,
      gpuTier,
      navigatorGpuAvailable: input.navigatorGpuAvailable,
      webgpuAttempted: input.webgpuAttempted ?? true,
      isDowngraded: false,
      downgradeSeverity: 'none',
      downgradeReason: '',
      adapterLabel,
      adapterVendor,
      adapterArchitecture,
      isCompatibilityMode: false,
      isSoftwareRenderer: false,
      gpuTimestampSupported,
      gpuTimestampSource,
      maxTextureDim,
    };
  }

  // WebGL2 Fallback path: always marked as downgraded!
  let baseReason = (input.fallbackProbeReason || '').trim();
  if (!baseReason) {
    baseReason = !input.navigatorGpuAvailable
      ? '浏览器或当前上下文未开放 WebGPU 接口 (navigator.gpu 缺失)，已自动降级为 WebGL2 兼容渲染后端。'
      : 'WebGPU 硬件适配器请求或设备初始化失败，已自动降级为 WebGL2 渲染后端。';
  }

  const downgradeReason = isSoftwareRenderer
    ? `${baseReason} 同时检测到软件光栅器 (${adapterLabel})，帧率与体素吞吐将显著降低。`
    : `${baseReason} 高分辨率体素流式吞吐与计算管线性能可能低于原生 WebGPU。`;

  return {
    backend: 'WebGL2',
    gpuTier,
    navigatorGpuAvailable: input.navigatorGpuAvailable,
    webgpuAttempted: input.webgpuAttempted ?? true,
    isDowngraded: true,
    downgradeSeverity: isSoftwareRenderer ? 'critical' : 'warn',
    downgradeReason,
    adapterLabel,
    adapterVendor,
    adapterArchitecture,
    isCompatibilityMode: false,
    isSoftwareRenderer,
    gpuTimestampSupported,
    gpuTimestampSource,
    maxTextureDim,
  };
}

export type SimulationSubsystemId =
  | 'waterFluid'
  | 'magmaFluid'
  | 'steamFluid'
  | 'fvmFlux'
  | 'metabolismReaction'
  | 'gpuVoxel'
  | 'terrainStreaming'
  | 'playerPhysics'
  | 'debrisEntities'
  | 'atmosphereClouds';

export type SimulationSubsystemsConfig = Record<SimulationSubsystemId, boolean>;

export const DEFAULT_SIM_SUBSYSTEMS: SimulationSubsystemsConfig = {
  waterFluid: true,
  magmaFluid: true,
  steamFluid: true,
  fvmFlux: true,
  metabolismReaction: true,
  gpuVoxel: true,
  terrainStreaming: true,
  playerPhysics: true,
  debrisEntities: true,
  atmosphereClouds: true,
};

export interface SimSubsystemMeta {
  id: SimulationSubsystemId;
  label: string;
  shortLabel: string;
  computeKind: 'CPU' | 'WebGPU' | 'CPU+GPU';
  description: string;
  accentHex: string;
}

export const SIM_SUBSYSTEM_META: readonly SimSubsystemMeta[] = [
  {
    id: 'waterFluid',
    label: '液态水流体动力学',
    shortLabel: '液态水',
    computeKind: 'CPU+GPU',
    description: '液态水压力平流、浪花网格重建与高压水力侵蚀冲刷',
    accentHex: '#22d3ee',
  },
  {
    id: 'magmaFluid',
    label: '岩浆熔融与火山',
    shortLabel: '岩浆',
    computeKind: 'CPU+GPU',
    description: '高粘滞岩浆对流、火山喷发熔滴与冷却玄武岩固结',
    accentHex: '#f97316',
  },
  {
    id: 'steamFluid',
    label: '蒸汽升腾与相变',
    shortLabel: '蒸汽',
    computeKind: 'CPU+GPU',
    description: '热浮力蒸汽升腾、克拉佩龙沸腾闪蒸与高空凝结降水',
    accentHex: '#cbd5e1',
  },
  {
    id: 'fvmFlux',
    label: 'FVM 通量传输场',
    shortLabel: 'FVM通量',
    computeKind: 'CPU+GPU',
    description: '有限体积控制面菲克扩散、迎风平流迁移与傅里叶热通量',
    accentHex: '#14b8a6',
  },
  {
    id: 'metabolismReaction',
    label: '化学反应与地质生态',
    shortLabel: '代谢反应',
    computeKind: 'CPU+GPU',
    description: '超图局部化学反应、矿化地壳反馈、原生细胞与地质脉动',
    accentHex: '#34d399',
  },
  {
    id: 'terrainStreaming',
    label: 'SVO 地形流式构网',
    shortLabel: '地形流式',
    computeKind: 'CPU',
    description: '高精稀疏体素分块调度与 LOD 等值面构网 (保留笔刷即时修改)',
    accentHex: '#fbbf24',
  },
  {
    id: 'gpuVoxel',
    label: 'GPU 体素热力场',
    shortLabel: 'GPU体素',
    computeKind: 'WebGPU',
    description: 'WebGPU 体素热传导、岩石固结与表面实例化计算管线',
    accentHex: '#a78bfa',
  },
  {
    id: 'playerPhysics',
    label: '角色重力与机动物理',
    shortLabel: '角色物理',
    computeKind: 'CPU',
    description: '探索者/第一人称/着陆步行重力、喷气推进与地表碰撞 (视角保持可用)',
    accentHex: '#38bdf8',
  },
  {
    id: 'debrisEntities',
    label: '碎石流星与实体牵引',
    shortLabel: '碎石实体',
    computeKind: 'CPU',
    description: '流星、钻地蠕虫、冲击波、弹道碎石碎片与牵引光束动力学',
    accentHex: '#fb923c',
  },
  {
    id: 'atmosphereClouds',
    label: '大气云层与天体公转',
    shortLabel: '大气天体',
    computeKind: 'CPU',
    description: '昼夜时间推进、卫星轨道公转与体积云团漂移模拟',
    accentHex: '#818cf8',
  },
];

export const SIM_SUBSYSTEM_IDS: readonly SimulationSubsystemId[] = SIM_SUBSYSTEM_META.map(
  (m) => m.id,
);

export function resolveSimSubsystems(
  partial?: Partial<SimulationSubsystemsConfig> | null,
): SimulationSubsystemsConfig {
  return {
    waterFluid: partial?.waterFluid ?? DEFAULT_SIM_SUBSYSTEMS.waterFluid,
    magmaFluid: partial?.magmaFluid ?? DEFAULT_SIM_SUBSYSTEMS.magmaFluid,
    steamFluid: partial?.steamFluid ?? DEFAULT_SIM_SUBSYSTEMS.steamFluid,
    fvmFlux: partial?.fvmFlux ?? DEFAULT_SIM_SUBSYSTEMS.fvmFlux,
    metabolismReaction:
      partial?.metabolismReaction ?? DEFAULT_SIM_SUBSYSTEMS.metabolismReaction,
    gpuVoxel: partial?.gpuVoxel ?? DEFAULT_SIM_SUBSYSTEMS.gpuVoxel,
    terrainStreaming: partial?.terrainStreaming ?? DEFAULT_SIM_SUBSYSTEMS.terrainStreaming,
    playerPhysics: partial?.playerPhysics ?? DEFAULT_SIM_SUBSYSTEMS.playerPhysics,
    debrisEntities: partial?.debrisEntities ?? DEFAULT_SIM_SUBSYSTEMS.debrisEntities,
    atmosphereClouds: partial?.atmosphereClouds ?? DEFAULT_SIM_SUBSYSTEMS.atmosphereClouds,
  };
}

export function countEnabledSubsystems(
  partial?: Partial<SimulationSubsystemsConfig> | null,
): { enabled: number; total: number } {
  const resolved = resolveSimSubsystems(partial);
  let enabled = 0;
  for (const id of SIM_SUBSYSTEM_IDS) {
    if (resolved[id]) enabled++;
  }
  return { enabled, total: SIM_SUBSYSTEM_IDS.length };
}

export interface SubsystemPerfEntry {
  id: SimulationSubsystemId;
  label: string;
  shortLabel: string;
  computeKind: 'CPU' | 'WebGPU' | 'CPU+GPU';
  enabled: boolean;
  active: boolean;
  currentMs: number;
  avgActiveMs: number;
  sharePct: number;
  workloadLabel: string;
}

export function buildDefaultSubsystemPerfEntries(): SubsystemPerfEntry[] {
  return SIM_SUBSYSTEM_META.map((m) => ({
    id: m.id,
    label: m.label,
    shortLabel: m.shortLabel,
    computeKind: m.computeKind,
    enabled: true,
    active: true,
    currentMs: 0,
    avgActiveMs: 0,
    sharePct: 0,
    workloadLabel: '-',
  }));
}

export interface PerfHistorySample {
  frameMs: number;
  gpuMs: number | null;
  cpuTickMs: number;
  simMs: number;
  meshMs: number;
  renderSubmitMs: number;
}

export interface PerformanceMetricsSnapshot {
  fps: number;
  fps1PercentLow: number;
  fpsInstant: number;
  frameTimeMs: number;
  cpuTickMs: number;
  simStepMs: number;
  meshBuildMs: number;
  renderSubmitMs: number;
  gpuTimeMs: number | null;
  gpuTimeLastMs: number | null;
  gpuTimeP95Ms: number | null;
  frameTimeP95Ms: number;
  drawCalls: number;
  renderPasses: number;
  triangles: number;
  points: number;
  lines: number;
  geometriesCount: number;
  texturesCount: number;
  renderTargetsCount: number;
  gpuMemoryBytes: number;
  jsHeapUsedMb: number | null;
  jsHeapLimitMb: number | null;
  pixelRatio: number;
  canvasWidth: number;
  canvasHeight: number;
  history: PerfHistorySample[];
  backendInfo: BackendDiagnosticInfo;
  subsystems: SubsystemPerfEntry[];
  totalActiveSimMs: number;
  estimatedSavedMs: number;
}

export function createDefaultBackendDiagnostic(): BackendDiagnosticInfo {
  return classifyBackendDiagnostic({
    isWebGPUBackend: true,
    navigatorGpuAvailable: true,
    gpuTimestampSupported: false,
    adapterLabel: '正在检测图形后端...',
  });
}

export function createDefaultPerfSnapshot(): PerformanceMetricsSnapshot {
  return {
    fps: 60,
    fps1PercentLow: 60,
    fpsInstant: 60,
    frameTimeMs: 16.6,
    cpuTickMs: 2.0,
    simStepMs: 0.4,
    meshBuildMs: 0.5,
    renderSubmitMs: 0.8,
    gpuTimeMs: null,
    gpuTimeLastMs: null,
    gpuTimeP95Ms: null,
    frameTimeP95Ms: 16.6,
    drawCalls: 0,
    renderPasses: 0,
    triangles: 0,
    points: 0,
    lines: 0,
    geometriesCount: 0,
    texturesCount: 0,
    renderTargetsCount: 0,
    gpuMemoryBytes: 0,
    jsHeapUsedMb: null,
    jsHeapLimitMb: null,
    pixelRatio: 1,
    canvasWidth: 1280,
    canvasHeight: 720,
    history: [],
    backendInfo: createDefaultBackendDiagnostic(),
    subsystems: buildDefaultSubsystemPerfEntries(),
    totalActiveSimMs: 0.9,
    estimatedSavedMs: 0,
  };
}

function computePercentile(values: readonly number[], p: number, roundMode: 'round' | 'ceil' = 'round'): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rawIdx = p * (sorted.length - 1);
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, roundMode === 'ceil' ? Math.ceil(rawIdx) : Math.round(rawIdx)),
  );
  return sorted[idx];
}

interface SubsystemRuntimeState {
  currentMs: number;
  avgActiveMs: number;
  enabled: boolean;
  active: boolean;
  workloadLabel: string;
}

export interface SubsystemFrameInput {
  timingsMs: Partial<Record<SimulationSubsystemId, number>>;
  enabled: SimulationSubsystemsConfig;
  active: Partial<Record<SimulationSubsystemId, boolean>>;
  workloadLabels?: Partial<Record<SimulationSubsystemId, string>>;
}

export class RollingPerfTracker {
  private readonly capacity: number;
  private readonly frameRing: PerfHistorySample[] = [];
  private head = 0;

  private fpsSmooth = 60;
  private fpsInstant = 60;
  private frameTimeSmooth = 16.6;
  private cpuTickSmooth = 0;
  private simStepSmooth = 0;
  private meshBuildSmooth = 0;
  private renderSubmitSmooth = 0;

  private gpuTimeSmooth: number | null = null;
  private gpuTimeLast: number | null = null;

  private readonly subsystemState: Record<SimulationSubsystemId, SubsystemRuntimeState> = {
    waterFluid: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    magmaFluid: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    steamFluid: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    fvmFlux: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    metabolismReaction: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    gpuVoxel: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    terrainStreaming: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    playerPhysics: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    debrisEntities: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
    atmosphereClouds: { currentMs: 0, avgActiveMs: 0, enabled: true, active: false, workloadLabel: '-' },
  };

  constructor(capacity = 60) {
    this.capacity = Math.max(8, capacity);
  }

  public reset(): void {
    this.frameRing.length = 0;
    this.head = 0;
    this.fpsSmooth = 60;
    this.fpsInstant = 60;
    this.frameTimeSmooth = 16.6;
    this.cpuTickSmooth = 0;
    this.simStepSmooth = 0;
    this.meshBuildSmooth = 0;
    this.renderSubmitSmooth = 0;
    this.gpuTimeSmooth = null;
    this.gpuTimeLast = null;
    for (const id of SIM_SUBSYSTEM_IDS) {
      this.subsystemState[id] = {
        currentMs: 0,
        avgActiveMs: 0,
        enabled: true,
        active: false,
        workloadLabel: '-',
      };
    }
  }

  public recordGpuTime(gpuMs: number): void {
    if (!Number.isFinite(gpuMs) || gpuMs < 0) return;
    // Clamp absurd outliers (> 5000ms after tab-hide resume)
    const clamped = Math.min(5000, gpuMs);
    this.gpuTimeLast = clamped;
    this.gpuTimeSmooth =
      this.gpuTimeSmooth === null ? clamped : this.gpuTimeSmooth * 0.85 + clamped * 0.15;
  }

  public recordSubsystemFrame(input: SubsystemFrameInput): void {
    for (const id of SIM_SUBSYSTEM_IDS) {
      const st = this.subsystemState[id];
      const isEnabled = Boolean(input.enabled[id]);
      const isActive = Boolean(input.active[id]);
      const rawMs = input.timingsMs[id] ?? 0;
      const safeMs = Number.isFinite(rawMs) && rawMs > 0 ? Math.min(500, rawMs) : 0;

      st.enabled = isEnabled;
      st.active = isActive;
      if (input.workloadLabels && input.workloadLabels[id] !== undefined) {
        st.workloadLabel = input.workloadLabels[id]!;
      }

      if (isActive) {
        st.currentMs = st.currentMs === 0 ? safeMs : st.currentMs * 0.82 + safeMs * 0.18;
        st.avgActiveMs = st.avgActiveMs === 0 ? safeMs : st.avgActiveMs * 0.85 + safeMs * 0.15;
      } else {
        st.currentMs = st.currentMs * 0.72;
        if (st.currentMs < 0.005) st.currentMs = 0;
      }
    }
  }

  public recordCpuFrame(input: {
    frameIntervalMs: number;
    cpuTickMs: number;
    simStepMs: number;
    meshBuildMs: number;
    renderSubmitMs: number;
  }): void {
    const safeFrameMs =
      Number.isFinite(input.frameIntervalMs) && input.frameIntervalMs > 0
        ? Math.min(1000, input.frameIntervalMs)
        : 16.6;
    const instFps = Math.min(1000, 1000 / Math.max(0.5, safeFrameMs));

    this.fpsInstant = instFps;
    this.fpsSmooth = this.fpsSmooth * 0.88 + instFps * 0.12;
    this.frameTimeSmooth = this.frameTimeSmooth * 0.88 + safeFrameMs * 0.12;
    this.cpuTickSmooth = this.cpuTickSmooth * 0.85 + Math.max(0, input.cpuTickMs) * 0.15;
    this.simStepSmooth = this.simStepSmooth * 0.85 + Math.max(0, input.simStepMs) * 0.15;
    this.meshBuildSmooth = this.meshBuildSmooth * 0.85 + Math.max(0, input.meshBuildMs) * 0.15;
    this.renderSubmitSmooth =
      this.renderSubmitSmooth * 0.85 + Math.max(0, input.renderSubmitMs) * 0.15;

    const sample: PerfHistorySample = {
      frameMs: Number(safeFrameMs.toFixed(2)),
      gpuMs: this.gpuTimeLast !== null ? Number(this.gpuTimeLast.toFixed(2)) : null,
      cpuTickMs: Number(Math.max(0, input.cpuTickMs).toFixed(2)),
      simMs: Number(Math.max(0, input.simStepMs).toFixed(2)),
      meshMs: Number(Math.max(0, input.meshBuildMs).toFixed(2)),
      renderSubmitMs: Number(Math.max(0, input.renderSubmitMs).toFixed(2)),
    };

    if (this.frameRing.length < this.capacity) {
      this.frameRing.push(sample);
    } else {
      this.frameRing[this.head] = sample;
      this.head = (this.head + 1) % this.capacity;
    }
  }

  public getOrderedHistory(): PerfHistorySample[] {
    if (this.frameRing.length < this.capacity) {
      return this.frameRing.slice();
    }
    const out: PerfHistorySample[] = new Array(this.capacity);
    for (let i = 0; i < this.capacity; i++) {
      out[i] = this.frameRing[(this.head + i) % this.capacity];
    }
    return out;
  }

  public buildSnapshot(meta: {
    backendInfo: BackendDiagnosticInfo;
    drawCalls: number;
    renderPasses: number;
    triangles: number;
    points: number;
    lines: number;
    geometriesCount: number;
    texturesCount: number;
    renderTargetsCount: number;
    gpuMemoryBytes: number;
    jsHeapUsedMb: number | null;
    jsHeapLimitMb: number | null;
    pixelRatio: number;
    canvasWidth: number;
    canvasHeight: number;
  }): PerformanceMetricsSnapshot {
    const history = this.getOrderedHistory();
    const frameTimes: number[] = [];
    const gpuTimes: number[] = [];
    for (let i = 0; i < history.length; i++) {
      frameTimes.push(history[i].frameMs);
      const g = history[i].gpuMs;
      if (g !== null) gpuTimes.push(g);
    }

    const frameTimeP95Ms =
      frameTimes.length > 0 ? computePercentile(frameTimes, 0.95, 'ceil') : this.frameTimeSmooth;
    const worstFrameMs =
      frameTimes.length > 0 ? computePercentile(frameTimes, 0.99, 'ceil') : this.frameTimeSmooth;
    const fpsAvg = Math.round(this.fpsSmooth);
    const fps1PercentLow = Math.min(
      fpsAvg,
      Math.max(1, Math.round(1000 / Math.max(0.5, worstFrameMs))),
    );
    const gpuTimeP95Ms =
      gpuTimes.length > 0 ? Number(computePercentile(gpuTimes, 0.95, 'ceil').toFixed(2)) : null;

    let totalActiveSimMsRaw = 0;
    let totalBenchmarkSimMsRaw = 0;
    let estimatedSavedMsRaw = 0;
    for (const id of SIM_SUBSYSTEM_IDS) {
      const st = this.subsystemState[id];
      totalActiveSimMsRaw += st.currentMs;
      totalBenchmarkSimMsRaw += st.avgActiveMs;
      if (!st.enabled) {
        estimatedSavedMsRaw += st.avgActiveMs;
      }
    }

    const shareDenom = Math.max(
      0.01,
      totalActiveSimMsRaw > 0.01 ? totalActiveSimMsRaw : totalBenchmarkSimMsRaw,
      this.cpuTickSmooth,
    );

    const subsystems: SubsystemPerfEntry[] = SIM_SUBSYSTEM_META.map((m) => {
      const st = this.subsystemState[m.id];
      const numerator = st.active ? st.currentMs : st.enabled ? st.currentMs : st.avgActiveMs;
      const sharePct = Math.min(100, Math.round((numerator / shareDenom) * 1000) / 10);
      return {
        id: m.id,
        label: m.label,
        shortLabel: m.shortLabel,
        computeKind: m.computeKind,
        enabled: st.enabled,
        active: st.active,
        currentMs: Number(st.currentMs.toFixed(2)),
        avgActiveMs: Number(st.avgActiveMs.toFixed(2)),
        sharePct,
        workloadLabel: st.workloadLabel,
      };
    });

    return {
      fps: fpsAvg,
      fps1PercentLow,
      fpsInstant: Math.round(this.fpsInstant),
      frameTimeMs: Number(this.frameTimeSmooth.toFixed(1)),
      cpuTickMs: Number(this.cpuTickSmooth.toFixed(2)),
      simStepMs: Number(this.simStepSmooth.toFixed(2)),
      meshBuildMs: Number(this.meshBuildSmooth.toFixed(2)),
      renderSubmitMs: Number(this.renderSubmitSmooth.toFixed(2)),
      gpuTimeMs: this.gpuTimeSmooth !== null ? Number(this.gpuTimeSmooth.toFixed(2)) : null,
      gpuTimeLastMs: this.gpuTimeLast !== null ? Number(this.gpuTimeLast.toFixed(2)) : null,
      gpuTimeP95Ms,
      frameTimeP95Ms: Number(frameTimeP95Ms.toFixed(1)),
      drawCalls: meta.drawCalls,
      renderPasses: meta.renderPasses,
      triangles: meta.triangles,
      points: meta.points,
      lines: meta.lines,
      geometriesCount: meta.geometriesCount,
      texturesCount: meta.texturesCount,
      renderTargetsCount: meta.renderTargetsCount,
      gpuMemoryBytes: meta.gpuMemoryBytes,
      jsHeapUsedMb: meta.jsHeapUsedMb,
      jsHeapLimitMb: meta.jsHeapLimitMb,
      pixelRatio: meta.pixelRatio,
      canvasWidth: meta.canvasWidth,
      canvasHeight: meta.canvasHeight,
      history,
      backendInfo: meta.backendInfo,
      subsystems,
      totalActiveSimMs: Number(totalActiveSimMsRaw.toFixed(2)),
      estimatedSavedMs: Number(estimatedSavedMsRaw.toFixed(2)),
    };
  }
}
