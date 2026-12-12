import {
  BackendDiagnosticInfo,
  createDefaultBackendDiagnostic,
  createDefaultPerfSnapshot,
  PerformanceMetricsSnapshot,
  resolveSimSubsystems,
  SIM_SUBSYSTEM_META,
  SimulationSubsystemId,
  SimulationSubsystemsConfig,
  SubsystemPerfEntry,
} from './perfMonitor';
import { DEFAULT_SEED_CONFIG, PlanetSeedConfig } from './voxelPlanet';
import type { SandboxConfig, SandboxTelemetry } from './webgpuScene';

export type ArchitectureViewMode = 'computer' | 'mechanical' | 'heatmap';

export type ArchNodeId =
  | 'title_bootstrap'
  | 'voxel_sdf_kernel'
  | 'isosurface_renderer'
  | 'sph_multiphase_fluid'
  | 'eulerian_fvm_hypergraph'
  | 'gravity_camera_locomotion'
  | 'atmosphere_thermal_cosmos'
  | 'persistence_director_perf';

export type ArchSeverity = 'nominal' | 'warm' | 'bottleneck' | 'critical';

export interface ArchMemorySlab {
  id: string;
  label: string;
  typedArray: string;
  bytes: number;
  pct: number;
  accentHex: string;
  note: string;
}

export interface ArchBooleanRegister {
  id: string;
  symbol: string;
  label: string;
  bit: 0 | 1;
  detail: string;
  linkedSubsystem?: SimulationSubsystemId;
}

export interface ArchLogicGate {
  id: string;
  gateType: 'MUX' | 'AND' | 'BRANCH' | 'PIPELINE';
  label: string;
  conditionExpr: string;
  activeBranch: string;
  inactiveBranch: string;
  evaluatesTrue: boolean;
  impactNote: string;
}

export interface ArchMechanicalSpec {
  mechanismKind: 'escapement' | 'gear' | 'flywheel' | 'pump' | 'regulator' | 'valve';
  mechanismLabel: string;
  gearTeeth: number;
  gearRatio: number;
  rpm: number;
  engaged: boolean;
  loadRatio: number;
  flowMetricLabel: string;
}

export interface ArchModuleSnapshot {
  id: ArchNodeId;
  order: number;
  title: string;
  subtitle: string;
  layerTag: string;
  sourceFiles: readonly string[];
  techStack: readonly string[];
  dataStructures: readonly string[];
  architectureSummary: string;
  simulationRole: string;
  /** Normalized 0..100 stage coordinates on interactive schematic canvas */
  xPct: number;
  yPct: number;
  accentHex: string;
  linkedSubsystems: readonly SimulationSubsystemId[];
  computeDomain: 'CPU' | 'WebGPU' | 'CPU+GPU' | 'UI/IO';
  active: boolean;
  enabledRatio: number;
  avgActiveMs: number;
  currentMs: number;
  sharePct: number;
  estimatedMemoryBytes: number;
  workloadLabel: string;
  severity: ArchSeverity;
  mechanical: ArchMechanicalSpec;
  optimizationLevers: readonly string[];
  bottleneckReason: string | null;
}

export interface ArchEdgeSnapshot {
  id: string;
  from: ArchNodeId;
  to: ArchNodeId;
  label: string;
  signalKind: 'data' | 'control' | 'thermal_flux' | 'render';
  payloadType: string;
  active: boolean;
  throughputScore: number;
  severity: ArchSeverity;
}

export interface ArchOptimizationAdvisory {
  id: string;
  severity: ArchSeverity;
  targetNodeId: ArchNodeId;
  title: string;
  diagnosis: string;
  actionHint: string;
  toggleSubsystemId?: SimulationSubsystemId;
  toggleLabel?: string;
}

export interface ArchitectureSnapshotInput {
  runtimePhase: 'title' | 'playing';
  seedConfig?: PlanetSeedConfig;
  sandboxConfig?: Partial<SandboxConfig>;
  telemetry?: Partial<SandboxTelemetry>;
  perfSnapshot?: PerformanceMetricsSnapshot;
  backendInfo?: BackendDiagnosticInfo;
}

export interface ArchitectureSnapshot {
  runtimePhase: 'title' | 'playing';
  fps: number;
  frameTimeMs: number;
  cpuTickMs: number;
  simStepMs: number;
  meshBuildMs: number;
  renderSubmitMs: number;
  gpuTimeMs: number | null;
  simPaused: boolean;
  backend: 'WebGPU' | 'WebGL2';
  backendInfo: BackendDiagnosticInfo;
  terrainPipelineLabel: string;
  fluidPipelineLabel: string;
  voxelRadius: number;
  planetRadius: number;
  activeChunks: number;
  terrainVertices: number;
  waterParticles: number;
  magmaParticles: number;
  steamParticles: number;
  enabledSubsystems: number;
  totalSubsystems: number;
  subsystemsConfig: SimulationSubsystemsConfig;
  totalEstimatedMemoryBytes: number;
  jsHeapUsedMb: number | null;
  jsHeapLimitMb: number | null;
  gpuMemoryBytes: number;
  flywheelRpm: number;
  memorySlabs: readonly ArchMemorySlab[];
  booleanRegisters: readonly ArchBooleanRegister[];
  logicGates: readonly ArchLogicGate[];
  nodes: readonly ArchModuleSnapshot[];
  edges: readonly ArchEdgeSnapshot[];
  advisories: readonly ArchOptimizationAdvisory[];
  hottestNodeId: ArchNodeId;
}

interface ArchModuleStaticDef {
  id: ArchNodeId;
  order: number;
  title: string;
  subtitle: string;
  layerTag: string;
  sourceFiles: readonly string[];
  techStack: readonly string[];
  dataStructures: readonly string[];
  architectureSummary: string;
  simulationRole: string;
  xPct: number;
  yPct: number;
  accentHex: string;
  linkedSubsystems: readonly SimulationSubsystemId[];
  computeDomain: 'CPU' | 'WebGPU' | 'CPU+GPU' | 'UI/IO';
  mechanismKind: ArchMechanicalSpec['mechanismKind'];
  mechanismLabel: string;
  gearTeeth: number;
  gearRatio: number;
  optimizationLevers: readonly string[];
}

export const ARCH_MODULE_DEFS: readonly ArchModuleStaticDef[] = [
  {
    id: 'title_bootstrap',
    order: 1,
    title: '种子引导与UI状态层',
    subtitle: 'Title Bootstrap & React HUD',
    layerTag: 'APP / SEED',
    sourceFiles: ['src/App.tsx', 'src/engine/seedTiles.ts', 'src/components/TitleOverlay.tsx'],
    techStack: ['React 19', 'TypeScript', 'Tailwind CSS v4', 'Canvas 2D Preview'],
    dataStructures: ['PlanetSeedConfig', 'SandboxConfig', 'PlanetTileItem[]', 'URLSearchParams'],
    architectureSummary:
      '控制 Title 与 Playing 双阶段生命周期：标题页严守零 WebGPU 实例化开销，仅通过纯数学采样与 Canvas 2D 预览星球；进入世界后通过 configRef 与节流回调双向同步工作区状态。',
    simulationRole:
      '将种子参数（半径、体素细分、地形崎岖度、液态水填充度、天然岩拱与陨坑）编译为引擎初始化管线输入，并在运行期热分发子系统独立开关。',
    xPct: 14,
    yPct: 22,
    accentHex: '#38bdf8',
    linkedSubsystems: [],
    computeDomain: 'UI/IO',
    mechanismKind: 'escapement',
    mechanismLabel: '脉冲擒纵器与参数输入盘',
    gearTeeth: 12,
    gearRatio: 0.4,
    optimizationLevers: [
      '标题页保持零 3D 上下文创建（shouldBootTitle3DEngine=false），避免启动首帧卡顿。',
      '非活跃面板按需挂载，高频遥测采用 150ms UI 节流避免 React 全树重绘。',
    ],
  },
  {
    id: 'voxel_sdf_kernel',
    order: 2,
    title: '稀疏体素 SDF 内核',
    subtitle: 'VoxelPlanet & SVO Chunk Arena',
    layerTag: 'DATA / SDF',
    sourceFiles: ['src/engine/voxelPlanet.ts'],
    techStack: ['TypedArrays', '3D Simplex/fBm', 'Sparse 16³ Chunks', 'Double-Buffered History'],
    dataStructures: [
      'Float32Array (density SDF)',
      'Uint8Array (materialId)',
      'Float32Array (tempK / moisture)',
      'Map<ChunkKey, Chunk16>',
    ],
    architectureSummary:
      '整个星球的地壳并非传统静态高度图，而是按 16³（含 1 体素边界缓冲 18³）分块存储的三维有符号距离场（SDF）与离散物质 ID 矩阵，支持任意穿洞、天然岩拱与地下洞穴。',
    simulationRole:
      '提供球面体素采样、实时笔刷雕刻（增材/减材/平滑/注水/岩浆）、环行缓冲区撤销/重做，并将脏分块标记录入流式构网队列。',
    xPct: 38,
    yPct: 22,
    accentHex: '#f59e0b',
    linkedSubsystems: ['terrainStreaming'],
    computeDomain: 'CPU',
    mechanismKind: 'gear',
    mechanismLabel: '高精度分度主齿轮组',
    gearTeeth: 24,
    gearRatio: 1.0,
    optimizationLevers: [
      '适当降低种子体素分辨率 (RES) 或缩小 horizonStreamBudget，可成倍减少 18³ 脏分块重算压力。',
      '笔刷编辑仅标记受影响分块 dirty，避免全星体体素重新遍历。',
    ],
  },
  {
    id: 'isosurface_renderer',
    order: 3,
    title: '等值面构网与双后端渲染',
    subtitle: 'WebGPU TSL / WebGL2 Fallback',
    layerTag: 'GPU / MESH',
    sourceFiles: [
      'src/engine/webgpuScene.ts',
      'src/engine/renderStyle.ts',
      'src/engine/gpuVoxelPipeline.ts',
    ],
    techStack: ['Three.js r170+', 'WebGPU Compute / TSL', 'WebGL2 Fallback', 'LOD 0-2 Streaming'],
    dataStructures: [
      'BufferGeometry (Pos/Norm/MatAttr)',
      'StorageBuffer (WGSL GPU Voxel)',
      'LOD Queue [LOD0, LOD1, LOD2]',
    ],
    architectureSummary:
      '支持 Marching Cubes、Surface Nets、Marching Tetrahedra 平滑等值面与 Raymarch DDA / Greedy Cubes 方块算法；优先在 WebGPU + WGSL 节点材质下执行，不可用时自动降级到 WebGL2。',
    simulationRole:
      '每帧从地形流式队列抽取有限分块预算进行三角化，与 GPU 体素热力场、SSFR/Metaball 流体表面、体积大气和动态阴影合成为最终像素。',
    xPct: 64,
    yPct: 22,
    accentHex: '#a78bfa',
    linkedSubsystems: ['gpuVoxel', 'terrainStreaming'],
    computeDomain: 'WebGPU',
    mechanismKind: 'flywheel',
    mechanismLabel: '主循环同步飞轮与渲染曲轴',
    gearTeeth: 32,
    gearRatio: 1.35,
    optimizationLevers: [
      '若检测到 WebGL2 降级或软件光栅器，切换为“性能/均衡”画质或关闭体积阴影可立刻恢复帧率。',
      'Surface Nets / Blocky Instanced 模式在同等体素下比 Marching Tetrahedra 产生更少三角面。',
    ],
  },
  {
    id: 'sph_multiphase_fluid',
    order: 4,
    title: '多相 SPH 流体泵站',
    subtitle: 'Water / Magma / Steam Solver',
    layerTag: 'SIM / SPH',
    sourceFiles: ['src/engine/fluidSim.ts', 'src/engine/gpuMultiphaseFluid.ts'],
    techStack: ['PBF/SPH Kernel', 'WebGPU Compute Shader', 'Clausius-Clapeyron Phase Change'],
    dataStructures: [
      'Float32Array posXYZ (SoA)',
      'Float32Array velXYZ & pressure',
      'Uint8Array phase (Water/Magma/Steam)',
      'Spatial Hash Grid',
    ],
    architectureSummary:
      '使用结构数组（SoA）连续内存布局管理数千个流体粒子，在球面径向重力场下求解不可压缩压力投影、粘滞力与固液热交换。',
    simulationRole:
      '水体受热闪蒸为浮力蒸汽、高空遇冷凝结回落；岩浆与水接触触发淬火玄武岩固结与高压蒸汽爆破，持续侵蚀重塑地表体素。',
    xPct: 26,
    yPct: 54,
    accentHex: '#22d3ee',
    linkedSubsystems: ['waterFluid', 'magmaFluid', 'steamFluid'],
    computeDomain: 'CPU+GPU',
    mechanismKind: 'pump',
    mechanismLabel: '三缸多相液压柱塞泵',
    gearTeeth: 18,
    gearRatio: 1.8,
    optimizationLevers: [
      '在性能紧张时可独立关闭“蒸汽升腾”或“岩浆熔融”离合器，水体与地形仍可保持完整交互。',
      '开启 WebGPU 多相计算管线可将 O(N) 空间哈希与邻域检索卸载到 GPU。',
    ],
  },
  {
    id: 'eulerian_fvm_hypergraph',
    order: 5,
    title: '欧拉 FVM 通量与代谢超图',
    subtitle: 'Finite Volume Flux & Reaction Core',
    layerTag: 'SIM / FVM',
    sourceFiles: ['src/engine/metabolismSim.ts', 'src/engine/gpuFvmSolver.ts'],
    techStack: ['3D Finite Volume Method', 'Arrhenius Hypergraph', 'Upwind Advection', 'GPU Ping-Pong'],
    dataStructures: [
      'FvmGrid Float32Array[N³] (T_K, H₂O, SiO₂, H⁺)',
      'FaceFluxBuffers (Fx, Fy, Fz)',
      'HypergraphReactionEdges',
    ],
    architectureSummary:
      '游戏标题《Metabolism》的核心算法引擎：在三维控制体积网格上联立求解菲克扩散、迎风对流与傅里叶热导，并与超图化学反应网络和原生细胞（Protocell）能量代谢耦合。',
    simulationRole:
      '在微观体素与宏观球壳之间建立双向通道（PIC/FVM Coupling），驱动地质矿化、酸碱热液喷口演化及视觉通道实时着色。',
    xPct: 52,
    yPct: 54,
    accentHex: '#10b981',
    linkedSubsystems: ['fvmFlux', 'metabolismReaction'],
    computeDomain: 'CPU+GPU',
    mechanismKind: 'regulator',
    mechanismLabel: '行星代谢反应釜与调速节流阀',
    gearTeeth: 20,
    gearRatio: 0.9,
    optimizationLevers: [
      '将 FVM 求解与代谢反应分拆为子开关：仅观察地形流场时可关闭超图反应，保留纯热/流体通量。',
      '减少 FVM 矢量箭头与体素块实时可视化覆层可显著节省透明 Draw Calls。',
    ],
  },
  {
    id: 'gravity_camera_locomotion',
    order: 6,
    title: '牛顿重力、角色与8视角相机',
    subtitle: 'Spherical Kinematics & Raycast Tools',
    layerTag: 'CTRL / CAM',
    sourceFiles: ['src/engine/cameraMath.ts', 'src/engine/locomotion.ts', 'src/engine/toolRegistry.ts'],
    techStack: ['Quaternion Tangent Frame', 'Compound Eye Atlas', 'DDA Voxel Raycast'],
    dataStructures: [
      'Vec3 Radial Gravity Frame',
      'CameraState (8 Modes)',
      'RingBuffer<VoxelDelta> (Undo 64)',
    ],
    architectureSummary:
      '在任意曲率球面上实时构建切平面四元数坐标系，驱动步行/喷气背包/自由6DoF飞行、无限尺度缩放（10⁻⁷× 至 10⁶×）及包含真实多微视点“生物复眼”在内的 8 种相机模式。',
    simulationRole:
      '响应鼠标/触屏/陀螺仪输入执行体素射线拾取、表面法向倾角/倾向测绘与地形工具施放，保证即使物理冻结时视角仍丝滑响应。',
    xPct: 78,
    yPct: 54,
    accentHex: '#0ea5e9',
    linkedSubsystems: ['playerPhysics', 'debrisEntities'],
    computeDomain: 'CPU',
    mechanismKind: 'gear',
    mechanismLabel: '万向差速齿轮与陀螺稳定仪',
    gearTeeth: 16,
    gearRatio: 1.5,
    optimizationLevers: [
      '生物复眼（Compound Eye）会渲染多小眼离屏阵列，帧率吃紧时建议切换回探索/轨道视角。',
      '流星碎片与蠕虫实体过多时可单独关闭碎石实体子系统。',
    ],
  },
  {
    id: 'atmosphere_thermal_cosmos',
    order: 7,
    title: '大气热力学与天体轨道',
    subtitle: 'Atmosphere, Clouds & Celestial Body',
    layerTag: 'ENV / COSMOS',
    sourceFiles: ['src/engine/webgpuScene.ts', 'src/components/AtmosphereThermalPanel.tsx'],
    techStack: ['Rayleigh/Mie Scattering', 'Stefan-Boltzmann Cooling', 'Orbital Mechanics'],
    dataStructures: [
      'AtmosphereConfig',
      'ThermalConfig',
      'CloudLayerBuffers',
      'MoonOrbitState',
    ],
    architectureSummary:
      '计算太阳方位入射辐射、海拔气压递减（对流层/平流层/热层）、三层体积云漂移与卫星潮汐轨道，将天体尺度热平衡连续注入地表体素与 FVM 边界条件。',
    simulationRole:
      '调节昼夜交替、局部温度/湿度/风速遥测，并为水面蒸发与高空蒸汽凝结提供顶层环境边界场。',
    xPct: 38,
    yPct: 82,
    accentHex: '#818cf8',
    linkedSubsystems: ['atmosphereClouds'],
    computeDomain: 'CPU',
    mechanismKind: 'valve',
    mechanismLabel: '大气气压溢流阀与天体日晷轮',
    gearTeeth: 14,
    gearRatio: 0.55,
    optimizationLevers: [
      '关闭云层与天体公转更新（atmosphereClouds）可释放 CPU 云团积分并保持静态清晰光照。',
    ],
  },
  {
    id: 'persistence_director_perf',
    order: 8,
    title: '遥测、持久化与导演录制',
    subtitle: 'RollingPerf, IndexedDB & Director',
    layerTag: 'SYS / IO',
    sourceFiles: [
      'src/engine/perfMonitor.ts',
      'src/engine/persistence.ts',
      'src/components/DirectorCinemaStudio.tsx',
    ],
    techStack: ['Rolling RingBuffer', 'IndexedDB Binary Store', 'WebCodecs VideoEncoder', 'PWA SW'],
    dataStructures: [
      'PerformanceMetricsSnapshot (60f)',
      'PlanetSaveSlot (Binary SDF)',
      'DirectorTimelineProject',
    ],
    architectureSummary:
      '以 60 帧环形缓冲区聚合 FPS / 1% Low / P95 / 子系统毫秒耗时与渲染器内存；协调 IndexedDB 二进制星球存档、跨标签页接力以及最高 6K/165fps 的导演级离线渲染。',
    simulationRole:
      '作为引擎中枢“黑匣子”与诊断总线，实时向本自举架构模型和性能诊断台供给底层指标与硬件降级告警。',
    xPct: 68,
    yPct: 82,
    accentHex: '#34d399',
    linkedSubsystems: [],
    computeDomain: 'UI/IO',
    mechanismKind: 'escapement',
    mechanismLabel: '高精度遥测记录仪与压力表盘',
    gearTeeth: 10,
    gearRatio: 1.0,
    optimizationLevers: [
      '利用 P95 帧耗时与子系统占比热点图定位单帧毛刺，逐项开关子系统实现 A/B 帧率对比。',
      '使用 WebCodecs 硬件加速 (AV1/VP9) 导出导演视频，避免浏览器主线程软编码阻塞。',
    ],
  },
];

interface ArchEdgeStaticDef {
  id: string;
  from: ArchNodeId;
  to: ArchNodeId;
  label: string;
  signalKind: ArchEdgeSnapshot['signalKind'];
  payloadType: string;
}

export const ARCH_EDGE_DEFS: readonly ArchEdgeStaticDef[] = [
  {
    id: 'seed_to_sdf',
    from: 'title_bootstrap',
    to: 'voxel_sdf_kernel',
    label: '种子参数 & 笔刷指令',
    signalKind: 'control',
    payloadType: 'PlanetSeedConfig / BrushOp',
  },
  {
    id: 'sdf_to_mesh',
    from: 'voxel_sdf_kernel',
    to: 'isosurface_renderer',
    label: '脏分块 18³ SDF/Mat',
    signalKind: 'render',
    payloadType: 'Float32Array + Uint8Array',
  },
  {
    id: 'sdf_to_fluid',
    from: 'voxel_sdf_kernel',
    to: 'sph_multiphase_fluid',
    label: '地表距离场碰撞 & 侵蚀',
    signalKind: 'data',
    payloadType: 'SDF Gradient + Material',
  },
  {
    id: 'fluid_to_fvm',
    from: 'sph_multiphase_fluid',
    to: 'eulerian_fvm_hypergraph',
    label: 'PIC/FVM 相变与质量通量',
    signalKind: 'thermal_flux',
    payloadType: 'H₂O / Magma / Heat Source',
  },
  {
    id: 'fvm_to_mesh',
    from: 'eulerian_fvm_hypergraph',
    to: 'isosurface_renderer',
    label: '热力/矿化着色场',
    signalKind: 'render',
    payloadType: 'StorageTexture / ShaderAttr',
  },
  {
    id: 'fvm_to_sdf',
    from: 'eulerian_fvm_hypergraph',
    to: 'voxel_sdf_kernel',
    label: '岩石固结 & 生态矿化反馈',
    signalKind: 'thermal_flux',
    payloadType: 'VoxelMaterialDelta',
  },
  {
    id: 'player_to_sdf',
    from: 'gravity_camera_locomotion',
    to: 'voxel_sdf_kernel',
    label: '射线检测 & 地形雕刻写入',
    signalKind: 'control',
    payloadType: 'RayHit + UndoDelta',
  },
  {
    id: 'player_to_mesh',
    from: 'gravity_camera_locomotion',
    to: 'isosurface_renderer',
    label: '视图矩阵 & 8视角相机',
    signalKind: 'render',
    payloadType: 'Mat4 + Frustum / EyeAtlas',
  },
  {
    id: 'cosmos_to_fvm',
    from: 'atmosphere_thermal_cosmos',
    to: 'eulerian_fvm_hypergraph',
    label: '日照辐射 & 大气边界温度',
    signalKind: 'thermal_flux',
    payloadType: 'Insolation W/m² + P_atm',
  },
  {
    id: 'cosmos_to_fluid',
    from: 'atmosphere_thermal_cosmos',
    to: 'sph_multiphase_fluid',
    label: '风场拖拽 & 高空凝结降水',
    signalKind: 'thermal_flux',
    payloadType: 'WindVec3 + TempK',
  },
  {
    id: 'mesh_to_perf',
    from: 'isosurface_renderer',
    to: 'persistence_director_perf',
    label: 'DrawCalls / GPU 计时帧',
    signalKind: 'data',
    payloadType: 'PerfHistorySample',
  },
  {
    id: 'perf_to_bootstrap',
    from: 'persistence_director_perf',
    to: 'title_bootstrap',
    label: '遥测快照 & 架构自举反馈',
    signalKind: 'control',
    payloadType: 'SandboxTelemetry',
  },
];

export function formatBytesCompact(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function severityRank(s: ArchSeverity): number {
  switch (s) {
    case 'critical':
      return 3;
    case 'bottleneck':
      return 2;
    case 'warm':
      return 1;
    default:
      return 0;
  }
}

function maxSeverity(a: ArchSeverity, b: ArchSeverity): ArchSeverity {
  return severityRank(a) >= severityRank(b) ? a : b;
}

function findSubsystemEntry(
  entries: readonly SubsystemPerfEntry[],
  id: SimulationSubsystemId,
): SubsystemPerfEntry | undefined {
  return entries.find((e) => e.id === id);
}

function describeRenderPipeline(cfg?: Partial<SandboxConfig>): string {
  const mode = cfg?.terrainRenderMode ?? 'smooth';
  if (mode === 'blocky') {
    const alg = cfg?.blockyRenderAlgorithm ?? 'raymarch_dda';
    return `方块体素 (${alg})`;
  }
  const alg = cfg?.smoothMeshAlgorithm ?? 'marching_cubes';
  return `平滑等值面 (${alg})`;
}

function describeFluidPipeline(cfg?: Partial<SandboxConfig>, gpuFluidActive?: boolean): string {
  const style = cfg?.fluidRenderStyle ?? 'ssfr_smooth';
  const compute = gpuFluidActive || cfg?.gpuMultiphaseFluidEnabled !== false ? 'WebGPU/混合' : 'CPU';
  return `${compute} · ${style}`;
}

export function buildSelfArchitectureSnapshot(
  input: ArchitectureSnapshotInput,
): ArchitectureSnapshot {
  const runtimePhase = input.runtimePhase;
  const seed = input.seedConfig ?? DEFAULT_SEED_CONFIG;
  const cfg = input.sandboxConfig;
  const tele = input.telemetry;
  const perf = input.perfSnapshot ?? tele?.perf ?? createDefaultPerfSnapshot();
  const backendInfo =
    input.backendInfo ?? tele?.backendInfo ?? perf.backendInfo ?? createDefaultBackendDiagnostic();

  const subsystemsConfig = resolveSimSubsystems(cfg?.simSubsystems);
  const simPaused = Boolean(cfg?.simPaused);
  const voxelRadius = Math.max(8, tele?.voxelRadius ?? seed.voxelRadius ?? DEFAULT_SEED_CONFIG.voxelRadius);
  const planetRadius = Math.max(4, tele?.planetRadius ?? seed.radius ?? DEFAULT_SEED_CONFIG.radius);

  // Active chunk estimation preserves Title-screen zero-3D rule while mirroring real engine sizing
  const estimatedShellChunks = Math.min(
    4096,
    Math.max(48, Math.round(4 * Math.PI * Math.pow(Math.min(voxelRadius, 128) / 16, 2) * 2.4)),
  );
  const activeChunks =
    runtimePhase === 'playing' && (tele?.activeChunks ?? 0) > 0
      ? tele!.activeChunks!
      : estimatedShellChunks;

  const terrainVertices =
    runtimePhase === 'playing' && (tele?.terrainVertices ?? 0) > 0
      ? tele!.terrainVertices!
      : activeChunks * 420;

  const waterParticles =
    runtimePhase === 'playing' && tele?.waterParticles !== undefined
      ? tele.waterParticles
      : Math.round(Math.max(0, seed.waterFill ?? 0.65) * 900);
  const magmaParticles =
    runtimePhase === 'playing' && tele?.magmaParticles !== undefined
      ? tele.magmaParticles
      : Math.round(Math.min(3.5, Math.max(0.2, seed.ridgeAmp ?? 2.25)) * 60);
  const steamParticles =
    runtimePhase === 'playing' && tele?.steamParticles !== undefined
      ? tele.steamParticles
      : Math.round((seed.waterFill ?? 0.65) * 90);

  const fps = runtimePhase === 'playing' ? Math.max(1, perf.fps || tele?.fps || 60) : 60;
  const frameTimeMs =
    runtimePhase === 'playing'
      ? Math.max(0.5, perf.frameTimeMs || tele?.frameTimeMs || 16.6)
      : 16.6;

  // Exact typed-array byte math for self-bootstrapping memory inspection
  const paddedChunkCells = 18 * 18 * 18; // 5832 cells per sparse 16³ chunk with 1-cell border
  const sdfDensityBytes = activeChunks * paddedChunkCells * 4; // Float32Array
  const voxelMatBytes = activeChunks * paddedChunkCells * 1; // Uint8Array
  const voxelThermoBytes = activeChunks * paddedChunkCells * 8; // temp + moisture Float32Arrays
  const sdfTotalBytes = sdfDensityBytes + voxelMatBytes + voxelThermoBytes;

  const meshBytes = terrainVertices * 44; // pos(12) + norm(12) + attr/color(16) + indices(~4)
  const totalParticles = Math.max(512, waterParticles + magmaParticles + steamParticles);
  const fluidCapacity = Math.ceil(totalParticles / 512) * 512;
  const fluidBytes = fluidCapacity * 56; // SoA Float32 position/vel/force/pressure/temp + phase
  const fvmCells = 16 * 16 * 16; // 4096 Eulerian control volumes
  const fvmBytes = fvmCells * 10 * 4; // 10 Float32 scalar + face-flux channels
  const gpuFallbackEstimateBytes = activeChunks * 8192 + 12 * 1024 * 1024;
  const gpuMemoryBytes =
    runtimePhase === 'playing' && perf.gpuMemoryBytes > 0
      ? perf.gpuMemoryBytes
      : gpuFallbackEstimateBytes;
  const totalEstimatedMemoryBytes = sdfTotalBytes + meshBytes + fluidBytes + fvmBytes + gpuMemoryBytes;

  const rawSlabs = [
    {
      id: 'sdf_chunks',
      label: '稀疏体素 SDF + 物质场',
      typedArray: 'Float32Array + Uint8Array',
      bytes: sdfTotalBytes,
      accentHex: '#f59e0b',
      note: `${activeChunks} 分块 × 18³ 缓冲体素 (密度4B+物质1B+热湿8B)`,
    },
    {
      id: 'gpu_buffers',
      label: 'GPU 纹理 / 渲染目标 VRAM',
      typedArray: 'WebGPU Texture / RenderTarget',
      bytes: gpuMemoryBytes,
      accentHex: '#a78bfa',
      note: `后端 ${backendInfo.backend} · 几何体 ${perf.geometriesCount || 18} / 纹理 ${perf.texturesCount || 8}`,
    },
    {
      id: 'mesh_vbo',
      label: '等值面三角网格 VBO/IBO',
      typedArray: 'BufferGeometry Float32 + Uint32',
      bytes: meshBytes,
      accentHex: '#38bdf8',
      note: `${terrainVertices.toLocaleString()} 顶点 × 44 B`,
    },
    {
      id: 'sph_soa',
      label: '多相 SPH 流体 SoA 数组',
      typedArray: 'Float32Array SoA + Uint8 phase',
      bytes: fluidBytes,
      accentHex: '#22d3ee',
      note: `${waterParticles + magmaParticles + steamParticles} 活跃粒子 (容量 ${fluidCapacity})`,
    },
    {
      id: 'fvm_grid',
      label: '欧拉 FVM 控制体与反应矩阵',
      typedArray: 'Float32Array[16³ × 10ch]',
      bytes: fvmBytes,
      accentHex: '#10b981',
      note: `${fvmCells} 控制体积 × 10 标量/通量通道`,
    },
  ];

  const memorySlabs: ArchMemorySlab[] = rawSlabs.map((s) => ({
    ...s,
    pct:
      totalEstimatedMemoryBytes > 0
        ? Math.round((s.bytes / totalEstimatedMemoryBytes) * 1000) / 10
        : 0,
  }));

  const isWebGPU = backendInfo.backend === 'WebGPU';
  const gpuVoxelOn = subsystemsConfig.gpuVoxel && (cfg?.gpuVoxelPipelineEnabled ?? true) && isWebGPU;
  const gpuFvmOn = subsystemsConfig.fvmFlux && isWebGPU;
  const gpuFluidOn =
    (tele?.gpuFluidActive ?? (cfg?.gpuMultiphaseFluidEnabled ?? true)) && isWebGPU;
  const waterOn = subsystemsConfig.waterFluid;
  const magmaOn = subsystemsConfig.magmaFluid;
  const steamOn = subsystemsConfig.steamFluid;
  const reactionOn = subsystemsConfig.metabolismReaction;
  const streamingOn = subsystemsConfig.terrainStreaming;
  const atmoOn = subsystemsConfig.atmosphereClouds;

  const booleanRegisters: ArchBooleanRegister[] = [
    {
      id: 'reg_webgpu',
      symbol: 'IS_WEBGPU',
      label: 'WebGPU 硬件后端',
      bit: isWebGPU ? 1 : 0,
      detail: isWebGPU ? backendInfo.adapterLabel : `WebGL2 回退 (${backendInfo.adapterLabel})`,
    },
    {
      id: 'reg_paused',
      symbol: 'SIM_PAUSED',
      label: '物理时间冻结',
      bit: simPaused ? 1 : 0,
      detail: simPaused ? '仅保持相机/UI 响应，暂停步进积分' : '全周期实时物理步进中',
    },
    {
      id: 'reg_gpu_voxel',
      symbol: 'GPU_VOXEL_PIPE',
      label: 'GPU 体素热力管线',
      bit: gpuVoxelOn ? 1 : 0,
      detail: gpuVoxelOn ? 'WGSL Compute 热传导活跃' : 'CPU 参考路径或已禁用',
      linkedSubsystem: 'gpuVoxel',
    },
    {
      id: 'reg_gpu_fluid',
      symbol: 'GPU_SPH_FLUID',
      label: 'GPU 多相 SPH 流体',
      bit: gpuFluidOn && (waterOn || magmaOn || steamOn) ? 1 : 0,
      detail: gpuFluidOn ? 'WebGPU 并行压力投影' : 'CPU TypedArray 流体求解器',
      linkedSubsystem: 'waterFluid',
    },
    {
      id: 'reg_fvm',
      symbol: 'EULER_FVM_FLUX',
      label: '欧拉 FVM 通量场',
      bit: subsystemsConfig.fvmFlux ? 1 : 0,
      detail: gpuFvmOn ? 'GPU Ping-Pong 有限体积求解' : subsystemsConfig.fvmFlux ? 'CPU FVM 求解' : '已旁路',
      linkedSubsystem: 'fvmFlux',
    },
    {
      id: 'reg_reaction',
      symbol: 'HYPER_REACTION',
      label: '代谢反应超图',
      bit: reactionOn ? 1 : 0,
      detail: reactionOn ? 'Arrhenius 化学与原细胞代谢活跃' : '已关闭化学耦合',
      linkedSubsystem: 'metabolismReaction',
    },
    {
      id: 'reg_streaming',
      symbol: 'SVO_STREAMING',
      label: '地形 LOD 流式构网',
      bit: streamingOn ? 1 : 0,
      detail: streamingOn ? `活跃分块 ${activeChunks}` : '仅保留笔刷即时编辑重绘',
      linkedSubsystem: 'terrainStreaming',
    },
    {
      id: 'reg_atmo',
      symbol: 'ATMOS_ORBIT',
      label: '大气云团与天体公转',
      bit: atmoOn ? 1 : 0,
      detail: atmoOn ? '昼夜/云层持续积分' : '大气时间静止',
      linkedSubsystem: 'atmosphereClouds',
    },
  ];

  const isSoftware = backendInfo.isSoftwareRenderer;
  const smoothOrBlocky = cfg?.terrainRenderMode ?? 'smooth';
  const logicGates: ArchLogicGate[] = [
    {
      id: 'gate_backend_mux',
      gateType: 'MUX',
      label: '渲染后端路由门',
      conditionExpr: 'navigator.gpu && adapter && !fallback',
      activeBranch: isWebGPU ? 'WebGPU + TSL Compute 管线' : 'WebGL2 兼容降级路径',
      inactiveBranch: isWebGPU ? 'WebGL2 兼容降级路径' : 'WebGPU + TSL Compute 管线',
      evaluatesTrue: isWebGPU && !isSoftware,
      impactNote: isWebGPU
        ? '支持 StorageBuffer 原地更新与 WGSL 体素计算。'
        : '已触发 WebGL2 降级，复杂计算退回 CPU 并限制高画质特性。',
    },
    {
      id: 'gate_mesh_branch',
      gateType: 'BRANCH',
      label: '体素几何化分支门',
      conditionExpr: "terrainRenderMode === 'blocky'",
      activeBranch:
        smoothOrBlocky === 'blocky'
          ? `方块化 (${cfg?.blockyRenderAlgorithm ?? 'raymarch_dda'})`
          : `等值面 (${cfg?.smoothMeshAlgorithm ?? 'marching_cubes'})`,
      inactiveBranch:
        smoothOrBlocky === 'blocky' ? '平滑等值面 MC/SurfaceNets' : '方块化 DDA/Greedy',
      evaluatesTrue: smoothOrBlocky === 'blocky',
      impactNote: '决定 SDF 密度场最终三角化或光线步进输出形态。',
    },
    {
      id: 'gate_sim_clock',
      gateType: 'AND',
      label: '主循环物理时钟门',
      conditionExpr: '!simPaused && phase === "playing"',
      activeBranch: simPaused || runtimePhase === 'title' ? '物理时钟冻结 (仅UI/预览)' : '固定步长物理积分激活',
      inactiveBranch: simPaused || runtimePhase === 'title' ? '全物理步进激活' : '冻结状态',
      evaluatesTrue: !simPaused && runtimePhase === 'playing',
      impactNote: '保证冻结物理时摄像机、笔刷与架构观察仍保持全响应。',
    },
    {
      id: 'gate_coupling',
      gateType: 'PIPELINE',
      label: 'PIC/FVM 双向热力耦合门',
      conditionExpr: 'fvmFlux && (waterFluid || magmaFluid) && metabolismReaction',
      activeBranch:
        subsystemsConfig.fvmFlux && (waterOn || magmaOn) && reactionOn
          ? '完整耗散代谢闭环 (流体↔FVM↔体素)'
          : '局部子系统解耦运行',
      inactiveBranch: '完整耗散代谢闭环',
      evaluatesTrue: Boolean(subsystemsConfig.fvmFlux && (waterOn || magmaOn) && reactionOn),
      impactNote: '任意关闭流体或反应子开关即解耦机械离合器并节省对应毫秒耗时。',
    },
  ];

  const flywheelRpm =
    runtimePhase === 'playing' && simPaused ? 0 : Math.round(Math.min(180, Math.max(12, fps * 1.6)));

  const subsystemEntries = perf.subsystems ?? [];
  let enabledSubsystems = 0;
  for (const m of SIM_SUBSYSTEM_META) {
    if (subsystemsConfig[m.id]) enabledSubsystems++;
  }

  // Baseline frame costs when on Title screen so developers can inspect expected distribution without booting GPU
  const baselineMsByNode: Record<ArchNodeId, number> = {
    title_bootstrap: 0.35,
    voxel_sdf_kernel: Math.min(4.2, 0.8 + activeChunks * 0.004),
    isosurface_renderer: isWebGPU ? 3.2 : 7.4,
    sph_multiphase_fluid: Math.min(4.5, 0.5 + (waterParticles + magmaParticles) * 0.0022),
    eulerian_fvm_hypergraph: 1.6,
    gravity_camera_locomotion: cfg?.cameraMode === 'compoundEye' ? 3.4 : 0.75,
    atmosphere_thermal_cosmos: 0.45,
    persistence_director_perf: 0.3,
  };

  const nodes: ArchModuleSnapshot[] = ARCH_MODULE_DEFS.map((def) => {
    const linked = def.linkedSubsystems.map((id) => findSubsystemEntry(subsystemEntries, id)).filter(Boolean) as SubsystemPerfEntry[];
    const enabledCount = def.linkedSubsystems.filter((id) => subsystemsConfig[id]).length;
    const enabledRatio =
      def.linkedSubsystems.length === 0 ? 1 : enabledCount / def.linkedSubsystems.length;

    let currentMs = baselineMsByNode[def.id];
    let avgActiveMs = baselineMsByNode[def.id];
    let sharePct = 0;
    let workloadLabel = '';

    if (runtimePhase === 'playing') {
      if (def.id === 'isosurface_renderer') {
        currentMs = Math.max(0.2, perf.meshBuildMs + perf.renderSubmitMs + (perf.gpuTimeMs ?? 0) * 0.35);
        avgActiveMs = currentMs;
        workloadLabel = `${perf.drawCalls} DC · ${(terrainVertices / 1000).toFixed(1)}k 顶点`;
      } else if (def.id === 'title_bootstrap') {
        currentMs = 0.25;
        avgActiveMs = 0.25;
        workloadLabel = `Seed #${seed.seed} · R₀=${planetRadius}m`;
      } else if (def.id === 'persistence_director_perf') {
        currentMs = 0.28;
        avgActiveMs = 0.28;
        workloadLabel = `${perf.history.length || 60}f 缓冲 · ${formatBytesCompact(gpuMemoryBytes)}`;
      } else if (linked.length > 0) {
        currentMs = linked.reduce((acc, s) => acc + s.currentMs, 0);
        avgActiveMs = linked.reduce((acc, s) => acc + s.avgActiveMs, 0);
        workloadLabel = linked.map((s) => `${s.shortLabel}:${s.workloadLabel}`).join(' / ');
      }
    } else {
      if (def.id === 'voxel_sdf_kernel') {
        workloadLabel = `预估 ${activeChunks} 分块 · RES=${voxelRadius}`;
      } else if (def.id === 'isosurface_renderer') {
        workloadLabel = `${describeRenderPipeline(cfg)} · ${backendInfo.backend}`;
      } else if (def.id === 'sph_multiphase_fluid') {
        workloadLabel = `水${waterParticles} / 岩浆${magmaParticles} / 汽${steamParticles}`;
      } else if (def.id === 'eulerian_fvm_hypergraph') {
        workloadLabel = `16³ 控制体积 · 超图反应`;
      } else if (def.id === 'gravity_camera_locomotion') {
        workloadLabel = `8 视角模型 · g×${(cfg?.gravityScale ?? 1).toFixed(2)}`;
      } else if (def.id === 'atmosphere_thermal_cosmos') {
        workloadLabel = `日照/云层/天体公转`;
      } else if (def.id === 'title_bootstrap') {
        workloadLabel = `零 3D 启动开销 · Seed #${seed.seed}`;
      } else {
        workloadLabel = `IndexedDB / 遥测总控`;
      }
    }

    const totalRefMs = Math.max(4, frameTimeMs);
    sharePct = Math.min(100, Math.round((Math.max(0.05, avgActiveMs) / totalRefMs) * 1000) / 10);

    const active =
      def.linkedSubsystems.length === 0
        ? true
        : enabledRatio > 0 && (!simPaused || def.id === 'isosurface_renderer');

    // Memory attribution per module
    let estimatedMemoryBytes = 256 * 1024;
    if (def.id === 'voxel_sdf_kernel') estimatedMemoryBytes = sdfTotalBytes;
    else if (def.id === 'isosurface_renderer') estimatedMemoryBytes = meshBytes + gpuMemoryBytes;
    else if (def.id === 'sph_multiphase_fluid') estimatedMemoryBytes = fluidBytes;
    else if (def.id === 'eulerian_fvm_hypergraph') estimatedMemoryBytes = fvmBytes;
    else if (def.id === 'gravity_camera_locomotion') estimatedMemoryBytes = 1.5 * 1024 * 1024;
    else if (def.id === 'atmosphere_thermal_cosmos') estimatedMemoryBytes = 2.2 * 1024 * 1024;
    else if (def.id === 'persistence_director_perf') estimatedMemoryBytes = 1.1 * 1024 * 1024;

    // Severity & Bottleneck diagnostic
    let severity: ArchSeverity = 'nominal';
    let bottleneckReason: string | null = null;

    if (def.id === 'isosurface_renderer' && backendInfo.downgradeSeverity === 'critical') {
      severity = 'critical';
      bottleneckReason = '运行于软件光栅或严重降级后端，三角化与像素填充成为首要瓶颈。';
    } else if (def.id === 'isosurface_renderer' && backendInfo.isDowngraded) {
      severity = 'bottleneck';
      bottleneckReason = '已降级为 WebGL2 兼容路径，缺少原生 WGSL StorageBuffer 并发加速。';
    } else if (avgActiveMs >= 6.0 || sharePct >= 34) {
      severity = 'critical';
      bottleneckReason = `单模块平均耗时 ${avgActiveMs.toFixed(2)}ms (${sharePct.toFixed(1)}%)，超出 60fps 帧预算安全线。`;
    } else if (avgActiveMs >= 3.0 || sharePct >= 20) {
      severity = 'bottleneck';
      bottleneckReason = `帧占比 ${sharePct.toFixed(1)}% 偏高，建议调优构网密度或粒子容量。`;
    } else if (avgActiveMs >= 1.4 || sharePct >= 10) {
      severity = 'warm';
    }

    if (def.id === 'gravity_camera_locomotion' && cfg?.cameraMode === 'compoundEye') {
      severity = maxSeverity(severity, 'bottleneck');
      bottleneckReason =
        bottleneckReason ?? '生物复眼模式每帧渲染多个低分微视点拼图，渲染提交压力明显放大。';
    }

    const engaged = def.linkedSubsystems.length === 0 ? true : enabledCount > 0 && !simPaused;
    const loadRatio = Math.min(1, Math.max(0.08, avgActiveMs / 6.0));
    const rpm = engaged
      ? Math.round(flywheelRpm * def.gearRatio * (0.65 + enabledRatio * 0.35))
      : 0;

    let flowMetricLabel = workloadLabel;
    if (def.id === 'sph_multiphase_fluid') {
      flowMetricLabel = `${waterParticles + magmaParticles + steamParticles} 粒子 · ${rpm} RPM`;
    } else if (def.id === 'isosurface_renderer') {
      flowMetricLabel = `${flywheelRpm} RPM 主飞轮 · ${avgActiveMs.toFixed(1)} ms`;
    } else if (!engaged) {
      flowMetricLabel = simPaused ? '离合脱开 (物理冻结)' : '离合脱开 (子系统关闭)';
    }

    return {
      id: def.id,
      order: def.order,
      title: def.title,
      subtitle: def.subtitle,
      layerTag: def.layerTag,
      sourceFiles: def.sourceFiles,
      techStack: def.techStack,
      dataStructures: def.dataStructures,
      architectureSummary: def.architectureSummary,
      simulationRole: def.simulationRole,
      xPct: def.xPct,
      yPct: def.yPct,
      accentHex: def.accentHex,
      linkedSubsystems: def.linkedSubsystems,
      computeDomain: def.computeDomain,
      active,
      enabledRatio,
      avgActiveMs: Number(avgActiveMs.toFixed(2)),
      currentMs: Number(currentMs.toFixed(2)),
      sharePct,
      estimatedMemoryBytes,
      workloadLabel,
      severity,
      mechanical: {
        mechanismKind: def.mechanismKind,
        mechanismLabel: def.mechanismLabel,
        gearTeeth: def.gearTeeth,
        gearRatio: def.gearRatio,
        rpm,
        engaged,
        loadRatio,
        flowMetricLabel,
      },
      optimizationLevers: def.optimizationLevers,
      bottleneckReason,
    };
  });

  const nodeMap = new Map<ArchNodeId, ArchModuleSnapshot>(nodes.map((n) => [n.id, n]));

  const edges: ArchEdgeSnapshot[] = ARCH_EDGE_DEFS.map((e) => {
    const src = nodeMap.get(e.from)!;
    const dst = nodeMap.get(e.to)!;
    const active = src.active && dst.active;
    const severity = active ? maxSeverity(src.severity, dst.severity) : 'nominal';
    const throughputScore = active
      ? Math.min(1, Math.max(0.15, (src.avgActiveMs + dst.avgActiveMs) / 9.0))
      : 0.05;
    return {
      ...e,
      active,
      throughputScore,
      severity,
    };
  });

  // Ranked advisories for developers
  const advisories: ArchOptimizationAdvisory[] = [];

  if (backendInfo.isDowngraded || backendInfo.isSoftwareRenderer) {
    advisories.push({
      id: 'adv_backend_fallback',
      severity: backendInfo.downgradeSeverity === 'critical' ? 'critical' : 'bottleneck',
      targetNodeId: 'isosurface_renderer',
      title: backendInfo.isSoftwareRenderer
        ? '检测到软件光栅渲染器'
        : 'WebGPU 已降级为 WebGL2 后端',
      diagnosis: backendInfo.downgradeReason,
      actionHint:
        '建议启用硬件 GPU 浏览器上下文，或在“均衡/性能”预设下降低体素分辨率与阴影级联。',
    });
  }

  if (voxelRadius >= 512) {
    advisories.push({
      id: 'adv_high_voxel_res',
      severity: voxelRadius >= 10000 ? 'bottleneck' : 'warm',
      targetNodeId: 'voxel_sdf_kernel',
      title: `超高体素分辨率 (${voxelRadius.toLocaleString()}) 内存与流式负载提醒`,
      diagnosis: `当前预估稀疏分块占用 ${formatBytesCompact(sdfTotalBytes)}，高速飞行时 LOD 分块调度压力上升。`,
      actionHint:
        '在 Title 种子台或运行时流式预算中适度调低 horizonStreamBudget，可防止镜头急转时帧时间尖峰。',
      toggleSubsystemId: 'terrainStreaming',
      toggleLabel: subsystemsConfig.terrainStreaming ? '暂闭流式构网' : '恢复流式构网',
    });
  }

  const sortedByMs = [...nodes].sort((a, b) => b.avgActiveMs - a.avgActiveMs);
  const hottest = sortedByMs[0];
  if (hottest && hottest.avgActiveMs >= 2.0) {
    const firstToggle = hottest.linkedSubsystems[0];
    advisories.push({
      id: 'adv_hottest_module',
      severity: hottest.severity === 'nominal' ? 'warm' : hottest.severity,
      targetNodeId: hottest.id,
      title: `当前首要耗时热点：${hottest.title} (${hottest.avgActiveMs.toFixed(2)} ms)`,
      diagnosis:
        hottest.bottleneckReason ??
        `该模块占据当前帧预算约 ${hottest.sharePct.toFixed(1)}%，是优化帧率最直接的杠杆。`,
      actionHint: hottest.optimizationLevers[0] ?? '可通过子系统开关做耗时对比分析。',
      toggleSubsystemId: firstToggle,
      toggleLabel: firstToggle
        ? subsystemsConfig[firstToggle]
          ? `关闭 ${SIM_SUBSYSTEM_META.find((m) => m.id === firstToggle)?.shortLabel ?? firstToggle}`
          : `开启 ${SIM_SUBSYSTEM_META.find((m) => m.id === firstToggle)?.shortLabel ?? firstToggle}`
        : undefined,
    });
  }

  if (cfg?.cameraMode === 'compoundEye') {
    advisories.push({
      id: 'adv_compound_eye',
      severity: 'bottleneck',
      targetNodeId: 'gravity_camera_locomotion',
      title: '生物复眼多微视点渲染活跃',
      diagnosis: '复眼小眼图集需额外多Pass采样视差，对 DrawCalls 与填充率要求成倍增加。',
      actionHint: '日常工程建模建议切回“探索视角”或“轨道视角”，录影/科普演示时再启用复眼。',
    });
  }

  if (advisories.length === 0) {
    advisories.push({
      id: 'adv_nominal_budget',
      severity: 'nominal',
      targetNodeId: hottest?.id ?? 'isosurface_renderer',
      title: '引擎帧预算充裕 · 所有管线健康运行',
      diagnosis: `当前主循环维持约 ${fps} FPS (${frameTimeMs.toFixed(1)} ms)，WebGPU/流式分块处于均衡状态。`,
      actionHint:
        '可切换至“精密机械模式”或点击任意节点测试关闭特定物理离合器对帧率与内存的影响。',
    });
  }

  return {
    runtimePhase,
    fps,
    frameTimeMs,
    cpuTickMs: runtimePhase === 'playing' ? perf.cpuTickMs : 2.1,
    simStepMs: runtimePhase === 'playing' ? perf.simStepMs : 3.6,
    meshBuildMs: runtimePhase === 'playing' ? perf.meshBuildMs : 1.8,
    renderSubmitMs: runtimePhase === 'playing' ? perf.renderSubmitMs : 1.4,
    gpuTimeMs: runtimePhase === 'playing' ? perf.gpuTimeMs : null,
    simPaused,
    backend: backendInfo.backend,
    backendInfo,
    terrainPipelineLabel: describeRenderPipeline(cfg),
    fluidPipelineLabel: describeFluidPipeline(cfg, tele?.gpuFluidActive),
    voxelRadius,
    planetRadius,
    activeChunks,
    terrainVertices,
    waterParticles,
    magmaParticles,
    steamParticles,
    enabledSubsystems,
    totalSubsystems: SIM_SUBSYSTEM_META.length,
    subsystemsConfig,
    totalEstimatedMemoryBytes,
    jsHeapUsedMb: perf.jsHeapUsedMb,
    jsHeapLimitMb: perf.jsHeapLimitMb,
    gpuMemoryBytes,
    flywheelRpm,
    memorySlabs,
    booleanRegisters,
    logicGates,
    nodes,
    edges,
    advisories,
    hottestNodeId: hottest?.id ?? 'isosurface_renderer',
  };
}
