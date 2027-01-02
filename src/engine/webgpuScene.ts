import * as THREE from 'three/webgpu';
import {
  Discard,
  Fn,
  abs,
  attribute,
  cameraPosition,
  cameraWorldMatrix,
  clamp as tslClamp,
  color,
  convertToTexture,
  cos,
  diffuseColor,
  dot,
  float,
  floor,
  fract,
  length,
  log,
  max,
  min,
  mix,
  mrt,
  normalLocal,
  normalView,
  normalWorld,
  normalize,
  output,
  pass,
  positionLocal,
  positionView,
  positionViewDirection,
  positionWorld,
  pow,
  roughness,
  select,
  sin,
  smoothstep,
  sqrt,
  step,
  texture as tslTexture,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  vertexColor,
} from 'three/tsl';
import { afterImage } from 'three/addons/tsl/display/AfterImageNode.js';
import { ao as gtao } from 'three/addons/tsl/display/GTAONode.js';
import { bloom } from 'three/addons/tsl/display/BloomNode.js';
import { denoise } from 'three/addons/tsl/display/DenoiseNode.js';
import { ssgi } from 'three/addons/tsl/display/SSGINode.js';
import { ssr } from 'three/addons/tsl/display/SSRNode.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  computeEscapeVelocity,
  computeGravityMagnitude,
  computeGravityVector,
  DEFAULT_PLANET_RADIUS,
  EARTH_SURFACE_GRAVITY,
  parallelTransportTangentFrame,
  PlanetaryGravityParams,
  Vec3Like,
} from './gravity';
import {
  CHUNK_CELLS,
  ChunkLodLevel,
  HighResStreamBatch,
  MaterialId,
  PlanetSeedConfig,
  TerrainOverlayMode,
  TerrainRenderMode,
  VoxelCellProbe,
  VoxelFormatStats,
  VoxelPlanet,
  VoxelPlanetSnapshot,
} from './voxelPlanet';
import {
  classifyTectonicRegime,
  GeodynamicLutSnapshot,
  GeodynamicPlanetSummary,
  PlanetaryEpochId,
  PlanetGeneratorMode,
} from './geodynamicPlanetogenesis';
import {
  computeCrossEpochComparison,
  createInitialLifecycleState,
  CrossEpochProfileEntry,
  evaluateExplorerEnvironment,
  ExplorerEnvironmentTelemetry,
  HoveredGeodynamicsTelemetry,
  LifecycleHistoryPoint,
  PlanetaryLifecycleState,
  stepPlanetaryLifecycle,
} from './planetaryLifecycle';
import {
  DEFAULT_ASTROPHYSICS_PARAMS,
  evaluateStellarAstrophysics,
  sanitizeAstrophysicsParams,
  StellarAstrophysicsParams,
} from './stellarAstrophysics';
import {
  PointerPresetId,
  resolvePointerInteractionRole,
} from './pointerSystem';
import {
  applyMouseWheelAdaptation,
  DEFAULT_GAMEPAD_CONFIG,
  DEFAULT_KEY_BINDINGS,
  DEFAULT_MOUSE_CONFIG,
  DEFAULT_REMOTE_CONFIG,
  DEFAULT_TOUCH_CONFIG,
  findGamepadButtonIdsForRole,
  GamepadAdaptationConfig,
  GamepadBlockedReason,
  GamepadRuntimeDiagnostics,
  matchesActionKey,
  matchesSingleKeyEvent,
  MouseAdaptationConfig,
  readPrimaryGamepadSnapshot,
  RemoteAdaptationConfig,
  resolveGamepadConfig,
  resolveMouseConfig,
  TouchAdaptationConfig,
} from './inputDevices';
import {
  computePhysicalGamepadMovementStep,
  resolveGamepadMovementScheme,
} from './gamepadMovementControl';
import {
  applyFreeFlightLookRotation,
  applySurfaceLookRotation,
  applyTurntableOrbitRotation,
  combineMoveInputs,
  computeCameraRelativeMoveVelocity,
  computePointerLookAngularStep,
  computeStickLookAngularStep,
  stepVelocityTowards,
} from './stickCameraControl';
import {
  BlockyRenderAlgorithm,
  clampDdaDensityThreshold,
  clampDdaMaxSteps,
  clampFluidSmoothScale,
  clampIsoSurfaceLevel,
  clampMetaballIsoLevel,
  clampRenderResolutionScale,
  clampSsfrBlurRadius,
  clampSurfaceNetsRelaxation,
  clampVoxelEdgeWidth,
  computeEffectiveDprWithScale,
  computeSafeDrawingBufferDpr,
  DEFAULT_DDA_DENSITY_THRESHOLD,
  DEFAULT_DDA_MAX_STEPS,
  DEFAULT_ISO_SURFACE_LEVEL,
  DEFAULT_METABALL_ISO_LEVEL,
  DEFAULT_RENDER_RESOLUTION_SCALE,
  DEFAULT_SSFR_BLUR_RADIUS,
  DEFAULT_SURFACE_NETS_RELAXATION,
  DEFAULT_VOXEL_EDGE_WIDTH,
  FluidRenderStyle,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
  SmoothMeshAlgorithm,
} from './renderStyle';
import {
  clampPanePanOffset,
  clampPanePitchDeg,
  clampPaneYawDeg,
  computeMultiViewportPaneRects,
  computeSubPaneDirectionVectors,
  ViewportPaneConfig,
} from './studioWorkspace';
import {
  buildCompoundEyeLayout,
  clampCompoundEyeConfig,
  COMPOUND_EYE_PRESETS,
  CompoundEyeConfig,
  CompoundEyeLayout,
  computeOmmatidiumWorldPose,
  DEFAULT_COMPOUND_EYE_CONFIG,
} from './compoundEye';
export type { CompoundEyeConfig };
export { clampCompoundEyeConfig, COMPOUND_EYE_PRESETS, DEFAULT_COMPOUND_EYE_CONFIG };
import {
  ActiveFluidTractorField,
  FluidSim,
  FluidSnapshot,
  MAX_FLUID_PARTICLES,
} from './fluidSim';
import {
  evaluateBlackbodyMagmaRgb,
  GpuVoxelPipeline,
  GpuVoxelTelemetry,
  MAX_GPU_VOXEL_AXIS,
} from './gpuVoxelPipeline';
import {
  FluidPhase,
  GpuMultiphaseFluidSolver,
  GpuMultiphaseFluidTelemetry,
} from './gpuMultiphaseFluid';
import {
  computeRayPointDistanceSq,
  computeTractorSpringForce,
  createIdleTractorTelemetry,
  evaluateStretchedAnchorPoint,
  intersectCursorWithDragPlane,
  summarizeEscapeStatus,
  TractorBeamTelemetry,
  TractorForceParams,
  TractorForceResult,
  TractorRayPickResult,
} from './tractorBeam';
import { SoundEngine } from './audio';
import { PlanetSavePayload } from './persistence';
import {
  shouldBlockViewportMove,
  shouldBlockViewportStartOrWheel,
} from './browserAdapt';
import {
  AtmosphereConfig,
  computeGreenhouseBoostC,
  DEFAULT_ATMOS_CONFIG,
  sampleAtmosphereAtPoint,
} from './atmosphere';
import {
  computeHotspotDeltaC,
  DEFAULT_THERMAL_CONFIG,
  sampleThermalField,
  ThermalConfig,
  ThermalHotspot,
} from './thermal';
import {
  resolveToolDefinition,
  ToolAttributes,
  ToolBehavior,
} from './toolRegistry';
import {
  BodyComposition,
  BodyKind,
  BodyStatePatch,
  computeCircularSpeed,
  COSMOS_SNAPSHOT_PRESET_MAP,
  CosmosSnapshotPresetMeta,
  DebrisBelt,
  DebrisBeltStyle,
  EulerianAblationOp,
  EulerianImpactOp,
  GalaxyGenerationOptions,
  GalaxyStyle,
  GravityFieldSample,
  GravitySandboxEngine,
  GravitySandboxSnapshot,
  GravityScenarioId,
  HohmannTransferPlan,
  KeplerianElements,
  LagrangianBody,
  LaunchBodyOptions,
  MAX_GRAVITY_BODIES,
  PlanetArchetype,
  SpectralClass,
} from './gravitySandbox';
import {
  RecordScienceEventInput,
  ScienceEventCode,
  SystemScienceCompactTelemetry,
  SystemScienceHub,
  SystemScienceSnapshot,
} from './systemScience';
import {
  CrossScaleCoupler,
  FLUID_PARTICLE_MASS_KG,
  PlanetaryClimateReservoir,
} from './crossScaleCoupler';
import {
  applyVisualStyleTsl,
  buildCartoonNprColorNode,
  buildCinematicEpicColorNode,
  buildRealisticRadiativeColorNode,
  createCartoonOutlineMaterial,
  createMacroPlanetShell,
  getVisualStylePipelineProfile,
  GpuMacroShellBaker,
  MacroPlanetShellHandle,
  MacroShellBaker,
  resolveVisualStyleMode,
  VISUAL_STYLE_ID,
  VisualStyleMode,
} from './macroPlanetShell';
import {
  computeMacroShellBlend,
  computeSmartLodWithHysteresis,
  DEFAULT_PRECISION_LOD_SETTINGS,
  FrameBudgetMeshingTracker,
  getLodHeatmapRgb,
  resolveSseLodPreset,
  resolveSseTargetPx,
  sanitizePrecisionLodSettings,
  scoreChunkWorkPriority,
  shouldChunkCastShadow,
  SmartChunkLod,
  SseLodPresetId,
} from './asyncChunkMesher';

export interface CosmosPlacementHudState {
  active: boolean;
  phase: 'place' | 'velocity';
  presetId: string;
  label: string;
  radius: number;
  radiusMult: number;
  massScale: number;
  speed: number;
  vCirc: number;
  parentName: string;
  snappedCircular: boolean;
  willEscape: boolean;
  willImpact: boolean;
}
import { dirToLonLat, lonLatToDir } from './cartography';
import {
  CardinalAxisId,
  clampDetailJoystickSensitivity,
  clampPlayerScale,
  computeCameraBasisAxes,
  computeCameraGyroscopeAttitude,
  computeCharacterScaleMetrics,
  computeDetailCameraOptics,
  computeDetailPanSpeed,
  computeDetailZoomViewDist,
  computeFirstPersonEyePose,
  computeSafeClipPlanes,
  computeSmartCameraSpringDistance,
  DEFAULT_GYROSCOPE_STYLE,
  DEFAULT_PLAYER_SCALE,
  DetailCameraOptics,
  evaluateLandingDescentPose,
  getCardinalAxisViewBasis,
  GyroPitchState,
  GyroscopeStyleId,
  resolveGyroscopeStyle,
  resolveScaledSurfaceContact,
  resolveSphericalCoreUp,
  stabilizeRadialAnchor,
  stepFreeFlightBasis,
  stepSphericalTrackballBasis,
  transportCameraForwardOnSphere,
} from './cameraMath';
import {
  computeFlightTelemetryAttitude,
  computeVectorFlightVelocityStep,
  computeXyzOrthoFlightStep,
  PlayerLocomotionMode,
} from './locomotion';
import {
  computePlanFrameCount,
  computeProjectFrameRange,
  DirectorKeyframe,
  DirectorRenderProgress,
  DirectorSceneAnchor,
  DirectorShotPlan,
  DirectorTimelineProject,
  DirectorVisualFilter,
  DirectorWorldEvent,
  EvaluatedPostFxState,
  evaluateCameraTrackPose,
  evaluateDirectorPose,
  evaluateEnvironmentTrack,
  evaluateFullTimelineAtTime,
  getLutColorMatrixParams,
  VISUAL_FILTER_META,
  WORLD_EVENT_META,
} from './director';
import {
  applyAspectMatteToCanvas2D,
  blitRgbaTopDownToCanvas2D,
  buildWebCodecsCandidateConfigs,
  computeCheckpointResumeStartFrame,
  computeOfflineSubsteps,
  computeRgbHistogram,
  normalizeReadbackRgbaToTopDown,
  shouldEmitOfflineScopePreview,
  shouldEmitThrottledScopeAndCheckpoint,
  shouldYieldOfflineFrame,
} from './directorCapture';
import {
  assembleDirectorJobBlob,
  getLatestCheckpointAtOrBefore,
  RenderCheckpointJob,
  saveEncodedFrameChunkToDb,
  saveRenderJobToDb,
  saveSimulationCheckpointToDb,
} from './directorStorage';
import { buildTarArchive, WebmMuxer, WebmVideoCodec } from './webmMuxer';
import {
  CoordDatum,
  CoordReadout,
  CoordSystemId,
  worldToCoord,
} from './coordinates';
import {
  BoreholeLogReport,
  GeologicalAttitude,
  GeologicalTransectReport,
  measureGeologicalAttitude,
  sampleBoreholeColumn,
  sampleGeologicalTransect,
  SurveyBenchmark,
  SurveyToolKind,
} from './geologySurvey';
import {
  BackendDiagnosticInfo,
  classifyBackendDiagnostic,
  createDefaultBackendDiagnostic,
  DEFAULT_SIM_SUBSYSTEMS,
  GpuAdapterTier,
  HardwareEncoderSupport,
  isSoftwareAdapterString,
  PerformanceMetricsSnapshot,
  probeHardwareVideoEncoders,
  resolveSimSubsystems,
  RollingPerfTracker,
  SIM_SUBSYSTEM_IDS,
  SimulationSubsystemId,
  SimulationSubsystemsConfig,
} from './perfMonitor';
import {
  accumulateRgbaSample,
  computeSubpixelJitterOffset,
  computeTightShadowFrustum,
  createRgbaAccumulator,
  DEFAULT_RENDER_QUALITY,
  detectMobileTouchViewport,
  DirectorQualitySettings,
  finalizeAccumulatedRgba,
  OfflineAccumSamples,
  OfflineQualityOverride,
  RenderQualityConfig,
  resolveAdaptiveDprCap,
  resolveDefaultLiveQualityConfig,
  resolveDirectorOfflineQuality,
  resolveOfflinePostScaleCap,
  resolveShadowMapSize,
  ShadowQualityLevel,
} from './renderQuality';
import {
  buildPostGradingCompositeNode,
  buildTerrainSubVoxelPbrBundle,
  buildVisualFilterNode,
  buildVolumetricAtmoCompositeNode,
  buildWaterWaveNormalNode,
} from './tslVolumetrics';
import {
  BifurcationSweepReport,
  createFvmFluxArrowsVisual,
  createFvmVoxelBlocksVisual,
  createGeologicalVisualsAssembly,
  createHoveredVoxHighlightVisual,
  createProtocellVisualAssembly,
  FvmComputeBackendKind,
  FvmFluxArrowsVisual,
  FVM_FRAGMENT_STORAGE_BUFFER_COUNT,
  FvmResolutionCells,
  FvmVoxelBlocksVisual,
  GeologicalEvolutionConfig,
  GeologicalFluidOp,
  GeologicalTerrainOp,
  GeologicalVisualsAssembly,
  HoveredVoxHighlightVisual,
  LagrangianBoundaryState,
  MetabolismDemoMode,
  MetabolismSimRunner,
  MetabolismSummarySnapshot,
  MetabolismVisualChannel,
  MicroCalibrationRecord,
  PlanetaryFeedbackConfig,
  ProtocellVisualAssembly,
  sampleFvmRenderColor,
  VoxChemicalProfile,
} from './metabolism';

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

export type WebGpuUncapturedFaultScope = 'metabolism' | 'voxel' | 'fluid' | 'ignore';

/**
 * Maps a WebGPU uncaptured validation/error message strictly to its originating subsystem.
 * Broad generic GPU/pipeline/shader warnings must NEVER force a blanket CPU fallback.
 */
export function classifyWebGpuUncapturedFaultScope(msg: string): WebGpuUncapturedFaultScope {
  if (
    /Metabolism(?:GpuSeed|ResetAtomic|FluxCorePass|FluxExtraPass|FluxPass|ReactionCorePass|ReactionPass|SyncPingStatePass|SyncPingAuxMacroPass)/i.test(
      msg,
    )
  ) {
    return 'metabolism';
  }
  if (/GpuVoxel|vGpuVoxel|aInstPosScale|aInstMeta|GpuMacroShell/i.test(msg)) {
    return 'voxel';
  }
  if (/GpuFluid|vGpuFluid|aFluidPosPhase|aFluidVelTemp|aFluidThermo/i.test(msg)) {
    return 'fluid';
  }
  return 'ignore';
}

export type CameraMode =
  | 'explorer'
  | 'firstPerson'
  | 'orbit'
  | 'detail'
  | 'fps'
  | 'landing'
  | 'perspective'
  | 'compoundEye';
export type LandingCameraStage = 'selecting' | 'descending' | 'landed';
export type GamePhase = 'title' | 'playing' | 'paused';
export type LodMode = 'auto' | ChunkLodLevel;
export type { PlayerLocomotionMode };

export interface DirectorWorldSnapshot {
  planet: VoxelPlanetSnapshot;
  fluid: FluidSnapshot;
  hotspots: ThermalHotspot[];
  simTimeSec: number;
  sunAzimuthDeg: number;
  sunElevationDeg: number;
  atmosphere: AtmosphereConfig;
  thermal: ThermalConfig;
  playerPos: [number, number, number];
  playerFwd: [number, number, number];
}

export interface GenerationProgress {
  active: boolean;
  percent: number;
  stage: string;
  detail: string;
  seed: number;
  radius: number;
  voxelRadius: number;
  phaseIndex?: number;
  builtChunks?: number;
  totalChunks?: number;
  waterParticles?: number;
  terrainVertices?: number;
}

export interface SandboxTelemetry {
  altitude: number;
  localGravity: number;
  escapeVelocity: number;
  waterParticles: number;
  terrainVertices: number;
  backend: 'WebGPU' | 'WebGL2';
  grounded: boolean;
  cameraMode: CameraMode;
  fps: number;
  frameTimeMs: number;
  simStepMs: number;
  lodCounts: [number, number, number, number]; // [LOD0, LOD1, LOD2, empty/culled]
  activeChunks: number;
  planetRadius: number;
  voxelRadius: number;
  nativeVoxelSize: number;
  seed: number;
  fpsSpeed: number;
  hoveredProbe: VoxelCellProbe | null;
  localTempC: number;
  localTempK: number;
  localPressureAtm: number;
  localHumidity: number;
  windSpeedMs: number;
  atmoLayer: string;
  thermalRegime: string;
  playerLatDeg: number;
  playerLonDeg: number;
  sunDir: [number, number, number];
  simTimeSec: number;
  voxelRevision: number;
  landingStage: LandingCameraStage;
  detailZoomMag: number;
  perspectiveFov: number;
  tractorBeam: TractorBeamTelemetry;
  backendInfo: BackendDiagnosticInfo;
  perf: PerformanceMetricsSnapshot;
  playerCoord: CoordReadout;
  hoveredCoord: CoordReadout | null;
  hoveredWorldPos: [number, number, number] | null;
  hoveredAttitude: GeologicalAttitude | null;
  hoveredVoxProfile?: VoxChemicalProfile | null;
  voxLocked?: boolean;
  interiorCutawayEnabled?: boolean;
  metabolismSummary?: MetabolismSummarySnapshot;
  gpuVoxel?: GpuVoxelTelemetry;
  gpuFluid?: GpuMultiphaseFluidTelemetry;
  magmaParticles: number;
  steamParticles: number;
  peakFluidPressureAtm: number;
  peakFluidTempK: number;
  gpuFluidActive: boolean;
  canUndo: boolean;
  canRedo: boolean;
  undoCount: number;
  redoCount: number;
  historyCapacity: number;
  undoLabel: string | null;
  redoLabel: string | null;
  locomotionMode: PlayerLocomotionMode;
  playerVelocity: [number, number, number];
  playerSpeedMs: number;
  playerHeadingDeg: number;
  playerPitchDeg: number;
  jetpackActive: boolean;
  cameraZoomNorm: number;
  cameraZoomDistM: number;
  gyroPitchDeg: number;
  gyroRollDeg: number;
  gyroHeadingDeg: number;
  gyroInverted: boolean;
  gyroPitchState: GyroPitchState;
  gyroPitchLabel: string;
  gyroCamForward: [number, number, number];
  gyroCamUp: [number, number, number];
  gyroCamRight: [number, number, number];
  orbitCameraUnlocked: boolean;
  smartCameraEnabled: boolean;
  pointerLocked: boolean;
  compoundEyeActualFacets?: number;
  compoundEyeCellRes?: number;
  compoundEyeAtlasSize?: [number, number];
  generatorMode: PlanetGeneratorMode;
  geodynamicSummary: GeodynamicPlanetSummary | null;
  lifecycle: PlanetaryLifecycleState;
  lifecycleHistory: LifecycleHistoryPoint[];
  effectiveAtmosphere: AtmosphereConfig;
  effectiveThermal: ThermalConfig;
  lifecycleRates: {
    volcanismMult: number;
    erosionMult: number;
    degasRate: number;
    weatheringRate: number;
  };
  hoveredGeodynamics: HoveredGeodynamicsTelemetry | null;
  playerGeodynamics: HoveredGeodynamicsTelemetry | null;
  activePipelines: {
    terrainEngine: string;
    fluidEngine: string;
    fvmEngine: string;
    couplingActive: boolean;
    geoFluidActive: boolean;
  };
  explorerEnv: ExplorerEnvironmentTelemetry;
  gravitySandbox: GravitySandboxSnapshot;
  systemScience?: SystemScienceCompactTelemetry;
  climateReservoir?: Readonly<PlanetaryClimateReservoir>;
}

export interface SandboxConfig {
  tool: string;
  toolAttributes?: ToolAttributes;
  material: MaterialId;
  brushRadius: number;
  brushStrength: number;
  gravityScale: number;
  sunElevationDeg: number;
  sunAzimuthDeg: number;
  showGravityVectors: boolean;
  cameraMode: CameraMode;
  locomotionMode: PlayerLocomotionMode;
  perspectiveFov: number;
  compoundEye?: Partial<CompoundEyeConfig>;
  playerScale: number;
  muted: boolean;
  simPaused: boolean;
  simSubsystems?: Partial<SimulationSubsystemsConfig>;
  pauseModalLivePreview?: boolean;
  lodMode: LodMode;
  lod0Dist: number;
  lod1Dist: number;
  wireframe: boolean;
  showChunkBounds: boolean;
  debugProbeEnabled: boolean;
  pointerMode?: PointerPresetId;
  terrainRenderMode: TerrainRenderMode;
  smoothMeshAlgorithm: SmoothMeshAlgorithm;
  blockyRenderAlgorithm: BlockyRenderAlgorithm;
  fluidRenderStyle: FluidRenderStyle;
  fluidSmoothScale: number;
  renderResolutionScale?: number;
  adaptiveResolutionEnabled?: boolean;
  ddaMaxSteps?: number;
  ddaDensityThreshold?: number;
  voxelEdgeWidth?: number;
  surfaceNetsRelaxation?: number;
  isoSurfaceLevel?: number;
  ssfrBlurRadius?: number;
  metaballIsoLevel?: number;
  terrainOverlay: TerrainOverlayMode;
  voxelEdges: boolean;
  coordSystem: CoordSystemId;
  showCoordGrid: boolean;
  enuOrigin: [number, number, number];
  atmosphere: AtmosphereConfig;
  thermal: ThermalConfig;
  renderQuality: RenderQualityConfig;
  visualFilter?: DirectorVisualFilter;
  filterIntensity?: number;
  filterScale?: number;
  metabolismChannel?: MetabolismVisualChannel;
  showCouplingZones?: boolean;
  showFvmFluxVectors?: boolean;
  showProtocell3d?: boolean;
  showHoveredFvmVox?: boolean;
  showFvmVoxelBlocks?: boolean;
  gpuVoxelPipelineEnabled?: boolean;
  gpuMultiphaseFluidEnabled?: boolean;
  fluidGeoCouplingEnabled?: boolean;
  gpuTimestampPollingEnabled?: boolean;
  magmaInjectionTempK?: number;
  fluidPressureScale?: number;
  mouseSensitivity?: number;
  detailJoystickSensitivity?: number;
  cameraDamping?: number;
  fpsSpeedMult?: number;
  horizonStreamBudget?: number;
  orbitCameraUnlocked?: boolean;
  smartCameraEnabled?: boolean;
  showGyroscopeHud?: boolean;
  gyroscopeStyle?: GyroscopeStyleId;
  browserAdapt?: Partial<import('./browserAdapt').BrowserAdaptConfig>;
  showEquipotentials?: boolean;
  showRocheRings?: boolean;
  showLagrangePoints?: boolean;
  showOrbitTrails?: boolean;
  showKeplerOrbits?: boolean;
  showOrbitApsides?: boolean;
  cosmosNebulaIntensity?: number;
  cosmosShowDust?: boolean;
  cosmosMoveWithChildren?: boolean;
  visualStyle?: VisualStyleMode;
  macroShellEnabled?: boolean;
  macroFadeStartRatio?: number;
  macroFadeEndRatio?: number;
  macroBlendCurvePower?: number;
  sseLodPreset?: SseLodPresetId;
  sseTargetPx?: number;
  sseHysteresisRatio?: number;
  lodHysteresisMeters?: number;
  frustumFovPadScale?: number;
  frustumNearExemptSpans?: number;
  minLodDepth?: number;
  maxLodDepth?: number;
  streamMaxBuildPerFrame?: number;
  streamTimeBudgetMs?: number;
  geoCacheMaxEntries?: number;
  shadowCastMaxDistRatio?: number;
  shadowMaxLodLevel?: SmartChunkLod;
  lodHeatmapEnabled?: boolean;
  gravityTimeScale?: number;
  gravitySubsteps?: number;
  gravityLaunchSpeedMult?: number;
  gravityLaunchComposition?: BodyComposition;
  gravityLaunchSpectral?: SpectralClass;
  gravityLaunchPlanetType?: PlanetArchetype;
  gravityLaunchHasRing?: boolean;
  gravityFocusBodyId?: string | null;
  lockedFrameBodyId?: string | null;
  frameLockCorotating?: boolean;
  showFrameAxes?: boolean;
  celestialVoxelMode?: 'all_voxels' | 'solid_voxels' | 'smooth';
  celestialVoxelResolution?: number;
  galaxyGenStyle?: GalaxyStyle;
  language?: 'zh_CN' | 'en_US' | 'zh_TW' | 'ja_JP' | 'es_ES';
  keyBindings?: Record<string, string>;
  gamepadConfig?: GamepadAdaptationConfig;
  mouseConfig?: MouseAdaptationConfig;
  touchOverlayConfig?: TouchAdaptationConfig;
  stylusConfig?: { pressureSensitivity: number; palmRejection: boolean };
  remoteConfig?: RemoteAdaptationConfig;
}

function detectSoftwareRenderer(): boolean {
  // Do not probe WebGL2 to guess WebGPU capability: missing/emulated WebGL2 causes false software
  // downgrades that throttle the frame loop to ~12 FPS and disable hardware compute pipelines.
  return false;
}

const BOX_EDGES: ReadonlyArray<[number, number, number, number, number, number]> = [
  [0, 0, 0, 1, 0, 0], [1, 0, 0, 1, 0, 1], [1, 0, 1, 0, 0, 1], [0, 0, 1, 0, 0, 0],
  [0, 1, 0, 1, 1, 0], [1, 1, 0, 1, 1, 1], [1, 1, 1, 0, 1, 1], [0, 1, 1, 0, 1, 0],
  [0, 0, 0, 0, 1, 0], [1, 0, 0, 1, 1, 0], [1, 0, 1, 1, 1, 1], [0, 0, 1, 0, 1, 1],
];

export class PlanetarySandboxEngine {
  private container: HTMLElement;
  private onTelemetry: (t: SandboxTelemetry) => void;

  public readonly planet: VoxelPlanet;
  public readonly fluid: FluidSim;
  public readonly sound: SoundEngine;
  public readonly metabolism = new MetabolismSimRunner('planetary_carbon_water');

  private renderer!: THREE.WebGPURenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private isSoftware = false;
  private isDisposed = false;
  private frameHandle = 0;
  private timerHandle = 0;
  public hasWorld = true;
  public isGenerating = false;
  private generationToken = 0;
  private isOfflineRendering = false;
  private directorPreviewPlan: DirectorShotPlan | null = null;
  private directorPreviewTime = 0;
  private directorPreviewAnchor: DirectorSceneAnchor | null = null;
  private directorPreviewBaseSunAzimuth = 28;
  private onDirectorPreviewEnd?: () => void;
  private directorTimelineLocked = false;

  // Lighting & Sky
  private sunLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private rimLight!: THREE.DirectionalLight;
  private sunDirUniform = new THREE.Vector3(0.65, 0.68, 0.34).normalize();
  private sunDirNode = uniform(this.sunDirUniform);
  private simTimeNode = uniform(0.0);
  private planetRadiusNode = uniform(DEFAULT_PLANET_RADIUS);
  private isBlockyNode = uniform(0.0);
  private voxelEdgesNode = uniform(1.0);
  private overlayModeNode = uniform(0.0); // 0=material, 1=temperature, 2=density, 3=metabolism
  private atmoEnabledNode = uniform(1.0);
  private atmoDensityNode = uniform(1.0);
  private rayleighNode = uniform(1.0);
  private mieNode = uniform(0.65);
  private cloudCoverNode = uniform(0.48);
  private windSpeedNode = uniform(1.0);
  private solarRatioNode = uniform(1.0);
  private coreTempNode = uniform(1150.0);
  private lapseRateNode = uniform(24.0);
  private scaleHeightNode = uniform(0.14);
  private greenhouseNode = uniform(18.0);
  private pbrEnhancedNode = uniform(1.0);
  private pbrReliefDepthNode = uniform(1.15);
  private nativeVoxelSizeNode = uniform(DEFAULT_PLANET_RADIUS / 128);
  private volFogEnabledNode = uniform(1.0);
  private atmoScatterEnabledNode = uniform(1.0);
  private volStepsNode = uniform(14.0);
  private contactShadowNode = uniform(0.0);
  private bloomEnabledNode = uniform(1.0);
  private legacyAtmoShellScaleNode = uniform(1.0);
  private visualStyleNode = uniform(0.0);
  private macroShellBaker = new MacroShellBaker(384, 192);
  private gpuMacroShellBaker: GpuMacroShellBaker | null = null;
  private macroPlanetShell: MacroPlanetShellHandle | null = null;
  private chunkMeshingTracker = new FrameBudgetMeshingTracker();
  private lastMacroShellBakeRev = -1;
  private lastCamPosForLod = new THREE.Vector3(1e9, 1e9, 1e9);
  private macroShellBlendActive = false;
  private cartoonOutlineGroup: THREE.Group | null = null;
  private cartoonOutlineMat: THREE.MeshBasicNodeMaterial | null = null;
  private cartoonOutlineThicknessNode: { value: number } | null = null;
  private cartoonOutlineMirrors = new Map<THREE.Mesh, THREE.Mesh>();
  private cartoonOutlineSyncTick = 0;
  private appliedVisualStylePipeline: VisualStyleMode = 'original';
  private gpuFvmActiveNode = uniform(0.0);
  private gpuFvmChannelNode = uniform(0.0);
  private metabHotspotPos0 = uniform(new THREE.Vector4(0, 0, 0, 1));
  private metabHotspotPos1 = uniform(new THREE.Vector4(0, 0, 0, 1));
  private metabHotspotPos2 = uniform(new THREE.Vector4(0, 0, 0, 1));
  private metabHotspotPos3 = uniform(new THREE.Vector4(0, 0, 0, 1));
  private metabHotspotDeltaC = uniform(new THREE.Vector4(0, 0, 0, 0));

  // Director NLE Color Grading & Film Finishing uniforms
  private solarIntensityNode = uniform(1.0);
  private activeSolarIntensity = 1.0;
  private postExposureGainNode = uniform(1.0);
  private postContrastNode = uniform(1.0);
  private postSaturationNode = uniform(1.0);
  private postLutIntensityNode = uniform(0.0);
  private postShadowTintNode = uniform(new THREE.Vector3(1.0, 1.0, 1.0));
  private postHighlightTintNode = uniform(new THREE.Vector3(1.0, 1.0, 1.0));
  private postVignetteNode = uniform(0.0);
  private postFilmGrainNode = uniform(0.0);
  private postFilterModeNode = uniform(0.0);
  private postFilterIntensityNode = uniform(0.85);
  private postFilterScaleNode = uniform(1.0);
  private integralDampNode = uniform(0.86);
  private postAspectBarFracNode = uniform(new THREE.Vector2(0, 0));
  private activeVisualFilter: DirectorVisualFilter = 'none';
  private activeFilterIntensity = 0.85;
  private activeFilterScale = 1.0;
  private directorWaterBaseCount: number | null = null;
  private activePostGradingEnabled = false;
  private activeBloomStrength = 0.34;
  private activeAspectMask: 'none' | '2.39:1' | '16:9' | '9:16' = 'none';
  private activeOfflineOverrideMode: OfflineQualityOverride = 'inherit';
  private hardwareEncoderCaps: HardwareEncoderSupport | null = null;
  private resizeObserver: ResizeObserver | null = null;
  private directorGizmoGroup: THREE.Group | null = null;
  private genCoreGroup: THREE.Group | null = null;
  private genCoreMesh: THREE.Mesh | null = null;
  private genCageMesh: THREE.Mesh | null = null;

  // TSL Post-Processing RenderPipeline (SSGI + SSR + GTAO + Volumetric Scattering + Bloom + Grading)
  private renderPipeline: THREE.RenderPipeline | null = null;
  private activePipelineKey = '';
  private pipelineFailed = false;
  private activeSsgiNode: ReturnType<typeof ssgi> | null = null;
  private activeSsrNode: ReturnType<typeof ssr> | null = null;
  private activeAoNode: ReturnType<typeof gtao> | null = null;
  private activeBloomNode: ReturnType<typeof bloom> | null = null;
  private activeDenoiseNodes: Array<ReturnType<typeof denoise>> = [];
  private pipelineDisposables: Array<{ dispose?: () => void }> = [];
  private currentShadowMapSize = 2048;
  private lastShadowHalfSpan = 0;
  private lastShadowCenter = new THREE.Vector3(9999, 9999, 9999);

  // GPU-side Ping-Pong SSAA Accumulator for Director Offline Render (1 readback per frame instead of N)
  private gpuSsaaAccumRTs: [THREE.RenderTarget, THREE.RenderTarget] | null = null;
  private gpuSsaaQuadMesh: THREE.QuadMesh | null = null;
  private gpuSsaaAccumMat: THREE.NodeMaterial | null = null;
  private gpuSsaaBlitMat: THREE.NodeMaterial | null = null;
  private gpuSsaaSampleTexNode: ReturnType<typeof tslTexture> | null = null;
  private gpuSsaaAccumTexNode: ReturnType<typeof tslTexture> | null = null;
  private gpuSsaaBlitTexNode: ReturnType<typeof tslTexture> | null = null;
  private gpuSsaaWeightNode = uniform(1.0);
  private gpuSsaaSizeKey = '';

  // Multi-viewport sub-camera & pane state
  private multiViewportPanes: ViewportPaneConfig[] = [];
  private activeViewportPaneId = 'vp_main';
  private pointerHoverPaneId: string | null = null;
  private pointerDownPaneId: string | null = null;
  private multiViewportOrthoZoomOverrides = new Map<string, number>();
  private multiViewportAngleOverrides = new Map<string, { yawDeg: number; pitchDeg: number }>();
  private multiViewportPanOverrides = new Map<string, [number, number, number]>();
  private onPaneAdjustedCb:
    | ((
        paneId: string,
        patch: {
          yawOffsetDeg?: number;
          pitchOffsetDeg?: number;
          orthoZoom?: number;
          panOffset?: [number, number, number];
        },
      ) => void)
    | null = null;
  private paneOrthoCamera: THREE.OrthographicCamera | null = null;
  private panePerspCamera: THREE.PerspectiveCamera | null = null;
  private paneRtPool: Array<{
    rt: THREE.RenderTarget;
    texNode: ReturnType<typeof tslTexture>;
    blitMat: THREE.MeshBasicNodeMaterial;
    quad: THREE.QuadMesh;
    w: number;
    h: number;
    nearest: boolean;
  } | null> = [];

  private sunOrbMesh!: THREE.Mesh;
  private starPoints!: THREE.Points;
  private skyNebulaMesh!: THREE.Mesh;
  private moonGroup!: THREE.Group;
  private atmoMesh!: THREE.Mesh;
  private atmoInnerMesh!: THREE.Mesh;
  private atmosphereMat!: THREE.MeshBasicNodeMaterial;
  private cloudShellMesh!: THREE.Mesh;
  private cloudShellMat!: THREE.MeshStandardNodeMaterial;
  private cloudPuffsMesh!: THREE.InstancedMesh;
  private readonly CLOUD_PUFF_COUNT = 84;
  private cloudSeeds: Array<{
    lat: number;
    lon: number;
    altJitter: number;
    sx: number;
    sy: number;
    sz: number;
    phase: number;
  }> = [];

  // Terrain chunks + LOD tracking + high-res sparse streaming
  private chunkMeshes: Array<THREE.Mesh | null> = [];
  private chunkLod = new Int8Array(343).fill(-1);
  private chunkCenters = new Float32Array(343 * 3);
  private terrainMaterial!: THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial;
  private highResGlobeMaterial!: THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial;
  private highResHemiMaterial!: THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial;
  private highResMidOuterMaterial!: THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial;
  private highResMidMaterial!: THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial;
  private highResNativeMaterial!: THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial;
  private highResGroup!: THREE.Group;
  private highResMeshes = new Map<string, THREE.Mesh>();
  private highResGeoCache = new Map<string, { geo: THREE.BufferGeometry; vertCount: number; chunkKey: string }>();
  private highResGeoByChunk = new Map<string, Set<string>>();
  private lastHighResGeoModeSig = '';
  private visibleHighResKeys = new Set<string>();
  private highResVertices = 0;
  private highResActiveCount = 0;
  private lastHighResHideMacro = false;
  private lastHighResFocus = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS, 0);
  private highResStreamDirty = true;
  private lastStreamPendingTotal = 1;
  private readonly lastStreamCamPos = new THREE.Vector3(NaN, NaN, NaN);
  private readonly lastStreamCamFwd = new THREE.Vector3(NaN, NaN, NaN);
  private readonly lastStreamFocusCheck = new THREE.Vector3(NaN, NaN, NaN);
  private lastStreamLodMode: LodMode | null = null;
  private lastStreamLod0Dist = -1;
  private lastStreamSseTargetPx = -1;
  private lastStreamPrecisionSig = '';
  private lastStreamFovDeg = -1;
  private lastStreamViewportH = -1;
  private lastLodHeatmapActive = false;
  private lastStreamRenderMode: TerrainRenderMode | null = null;
  private lastStreamSmoothAlgo: SmoothMeshAlgorithm | null = null;
  private lastStreamVoxelRevision = -1;
  private lastStreamOverrideActive = false;
  private totalTerrainVertices = 0;
  private lodCounts: [number, number, number, number] = [0, 0, 0, 343];
  private activeChunks = 0;

  // Chunk Bounds Debug Lines
  private chunkBoundsLines!: THREE.LineSegments;
  private chunkBoundsPos = new Float32Array(343 * 24 * 3);
  private chunkBoundsCol = new Float32Array(343 * 24 * 3);
  private chunkBoundsDirty = true;

  // Read-only 《Metabolism》 Eulerian Field & PIC Coupling Zone AABB Overlays
  private metabolismFieldPoints: THREE.Points | null = null;
  private metabolismPointsPos = new Float32Array(13824 * 3);
  private metabolismPointsCol = new Float32Array(13824 * 3);
  private couplingZoneLines: THREE.LineSegments | null = null;
  private couplingZonePos = new Float32Array(12 * 24 * 3);
  private protocellVisual: ProtocellVisualAssembly | null = null;
  private fvmFluxVisual: FvmFluxArrowsVisual | null = null;
  private hoveredVoxVisual: HoveredVoxHighlightVisual | null = null;
  private lockedVoxVisual: HoveredVoxHighlightVisual | null = null;
  private lockedVoxWorldPos: [number, number, number] | null = null;
  private fvmVoxelBlocksVisual: FvmVoxelBlocksVisual | null = null;
  private geologicalVisuals: GeologicalVisualsAssembly | null = null;
  private metabolismUiOpen = false;
  private lastMetabolismVisualRevision = -1;
  private lastMetabolismVisualOverlay: TerrainOverlayMode = 'material';
  private lastMetabolismVisualChannel: MetabolismVisualChannel = 'species';
  private readonly _metabRgb: [number, number, number] = [0, 0, 0];

  // Fluid rendering (dynamic SPH pockets + planetary hydrostatic sea/river/lake equipotential sphere)
  private waterMesh!: THREE.Mesh;
  private oceanSeaMesh: THREE.Mesh | null = null;
  private waterMaterial!: THREE.MeshPhysicalNodeMaterial;
  private waterMetaballMaterial!: THREE.MeshPhysicalNodeMaterial;
  private oceanMaterial: THREE.MeshPhysicalNodeMaterial | null = null;
  private cutawayActiveNode = uniform(0.0);
  private splashMesh!: THREE.InstancedMesh;
  private splashSphereGeo!: THREE.BufferGeometry;
  private splashPolyGeo!: THREE.BufferGeometry;
  private readonly _splashColor = new THREE.Color();
  private readonly _rgbTmp: [number, number, number] = [0, 0, 0];
  private waterMeshDirty = true;
  private waterRebuildCooldown = 0;
  private lastGpuWaterVersion = -1;
  private lastWaterStyleKey = '';
  private lastSeaRadius = -1;
  private lastSeaHidden = false;

  // Full GPU Voxel Pipeline (Direction 3) & GPU Multiphase Fluid Solver (Direction 2)
  private gpuVoxelPipeline: GpuVoxelPipeline | null = null;
  private gpuMultiphaseFluid: GpuMultiphaseFluidSolver | null = null;
  private gpuVoxelFaulted = false;
  private gpuFluidFaulted = false;
  private metabolismFaulted = false;
  private gpuVoxelUncapturedErrorStreak = 0;
  private gpuFluidUncapturedErrorStreak = 0;
  private metabolismUncapturedErrorStreak = 0;
  private monitoredWebGpuDevice: GPUDevice | null = null;
  private lifecycleState: PlanetaryLifecycleState = createInitialLifecycleState();
  private effectiveAtmosphere: AtmosphereConfig = { ...DEFAULT_ATMOS_CONFIG };
  private effectiveThermal: ThermalConfig = { ...DEFAULT_THERMAL_CONFIG };
  private lifecycleRates = {
    volcanismMult: 1.0,
    erosionMult: 1.0,
    degasRate: 0.42,
    weatheringRate: 0.44,
  };
  private lifecycleHistory: LifecycleHistoryPoint[] = [];
  private lastLifecycleHistorySimSec = -999;
  private lifecycleAccumSec = 0;
  private lifecycleGeoSyncAccumSec = 0;

  private getWebGpuStorageLimits(): {
    maxComputeStorage: number;
    maxFragStorage: number;
  } {
    const gpuDevice = (this.renderer?.backend as { device?: GPUDevice } | undefined)?.device;
    const gpuLimits = gpuDevice?.limits as
      | (GPUSupportedLimits & {
          maxStorageBuffersInFragmentStage?: number;
          maxStorageBuffersInVertexStage?: number;
        })
      | undefined;
    const maxComputeStorage = gpuLimits?.maxStorageBuffersPerShaderStage ?? 8;
    const maxFragStorage = Math.min(
      maxComputeStorage,
      gpuLimits?.maxStorageBuffersInFragmentStage ?? maxComputeStorage,
    );
    return { maxComputeStorage, maxFragStorage };
  }

  private ensureWebGpuDeviceErrorListener(): GPUDevice | undefined {
    const gpuDevice = (this.renderer?.backend as { device?: GPUDevice } | undefined)?.device;
    if (gpuDevice && this.monitoredWebGpuDevice !== gpuDevice) {
      if (this.monitoredWebGpuDevice) {
        this.monitoredWebGpuDevice.removeEventListener(
          'uncapturederror',
          this.handleWebGpuUncapturedError as EventListener,
        );
      }
      this.monitoredWebGpuDevice = gpuDevice;
      gpuDevice.addEventListener(
        'uncapturederror',
        this.handleWebGpuUncapturedError as EventListener,
      );
    }
    return gpuDevice;
  }

  private fallbackMetabolismToCpuOnFault(): void {
    if (this.metabolismFaulted) return;
    this.metabolismFaulted = true;
    if (this.metabolism.gpuSolver) {
      this.metabolism.gpuSolver.gpuHealthy = false;
    }
    const { changedShaderBinding } = this.metabolism.configureComputeBackend(
      false,
      24,
      'cpu',
      null,
    );
    if (changedShaderBinding) {
      this.rebuildTerrainMaterialBindings();
    }
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  private handleWebGpuUncapturedError = (ev: GPUUncapturedErrorEvent): void => {
    const msg = ev?.error?.message ?? '';
    const scope = classifyWebGpuUncapturedFaultScope(msg);
    if (scope === 'ignore') {
      return;
    }

    if (
      scope === 'metabolism' &&
      (this.metabolism.computeBackend === 'webgpu' || this.metabolism.gpuSolver)
    ) {
      this.metabolismUncapturedErrorStreak++;
      if (this.metabolismUncapturedErrorStreak >= 3) {
        this.fallbackMetabolismToCpuOnFault();
      }
      return;
    }

    if (
      scope === 'voxel' &&
      this.gpuVoxelPipeline &&
      this.gpuVoxelPipeline.gpuHealthy &&
      this.isAnyGpuVoxelMeshActive()
    ) {
      this.gpuVoxelUncapturedErrorStreak++;
      if (this.gpuVoxelUncapturedErrorStreak >= 3) {
        this.gpuVoxelFaulted = true;
        this.gpuVoxelPipeline.gpuHealthy = false;
        this.syncGpuVoxelMeshVisibility();
        if (this.hasWorld && this.config.terrainRenderMode === 'blocky') {
          this.rebuildAllChunks();
        }
      }
      return;
    }

    if (
      scope === 'fluid' &&
      this.gpuMultiphaseFluid &&
      this.gpuMultiphaseFluid.gpuHealthy &&
      !this.gpuFluidFaulted
    ) {
      this.gpuFluidUncapturedErrorStreak++;
      if (this.gpuFluidUncapturedErrorStreak >= 3) {
        this.fallbackFluidToCpuOnFault();
      }
    }
  };

  // Gravity vector visualizer & Eulerian-Lagrangian Gravity Sandbox
  public readonly gravitySandbox: GravitySandboxEngine;
  private gravityFieldGroup!: THREE.Group;
  private gravityArrowsMesh!: THREE.InstancedMesh;
  private gravityArrowBasePositions: Array<[number, number, number]> = [];
  private gravitySandboxGroup!: THREE.Group;
  private gravityBodiesMesh!: THREE.InstancedMesh;
  private gravityStarGlowMesh!: THREE.InstancedMesh;
  private gravityPlanetRingsMesh!: THREE.InstancedMesh;
  private gravityFragmentsMesh!: THREE.InstancedMesh;
  private gravityContourLines!: THREE.LineSegments;
  private gravityFluidRocheLine!: THREE.LineSegments;
  private gravityRigidRocheLine!: THREE.LineSegments;
  private gravityLagrangeLines!: THREE.LineSegments;
  private gravityOrbitTrailsLine!: THREE.LineSegments;
  private gravityTrailRibbonMesh!: THREE.Mesh;
  private gravityKeplerOrbitLines!: THREE.LineSegments;
  private gravityApsisLines!: THREE.LineSegments;
  private gravityOriginAnchorLine!: THREE.LineSegments;
  private gravityDebrisBeltMesh!: THREE.InstancedMesh;
  private gravityAccretionDiscsMesh!: THREE.InstancedMesh;
  private gravityPulsarJetsMesh!: THREE.InstancedMesh;
  private gravityELPulseLines!: THREE.LineSegments;
  private gravityAimLine!: THREE.LineSegments;
  private gravityFrameTriadLines!: THREE.LineSegments;
  private gravityFrameRefCircle!: THREE.LineSegments;
  private cosmosDustPoints!: THREE.Points;
  private nebulaIntensityNode = uniform(1.0);
  private cosmosGhostGroup!: THREE.Group;
  private cosmosGhostSphere!: THREE.Mesh;
  private cosmosGhostHandleRing!: THREE.LineSegments;
  private cosmosGhostInfluenceRing!: THREE.LineSegments;
  private cosmosGhostArrowLines!: THREE.LineSegments;
  private cosmosGhostDropLine!: THREE.LineSegments;
  private cosmosPlacement: {
    phase: 'place' | 'velocity';
    preset: CosmosSnapshotPresetMeta;
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    radius: number;
    massScale: number;
    planeY: number;
    parentId: string | null;
    parentName: string;
    vCirc: number;
    snappedCircular: boolean;
    willEscape: boolean;
    willImpact: boolean;
    isResizingEdge: boolean;
    edgeDragStartDist: number;
    edgeDragStartRadius: number;
    pointerDownX: number;
    pointerDownY: number;
  } | null = null;
  private onCosmosPlacementChange?: (state: CosmosPlacementHudState | null) => void;
  private beltAnimTimeSec = 0;
  private readonly systemScience = new SystemScienceHub();
  private readonly crossScaleCoupler = new CrossScaleCoupler();
  private lastSeenGeoEventCount = 0;
  private lastSeenFeedbackLogCount = 0;
  private lastSeenGeoEventKey = '';
  private lastSeenFeedbackKey = '';
  private lastCosmosCauseId: number | null = null;
  private lastVolcanoCauseId: number | null = null;
  private lastAtmosCauseId: number | null = null;
  private lastCouplerSampleSimSec = 0;
  private lastTerrainDeltaMassKg = 0;
  private prevCorotFrameId: string | null = null;
  private prevCorotAxisAngle = 0;
  private gravityVoxelGroup!: THREE.Group;
  private gravityVoxelSolidMat!: THREE.MeshStandardNodeMaterial | THREE.MeshBasicNodeMaterial;
  private gravityVoxelEmissiveMat!: THREE.MeshBasicNodeMaterial;
  private gravityVoxelRingMat!: THREE.MeshStandardNodeMaterial;
  private gravityVoxelCache = new Map<
    string,
    {
      mesh: THREE.Mesh;
      ringMesh?: THREE.Mesh;
      version: number;
      res: number;
      hasRing: boolean;
      isEmissive: boolean;
    }
  >();
  private gravityManipState: {
    bodyId: string; // '__terrasphere__' when dragging primary planet
    mode: 'move' | 'velocity';
    planeNormal: THREE.Vector3;
    planeOrigin: THREE.Vector3;
    grabOffset: THREE.Vector3;
  } | null = null;
  private readonly _orbitProjBuf = new Float32Array(MAX_GRAVITY_BODIES * 64 * 6);
  private readonly _ribbonTempVecA = new THREE.Vector3();
  private readonly _ribbonTempVecB = new THREE.Vector3();
  private readonly _ribbonTempCam = new THREE.Vector3();
  private readonly _ribbonTempSide = new THREE.Vector3();
  private readonly _ribbonTempDir = new THREE.Vector3();
  private lastGravityEventIdSeen = 0;
  private gravityMassGridDirty = false;
  private gravityMassGridCooldown = 0;
  private hasGravityAimPreview = false;

  // Explorer character & Physics
  private playerGroup!: THREE.Group;
  private playerLeftLeg!: THREE.Mesh;
  private playerRightLeg!: THREE.Mesh;
  private playerLeftArm!: THREE.Mesh;
  private playerRightArm!: THREE.Mesh;
  private playerPos = new THREE.Vector3();
  private playerVel = new THREE.Vector3();
  private playerUp = new THREE.Vector3(0, 1, 0);
  private playerFwd = new THREE.Vector3(0, 0, -1);
  private playerRight = new THREE.Vector3(1, 0, 0);
  private playerGrounded = false;
  private jetpackActive = false;
  private walkPhase = 0;
  private squashY = 1.0;
  private virtualOrthoX = 0;
  private virtualOrthoY = 0;
  private virtualOrthoZ = 0;

  // Camera states (Explorer / First-Person / Orbit / Detail / FPS / Landing / Perspective)
  private explorerCamFwd = new THREE.Vector3(0, 0, -1);
  private explorerCamAnchor = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS, 0);
  private camPitch = 0.36;
  private firstPersonPitch = 0.08;
  private camDistance = 9.0 * DEFAULT_PLAYER_SCALE;
  private orbitYaw = 0.52;
  private orbitPitch = 0.46;
  private orbitDistance = 30.5;
  private orbitDir = new THREE.Vector3(
    Math.cos(0.46) * Math.cos(0.52),
    Math.sin(0.46),
    Math.cos(0.46) * Math.sin(0.52),
  ).normalize();
  private orbitUpVec = new THREE.Vector3(0, 1, 0);
  private orbitPanOffset = new THREE.Vector3(0, 0, 0);
  private fpsPos = new THREE.Vector3(0, 18, 22);
  private fpsYaw = 0;
  private fpsPitch = -0.35;
  private fpsFwdVec = new THREE.Vector3(0, -Math.sin(0.35), -Math.cos(0.35)).normalize();
  private fpsUpVec = new THREE.Vector3(0, 1, 0);
  private fpsSpeed = 12.0;

  // Detail Inspection Camera (cursor-ray voxel zoom without clipping)
  private detailTarget = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS, 0);
  private detailNormal = new THREE.Vector3(0, 1, 0);
  private detailBasisFwd = new THREE.Vector3(0, 0, -1);
  private detailPitch = 0.58;
  private detailViewDist = DEFAULT_PLANET_RADIUS * 1.1;
  private detailOptics: DetailCameraOptics = {
    physicalDist: DEFAULT_PLANET_RADIUS * 1.1,
    effectiveStreamDist: DEFAULT_PLANET_RADIUS * 1.1,
    fovDeg: 55,
    magnification: 1,
  };

  // Landing Camera (select site -> smooth orbital descent -> planetary FPS walk)
  private landingStage: LandingCameraStage = 'selecting';
  private landingSite = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS, 0);
  private landingNormal = new THREE.Vector3(0, 1, 0);
  private landingHoverPos = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS, 0);
  private landingHoverNormal = new THREE.Vector3(0, 1, 0);
  private landingHasHover = false;
  private landingDescentT = 0;
  private landingDescentStartPos = new THREE.Vector3(0, 22, 24);
  private landingDescentEndPos = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS + 1.65, 0);
  private landingDescentEndLook = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS + 1.65, -8);
  private landingOrbitYaw = 0.52;
  private landingOrbitPitch = 0.48;
  private landingOrbitDist = 30.5;
  private landingOrbitDir = new THREE.Vector3(
    Math.cos(0.48) * Math.cos(0.52),
    Math.sin(0.48),
    Math.cos(0.48) * Math.sin(0.52),
  ).normalize();
  private landingOrbitUpVec = new THREE.Vector3(0, 1, 0);
  private landingPos = new THREE.Vector3(0, DEFAULT_PLANET_RADIUS + 1.65, 0);
  private landingVel = new THREE.Vector3();
  private landingUp = new THREE.Vector3(0, 1, 0);
  private landingFwd = new THREE.Vector3(0, 0, -1);
  private landingPitch = -0.05;
  private landingGrounded = false;
  private landingJumpQueued = false;

  // Perspective CAD Camera
  private perspTarget = new THREE.Vector3(0, 0, 0);
  private perspYaw = 0.62;
  private perspPitch = 0.44;
  private perspDist = 28.0;
  private perspDir = new THREE.Vector3(
    Math.cos(0.44) * Math.cos(0.62),
    Math.sin(0.44),
    Math.cos(0.44) * Math.sin(0.62),
  ).normalize();
  private perspUpVec = new THREE.Vector3(0, 1, 0);
  private isPanningCamera = false;

  // Smart Camera & Pointer Look / Raycast Cache State
  private explorerSmartSafeDist = 9.0 * DEFAULT_PLAYER_SCALE;
  private lastManualLookMs = 0;
  private isPointerLocked = false;
  private pendingLmbLook: {
    startX: number;
    startY: number;
    isTouch: boolean;
    isSingleShotSurvey: boolean;
    decided: boolean;
  } | null = null;
  private cachedPointerHit: ReturnType<VoxelPlanet['raycastTerrain']> | null = null;
  private cachedPointerMeta = '';
  private lastHoverRaycastMs = 0;
  private readonly _camPosTuple: [number, number, number] = [0, 0, 0];
  private readonly _camFwdTuple: [number, number, number] = [0, 0, -1];

  private camPosSmooth = new THREE.Vector3(0, 22, 24);
  private camLookSmooth = new THREE.Vector3(0, 6, 0);
  private titleAngle = 0.35;

  // Brush preview, Procedural Landing Beacon & Detail Reticle, Orbital Laser Beam, Debris
  private brushPreview!: THREE.Mesh;
  private brushMat!: THREE.MeshBasicNodeMaterial;
  private brushColorNode = uniform(new THREE.Color(0xf97316));
  private landingBeaconGroup!: THREE.Group;
  private detailReticleRing!: THREE.Mesh;
  private laserBeamGroup!: THREE.Group;
  private laserOuterMesh!: THREE.Mesh;
  private laserCoreMesh!: THREE.Mesh;
  private laserImpactMesh!: THREE.Mesh;
  private laserBeamColorNode = uniform(new THREE.Color(0xf43f5e));
  private laserImpactColorNode = uniform(new THREE.Color(0xfb7185));
  private laserBeamScaleRad = 0.42;
  private laserBeamActiveUntil = 0;
  private laserBeamStart = new THREE.Vector3();
  private laserBeamEnd = new THREE.Vector3();
  private laserImpactPos = new THREE.Vector3();

  // Dynamic Planet Creator Entity Pools (Meteors, Voxel Worms, Magma, Lightning, Shockwaves, Vortices)
  private debrisMesh!: THREE.InstancedMesh;
  private readonly MAX_DEBRIS = 96;
  private debrisPos = new Float32Array(96 * 3);
  private debrisVel = new Float32Array(96 * 3);
  private debrisLife = new Float32Array(96);
  private debrisGrabbed = new Float32Array(96);
  private debrisStretchU = new Float32Array(96);
  private debrisNext = 0;

  private magmaMesh!: THREE.InstancedMesh;
  private readonly MAX_MAGMA = 256;
  private magmaPos = new Float32Array(256 * 3);
  private magmaVel = new Float32Array(256 * 3);
  private magmaLife = new Float32Array(256);
  private magmaRad = new Float32Array(256);
  private magmaGrabbed = new Float32Array(256);
  private magmaStretchU = new Float32Array(256);
  private magmaNext = 0;

  private wormMesh!: THREE.InstancedMesh;
  private readonly MAX_WORM_INSTANCES = 180;
  private activeWorms: Array<{
    segments: Array<[number, number, number]>;
    dir: [number, number, number];
    speed: number;
    radius: number;
    strength: number;
    material: MaterialId;
    life: number;
    phase: number;
    stepAccum: number;
    grabbedWeight?: number;
    stretchU?: number;
  }> = [];

  private meteorMesh!: THREE.InstancedMesh;
  private readonly MAX_METEORS = 24;
  private activeMeteors: Array<{
    x: number;
    y: number;
    z: number;
    vx: number;
    vy: number;
    vz: number;
    radius: number;
    strength: number;
    thermalDeltaC: number;
    debrisCount: number;
    material: MaterialId;
    rimMaterial: MaterialId;
    leaveRim: boolean;
    life: number;
    grabbedWeight?: number;
    stretchU?: number;
  }> = [];

  private shockwaveRingMesh!: THREE.InstancedMesh;
  private fireballMesh!: THREE.InstancedMesh;
  private readonly MAX_SHOCKWAVES = 16;
  private activeShockwaves: Array<{
    x: number;
    y: number;
    z: number;
    nx: number;
    ny: number;
    nz: number;
    age: number;
    maxAge: number;
    maxRadius: number;
    hasFireball: boolean;
    isNuke: boolean;
  }> = [];

  private vortexMesh!: THREE.InstancedMesh;
  private readonly MAX_VORTEX_INSTANCES = 64;
  private activeVortices: Array<{
    x: number;
    y: number;
    z: number;
    nx: number;
    ny: number;
    nz: number;
    radius: number;
    strength: number;
    speed: number;
    kind: 'blackHole' | 'tornado';
    material: MaterialId;
    age: number;
    maxAge: number;
    carveTimer: number;
  }> = [];

  private lightningLines!: THREE.LineSegments;
  private readonly MAX_LIGHTNING_SEGS = 240;
  private lightningPosArr = new Float32Array(240 * 6);
  private lightningLife = 0;

  // Procedural 3D Tractor Beam Assembly & Newtonian Force State
  private tractorBeamGroup!: THREE.Group;
  private tractorConeMesh!: THREE.Mesh;
  private tractorRings: THREE.Mesh[] = [];
  private tractorCursorOrb!: THREE.Mesh;
  private tractorStretchLine!: THREE.Line;
  private tractorStretchPosArr = new Float32Array(6);
  private tractorBeamColorNode = uniform(new THREE.Color(0x22d3ee));
  private isTractorDragging = false;
  private tractorGrabbedPlayer = false;
  private tractorCapturedEntityCount = 0;
  private tractorAnchor = new THREE.Vector3();
  private tractorTarget = new THREE.Vector3();
  private tractorPrevTarget = new THREE.Vector3();
  private tractorDragVel = new THREE.Vector3();
  private tractorDragDepthDist = 20;
  private tractorTelemetry: TractorBeamTelemetry = createIdleTractorTelemetry();
  private readonly _tractorField: ActiveFluidTractorField = {
    anchorX: 0,
    anchorY: 0,
    anchorZ: 0,
    targetX: 0,
    targetY: 0,
    targetZ: 0,
    dragVelX: 0,
    dragVelY: 0,
    dragVelZ: 0,
    radius: 2.5,
    beamPower: 1.5,
    stretchStrength: 0.68,
  };
  private readonly _tractorForceParams: TractorForceParams = {
    planetRadius: DEFAULT_PLANET_RADIUS,
    beamPower: 1.5,
    gravityCompFactor: 0.44,
    maxAccelG: 5.8,
    massKg: 1.0,
  };
  private readonly _tractorForceRes: TractorForceResult = {
    fx: 0,
    fy: 0,
    fz: 0,
    beamForceN: 0,
    gravityWeightN: 0,
    localGravityMs2: 0,
    loadRatio: 0,
    saturated: false,
  };
  private readonly _tractorRayPick: TractorRayPickResult = { hit: false, t: 0, distSq: 0 };
  private readonly _tractorTargetPt: Vec3Like = { x: 0, y: 0, z: 0 };
  private readonly _tractorPlaneHit: Vec3Like = { x: 0, y: 0, z: 0 };

  private thermalHotspots: ThermalHotspot[] = [];
  private onMaterialPicked: ((mat: MaterialId) => void) | null = null;
  private onSurveyAction:
    | ((action: {
        kind: SurveyToolKind;
        worldPos: [number, number, number];
        normal: [number, number, number];
        attitude: GeologicalAttitude;
        hasWater: boolean;
      }) => void)
    | null = null;
  private coordGridGroup!: THREE.Group;
  private coordGridBuiltRadius = 0;
  private surveyOverlayGroup!: THREE.Group;
  private lastHoveredWorldPos: [number, number, number] | null = null;
  private lastHoveredAttitude: GeologicalAttitude | null = null;

  // Input & Touch state
  private keys = new Set<string>();
  private jumpQueued = false;
  private pointerNDC = new THREE.Vector2(0, 0);
  private pointerActive = false;
  private isDraggingOrbit = false;
  private isSculpting = false;
  private lastToolActionAt = 0;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private brushCooldown = 0;

  private touchEnabled = false;
  private touchActionMode: 'sculpt' | 'look' = 'sculpt';
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualUp = false;
  private virtualDown = false;
  private activeTouches = new Map<number, { x: number; y: number }>();
  private prevPinchDist = 0;
  private gamepadMoveX = 0;
  private gamepadMoveY = 0;
  private gamepadRawCanonX = 0;
  private gamepadRawCanonY = 0;
  private gamepadMoveActive = false;
  private lastPlayerSurfaceNormal = new THREE.Vector3(0, 1, 0);
  private _gpLiveCamFwd = new THREE.Vector3(0, 0, -1);
  private gamepadAscend = false;
  private gamepadDescend = false;
  private gamepadSprint = false;
  private prevGamepadJumpDown = false;
  private gamepadJumpHoldSec = 0;
  private gamepadUiInputBlocked = false;
  private gamepadSculptHeld = false;
  private gpDiag: {
    blockedReason: GamepadBlockedReason;
    lastResetReason: string;
    pollCount: number;
    resetCount: number;
    disconnectBlipCount: number;
    zeroDropCount: number;
    dpadConflictCount: number;
    slotSwitchCount: number;
    wasConnected: boolean;
    lastConnectedIndex: number;
    gamepadId: string;
    connectedPadCount: number;
    mapping: string;
    lastTimestamp: number;
    lastTimestampChangeMs: number;
    tsStallMaxMs: number;
    axisIndices: { leftX: number; leftY: number; rightX: number; rightY: number; nonStandardFallback: boolean };
    rawLeftX: number;
    rawLeftY: number;
    rawAxes: number[];
    pressedButtonIndices: number[];
    lastActiveMovePower: number;
    prevMovePower: number;
    lastDropZeroAtMs: number;
    steadyHoldStartMs: number;
    steadyHoldAngleRad: number;
    steadyHoldMaxMs: number;
    minSpeedDuringHold: number;
    lastStallEventMs: number;
    lastSimDt: number;
    lastPlayerSpeed: number;
    recentEvents: string[];
  } = {
    blockedReason: 'none',
    lastResetReason: 'none',
    pollCount: 0,
    resetCount: 0,
    disconnectBlipCount: 0,
    zeroDropCount: 0,
    dpadConflictCount: 0,
    slotSwitchCount: 0,
    wasConnected: false,
    lastConnectedIndex: -1,
    gamepadId: '',
    connectedPadCount: 0,
    mapping: '',
    lastTimestamp: 0,
    lastTimestampChangeMs: 0,
    tsStallMaxMs: 0,
    axisIndices: { leftX: 0, leftY: 1, rightX: 2, rightY: 3, nonStandardFallback: false },
    rawLeftX: 0,
    rawLeftY: 0,
    rawAxes: [],
    pressedButtonIndices: [],
    lastActiveMovePower: 0,
    prevMovePower: 0,
    lastDropZeroAtMs: 0,
    steadyHoldStartMs: 0,
    steadyHoldAngleRad: 0,
    steadyHoldMaxMs: 0,
    minSpeedDuringHold: 0,
    lastStallEventMs: 0,
    lastSimDt: 0,
    lastPlayerSpeed: 0,
    recentEvents: [],
  };

  // Biological Multi-Viewpoint Compound Eye Atlas & Optical Composite
  private compoundEyeMicroCamera: THREE.PerspectiveCamera | null = null;
  private compoundEyeAtlas: {
    rt: THREE.RenderTarget;
    texNode: ReturnType<typeof tslTexture>;
    blitMat: THREE.MeshBasicNodeMaterial;
    quad: THREE.QuadMesh;
    w: number;
    h: number;
    nearest: boolean;
    uAspect: THREE.UniformNode<'float'>;
    uHexScale: THREE.UniformNode<'float'>;
    uMinIx: THREE.UniformNode<'float'>;
    uMaxIy: THREE.UniformNode<'float'>;
    uAtlasCols: THREE.UniformNode<'float'>;
    uAtlasRows: THREE.UniformNode<'float'>;
    uCellRes: THREE.UniformNode<'float'>;
    uCoverageNorm: THREE.UniformNode<'float'>;
    uLensDistortion: THREE.UniformNode<'float'>;
    uBrightnessVariance: THREE.UniformNode<'float'>;
    uSeptumWidth: THREE.UniformNode<'float'>;
  } | null = null;
  private cachedCompoundEyeLayout: CompoundEyeLayout | null = null;
  private cachedCompoundEyeLayoutKey = '';

  // Simulation state
  private phase: GamePhase = 'title';
  private simTimeSec = 0;
  private config: SandboxConfig = {
    tool: 'carve',
    material: MaterialId.Soil,
    brushRadius: 1.9,
    brushStrength: 1.85,
    gravityScale: 1.0,
    sunElevationDeg: 28,
    sunAzimuthDeg: 28,
    showGravityVectors: false,
    cameraMode: 'explorer',
    locomotionMode: 'walk_jetpack',
    perspectiveFov: 55,
    compoundEye: { ...DEFAULT_COMPOUND_EYE_CONFIG },
    playerScale: DEFAULT_PLAYER_SCALE,
    muted: false,
    simPaused: false,
    simSubsystems: { ...DEFAULT_SIM_SUBSYSTEMS },
    pauseModalLivePreview: false,
    lodMode: 'auto',
    lod0Dist: 38.0,
    lod1Dist: 56.0,
    wireframe: false,
    showChunkBounds: false,
    debugProbeEnabled: false,
    pointerMode: 'auto_tool',
    terrainRenderMode: 'smooth',
    smoothMeshAlgorithm: 'marching_cubes',
    blockyRenderAlgorithm: 'triangles',
    fluidRenderStyle: 'hybrid_surface',
    fluidSmoothScale: 1.0,
    renderResolutionScale: DEFAULT_RENDER_RESOLUTION_SCALE,
    adaptiveResolutionEnabled: true,
    gpuTimestampPollingEnabled: false,
    ddaMaxSteps: DEFAULT_DDA_MAX_STEPS,
    ddaDensityThreshold: DEFAULT_DDA_DENSITY_THRESHOLD,
    voxelEdgeWidth: DEFAULT_VOXEL_EDGE_WIDTH,
    surfaceNetsRelaxation: DEFAULT_SURFACE_NETS_RELAXATION,
    isoSurfaceLevel: DEFAULT_ISO_SURFACE_LEVEL,
    ssfrBlurRadius: DEFAULT_SSFR_BLUR_RADIUS,
    metaballIsoLevel: DEFAULT_METABALL_ISO_LEVEL,
    terrainOverlay: 'material',
    voxelEdges: true,
    coordSystem: 'geo_dd',
    showCoordGrid: false,
    enuOrigin: [DEFAULT_PLANET_RADIUS, 0, 0],
    atmosphere: { ...DEFAULT_ATMOS_CONFIG },
    thermal: { ...DEFAULT_THERMAL_CONFIG },
    renderQuality: { ...DEFAULT_RENDER_QUALITY },
    visualFilter: 'none',
    filterIntensity: 0.85,
    filterScale: 1.0,
    metabolismChannel: 'species',
    showCouplingZones: false,
    showFvmFluxVectors: true,
    showProtocell3d: true,
    showHoveredFvmVox: true,
    showFvmVoxelBlocks: true,
    gpuVoxelPipelineEnabled: true,
    gpuMultiphaseFluidEnabled: true,
    fluidGeoCouplingEnabled: true,
    magmaInjectionTempK: 1450,
    fluidPressureScale: 1.0,
    mouseSensitivity: 1.0,
    detailJoystickSensitivity: 1.0,
    cameraDamping: 1.0,
    fpsSpeedMult: 1.0,
    horizonStreamBudget: 1.0,
    orbitCameraUnlocked: false,
    smartCameraEnabled: true,
    showGyroscopeHud: true,
    gyroscopeStyle: DEFAULT_GYROSCOPE_STYLE,
    showEquipotentials: false,
    showRocheRings: true,
    showLagrangePoints: true,
    showOrbitTrails: true,
    showKeplerOrbits: true,
    visualStyle: 'original',
    macroShellEnabled: DEFAULT_PRECISION_LOD_SETTINGS.macroShellEnabled,
    macroFadeStartRatio: DEFAULT_PRECISION_LOD_SETTINGS.macroFadeStartRatio,
    macroFadeEndRatio: DEFAULT_PRECISION_LOD_SETTINGS.macroFadeEndRatio,
    macroBlendCurvePower: DEFAULT_PRECISION_LOD_SETTINGS.macroBlendCurvePower,
    sseLodPreset: 'uniform',
    sseTargetPx: DEFAULT_PRECISION_LOD_SETTINGS.sseTargetPx,
    sseHysteresisRatio: DEFAULT_PRECISION_LOD_SETTINGS.sseHysteresisRatio,
    lodHysteresisMeters: DEFAULT_PRECISION_LOD_SETTINGS.lodHysteresisMeters,
    frustumFovPadScale: DEFAULT_PRECISION_LOD_SETTINGS.frustumFovPadScale,
    frustumNearExemptSpans: DEFAULT_PRECISION_LOD_SETTINGS.frustumNearExemptSpans,
    minLodDepth: DEFAULT_PRECISION_LOD_SETTINGS.minLodDepth,
    maxLodDepth: DEFAULT_PRECISION_LOD_SETTINGS.maxLodDepth,
    streamMaxBuildPerFrame: DEFAULT_PRECISION_LOD_SETTINGS.streamMaxBuildPerFrame,
    streamTimeBudgetMs: DEFAULT_PRECISION_LOD_SETTINGS.streamTimeBudgetMs,
    geoCacheMaxEntries: DEFAULT_PRECISION_LOD_SETTINGS.geoCacheMaxEntries,
    shadowCastMaxDistRatio: DEFAULT_PRECISION_LOD_SETTINGS.shadowCastMaxDistRatio,
    shadowMaxLodLevel: DEFAULT_PRECISION_LOD_SETTINGS.shadowMaxLodLevel,
    lodHeatmapEnabled: false,
    gravityTimeScale: 1.0,
    gravitySubsteps: 2,
    gravityLaunchSpeedMult: 1.0,
    gravityLaunchComposition: 'silicate',
    gravityLaunchSpectral: 'G',
    gravityLaunchPlanetType: 'rocky',
    gravityLaunchHasRing: false,
    gravityFocusBodyId: null,
    lockedFrameBodyId: null,
    frameLockCorotating: false,
    showFrameAxes: true,
    celestialVoxelMode: 'all_voxels',
    celestialVoxelResolution: 14,
    galaxyGenStyle: 'random',
    language: 'zh_CN',
    keyBindings: { ...DEFAULT_KEY_BINDINGS },
    gamepadConfig: { ...DEFAULT_GAMEPAD_CONFIG },
    mouseConfig: { ...DEFAULT_MOUSE_CONFIG },
    touchOverlayConfig: { ...DEFAULT_TOUCH_CONFIG },
    stylusConfig: { pressureSensitivity: 1.0, palmRejection: true },
    remoteConfig: { ...DEFAULT_REMOTE_CONFIG },
  };

  private lastTime = 0;
  private telemetryTimer = 0.2;
  private fpsSmooth = 60;
  private frameTimeSmooth = 16.6;
  private simStepMsSmooth = 0;
  private pendingSingleStep = false;
  private terrainMeshForceDirty = false;
  private lastLandingPhysicsMs = 0;
  private backendDiagnostic: BackendDiagnosticInfo = createDefaultBackendDiagnostic();
  private perfTracker = new RollingPerfTracker(60);
  private gpuTimestampInFlight = false;
  private lastGpuTimestampPollMs = 0;
  private hasExplicitRenderQuality = false;
  private isMobileViewport = false;
  private adaptiveDprScale = 1.0;
  private stressAccumSec = 0;
  private recoveryAccumSec = 0;
  private appliedPixelRatio = 0;
  private readonly _idleTractorTelemetry: TractorBeamTelemetry = createIdleTractorTelemetry();
  private lastProbe: VoxelCellProbe | null = null;
  private raycaster = new THREE.Raycaster();

  // Pre-allocated scratch math objects (zero GC in render loop)
  private readonly _v1 = new THREE.Vector3();
  private readonly _v2 = new THREE.Vector3();
  private readonly _v3 = new THREE.Vector3();
  private readonly _v4 = new THREE.Vector3();
  private readonly _tanE = new THREE.Vector3();
  private readonly _tanN = new THREE.Vector3();
  private readonly _v2Center = new THREE.Vector2(0, 0);
  private readonly _m4 = new THREE.Matrix4();
  private readonly _q1 = new THREE.Quaternion();
  private readonly _s1 = new THREE.Vector3();
  private readonly _euler = new THREE.Euler();
  private readonly _grav: Vec3Like = { x: 0, y: 0, z: 0 };
  private readonly _upLike: Vec3Like = { x: 0, y: 1, z: 0 };
  private readonly _fwdLike: Vec3Like = { x: 0, y: 0, z: -1 };
  private readonly _rightLike: Vec3Like = { x: 1, y: 0, z: 0 };
  private readonly _normalArr: [number, number, number] = [0, 1, 0];

  constructor(
    container: HTMLElement,
    onTelemetry: (t: SandboxTelemetry) => void,
    initialConfig?: Partial<SandboxConfig>,
    initialSeed?: Partial<PlanetSeedConfig>,
    options?: { deferInitialPlanet?: boolean },
  ) {
    this.container = container;
    this.onTelemetry = onTelemetry;
    this.hasExplicitRenderQuality = Boolean(initialConfig?.renderQuality);
    if (initialConfig) {
      this.config = { ...this.config, ...initialConfig };
    }
    this.hasWorld = !options?.deferInitialPlanet;
    this.planet = new VoxelPlanet(initialSeed ?? 202611, {
      skipGenerate: !this.hasWorld,
    });
    this.fluid = new FluidSim();
    if (this.hasWorld) {
      this.fluid.seedInitialLakes(this.planet);
    }
    this.sound = new SoundEngine();
    this.sound.setMuted(this.config.muted);

    this.gravitySandbox = new GravitySandboxEngine(this.getGravityParams());
    this.rebuildChunkCenters();
    if (this.hasWorld) {
      this.initLifecycleFromCurrentPlanet();
      this.bindMetabolismToCurrentPlanet();
      this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
    }
  }

  private getPlanetScale(): number {
    return Math.max(this.planet.baseRadius / 13.0, 0.005);
  }

  private getPlayerMetrics() {
    return computeCharacterScaleMetrics(
      this.getPlanetScale(),
      this.config.playerScale,
      this.config.gravityScale,
      this.planet.nativeVoxelSize,
    );
  }

  private ensureMacroChunkCapacity(): void {
    const needed = this.planet.totalChunks;
    if (this.chunkLod.length === needed) return;

    for (const m of this.chunkMeshes) {
      if (m) {
        this.scene?.remove(m);
        m.geometry.dispose();
      }
    }
    this.chunkMeshes = new Array(needed).fill(null);
    this.chunkLod = new Int8Array(needed).fill(-1);
    this.chunkCenters = new Float32Array(needed * 3);
    if (this.chunkBoundsLines) {
      this.chunkBoundsLines.geometry.setDrawRange(0, 0);
    }
    this.lodCounts = [0, 0, 0, needed];
    this.activeChunks = 0;
    this.totalTerrainVertices = 0;
    this.chunkBoundsDirty = true;
  }

  private rebuildChunkCenters(): void {
    this.ensureMacroChunkCapacity();
    const n = this.planet.chunksPerAxis;
    for (let cz = 0; cz < n; cz++) {
      for (let cy = 0; cy < n; cy++) {
        for (let cx = 0; cx < n; cx++) {
          const ci = this.planet.chunkIndex(cx, cy, cz);
          const [wx, wy, wz] = this.planet.chunkCenterWorld(cx, cy, cz);
          this.chunkCenters[ci * 3] = wx;
          this.chunkCenters[ci * 3 + 1] = wy;
          this.chunkCenters[ci * 3 + 2] = wz;
        }
      }
    }
  }

  private syncScaleDependentRig(): void {
    const scale = this.getPlanetScale();
    this.planetRadiusNode.value = this.planet.baseRadius;
    if (this.camera) {
      this.camera.near = Math.max(0.02, 0.15 * scale);
      this.camera.far = Math.max(280, 280 * scale);
      this.camera.updateProjectionMatrix();
    }
    if (this.atmoMesh) {
      const atmoHeightScale =
        1.0 + Math.max(0.05, this.config.atmosphere.scaleHeightRatio) * 1.4;
      this.atmoMesh.scale.setScalar(scale * (atmoHeightScale / 1.196));
    }
    if (this.atmoInnerMesh) {
      this.atmoInnerMesh.scale.setScalar(scale);
    }
    if (this.cloudShellMesh) {
      const cloudRScale =
        (this.planet.baseRadius * (1 + this.config.atmosphere.cloudAltitudeRatio)) /
        15.2;
      this.cloudShellMesh.scale.setScalar(cloudRScale);
    }
    if (this.starPoints) {
      this.starPoints.scale.setScalar(scale);
    }
    if (this.skyNebulaMesh) {
      this.skyNebulaMesh.scale.setScalar(scale);
    }
    if (this.sunOrbMesh) {
      this.sunOrbMesh.scale.setScalar(scale);
    }
    if (this.moonGroup) {
      this.moonGroup.scale.setScalar(scale);
      this.moonGroup.position.y = 14 * scale;
    }
    if (this.sunLight) {
      const d = 21.5 * scale;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.near = Math.max(0.1, 2 * scale);
      this.sunLight.shadow.camera.far = Math.max(30, 88 * scale);
      this.sunLight.shadow.normalBias = 0.035 * scale;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }
    if (this.rimLight) {
      this.rimLight.position.set(-28 * scale, -12 * scale, -26 * scale);
    }
    this.orbitDistance = 30.5 * scale;
    this.camDistance = this.getPlayerMetrics().defaultExplorerCamDist;
    this.fpsSpeed = 12.0 * scale;
    this.detailViewDist = 14.0 * scale;
    this.landingOrbitDist = 30.5 * scale;
    this.perspDist = 28.0 * scale;
    this.perspTarget.set(0, 0, 0);
    this.syncEnvironmentUniforms();
    this.syncOceanSeaMeshScale();
    this.updateCloudPuffs(0);
    this.updateSunDirection();
    this.rebuildCoordGridOverlay();
  }

  public async init(): Promise<void> {
    this.isSoftware = detectSoftwareRenderer();
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x040711);

    const scale = this.getPlanetScale();
    this.camera = new THREE.PerspectiveCamera(
      52,
      w / h,
      Math.max(0.02, 0.15 * scale),
      Math.max(280, 280 * scale),
    );
    this.camera.position.set(16 * scale, 20 * scale, 22 * scale);

    this.renderer = new THREE.WebGPURenderer({
      antialias: !this.isSoftware,
      powerPreference: 'high-performance',
      trackTimestamp: true,
    });
    this.isMobileViewport = detectMobileTouchViewport();
    const initialDpr = computeEffectiveDprWithScale({
      rawDevicePixelRatio:
        typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1,
      isMobile: this.isMobileViewport,
      isSoftware: this.isSoftware,
      adaptiveScale: this.adaptiveDprScale,
      adaptiveEnabled: this.config.adaptiveResolutionEnabled ?? true,
      resolutionScale: this.config.renderResolutionScale,
    });
    this.appliedPixelRatio = initialDpr;
    this.renderer.setPixelRatio(initialDpr);
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    canvas.style.touchAction = 'none';
    this.container.appendChild(canvas);

    await this.renderer.init();
    if (this.isDisposed) return;

    await this.inspectAndRecordBackendDiagnostic();

    const isWebGpuActive = this.backendDiagnostic.backend === 'WebGPU';
    const effectiveSoftware =
      !isWebGpuActive && (this.isSoftware || this.backendDiagnostic.isSoftwareRenderer);
    if (effectiveSoftware && this.config.renderQuality.preset !== 'performance') {
      this.config.renderQuality = resolveDefaultLiveQualityConfig({
        isSoftware: true,
        isMobile: this.isMobileViewport,
      });
    } else if (!this.hasExplicitRenderQuality && !isWebGpuActive && this.isMobileViewport) {
      this.config.renderQuality = resolveDefaultLiveQualityConfig({
        isSoftware: false,
        isMobile: true,
      });
    }

    try {
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      const envScene = new RoomEnvironment();
      const envRT = pmrem.fromScene(envScene, 0.04);
      this.scene.environment = envRT.texture;
      this.scene.environmentIntensity = this.config.renderQuality.pbrEnhanced ? 0.42 : 0.24;
      envScene.dispose();
      pmrem.dispose();
    } catch {
      // Safe fallback
    }

    this.setupLighting();
    this.setupSpaceBackdrop();
    this.setupGenerationCoreRig();

    // Always enable WebGPU Compute (64^3 = 262k voxels) when WebGPU backend is active and storage limits permit
    const hardwareWebGpu = isWebGpuActive;
    if (hardwareWebGpu) {
      this.ensureWebGpuDeviceErrorListener();
    }
    const { maxComputeStorage, maxFragStorage } = this.getWebGpuStorageLimits();
    const webGpuFvmOk =
      hardwareWebGpu &&
      !this.metabolismFaulted &&
      maxComputeStorage >= 8 &&
      maxFragStorage >= FVM_FRAGMENT_STORAGE_BUFFER_COUNT;
    this.metabolism.configureComputeBackend(
      webGpuFvmOk,
      webGpuFvmOk ? 64 : 24,
      webGpuFvmOk ? 'webgpu' : 'cpu',
      webGpuFvmOk ? this.renderer : null,
    );

    if (hardwareWebGpu) {
      this.initGpuVoxelAndFluidPipelines();
    }

    this.setupMaterials();
    this.highResGroup = new THREE.Group();
    this.scene.add(this.highResGroup);
    this.setupChunkBoundsOverlay();
    this.setupMetabolismOverlays();
    this.setupCoordGridOverlay();
    this.setupSurveyOverlayGroup();
    this.setupDirectorGizmoGroup();
    this.setupFluidMeshes();
    this.setupPlayer();
    this.setupGravityVisualizer();
    this.setupGravitySandboxVisuals();
    this.setupBrushAndDebris();

    this.syncScaleDependentRig();
    if (this.hasWorld) {
      this.resetPlayerToSpawn();
      this.rebuildAllChunks();
      this.rebuildWaterMesh();
      this.syncGpuPipelinesFullPlanet();
      this.setPlanetRigVisible(true);
    } else {
      this.setPlanetRigVisible(false);
    }

    this.applyShadowQualitySettings();
    this.syncRenderPipeline(false);

    this.bindEvents();
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.handleResize();
      });
      this.resizeObserver.observe(this.container);
    }
    this.emitTelemetrySnapshot();
    this.lastTime = performance.now();
    this.scheduleNextFrame();
  }

  private async inspectAndRecordBackendDiagnostic(): Promise<void> {
    const backendObj = this.renderer?.backend as
      | {
          isWebGPUBackend?: boolean;
          isWebGLBackend?: boolean;
          compatibilityMode?: boolean;
          trackTimestamp?: boolean;
          device?: {
            adapterInfo?: {
              vendor?: string;
              architecture?: string;
              device?: string;
              description?: string;
            };
            limits?: { maxTextureDimension2D?: number };
          };
          gl?: WebGL2RenderingContext;
        }
      | undefined;

    const isWebGPUBackend = Boolean(backendObj?.isWebGPUBackend);
    const navGpu =
      typeof navigator !== 'undefined'
        ? (
            navigator as Navigator & {
              gpu?: {
                requestAdapter?: (opts?: unknown) => Promise<{
                  info?: {
                    vendor?: string;
                    architecture?: string;
                    device?: string;
                    description?: string;
                    isFallbackAdapter?: boolean;
                  };
                } | null>;
              };
            }
          ).gpu
        : undefined;
    const navigatorGpuAvailable = Boolean(navGpu);

    let adapterLabel = '';
    let adapterVendor = '';
    let adapterArchitecture = '';
    let fallbackProbeReason = '';
    let maxTextureDim = 8192;
    let isSoftwareAdapter = false;

    if (isWebGPUBackend) {
      const devInfo = backendObj?.device?.adapterInfo;
      if (devInfo) {
        adapterVendor = devInfo.vendor || '';
        adapterArchitecture = devInfo.architecture || '';
        adapterLabel = devInfo.description || devInfo.device || devInfo.vendor || 'WebGPU GPU';
      }
      if (backendObj?.device?.limits?.maxTextureDimension2D) {
        maxTextureDim = backendObj.device.limits.maxTextureDimension2D;
      }
      if (navGpu?.requestAdapter) {
        try {
          const adapter = await navGpu.requestAdapter({ powerPreference: 'high-performance' });
          if (adapter?.info) {
            adapterVendor = adapter.info.vendor || adapterVendor;
            adapterArchitecture = adapter.info.architecture || adapterArchitecture;
            adapterLabel =
              adapter.info.description || adapter.info.device || adapter.info.vendor || adapterLabel;
          }
        } catch {
          // Safe optional metadata lookup
        }
      }
      // Never mark an active WebGPU device as CPU fallback solely via isFallbackAdapter heuristics
      isSoftwareAdapter = isSoftwareAdapterString(adapterLabel);
    } else {
      const gl = backendObj?.gl;
      if (gl) {
        try {
          const dbg = gl.getExtension('WEBGL_debug_renderer_info');
          adapterLabel = dbg
            ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '')
            : String(gl.getParameter(gl.RENDERER) || 'WebGL2');
          adapterVendor = dbg
            ? String(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '')
            : String(gl.getParameter(gl.VENDOR) || '');
          const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
          if (typeof maxTex === 'number' && maxTex > 512) {
            maxTextureDim = maxTex;
          }
        } catch {
          adapterLabel = 'WebGL2 Context';
        }
      }

      if (!navigatorGpuAvailable) {
        fallbackProbeReason =
          '浏览器或当前运行上下文未暴露 WebGPU (navigator.gpu 缺失)，已自动降级为 WebGL2 兼容渲染后端。';
      } else if (navGpu?.requestAdapter) {
        try {
          const probeAdapter = await navGpu.requestAdapter({
            powerPreference: 'high-performance',
          });
          if (!probeAdapter) {
            fallbackProbeReason =
              '无法获取可用的 WebGPU 硬件适配器 (requestAdapter 返回 null)，已自动降级为 WebGL2 渲染后端。';
          } else if (probeAdapter.info?.isFallbackAdapter) {
            isSoftwareAdapter = true;
            fallbackProbeReason =
              '浏览器仅提供了 WebGPU 回退/软件适配器且硬件初始化未通过，已自动降级为 WebGL2 后端。';
          } else {
            fallbackProbeReason =
              'WebGPU 设备或着色器特性初始化失败，Three.js 已自动回退至 WebGL2 兼容后端。';
          }
        } catch {
          fallbackProbeReason =
            '请求 WebGPU 适配器时发生异常，已自动降级为 WebGL2 渲染后端。';
        }
      }
    }

    this.isSoftware = isSoftwareAdapter;
    this.backendDiagnostic = classifyBackendDiagnostic({
      isWebGPUBackend,
      navigatorGpuAvailable,
      webgpuAttempted: true,
      isCompatibilityMode: Boolean(backendObj?.compatibilityMode),
      isSoftwareRenderer: isSoftwareAdapter,
      gpuTimestampSupported: Boolean(backendObj?.trackTimestamp),
      adapterLabel,
      adapterVendor,
      adapterArchitecture,
      fallbackProbeReason,
      maxTextureDim,
    });

    void probeHardwareVideoEncoders(1920, 1080, 60).then((caps) => {
      if (!this.isDisposed) {
        this.hardwareEncoderCaps = caps;
      }
    });

    if (this.backendDiagnostic.isDowngraded) {
      console.warn(
        `[TerraSphere] 渲染后端已降级 (${this.backendDiagnostic.backend}): ${this.backendDiagnostic.downgradeReason}`,
      );
    }
  }

  private getGravityParams(): PlanetaryGravityParams {
    return {
      referenceRadius: this.planet.baseRadius,
      surfaceGravity: EARTH_SURFACE_GRAVITY * this.config.gravityScale,
    };
  }

  private setupLighting(): void {
    this.hemiLight = new THREE.HemisphereLight(0x7cc4ff, 0x12182b, 0.52);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 3.25);
    this.sunLight.castShadow = true;
    const mapSize = resolveShadowMapSize(
      this.config.renderQuality.shadowQuality,
      this.backendDiagnostic.maxTextureDim,
      this.isSoftware,
    );
    this.currentShadowMapSize = mapSize;
    this.sunLight.shadow.mapSize.set(mapSize, mapSize);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 88;
    const d = 21.5;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.00045;
    this.sunLight.shadow.normalBias = 0.03;
    this.sunLight.shadow.radius = 2.2;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 0.65);
    this.rimLight.position.set(-28, -12, -26);
    this.scene.add(this.rimLight);
  }

  private setupSpaceBackdrop(): void {
    // Deep-space Milky Way galactic band + nebula dome centered on camera
    const skyNebGeo = new THREE.SphereGeometry(2600, 32, 24);
    const skyNebMat = new THREE.MeshBasicNodeMaterial();
    skyNebMat.colorNode = Fn(() => {
      const pDir = positionLocal.normalize();
      const galLat = pDir.x.mul(0.28).add(pDir.y.mul(0.88)).add(pDir.z.mul(-0.38));
      const band = pow(float(1.0).sub(tslClamp(abs(galLat), 0.0, 1.0)), float(4.2));
      const cloudA = sin(pDir.x.mul(4.8).add(pDir.z.mul(3.9)))
        .mul(cos(pDir.y.mul(4.3).sub(pDir.x.mul(2.9))))
        .mul(0.5)
        .add(0.5);
      const cloudB = sin(pDir.z.mul(9.2).sub(pDir.y.mul(6.4))).mul(0.5).add(0.5);
      const dustMask = band.mul(mix(float(0.35), float(1.0), cloudA.mul(0.65).add(cloudB.mul(0.35))));
      const baseDeep = color(0x040711);
      const blueDust = color(0x10284e);
      const warmCore = color(0x3a2033);
      return mix(baseDeep, mix(blueDust, warmCore, cloudB.mul(0.45)), tslClamp(dustMask, 0.0, 1.0));
    })();
    const nebIntNode = this.nebulaIntensityNode;
    skyNebMat.opacityNode = Fn(() => {
      const pDir = positionLocal.normalize();
      const galLat = pDir.x.mul(0.28).add(pDir.y.mul(0.88)).add(pDir.z.mul(-0.38));
      const band = pow(float(1.0).sub(tslClamp(abs(galLat), 0.0, 1.0)), float(3.4));
      return band.mul(0.42).add(0.05).mul(nebIntNode);
    })();
    skyNebMat.side = THREE.BackSide;
    skyNebMat.transparent = true;
    skyNebMat.depthWrite = false;
    skyNebMat.depthTest = false;
    this.skyNebulaMesh = new THREE.Mesh(skyNebGeo, skyNebMat);
    this.skyNebulaMesh.renderOrder = -30;
    this.skyNebulaMesh.frustumCulled = false;
    this.scene.add(this.skyNebulaMesh);

    // Rich 6,000-star Milky Way + isotropic sky sphere with Morgan-Keenan spectral colors
    const starCount = 6000;
    const pos = new Float32Array(starCount * 3);
    const col = new Float32Array(starCount * 3);
    // Orthonormal basis for tilted galactic plane (normal ~ normalize(0.28, 0.88, -0.38))
    const gx = new THREE.Vector3(0.92, -0.29, 0.26).normalize();
    const gz = new THREE.Vector3(0.28, 0.88, -0.38).normalize();
    const gy = new THREE.Vector3().crossVectors(gz, gx).normalize();

    for (let i = 0; i < starCount; i++) {
      const inBand = i < starCount * 0.68;
      const theta = Math.random() * Math.PI * 2;
      let latSin: number;
      if (inBand) {
        // Concentrated near galactic equator (+/- ~18 deg Gaussian-like)
        const u1 = (Math.random() + Math.random() + Math.random()) / 3 - 0.5;
        latSin = clamp(u1 * 0.58, -0.96, 0.96);
      } else {
        latSin = 2 * Math.random() - 1;
      }
      const latCos = Math.sqrt(Math.max(0, 1 - latSin * latSin));
      const rad = 1800 + Math.random() * 650;
      const cx = latCos * Math.cos(theta);
      const cy = latCos * Math.sin(theta);
      const cz = latSin;

      pos[i * 3] = rad * (gx.x * cx + gy.x * cy + gz.x * cz);
      pos[i * 3 + 1] = rad * (gx.y * cx + gy.y * cy + gz.y * cz);
      pos[i * 3 + 2] = rad * (gx.z * cx + gy.z * cy + gz.z * cz);

      const mk = Math.random();
      const bright = Math.pow(Math.random(), 1.45) * 0.82 + 0.26;
      if (mk < 0.14) {
        // O/B blue-white giant stars
        col[i * 3] = bright * 0.72;
        col[i * 3 + 1] = bright * 0.86;
        col[i * 3 + 2] = bright * 1.1;
      } else if (mk < 0.52) {
        // A/F crisp white stars
        col[i * 3] = bright * 0.96;
        col[i * 3 + 1] = bright * 0.98;
        col[i * 3 + 2] = bright * 1.02;
      } else if (mk < 0.8) {
        // G warm yellow stars
        col[i * 3] = bright * 1.04;
        col[i * 3 + 1] = bright * 0.93;
        col[i * 3 + 2] = bright * 0.74;
      } else {
        // K/M orange-amber stars
        col[i * 3] = bright * 1.06;
        col[i * 3 + 1] = bright * 0.72;
        col[i * 3 + 2] = bright * 0.52;
      }
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const starMat = new THREE.PointsNodeMaterial();
    starMat.vertexColors = true;
    starMat.sizeNode = float(2.2);
    starMat.colorNode = vertexColor();
    starMat.depthWrite = false;
    starMat.depthTest = false;
    this.starPoints = new THREE.Points(starGeo, starMat);
    this.starPoints.renderOrder = -25;
    this.starPoints.frustumCulled = false;
    this.scene.add(this.starPoints);

    // Mid-depth 3D parallax deep-space star dust layer for lush cosmos depth
    const dustCount = 1600;
    const dPos = new Float32Array(dustCount * 3);
    const dCol = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      const u = Math.random() * Math.PI * 2;
      const rad = 120 + Math.pow(Math.random(), 0.72) * 1150;
      const spreadY = (Math.random() + Math.random() - 1) * (120 + rad * 0.24);
      dPos[i * 3] = Math.cos(u) * rad;
      dPos[i * 3 + 1] = spreadY;
      dPos[i * 3 + 2] = Math.sin(u) * rad;
      const tint = Math.random();
      const br = 0.22 + Math.random() * 0.45;
      if (tint < 0.4) {
        dCol[i * 3] = br * 0.55;
        dCol[i * 3 + 1] = br * 0.85;
        dCol[i * 3 + 2] = br * 1.15;
      } else if (tint < 0.75) {
        dCol[i * 3] = br * 0.72;
        dCol[i * 3 + 1] = br * 0.65;
        dCol[i * 3 + 2] = br * 1.05;
      } else {
        dCol[i * 3] = br * 1.1;
        dCol[i * 3 + 1] = br * 0.82;
        dCol[i * 3 + 2] = br * 0.52;
      }
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dPos, 3));
    dustGeo.setAttribute('color', new THREE.BufferAttribute(dCol, 3));
    const dustMat = new THREE.PointsNodeMaterial();
    dustMat.vertexColors = true;
    dustMat.sizeNode = float(1.7);
    dustMat.colorNode = vertexColor();
    dustMat.transparent = true;
    dustMat.opacityNode = float(0.55);
    dustMat.depthWrite = false;
    dustMat.blending = THREE.AdditiveBlending;
    this.cosmosDustPoints = new THREE.Points(dustGeo, dustMat);
    this.cosmosDustPoints.frustumCulled = false;
    this.cosmosDustPoints.renderOrder = -12;
    this.scene.add(this.cosmosDustPoints);

    const sunOrbGeo = new THREE.SphereGeometry(2.4, 24, 24);
    const sunOrbMat = new THREE.MeshBasicNodeMaterial();
    sunOrbMat.colorNode = color(0xfffae0).mul(2.2);
    this.sunOrbMesh = new THREE.Mesh(sunOrbGeo, sunOrbMat);
    this.scene.add(this.sunOrbMesh);

    this.moonGroup = new THREE.Group();
    const moonGeo = new THREE.SphereGeometry(2.2, 28, 28);
    const moonMat = new THREE.MeshStandardNodeMaterial();
    moonMat.colorNode = Fn(() => {
      const n = sin(positionLocal.x.mul(3.1))
        .mul(cos(positionLocal.y.mul(2.7)))
        .mul(sin(positionLocal.z.mul(3.5)))
        .mul(0.5)
        .add(0.5);
      return mix(color(0x64748b), color(0xbac6d9), n);
    })();
    moonMat.roughnessNode = float(0.92);
    moonMat.metalnessNode = float(0.02);
    this.moonGroup.add(new THREE.Mesh(moonGeo, moonMat));
    this.moonGroup.position.set(-34, 14, -26);
    this.scene.add(this.moonGroup);

    // Outer Rayleigh + Mie Sunset Atmospheric Limb Scattering Shell
    const atmoGeo = new THREE.SphereGeometry(18.2, 48, 48);
    this.atmosphereMat = new THREE.MeshBasicNodeMaterial();
    const sunDirNode = this.sunDirNode;
    const atmoEnabledNode = this.atmoEnabledNode;
    const atmoDensityNode = this.atmoDensityNode;
    const rayleighNode = this.rayleighNode;
    const mieNode = this.mieNode;

    this.atmosphereMat.colorNode = Fn(() => {
      const sunDot = normalWorld.dot(sunDirNode);
      const dayPhase = sunDot.mul(0.5).add(0.5);
      const rayleighCol = color(0x38bdf8).mul(rayleighNode);
      const deepSky = color(0x0369a1);
      const twilightCol = color(0xf97316).mul(mieNode.mul(0.9).add(0.25));
      const nightCol = color(0x071226);

      // Mie forward/terminator amber scattering band around sunDot ≈ 0
      const terminatorBand = pow(
        float(1.0).sub(tslClamp(abs(sunDot), 0.0, 1.0)),
        float(3.2),
      ).mul(tslClamp(mieNode, 0.0, 2.5));

      const skyBase = mix(nightCol, mix(deepSky, rayleighCol, smoothstep(0.4, 0.9, dayPhase)), smoothstep(0.16, 0.56, dayPhase));
      return mix(skyBase, twilightCol, tslClamp(terminatorBand.mul(0.78), 0.0, 0.85));
    })();

    this.atmosphereMat.opacityNode = Fn(() => {
      const viewDir = positionViewDirection.transformDirection(cameraWorldMatrix);
      const fres = pow(float(1.0).sub(abs(normalWorld.dot(viewDir))), float(2.8));
      const sunDot = normalWorld.dot(sunDirNode).mul(0.5).add(0.5);
      const densScale = tslClamp(atmoDensityNode.mul(0.75).add(0.25), 0.0, 2.2);
      return fres
        .mul(smoothstep(0.12, 0.88, sunDot).mul(0.46).add(0.06))
        .mul(densScale)
        .mul(atmoEnabledNode)
        .mul(this.legacyAtmoShellScaleNode);
    })();
    this.atmosphereMat.transparent = true;
    this.atmosphereMat.depthWrite = false;
    this.atmosphereMat.side = THREE.BackSide;
    this.atmoMesh = new THREE.Mesh(atmoGeo, this.atmosphereMat);
    this.atmoMesh.scale.setScalar(this.planet.baseRadius / 13.0);
    this.scene.add(this.atmoMesh);

    // Inner Aerial-Perspective Haze Shell (FrontSide)
    const atmoInnerGeo = new THREE.SphereGeometry(15.6, 40, 40);
    const atmoInnerMat = new THREE.MeshBasicNodeMaterial();
    atmoInnerMat.colorNode = Fn(() => {
      const sunDot = normalWorld.dot(sunDirNode);
      const daySky = color(0x7dd3fc).mul(rayleighNode);
      const sunsetGlow = color(0xfb923c).mul(mieNode);
      const term = pow(float(1.0).sub(tslClamp(abs(sunDot), 0.0, 1.0)), float(4.0));
      return mix(daySky, sunsetGlow, tslClamp(term.mul(0.65), 0.0, 0.8));
    })();
    atmoInnerMat.opacityNode = Fn(() => {
      const viewDir = positionViewDirection.transformDirection(cameraWorldMatrix);
      const grazing = pow(float(1.0).sub(tslClamp(abs(normalWorld.dot(viewDir)), 0.0, 1.0)), float(4.0));
      const sunVis = smoothstep(-0.25, 0.55, normalWorld.dot(sunDirNode));
      return grazing
        .mul(sunVis)
        .mul(tslClamp(atmoDensityNode, 0.0, 2.5))
        .mul(0.22)
        .mul(atmoEnabledNode)
        .mul(this.legacyAtmoShellScaleNode);
    })();
    atmoInnerMat.transparent = true;
    atmoInnerMat.depthWrite = false;
    this.atmoInnerMesh = new THREE.Mesh(atmoInnerGeo, atmoInnerMat);
    this.atmoInnerMesh.scale.setScalar(this.planet.baseRadius / 13.0);
    this.scene.add(this.atmoInnerMesh);

    // Animated Spherical Cloud Canopy Layer (Coriolis Zonal Bands & Cyclone Swirls)
    const cloudGeo = new THREE.SphereGeometry(15.2, 56, 40);
    this.cloudShellMat = new THREE.MeshStandardNodeMaterial();
    const simTimeNode = this.simTimeNode;
    const windSpeedNode = this.windSpeedNode;
    const cloudCoverNode = this.cloudCoverNode;

    const cloudDensityField = Fn(() => {
      const p = positionLocal.normalize();
      const latBand = sin(p.y.mul(5.5));
      const drift = simTimeNode.mul(windSpeedNode).mul(0.085);
      const swirlX = p.x.mul(cos(drift.mul(1.2).add(latBand.mul(0.45)))).sub(
        p.z.mul(sin(drift.mul(1.2).add(latBand.mul(0.45)))),
      );
      const swirlZ = p.x.mul(sin(drift.mul(1.2).add(latBand.mul(0.45)))).add(
        p.z.mul(cos(drift.mul(1.2).add(latBand.mul(0.45)))),
      );

      const n1 = sin(swirlX.mul(4.2).add(cos(p.y.mul(5.1)).mul(1.4)))
        .mul(cos(swirlZ.mul(3.9).sub(p.y.mul(4.3))))
        .mul(0.5)
        .add(0.5);
      const n2 = sin(swirlX.mul(9.5).sub(drift.mul(2.1)).add(p.y.mul(7.0)))
        .mul(cos(swirlZ.mul(8.8).add(p.y.mul(6.4))))
        .mul(0.5)
        .add(0.5);
      const fbm = n1.mul(0.68).add(n2.mul(0.32));
      const coverNorm = tslClamp(cloudCoverNode, 0.0, 2.0);
      const thresh = float(1.0).sub(tslClamp(coverNorm.mul(0.55), 0.0, 0.98));
      return smoothstep(thresh.sub(0.16), thresh.add(0.22), fbm).mul(
        tslClamp(coverNorm, 0.0, 1.45),
      );
    });

    this.cloudShellMat.colorNode = Fn(() => {
      const sunDot = normalWorld.dot(sunDirNode);
      const dayCloud = color(0xf8fafc);
      const sunsetCloud = color(0xfdba74);
      const nightCloud = color(0x1e293b);
      const rimTerm = pow(float(1.0).sub(tslClamp(abs(sunDot), 0.0, 1.0)), float(4.2)).mul(
        mieNode,
      );
      const litCol = mix(dayCloud, sunsetCloud, tslClamp(rimTerm.mul(0.65), 0.0, 0.85));
      return mix(nightCloud, litCol, smoothstep(-0.22, 0.35, sunDot));
    })();
    this.cloudShellMat.roughnessNode = float(0.92);
    this.cloudShellMat.metalnessNode = float(0.0);
    this.cloudShellMat.opacityNode = Fn(() => {
      const c = cloudDensityField();
      return tslClamp(c.mul(0.68), 0.0, 0.94).mul(atmoEnabledNode);
    })();
    this.cloudShellMat.transparent = true;
    this.cloudShellMat.depthWrite = false;
    this.cloudShellMat.side = THREE.DoubleSide;
    this.cloudShellMesh = new THREE.Mesh(cloudGeo, this.cloudShellMat);
    this.scene.add(this.cloudShellMesh);

    // Volumetric 3D Cloud Billow Clusters (InstancedMesh orbiting with Coriolis wind)
    const puffGeo = new THREE.IcosahedronGeometry(0.95, 1);
    const puffMat = new THREE.MeshStandardNodeMaterial();
    puffMat.colorNode = Fn(() => {
      const sunDot = normalWorld.dot(sunDirNode).mul(0.5).add(0.5);
      return mix(color(0x94a3b8), color(0xffffff), smoothstep(0.25, 0.85, sunDot));
    })();
    puffMat.roughnessNode = float(0.9);
    puffMat.metalnessNode = float(0.0);
    puffMat.opacityNode = float(0.76);
    puffMat.transparent = true;
    this.cloudPuffsMesh = new THREE.InstancedMesh(puffGeo, puffMat, this.CLOUD_PUFF_COUNT);
    this.cloudPuffsMesh.castShadow = !this.isSoftware;
    this.cloudPuffsMesh.receiveShadow = false;
    this.cloudPuffsMesh.frustumCulled = false;

    this.cloudSeeds = [];
    for (let i = 0; i < this.CLOUD_PUFF_COUNT; i++) {
      // Deterministic cloud cluster layout distributed along tropical/mid-latitude belts
      const golden = i * 2.3999632;
      const band = ((i % 7) - 3) * 0.24 + Math.sin(i * 1.7) * 0.12;
      this.cloudSeeds.push({
        lat: clamp(band, -1.2, 1.2),
        lon: (golden % (Math.PI * 2)) - Math.PI,
        altJitter: (Math.sin(i * 3.1) * 0.5 + 0.5) * 0.04,
        sx: 1.15 + (i % 3) * 0.48,
        sy: 0.42 + (i % 2) * 0.16,
        sz: 0.85 + ((i + 1) % 3) * 0.38,
        phase: i * 0.73,
      });
    }
    this.scene.add(this.cloudPuffsMesh);
  }

  private setupGenerationCoreRig(): void {
    this.genCoreGroup = new THREE.Group();
    const coreGeo = new THREE.SphereGeometry(1, 32, 24);
    const coreMat = new THREE.MeshStandardNodeMaterial();
    coreMat.colorNode = color(0x38bdf8);
    coreMat.emissiveNode = color(0x0ea5e9).mul(1.65);
    coreMat.roughnessNode = float(0.28);
    coreMat.metalnessNode = float(0.15);
    this.genCoreMesh = new THREE.Mesh(coreGeo, coreMat);
    this.genCoreGroup.add(this.genCoreMesh);

    const cageGeo = new THREE.IcosahedronGeometry(1.16, 2);
    const cageMat = new THREE.MeshBasicNodeMaterial();
    cageMat.colorNode = color(0x7dd3fc);
    cageMat.wireframe = true;
    cageMat.transparent = true;
    cageMat.opacity = 0.42;
    this.genCageMesh = new THREE.Mesh(cageGeo, cageMat);
    this.genCoreGroup.add(this.genCageMesh);

    this.genCoreGroup.visible = false;
    this.scene.add(this.genCoreGroup);
  }

  private createTerrainMaterial(): THREE.MeshPhysicalNodeMaterial | THREE.MeshBasicNodeMaterial {
    const activeStyle = resolveVisualStyleMode(this.config.visualStyle);
    const mat =
      activeStyle === 'cartoon'
        ? new THREE.MeshBasicNodeMaterial()
        : new THREE.MeshPhysicalNodeMaterial();
    mat.vertexColors = true;
    mat.wireframe = this.config.wireframe;

    const matPropsAttr = attribute('aMatProps', 'vec3');
    const sunDirNode = this.sunDirNode;
    const planetRadiusNode = this.planetRadiusNode;
    const isBlockyNode = this.isBlockyNode;
    const voxelEdgesNode = this.voxelEdgesNode;
    const overlayModeNode = this.overlayModeNode;
    const atmoDensityNode = this.atmoDensityNode;
    const solarRatioNode = this.solarRatioNode;
    const coreTempNode = this.coreTempNode;
    const lapseRateNode = this.lapseRateNode;
    const scaleHeightNode = this.scaleHeightNode;
    const greenhouseNode = this.greenhouseNode;
    const pbrEnhancedNode = this.pbrEnhancedNode;
    const pbrReliefDepthNode = this.pbrReliefDepthNode;
    const nativeVoxelSizeNode = this.nativeVoxelSizeNode;
    const bloomEnabledNode = this.bloomEnabledNode;

    const pbrBundle = buildTerrainSubVoxelPbrBundle({
      isBlockyNode,
      voxelEdgesNode,
      pbrEnhancedNode,
      pbrReliefDepthNode,
      nativeVoxelSizeNode,
      sunDirNode,
      matPropsNode: matPropsAttr,
    });

    const computeThermalColor = Fn(() => {
      const p = positionWorld;
      const r = length(p);
      const safeR0 = max(planetRadiusNode, 0.05);
      const dir = p.div(max(r, 0.001));
      const sunDot = dot(dir, sunDirNode);
      const cosLat = sqrt(max(0.0, float(1.0).sub(dir.y.mul(dir.y))));
      const altRatio = r.div(safeR0).sub(1.0);

      const inertia = tslClamp(atmoDensityNode.mul(0.55), 0.0, 0.85);
      const diurnalRange = float(1.0).sub(inertia.mul(0.72)).mul(34.0).mul(sqrt(max(0.01, solarRatioNode)));
      const solarHeat = cosLat.mul(22.0).add(10.0).mul(pow(max(0.01, solarRatioNode), float(0.25))).sub(18.0).add(sunDot.mul(0.5).add(0.15).mul(diurnalRange));
      const altCool = max(0.0, altRatio).div(max(scaleHeightNode, 0.02)).mul(lapseRateNode);
      const coreDepth = tslClamp(float(0.98).sub(r.div(safeR0)).div(0.98), 0.0, 1.0);
      const geoHeat = pow(coreDepth, float(1.65)).mul(coreTempNode);

      // Bidirectional exothermic/endothermic reaction hotspot coupling in 3D thermal overlay
      const h0D = length(p.sub(this.metabHotspotPos0.xyz));
      const h0W = float(1.0).sub(smoothstep(0.0, max(this.metabHotspotPos0.w, 0.1), h0D));
      const h1D = length(p.sub(this.metabHotspotPos1.xyz));
      const h1W = float(1.0).sub(smoothstep(0.0, max(this.metabHotspotPos1.w, 0.1), h1D));
      const h2D = length(p.sub(this.metabHotspotPos2.xyz));
      const h2W = float(1.0).sub(smoothstep(0.0, max(this.metabHotspotPos2.w, 0.1), h2D));
      const h3D = length(p.sub(this.metabHotspotPos3.xyz));
      const h3W = float(1.0).sub(smoothstep(0.0, max(this.metabHotspotPos3.w, 0.1), h3D));
      const metabHeatC = h0W
        .mul(this.metabHotspotDeltaC.x)
        .add(h1W.mul(this.metabHotspotDeltaC.y))
        .add(h2W.mul(this.metabHotspotDeltaC.z))
        .add(h3W.mul(this.metabHotspotDeltaC.w));

      const tempC = float(-18.0)
        .add(solarHeat)
        .add(greenhouseNode)
        .sub(min(float(95.0), altCool))
        .add(geoHeat)
        .add(metabHeatC);

      // Calibrated Coolwarm / Geothermal color ramp (-70°C .. +900°C)
      const cCold = color(0x2840b8);
      const cFreeze = color(0x22d3ee);
      const cTemperate = color(0x34d399);
      const cWarm = color(0xfbbf24);
      const cMagma = color(0xef4444);
      const cCore = color(0xfef08a);

      let col = mix(cCold, cFreeze, smoothstep(-70.0, -5.0, tempC));
      col = mix(col, cTemperate, smoothstep(-5.0, 20.0, tempC));
      col = mix(col, cWarm, smoothstep(20.0, 48.0, tempC));
      col = mix(col, cMagma, smoothstep(48.0, 220.0, tempC));
      col = mix(col, cCore, smoothstep(220.0, 850.0, tempC));

      // Crisp 12°C / 80°C isotherm contour lines across terrain
      const band = fract(tempC.div(14.0));
      const isoLine = float(1.0).sub(smoothstep(0.0, 0.07, band)).mul(0.25);
      return col.add(vec3(isoLine)).saturate();
    });

    // Zero-readback GPU Compute FVM StorageBuffer direct color sampler (only bound when WebGPU Compute solver exists)
    // In blocky mode, step slightly inward along -normalWorld so cube faces never straddle FVM cell boundaries.
    const fvmSampleWorldPos = select(
      isBlockyNode.greaterThan(0.5),
      positionWorld.sub(normalWorld.mul(nativeVoxelSizeNode.mul(0.08))),
      positionWorld,
    );
    const { maxFragStorage } = this.getWebGpuStorageLimits();
    const canBindFvmFrag =
      this.metabolism.gpuSolver &&
      this.metabolism.gpuSolver.gpuHealthy &&
      !this.metabolismFaulted &&
      this.backendDiagnostic.backend === 'WebGPU' &&
      maxFragStorage >= FVM_FRAGMENT_STORAGE_BUFFER_COUNT;
    const gpuSamplerNode = canBindFvmFrag && this.metabolism.gpuSolver
      ? this.metabolism.gpuSolver.buildTerrainColorSampleFn(fvmSampleWorldPos, this.gpuFvmChannelNode)
      : null;
    const minFragForPressure = gpuSamplerNode ? FVM_FRAGMENT_STORAGE_BUFFER_COUNT + 1 : 1;
    const gpuPressureNode =
      this.gpuVoxelPipeline && this.isHardwareWebGpu() && maxFragStorage >= minFragForPressure
        ? this.gpuVoxelPipeline.buildThermoPressureSampleFn(fvmSampleWorldPos)
        : null;

    const computeAnalyticPressureColor = Fn(() => {
      const p = positionWorld;
      const r = length(p);
      const safeR0 = max(planetRadiusNode, float(0.05));
      const depthM = max(float(0.0), safeR0.sub(r));
      const depthRatio = tslClamp(depthM.div(safeR0), 0.0, 1.0);
      const colScale = float(420.0).div(max(float(1.0), safeR0.div(13.0)));
      const gEff = float(9.81).mul(float(1.0).sub(depthRatio.mul(0.35)));
      const lithoAtm = float(2680.0).mul(gEff).mul(depthM.mul(colScale)).div(101325.0);

      const h0D = length(p.sub(this.metabHotspotPos0.xyz));
      const h0W = float(1.0).sub(smoothstep(0.0, max(this.metabHotspotPos0.w, 0.1), h0D));
      const h1D = length(p.sub(this.metabHotspotPos1.xyz));
      const h1W = float(1.0).sub(smoothstep(0.0, max(this.metabHotspotPos1.w, 0.1), h1D));
      const thermalOverP = max(
        float(0.0),
        h0W.mul(this.metabHotspotDeltaC.x).add(h1W.mul(this.metabHotspotDeltaC.y)),
      ).mul(0.28);

      const pressAtm = max(float(0.1), atmoDensityNode.add(lithoAtm).add(thermalOverP));
      const logP = tslClamp(log(pressAtm.mul(5.0)).div(log(float(10.0)).mul(5.0)), 0.0, 1.0);
      let pressCol = mix(color(0x143d9e), color(0x1fcce8), smoothstep(0.0, 0.25, logP));
      pressCol = mix(pressCol, color(0x22c55e), smoothstep(0.25, 0.5, logP));
      pressCol = mix(pressCol, color(0xf59e0b), smoothstep(0.5, 0.75, logP));
      pressCol = mix(pressCol, color(0xe11d48), smoothstep(0.75, 1.0, logP));
      const isoBar = float(1.0).sub(smoothstep(0.0, 0.08, fract(logP.mul(12.0)))).mul(0.22);
      return pressCol.add(vec3(isoBar)).saturate();
    });

    mat.colorNode = Fn(() => {
      const p = positionWorld;
      const radialDist = p.length();
      const viewDist = length(positionView);
      // Distant Horizons mip fade: eliminate sub-pixel triplanar shimmer & moiré on far mountains
      const grainFade = smoothstep(
        max(planetRadiusNode.mul(0.85), float(5.0)),
        max(planetRadiusNode.mul(0.12), float(0.8)),
        viewDist,
      );
      const edgeFade = smoothstep(
        max(planetRadiusNode.mul(0.95), float(6.0)),
        max(planetRadiusNode.mul(0.15), float(1.2)),
        viewDist,
      );
      const strata = sin(radialDist.mul(5.2).add(sin(p.x.mul(1.8)).mul(0.7)))
        .mul(0.5)
        .add(0.5);
      const grainX = sin(p.y.mul(8.5).add(p.z.mul(7.3)));
      const grainY = sin(p.x.mul(8.1).add(p.z.mul(6.9)));
      const grainZ = sin(p.x.mul(7.7).add(p.y.mul(8.3)));
      const triWeight = abs(normalLocal);
      const grain = grainX
        .mul(triWeight.x)
        .add(grainY.mul(triWeight.y))
        .add(grainZ.mul(triWeight.z))
        .mul(0.055)
        .mul(grainFade);

      const base = vertexColor();
      const smoothCol = base.mul(float(0.93).add(strata.mul(0.11)).add(grain));

      // Minecraft-style blocky face border & pixel tile shading using face UV
      const blockUv = uv();
      const edgeDist = min(
        min(blockUv.x, float(1.0).sub(blockUv.x)),
        min(blockUv.y, float(1.0).sub(blockUv.y)),
      );
      const borderMask = smoothstep(0.0, 0.068, edgeDist);
      const pixelStep = sin(blockUv.x.mul(25.1327))
        .mul(cos(blockUv.y.mul(25.1327)))
        .mul(0.045)
        .mul(edgeFade);
      const effectiveEdge = voxelEdgesNode.mul(edgeFade);
      const blockBorderShade = mix(
        float(1.0),
        mix(float(0.48), float(1.0), borderMask),
        isBlockyNode.mul(effectiveEdge),
      );
      const blockBody = base.mul(float(1.02).add(pixelStep));
      const blockyEdgeCol = mix(blockBody.mul(0.56), blockBody, borderMask);
      const blockyCol = mix(blockBody, blockyEdgeCol, effectiveEdge);

      const materialStyled = mix(smoothCol, blockyCol, isBlockyNode);
      const subVoxelPbrStyled = pbrBundle.applyAlbedoPbr(materialStyled.rgb);

      // Thermal, Strata Density, Read-Only Metabolism & GPU Thermo-Pressure Field Overlays
      const thermalCol = computeThermalColor().mul(blockBorderShade);
      const isThermal = smoothstep(0.5, 1.0, overlayModeNode).mul(
        float(1.0).sub(smoothstep(1.5, 2.0, overlayModeNode)),
      );
      const isDensity = smoothstep(1.5, 2.0, overlayModeNode).mul(
        float(1.0).sub(smoothstep(2.5, 3.0, overlayModeNode)),
      );
      const isMetabolism = smoothstep(2.5, 3.0, overlayModeNode).mul(
        float(1.0).sub(smoothstep(3.5, 4.0, overlayModeNode)),
      );
      const isPressure = smoothstep(3.5, 4.0, overlayModeNode);
      const metabDirectCol = (
        gpuSamplerNode
          ? mix(base.rgb, gpuSamplerNode, this.gpuFvmActiveNode)
          : base.rgb
      ).mul(blockBorderShade);
      const pressureCol = (
        gpuPressureNode ? gpuPressureNode.xyz : computeAnalyticPressureColor()
      ).mul(blockBorderShade);

      const rRatio = radialDist.div(max(planetRadiusNode, 0.05));
      const ringBand = fract(rRatio.mul(10.0));
      const ringLine = float(1.0).sub(smoothstep(0.0, 0.06, ringBand)).mul(0.28);
      // 4-Sphere Radial Planetary Stratification: Inner Core (<0.17), Outer Core (0.17..0.30), Mantle (0.30..0.79), Crust (>=0.79)
      const cInnerCore = color(0xfef08a); // Incandescent solid Fe-Ni inner core
      const cOuterCore = color(0xf97316); // Liquid convecting outer core
      const cMantle = color(0x991b1b);    // Magmatic silicate mantle
      const cCrust = color(0x38bdf8);     // Differentiated rocky crust
      let strataCol = mix(cInnerCore, cOuterCore, smoothstep(0.155, 0.185, rRatio));
      strataCol = mix(strataCol, cMantle, smoothstep(0.285, 0.315, rRatio));
      strataCol = mix(strataCol, cCrust, smoothstep(0.77, 0.81, rRatio));
      const densityCol = strataCol.add(vec3(ringLine)).mul(blockBorderShade);

      const viewDirW = normalize(cameraPosition.sub(positionWorld));
      const styledTerrainBase =
        activeStyle === 'cartoon'
          ? buildCartoonNprColorNode({
              baseRgb: subVoxelPbrStyled,
              worldNormal: normalWorld,
              viewDir: viewDirW,
              sunDir: this.sunDirNode,
            })
          : activeStyle === 'cinematic'
            ? buildCinematicEpicColorNode({
                baseRgb: subVoxelPbrStyled,
                worldNormal: normalWorld,
                viewDir: viewDirW,
                sunDir: this.sunDirNode,
                worldPos: positionWorld,
              })
            : activeStyle === 'realistic'
              ? buildRealisticRadiativeColorNode({
                  baseRgb: subVoxelPbrStyled,
                  worldNormal: normalWorld,
                  viewDir: viewDirW,
                  sunDir: this.sunDirNode,
                  roughness: pbrBundle.roughnessNode,
                })
              : subVoxelPbrStyled;

      let outCol = mix(styledTerrainBase, thermalCol, isThermal);
      outCol = mix(outCol, densityCol, isDensity);
      outCol = mix(outCol, metabDirectCol, isMetabolism);
      outCol = mix(outCol, pressureCol, isPressure);
      return outCol.saturate();
    })();

    if (mat instanceof THREE.MeshPhysicalNodeMaterial) {
      mat.normalNode = pbrBundle.normalNode;
      mat.aoNode = pbrBundle.aoNode;
      mat.roughnessNode =
        activeStyle === 'cinematic'
          ? pbrBundle.roughnessNode.mul(0.82).saturate()
          : activeStyle === 'realistic'
            ? max(float(0.62), pbrBundle.roughnessNode)
            : pbrBundle.roughnessNode;
      mat.metalnessNode =
        activeStyle === 'realistic' ? matPropsAttr.y.mul(0.65) : matPropsAttr.y;
      mat.clearcoatNode =
        activeStyle === 'cinematic' ? pbrBundle.clearcoatNode.mul(1.25).saturate() : pbrBundle.clearcoatNode;
      mat.clearcoatRoughnessNode = float(activeStyle === 'cinematic' ? 0.04 : 0.07);
      mat.emissiveNode = Fn(() => {
        const crystalGlow = vertexColor()
          .mul(matPropsAttr.z)
          .mul(pbrBundle.emissiveBoostNode)
          .mul(float(1.0).add(bloomEnabledNode.mul(activeStyle === 'cinematic' ? 1.45 : 0.8)));
        const isThermal = smoothstep(0.5, 1.0, overlayModeNode).mul(
          float(1.0).sub(smoothstep(1.5, 2.0, overlayModeNode)),
        );
        const isMetabolism = smoothstep(2.5, 3.0, overlayModeNode).mul(
          float(1.0).sub(smoothstep(3.5, 4.0, overlayModeNode)),
        );
        const isPressure = smoothstep(3.5, 4.0, overlayModeNode);
        const metabEmCol = gpuSamplerNode
          ? mix(vertexColor().rgb, gpuSamplerNode, this.gpuFvmActiveNode)
          : vertexColor().rgb;
        const pressEmCol = gpuPressureNode
          ? gpuPressureNode.xyz
          : computeAnalyticPressureColor();
        const thermalBoost = activeStyle === 'cinematic' ? 0.65 : activeStyle === 'realistic' ? 0.42 : 0.32;
        let em = mix(crystalGlow, computeThermalColor().mul(thermalBoost), isThermal);
        em = mix(em, metabEmCol.mul(0.3), isMetabolism);
        em = mix(em, pressEmCol.mul(0.34), isPressure);
        return em;
      })();
    }

    return mat;
  }

  private setupMaterials(): void {
    this.terrainMaterial = this.createTerrainMaterial();
    this.highResGlobeMaterial = this.terrainMaterial;
    this.highResHemiMaterial = this.terrainMaterial;
    this.highResMidOuterMaterial = this.terrainMaterial;
    this.highResMidMaterial = this.terrainMaterial;
    this.highResNativeMaterial = this.terrainMaterial;

    const buildCalmReflectiveWaterMat = (
      isHydrostaticOcean: boolean,
      useMetaballVertexColors = false,
    ): THREE.MeshPhysicalNodeMaterial => {
      const wMat = new THREE.MeshPhysicalNodeMaterial();
      if (useMetaballVertexColors) {
        wMat.vertexColors = true;
      }
      const sunDirNode = this.sunDirNode;
      const cutawayNode = this.cutawayActiveNode;
      wMat.colorNode = Fn(() => {
        const p = positionWorld;
        const tAnim = this.simTimeNode;
        const wave1 = sin(p.x.mul(1.8).add(tAnim.mul(1.3)))
          .mul(cos(p.z.mul(1.6).sub(tAnim.mul(1.1))));
        const wave2 = sin(p.y.mul(2.1).sub(tAnim.mul(1.2))).mul(0.5).add(0.5);
        const ripple = wave1.mul(0.5).add(0.5).mul(wave2);

        const deepWater = color(0x0b2a4a);
        const midWater = color(0x165378);
        const skyReflect = color(0x8bc3f2);
        const sunGlintCol = color(0xfff4d6);

        const n = normalWorld.normalize();
        const viewDir = positionViewDirection.transformDirection(cameraWorldMatrix);
        const nDotV = tslClamp(dot(n, viewDir), 0.0, 1.0);
        const fresnel = pow(float(1.0).sub(nDotV), float(2.8));

        const reflDir = n.mul(nDotV.mul(2.0)).sub(viewDir);
        const sunGlint = pow(max(0.0, dot(reflDir, sunDirNode)), float(92.0)).mul(0.58);
        const baseTint = useMetaballVertexColors
          ? mix(vertexColor().rgb, vertexColor().rgb.mul(1.15), ripple.mul(0.35))
          : mix(deepWater, midWater, ripple.mul(0.35).add(0.2));
        return mix(
          baseTint,
          skyReflect,
          tslClamp(fresnel.mul(useMetaballVertexColors ? 0.56 : 0.88), 0.0, 0.92),
        ).add(sunGlintCol.mul(sunGlint));
      })();
      if (useMetaballVertexColors) {
        wMat.emissiveNode = Fn(() => {
          const vc = vertexColor().rgb;
          const magmaMask = smoothstep(0.42, 0.82, vc.r).mul(float(1.0).sub(smoothstep(0.38, 0.72, vc.b)));
          return vc.mul(magmaMask.mul(1.25));
        })();
      }
      wMat.normalNode = buildWaterWaveNormalNode({
        simTimeNode: this.simTimeNode,
        windSpeedNode: this.windSpeedNode,
        pbrEnhancedNode: this.pbrEnhancedNode,
      });
      wMat.roughnessNode = float(0.035);
      wMat.metalnessNode = float(0.12);
      wMat.clearcoatNode = float(1.0);
      wMat.clearcoatRoughnessNode = float(0.03);
      wMat.opacityNode = Fn(() => {
        const viewDir = positionViewDirection.transformDirection(cameraWorldMatrix);
        const fres = pow(
          float(1.0).sub(tslClamp(dot(normalWorld.normalize(), viewDir), 0.0, 1.0)),
          float(2.4),
        );
        const baseAlpha = mix(float(useMetaballVertexColors ? 0.82 : 0.68), float(0.96), fres);
        if (!isHydrostaticOcean) {
          return baseAlpha;
        }
        const inCutaway = cutawayNode
          .greaterThan(0.5)
          .and(positionWorld.x.greaterThan(0.0))
          .and(positionWorld.y.greaterThan(0.0))
          .and(positionWorld.z.greaterThan(0.0));
        return select(inCutaway, float(0.0), baseAlpha);
      })();
      if (isHydrostaticOcean) {
        wMat.alphaTest = 0.05;
        wMat.side = THREE.FrontSide;
      } else {
        wMat.side = THREE.DoubleSide;
      }
      wMat.transparent = true;
      wMat.depthWrite = false;
      return wMat;
    };

    this.waterMaterial = buildCalmReflectiveWaterMat(false, false);
    this.waterMetaballMaterial = buildCalmReflectiveWaterMat(false, true);
    this.oceanMaterial = buildCalmReflectiveWaterMat(true, false);
  }

  private setupChunkBoundsOverlay(): void {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.chunkBoundsPos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.chunkBoundsCol, 3));
    geo.setDrawRange(0, 0);

    const mat = new THREE.LineBasicNodeMaterial();
    mat.vertexColors = true;
    mat.colorNode = vertexColor();
    mat.opacityNode = float(0.55);
    mat.transparent = true;

    this.chunkBoundsLines = new THREE.LineSegments(geo, mat);
    this.chunkBoundsLines.frustumCulled = false;
    this.chunkBoundsLines.visible = this.config.showChunkBounds;
    this.scene.add(this.chunkBoundsLines);
  }

  private setupMetabolismOverlays(): void {
    // 1. Read-only Volumetric Field Point Cloud consuming FvmRenderFieldView
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.metabolismPointsPos, 3));
    pGeo.setAttribute('color', new THREE.BufferAttribute(this.metabolismPointsCol, 3));
    pGeo.setDrawRange(0, 0);
    const pMat = new THREE.PointsNodeMaterial();
    pMat.vertexColors = true;
    pMat.sizeNode = float(3.4);
    pMat.colorNode = vertexColor();
    pMat.opacityNode = float(0.68);
    pMat.transparent = true;
    pMat.depthWrite = false;
    this.metabolismFieldPoints = new THREE.Points(pGeo, pMat);
    this.metabolismFieldPoints.frustumCulled = false;
    this.metabolismFieldPoints.visible = false;
    this.scene.add(this.metabolismFieldPoints);

    // 2. PIC Lagrangian Coupling Zone AABB Wireframe Gizmo
    const zGeo = new THREE.BufferGeometry();
    zGeo.setAttribute('position', new THREE.BufferAttribute(this.couplingZonePos, 3));
    zGeo.setDrawRange(0, 0);
    const zMat = new THREE.LineBasicNodeMaterial();
    zMat.colorNode = color(0x22d3ee);
    zMat.opacityNode = float(0.88);
    zMat.transparent = true;
    this.couplingZoneLines = new THREE.LineSegments(zGeo, zMat);
    this.couplingZoneLines.frustumCulled = false;
    this.couplingZoneLines.visible = false;
    this.scene.add(this.couplingZoneLines);

    // 3. Composite 3D Living Protocell + PIC AABB Brownian Particles
    this.protocellVisual = createProtocellVisualAssembly(this.isSoftware);
    this.protocellVisual.root.visible = false;
    this.scene.add(this.protocellVisual.root);

    // 4. 3D Directional Eulerian FVM Flux Streamlines
    this.fvmFluxVisual = createFvmFluxArrowsVisual(420);
    this.scene.add(this.fvmFluxVisual.lines);

    // 5. Hovered & Locked Single FVM Control-Volume Wireframe Boxes
    this.hoveredVoxVisual = createHoveredVoxHighlightVisual(0xfbbf24);
    this.scene.add(this.hoveredVoxVisual.lines);
    this.lockedVoxVisual = createHoveredVoxHighlightVisual(0x22d3ee);
    this.scene.add(this.lockedVoxVisual.lines);

    // 6. Discrete 3D Instanced FVM Control-Volume Blocks across the reactive shell
    this.fvmVoxelBlocksVisual = createFvmVoxelBlocksVisual(640);
    this.scene.add(this.fvmVoxelBlocksVisual.mesh);

    // 7. Geological Evolution 3D Wavefront Rings + Volcano Plume Assembly
    this.geologicalVisuals = createGeologicalVisualsAssembly();
    this.scene.add(this.geologicalVisuals.root);

    this.syncCouplingZoneLines();
  }

  private getEffectiveAtmosphere(): AtmosphereConfig {
    if (this.lifecycleState.lifecycleEnabled && this.lifecycleState.couplingEnabled) {
      return this.effectiveAtmosphere;
    }
    return this.config.atmosphere;
  }

  private getEffectiveThermal(): ThermalConfig {
    if (this.lifecycleState.lifecycleEnabled && this.lifecycleState.couplingEnabled) {
      return this.effectiveThermal;
    }
    return this.config.thermal;
  }

  private syncLifecycleCoupledOutputs(applyToFvmGrid: boolean): void {
    const geoFast = this.hasWorld ? this.metabolism.getGeologicalStatsFast() : null;
    const isostasyStats = this.hasWorld
      ? this.planet.getGeodynamicField()?.getIsostasyStats()
      : undefined;
    const res = stepPlanetaryLifecycle(
      this.lifecycleState,
      0,
      this.hasWorld ? this.metabolism.getSummarySnapshot() : null,
      {
        waterCount: this.fluid.waterCount,
        magmaCount: this.fluid.magmaCount,
        steamCount: this.fluid.steamCount,
        activeVolcanoCount: geoFast?.activeVolcanoCount ?? 0,
        isostasyStats,
        hydrothermalFluxRate: geoFast?.hydrothermalFluxRate,
      },
      this.config.atmosphere,
      this.config.thermal,
    );
    this.lifecycleState = res.state;
    this.effectiveAtmosphere = res.effectiveAtmosphere;
    this.effectiveThermal = res.effectiveThermal;
    this.lifecycleRates = {
      volcanismMult: res.volcanismMult,
      erosionMult: res.erosionMult,
      degasRate: res.degasRate,
      weatheringRate: res.state.weatheringRate,
    };
    if (applyToFvmGrid && this.lifecycleState.lifecycleEnabled && this.lifecycleState.couplingEnabled) {
      this.metabolism.grid.ambientTempK = res.targetFvmAmbientTempK;
      this.metabolism.grid.ambientPressureAtm = res.targetFvmAmbientPressureAtm;
      this.metabolism.setGeologicalEvolutionConfig({
        volcanismSensitivity: clamp(0.65 * res.volcanismMult, 0.05, 2.5),
        erosionSensitivity: clamp(0.6 * res.erosionMult, 0.05, 2.5),
      });
    }
  }

  private recordLifecycleHistoryPoint(force = false): void {
    const s = this.lifecycleState;
    const prev = this.lifecycleHistory[this.lifecycleHistory.length - 1];
    const ageDelta = prev ? Math.abs(s.ageGa - prev.ageGa) : 999;
    const timeDelta = this.simTimeSec - this.lastLifecycleHistorySimSec;
    if (!force && prev && ageDelta < 0.025 && timeDelta < 1.25) {
      return;
    }
    if (
      !force &&
      prev &&
      ageDelta < 0.004 &&
      Math.abs(s.surfaceMeanTempC - prev.surfaceMeanTempC) < 0.15 &&
      Math.abs(s.volatileCo2Bar - prev.volatileCo2Bar) < 0.005
    ) {
      return;
    }
    this.lastLifecycleHistorySimSec = this.simTimeSec;
    this.lifecycleHistory.push({
      ageGa: Number(s.ageGa.toFixed(3)),
      coreHeatTw: Number(s.coreHeatTw.toFixed(2)),
      stellarLuminosityRel: Number(s.stellarLuminosityRel.toFixed(3)),
      tectonicVigor: Number(s.tectonicVigor.toFixed(3)),
      volatileCo2Bar: Number(s.volatileCo2Bar.toFixed(3)),
      volatileH2oBar: Number(s.volatileH2oBar.toFixed(3)),
      atmosphericO2Pct: Number(s.atmosphericO2Pct.toFixed(2)),
      ozoneColumnDu: Number(s.ozoneColumnDu.toFixed(1)),
      planetaryAlbedo: Number(s.planetaryAlbedo.toFixed(3)),
      isostaticMeanM: Number(s.isostaticMeanM.toFixed(3)),
      surfaceMeanTempC: Number(s.surfaceMeanTempC.toFixed(2)),
      greenhouseDeltaC: Number(s.greenhouseDeltaC.toFixed(2)),
      effectiveSurfaceAtm: Number(s.effectiveSurfaceAtm.toFixed(3)),
      oceanLiquidFraction: Number(s.oceanLiquidFraction.toFixed(3)),
      biosphereActivity: Number(s.biosphereActivity.toFixed(3)),
      homeostasisIndex: s.homeostasisIndex,
      weatheringRate: Number(s.weatheringRate.toFixed(3)),
      epoch: s.epoch,
    });
    if (this.lifecycleHistory.length > 96) {
      this.lifecycleHistory.splice(0, this.lifecycleHistory.length - 96);
    }
  }

  public getGeodynamicLutSnapshot(): GeodynamicLutSnapshot | null {
    return this.planet.getGeodynamicField()?.getLutSnapshot() ?? null;
  }

  private initLifecycleFromCurrentPlanet(preserved?: PlanetaryLifecycleState): void {
    const seedCfg = this.planet.seedConfig;
    const seedAstro: Partial<StellarAstrophysicsParams> = {
      starMassSolar: seedCfg.starMassSolar ?? DEFAULT_ASTROPHYSICS_PARAMS.starMassSolar,
      orbitAu: seedCfg.orbitAu ?? DEFAULT_ASTROPHYSICS_PARAMS.orbitAu,
      eccentricity: seedCfg.eccentricity ?? DEFAULT_ASTROPHYSICS_PARAMS.eccentricity,
      binaryEnabled: seedCfg.binaryEnabled ?? DEFAULT_ASTROPHYSICS_PARAMS.binaryEnabled,
      binaryMassRatio: seedCfg.binaryMassRatio ?? DEFAULT_ASTROPHYSICS_PARAMS.binaryMassRatio,
      binarySepAu: seedCfg.binarySepAu ?? DEFAULT_ASTROPHYSICS_PARAMS.binarySepAu,
      giantResonanceStrength:
        seedCfg.giantResonanceStrength ?? DEFAULT_ASTROPHYSICS_PARAMS.giantResonanceStrength,
    };
    if (preserved && typeof preserved.ageGa === 'number') {
      const astrophysics = sanitizeAstrophysicsParams(preserved.astrophysics ?? seedAstro);
      const astrophysicsSnap = evaluateStellarAstrophysics(
        astrophysics,
        preserved.ageGa,
        preserved.effectiveSurfaceAtm ?? 1.0,
        1.0,
      );
      this.lifecycleState = {
        ...preserved,
        astrophysics,
        astrophysicsSnap,
        tidalHeatTw: preserved.tidalHeatTw ?? astrophysicsSnap.tidalHeatTw,
        tidalLockFraction: preserved.tidalLockFraction ?? astrophysicsSnap.tidalLockFraction,
        hzStatus: preserved.hzStatus ?? astrophysicsSnap.hzStatus,
        slingshotPulseCount: preserved.slingshotPulseCount ?? 0,
        lastSlingshotAgeGa: preserved.lastSlingshotAgeGa ?? preserved.ageGa,
        chronicle: Array.isArray(preserved.chronicle) ? [...preserved.chronicle] : [],
      };
    } else {
      this.lifecycleState = createInitialLifecycleState(
        seedCfg.initialEpoch ?? 'epoch3_tectonic_metabolism',
        seedCfg.mantleConvection ?? 1.0,
        seedCfg.waterFill ?? 1.0,
        seedAstro,
      );
    }
    this.lifecycleAccumSec = 0;
    this.lifecycleGeoSyncAccumSec = 0;
    this.lifecycleHistory = [];
    this.lastLifecycleHistorySimSec = -999;
    this.syncLifecycleCoupledOutputs(false);
    this.recordLifecycleHistoryPoint(true);
  }

  public getLifecycleState(): PlanetaryLifecycleState {
    return {
      ...this.lifecycleState,
      chronicle: [...this.lifecycleState.chronicle],
    };
  }

  public setLifecycleParams(partial: {
    lifecycleEnabled?: boolean;
    couplingEnabled?: boolean;
    timeScaleGaPerSec?: number;
    ageGa?: number;
  }): void {
    this.lifecycleState = {
      ...this.lifecycleState,
      lifecycleEnabled: partial.lifecycleEnabled ?? this.lifecycleState.lifecycleEnabled,
      couplingEnabled: partial.couplingEnabled ?? this.lifecycleState.couplingEnabled,
      timeScaleGaPerSec:
        typeof partial.timeScaleGaPerSec === 'number'
          ? clamp(partial.timeScaleGaPerSec, 0, 2.0)
          : this.lifecycleState.timeScaleGaPerSec,
      ageGa:
        typeof partial.ageGa === 'number'
          ? clamp(partial.ageGa, 0, 14.0)
          : this.lifecycleState.ageGa,
    };
    this.syncLifecycleCoupledOutputs(true);
    this.recordLifecycleHistoryPoint(typeof partial.ageGa === 'number');
    this.syncEnvironmentUniforms();
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public setAstrophysicsParams(partial: Partial<StellarAstrophysicsParams>): void {
    const nextAstro = sanitizeAstrophysicsParams({
      ...this.lifecycleState.astrophysics,
      ...partial,
    });
    this.lifecycleState = {
      ...this.lifecycleState,
      astrophysics: nextAstro,
    };
    this.syncLifecycleCoupledOutputs(true);
    this.recordLifecycleHistoryPoint(true);
    this.syncEnvironmentUniforms();
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public getCrossEpochComparison(): CrossEpochProfileEntry[] {
    return computeCrossEpochComparison(
      this.hasWorld ? this.planet.getGeodynamicField() : null,
      this.planet.seedConfig,
      this.lifecycleState.astrophysics,
      this.config.atmosphere,
      this.config.thermal,
    );
  }

  private executePhysicalSlingshotImpact(recordUndo: boolean): void {
    if (!this.hasWorld) return;
    // Pick a deterministic-seeded surface impact direction
    const phase = this.simTimeSec * 2.37 + this.lifecycleState.slingshotPulseCount * 1.91;
    const latRad = Math.asin(clamp(Math.sin(phase * 1.13) * 0.85, -0.92, 0.92));
    const lonRad = ((phase * 2.71) % (Math.PI * 2)) - Math.PI;
    const [nx, ny, nz] = lonLatToDir(lonRad, latRad);
    const surfR = this.planet.findSurfaceRadiusAlongRay(nx, ny, nz);
    const hx = nx * surfR;
    const hy = ny * surfR;
    const hz = nz * surfR;
    const scale = this.getPlanetScale();
    const resMult = clamp(this.lifecycleState.astrophysics.giantResonanceStrength, 0.4, 2.0);
    const effRad = Math.max(this.planet.nativeVoxelSize * 1.6, 1.85 * scale * (0.75 + resMult * 0.35));

    const applyCarve = () => {
      this.planet.applyBrush(hx, hy, hz, 'crater', effRad, 1.95 * resMult, MaterialId.Basalt, {
        rimHeight: 0.78,
        rimMaterial: MaterialId.Basalt,
        floorMaterial: MaterialId.Crystal,
      });
    };

    if (recordUndo) {
      this.planet.recordHistoryAtomic('巨行星引力弹弓陨石轰击', applyCarve);
    } else {
      this.planet.runWithoutHistory(applyCarve);
    }

    this.syncGpuVoxelLocalRegion(hx, hy, hz, effRad * 1.5);
    this.spawnShockwave(hx, hy, hz, nx, ny, nz, effRad * 2.4, true, false);
    this.spawnDebrisBurst(hx, hy, hz, nx, ny, nz, 12, 16, 1.5);
    this.addThermalHotspot(hx, hy, hz, effRad * 2.4, 420 * resMult, 42);
    this.updateChunksWithLod(56);
    if (!this.isGpuMultiphaseFluidActive()) {
      this.waterMeshDirty = true;
    }
  }

  public triggerGiantSlingshotBombardment(): void {
    if (!this.hasWorld) return;
    this.executePhysicalSlingshotImpact(true);
    const s = this.lifecycleState;
    this.lifecycleState = {
      ...s,
      slingshotPulseCount: (s.slingshotPulseCount ?? 0) + 1,
      lastSlingshotAgeGa: s.ageGa,
      volatileCo2Bar: clamp(s.volatileCo2Bar + 0.08, 0.01, 15.0),
      chronicle: [
        {
          ageGa: Number(s.ageGa.toFixed(2)),
          epoch: s.epoch,
          event: `触发巨行星引力弹弓轰击脉冲 #${(s.slingshotPulseCount ?? 0) + 1}（偏心率 e=${s.astrophysicsSnap.effectiveEccentricity.toFixed(2)}）`,
        },
        ...s.chronicle,
      ].slice(0, 14),
    };
    this.syncLifecycleCoupledOutputs(true);
    this.recordLifecycleHistoryPoint(true);
    this.syncEnvironmentUniforms();
    this.sound.playExplosion?.();
    if (this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public jumpToPlanetaryEpoch(epoch: PlanetaryEpochId): void {
    const fresh = createInitialLifecycleState(
      epoch,
      this.planet.seedConfig.mantleConvection ?? 1.0,
      this.planet.seedConfig.waterFill ?? 1.0,
      this.lifecycleState.astrophysics,
    );
    this.lifecycleState = {
      ...fresh,
      lifecycleEnabled: this.lifecycleState.lifecycleEnabled,
      couplingEnabled: this.lifecycleState.couplingEnabled,
      timeScaleGaPerSec: this.lifecycleState.timeScaleGaPerSec,
      slingshotPulseCount: this.lifecycleState.slingshotPulseCount,
    };
    this.syncLifecycleCoupledOutputs(true);
    this.recordLifecycleHistoryPoint(true);
    if (this.hasWorld) {
      const targetTempK = this.metabolism.grid.ambientTempK;
      const targetAtm = this.metabolism.grid.ambientPressureAtm;
      const tempArr = this.metabolism.grid.temperatureK;
      const pressArr = this.metabolism.grid.pressureAtm;
      for (let i = 0; i < tempArr.length; i++) {
        tempArr[i] = tempArr[i] * 0.4 + targetTempK * 0.6;
        pressArr[i] = pressArr[i] * 0.4 + targetAtm * 0.6;
      }
      if (epoch === 'epoch2_condensation') {
        if (this.metabolism.mode !== 'planetary_hydrology') {
          this.setMetabolismMode('planetary_hydrology');
        }
      } else if (epoch === 'epoch3_tectonic_metabolism' || epoch === 'epoch4_biosphere_homeostasis') {
        if (this.metabolism.mode !== 'planetary_carbon_water') {
          this.setMetabolismMode('planetary_carbon_water');
        }
      }
    }
    this.syncEnvironmentUniforms();
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  private bindMetabolismToCurrentPlanet(): void {
    const sunArr: [number, number, number] = [
      this.sunDirUniform.x,
      this.sunDirUniform.y,
      this.sunDirUniform.z,
    ];
    this.metabolism.bindToPlanet(
      this.planet,
      sunArr,
      this.getEffectiveAtmosphere(),
      this.getEffectiveThermal(),
    );
    if (this.lifecycleState.lifecycleEnabled && this.lifecycleState.couplingEnabled) {
      this.syncLifecycleCoupledOutputs(true);
    }
    // Attach the active EulerianFvmGrid onto VoxelPlanet so Chunk/Vox probes read live FVM state
    this.planet.fvmGrid = this.metabolism.grid;
    if (this.metabolism.computeBackend === 'webgpu' && this.metabolism.gpuSolver) {
      this.rebuildTerrainMaterialBindings();
    }
    this.lastMetabolismVisualRevision = -1;
    this.syncCouplingZoneLines();
    this.syncMetabolismReadOnlyVisuals(true);
  }

  private syncCouplingZoneLines(): void {
    if (!this.couplingZoneLines) return;
    const zones = this.metabolism.couplingRegistry.listZones();
    const show = Boolean(this.config.showCouplingZones) && this.hasWorld && zones.length > 0;
    this.couplingZoneLines.visible = show;
    if (!show) return;

    let v = 0;
    const maxBoxes = Math.min(zones.length, 12);
    for (let zIdx = 0; zIdx < maxBoxes; zIdx++) {
      const z = zones[zIdx];
      const [x0, y0, z0] = z.aabbMin;
      const [x1, y1, z1] = z.aabbMax;
      const dx = x1 - x0;
      const dy = y1 - y0;
      const dz = z1 - z0;
      for (const e of BOX_EDGES) {
        this.couplingZonePos[v * 3] = x0 + e[0] * dx;
        this.couplingZonePos[v * 3 + 1] = y0 + e[1] * dy;
        this.couplingZonePos[v * 3 + 2] = z0 + e[2] * dz;
        v++;
        this.couplingZonePos[v * 3] = x0 + e[3] * dx;
        this.couplingZonePos[v * 3 + 1] = y0 + e[4] * dy;
        this.couplingZonePos[v * 3 + 2] = z0 + e[5] * dz;
        v++;
      }
    }
    const posAttr = this.couplingZoneLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
    this.couplingZoneLines.geometry.setDrawRange(0, v);
  }

  private applyLodHeatmapToMesh(
    mesh: THREE.Mesh,
    scaleMult: number,
    enabled: boolean,
  ): void {
    const colAttr = mesh.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (!colAttr) return;
    const colArr = colAttr.array as Float32Array;
    if (!mesh.userData.baseColors || (mesh.userData.baseColors as Float32Array).length !== colArr.length) {
      mesh.userData.baseColors = new Float32Array(colArr);
    }
    const base = mesh.userData.baseColors as Float32Array;
    if (!enabled) {
      colArr.set(base);
      colAttr.needsUpdate = true;
      return;
    }
    const [hr, hg, hb] = getLodHeatmapRgb(scaleMult);
    // Preserve per-vertex luminance (AO + face shading) so 3D relief stays crystal clear in heatmap view
    for (let i = 0; i < colArr.length; i += 3) {
      const lum = Math.max(0.28, Math.min(1.0, (base[i] * 0.299 + base[i + 1] * 0.587 + base[i + 2] * 0.114) * 1.15));
      colArr[i] = hr * lum;
      colArr[i + 1] = hg * lum;
      colArr[i + 2] = hb * lum;
    }
    colAttr.needsUpdate = true;
  }

  private syncLodHeatmapOverlayIfChanged(): void {
    const active = Boolean(this.config.lodHeatmapEnabled) || this.config.terrainOverlay === 'lod';
    if (active === this.lastLodHeatmapActive) return;
    this.lastLodHeatmapActive = active;
    for (const mesh of this.highResMeshes.values()) {
      const scaleMult = typeof mesh.userData.lodScaleMult === 'number' ? mesh.userData.lodScaleMult : 1;
      if (active) {
        this.applyLodHeatmapToMesh(mesh, scaleMult, true);
      } else if (this.config.terrainOverlay === 'metabolism') {
        this.applyFvmColorsToMesh(mesh, true, this.config.metabolismChannel ?? 'species');
      } else {
        this.applyLodHeatmapToMesh(mesh, scaleMult, false);
      }
    }
  }

  private applyFvmColorsToMesh(
    mesh: THREE.Mesh,
    paintMetabolism: boolean,
    channel: MetabolismVisualChannel,
  ): void {
    const posAttr = mesh.geometry.getAttribute('position') as THREE.BufferAttribute | undefined;
    const normAttr = mesh.geometry.getAttribute('normal') as THREE.BufferAttribute | undefined;
    const colAttr = mesh.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
    if (!posAttr || !colAttr) return;

    const colArr = colAttr.array as Float32Array;
    if (!mesh.userData.baseColors || (mesh.userData.baseColors as Float32Array).length !== colArr.length) {
      mesh.userData.baseColors = new Float32Array(colArr);
    }

    if (!paintMetabolism) {
      const base = mesh.userData.baseColors as Float32Array;
      colArr.set(base);
      colAttr.needsUpdate = true;
      return;
    }

    const view = this.metabolism.getReadOnlyRenderView();
    const posArr = posAttr.array as Float32Array;
    const normArr = normAttr ? (normAttr.array as Float32Array) : null;
    const ox = mesh.position.x;
    const oy = mesh.position.y;
    const oz = mesh.position.z;
    const count = posAttr.count;
    const rgb = this._metabRgb;
    const isBlocky = this.config.terrainRenderMode === 'blocky';
    const inset = isBlocky && normArr ? this.planet.voxelSize * 0.08 : 0;
    const needMat = channel === 'mineral';

    for (let i = 0; i < count; i++) {
      let sx = posArr[i * 3] + ox;
      let sy = posArr[i * 3 + 1] + oy;
      let sz = posArr[i * 3 + 2] + oz;
      if (inset > 0 && normArr) {
        sx -= normArr[i * 3] * inset;
        sy -= normArr[i * 3 + 1] * inset;
        sz -= normArr[i * 3 + 2] * inset;
      }
      const matId = needMat ? this.planet.sampleNearestMaterial(sx, sy, sz) : undefined;
      if (sampleFvmRenderColor(view, sx, sy, sz, channel, rgb, matId)) {
        colArr[i * 3] = rgb[0];
        colArr[i * 3 + 1] = rgb[1];
        colArr[i * 3 + 2] = rgb[2];
      } else {
        colArr[i * 3] = 0.14;
        colArr[i * 3 + 1] = 0.18;
        colArr[i * 3 + 2] = 0.24;
      }
    }
    colAttr.needsUpdate = true;
  }

  /**
   * Decoupled Read-Only Field Visualization Sync:
   * Consumes FvmRenderFieldView snapshots strictly read-only to color terrain meshes
   * and the volumetric atmosphere/reaction point field without blocking simulation.
   */
  private syncMetabolismReadOnlyVisuals(force = false): void {
    if (!this.scene || !this.hasWorld) return;
    const overlay = this.config.terrainOverlay;
    const channel: MetabolismVisualChannel = this.config.metabolismChannel ?? 'species';
    const isMetab = overlay === 'metabolism';
    const gpuActive = this.metabolism.computeBackend === 'webgpu' && this.metabolism.gpuSolver !== null;
    const curRev = this.metabolism.getRenderRevisionFast();

    this.gpuFvmActiveNode.value = gpuActive ? 1.0 : 0.0;
    this.gpuFvmChannelNode.value =
      channel === 'species'
        ? 0.0
        : channel === 'energy'
          ? 1.0
          : channel === 'phase'
            ? 2.0
            : channel === 'flux'
              ? 3.0
              : channel === 'mineral'
                ? 4.0
                : 5.0;

    const modeChanged =
      overlay !== this.lastMetabolismVisualOverlay ||
      channel !== this.lastMetabolismVisualChannel;
    const revChanged = curRev !== this.lastMetabolismVisualRevision;

    if (!force && !modeChanged && (!isMetab || !revChanged)) {
      return;
    }

    // In WebGPU Compute mode, terrain shaders read StorageBuffers directly with zero CPU readback!
    // In CPU fallback mode, paint read-only vertex colors onto macro & high-res meshes.
    if (!gpuActive && (isMetab || this.lastMetabolismVisualOverlay === 'metabolism')) {
      for (const m of this.chunkMeshes) {
        if (m) {
          this.applyFvmColorsToMesh(m, isMetab, channel);
        }
      }
      for (const m of this.highResMeshes.values()) {
        this.applyFvmColorsToMesh(m, isMetab, channel);
      }
    } else if (gpuActive && this.lastMetabolismVisualOverlay === 'metabolism' && !isMetab) {
      for (const m of this.chunkMeshes) {
        if (m) this.applyFvmColorsToMesh(m, false, channel);
      }
      for (const m of this.highResMeshes.values()) {
        this.applyFvmColorsToMesh(m, false, channel);
      }
    }

    const view = this.metabolism.getReadOnlyRenderView();
    if (this.metabolismFieldPoints) {
      // Keep atmospheric plume points visible in CPU mode; in GPU mode, 3D GPU shader covers full surface directly
      this.metabolismFieldPoints.visible = isMetab && !gpuActive;
      if (isMetab && !gpuActive) {
        const n = view.cellsPerAxis;
        const r0 = this.planet.baseRadius;
        const rgb = this._metabRgb;
        let ptCount = 0;
        const maxPts = Math.floor(this.metabolismPointsPos.length / 3);
        const stride = n > 24 ? 2 : 1;

        for (let iz = 0; iz < n; iz += stride) {
          for (let iy = 0; iy < n; iy += stride) {
            for (let ix = 0; ix < n; ix += stride) {
              if (ptCount >= maxPts) break;
              const idx = ix + iy * n + iz * n * n;
              if (view.activeMask[idx] === 0) continue;
              const wx = -view.worldHalf + (ix + 0.5) * view.voxelSize;
              const wy = -view.worldHalf + (iy + 0.5) * view.voxelSize;
              const wz = -view.worldHalf + (iz + 0.5) * view.voxelSize;
              const r = Math.hypot(wx, wy, wz);
              if (r < r0 * 0.96 || r > r0 * 1.2) continue;

              const matId = channel === 'mineral' ? this.planet.sampleNearestMaterial(wx, wy, wz) : undefined;
              sampleFvmRenderColor(view, wx, wy, wz, channel, rgb, matId);
              this.metabolismPointsPos[ptCount * 3] = wx;
              this.metabolismPointsPos[ptCount * 3 + 1] = wy;
              this.metabolismPointsPos[ptCount * 3 + 2] = wz;
              this.metabolismPointsCol[ptCount * 3] = rgb[0];
              this.metabolismPointsCol[ptCount * 3 + 1] = rgb[1];
              this.metabolismPointsCol[ptCount * 3 + 2] = rgb[2];
              ptCount++;
            }
          }
        }
        const pAttr = this.metabolismFieldPoints.geometry.getAttribute('position') as THREE.BufferAttribute;
        const cAttr = this.metabolismFieldPoints.geometry.getAttribute('color') as THREE.BufferAttribute;
        pAttr.needsUpdate = true;
        cAttr.needsUpdate = true;
        this.metabolismFieldPoints.geometry.setDrawRange(0, ptCount);
      }
    }

    if (this.fvmFluxVisual) {
      const showFlux =
        this.hasWorld &&
        Boolean(this.config.showFvmFluxVectors ?? true) &&
        (isMetab || this.metabolismUiOpen);
      this.fvmFluxVisual.update(
        view,
        this.planet.baseRadius,
        this.simTimeSec,
        showFlux,
      );
    }

    if (this.fvmVoxelBlocksVisual) {
      const showBlocks =
        this.hasWorld &&
        Boolean(this.config.showFvmVoxelBlocks ?? true) &&
        (isMetab || this.metabolismUiOpen);
      this.fvmVoxelBlocksVisual.update(
        view,
        this.planet.baseRadius,
        channel,
        showBlocks,
      );
    }

    this.lastMetabolismVisualRevision = curRev;
    this.lastMetabolismVisualOverlay = overlay;
    this.lastMetabolismVisualChannel = channel;
  }

  private rebuildTerrainMaterialBindings(): void {
    if (!this.renderer || !this.hasWorld) return;
    const oldMat = this.terrainMaterial;
    this.terrainMaterial = this.createTerrainMaterial();
    this.highResGlobeMaterial = this.terrainMaterial;
    this.highResHemiMaterial = this.terrainMaterial;
    this.highResMidOuterMaterial = this.terrainMaterial;
    this.highResMidMaterial = this.terrainMaterial;
    this.highResNativeMaterial = this.terrainMaterial;
    for (const m of this.chunkMeshes) {
      if (m) m.material = this.terrainMaterial;
    }
    for (const m of this.highResMeshes.values()) {
      m.material = this.terrainMaterial;
    }
    oldMat?.dispose();
  }

  private createGravityVoxelStyleMaterial(
    mode: VisualStyleMode,
  ): THREE.MeshStandardNodeMaterial | THREE.MeshBasicNodeMaterial {
    if (mode === 'cartoon') {
      const m = new THREE.MeshBasicNodeMaterial();
      m.vertexColors = true;
      m.colorNode = buildCartoonNprColorNode({
        baseRgb: vertexColor().rgb,
        worldNormal: normalWorld,
        viewDir: normalize(cameraPosition.sub(positionWorld)),
        sunDir: this.sunDirNode,
      });
      return m;
    }
    const m = new THREE.MeshStandardNodeMaterial();
    m.vertexColors = true;
    const viewDirW = normalize(cameraPosition.sub(positionWorld));
    m.colorNode =
      mode === 'cinematic'
        ? buildCinematicEpicColorNode({
            baseRgb: vertexColor().rgb,
            worldNormal: normalWorld,
            viewDir: viewDirW,
            sunDir: this.sunDirNode,
            worldPos: positionWorld,
          })
        : mode === 'realistic'
          ? buildRealisticRadiativeColorNode({
              baseRgb: vertexColor().rgb,
              worldNormal: normalWorld,
              viewDir: viewDirW,
              sunDir: this.sunDirNode,
              roughness: float(0.76),
            })
          : vertexColor().rgb;
    m.roughnessNode = float(mode === 'realistic' ? 0.78 : mode === 'cinematic' ? 0.54 : 0.68);
    m.metalnessNode = float(mode === 'cinematic' ? 0.24 : 0.14);
    m.emissiveNode = vertexColor()
      .rgb.mul(max(float(0), vertexColor().r.sub(0.86)).mul(mode === 'cinematic' ? 3.4 : 2.4));
    return m;
  }

  private clearCartoonOutlineMeshes(): void {
    if (this.cartoonOutlineGroup) {
      for (const outline of this.cartoonOutlineMirrors.values()) {
        this.cartoonOutlineGroup.remove(outline);
      }
    }
    this.cartoonOutlineMirrors.clear();
  }

  private syncCartoonOutlineMeshes(): void {
    const mode = resolveVisualStyleMode(this.config.visualStyle);
    const wantOutlines = mode === 'cartoon' && this.hasWorld;
    if (!wantOutlines) {
      this.clearCartoonOutlineMeshes();
      if (this.cartoonOutlineGroup) this.cartoonOutlineGroup.visible = false;
      return;
    }
    if (!this.cartoonOutlineGroup) {
      this.cartoonOutlineGroup = new THREE.Group();
      this.cartoonOutlineGroup.name = 'cartoon_inverted_hull_outlines';
      this.scene.add(this.cartoonOutlineGroup);
    }
    if (!this.cartoonOutlineMat) {
      const built = createCartoonOutlineMaterial({
        thickness: Math.max(0.08, this.planet.baseRadius * 0.011),
        inkHex: 0x090d1a,
        cutawayActiveNode: this.cutawayActiveNode,
      });
      this.cartoonOutlineMat = built.material;
      this.cartoonOutlineThicknessNode = built.thicknessNode;
    }
    if (this.cartoonOutlineThicknessNode) {
      const camDist = this.camera ? this.camera.position.length() : this.planet.baseRadius * 2.5;
      const baseThick = Math.max(0.06, this.planet.baseRadius * 0.0085);
      const distScaled = Math.max(baseThick * 0.55, Math.min(this.planet.baseRadius * 0.045, camDist * 0.0042));
      this.cartoonOutlineThicknessNode.value = distScaled;
    }
    this.cartoonOutlineGroup.visible = true;

    const activeSources = new Set<THREE.Mesh>();
    if (!this.macroShellBlendActive && !this.isAnyGpuVoxelMeshActive()) {
      for (const m of this.chunkMeshes) {
        if (m && m.visible) activeSources.add(m);
      }
      for (const m of this.highResMeshes.values()) {
        if (m && m.visible) activeSources.add(m);
      }
    }
    for (const entry of this.gravityVoxelCache.values()) {
      if (entry.mesh.visible && !entry.isEmissive) activeSources.add(entry.mesh);
    }

    for (const [src, outline] of this.cartoonOutlineMirrors.entries()) {
      if (!activeSources.has(src)) {
        this.cartoonOutlineGroup.remove(outline);
        this.cartoonOutlineMirrors.delete(src);
      } else {
        outline.geometry = src.geometry;
        outline.position.copy(src.position);
        outline.quaternion.copy(src.quaternion);
        outline.scale.copy(src.scale);
      }
    }

    for (const src of activeSources) {
      if (!this.cartoonOutlineMirrors.has(src)) {
        const outline = new THREE.Mesh(src.geometry, this.cartoonOutlineMat);
        outline.castShadow = false;
        outline.receiveShadow = false;
        outline.position.copy(src.position);
        outline.quaternion.copy(src.quaternion);
        outline.scale.copy(src.scale);
        this.cartoonOutlineGroup.add(outline);
        this.cartoonOutlineMirrors.set(src, outline);
      }
    }
  }

  private applyVisualStylePipeline(mode: VisualStyleMode): void {
    const profile = getVisualStylePipelineProfile(mode);
    this.visualStyleNode.value = VISUAL_STYLE_ID[mode];
    this.appliedVisualStylePipeline = mode;

    // 1. Rebuild planet terrain & cosmos body materials with genuinely different shader classes
    if (this.renderer && this.hasWorld) {
      this.rebuildTerrainMaterialBindings();
    }
    if (this.gravityVoxelSolidMat) {
      const oldVoxMat = this.gravityVoxelSolidMat;
      this.gravityVoxelSolidMat = this.createGravityVoxelStyleMaterial(mode);
      for (const entry of this.gravityVoxelCache.values()) {
        if (!entry.isEmissive) entry.mesh.material = this.gravityVoxelSolidMat;
      }
      oldVoxMat.dispose();
    }

    // 2. Swap Macro Planet Shell & GPU Voxel pipeline visual style
    this.macroPlanetShell?.setStyle(mode);
    if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
      const effAtmo = this.getEffectiveAtmosphere();
      const effTh = this.getEffectiveThermal();
      this.gpuVoxelPipeline.syncUniforms({
        planetRadius: this.planet.baseRadius,
        surfaceAtm: effAtmo.surfacePressureAtm,
        gravityScale: this.config.gravityScale,
        coreTempC: effTh.coreTempC,
        sunDir: [this.sunDirUniform.x, this.sunDirUniform.y, this.sunDirUniform.z],
        cutawayActive: this.planet.isInteriorCutawayEnabled(),
        overlayMode: this.config.terrainOverlay,
        voxelEdges: this.config.voxelEdges,
        bloomEnabled: this.config.renderQuality.bloomEnabled,
        visualStyle: mode,
        ddaMaxSteps: clampDdaMaxSteps(this.config.ddaMaxSteps),
        ddaDensityThreshold: clampDdaDensityThreshold(this.config.ddaDensityThreshold),
        voxelEdgeWidth: clampVoxelEdgeWidth(this.config.voxelEdgeWidth),
      });
    }

    // 3. Sync Inverted-Hull Cartoon Outline pass
    this.syncCartoonOutlineMeshes();

    // 4. Update space backdrop & atmosphere scattering balance
    if (this.scene) {
      this.scene.background = new THREE.Color(profile.backdropHex);
    }
    this.rayleighNode.value =
      (this.config.atmosphere.rayleighStrength ?? 1.0) * profile.rayleighMult;
    this.mieNode.value = (this.config.atmosphere.mieHaze ?? 0.65) * profile.mieMult;

    // 5. Apply dedicated post-processing pipeline (2.39:1 letterbox, grain, vignette, split-tone LUT, bloom)
    if (!this.directorTimelineLocked && !this.isOfflineRendering) {
      this.postExposureGainNode.value = profile.exposureGain;
      this.postContrastNode.value = profile.contrast;
      this.postSaturationNode.value = profile.saturation;
      this.postLutIntensityNode.value = profile.lutIntensity;
      this.postShadowTintNode.value.set(
        profile.shadowTint[0],
        profile.shadowTint[1],
        profile.shadowTint[2],
      );
      this.postHighlightTintNode.value.set(
        profile.highlightTint[0],
        profile.highlightTint[1],
        profile.highlightTint[2],
      );
      this.postVignetteNode.value = profile.vignette;
      this.postFilmGrainNode.value = profile.filmGrain;
      this.activeBloomStrength = profile.bloomStrength;
      this.postAspectBarFracNode.value.set(0, profile.letterboxBarY);
      if (this.activeBloomNode) {
        this.activeBloomNode.strength.value = this.activeBloomStrength;
      }
      if (this.activePostGradingEnabled !== profile.enablePostGrading) {
        this.activePostGradingEnabled = profile.enablePostGrading;
        this.syncRenderPipeline(this.isOfflineRendering);
      }
    }
  }

  private applyMetabolismThermalHotspots(metabHotspots: ThermalHotspot[]): void {
    // Replace only 'metabolism'-tagged persistent hotspots while preserving brush/meteor/volcano event hotspots
    for (let i = this.thermalHotspots.length - 1; i >= 0; i--) {
      if (this.thermalHotspots[i].source === 'metabolism') {
        this.thermalHotspots.splice(i, 1);
      }
    }
    for (const h of metabHotspots) {
      if (this.thermalHotspots.length >= 24) {
        const idx = this.thermalHotspots.findIndex((item) => item.source !== 'metabolism');
        if (idx >= 0) this.thermalHotspots.splice(idx, 1);
        else break;
      }
      this.thermalHotspots.push(h);
    }

    // Update GPU shader hotspot uniforms (top 4 hotspots) so 3D thermal overlay reflects reaction exotherms live
    const posUniforms = [
      this.metabHotspotPos0,
      this.metabHotspotPos1,
      this.metabHotspotPos2,
      this.metabHotspotPos3,
    ];
    const deltas = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      const h = metabHotspots[i];
      if (h) {
        posUniforms[i].value.set(h.x, h.y, h.z, Math.max(0.1, h.radius));
        deltas[i] = h.deltaC;
      } else {
        posUniforms[i].value.set(0, 0, 0, 1);
        deltas[i] = 0;
      }
    }
    this.metabHotspotDeltaC.value.set(deltas[0], deltas[1], deltas[2], deltas[3]);
  }

  private applyMetabolismMineralOp(op: GeologicalTerrainOp): void {
    this.planet.applyBrush(
      op.wx,
      op.wy,
      op.wz,
      op.mode,
      op.radius,
      op.strength,
      op.material,
      {
        ex: op.ex,
        ey: op.ey,
        ez: op.ez,
        shape: op.shape,
        rimMaterial: op.rimMaterial ?? op.material,
        jaggedNoise: op.jaggedNoise,
      },
    );

    const len = Math.hypot(op.wx, op.wy, op.wz) || 1;
    const nx = op.wx / len;
    const ny = op.wy / len;
    const nz = op.wz / len;

    if (op.mode === 'volcano') {
      this.spawnMagmaBurst(
        op.wx + nx * op.radius * 0.4,
        op.wy + ny * op.radius * 0.4,
        op.wz + nz * op.radius * 0.4,
        nx,
        ny,
        nz,
        6,
        op.radius * 0.28,
        1.15,
        false,
      );
      this.spawnDebrisBurst(op.wx, op.wy, op.wz, nx, ny, nz, 8);
    } else if (op.mode === 'quake') {
      this.spawnShockwave(op.wx, op.wy, op.wz, nx, ny, nz, op.radius * 2.1, false, false);
      this.spawnDebrisBurst(op.wx, op.wy, op.wz, nx, ny, nz, 6);
    }

    if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
      this.gpuVoxelPipeline.syncLocalRegionFromPlanet(this.planet, op.wx, op.wy, op.wz, op.radius);
    }
    const geoField = this.planet.getGeodynamicField();
    if (geoField) {
      const massSign =
        op.mode === 'carve' || op.mode === 'quake'
          ? -1
          : op.mode === 'build' || op.mode === 'volcano'
            ? 1
            : 0;
      if (massSign !== 0) {
        geoField.applyLocalizedIsostaticUnloading(
          op.wx,
          op.wy,
          op.wz,
          op.radius,
          massSign * Math.min(0.6, op.strength * 0.14),
        );
      }
    }
    if (!this.isGpuVoxelInstancingActive()) {
      this.updateChunksWithLod(this.isSoftware ? 3 : 6);
    }
    this.waterMeshDirty = true;
  }

  private applyMetabolismFluidOp(fop: GeologicalFluidOp): void {
    const scale = this.getPlanetScale();
    const gpuFluidOn = this.isGpuMultiphaseFluidActive();
    if (fop.kind === 'spawn_rain') {
      const len = Math.hypot(fop.wx, fop.wy, fop.wz) || 1;
      const requestedCount = clamp(Math.round(fop.count), 1, 32);
      const rainRes = this.crossScaleCoupler.transferPrecipitation({
        simTimeSec: this.simTimeSec,
        requestedMassKg: requestedCount * FLUID_PARTICLE_MASS_KG,
        causeEventId: this.lastAtmosCauseId ?? this.lastVolcanoCauseId,
      });
      const count = Math.max(rainRes.transferredMassKg > 0 ? 1 : 0, Math.min(requestedCount, rainRes.spawnedParticles));
      if (count <= 0) return;
      const nx = -fop.wx / len;
      const ny = -fop.wy / len;
      const nz = -fop.wz / len;
      if (gpuFluidOn) {
        this.gpuMultiphaseFluid?.emitBurst(
          fop.wx,
          fop.wy,
          fop.wz,
          nx,
          ny,
          nz,
          FluidPhase.Water,
          count * 4,
          fop.radius,
          2.2 * Math.sqrt(scale),
          286,
        );
      } else {
        this.fluid.emitStream(fop.wx, fop.wy, fop.wz, nx, ny, nz, count, fop.radius, scale);
        this.waterMeshDirty = true;
      }
      const ev = this.systemScience.recordEvent({
        simTimeSec: this.simTimeSec,
        ageGa: this.lifecycleState.ageGa,
        domain: 'fluid',
        severity: 'info',
        code: ScienceEventCode.FLUID_BURST,
        label: `凝结降雨入海 (×${count})`,
        causeIds: this.lastAtmosCauseId ? [this.lastAtmosCauseId] : [],
        magnitude: rainRes.transferredMassKg / 1e15,
      });
      this.lastAtmosCauseId = ev.id;
    } else {
      let drained = 0;
      if (gpuFluidOn) {
        this.gpuMultiphaseFluid?.drainWithinRadius(fop.wx, fop.wy, fop.wz, fop.radius);
        drained = 4;
      } else {
        drained = this.fluid.drainWithinRadius(fop.wx, fop.wy, fop.wz, fop.radius);
        if (drained > 0) this.waterMeshDirty = true;
      }
      if (drained > 0) {
        this.crossScaleCoupler.transferEvaporation({
          simTimeSec: this.simTimeSec,
          requestedMassKg: drained * FLUID_PARTICLE_MASS_KG,
          causeEventId: this.lastVolcanoCauseId,
        });
        const ev = this.systemScience.recordEvent({
          simTimeSec: this.simTimeSec,
          ageGa: this.lifecycleState.ageGa,
          domain: 'atmosphere',
          severity: 'info',
          code: ScienceEventCode.EVAPORATION_PULSE,
          label: `液态水蒸发入大气 (×${drained})`,
          causeIds: this.lastVolcanoCauseId ? [this.lastVolcanoCauseId] : [],
          magnitude: drained,
        });
        this.lastAtmosCauseId = ev.id;
      }
    }
  }

  public setMetabolismGeologicalConfig(partial: Partial<GeologicalEvolutionConfig>): void {
    this.metabolism.setGeologicalEvolutionConfig(partial);
    this.emitTelemetrySnapshot();
  }

  public triggerGeologicalEvent(
    kind: 'volcano' | 'quake' | 'uplift' | 'erosion' | 'hydrothermal',
  ): void {
    if (!this.hasWorld) return;
    const labelMap: Record<typeof kind, string> = {
      volcano: '构造火山喷发',
      quake: '构造地震断层',
      uplift: '构造板块隆升',
      erosion: '强烈侵蚀事件',
      hydrothermal: '深层热液重塑脉动',
    };
    this.planet.recordHistoryAtomic(labelMap[kind], () => {
      this.metabolism.triggerGeologicalEvent(
        kind,
        this.planet,
        undefined,
        (op) => this.applyMetabolismMineralOp(op),
        (fop) => this.applyMetabolismFluidOp(fop),
        (hs) => this.applyMetabolismThermalHotspots(hs),
      );
    });
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  public runDeepTimeGeologicalEpoch(deltaMyr = 10): void {
    if (!this.hasWorld) return;
    this.planet.recordHistoryAtomic(`深时地质演化 +${deltaMyr}Myr`, () => {
      this.metabolism.runDeepTimeEpoch(
        deltaMyr,
        this.planet,
        (op) => this.applyMetabolismMineralOp(op),
        (fop) => this.applyMetabolismFluidOp(fop),
        (hs) => this.applyMetabolismThermalHotspots(hs),
      );
    });
    this.updateChunksWithLod(48);
    this.syncMetabolismReadOnlyVisuals(true);
    this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'astrophysics',
      severity: 'phase',
      code: ScienceEventCode.EPOCH_TRANSITION,
      label: `深时地质演化 +${deltaMyr} Myr`,
      magnitude: deltaMyr,
      metrics: { deltaMyr, ageGa: this.lifecycleState.ageGa },
    });
    this.emitTelemetrySnapshot();
  }

  public undo(): { ok: boolean; label?: string } {
    if (!this.hasWorld) return { ok: false };
    this.isSculpting = false;
    const res = this.planet.undo();
    if (!res) return { ok: false };
    this.rebuildTerrainAfterHistoryStep(res);
    this.sound.playProbe();
    this.emitTelemetrySnapshot();
    return { ok: true, label: res.entry.label };
  }

  public redo(): { ok: boolean; label?: string } {
    if (!this.hasWorld) return { ok: false };
    this.isSculpting = false;
    const res = this.planet.redo();
    if (!res) return { ok: false };
    this.rebuildTerrainAfterHistoryStep(res);
    this.sound.playBuild();
    this.emitTelemetrySnapshot();
    return { ok: true, label: res.entry.label };
  }

  private rebuildTerrainAfterHistoryStep(res: {
    entry: { center: [number, number, number]; radius: number };
    modifiedChunks: number[];
    dirtySparseKeys: string[];
  }): void {
    this.terrainMeshForceDirty = true;
    this.updateChunksWithLod(Math.max(128, res.modifiedChunks.length + 16));
    this.highResStreamDirty = true;
    if (this.planet.isHighResStreaming) {
      this.updateHighResStreaming(null, Math.max(128, res.dirtySparseKeys.length + 48));
      for (const key of res.dirtySparseKeys) {
        this.invalidateChunkGeoCache(key);
        const sc = this.planet.sparseChunks.get(key);
        const existingMesh = this.highResMeshes.get(key);
        if (sc && sc.dirty && existingMesh) {
          this.highResGroup?.remove(existingMesh);
          this.highResMeshes.delete(key);
          this.visibleHighResKeys.delete(key);
        }
      }
      this.updateHighResStreaming(null, Math.max(64, res.dirtySparseKeys.length + 16));
    }
    const [cx, cy, cz] = res.entry.center;
    this.metabolism.syncLocalTerrainPorosity(
      cx,
      cy,
      cz,
      Math.max(res.entry.radius, this.planet.voxelSize * 2),
      this.planet,
    );
    this.gpuVoxelPipeline?.syncLocalRegionFromPlanet(
      this.planet,
      cx,
      cy,
      cz,
      Math.max(res.entry.radius, this.planet.voxelSize * 2),
    );
    this.waterMeshDirty = true;
    this.telemetryTimer = 1;
  }

  public togglePlanetInteriorCutaway(): boolean {
    if (!this.hasWorld) return false;
    const next = !this.planet.isInteriorCutawayEnabled();
    this.planet.setInteriorCutaway(next);
    this.cutawayActiveNode.value = next ? 1.0 : 0.0;
    this.syncOceanSeaMeshScale();
    this.updateChunksWithLod(64);
    this.syncGpuVoxelMeshVisibility();
    this.waterMeshDirty = true;
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
    return next;
  }

  public getMetabolismSnapshot(): MetabolismSummarySnapshot {
    return this.metabolism.getSummarySnapshot();
  }

  public setMetabolismMode(mode: MetabolismDemoMode): void {
    this.metabolism.resetDemo(mode);
    this.planet.fvmGrid = this.metabolism.grid;
    this.applyMetabolismThermalHotspots([]);
    this.syncCouplingZoneLines();
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  public setMetabolismBackend(
    cellsPerAxis: FvmResolutionCells,
    backend: FvmComputeBackendKind,
  ): void {
    const { maxComputeStorage, maxFragStorage } = this.getWebGpuStorageLimits();
    const webGpuOk =
      this.backendDiagnostic.backend === 'WebGPU' &&
      !this.metabolismFaulted &&
      maxComputeStorage >= 8 &&
      maxFragStorage >= FVM_FRAGMENT_STORAGE_BUFFER_COUNT;
    const { changedShaderBinding } = this.metabolism.configureComputeBackend(
      webGpuOk,
      cellsPerAxis,
      backend,
      webGpuOk ? this.renderer : null,
    );
    if (changedShaderBinding) {
      this.rebuildTerrainMaterialBindings();
    }
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  public setMetabolismRunning(running: boolean): void {
    this.metabolism.running = running;
    this.emitTelemetrySnapshot();
  }

  public stepMetabolismOnce(): void {
    this.metabolism.stepOnce(this.metabolism.fixedDtSec);
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  public setMetabolismParams(params: {
    feedRatePerSec?: number;
    exhaustRatePerSec?: number;
    ambientTempK?: number;
    timeScale?: number;
  }): void {
    if (params.feedRatePerSec !== undefined) {
      this.metabolism.grid.feedRatePerSec = Math.max(0, params.feedRatePerSec);
    }
    if (params.exhaustRatePerSec !== undefined) {
      this.metabolism.grid.exhaustRatePerSec = Math.max(0, params.exhaustRatePerSec);
    }
    if (params.ambientTempK !== undefined) {
      const targetT = clamp(params.ambientTempK, 140, 2200);
      this.metabolism.grid.ambientTempK = targetT;
      this.metabolism.grid.temperatureK.fill(targetT);
      this.metabolism.grid.syncInternalEnergyFromTemp();
      this.metabolism.grid.revision++;
      this.metabolism.grid.publishRenderSnapshot();
    }
    if (params.timeScale !== undefined) {
      this.metabolism.timeScale = clamp(params.timeScale, 0.1, 8.0);
    }
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  public setMetabolismAutoCalibrate(enabled: boolean): void {
    this.metabolism.autoCalibrateEnabled = enabled;
    this.emitTelemetrySnapshot();
  }

  public setMetabolismFeedbackConfig(partial: Partial<PlanetaryFeedbackConfig>): void {
    this.metabolism.feedbackConfig = {
      ...this.metabolism.feedbackConfig,
      ...partial,
    };
    if (!this.metabolism.feedbackConfig.thermalFeedbackEnabled) {
      this.applyMetabolismThermalHotspots([]);
    }
    this.emitTelemetrySnapshot();
  }

  public runMetabolismMicroCalibration(zoneId?: string): MicroCalibrationRecord | null {
    const rec = this.metabolism.runMicroCalibration(zoneId);
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
    return rec;
  }

  public injectMetabolismPerturbation(
    speciesIndex = 1,
    amountMolM3 = 1.6,
  ): void {
    const r0 = this.planet.baseRadius;
    this.metabolism.injectPerturbation(0, r0 * 0.96, 0, speciesIndex, amountMolM3);
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
  }

  public injectMetabolismNutrientBurst(): number {
    const touched = this.metabolism.injectCellularNutrientBurst();
    this.syncMetabolismReadOnlyVisuals(true);
    this.emitTelemetrySnapshot();
    return touched;
  }

  public setMetabolismUiOpen(open: boolean): void {
    this.metabolismUiOpen = open;
    this.syncCouplingZoneLines();
    this.syncMetabolismReadOnlyVisuals(true);
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public lockHoveredMetabolismVox(): boolean {
    const pos = this.lastHoveredWorldPos ?? this.metabolism.getPrimaryProtocellZoneCenter();
    this.lockedVoxWorldPos = [pos[0], pos[1], pos[2]];
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
    return true;
  }

  public unlockMetabolismVox(): void {
    this.lockedVoxWorldPos = null;
    this.lockedVoxVisual?.update(null, 0, false);
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public toggleMetabolismVoxLock(): boolean {
    if (this.lockedVoxWorldPos) {
      this.unlockMetabolismVox();
      return false;
    }
    return this.lockHoveredMetabolismVox();
  }

  public focusCameraOnProtocellZone(): void {
    if (!this.hasWorld) return;
    const [zx, zy, zz] = this.metabolism.getPrimaryProtocellZoneCenter();
    this.updateConfig({
      cameraMode: 'perspective',
      showCouplingZones: true,
      showProtocell3d: true,
    });
    this.perspTarget.set(zx, zy, zz);
    this.perspDist = Math.max(2.6, this.planet.baseRadius * 0.44);
    this.perspYaw = 0.65;
    this.perspPitch = 0.42;
    this.emitTelemetrySnapshot();
  }

  public runMetabolismBifurcationSweep(): BifurcationSweepReport {
    const report = this.metabolism.runAutocatalyticBifurcationSweep();
    this.emitTelemetrySnapshot();
    return report;
  }

  public testMetabolismPicHook(zoneId?: string): LagrangianBoundaryState | null {
    const res = this.metabolism.testPicCouplingInterface(zoneId);
    this.emitTelemetrySnapshot();
    return res;
  }

  private setupCoordGridOverlay(): void {
    this.coordGridGroup = new THREE.Group();
    this.coordGridGroup.visible = this.config.showCoordGrid;
    this.scene.add(this.coordGridGroup);
    this.rebuildCoordGridOverlay();
  }

  private rebuildCoordGridOverlay(): void {
    if (!this.coordGridGroup) return;
    const baseR = this.planet.baseRadius;
    if (Math.abs(this.coordGridBuiltRadius - baseR) < 1e-4 && this.coordGridGroup.children.length > 0) {
      return;
    }
    this.coordGridBuiltRadius = baseR;

    while (this.coordGridGroup.children.length > 0) {
      const child = this.coordGridGroup.children.pop() as THREE.Object3D & {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material;
      };
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }

    const rGrid = baseR * 1.18 + Math.max(0.25, this.planet.voxelSize * 0.8);
    const verts: number[] = [];
    const cols: number[] = [];

    const pushSeg = (
      ax: number,
      ay: number,
      az: number,
      bx: number,
      by: number,
      bz: number,
      cr: number,
      cg: number,
      cb: number,
    ) => {
      verts.push(ax, ay, az, bx, by, bz);
      cols.push(cr, cg, cb, cr, cg, cb);
    };

    const segs = 96;
    // Latitude parallels every 30° (-60..+60)
    for (let latDeg = -60; latDeg <= 60; latDeg += 30) {
      const lat = (latDeg * Math.PI) / 180;
      const cosL = Math.cos(lat);
      const y = rGrid * Math.sin(lat);
      const isEq = latDeg === 0;
      const cr = isEq ? 0.16 : 0.24;
      const cg = isEq ? 0.92 : 0.62;
      const cb = isEq ? 0.72 : 0.88;
      for (let i = 0; i < segs; i++) {
        const a0 = (i / segs) * Math.PI * 2;
        const a1 = ((i + 1) / segs) * Math.PI * 2;
        pushSeg(
          rGrid * cosL * Math.cos(a0),
          y,
          rGrid * cosL * Math.sin(a0),
          rGrid * cosL * Math.cos(a1),
          y,
          rGrid * cosL * Math.sin(a1),
          cr,
          cg,
          cb,
        );
      }
    }

    // Meridians every 30° (0..330)
    for (let lonDeg = 0; lonDeg < 180; lonDeg += 30) {
      const lon = (lonDeg * Math.PI) / 180;
      const cosLon = Math.cos(lon);
      const sinLon = Math.sin(lon);
      const isPrime = lonDeg === 0;
      const cr = isPrime ? 0.98 : 0.22;
      const cg = isPrime ? 0.78 : 0.56;
      const cb = isPrime ? 0.22 : 0.84;
      for (let i = 0; i < segs; i++) {
        const t0 = (i / segs) * Math.PI * 2;
        const t1 = ((i + 1) / segs) * Math.PI * 2;
        pushSeg(
          rGrid * Math.cos(t0) * cosLon,
          rGrid * Math.sin(t0),
          rGrid * Math.cos(t0) * sinLon,
          rGrid * Math.cos(t1) * cosLon,
          rGrid * Math.sin(t1),
          rGrid * Math.cos(t1) * sinLon,
          cr,
          cg,
          cb,
        );
      }
    }

    // ECEF Principal Axes (X Prime Meridian, Y North Pole, Z 90°E)
    const axisExt = rGrid * 1.24;
    pushSeg(-axisExt, 0, 0, axisExt, 0, 0, 0.96, 0.36, 0.36); // X
    pushSeg(0, -axisExt, 0, 0, axisExt, 0, 0.32, 0.92, 0.48); // Y
    pushSeg(0, 0, -axisExt, 0, 0, axisExt, 0.32, 0.68, 0.98); // Z

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    const mat = new THREE.LineBasicNodeMaterial();
    mat.vertexColors = true;
    mat.colorNode = vertexColor();
    mat.opacityNode = float(0.45);
    mat.transparent = true;

    const lines = new THREE.LineSegments(geo, mat);
    lines.frustumCulled = false;
    this.coordGridGroup.add(lines);
  }

  private setupSurveyOverlayGroup(): void {
    this.surveyOverlayGroup = new THREE.Group();
    this.scene.add(this.surveyOverlayGroup);
  }

  private setupDirectorGizmoGroup(): void {
    this.directorGizmoGroup = new THREE.Group();
    this.directorGizmoGroup.visible = false;
    this.scene.add(this.directorGizmoGroup);
  }

  public updateDirectorGizmoOverlay(
    project: DirectorTimelineProject | null,
    anchor: DirectorSceneAnchor | null,
    visible: boolean,
  ): void {
    if (!this.directorGizmoGroup) return;
    while (this.directorGizmoGroup.children.length > 0) {
      const child = this.directorGizmoGroup.children.pop() as THREE.Object3D & {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material;
      };
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }
    this.directorGizmoGroup.visible = visible && Boolean(project && anchor);
    if (!visible || !project || !anchor) return;

    const scale = this.getPlanetScale();
    const dur = Math.max(0.25, project.durationSec);

    // 1. 3D Spline Camera Trajectory
    if (project.cameraTrack.length >= 2) {
      const steps = Math.max(24, Math.min(120, project.cameraTrack.length * 14));
      const pts: number[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = (i / steps) * dur;
        const pose = evaluateCameraTrackPose(project.cameraTrack, t, anchor);
        pts.push(pose.position[0], pose.position[1], pose.position[2]);
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const lineMat = new THREE.LineBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
      });
      const line = new THREE.Line(lineGeo, lineMat);
      line.frustumCulled = false;
      this.directorGizmoGroup.add(line);

      // Camera keyframe frustum markers
      for (const kf of project.cameraTrack) {
        const coneGeo = new THREE.ConeGeometry(0.28 * scale, 0.56 * scale, 4);
        const coneMat = new THREE.MeshBasicMaterial({
          color: 0x06b6d4,
          wireframe: true,
        });
        const cone = new THREE.Mesh(coneGeo, coneMat);
        cone.position.set(kf.position[0], kf.position[1], kf.position[2]);
        cone.lookAt(kf.lookAt[0], kf.lookAt[1], kf.lookAt[2]);
        cone.rotateX(-Math.PI / 2);
        this.directorGizmoGroup.add(cone);
      }
    }

    // 2. Planetary Event Pins anchored on spherical surface (latDeg, lonDeg)
    for (const ev of project.eventTrack) {
      if (!ev.enabled) continue;
      const latRad = (clamp(ev.latDeg, -89.5, 89.5) * Math.PI) / 180;
      const lonRad = (ev.lonDeg * Math.PI) / 180;
      const [dx, dy, dz] = lonLatToDir(lonRad, latRad);
      const surfR = this.planet.findSurfaceRadiusAlongRay(dx, dy, dz);
      const liftR = surfR + Math.max(this.planet.nativeVoxelSize * 2, 0.55 * scale);
      const meta = WORLD_EVENT_META.find((m) => m.type === ev.type);
      const hex = meta?.colorHex ?? '#f43f5e';

      const stemGeo = new THREE.BufferGeometry();
      stemGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [dx * surfR, dy * surfR, dz * surfR, dx * liftR, dy * liftR, dz * liftR],
          3,
        ),
      );
      const stemMat = new THREE.LineBasicMaterial({ color: hex });
      const stem = new THREE.Line(stemGeo, stemMat);
      stem.frustumCulled = false;
      this.directorGizmoGroup.add(stem);

      const pinGeo = new THREE.OctahedronGeometry(0.24 * scale, 0);
      const pinMat = new THREE.MeshBasicMaterial({ color: hex });
      const pin = new THREE.Mesh(pinGeo, pinMat);
      pin.position.set(dx * liftR, dy * liftR, dz * liftR);
      this.directorGizmoGroup.add(pin);
    }
  }

  public updateSurveyOverlays(
    benchmarks: ReadonlyArray<SurveyBenchmark>,
    transectSamples: ReadonlyArray<{ worldPos: [number, number, number] }>,
    pendingTransectA: [number, number, number] | null,
    activeBorehole: BoreholeLogReport | null,
    activeAttitude: GeologicalAttitude | null,
  ): void {
    if (!this.surveyOverlayGroup) return;
    while (this.surveyOverlayGroup.children.length > 0) {
      const child = this.surveyOverlayGroup.children.pop() as THREE.Object3D & {
        geometry?: THREE.BufferGeometry;
        material?: THREE.Material;
      };
      child.geometry?.dispose?.();
      child.material?.dispose?.();
    }

    const scale = this.getPlanetScale();
    const lift = Math.max(this.planet.nativeVoxelSize * 0.45, 0.05 * scale);
    const stemH = Math.max(this.planet.nativeVoxelSize * 2.5, 0.72 * scale);

    // 1. Survey Benchmark Pins (vertical mast + diamond cap)
    if (benchmarks.length > 0) {
      const segs: number[] = [];
      const cols: number[] = [];
      for (const b of benchmarks) {
        const [wx, wy, wz] = b.worldPos;
        const r = Math.hypot(wx, wy, wz) || this.planet.baseRadius;
        const ux = wx / r;
        const uy = wy / r;
        const uz = wz / r;
        const tx = wx + ux * stemH;
        const ty = wy + uy * stemH;
        const tz = wz + uz * stemH;
        segs.push(wx, wy, wz, tx, ty, tz);
        cols.push(0.22, 0.74, 0.97, 0.22, 0.96, 0.85);

        const capGeo = new THREE.OctahedronGeometry(0.16 * scale, 0);
        const capMat = new THREE.MeshBasicNodeMaterial();
        capMat.colorNode = color(0x38bdf8);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.set(tx, ty, tz);
        this.surveyOverlayGroup.add(cap);
      }
      const pinGeo = new THREE.BufferGeometry();
      pinGeo.setAttribute('position', new THREE.Float32BufferAttribute(segs, 3));
      pinGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
      const pinMat = new THREE.LineBasicNodeMaterial();
      pinMat.vertexColors = true;
      pinMat.colorNode = vertexColor();
      const pinLines = new THREE.LineSegments(pinGeo, pinMat);
      pinLines.frustumCulled = false;
      this.surveyOverlayGroup.add(pinLines);
    }

    // 2. Pending Transect Start Pin (Point A)
    if (pendingTransectA) {
      const [wx, wy, wz] = pendingTransectA;
      const r = Math.hypot(wx, wy, wz) || this.planet.baseRadius;
      const ringGeo = new THREE.SphereGeometry(0.18 * scale, 12, 12);
      const ringMat = new THREE.MeshBasicNodeMaterial();
      ringMat.colorNode = color(0x2dd4bf);
      const m = new THREE.Mesh(ringGeo, ringMat);
      m.position.set(wx + (wx / r) * lift * 2, wy + (wy / r) * lift * 2, wz + (wz / r) * lift * 2);
      this.surveyOverlayGroup.add(m);
    }

    // 3. Active Geodesic Transect Polyline
    if (transectSamples.length >= 2) {
      const pts: number[] = [];
      for (const s of transectSamples) {
        const [wx, wy, wz] = s.worldPos;
        const r = Math.hypot(wx, wy, wz) || this.planet.baseRadius;
        pts.push(wx + (wx / r) * lift, wy + (wy / r) * lift, wz + (wz / r) * lift);
      }
      const lineGeo = new THREE.BufferGeometry();
      lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const lineMat = new THREE.LineBasicNodeMaterial();
      lineMat.colorNode = color(0x2dd4bf);
      const line = new THREE.Line(lineGeo, lineMat);
      line.frustumCulled = false;
      this.surveyOverlayGroup.add(line);
    }

    // 4. Active Borehole Collar & Radial Core Line
    if (activeBorehole) {
      const [cx, cy, cz] = activeBorehole.collarPos;
      const r = Math.hypot(cx, cy, cz) || this.planet.baseRadius;
      const ux = cx / r;
      const uy = cy / r;
      const uz = cz / r;
      const topR = r + stemH * 1.1;
      const botR = Math.max(0.1, r - activeBorehole.drilledDepthM);
      const bGeo = new THREE.BufferGeometry();
      bGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [ux * topR, uy * topR, uz * topR, ux * botR, uy * botR, uz * botR],
          3,
        ),
      );
      const bMat = new THREE.LineBasicNodeMaterial();
      bMat.colorNode = color(0xc084fc);
      const bLine = new THREE.LineSegments(bGeo, bMat);
      bLine.frustumCulled = false;
      this.surveyOverlayGroup.add(bLine);

      const collarGeo = new THREE.CylinderGeometry(0.18 * scale, 0.18 * scale, 0.12 * scale, 16);
      const collarMat = new THREE.MeshBasicNodeMaterial();
      collarMat.colorNode = color(0xa855f7);
      const collarMesh = new THREE.Mesh(collarGeo, collarMat);
      collarMesh.position.set(cx + ux * lift, cy + uy * lift, cz + uz * lift);
      collarMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(ux, uy, uz));
      this.surveyOverlayGroup.add(collarMesh);
    }

    // 5. Active Strike/Dip Clinometer Vector
    if (activeAttitude) {
      const [ax, ay, az] = activeAttitude.worldPos;
      const [nx, ny, nz] = activeAttitude.normal;
      const tipLen = stemH * 1.15;
      const attGeo = new THREE.BufferGeometry();
      attGeo.setAttribute(
        'position',
        new THREE.Float32BufferAttribute(
          [
            ax + nx * lift,
            ay + ny * lift,
            az + nz * lift,
            ax + nx * (lift + tipLen),
            ay + ny * (lift + tipLen),
            az + nz * (lift + tipLen),
          ],
          3,
        ),
      );
      const attMat = new THREE.LineBasicNodeMaterial();
      attMat.colorNode = color(0xfbbf24);
      const attLine = new THREE.LineSegments(attGeo, attMat);
      attLine.frustumCulled = false;
      this.surveyOverlayGroup.add(attLine);
    }
  }

  private refreshChunkBoundsOverlay(): void {
    if (!this.chunkBoundsLines || !this.config.showChunkBounds) return;
    this.chunkBoundsDirty = false;
    const neededVerts = Math.max(1, this.activeChunks) * 24;
    if (this.chunkBoundsPos.length < neededVerts * 3) {
      this.chunkBoundsPos = new Float32Array(neededVerts * 3);
      this.chunkBoundsCol = new Float32Array(neededVerts * 3);
      this.chunkBoundsLines.geometry.setAttribute(
        'position',
        new THREE.BufferAttribute(this.chunkBoundsPos, 3),
      );
      this.chunkBoundsLines.geometry.setAttribute(
        'color',
        new THREE.BufferAttribute(this.chunkBoundsCol, 3),
      );
    }
    const chunkWorldSize = CHUNK_CELLS * this.planet.voxelSize;
    const n = this.planet.chunksPerAxis;
    let v = 0;

    // LOD colors: LOD0 green, LOD1 sky blue, LOD2 amber
    const lodColors: Record<number, [number, number, number]> = {
      0: [0.2, 0.9, 0.5],
      1: [0.22, 0.74, 0.97],
      2: [0.98, 0.72, 0.2],
    };

    for (let cz = 0; cz < n; cz++) {
      const z0 = this.planet.gridToWorld(cz * CHUNK_CELLS);
      for (let cy = 0; cy < n; cy++) {
        const y0 = this.planet.gridToWorld(cy * CHUNK_CELLS);
        for (let cx = 0; cx < n; cx++) {
          const ci = this.planet.chunkIndex(cx, cy, cz);
          const mesh = this.chunkMeshes[ci];
          const lod = this.chunkLod[ci];
          if (!mesh || lod < 0) continue;

          const x0 = this.planet.gridToWorld(cx * CHUNK_CELLS);
          const col = lodColors[lod] ?? [0.6, 0.7, 0.8];

          for (let e = 0; e < BOX_EDGES.length; e++) {
            const [ax, ay, az, bx, by, bz] = BOX_EDGES[e];
            const p0 = v * 3;
            this.chunkBoundsPos[p0] = x0 + ax * chunkWorldSize;
            this.chunkBoundsPos[p0 + 1] = y0 + ay * chunkWorldSize;
            this.chunkBoundsPos[p0 + 2] = z0 + az * chunkWorldSize;
            this.chunkBoundsCol[p0] = col[0];
            this.chunkBoundsCol[p0 + 1] = col[1];
            this.chunkBoundsCol[p0 + 2] = col[2];
            v++;

            const p1 = v * 3;
            this.chunkBoundsPos[p1] = x0 + bx * chunkWorldSize;
            this.chunkBoundsPos[p1 + 1] = y0 + by * chunkWorldSize;
            this.chunkBoundsPos[p1 + 2] = z0 + bz * chunkWorldSize;
            this.chunkBoundsCol[p1] = col[0];
            this.chunkBoundsCol[p1 + 1] = col[1];
            this.chunkBoundsCol[p1 + 2] = col[2];
            v++;
          }
        }
      }
    }

    const posAttr = this.chunkBoundsLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const colAttr = this.chunkBoundsLines.geometry.getAttribute('color') as THREE.BufferAttribute;
    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.chunkBoundsLines.geometry.setDrawRange(0, v);
  }

  private desiredLodForChunk(ci: number): ChunkLodLevel {
    if (this.config.lodMode !== 'auto') {
      return this.config.lodMode;
    }
    const cx = this.chunkCenters[ci * 3];
    const cy = this.chunkCenters[ci * 3 + 1];
    const cz = this.chunkCenters[ci * 3 + 2];
    const dx = this.camera.position.x - cx;
    const dy = this.camera.position.y - cy;
    const dz = this.camera.position.z - cz;
    const dist = Math.hypot(dx, dy, dz);

    const prev = this.chunkLod[ci];
    return computeSmartLodWithHysteresis({
      dist,
      prevLod: prev,
      lod0Dist: this.config.lod0Dist,
      lod1Dist: this.config.lod1Dist,
      planetScale: this.getPlanetScale(),
      hysteresisMeters: this.config.lodHysteresisMeters,
    });
  }

  private invalidateChunkGeoCache(chunkKey: string): void {
    const cacheKeys = this.highResGeoByChunk.get(chunkKey);
    if (!cacheKeys) return;
    for (const ck of cacheKeys) {
      const entry = this.highResGeoCache.get(ck);
      if (entry) {
        entry.geo.dispose();
        this.highResGeoCache.delete(ck);
      }
    }
    this.highResGeoByChunk.delete(chunkKey);
  }

  private clearHighResGeoCache(): void {
    for (const entry of this.highResGeoCache.values()) {
      entry.geo.dispose();
    }
    this.highResGeoCache.clear();
    this.highResGeoByChunk.clear();
  }

  private storeChunkGeoCache(chunkKey: string, seamMask: number, geo: THREE.BufferGeometry, vertCount: number): void {
    const ck = `${chunkKey}|${seamMask}`;
    const prev = this.highResGeoCache.get(ck);
    if (prev && prev.geo !== geo) {
      prev.geo.dispose();
      this.highResGeoCache.delete(ck);
    }
    this.highResGeoCache.set(ck, { geo, vertCount, chunkKey });
    let set = this.highResGeoByChunk.get(chunkKey);
    if (!set) {
      set = new Set<string>();
      this.highResGeoByChunk.set(chunkKey, set);
    }
    set.add(ck);
  }

  private evictHighResGeoCache(maxEntries = 2800): void {
    if (this.highResGeoCache.size <= maxEntries) return;
    let toDrop = this.highResGeoCache.size - maxEntries;
    for (const [ck, entry] of this.highResGeoCache.entries()) {
      if (toDrop <= 0) break;
      const boundMesh = this.highResMeshes.get(entry.chunkKey);
      if (boundMesh && boundMesh.geometry === entry.geo && this.visibleHighResKeys.has(entry.chunkKey)) {
        continue;
      }
      entry.geo.dispose();
      this.highResGeoCache.delete(ck);
      const set = this.highResGeoByChunk.get(entry.chunkKey);
      if (set) {
        set.delete(ck);
        if (set.size === 0) this.highResGeoByChunk.delete(entry.chunkKey);
      }
      toDrop--;
    }
  }

  private clearHighResMeshes(): void {
    if (this.highResMeshes.size > 0) {
      for (const mesh of this.highResMeshes.values()) {
        this.highResGroup?.remove(mesh);
      }
      this.highResMeshes.clear();
    }
    this.clearHighResGeoCache();
    this.visibleHighResKeys.clear();
    this.highResVertices = 0;
    this.highResActiveCount = 0;
    this.lastHighResHideMacro = false;
    this.highResStreamDirty = true;
    this.lastStreamPendingTotal = 1;
    for (const m of this.chunkMeshes) {
      if (m) m.visible = true;
    }
    for (const c of this.planet.sparseChunks.values()) {
      c.dirty = true;
      c.lastSeamMask = -1;
    }
  }

  private updateHighResStreaming(
    hoveredHit: ReturnType<VoxelPlanet['raycastTerrain']> | null,
    budget = 28,
    explicitOverride?: {
      focus: readonly [number, number, number];
      dist: number;
      lodModeOverride?: LodMode;
    },
    timeBudgetMs = Number.POSITIVE_INFINITY,
  ): HighResStreamBatch | null {
    void hoveredHit;
    if (!this.planet.isHighResStreaming || !this.highResGroup) {
      if (this.highResMeshes.size > 0) {
        this.clearHighResMeshes();
      }
      return null;
    }

    // Anchor streaming focus to the active camera target / surface region
    let fx = 0;
    let fy = 1;
    let fz = 0;
    let useExplicitFocus = false;
    let effectiveCamDistOverride: number | null = null;

    if (explicitOverride) {
      this.lastHighResFocus.set(
        explicitOverride.focus[0],
        explicitOverride.focus[1],
        explicitOverride.focus[2],
      );
      useExplicitFocus = true;
      effectiveCamDistOverride = explicitOverride.dist;
    } else if (this.config.cameraMode === 'explorer' && (this.phase === 'playing' || this.isGenerating)) {
      const pLen = this.playerPos.length();
      if (pLen > 1e-4) {
        fx = this.playerPos.x / pLen;
        fy = this.playerPos.y / pLen;
        fz = this.playerPos.z / pLen;
      }
    } else if (this.config.cameraMode === 'firstPerson' && (this.phase === 'playing' || this.isGenerating)) {
      if (this.camera) {
        this.camera.getWorldDirection(this._v1);
        const canReuseFocus =
          this.lastStreamPendingTotal === 0 &&
          this.highResMeshes.size > 0 &&
          this.camera.position.distanceToSquared(this.lastStreamCamPos) <
            Math.max(1e-6, this.planet.nativeVoxelSize * this.planet.nativeVoxelSize * 4) &&
          this._v1.dot(this.lastStreamCamFwd) >= 0.992 &&
          this.lastStreamVoxelRevision === this.planet.voxelRevision;
        if (canReuseFocus) {
          this.lastHighResFocus.copy(this.lastStreamFocusCheck);
          useExplicitFocus = true;
        } else {
          const fpHit = this.planet.raycastTerrain(
            this.camera.position.x,
            this.camera.position.y,
            this.camera.position.z,
            this._v1.x,
            this._v1.y,
            this._v1.z,
            this.planet.worldHalf * 3.0,
          );
          if (fpHit.hit) {
            this.lastHighResFocus.set(fpHit.x, fpHit.y, fpHit.z);
            useExplicitFocus = true;
          }
        }
      }
      if (!useExplicitFocus) {
        const pLen = this.playerPos.length();
        if (pLen > 1e-4) {
          fx = this.playerPos.x / pLen;
          fy = this.playerPos.y / pLen;
          fz = this.playerPos.z / pLen;
        }
      }
    } else if (this.config.cameraMode === 'orbit' && (this.phase === 'playing' || this.isGenerating)) {
      if (this.config.orbitCameraUnlocked) {
        fx = this.orbitDir.x;
        fy = this.orbitDir.y;
        fz = this.orbitDir.z;
      } else {
        const cosP = Math.cos(this.orbitPitch);
        fx = cosP * Math.cos(this.orbitYaw);
        fy = Math.sin(this.orbitPitch);
        fz = cosP * Math.sin(this.orbitYaw);
      }
    } else if (this.config.cameraMode === 'detail' && (this.phase === 'playing' || this.isGenerating)) {
      this.lastHighResFocus.copy(this.detailTarget);
      useExplicitFocus = true;
      effectiveCamDistOverride = this.detailOptics.effectiveStreamDist;
    } else if (this.config.cameraMode === 'landing' && (this.phase === 'playing' || this.isGenerating)) {
      if (this.landingStage === 'descending') {
        this.lastHighResFocus.copy(this.landingSite);
        useExplicitFocus = true;
      } else if (this.landingStage === 'landed') {
        if (this.camera) {
          this.camera.getWorldDirection(this._v1);
          const canReuseFocus =
            this.lastStreamPendingTotal === 0 &&
            this.highResMeshes.size > 0 &&
            this.camera.position.distanceToSquared(this.lastStreamCamPos) <
              Math.max(1e-6, this.planet.nativeVoxelSize * this.planet.nativeVoxelSize * 4) &&
            this._v1.dot(this.lastStreamCamFwd) >= 0.992 &&
            this.lastStreamVoxelRevision === this.planet.voxelRevision;
          if (canReuseFocus) {
            this.lastHighResFocus.copy(this.lastStreamFocusCheck);
            useExplicitFocus = true;
          } else {
            const lHit = this.planet.raycastTerrain(
              this.camera.position.x,
              this.camera.position.y,
              this.camera.position.z,
              this._v1.x,
              this._v1.y,
              this._v1.z,
              this.planet.worldHalf * 3.0,
            );
            if (lHit.hit) {
              this.lastHighResFocus.set(lHit.x, lHit.y, lHit.z);
              useExplicitFocus = true;
            }
          }
        }
        if (!useExplicitFocus) {
          const lLen = this.landingPos.length();
          if (lLen > 1e-4) {
            fx = this.landingPos.x / lLen;
            fy = this.landingPos.y / lLen;
            fz = this.landingPos.z / lLen;
          }
        }
      } else if (this.landingHasHover) {
        this.lastHighResFocus.copy(this.landingHoverPos);
        useExplicitFocus = true;
      } else if (this.config.orbitCameraUnlocked) {
        fx = this.landingOrbitDir.x;
        fy = this.landingOrbitDir.y;
        fz = this.landingOrbitDir.z;
      } else {
        const cosP = Math.cos(this.landingOrbitPitch);
        fx = cosP * Math.cos(this.landingOrbitYaw);
        fy = Math.sin(this.landingOrbitPitch);
        fz = cosP * Math.sin(this.landingOrbitYaw);
      }
    } else if (
      (this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye') &&
      (this.phase === 'playing' || this.isGenerating)
    ) {
      const tLen = this.perspTarget.length();
      if (tLen > this.planet.baseRadius * 0.25) {
        fx = this.perspTarget.x / tLen;
        fy = this.perspTarget.y / tLen;
        fz = this.perspTarget.z / tLen;
      } else if (this.camera) {
        this._v1.copy(this.camera.position).sub(this.perspTarget);
        const dLen = this._v1.length();
        if (dLen > 1e-4) {
          fx = this._v1.x / dLen;
          fy = this._v1.y / dLen;
          fz = this._v1.z / dLen;
        }
      }
    } else if (this.config.cameraMode === 'fps' && (this.phase === 'playing' || this.isGenerating)) {
      if (this.camera) {
        this.camera.getWorldDirection(this._v1);
        const canReuseFocus =
          this.lastStreamPendingTotal === 0 &&
          this.highResMeshes.size > 0 &&
          this.camera.position.distanceToSquared(this.lastStreamCamPos) <
            Math.max(1e-6, this.planet.nativeVoxelSize * this.planet.nativeVoxelSize * 4) &&
          this._v1.dot(this.lastStreamCamFwd) >= 0.992 &&
          this.lastStreamVoxelRevision === this.planet.voxelRevision;
        if (canReuseFocus) {
          this.lastHighResFocus.copy(this.lastStreamFocusCheck);
          useExplicitFocus = true;
        } else {
          const fpsHit = this.planet.raycastTerrain(
            this.fpsPos.x,
            this.fpsPos.y,
            this.fpsPos.z,
            this._v1.x,
            this._v1.y,
            this._v1.z,
            this.planet.worldHalf * 4.5,
          );
          if (fpsHit.hit) {
            this.lastHighResFocus.set(fpsHit.x, fpsHit.y, fpsHit.z);
            useExplicitFocus = true;
          }
        }
      }
      if (!useExplicitFocus) {
        const fLen = this.fpsPos.length();
        if (fLen > 1e-4) {
          fx = this.fpsPos.x / fLen;
          fy = this.fpsPos.y / fLen;
          fz = this.fpsPos.z / fLen;
        }
      }
    } else if (this.camera) {
      const cLen = this.camera.position.length();
      if (cLen > 1e-4) {
        fx = this.camera.position.x / cLen;
        fy = this.camera.position.y / cLen;
        fz = this.camera.position.z / cLen;
      }
    }

    if (!useExplicitFocus) {
      const surfR = this.planet.findSurfaceRadiusAlongRay(fx, fy, fz);
      this.lastHighResFocus.set(fx * surfR, fy * surfR, fz * surfR);
    }

    let camPosArr: [number, number, number] | undefined;
    let camFwdArr: [number, number, number] | undefined;
    if (this.camera) {
      this._camPosTuple[0] = this.camera.position.x;
      this._camPosTuple[1] = this.camera.position.y;
      this._camPosTuple[2] = this.camera.position.z;
      camPosArr = this._camPosTuple;
      this.camera.getWorldDirection(this._v1);
      this._camFwdTuple[0] = this._v1.x;
      this._camFwdTuple[1] = this._v1.y;
      this._camFwdTuple[2] = this._v1.z;
      camFwdArr = this._camFwdTuple;
    }

    const camDistToFocus =
      effectiveCamDistOverride !== null
        ? effectiveCamDistOverride
        : this.camera
          ? this.camera.position.distanceTo(this.lastHighResFocus)
          : this.planet.baseRadius * 2.0;

    const activeLodMode = explicitOverride?.lodModeOverride ?? this.config.lodMode;
    const precLod = sanitizePrecisionLodSettings(this.config);
    const activeSseTargetPx = resolveSseTargetPx(
      this.config.sseTargetPx ?? resolveSseLodPreset(this.config.sseLodPreset),
    );
    const precisionSig = `${precLod.sseHysteresisRatio.toFixed(3)}:${precLod.frustumFovPadScale.toFixed(3)}:${precLod.frustumNearExemptSpans.toFixed(3)}:${precLod.minLodDepth}:${precLod.maxLodDepth}`;
    const activeFovDeg = this.camera ? this.camera.fov : this.config.perspectiveFov;
    const activeViewportH = Math.max(
      240,
      this.container?.clientHeight || (typeof window !== 'undefined' ? window.innerHeight : 720),
    );
    const posMoveTol = Math.max(this.planet.nativeVoxelSize * 0.5, camDistToFocus * 0.008);
    const focusMoveTol = Math.max(this.planet.nativeVoxelSize * 0.5, camDistToFocus * 0.01);
    const angDotTol = this.lastStreamPendingTotal === 0 ? 0.985 : 0.9985;
    const smoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
    const isoLevelClamped = clampIsoSurfaceLevel(this.config.isoSurfaceLevel);
    const relaxClamped = clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation);
    const geoModeSig = `${this.config.terrainRenderMode}:${smoothAlgo}:${isoLevelClamped.toFixed(3)}:${relaxClamped.toFixed(3)}:${this.planet.seedConfig.seed}:${this.planet.voxelRadius}`;
    if (geoModeSig !== this.lastHighResGeoModeSig) {
      this.lastHighResGeoModeSig = geoModeSig;
      this.clearHighResGeoCache();
    }
    const canIdleSkip =
      !this.highResStreamDirty &&
      this.lastStreamPendingTotal === 0 &&
      this.highResMeshes.size > 0 &&
      this.lastStreamLodMode === activeLodMode &&
      this.lastStreamLod0Dist === this.config.lod0Dist &&
      Math.abs(this.lastStreamSseTargetPx - activeSseTargetPx) < 0.02 &&
      this.lastStreamPrecisionSig === precisionSig &&
      Math.abs(this.lastStreamFovDeg - activeFovDeg) < 0.5 &&
      Math.abs(this.lastStreamViewportH - activeViewportH) < 4 &&
      this.lastStreamRenderMode === this.config.terrainRenderMode &&
      this.lastStreamSmoothAlgo === smoothAlgo &&
      this.lastStreamVoxelRevision === this.planet.voxelRevision &&
      this.lastStreamOverrideActive === Boolean(explicitOverride) &&
      this.lastStreamFocusCheck.distanceTo(this.lastHighResFocus) <= focusMoveTol &&
      (!camPosArr ||
        this._v2.set(camPosArr[0], camPosArr[1], camPosArr[2]).distanceTo(this.lastStreamCamPos) <=
          posMoveTol) &&
      (!camFwdArr ||
        this._v3.set(camFwdArr[0], camFwdArr[1], camFwdArr[2]).dot(this.lastStreamCamFwd) >=
          angDotTol);
    if (canIdleSkip) {
      return null;
    }

    const batch = this.planet.streamHighResAround(
      this.lastHighResFocus.x,
      this.lastHighResFocus.y,
      this.lastHighResFocus.z,
      this.config.terrainRenderMode,
      budget,
      camDistToFocus,
      camPosArr,
      camFwdArr,
      {
        lodMode: activeLodMode,
        lod0Dist: this.config.lod0Dist,
        timeBudgetMs,
        distantHorizon: true,
        smoothMeshAlgorithm: smoothAlgo,
        isoLevel: isoLevelClamped,
        relaxation: relaxClamped,
        fovDeg: activeFovDeg,
        viewportHeightPx: activeViewportH,
        sseTargetPx: activeSseTargetPx,
        sseHysteresisRatio: precLod.sseHysteresisRatio,
        frustumFovPadScale: precLod.frustumFovPadScale,
        frustumNearExemptSpans: precLod.frustumNearExemptSpans,
        minLodDepth: precLod.minLodDepth,
        maxLodDepth: precLod.maxLodDepth,
        hasCachedMesh: (key, seamMask) => this.highResGeoCache.has(`${key}|${seamMask}`),
      },
    );

    if (!batch.active) {
      if (this.highResMeshes.size > 0) this.clearHighResMeshes();
      return batch;
    }
    this.highResStreamDirty = false;
    this.lastStreamPendingTotal = batch.pendingTotal;
    this.lastHighResHideMacro = batch.hideMacro;
    this.lastStreamFocusCheck.copy(this.lastHighResFocus);
    if (camPosArr) this.lastStreamCamPos.set(camPosArr[0], camPosArr[1], camPosArr[2]);
    if (camFwdArr) this.lastStreamCamFwd.set(camFwdArr[0], camFwdArr[1], camFwdArr[2]);
    this.lastStreamLodMode = activeLodMode;
    this.lastStreamLod0Dist = this.config.lod0Dist;
    this.lastStreamSseTargetPx = activeSseTargetPx;
    this.lastStreamPrecisionSig = precisionSig;
    this.lastStreamFovDeg = activeFovDeg;
    this.lastStreamViewportH = activeViewportH;
    this.lastStreamRenderMode = this.config.terrainRenderMode;
    this.lastStreamSmoothAlgo = smoothAlgo;
    this.lastStreamVoxelRevision = this.planet.voxelRevision;
    this.lastStreamOverrideActive = Boolean(explicitOverride);

    // Remove only mesh scene nodes outside retainKeys; cached BufferGeometries stay alive in highResGeoCache!
    for (const [key, mesh] of this.highResMeshes.entries()) {
      if (!batch.retainKeys.has(key)) {
        this.highResGroup.remove(mesh);
        this.highResMeshes.delete(key);
        this.visibleHighResKeys.delete(key);
      }
    }

    const lodHeatmapOn = Boolean(this.config.lodHeatmapEnabled) || this.config.terrainOverlay === 'lod';
    const pickTierMat = (tier: 'globe' | 'hemi' | 'midOuter' | 'mid' | 'native') =>
      tier === 'native'
        ? this.highResNativeMaterial
        : tier === 'mid'
          ? this.highResMidMaterial
          : tier === 'midOuter'
            ? this.highResMidOuterMaterial
            : tier === 'hemi'
              ? this.highResHemiMaterial
              : this.highResGlobeMaterial;

    // 1. Apply ZERO-COST cached GPU BufferGeometry hits first (0 ms CPU meshing, 0 GPU upload!)
    if (batch.cachedHits && batch.cachedHits.length > 0) {
      for (const hit of batch.cachedHits) {
        const ck = `${hit.key}|${hit.seamMask}`;
        const cached = this.highResGeoCache.get(ck);
        if (!cached) continue;
        // Move to LRU tail
        this.highResGeoCache.delete(ck);
        this.highResGeoCache.set(ck, cached);

        const targetMat = pickTierMat(hit.tier);
        const shouldCastShadow = shouldChunkCastShadow(
          hit.tier === 'native' ? 0 : hit.tier === 'mid' ? 1 : 2,
          camDistToFocus,
          this.planet.baseRadius,
          this.macroShellBlendActive,
          {
            maxDistRatio: precLod.shadowCastMaxDistRatio,
            maxLodLevel: precLod.shadowMaxLodLevel,
          },
        );
        const existing = this.highResMeshes.get(hit.key);
        if (existing) {
          if (existing.geometry !== cached.geo) {
            existing.geometry = cached.geo;
            existing.userData.baseColors = undefined;
          }
          existing.material = targetMat;
          existing.position.set(hit.origin[0], hit.origin[1], hit.origin[2]);
          existing.castShadow = shouldCastShadow;
          existing.userData.lodScaleMult = hit.scaleMult;
        } else {
          const mesh = new THREE.Mesh(cached.geo, targetMat);
          mesh.position.set(hit.origin[0], hit.origin[1], hit.origin[2]);
          mesh.castShadow = shouldCastShadow;
          mesh.receiveShadow = true;
          mesh.userData.lodScaleMult = hit.scaleMult;
          this.highResGroup.add(mesh);
          this.highResMeshes.set(hit.key, mesh);
        }
        const activeMesh = this.highResMeshes.get(hit.key)!;
        if (lodHeatmapOn) {
          this.applyLodHeatmapToMesh(activeMesh, hit.scaleMult, true);
          activeMesh.userData.lodHeatmapApplied = true;
        } else if (this.config.terrainOverlay === 'metabolism') {
          this.applyFvmColorsToMesh(activeMesh, true, this.config.metabolismChannel ?? 'species');
          activeMesh.userData.lodHeatmapApplied = false;
        } else if (activeMesh.userData.lodHeatmapApplied) {
          this.applyLodHeatmapToMesh(activeMesh, hit.scaleMult, false);
          activeMesh.userData.lodHeatmapApplied = false;
        }
      }
    }

    // 2. Upload newly built/dirtied meshes and store them in the persistent multi-seam GPU cache
    for (const item of batch.rebuiltMeshes) {
      const existing = this.highResMeshes.get(item.key);
      if (item.mesh.vertexCount === 0) {
        this.invalidateChunkGeoCache(item.key);
        if (existing) {
          this.highResGroup.remove(existing);
          this.highResMeshes.delete(item.key);
          this.visibleHighResKeys.delete(item.key);
        }
        continue;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(item.mesh.positions, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(item.mesh.normals, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(item.mesh.colors, 3));
      geo.setAttribute('aMatProps', new THREE.BufferAttribute(item.mesh.matProps, 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(item.mesh.uvs, 2));
      geo.computeBoundingSphere();

      const seamMaskVal = item.seamMask ?? batch.desiredSeamMasks?.get(item.key) ?? 0;
      this.storeChunkGeoCache(item.key, seamMaskVal, geo, item.mesh.vertexCount);

      const targetMat = pickTierMat(item.tier);
      const ox = item.mesh.origin ? item.mesh.origin[0] : 0;
      const oy = item.mesh.origin ? item.mesh.origin[1] : 0;
      const oz = item.mesh.origin ? item.mesh.origin[2] : 0;
      const shouldCastShadow = shouldChunkCastShadow(
        item.tier === 'native' ? 0 : item.tier === 'mid' ? 1 : 2,
        camDistToFocus,
        this.planet.baseRadius,
        this.macroShellBlendActive,
        {
          maxDistRatio: precLod.shadowCastMaxDistRatio,
          maxLodLevel: precLod.shadowMaxLodLevel,
        },
      );

      if (existing) {
        existing.geometry = geo;
        existing.material = targetMat;
        existing.position.set(ox, oy, oz);
        existing.castShadow = shouldCastShadow;
        existing.userData.baseColors = undefined;
        existing.userData.lodScaleMult = item.scaleMult;
        if (lodHeatmapOn) {
          this.applyLodHeatmapToMesh(existing, item.scaleMult, true);
        } else if (this.config.terrainOverlay === 'metabolism') {
          this.applyFvmColorsToMesh(existing, true, this.config.metabolismChannel ?? 'species');
        }
      } else {
        const mesh = new THREE.Mesh(geo, targetMat);
        mesh.position.set(ox, oy, oz);
        mesh.castShadow = shouldCastShadow;
        mesh.receiveShadow = true;
        mesh.userData.lodScaleMult = item.scaleMult;
        if (lodHeatmapOn) {
          this.applyLodHeatmapToMesh(mesh, item.scaleMult, true);
        } else if (this.config.terrainOverlay === 'metabolism') {
          this.applyFvmColorsToMesh(mesh, true, this.config.metabolismChannel ?? 'species');
        }
        this.highResGroup.add(mesh);
        this.highResMeshes.set(item.key, mesh);
      }
    }
    const cacheCap =
      this.config.geoCacheMaxEntries !== undefined
        ? precLod.geoCacheMaxEntries
        : this.config.lodMode === 0
          ? Math.max(4800, precLod.geoCacheMaxEntries)
          : precLod.geoCacheMaxEntries;
    this.evictHighResGeoCache(cacheCap);
    this.syncLodHeatmapOverlayIfChanged();

    const gpuVoxelMeshOn = this.isAnyGpuVoxelMeshActive();
    const showMacro = !gpuVoxelMeshOn && !batch.hideMacro;
    for (const m of this.chunkMeshes) {
      if (m) m.visible = showMacro;
    }
    if (this.highResGroup) {
      this.highResGroup.visible = !gpuVoxelMeshOn && this.hasWorld;
    }

    // O(visible) visibility update instead of scanning all 5,400–12,000 meshes every frame!
    for (const prevKey of this.visibleHighResKeys) {
      if (gpuVoxelMeshOn || !batch.desiredKeys.has(prevKey)) {
        const pm = this.highResMeshes.get(prevKey);
        if (pm) pm.visible = false;
        this.visibleHighResKeys.delete(prevKey);
      }
    }
    let verts = 0;
    let activeVis = 0;
    let svoC0 = 0;
    let svoC1 = 0;
    let svoC2 = 0;
    if (!gpuVoxelMeshOn) {
      for (const key of batch.desiredKeys) {
        const mesh = this.highResMeshes.get(key);
        if (!mesh) continue;
        mesh.visible = true;
        this.visibleHighResKeys.add(key);
        const posAttr = mesh.geometry.getAttribute('position');
        verts += posAttr ? posAttr.count : 0;
        activeVis++;
        const sm = typeof mesh.userData.lodScaleMult === 'number' ? mesh.userData.lodScaleMult : 1;
        if (sm <= 1) svoC0++;
        else if (sm <= 2) svoC1++;
        else svoC2++;
      }
    }
    this.highResVertices = verts;
    this.highResActiveCount = activeVis;
    this.lodCounts = [
      svoC0,
      svoC1,
      svoC2,
      Math.max(0, this.planet.sparseChunks.size - activeVis),
    ];
    return batch;
  }

  private setPlanetRigVisible(visible: boolean): void {
    const gpuInstancingOn = visible && this.isGpuVoxelInstancingActive();
    const gpuDdaOn = visible && this.isGpuVoxelDdaActive();
    const gpuVoxelMeshOn = gpuInstancingOn || gpuDdaOn;
    if (this.gpuVoxelPipeline) {
      this.gpuVoxelPipeline.instancedMesh.visible = gpuInstancingOn;
      this.gpuVoxelPipeline.ddaMesh.visible = gpuDdaOn;
    }
    if (this.atmoMesh) this.atmoMesh.visible = visible;
    if (this.atmoInnerMesh) this.atmoInnerMesh.visible = visible;
    if (this.cloudShellMesh) this.cloudShellMesh.visible = visible;
    if (this.cloudPuffsMesh) this.cloudPuffsMesh.visible = visible;
    if (this.oceanSeaMesh) {
      // Dynamic fluid simulation (GPU multiphase solver / CPU SPH waterMesh) owns all planetary liquid water
      this.oceanSeaMesh.visible = false;
    }
    this.syncFluidVisualsForCurrentMode(visible, false);
    if (this.highResGroup) this.highResGroup.visible = visible && !gpuVoxelMeshOn;
    if (this.surveyOverlayGroup) this.surveyOverlayGroup.visible = visible;
    if (this.coordGridGroup) this.coordGridGroup.visible = visible && this.config.showCoordGrid;
    if (this.playerGroup) {
      this.playerGroup.visible = visible && this.phase !== 'title';
    }
    if (visible) {
      const showMacro = !gpuVoxelMeshOn && (!this.planet.isHighResStreaming || !this.lastHighResHideMacro);
      for (const m of this.chunkMeshes) {
        if (m) m.visible = showMacro;
      }
    } else {
      for (const m of this.chunkMeshes) {
        if (m) m.visible = false;
      }
      if (this.brushPreview) this.brushPreview.visible = false;
      if (this.landingBeaconGroup) this.landingBeaconGroup.visible = false;
      if (this.detailReticleRing) this.detailReticleRing.visible = false;
      if (this.tractorBeamGroup) this.tractorBeamGroup.visible = false;
      if (this.tractorStretchLine) this.tractorStretchLine.visible = false;
      if (this.metabolismFieldPoints) this.metabolismFieldPoints.visible = false;
      if (this.couplingZoneLines) this.couplingZoneLines.visible = false;
      if (this.protocellVisual) this.protocellVisual.root.visible = false;
      if (this.fvmFluxVisual) this.fvmFluxVisual.lines.visible = false;
      if (this.hoveredVoxVisual) this.hoveredVoxVisual.lines.visible = false;
      if (this.lockedVoxVisual) this.lockedVoxVisual.lines.visible = false;
      if (this.fvmVoxelBlocksVisual) this.fvmVoxelBlocksVisual.mesh.visible = false;
    }
    if (this.gravitySandboxGroup) {
      this.gravitySandboxGroup.visible = visible;
    }
  }

  private rebuildAllChunks(): void {
    this.clearHighResMeshes();
    this.ensureMacroChunkCapacity();
    const total = this.planet.totalChunks;
    for (let i = 0; i < total; i++) {
      const existing = this.chunkMeshes[i];
      if (existing) {
        this.scene.remove(existing);
        existing.geometry.dispose();
        this.chunkMeshes[i] = null;
      }
    }
    this.chunkLod.fill(-1);
    for (let i = 0; i < total; i++) {
      this.planet.dirtyChunks[i] = this.planet.nonUniformChunks[i];
    }
    this.updateChunksWithLod(total, Number.POSITIVE_INFINITY);
    this.scheduleOrBakeMacroShell();
    for (let pass = 0; pass < 36; pass++) {
      const b = this.updateHighResStreaming(null, 48);
      if (!b || b.pendingTotal === 0) break;
    }
  }

  private ensureMacroPlanetShellCreated(): void {
    if (!this.hasWorld || this.macroPlanetShell || !this.scene) return;
    const useGpuTex = Boolean(this.isHardwareWebGpu() && this.gpuMacroShellBaker);
    const textures = useGpuTex
      ? this.gpuMacroShellBaker!.textures
      : this.macroShellBaker.textures;
    this.macroPlanetShell = createMacroPlanetShell({
      textures,
      baseRadius: this.planet.baseRadius,
      visualStyleNode: this.visualStyleNode,
      sunDirNode: this.sunDirNode,
      cutawayActiveNode: this.cutawayActiveNode,
      initialStyle: resolveVisualStyleMode(this.config.visualStyle),
    });
    this.scene.add(this.macroPlanetShell.mesh);
    this.scene.add(this.macroPlanetShell.outlineMesh);
  }

  private scheduleOrBakeMacroShell(): void {
    if (!this.hasWorld) return;
    this.ensureMacroPlanetShellCreated();
    const seaLevelR = this.planet.baseRadius * 0.992;
    if (
      this.isHardwareWebGpu() &&
      this.gpuMacroShellBaker &&
      this.gpuVoxelPipeline?.gpuHealthy &&
      this.renderer
    ) {
      if (this.macroPlanetShell && this.macroPlanetShell.textures !== this.gpuMacroShellBaker.textures) {
        this.scene?.remove(this.macroPlanetShell.mesh);
        this.scene?.remove(this.macroPlanetShell.outlineMesh);
        this.macroPlanetShell.dispose();
        this.macroPlanetShell = null;
        this.ensureMacroPlanetShellCreated();
      }
      const ok = this.gpuMacroShellBaker.bake(
        this.renderer,
        this.planet.voxelRevision,
        seaLevelR,
        (minR, maxR) => {
          if (this.macroPlanetShell && !this.isDisposed) {
            this.macroPlanetShell.radiusBaseNode.value = minR;
            this.macroPlanetShell.dispScaleNode.value = Math.max(0.05, maxR - minR);
          }
        },
      );
      if (ok) {
        this.lastMacroShellBakeRev = this.planet.voxelRevision;
        return;
      }
    }
    this.macroShellBaker.scheduleBake(this.planet, seaLevelR);
    this.lastMacroShellBakeRev = this.planet.voxelRevision;
  }

  private updateChunksWithLod(budget = 14, maxTimeMs = 2.8): number {
    const n = this.planet.chunksPerAxis;
    const total = this.planet.totalChunks;
    const nonUniform = this.planet.nonUniformChunks;
    const candidates: Array<{
      ci: number;
      cx: number;
      cy: number;
      cz: number;
      lod: ChunkLodLevel;
      prio: number;
      dist: number;
    }> = [];
    this.camera.getWorldDirection(this._v1);
    const fwdX = this._v1.x;
    const fwdY = this._v1.y;
    const fwdZ = this._v1.z;

    for (let cz = 0; cz < n; cz++) {
      for (let cy = 0; cy < n; cy++) {
        for (let cx = 0; cx < n; cx++) {
          const ci = this.planet.chunkIndex(cx, cy, cz);
          const dirty = this.planet.dirtyChunks[ci] === 1;
          const hasMesh = this.chunkMeshes[ci] !== null;
          if (nonUniform[ci] === 0 && !dirty && !hasMesh) continue;
          const wantLod = this.desiredLodForChunk(ci);
          const curLod = this.chunkLod[ci];

          if (dirty || curLod === -1 || (hasMesh && wantLod !== curLod)) {
            const tx = this.chunkCenters[ci * 3] - this.camera.position.x;
            const ty = this.chunkCenters[ci * 3 + 1] - this.camera.position.y;
            const tz = this.chunkCenters[ci * 3 + 2] - this.camera.position.z;
            const distSq = tx * tx + ty * ty + tz * tz;
            const dist = Math.sqrt(distSq) || 1e-4;
            const dotForward = (tx * fwdX + ty * fwdY + tz * fwdZ) / dist;
            const prio = scoreChunkWorkPriority({ dirty, distSq, dotForward });
            candidates.push({ ci, cx, cy, cz, lod: wantLod, prio, dist });
          }
        }
      }
    }

    if (candidates.length === 0) {
      this.chunkMeshingTracker.recordFrame(0, 0, 0);
      return 0;
    }
    if (candidates.length > budget) {
      candidates.sort((a, b) => a.prio - b.prio);
    }

    const limit = Math.min(budget, candidates.length);
    const t0 = performance.now();
    let built = 0;
    for (let i = 0; i < limit; i++) {
      const { ci, cx, cy, cz, lod, dist } = candidates[i];
      this.planet.dirtyChunks[ci] = 0;
      this.chunkLod[ci] = lod;

      const smoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
      const smoothOpts = {
        isoLevel: clampIsoSurfaceLevel(this.config.isoSurfaceLevel),
        relaxation: clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation),
      };
      const data =
        this.config.terrainRenderMode === 'blocky'
          ? this.planet.extractBlockyChunkMesh(cx, cy, cz, lod)
          : this.planet.extractChunkMesh(cx, cy, cz, lod, smoothAlgo, smoothOpts);
      const existing = this.chunkMeshes[ci];

      if (data.vertexCount === 0) {
        if (existing) {
          this.scene.remove(existing);
          existing.geometry.dispose();
          this.chunkMeshes[ci] = null;
        }
      } else {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
        geo.setAttribute('aMatProps', new THREE.BufferAttribute(data.matProps, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
        geo.computeBoundingSphere();

        const showMacro =
          !this.macroShellBlendActive &&
          !this.isAnyGpuVoxelMeshActive() &&
          (!this.planet.isHighResStreaming || !this.lastHighResHideMacro);
        const castShadow = shouldChunkCastShadow(
          lod,
          dist,
          this.planet.baseRadius,
          this.macroShellBlendActive,
          {
            maxDistRatio: this.config.shadowCastMaxDistRatio,
            maxLodLevel: this.config.shadowMaxLodLevel,
          },
        );
        if (existing) {
          existing.geometry.dispose();
          existing.geometry = geo;
          existing.visible = showMacro;
          existing.castShadow = castShadow;
          existing.userData.baseColors = undefined;
          if (this.config.terrainOverlay === 'metabolism') {
            this.applyFvmColorsToMesh(existing, true, this.config.metabolismChannel ?? 'species');
          }
        } else {
          const mesh = new THREE.Mesh(geo, this.terrainMaterial);
          mesh.castShadow = castShadow;
          mesh.receiveShadow = true;
          mesh.visible = showMacro;
          if (this.config.terrainOverlay === 'metabolism') {
            this.applyFvmColorsToMesh(mesh, true, this.config.metabolismChannel ?? 'species');
          }
          this.scene.add(mesh);
          this.chunkMeshes[ci] = mesh;
        }
      }
      built++;
      if (Number.isFinite(maxTimeMs) && built >= 1 && performance.now() - t0 >= maxTimeMs) {
        break;
      }
    }

    const elapsedMs = performance.now() - t0;
    this.chunkMeshingTracker.recordFrame(built, elapsedMs, Math.max(0, candidates.length - built));

    // Recompute terrain vertex & LOD counts cleanly
    let verts = 0;
    let c0 = 0;
    let c1 = 0;
    let c2 = 0;
    let culled = 0;
    for (let i = 0; i < total; i++) {
      const m = this.chunkMeshes[i];
      if (!m) {
        culled++;
      } else {
        verts += m.geometry.getAttribute('position').count;
        const l = this.chunkLod[i];
        if (l === 0) c0++;
        else if (l === 1) c1++;
        else c2++;
      }
    }
    this.totalTerrainVertices = verts;
    this.lodCounts = [c0, c1, c2, culled];
    this.activeChunks = c0 + c1 + c2;
    this.chunkBoundsDirty = true;
    return built;
  }

  private setupFluidMeshes(): void {
    const emptyGeo = new THREE.BufferGeometry();
    emptyGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(0), 3));
    emptyGeo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(0), 3));
    this.waterMesh = new THREE.Mesh(emptyGeo, this.waterMaterial);
    this.waterMesh.receiveShadow = true;
    this.waterMesh.castShadow = false;
    this.waterMesh.frustumCulled = false;
    this.scene.add(this.waterMesh);

    this.splashSphereGeo = new THREE.SphereGeometry(0.17, 10, 8);
    this.splashPolyGeo = new THREE.IcosahedronGeometry(0.17, 0);
    const dropMat = new THREE.MeshPhysicalNodeMaterial();
    dropMat.color = new THREE.Color(0xffffff);
    dropMat.roughnessNode = float(0.18);
    dropMat.metalnessNode = float(0.05);
    dropMat.opacityNode = float(0.86);
    dropMat.transparent = true;

    const seaGeo = new THREE.IcosahedronGeometry(1, 5);
    this.oceanSeaMesh = new THREE.Mesh(seaGeo, this.oceanMaterial ?? this.waterMaterial);
    this.oceanSeaMesh.receiveShadow = true;
    this.oceanSeaMesh.castShadow = false;
    this.oceanSeaMesh.frustumCulled = false;
    this.scene.add(this.oceanSeaMesh);
    this.syncOceanSeaMeshScale();

    this.splashMesh = new THREE.InstancedMesh(this.splashSphereGeo, dropMat, MAX_FLUID_PARTICLES);
    this.splashMesh.setColorAt(0, new THREE.Color(0x7dd3fc));
    this.splashMesh.frustumCulled = false;
    this.splashMesh.count = 0;
    this.scene.add(this.splashMesh);
  }

  private syncOceanSeaMeshScale(): void {
    this.cutawayActiveNode.value = this.planet.isInteriorCutawayEnabled() ? 1.0 : 0.0;
    if (!this.oceanSeaMesh) return;
    // All planetary surface water is simulated dynamically (GPU multiphase fluid or CPU SPH waterMesh)
    // so crater lakes, rivers, and poured streams are never submerged inside a static sea sphere.
    this.oceanSeaMesh.visible = false;
  }

  private applyWaterMeshData(wData: ReturnType<FluidSim['extractWaterSurface']>): void {
    if (!this.waterMesh) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(wData.positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(wData.normals, 3));
    if (wData.colors && wData.vertexCount > 0) {
      geo.setAttribute('color', new THREE.BufferAttribute(wData.colors, 3));
      if (this.waterMesh.material !== this.waterMetaballMaterial) {
        this.waterMesh.material = this.waterMetaballMaterial;
      }
    } else if (this.waterMesh.material !== this.waterMaterial) {
      this.waterMesh.material = this.waterMaterial;
    }
    if (wData.vertexCount > 0) {
      geo.computeBoundingSphere();
    }
    this.waterMesh.geometry.dispose();
    this.waterMesh.geometry = geo;
  }

  private syncFluidVisualsForCurrentMode(visible = this.hasWorld, forceSurfaceRebuild = false): void {
    const style = resolveFluidRenderStyle(this.config.fluidRenderStyle);
    const smoothScale = clampFluidSmoothScale(this.config.fluidSmoothScale);
    const smoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
    const snRelax = clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation);
    const ssfrBlurRadius = clampSsfrBlurRadius(this.config.ssfrBlurRadius);
    const metaballIso = clampMetaballIsoLevel(this.config.metaballIsoLevel);
    const isoLevel = style === 'metaball' ? metaballIso : clampIsoSurfaceLevel(this.config.isoSurfaceLevel);
    const blocky = this.config.terrainRenderMode === 'blocky';

    if (this.splashMesh) {
      const targetSplashGeo = style === 'polyhedra' ? this.splashPolyGeo : this.splashSphereGeo;
      if (targetSplashGeo && this.splashMesh.geometry !== targetSplashGeo) {
        this.splashMesh.geometry = targetSplashGeo;
      }
    }

    if (this.gpuMultiphaseFluid) {
      this.gpuMultiphaseFluid.setFluidRenderStyle(style, smoothScale, ssfrBlurRadius);
    }

    const gpuFluidOn = this.isGpuMultiphaseFluidActive() && Boolean(this.gpuMultiphaseFluid);
    if (gpuFluidOn && this.gpuMultiphaseFluid) {
      if (this.splashMesh) {
        this.splashMesh.count = 0;
        this.splashMesh.visible = false;
      }
      if (style === 'spheres' || style === 'polyhedra') {
        this.gpuMultiphaseFluid.setSsfrPipelineActive(false);
        this.gpuMultiphaseFluid.setSurfaceMeshActive(false);
        this.gpuMultiphaseFluid.ssfrProxyMesh.visible = false;
        this.gpuMultiphaseFluid.particleMesh.visible = visible;
        if (this.waterMesh) this.waterMesh.visible = false;
        this.waterMeshDirty = false;
      } else if (style === 'ssfr') {
        this.gpuMultiphaseFluid.setSsfrPipelineActive(true);
        this.gpuMultiphaseFluid.setSurfaceMeshActive(false);
        this.gpuMultiphaseFluid.ssfrProxyMesh.visible = visible;
        this.gpuMultiphaseFluid.particleMesh.visible = visible;
        if (this.waterMesh) this.waterMesh.visible = false;
        this.waterMeshDirty = false;
      } else {
        this.gpuMultiphaseFluid.setSsfrPipelineActive(false);
        this.gpuMultiphaseFluid.ssfrProxyMesh.visible = false;
        this.gpuMultiphaseFluid.particleMesh.visible = visible;
        if (this.renderer && visible && !this.lastSeaHidden) {
          this.gpuMultiphaseFluid.scheduleSurfaceReadback(this.renderer);
        }
        const snap = this.gpuMultiphaseFluid.getCachedSurfaceSnapshot();
        const styleKey = `${style}|${smoothAlgo}|${smoothScale.toFixed(2)}|${snRelax.toFixed(2)}|${isoLevel.toFixed(3)}|${blocky ? 1 : 0}`;
        if (
          forceSurfaceRebuild ||
          this.waterMeshDirty ||
          this.lastGpuWaterVersion !== snap.version ||
          this.lastWaterStyleKey !== styleKey
        ) {
          const wData =
            snap.activeCount > 0 && !this.lastSeaHidden
              ? this.fluid.extractLiquidSurfaceFromParticles(
                  this.planet,
                  {
                    activeCount: snap.activeCount,
                    posPhase: snap.posPhase,
                    velTemp: snap.velTemp,
                  },
                  blocky,
                  {
                    mode: style,
                    smoothAlgo,
                    smoothScale,
                    relaxation: snRelax,
                    isoLevel,
                  },
                )
              : {
                  positions: new Float32Array(0),
                  normals: new Float32Array(0),
                  vertexCount: 0,
                };
          this.applyWaterMeshData(wData);
          this.lastGpuWaterVersion = snap.version;
          this.lastWaterStyleKey = styleKey;
          this.waterMeshDirty = false;
        }
        const hasSurfVerts =
          (this.waterMesh?.geometry.getAttribute('position')?.count ?? 0) > 0;
        this.gpuMultiphaseFluid.setSurfaceMeshActive(hasSurfVerts);
        if (this.waterMesh) {
          this.waterMesh.visible = visible && hasSurfVerts;
        }
      }
      this.syncOceanSeaMeshScale();
      return;
    }

    if (this.gpuMultiphaseFluid) {
      this.gpuMultiphaseFluid.particleMesh.visible = false;
      this.gpuMultiphaseFluid.ssfrProxyMesh.visible = false;
      this.gpuMultiphaseFluid.setSsfrPipelineActive(false);
      this.gpuMultiphaseFluid.setSurfaceMeshActive(false);
    }

    const particleOnlyCpu = style === 'spheres' || style === 'polyhedra';
    if (this.waterMesh) {
      this.waterMesh.visible = visible && !particleOnlyCpu;
    }
    if (this.splashMesh) {
      this.splashMesh.visible = visible;
    }
    this.syncOceanSeaMeshScale();
  }

  private rebuildWaterMesh(): void {
    const style = resolveFluidRenderStyle(this.config.fluidRenderStyle);
    const smoothScale = clampFluidSmoothScale(this.config.fluidSmoothScale);
    const smoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
    if (this.isGpuMultiphaseFluidActive()) {
      this.syncFluidVisualsForCurrentMode(this.hasWorld, true);
      return;
    }
    if (style === 'spheres' || style === 'polyhedra') {
      this.waterMesh.visible = false;
      this.syncOceanSeaMeshScale();
      this.waterMeshDirty = false;
      return;
    }
    this.waterMesh.visible = this.hasWorld;
    const blocky = this.config.terrainRenderMode === 'blocky';
    const cpuMode: FluidRenderStyle = style === 'ssfr' ? 'hybrid_surface' : style;
    const cpuScale = style === 'ssfr' ? clampFluidSmoothScale(smoothScale * 1.18) : smoothScale;
    const snRelax = clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation);
    const isoLevel =
      style === 'metaball'
        ? clampMetaballIsoLevel(this.config.metaballIsoLevel)
        : clampIsoSurfaceLevel(this.config.isoSurfaceLevel);
    const wData = this.fluid.extractWaterSurface(this.planet, blocky, {
      mode: cpuMode,
      smoothAlgo,
      smoothScale: cpuScale,
      relaxation: snRelax,
      isoLevel,
    });
    this.applyWaterMeshData(wData);
    this.syncOceanSeaMeshScale();
    this.waterMeshDirty = false;
  }

  private updateSplashInstances(): void {
    const style = resolveFluidRenderStyle(this.config.fluidRenderStyle);
    const smoothScale = clampFluidSmoothScale(this.config.fluidSmoothScale);
    if (this.splashMesh) {
      const targetSplashGeo = style === 'polyhedra' ? this.splashPolyGeo : this.splashSphereGeo;
      if (targetSplashGeo && this.splashMesh.geometry !== targetSplashGeo) {
        this.splashMesh.geometry = targetSplashGeo;
      }
    }
    if (this.isGpuMultiphaseFluidActive()) {
      this.splashMesh.count = 0;
      this.splashMesh.visible = false;
      return;
    }
    this.splashMesh.visible = this.hasWorld;
    const scale = this.getPlanetScale();
    const invSqrtScale = 1 / Math.sqrt(scale);

    if (style === 'spheres' || style === 'polyhedra') {
      const count = Math.min(this.fluid.activeCount, MAX_FLUID_PARTICLES);
      this.splashMesh.count = count;
      const smoothSize = 0.88 + ((smoothScale - 0.5) / 1.5) * 0.42;
      for (let i = 0; i < count; i++) {
        this._v1.set(this.fluid.px[i], this.fluid.py[i], this.fluid.pz[i]);
        const ph = (this.fluid.phase[i] ?? FluidPhase.Water) as FluidPhase;
        const phaseBoost =
          ph === FluidPhase.Magma ? 1.32 : ph === FluidPhase.Steam ? 1.48 : 1.18;
        const sc = 1.05 * scale * phaseBoost * smoothSize;
        this._s1.set(sc, sc, sc);
        this._q1.identity();
        this._m4.compose(this._v1, this._q1, this._s1);
        this.splashMesh.setMatrixAt(i, this._m4);
        if (ph === FluidPhase.Magma) {
          const [mr, mg, mb] = evaluateBlackbodyMagmaRgb(this.fluid.temperatureK[i] ?? 1380);
          this._splashColor.setRGB(mr, mg, mb);
        } else if (ph === FluidPhase.Steam) {
          this._splashColor.setRGB(0.85, 0.91, 0.98);
        } else {
          this._splashColor.setRGB(0.14, 0.65, 0.96);
        }
        this.splashMesh.setColorAt(i, this._splashColor);
      }
      this.splashMesh.instanceMatrix.needsUpdate = true;
      if (this.splashMesh.instanceColor) {
        this.splashMesh.instanceColor.needsUpdate = true;
      }
      return;
    }

    const count = Math.min(this.fluid.splashCount, MAX_FLUID_PARTICLES);
    this.splashMesh.count = count;
    const dropletScale = 0.85 + ((smoothScale - 0.5) / 1.5) * 0.35;
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      this._v1.set(
        this.fluid.splashPositions[i3],
        this.fluid.splashPositions[i3 + 1],
        this.fluid.splashPositions[i3 + 2],
      );
      const spd =
        Math.hypot(
          this.fluid.splashVelocities[i3],
          this.fluid.splashVelocities[i3 + 1],
          this.fluid.splashVelocities[i3 + 2],
        ) * invSqrtScale;
      const ph = this.fluid.splashPhases[i] ?? 0;
      const phaseBoost = ph === FluidPhase.Magma ? 1.45 : ph === FluidPhase.Steam ? 1.85 : 1.0;
      const sc = clamp(0.65 + spd * 0.14, 0.65, 1.35) * scale * phaseBoost * dropletScale;
      this._s1.set(sc, sc, sc);
      this._q1.identity();
      this._m4.compose(this._v1, this._q1, this._s1);
      this.splashMesh.setMatrixAt(i, this._m4);
      this._splashColor.setRGB(
        this.fluid.splashColors[i3] ?? 0.49,
        this.fluid.splashColors[i3 + 1] ?? 0.83,
        this.fluid.splashColors[i3 + 2] ?? 0.99,
      );
      this.splashMesh.setColorAt(i, this._splashColor);
    }
    this.splashMesh.instanceMatrix.needsUpdate = true;
    if (this.splashMesh.instanceColor) {
      this.splashMesh.instanceColor.needsUpdate = true;
    }
  }

  private setupPlayer(): void {
    this.playerGroup = new THREE.Group();

    const suitMat = new THREE.MeshStandardNodeMaterial();
    suitMat.colorNode = color(0xe2e8f0);
    suitMat.roughnessNode = float(0.58);
    suitMat.metalnessNode = float(0.18);

    const trimMat = new THREE.MeshStandardNodeMaterial();
    trimMat.colorNode = color(0xf97316);
    trimMat.roughnessNode = float(0.42);
    trimMat.metalnessNode = float(0.25);

    const darkJointMat = new THREE.MeshStandardNodeMaterial();
    darkJointMat.colorNode = color(0x1e293b);
    darkJointMat.roughnessNode = float(0.75);
    darkJointMat.metalnessNode = float(0.35);

    const visorMat = new THREE.MeshPhysicalNodeMaterial();
    visorMat.colorNode = color(0x0ea5e9);
    visorMat.emissiveNode = color(0x0284c7).mul(0.35);
    visorMat.roughnessNode = float(0.08);
    visorMat.metalnessNode = float(0.65);
    visorMat.clearcoatNode = float(1.0);

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.34, 6, 12), suitMat);
    torso.position.y = 0.72;
    torso.castShadow = true;
    this.playerGroup.add(torso);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.12), trimMat);
    chest.position.set(0, 0.78, -0.2);
    chest.castShadow = true;
    this.playerGroup.add(chest);

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.4, 0.22), darkJointMat);
    pack.position.set(0, 0.76, 0.24);
    pack.castShadow = true;
    this.playerGroup.add(pack);

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), suitMat);
    helmet.position.y = 1.18;
    helmet.castShadow = true;
    this.playerGroup.add(helmet);

    const visor = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 14), visorMat);
    visor.position.set(0, 1.18, -0.09);
    visor.scale.set(1.0, 0.82, 0.78);
    this.playerGroup.add(visor);

    const legGeo = new THREE.CapsuleGeometry(0.095, 0.28, 4, 8);
    this.playerLeftLeg = new THREE.Mesh(legGeo, darkJointMat);
    this.playerLeftLeg.position.set(-0.13, 0.26, 0);
    this.playerLeftLeg.castShadow = true;
    this.playerGroup.add(this.playerLeftLeg);

    this.playerRightLeg = new THREE.Mesh(legGeo, darkJointMat);
    this.playerRightLeg.position.set(0.13, 0.26, 0);
    this.playerRightLeg.castShadow = true;
    this.playerGroup.add(this.playerRightLeg);

    const armGeo = new THREE.CapsuleGeometry(0.075, 0.26, 4, 8);
    this.playerLeftArm = new THREE.Mesh(armGeo, suitMat);
    this.playerLeftArm.position.set(-0.31, 0.76, 0);
    this.playerLeftArm.castShadow = true;
    this.playerGroup.add(this.playerLeftArm);

    this.playerRightArm = new THREE.Mesh(armGeo, trimMat);
    this.playerRightArm.position.set(0.31, 0.76, 0);
    this.playerRightArm.castShadow = true;
    this.playerGroup.add(this.playerRightArm);

    this.playerGroup.visible =
      this.hasWorld && this.phase !== 'title' && this.config.cameraMode !== 'firstPerson';
    this.scene.add(this.playerGroup);
  }

  private setupGravityVisualizer(): void {
    this.gravityFieldGroup = new THREE.Group();
    const dirs: Array<[number, number, number]> = [];
    const rings = 2;
    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    const samplesPerRing = 26;
    for (let ring = 0; ring < rings; ring++) {
      const r = ring === 0 ? 15.2 : 18.8;
      for (let i = 0; i < samplesPerRing; i++) {
        const y = 1 - (i / (samplesPerRing - 1)) * 2;
        const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i + ring * 0.7;
        dirs.push([
          Math.cos(theta) * radiusAtY * r,
          y * r,
          Math.sin(theta) * radiusAtY * r,
        ]);
      }
    }
    this.gravityArrowBasePositions = dirs;

    const arrowGeo = new THREE.ConeGeometry(0.18, 0.85, 8);
    const arrowMat = new THREE.MeshBasicNodeMaterial();
    arrowMat.colorNode = color(0x38bdf8);
    arrowMat.opacityNode = float(0.65);
    arrowMat.transparent = true;

    this.gravityArrowsMesh = new THREE.InstancedMesh(arrowGeo, arrowMat, dirs.length);
    this.gravityFieldGroup.add(this.gravityArrowsMesh);
    this.gravityFieldGroup.visible = this.config.showGravityVectors;
    this.scene.add(this.gravityFieldGroup);
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
  }

  private refreshGravityVisualizer(): void {
    if (!this.gravityFieldGroup || !this.gravityArrowsMesh) return;
    this.gravityFieldGroup.visible = this.config.showGravityVectors;
    if (!this.config.showGravityVectors) return;
    const scale = this.getPlanetScale();
    const upDefault = new THREE.Vector3(0, 1, 0);
    const count = this.gravityArrowBasePositions.length;
    for (let i = 0; i < count; i++) {
      const [bx, by, bz] = this.gravityArrowBasePositions[i];
      this._v1.set(bx * scale, by * scale, bz * scale);
      const sample = this.gravitySandbox.evaluateEulerianField(
        this._v1.x,
        this._v1.y,
        this._v1.z,
      );
      if (sample.gMag > 1e-6) {
        this._v2.set(sample.gx, sample.gy, sample.gz).normalize();
      } else {
        this._v2.copy(this._v1).normalize().negate();
      }
      this._q1.setFromUnitVectors(upDefault, this._v2);
      const lenScale = clamp(sample.gMag / EARTH_SURFACE_GRAVITY, 0.32, 2.1);
      this._s1.set(0.85 * scale, lenScale * scale, 0.85 * scale);
      this._m4.compose(this._v1, this._q1, this._s1);
      this.gravityArrowsMesh.setMatrixAt(i, this._m4);
    }
    this.gravityArrowsMesh.instanceMatrix.needsUpdate = true;
  }

  private setupGravitySandboxVisuals(): void {
    this.gravitySandboxGroup = new THREE.Group();

    // 1. N-Body Coherent Stars / Planets / Satellites / Comets / Attractors (InstancedMesh)
    const bodyGeo = new THREE.IcosahedronGeometry(1, 3);
    const bodyMat = new THREE.MeshPhysicalNodeMaterial();
    bodyMat.color = new THREE.Color(0xffffff);
    bodyMat.roughnessNode = float(0.58);
    bodyMat.metalnessNode = float(0.14);
    this.gravityBodiesMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, MAX_GRAVITY_BODIES);
    this.gravityBodiesMesh.frustumCulled = false;
    this.gravityBodiesMesh.castShadow = false;
    this.gravityBodiesMesh.receiveShadow = true;
    this.gravityBodiesMesh.setColorAt(0, new THREE.Color(0xc29b70));
    this.gravityBodiesMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityBodiesMesh);

    // 1b. Luminous Stellar Corona & Accretion Glow Halos
    const starGlowGeo = new THREE.SphereGeometry(1, 20, 16);
    const starGlowMat = new THREE.MeshBasicNodeMaterial();
    starGlowMat.color = new THREE.Color(0xffffff);
    starGlowMat.transparent = true;
    starGlowMat.depthWrite = false;
    starGlowMat.blending = THREE.AdditiveBlending;
    starGlowMat.opacityNode = pow(tslClamp(abs(normalView.z), 0.0, 1.0), float(2.2)).mul(0.76);
    this.gravityStarGlowMesh = new THREE.InstancedMesh(starGlowGeo, starGlowMat, 32);
    this.gravityStarGlowMesh.frustumCulled = false;
    this.gravityStarGlowMesh.setColorAt(0, new THREE.Color(0xfde047));
    this.gravityStarGlowMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityStarGlowMesh);

    // 1c. Planetary Ring Systems (Gas & Ice Giants / Custom Ringed Planets)
    const ringGeo = new THREE.RingGeometry(1.42, 2.35, 64);
    const ringMat = new THREE.MeshStandardNodeMaterial();
    ringMat.color = new THREE.Color(0xffffff);
    ringMat.side = THREE.DoubleSide;
    ringMat.transparent = true;
    ringMat.depthWrite = false;
    ringMat.opacityNode = float(0.72);
    ringMat.roughnessNode = float(0.68);
    ringMat.metalnessNode = float(0.08);
    this.gravityPlanetRingsMesh = new THREE.InstancedMesh(ringGeo, ringMat, 32);
    this.gravityPlanetRingsMesh.frustumCulled = false;
    this.gravityPlanetRingsMesh.setColorAt(0, new THREE.Color(0xfef3c7));
    this.gravityPlanetRingsMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityPlanetRingsMesh);

    // 1d. Black Hole Relativistic Accretion Discs (Additive Luminous Banded Rings)
    const accGeo = new THREE.RingGeometry(1.25, 3.6, 64);
    const accMat = new THREE.MeshBasicNodeMaterial();
    accMat.color = new THREE.Color(0xffffff);
    accMat.side = THREE.DoubleSide;
    accMat.transparent = true;
    accMat.depthWrite = false;
    accMat.blending = THREE.AdditiveBlending;
    accMat.opacityNode = Fn(() => {
      const r = length(positionLocal.xy);
      const t = tslClamp(r.sub(1.25).div(2.35), 0.0, 1.0);
      const bands = sin(r.mul(16.0)).mul(0.22).add(0.78);
      return pow(float(1.0).sub(t), float(1.4)).mul(0.92).mul(bands);
    })();
    this.gravityAccretionDiscsMesh = new THREE.InstancedMesh(accGeo, accMat, 16);
    this.gravityAccretionDiscsMesh.frustumCulled = false;
    this.gravityAccretionDiscsMesh.setColorAt(0, new THREE.Color(0xf59e0b));
    this.gravityAccretionDiscsMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityAccretionDiscsMesh);

    // 1e. Neutron Star Twin Relativistic Pulsar Jets
    const jetGeo = new THREE.CylinderGeometry(0.06, 0.34, 8.5, 12, 1, true);
    const jetMat = new THREE.MeshBasicNodeMaterial();
    jetMat.color = new THREE.Color(0x67e8f9);
    jetMat.side = THREE.DoubleSide;
    jetMat.transparent = true;
    jetMat.depthWrite = false;
    jetMat.blending = THREE.AdditiveBlending;
    jetMat.opacityNode = Fn(() => {
      const v = abs(uv().y.mul(2.0).sub(1.0));
      return pow(float(1.0).sub(tslClamp(v, 0.0, 1.0)), float(1.6)).mul(0.72);
    })();
    this.gravityPulsarJetsMesh = new THREE.InstancedMesh(jetGeo, jetMat, 24);
    this.gravityPulsarJetsMesh.frustumCulled = false;
    this.gravityPulsarJetsMesh.setColorAt(0, new THREE.Color(0x22d3ee));
    this.gravityPulsarJetsMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityPulsarJetsMesh);

    // 2. Roche Ring & Accretion Swarm Fragments (InstancedMesh)
    const fragGeo = new THREE.IcosahedronGeometry(1, 0);
    const fragMat = new THREE.MeshStandardNodeMaterial();
    fragMat.color = new THREE.Color(0xffffff);
    fragMat.roughnessNode = float(0.75);
    fragMat.metalnessNode = float(0.12);
    this.gravityFragmentsMesh = new THREE.InstancedMesh(fragGeo, fragMat, 768);
    this.gravityFragmentsMesh.frustumCulled = false;
    this.gravityFragmentsMesh.setColorAt(0, new THREE.Color(0x94d2ff));
    this.gravityFragmentsMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityFragmentsMesh);

    // 2b. Lightweight Instanced Asteroid / Icy / Dust / Accretion Debris Belts (up to 2400)
    const beltGeo = new THREE.DodecahedronGeometry(1, 0);
    const beltMat = new THREE.MeshBasicNodeMaterial();
    beltMat.color = new THREE.Color(0xffffff);
    beltMat.transparent = true;
    beltMat.opacityNode = float(0.82);
    this.gravityDebrisBeltMesh = new THREE.InstancedMesh(beltGeo, beltMat, 2400);
    this.gravityDebrisBeltMesh.frustumCulled = false;
    this.gravityDebrisBeltMesh.setColorAt(0, new THREE.Color(0xa8a29e));
    this.gravityDebrisBeltMesh.count = 0;
    this.gravitySandboxGroup.add(this.gravityDebrisBeltMesh);

    const makeDynamicLines = (hex: number, opacityVal: number, maxSegments: number) => {
      const geo = new THREE.BufferGeometry();
      const buf = new Float32Array(maxSegments * 2 * 3);
      const attr = new THREE.BufferAttribute(buf, 3);
      attr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', attr);
      geo.setDrawRange(0, 0);
      const mat = new THREE.LineBasicNodeMaterial();
      mat.colorNode = color(hex);
      mat.opacityNode = float(opacityVal);
      mat.transparent = true;
      mat.depthWrite = false;
      const lines = new THREE.LineSegments(geo, mat);
      lines.frustumCulled = false;
      return lines;
    };

    const makeColoredDynamicLines = (opacityVal: number, maxSegments: number, additive = false) => {
      const geo = new THREE.BufferGeometry();
      const posAttr = new THREE.BufferAttribute(new Float32Array(maxSegments * 2 * 3), 3);
      posAttr.setUsage(THREE.DynamicDrawUsage);
      const colAttr = new THREE.BufferAttribute(new Float32Array(maxSegments * 2 * 3), 3);
      colAttr.setUsage(THREE.DynamicDrawUsage);
      geo.setAttribute('position', posAttr);
      geo.setAttribute('color', colAttr);
      geo.setDrawRange(0, 0);
      const mat = new THREE.LineBasicNodeMaterial();
      mat.vertexColors = true;
      mat.colorNode = vertexColor();
      mat.opacityNode = float(opacityVal);
      mat.transparent = true;
      mat.depthWrite = false;
      if (additive) mat.blending = THREE.AdditiveBlending;
      const lines = new THREE.LineSegments(geo, mat);
      lines.frustumCulled = false;
      return lines;
    };

    // Luminous Camera-Facing Comet-Tail Orbit Ribbon Mesh
    const maxRibbonSegs = (MAX_GRAVITY_BODIES + 1) * 127;
    const ribGeo = new THREE.BufferGeometry();
    const ribPos = new THREE.BufferAttribute(new Float32Array(maxRibbonSegs * 6 * 3), 3);
    ribPos.setUsage(THREE.DynamicDrawUsage);
    const ribCol = new THREE.BufferAttribute(new Float32Array(maxRibbonSegs * 6 * 3), 3);
    ribCol.setUsage(THREE.DynamicDrawUsage);
    const ribUv = new THREE.BufferAttribute(new Float32Array(maxRibbonSegs * 6 * 2), 2);
    ribUv.setUsage(THREE.DynamicDrawUsage);
    ribGeo.setAttribute('position', ribPos);
    ribGeo.setAttribute('color', ribCol);
    ribGeo.setAttribute('uv', ribUv);
    ribGeo.setDrawRange(0, 0);
    const ribMat = new THREE.MeshBasicNodeMaterial();
    ribMat.vertexColors = true;
    ribMat.side = THREE.DoubleSide;
    ribMat.transparent = true;
    ribMat.depthWrite = false;
    ribMat.blending = THREE.AdditiveBlending;
    ribMat.colorNode = vertexColor();
    ribMat.opacityNode = Fn(() => {
      const along = tslClamp(uv().x, 0.0, 1.0);
      const cross = float(1.0).sub(abs(uv().y.mul(2.0).sub(1.0)));
      return pow(along, float(1.75)).mul(pow(tslClamp(cross, 0.0, 1.0), float(1.6))).mul(0.88);
    })();
    this.gravityTrailRibbonMesh = new THREE.Mesh(ribGeo, ribMat);
    this.gravityTrailRibbonMesh.frustumCulled = false;
    this.gravityTrailRibbonMesh.renderOrder = 3;
    this.gravitySandboxGroup.add(this.gravityTrailRibbonMesh);

    this.gravityContourLines = makeDynamicLines(0x06b6d4, 0.55, 4096);
    this.gravityFluidRocheLine = makeDynamicLines(0x38bdf8, 0.72, 128);
    this.gravityRigidRocheLine = makeDynamicLines(0xf59e0b, 0.85, 128);
    this.gravityLagrangeLines = makeDynamicLines(0x10b981, 0.9, 64);
    this.gravityOrbitTrailsLine = makeDynamicLines(0x94a3b8, 0.35, MAX_GRAVITY_BODIES * 128);
    this.gravityKeplerOrbitLines = makeColoredDynamicLines(0.72, MAX_GRAVITY_BODIES * 64, true);
    this.gravityApsisLines = makeColoredDynamicLines(0.95, MAX_GRAVITY_BODIES * 16 + 32, true);
    this.gravityOriginAnchorLine = makeDynamicLines(0x10b981, 0.82, 128);
    this.gravityELPulseLines = makeDynamicLines(0xf43f5e, 0.88, 128);
    this.gravityAimLine = makeColoredDynamicLines(0.95, 220, true);
    this.gravityFrameRefCircle = makeDynamicLines(0xf59e0b, 0.56, 72);

    // Interactive Snapshot Drag Ghost Preview Group
    this.cosmosGhostGroup = new THREE.Group();
    const ghostGeo = new THREE.SphereGeometry(1, 24, 20);
    const ghostMat = new THREE.MeshBasicNodeMaterial();
    ghostMat.color = new THREE.Color(0x06b6d4);
    ghostMat.transparent = true;
    ghostMat.depthWrite = false;
    ghostMat.opacityNode = float(0.46);
    ghostMat.blending = THREE.AdditiveBlending;
    this.cosmosGhostSphere = new THREE.Mesh(ghostGeo, ghostMat);
    this.cosmosGhostHandleRing = makeDynamicLines(0x22d3ee, 0.95, 72);
    this.cosmosGhostInfluenceRing = makeDynamicLines(0xf59e0b, 0.45, 72);
    this.cosmosGhostArrowLines = makeColoredDynamicLines(0.98, 24, true);
    this.cosmosGhostDropLine = makeDynamicLines(0x64748b, 0.65, 16);
    this.cosmosGhostGroup.add(
      this.cosmosGhostSphere,
      this.cosmosGhostHandleRing,
      this.cosmosGhostInfluenceRing,
      this.cosmosGhostArrowLines,
      this.cosmosGhostDropLine,
    );
    this.cosmosGhostGroup.visible = false;
    this.gravitySandboxGroup.add(this.cosmosGhostGroup);

    const frameGeo = new THREE.BufferGeometry();
    const frameBuf = new Float32Array(24 * 2 * 3);
    const frameCol = new Float32Array(24 * 2 * 3);
    const framePosAttr = new THREE.BufferAttribute(frameBuf, 3);
    framePosAttr.setUsage(THREE.DynamicDrawUsage);
    const frameColAttr = new THREE.BufferAttribute(frameCol, 3);
    frameColAttr.setUsage(THREE.DynamicDrawUsage);
    frameGeo.setAttribute('position', framePosAttr);
    frameGeo.setAttribute('color', frameColAttr);
    frameGeo.setDrawRange(0, 0);
    const frameMat = new THREE.LineBasicNodeMaterial();
    frameMat.vertexColors = true;
    frameMat.colorNode = vertexColor();
    frameMat.opacityNode = float(0.95);
    frameMat.transparent = true;
    frameMat.depthWrite = false;
    this.gravityFrameTriadLines = new THREE.LineSegments(frameGeo, frameMat);
    this.gravityFrameTriadLines.frustumCulled = false;

    this.gravityVoxelSolidMat = new THREE.MeshStandardNodeMaterial();
    this.gravityVoxelSolidMat.vertexColors = true;
    this.gravityVoxelSolidMat.colorNode = applyVisualStyleTsl({
      baseRgb: vertexColor().rgb,
      worldNormal: normalWorld,
      viewDir: normalize(cameraPosition.sub(positionWorld)),
      sunDir: this.sunDirNode,
      styleModeNode: this.visualStyleNode,
    });
    this.gravityVoxelSolidMat.roughnessNode = float(0.68);
    this.gravityVoxelSolidMat.metalnessNode = float(0.14);
    this.gravityVoxelSolidMat.emissiveNode = vertexColor()
      .rgb.mul(max(float(0), vertexColor().r.sub(0.86)).mul(2.4));

    this.gravityVoxelEmissiveMat = new THREE.MeshBasicNodeMaterial();
    this.gravityVoxelEmissiveMat.vertexColors = true;
    this.gravityVoxelEmissiveMat.colorNode = vertexColor();

    this.gravityVoxelRingMat = new THREE.MeshStandardNodeMaterial();
    this.gravityVoxelRingMat.vertexColors = true;
    this.gravityVoxelRingMat.colorNode = vertexColor();
    this.gravityVoxelRingMat.roughnessNode = float(0.75);
    this.gravityVoxelRingMat.metalnessNode = float(0.08);
    this.gravityVoxelRingMat.transparent = true;
    this.gravityVoxelRingMat.opacityNode = float(0.84);

    this.gravityVoxelGroup = new THREE.Group();
    this.gravitySandboxGroup.add(
      this.gravityVoxelGroup,
      this.gravityContourLines,
      this.gravityFluidRocheLine,
      this.gravityRigidRocheLine,
      this.gravityLagrangeLines,
      this.gravityOrbitTrailsLine,
      this.gravityKeplerOrbitLines,
      this.gravityApsisLines,
      this.gravityOriginAnchorLine,
      this.gravityELPulseLines,
      this.gravityAimLine,
      this.gravityFrameRefCircle,
      this.gravityFrameTriadLines,
    );
    this.gravitySandboxGroup.visible = this.hasWorld;
    this.scene.add(this.gravitySandboxGroup);
  }

  private celestialNoise3(seed: number, ix: number, iy: number, iz: number): number {
    let h = (seed ^ Math.imul(ix + 131, 374761393) ^ Math.imul(iy + 257, 668265263) ^ Math.imul(iz + 509, 2147483647)) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }

  private buildCelestialVoxelGeometry(body: LagrangianBody, resInput: number): THREE.BufferGeometry {
    const N = clamp(Math.round(resInput), 8, 20);
    const half = (N - 1) * 0.5;
    const invHalf = 1 / Math.max(1, half + 0.5);
    const pitch = 2 / N;
    const total = N * N * N;
    const occ = new Uint8Array(total);
    const colR = new Float32Array(total);
    const colG = new Float32Array(total);
    const colB = new Float32Array(total);

    const [baseR, baseG, baseB] = this.gravitySandbox.getBodyColorRgb(body);
    const seed = body.voxelSeed || 1337;
    const isPotato =
      body.kind === 'asteroid' || body.kind === 'comet' || body.kind === 'planetesimal';
    const isStar = body.kind === 'star';
    const pType = body.planetType;

    for (let iz = 0; iz < N; iz++) {
      const nz = (iz - half) * invHalf;
      for (let iy = 0; iy < N; iy++) {
        const ny = (iy - half) * invHalf;
        for (let ix = 0; ix < N; ix++) {
          const nx = (ix - half) * invHalf;
          const idx = ix + iy * N + iz * N * N;
          const rx = isPotato ? nx * 1.18 : nx;
          const ry = isPotato ? ny * 0.86 : ny;
          const rz = isPotato ? nz * 1.04 : nz;
          const rad = Math.hypot(rx, ry, rz);

          const nCoarse = this.celestialNoise3(seed, Math.floor(ix * 0.5), Math.floor(iy * 0.5), Math.floor(iz * 0.5));
          const nFine = this.celestialNoise3(seed + 97, ix, iy, iz);
          const crater = nCoarse < 0.2 && nFine > 0.65 ? 0.11 : 0;
          const relief = isStar ? 0.04 * (nFine - 0.5) : isPotato ? 0.16 * (nCoarse - 0.5) : 0.09 * (nCoarse - 0.45) - crater;
          const limit = 0.96 + relief;
          if (rad > limit) continue;

          occ[idx] = 1;
          let r = baseR;
          let g = baseG;
          let b = baseB;

          if (isStar) {
            const hotspot = 0.86 + nFine * 0.34;
            const flare = nCoarse > 0.72 ? 1.24 : nCoarse < 0.14 ? 0.74 : 1.0;
            r = baseR * hotspot * flare;
            g = baseG * hotspot * flare;
            b = baseB * hotspot * flare;
          } else if (body.kind === 'singularity' || body.kind === 'repulsor') {
            const crystal = (ix + iy + iz) % 2 === 0 ? 1.2 : 0.55;
            r = baseR * crystal;
            g = baseG * crystal;
            b = baseB * crystal;
          } else if (pType === 'ocean' || body.evolutionStage === 'ocean_world') {
            if (Math.abs(ny) > 0.74 - nCoarse * 0.08) {
              r = 0.88;
              g = 0.95;
              b = 1.0;
            } else if (nCoarse > 0.54) {
              // Voxel continent plateaus
              r = 0.24 + nFine * 0.14;
              g = 0.58 + nFine * 0.16;
              b = 0.3 + nFine * 0.08;
            } else {
              // Ocean basin tiers
              r = 0.09 + nFine * 0.05;
              g = 0.36 + nCoarse * 0.18;
              b = 0.78 + nFine * 0.16;
            }
          } else if (pType === 'lava' || body.evolutionStage === 'magma_ocean' || body.temperatureK > 1250) {
            if (nCoarse > 0.58 || nFine > 0.82) {
              // Glowing magma fissure
              r = 1.15;
              g = 0.42 + nFine * 0.38;
              b = 0.08;
            } else {
              // Dark basalt crust blocks
              r = 0.18 + nFine * 0.08;
              g = 0.15 + nFine * 0.06;
              b = 0.17 + nFine * 0.06;
            }
          } else if (pType === 'gas_giant') {
            const band = Math.sin(ny * 12.5 + nCoarse * 1.4);
            const storm = nx > 0.2 && nx < 0.55 && ny > -0.3 && ny < 0.05 && nz > 0.4;
            if (storm) {
              r = 0.88;
              g = 0.38;
              b = 0.24;
            } else if (band > 0.25) {
              r = 0.92;
              g = 0.81;
              b = 0.62;
            } else if (band < -0.25) {
              r = 0.66;
              g = 0.46;
              b = 0.3;
            } else {
              r = clamp(baseR * (0.9 + nFine * 0.18), 0.1, 1.0);
              g = clamp(baseG * (0.9 + nFine * 0.18), 0.1, 1.0);
              b = clamp(baseB * (0.9 + nFine * 0.18), 0.1, 1.0);
            }
          } else if (pType === 'ice_giant' || pType === 'dwarf' || body.composition === 'icy') {
            const band = Math.sin(ny * 9.0 + nCoarse * 0.9);
            const shade = 0.82 + nFine * 0.24 + band * 0.09;
            r = clamp(baseR * shade + (crater > 0 ? -0.08 : 0.06), 0.1, 1.0);
            g = clamp(baseG * shade + (crater > 0 ? -0.05 : 0.08), 0.1, 1.0);
            b = clamp(baseB * shade + 0.1, 0.15, 1.0);
          } else {
            // Rocky / Moon / Asteroid cratered regolith
            const shade = crater > 0 ? 0.68 : 0.84 + nFine * 0.28 + (nCoarse - 0.5) * 0.18;
            r = clamp(baseR * shade, 0.08, 1.0);
            g = clamp(baseG * shade, 0.08, 1.0);
            b = clamp(baseB * shade, 0.08, 1.0);
          }

          colR[idx] = r;
          colG[idx] = g;
          colB[idx] = b;
        }
      }
    }

    const pos: number[] = [];
    const norm: number[] = [];
    const cols: number[] = [];
    const indices: number[] = [];

    const dirs: ReadonlyArray<{
      dx: number;
      dy: number;
      dz: number;
      shade: number;
      corners: ReadonlyArray<readonly [number, number, number]>;
    }> = [
      {
        dx: 1,
        dy: 0,
        dz: 0,
        shade: 0.94,
        corners: [
          [0.5, -0.5, 0.5],
          [0.5, -0.5, -0.5],
          [0.5, 0.5, -0.5],
          [0.5, 0.5, 0.5],
        ],
      },
      {
        dx: -1,
        dy: 0,
        dz: 0,
        shade: 0.84,
        corners: [
          [-0.5, -0.5, -0.5],
          [-0.5, -0.5, 0.5],
          [-0.5, 0.5, 0.5],
          [-0.5, 0.5, -0.5],
        ],
      },
      {
        dx: 0,
        dy: 1,
        dz: 0,
        shade: 1.05,
        corners: [
          [-0.5, 0.5, 0.5],
          [0.5, 0.5, 0.5],
          [0.5, 0.5, -0.5],
          [-0.5, 0.5, -0.5],
        ],
      },
      {
        dx: 0,
        dy: -1,
        dz: 0,
        shade: 0.72,
        corners: [
          [-0.5, -0.5, -0.5],
          [0.5, -0.5, -0.5],
          [0.5, -0.5, 0.5],
          [-0.5, -0.5, 0.5],
        ],
      },
      {
        dx: 0,
        dy: 0,
        dz: 1,
        shade: 0.92,
        corners: [
          [-0.5, -0.5, 0.5],
          [0.5, -0.5, 0.5],
          [0.5, 0.5, 0.5],
          [-0.5, 0.5, 0.5],
        ],
      },
      {
        dx: 0,
        dy: 0,
        dz: -1,
        shade: 0.8,
        corners: [
          [0.5, -0.5, -0.5],
          [-0.5, -0.5, -0.5],
          [-0.5, 0.5, -0.5],
          [0.5, 0.5, -0.5],
        ],
      },
    ];

    for (let iz = 0; iz < N; iz++) {
      const cz = (iz - half) * pitch;
      for (let iy = 0; iy < N; iy++) {
        const cy = (iy - half) * pitch;
        for (let ix = 0; ix < N; ix++) {
          const idx = ix + iy * N + iz * N * N;
          if (!occ[idx]) continue;
          const cx = (ix - half) * pitch;
          const cr = colR[idx];
          const cg = colG[idx];
          const cb = colB[idx];

          for (const d of dirs) {
            const nx = ix + d.dx;
            const ny = iy + d.dy;
            const nz = iz + d.dz;
            if (nx >= 0 && nx < N && ny >= 0 && ny < N && nz >= 0 && nz < N) {
              if (occ[nx + ny * N + nz * N * N]) continue;
            }
            const baseVert = pos.length / 3;
            const s = isStar ? 1.0 : d.shade;
            for (const c of d.corners) {
              pos.push(cx + c[0] * pitch, cy + c[1] * pitch, cz + c[2] * pitch);
              norm.push(d.dx, d.dy, d.dz);
              cols.push(cr * s, cg * s, cb * s);
            }
            indices.push(baseVert, baseVert + 1, baseVert + 2, baseVert, baseVert + 2, baseVert + 3);
          }
        }
      }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    geo.setIndex(indices);
    geo.computeBoundingSphere();
    return geo;
  }

  private buildVoxelRingGeometry(body: LagrangianBody, resInput: number): THREE.BufferGeometry {
    const N = clamp(Math.round(resInput * 1.4), 14, 28);
    const half = (N - 1) * 0.5;
    const outer = body.ringOuterMult;
    const inner = body.ringInnerMult;
    const cellPitch = (outer * 2) / N;
    const [br, bg, bb] = this.gravitySandbox.getBodyColorRgb(body);
    const seed = body.voxelSeed + 313;

    const pos: number[] = [];
    const norm: number[] = [];
    const cols: number[] = [];
    const indices: number[] = [];
    const box = new THREE.BoxGeometry(cellPitch * 0.92, cellPitch * 0.34, cellPitch * 0.92);
    const bPos = box.getAttribute('position') as THREE.BufferAttribute;
    const bNorm = box.getAttribute('normal') as THREE.BufferAttribute;
    const bIdx = box.getIndex();

    for (let iz = 0; iz < N; iz++) {
      const z = (iz - half) * cellPitch;
      for (let ix = 0; ix < N; ix++) {
        const x = (ix - half) * cellPitch;
        const r = Math.hypot(x, z);
        if (r < inner || r > outer) continue;
        // Cassini gap
        const t = (r - inner) / Math.max(0.05, outer - inner);
        if (t > 0.55 && t < 0.65) continue;
        const n = this.celestialNoise3(seed, ix, 0, iz);
        if (n < 0.24) continue;

        const baseVert = pos.length / 3;
        const tint = 0.72 + n * 0.32;
        const cr = clamp(br * 0.65 + 0.32, 0.2, 1.0) * tint;
        const cg = clamp(bg * 0.65 + 0.28, 0.2, 1.0) * tint;
        const cb = clamp(bb * 0.65 + 0.24, 0.2, 1.0) * tint;
        const yOff = (n - 0.5) * cellPitch * 0.16;

        for (let k = 0; k < bPos.count; k++) {
          pos.push(bPos.getX(k) + x, bPos.getY(k) + yOff, bPos.getZ(k) + z);
          norm.push(bNorm.getX(k), bNorm.getY(k), bNorm.getZ(k));
          cols.push(cr, cg, cb);
        }
        if (bIdx) {
          for (let k = 0; k < bIdx.count; k++) {
            indices.push(baseVert + bIdx.getX(k));
          }
        }
      }
    }
    box.dispose();

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(norm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
    if (indices.length > 0) geo.setIndex(indices);
    geo.computeBoundingSphere();
    return geo;
  }

  private writeCircleSegments(
    lineObj: THREE.LineSegments,
    radius: number,
    axU: readonly [number, number, number],
    axV: readonly [number, number, number],
    segCount = 72,
    center: readonly [number, number, number] = [0, 0, 0],
  ): void {
    const posAttr = lineObj.geometry.getAttribute('position') as THREE.BufferAttribute;
    const arr = posAttr.array as Float32Array;
    const maxSeg = Math.min(segCount, Math.floor(arr.length / 6));
    let ptr = 0;
    for (let i = 0; i < maxSeg; i++) {
      const a0 = (i / maxSeg) * Math.PI * 2;
      const a1 = ((i + 1) / maxSeg) * Math.PI * 2;
      const c0 = Math.cos(a0) * radius;
      const s0 = Math.sin(a0) * radius;
      const c1 = Math.cos(a1) * radius;
      const s1 = Math.sin(a1) * radius;
      arr[ptr++] = center[0] + axU[0] * c0 + axV[0] * s0;
      arr[ptr++] = center[1] + axU[1] * c0 + axV[1] * s0;
      arr[ptr++] = center[2] + axU[2] * c0 + axV[2] * s0;
      arr[ptr++] = center[0] + axU[0] * c1 + axV[0] * s1;
      arr[ptr++] = center[1] + axU[1] * c1 + axV[1] * s1;
      arr[ptr++] = center[2] + axU[2] * c1 + axV[2] * s1;
    }
    posAttr.needsUpdate = true;
    lineObj.geometry.setDrawRange(0, maxSeg * 2);
  }

  private syncGravitySandboxVisuals(): void {
    if (!this.gravitySandboxGroup) return;
    this.gravitySandboxGroup.visible = this.hasWorld;
    if (!this.hasWorld) return;

    const bodies = this.gravitySandbox.bodies;
    const frags = this.gravitySandbox.fragments;
    const scale = this.getPlanetScale();
    const tmpColor = new THREE.Color();
    const voxelMode = this.config.celestialVoxelMode ?? 'all_voxels';
    const voxRes = clamp(Math.round(this.config.celestialVoxelResolution ?? 14), 8, 20);
    const activeIds = new Set<string>();

    // Hide decorative backdrop moon whenever live N-body system has bodies
    if (this.moonGroup) {
      this.moonGroup.visible = bodies.length === 0;
    }

    // 1. Update N-body instances + voxel celestial meshes + star coronas + planetary rings + BH disks + Pulsar jets
    const bodyCount = Math.min(bodies.length, MAX_GRAVITY_BODIES);
    let glowCount = 0;
    let ringCount = 0;
    let accCount = 0;
    let jetCount = 0;
    for (let i = 0; i < bodyCount; i++) {
      const b = bodies[i];
      activeIds.add(b.id);
      this._v1.set(b.x, b.y, b.z);
      this._euler.set(b.spinAngleRad * 0.2, b.spinAngleRad, i * 0.35);
      this._q1.setFromEuler(this._euler);
      const tidalStretch =
        b.kind === 'singularity' || b.kind === 'repulsor' || b.kind === 'star'
          ? 1.0
          : 1.0 + clamp(b.tidalStressRatio * 0.14, 0, 0.35);
      this._s1.set(b.radius * tidalStretch, b.radius / Math.sqrt(tidalStretch), b.radius);

      const wantVoxel =
        (voxelMode === 'all_voxels' ||
          (voxelMode === 'solid_voxels' &&
            b.kind !== 'star' &&
            b.kind !== 'singularity' &&
            b.kind !== 'repulsor')) &&
        b.kind !== 'singularity';

      if (wantVoxel && this.gravityVoxelGroup) {
        // Hide smooth instanced sphere for this body slot
        this._v2.set(0, 0, 0);
        this._m4.compose(this._v1, this._q1, this._v2);
        this.gravityBodiesMesh.setMatrixAt(i, this._m4);

        const isEmissive = b.kind === 'star';
        let entry = this.gravityVoxelCache.get(b.id);
        if (
          !entry ||
          entry.version !== b.voxelVersion ||
          entry.res !== voxRes ||
          entry.hasRing !== b.hasRing ||
          entry.isEmissive !== isEmissive
        ) {
          if (entry) {
            this.gravityVoxelGroup.remove(entry.mesh);
            entry.mesh.geometry.dispose();
            if (entry.ringMesh) {
              this.gravityVoxelGroup.remove(entry.ringMesh);
              entry.ringMesh.geometry.dispose();
            }
          }
          const geo = this.buildCelestialVoxelGeometry(b, voxRes);
          const mesh = new THREE.Mesh(
            geo,
            isEmissive ? this.gravityVoxelEmissiveMat : this.gravityVoxelSolidMat,
          );
          mesh.castShadow = !isEmissive;
          mesh.receiveShadow = !isEmissive;
          this.gravityVoxelGroup.add(mesh);

          let ringMesh: THREE.Mesh | undefined;
          if (b.hasRing) {
            const rGeo = this.buildVoxelRingGeometry(b, voxRes);
            ringMesh = new THREE.Mesh(rGeo, this.gravityVoxelRingMat);
            this.gravityVoxelGroup.add(ringMesh);
          }

          entry = {
            mesh,
            ringMesh,
            version: b.voxelVersion,
            res: voxRes,
            hasRing: b.hasRing,
            isEmissive,
          };
          this.gravityVoxelCache.set(b.id, entry);
        }

        entry.mesh.position.copy(this._v1);
        entry.mesh.quaternion.copy(this._q1);
        entry.mesh.scale.copy(this._s1);
        entry.mesh.visible = true;
        const camDistToBody = this.camera.position.distanceTo(this._v1);
        entry.mesh.castShadow =
          !isEmissive && b.radius >= 1.2 && camDistToBody < Math.max(40, this.planet.baseRadius * 5.0);

        if (entry.ringMesh) {
          entry.ringMesh.position.copy(this._v1);
          entry.ringMesh.rotation.set(0.24, b.spinAngleRad * 0.25, 0.16);
          entry.ringMesh.scale.setScalar(b.radius);
          entry.ringMesh.visible = true;
        }
      } else {
        this._m4.compose(this._v1, this._q1, this._s1);
        this.gravityBodiesMesh.setMatrixAt(i, this._m4);
        const existingVox = this.gravityVoxelCache.get(b.id);
        if (existingVox) {
          existingVox.mesh.visible = false;
          if (existingVox.ringMesh) existingVox.ringMesh.visible = false;
        }
      }

      const [cr, cg, cb] = this.gravitySandbox.getBodyColorRgb(b);
      if (b.kind === 'singularity') {
        tmpColor.setRGB(0.02, 0.02, 0.04);
      } else if (b.kind === 'star') {
        tmpColor.setRGB(cr * 1.45, cg * 1.45, cb * 1.45);
      } else {
        tmpColor.setRGB(cr, cg, cb);
      }
      this.gravityBodiesMesh.setColorAt(i, tmpColor);

      if ((b.kind === 'star' || b.temperatureK > 1500 || b.kind === 'repulsor') && glowCount < 32) {
        const coronaMult =
          b.kind === 'star'
            ? b.evolutionStage === 'red_giant'
              ? 2.45
              : 2.08
            : b.kind === 'repulsor'
              ? 2.2
              : 1.45;
        this._q1.identity();
        this._s1.setScalar(b.radius * coronaMult);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.gravityStarGlowMesh.setMatrixAt(glowCount, this._m4);
        tmpColor.setRGB(cr, cg, cb);
        this.gravityStarGlowMesh.setColorAt(glowCount, tmpColor);
        glowCount++;
      }

      // Black hole relativistic accretion disk (horizontal + vertical lensing halo ring)
      if (b.kind === 'singularity' && accCount + 1 < 16) {
        this._euler.set(Math.PI * 0.5 + 0.16, b.spinAngleRad * 0.35, 0.12);
        this._q1.setFromEuler(this._euler);
        this._s1.setScalar(b.radius * 1.25);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.gravityAccretionDiscsMesh.setMatrixAt(accCount, this._m4);
        tmpColor.setRGB(1.0, 0.68, 0.24);
        this.gravityAccretionDiscsMesh.setColorAt(accCount, tmpColor);
        accCount++;

        // Secondary gravitationally lensed photon halo perpendicular to disk
        this._euler.set(0.16, b.spinAngleRad * 0.2, 0.12);
        this._q1.setFromEuler(this._euler);
        this._s1.setScalar(b.radius * 0.92);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.gravityAccretionDiscsMesh.setMatrixAt(accCount, this._m4);
        tmpColor.setRGB(1.0, 0.85, 0.52);
        this.gravityAccretionDiscsMesh.setColorAt(accCount, tmpColor);
        accCount++;
      }

      // Neutron star twin polar relativistic pulsar jets
      if (b.kind === 'star' && b.spectralClass === 'neutron' && jetCount < 24) {
        this._euler.set(0.45, b.spinAngleRad * 2.2, 0.22);
        this._q1.setFromEuler(this._euler);
        this._s1.setScalar(Math.max(b.radius * 2.2, scale * 0.65));
        this._m4.compose(this._v1, this._q1, this._s1);
        this.gravityPulsarJetsMesh.setMatrixAt(jetCount, this._m4);
        tmpColor.setRGB(0.2, 0.92, 1.0);
        this.gravityPulsarJetsMesh.setColorAt(jetCount, tmpColor);
        jetCount++;
      }

      if (b.hasRing && !wantVoxel && b.kind !== 'singularity' && ringCount < 32) {
        this._euler.set(Math.PI * 0.5 + 0.24, b.spinAngleRad * 0.25, 0.16);
        this._q1.setFromEuler(this._euler);
        const rScale = b.radius * (b.ringOuterMult / 2.35);
        this._s1.setScalar(rScale);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.gravityPlanetRingsMesh.setMatrixAt(ringCount, this._m4);
        tmpColor.setRGB(
          clamp(cr * 0.75 + 0.28, 0, 1),
          clamp(cg * 0.75 + 0.26, 0, 1),
          clamp(cb * 0.75 + 0.22, 0, 1),
        );
        this.gravityPlanetRingsMesh.setColorAt(ringCount, tmpColor);
        ringCount++;
      }
    }

    // Evict removed bodies from voxel mesh cache
    if (this.gravityVoxelGroup) {
      for (const [id, entry] of this.gravityVoxelCache.entries()) {
        if (!activeIds.has(id)) {
          this.gravityVoxelGroup.remove(entry.mesh);
          entry.mesh.geometry.dispose();
          if (entry.ringMesh) {
            this.gravityVoxelGroup.remove(entry.ringMesh);
            entry.ringMesh.geometry.dispose();
          }
          this.gravityVoxelCache.delete(id);
        }
      }
    }

    this.gravityBodiesMesh.count = bodyCount;
    this.gravityBodiesMesh.visible = bodyCount > 0;
    if (bodyCount > 0) {
      this.gravityBodiesMesh.instanceMatrix.needsUpdate = true;
      if (this.gravityBodiesMesh.instanceColor) {
        this.gravityBodiesMesh.instanceColor.needsUpdate = true;
      }
    }

    if (this.gravityStarGlowMesh) {
      this.gravityStarGlowMesh.count = glowCount;
      this.gravityStarGlowMesh.visible = glowCount > 0;
      if (glowCount > 0) {
        this.gravityStarGlowMesh.instanceMatrix.needsUpdate = true;
        if (this.gravityStarGlowMesh.instanceColor) {
          this.gravityStarGlowMesh.instanceColor.needsUpdate = true;
        }
      }
    }

    if (this.gravityPlanetRingsMesh) {
      this.gravityPlanetRingsMesh.count = ringCount;
      this.gravityPlanetRingsMesh.visible = ringCount > 0;
      if (ringCount > 0) {
        this.gravityPlanetRingsMesh.instanceMatrix.needsUpdate = true;
        if (this.gravityPlanetRingsMesh.instanceColor) {
          this.gravityPlanetRingsMesh.instanceColor.needsUpdate = true;
        }
      }
    }

    if (this.gravityAccretionDiscsMesh) {
      this.gravityAccretionDiscsMesh.count = accCount;
      this.gravityAccretionDiscsMesh.visible = accCount > 0;
      if (accCount > 0) {
        this.gravityAccretionDiscsMesh.instanceMatrix.needsUpdate = true;
        if (this.gravityAccretionDiscsMesh.instanceColor) {
          this.gravityAccretionDiscsMesh.instanceColor.needsUpdate = true;
        }
      }
    }

    if (this.gravityPulsarJetsMesh) {
      this.gravityPulsarJetsMesh.count = jetCount;
      this.gravityPulsarJetsMesh.visible = jetCount > 0;
      if (jetCount > 0) {
        this.gravityPulsarJetsMesh.instanceMatrix.needsUpdate = true;
        if (this.gravityPulsarJetsMesh.instanceColor) {
          this.gravityPulsarJetsMesh.instanceColor.needsUpdate = true;
        }
      }
    }

    // Update deep-space nebula band intensity & parallax star dust layer
    this.nebulaIntensityNode.value = clamp(this.config.cosmosNebulaIntensity ?? 1.15, 0.0, 2.5);
    if (this.cosmosDustPoints) {
      this.cosmosDustPoints.visible = this.config.cosmosShowDust ?? true;
    }

    // 1f. Procedural Instanced Asteroid / Icy / Dust / Accretion Debris Belts
    if (this.gravityDebrisBeltMesh) {
      const belts = this.gravitySandbox.debrisBelts;
      let dIdx = 0;
      const tAnim = this.beltAnimTimeSec;
      for (let bi = 0; bi < belts.length && dIdx < 2400; bi++) {
        const belt = belts[bi];
        const host = belt.hostBodyId
          ? bodies.find((x) => x.id === belt.hostBodyId) ?? null
          : null;
        const hx = host ? host.x : 0;
        const hy = host ? host.y : 0;
        const hz = host ? host.z : 0;
        const cosInc = Math.cos(belt.inclinationRad);
        const sinInc = Math.sin(belt.inclinationRad);
        const cosNode = Math.cos(belt.ascendingNodeRad);
        const sinNode = Math.sin(belt.ascendingNodeRad);
        const baseColor = tmpColor.set(belt.colorHex);
        const br0 = baseColor.r;
        const bg0 = baseColor.g;
        const bb0 = baseColor.b;
        const nPart = Math.min(belt.count, 2400 - dIdx);
        let s = belt.seed >>> 0;
        const rnd = () => {
          s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
          return s / 4294967296;
        };
        const rSpan = Math.max(0.5, belt.outerRadius - belt.innerRadius);
        const meanR = (belt.innerRadius + belt.outerRadius) * 0.5;
        const baseSize =
          belt.style === 'rocky'
            ? clamp(rSpan * 0.014 + 0.22 * scale, 0.22 * scale, 0.95 * scale)
            : belt.style === 'icy'
              ? clamp(rSpan * 0.011 + 0.16 * scale, 0.16 * scale, 0.65 * scale)
              : clamp(rSpan * 0.0085 + 0.12 * scale, 0.12 * scale, 0.45 * scale);
        for (let k = 0; k < nPart; k++) {
          const rf = Math.pow(rnd(), belt.style === 'accretion' ? 1.4 : 0.9);
          const rad = belt.innerRadius + rf * rSpan;
          const phase0 = rnd() * Math.PI * 2;
          const thick = (rnd() - 0.5) * (belt.style === 'dust' ? rSpan * 0.12 : rSpan * 0.055);
          const omega =
            belt.speedMult * 0.34 * Math.pow(Math.max(1, meanR) / Math.max(1, rad), 1.35);
          const ang = phase0 + tAnim * omega;
          const lx = Math.cos(ang) * rad;
          const ly0 = thick;
          const lz0 = Math.sin(ang) * rad;
          // Apply inclination & ascending node rotation
          const ly1 = ly0 * cosInc - lz0 * sinInc;
          const lz1 = ly0 * sinInc + lz0 * cosInc;
          const wx = hx + lx * cosNode - lz1 * sinNode;
          const wy = hy + ly1;
          const wz = hz + lx * sinNode + lz1 * cosNode;

          this._v1.set(wx, wy, wz);
          const sz = baseSize * (0.42 + rnd() * 1.15);
          this._euler.set(ang * 0.7 + k, ang * 1.3, k * 0.45);
          this._q1.setFromEuler(this._euler);
          this._s1.set(sz, sz * (0.65 + rnd() * 0.6), sz);
          this._m4.compose(this._v1, this._q1, this._s1);
          this.gravityDebrisBeltMesh.setMatrixAt(dIdx, this._m4);

          const shade = 0.68 + rnd() * 0.62;
          const hotInner = belt.style === 'accretion' ? (1 - rf) * 0.48 : 0;
          tmpColor.setRGB(
            clamp(br0 * shade + hotInner, 0, 1.4),
            clamp(bg0 * shade + hotInner * 0.55, 0, 1.3),
            clamp(bb0 * shade + hotInner * 0.1, 0, 1.2),
          );
          this.gravityDebrisBeltMesh.setColorAt(dIdx, tmpColor);
          dIdx++;
        }
      }
      this.gravityDebrisBeltMesh.count = dIdx;
      this.gravityDebrisBeltMesh.visible = dIdx > 0;
      if (dIdx > 0) {
        this.gravityDebrisBeltMesh.instanceMatrix.needsUpdate = true;
        if (this.gravityDebrisBeltMesh.instanceColor) {
          this.gravityDebrisBeltMesh.instanceColor.needsUpdate = true;
        }
      }
    }

    // 1d. Sync primary Star lighting with directional sunLight & atmosphere scattering
    const domStar = this.gravitySandbox.getDominantStar();
    if (domStar && this.sunLight) {
      const sDist = Math.hypot(domStar.x, domStar.y, domStar.z);
      if (sDist > 1e-4) {
        this.sunDirUniform.set(domStar.x / sDist, domStar.y / sDist, domStar.z / sDist).normalize();
        this.sunDirNode.value.copy(this.sunDirUniform);
      }
      this.sunLight.position
        .copy(this.sunLight.target.position)
        .addScaledVector(this.sunDirUniform, 42 * scale);
      const [sr, sg, sb] = this.gravitySandbox.getBodyColorRgb(domStar);
      this.sunLight.color.setRGB(
        clamp(sr * 0.72 + 0.32, 0.25, 1.0),
        clamp(sg * 0.72 + 0.32, 0.25, 1.0),
        clamp(sb * 0.72 + 0.32, 0.25, 1.0),
      );
      const lumScale = clamp(0.8 + Math.sqrt(Math.max(0.05, domStar.luminositySolar)) * 0.42, 0.65, 2.1);
      this.sunLight.intensity = 3.25 * lumScale;
      this.solarIntensityNode.value = this.activeSolarIntensity * lumScale;
      if (this.sunOrbMesh) {
        this.sunOrbMesh.visible = false;
      }
    } else {
      if (!this.directorPreviewPlan) {
        this.updateSunDirection();
      }
      if (this.sunOrbMesh) {
        this.sunOrbMesh.visible = true;
      }
      if (this.sunLight) {
        this.sunLight.color.setHex(0xfff1d6);
        this.sunLight.intensity = 3.25;
      }
      this.solarIntensityNode.value = this.activeSolarIntensity;
    }

    // 2. Update Fragment swarm instances
    const fragCount = Math.min(frags.length, 768);
    for (let i = 0; i < fragCount; i++) {
      const f = frags[i];
      this._v1.set(f.x, f.y, f.z);
      this._euler.set(f.ageSec * 1.4 + i, f.ageSec * 0.9, i * 0.7);
      this._q1.setFromEuler(this._euler);
      this._s1.setScalar(Math.max(0.08 * scale, f.radius));
      this._m4.compose(this._v1, this._q1, this._s1);
      this.gravityFragmentsMesh.setMatrixAt(i, this._m4);
      if (f.temperatureK > 900) {
        tmpColor.setRGB(1.0, 0.45, 0.16);
      } else if (f.composition === 'icy') {
        tmpColor.setRGB(0.62, 0.91, 1.0);
      } else if (f.composition === 'iron') {
        tmpColor.setRGB(0.74, 0.78, 0.84);
      } else {
        tmpColor.setRGB(0.8, 0.66, 0.48);
      }
      this.gravityFragmentsMesh.setColorAt(i, tmpColor);
    }
    this.gravityFragmentsMesh.count = fragCount;
    this.gravityFragmentsMesh.visible = fragCount > 0;
    if (fragCount > 0) {
      this.gravityFragmentsMesh.instanceMatrix.needsUpdate = true;
      if (this.gravityFragmentsMesh.instanceColor) {
        this.gravityFragmentsMesh.instanceColor.needsUpdate = true;
      }
    }

    const syn = this.gravitySandbox.getSynodicAnalysis();
    const showOver = bodyCount > 0 || fragCount > 0;

    // 3. Equipotential contours in synodic plane
    const wantContours = Boolean(this.config.showEquipotentials);
    this.gravityContourLines.visible = wantContours;
    if (wantContours) {
      const posAttr = this.gravityContourLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const maxSeg = Math.min(syn.contourSegments.length, Math.floor(arr.length / 6));
      let ptr = 0;
      for (let i = 0; i < maxSeg; i++) {
        const seg = syn.contourSegments[i];
        arr[ptr++] = seg.x1;
        arr[ptr++] = seg.y1;
        arr[ptr++] = seg.z1;
        arr[ptr++] = seg.x2;
        arr[ptr++] = seg.y2;
        arr[ptr++] = seg.z2;
      }
      posAttr.needsUpdate = true;
      this.gravityContourLines.geometry.setDrawRange(0, maxSeg * 2);
    }

    // 4. Roche fluid & rigid double circles (centered on active coordinate frame / TerraSphere)
    const wantRoche = (this.config.showRocheRings ?? true) && (showOver || wantContours);
    this.gravityFluidRocheLine.visible = wantRoche;
    this.gravityRigidRocheLine.visible = wantRoche;
    if (wantRoche) {
      this.writeCircleSegments(this.gravityFluidRocheLine, syn.rocheFluidPlanetR, syn.axisU, syn.axisV, 72, syn.origin);
      this.writeCircleSegments(this.gravityRigidRocheLine, syn.rocheRigidPlanetR, syn.axisU, syn.axisV, 72, syn.origin);
    }

    // 5. Lagrange points L1-L5 3D crosshair beacons
    const wantLagrange = (this.config.showLagrangePoints ?? true) && syn.lagrangePoints.length > 0;
    this.gravityLagrangeLines.visible = wantLagrange;
    if (wantLagrange) {
      const posAttr = this.gravityLagrangeLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const arm = Math.max(this.planet.baseRadius * 0.14, 1.2 * scale);
      let ptr = 0;
      let segs = 0;
      const maxSegs = Math.floor(arr.length / 6);
      for (const lp of syn.lagrangePoints) {
        if (segs + 3 > maxSegs) break;
        arr[ptr++] = lp.x - syn.axisU[0] * arm;
        arr[ptr++] = lp.y - syn.axisU[1] * arm;
        arr[ptr++] = lp.z - syn.axisU[2] * arm;
        arr[ptr++] = lp.x + syn.axisU[0] * arm;
        arr[ptr++] = lp.y + syn.axisU[1] * arm;
        arr[ptr++] = lp.z + syn.axisU[2] * arm;

        arr[ptr++] = lp.x - syn.axisV[0] * arm;
        arr[ptr++] = lp.y - syn.axisV[1] * arm;
        arr[ptr++] = lp.z - syn.axisV[2] * arm;
        arr[ptr++] = lp.x + syn.axisV[0] * arm;
        arr[ptr++] = lp.y + syn.axisV[1] * arm;
        arr[ptr++] = lp.z + syn.axisV[2] * arm;

        arr[ptr++] = lp.x - syn.axisN[0] * arm * 0.85;
        arr[ptr++] = lp.y - syn.axisN[1] * arm * 0.85;
        arr[ptr++] = lp.z - syn.axisN[2] * arm * 0.85;
        arr[ptr++] = lp.x + syn.axisN[0] * arm * 0.85;
        arr[ptr++] = lp.y + syn.axisN[1] * arm * 0.85;
        arr[ptr++] = lp.z + syn.axisN[2] * arm * 0.85;
        segs += 3;
      }
      posAttr.needsUpdate = true;
      this.gravityLagrangeLines.geometry.setDrawRange(0, segs * 2);
    }

    // 6. Luminous Camera-Facing Comet-Tail Orbit Ribbons (with smooth gradient & tail decay!)
    const wantTrails = (this.config.showOrbitTrails ?? true) && (bodyCount > 0 || this.gravitySandbox.primaryTrailCount > 1);
    this.gravityOrbitTrailsLine.visible = false; // replaced by luminous ribbon mesh
    if (this.gravityTrailRibbonMesh) {
      this.gravityTrailRibbonMesh.visible = wantTrails;
      if (wantTrails) {
        const posAttr = this.gravityTrailRibbonMesh.geometry.getAttribute('position') as THREE.BufferAttribute;
        const colAttr = this.gravityTrailRibbonMesh.geometry.getAttribute('color') as THREE.BufferAttribute;
        const uvAttr = this.gravityTrailRibbonMesh.geometry.getAttribute('uv') as THREE.BufferAttribute;
        const pArr = posAttr.array as Float32Array;
        const cArr = colAttr.array as Float32Array;
        const uArr = uvAttr.array as Float32Array;
        const maxVerts = posAttr.count;
        let vIdx = 0;

        const camPos = this._ribbonTempCam;
        if (this.camera) {
          this.camera.getWorldPosition(camPos);
        } else {
          camPos.set(0, 60, 120);
        }

        const pushRibbon = (
          trailBuf: Float32Array,
          count: number,
          cr: number,
          cg: number,
          cb: number,
          baseWidth: number,
          offsetX = 0,
          offsetY = 0,
          offsetZ = 0,
        ) => {
          if (count < 2) return;
          const denom = Math.max(1, count - 1);
          for (let k = 0; k + 1 < count; k++) {
            if (vIdx + 6 > maxVerts) break;
            const a3 = k * 3;
            const b3 = (k + 1) * 3;
            const u0 = k / denom;
            const u1 = (k + 1) / denom;
            const ax = trailBuf[a3] + offsetX;
            const ay = trailBuf[a3 + 1] + offsetY;
            const az = trailBuf[a3 + 2] + offsetZ;
            const bx = trailBuf[b3] + offsetX;
            const by = trailBuf[b3 + 1] + offsetY;
            const bz = trailBuf[b3 + 2] + offsetZ;
            const segLenSq = (bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2;
            if (segLenSq < 1e-6) continue;

            this._ribbonTempDir.set(bx - ax, by - ay, bz - az).normalize();
            this._ribbonTempVecA.set(camPos.x - ax, camPos.y - ay, camPos.z - az);
            const camDist = Math.max(4, this._ribbonTempVecA.length());
            this._ribbonTempVecA.divideScalar(camDist);
            this._ribbonTempSide.crossVectors(this._ribbonTempDir, this._ribbonTempVecA);
            if (this._ribbonTempSide.lengthSq() < 1e-6) {
              this._ribbonTempSide.set(0, 1, 0);
            } else {
              this._ribbonTempSide.normalize();
            }

            const w0 = Math.max(baseWidth, camDist * 0.0026) * (0.18 + u0 * 0.92);
            const w1 = Math.max(baseWidth, camDist * 0.0026) * (0.18 + u1 * 0.92);
            const sx = this._ribbonTempSide.x;
            const sy = this._ribbonTempSide.y;
            const sz = this._ribbonTempSide.z;

            const aL_x = ax - sx * w0, aL_y = ay - sy * w0, aL_z = az - sz * w0;
            const aR_x = ax + sx * w0, aR_y = ay + sy * w0, aR_z = az + sz * w0;
            const bL_x = bx - sx * w1, bL_y = by - sy * w1, bL_z = bz - sz * w1;
            const bR_x = bx + sx * w1, bR_y = by + sy * w1, bR_z = bz + sz * w1;

            // Boost color toward bright white near comet head
            const h0 = 0.5 + u0 * 0.5;
            const h1 = 0.5 + u1 * 0.5;
            const r0 = cr * h0 + Math.pow(u0, 4) * 0.45;
            const g0 = cg * h0 + Math.pow(u0, 4) * 0.45;
            const bl0 = cb * h0 + Math.pow(u0, 4) * 0.45;
            const r1 = cr * h1 + Math.pow(u1, 4) * 0.45;
            const g1 = cg * h1 + Math.pow(u1, 4) * 0.45;
            const bl1 = cb * h1 + Math.pow(u1, 4) * 0.45;

            const vp = vIdx * 3;
            const up = vIdx * 2;
            // Tri 1: aL, bL, aR
            pArr[vp] = aL_x; pArr[vp + 1] = aL_y; pArr[vp + 2] = aL_z;
            pArr[vp + 3] = bL_x; pArr[vp + 4] = bL_y; pArr[vp + 5] = bL_z;
            pArr[vp + 6] = aR_x; pArr[vp + 7] = aR_y; pArr[vp + 8] = aR_z;
            // Tri 2: aR, bL, bR
            pArr[vp + 9] = aR_x; pArr[vp + 10] = aR_y; pArr[vp + 11] = aR_z;
            pArr[vp + 12] = bL_x; pArr[vp + 13] = bL_y; pArr[vp + 14] = bL_z;
            pArr[vp + 15] = bR_x; pArr[vp + 16] = bR_y; pArr[vp + 17] = bR_z;

            cArr[vp] = r0; cArr[vp + 1] = g0; cArr[vp + 2] = bl0;
            cArr[vp + 3] = r1; cArr[vp + 4] = g1; cArr[vp + 5] = bl1;
            cArr[vp + 6] = r0; cArr[vp + 7] = g0; cArr[vp + 8] = bl0;
            cArr[vp + 9] = r0; cArr[vp + 10] = g0; cArr[vp + 11] = bl0;
            cArr[vp + 12] = r1; cArr[vp + 13] = g1; cArr[vp + 14] = bl1;
            cArr[vp + 15] = r1; cArr[vp + 16] = g1; cArr[vp + 17] = bl1;

            uArr[up] = u0; uArr[up + 1] = 0;
            uArr[up + 2] = u1; uArr[up + 3] = 0;
            uArr[up + 4] = u0; uArr[up + 5] = 1;
            uArr[up + 6] = u0; uArr[up + 7] = 1;
            uArr[up + 8] = u1; uArr[up + 9] = 0;
            uArr[up + 10] = u1; uArr[up + 11] = 1;

            vIdx += 6;
          }
        };

        for (let bi = 0; bi < bodyCount; bi++) {
          const b = bodies[bi];
          if (b.hideOrbit) continue;
          const [cr, cg, cb] = this.gravitySandbox.getBodyColorRgb(b);
          const isSel = this.gravitySandbox.selectedBodyId === b.id;
          const width = Math.max(0.14 * scale, b.radius * (isSel ? 0.42 : b.kind === 'comet' ? 0.55 : 0.24));
          pushRibbon(
            b.trail,
            b.trailCount,
            clamp(cr * 0.8 + 0.15, 0.15, 1.2),
            clamp(cg * 0.8 + 0.2, 0.2, 1.2),
            clamp(cb * 0.8 + 0.25, 0.25, 1.3),
            width,
          );
        }

        // Also render TerraSphere's own luminous orbit trail when unlocked!
        if (!this.gravitySandbox.primaryOriginLocked && this.gravitySandbox.primaryTrailCount > 1) {
          pushRibbon(
            this.gravitySandbox.primaryTrail,
            this.gravitySandbox.primaryTrailCount,
            0.08,
            0.88,
            0.96,
            Math.max(0.32 * scale, this.planet.baseRadius * 0.08),
            -this.gravitySandbox.primaryPos[0],
            -this.gravitySandbox.primaryPos[1],
            -this.gravitySandbox.primaryPos[2],
          );
        }

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        uvAttr.needsUpdate = true;
        this.gravityTrailRibbonMesh.geometry.setDrawRange(0, vIdx);
      }
    }

    // 6b. Dashed Colored Keplerian Projected Orbits (body-tinted + selected glow + escape amber/rose)
    const wantKepler = (this.config.showKeplerOrbits ?? true) && bodyCount > 0;
    this.gravityKeplerOrbitLines.visible = wantKepler;
    if (wantKepler) {
      const segsPerOrbit = 64;
      const posAttr = this.gravityKeplerOrbitLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = this.gravityKeplerOrbitLines.geometry.getAttribute('color') as THREE.BufferAttribute;
      const pArr = posAttr.array as Float32Array;
      const cArr = colAttr.array as Float32Array;
      const maxSegs = Math.floor(pArr.length / 6);
      let ptr = 0;
      let segCount = 0;
      const selId = this.gravitySandbox.selectedBodyId;

      for (let bi = 0; bi < bodyCount; bi++) {
        const b = bodies[bi];
        if (b.hideOrbit || b.kind === 'repulsor') continue;
        if (b.orbitalEnergy >= -1e-6 || !Number.isFinite(b.semiMajorAxis)) continue;
        if (b.eccentricity >= 0.98 || b.semiMajorAxis <= 1e-3) continue;
        if (segCount + Math.floor(segsPerOrbit / 2) > maxSegs) break;

        const parent = b.orbitalParentId
          ? bodies.find((p) => p.id === b.orbitalParentId) ?? null
          : null;
        const cx = parent ? parent.x : 0;
        const cy = parent ? parent.y : 0;
        const cz = parent ? parent.z : 0;
        const rx = b.x - cx, ry = b.y - cy, rz = b.z - cz;
        const r = Math.hypot(rx, ry, rz);
        if (r < 1e-4) continue;
        const vx = parent ? b.vx - parent.vx : b.vx;
        const vy = parent ? b.vy - parent.vy : b.vy;
        const vz = parent ? b.vz - parent.vz : b.vz;
        const effMu = parent ? parent.mu + Math.max(0, b.mu) : this.gravitySandbox.getPlanetMu() + (b.kind === 'star' ? b.mu : 0);
        if (effMu <= 1e-6) continue;
        const hx = ry * vz - rz * vy, hy = rz * vx - rx * vz, hz = rx * vy - ry * vx;
        const hLen = Math.hypot(hx, hy, hz);
        if (hLen < 1e-5) continue;
        const vxhX = vy * hz - vz * hy, vxhY = vz * hx - vx * hz, vxhZ = vx * hy - vy * hx;
        const ex = vxhX / effMu - rx / r, ey = vxhY / effMu - ry / r, ez = vxhZ / effMu - rz / r;
        const eLen = Math.hypot(ex, ey, ez);
        const hnx = hx / hLen, hny = hy / hLen, hnz = hz / hLen;
        const px = eLen > 1e-4 ? ex / eLen : rx / r;
        const py = eLen > 1e-4 ? ey / eLen : ry / r;
        const pz = eLen > 1e-4 ? ez / eLen : rz / r;
        let qx = hny * pz - hnz * py, qy = hnz * px - hnx * pz, qz = hnx * py - hny * px;
        const qLen = Math.hypot(qx, qy, qz) || 1;
        qx /= qLen; qy /= qLen; qz /= qLen;

        const a = b.semiMajorAxis;
        const e = clamp(b.eccentricity, 0, 0.96);
        const pSemi = a * (1 - e * e);
        const [br, bg, bb] = this.gravitySandbox.getBodyColorRgb(b);
        const isSel = b.id === selId;
        const highEcc = e > 0.65;
        const tr = highEcc ? 0.98 : isSel ? 0.22 : clamp(br * 0.55 + 0.18, 0.15, 0.95);
        const tg = highEcc ? 0.64 : isSel ? 0.92 : clamp(bg * 0.6 + 0.28, 0.28, 0.98);
        const tb = highEcc ? 0.18 : isSel ? 1.0 : clamp(bb * 0.6 + 0.42, 0.42, 1.0);

        let prevX = 0, prevY = 0, prevZ = 0;
        for (let k = 0; k <= segsPerOrbit; k++) {
          const nu = (k / segsPerOrbit) * Math.PI * 2;
          const rad = pSemi / (1 + e * Math.cos(nu));
          const u = rad * Math.cos(nu);
          const v = rad * Math.sin(nu);
          const wx = cx + px * u + qx * v;
          const wy = cy + py * u + qy * v;
          const wz = cz + pz * u + qz * v;
          // Crisp dashed pattern (every odd segment or solid when selected!)
          if (k > 0 && (isSel || k % 2 === 1)) {
            const fade = 0.45 + 0.55 * Math.cos(nu * 0.5) ** 2;
            pArr[ptr] = prevX; pArr[ptr + 1] = prevY; pArr[ptr + 2] = prevZ;
            pArr[ptr + 3] = wx; pArr[ptr + 4] = wy; pArr[ptr + 5] = wz;
            cArr[ptr] = tr * fade; cArr[ptr + 1] = tg * fade; cArr[ptr + 2] = tb * fade;
            cArr[ptr + 3] = tr * fade; cArr[ptr + 4] = tg * fade; cArr[ptr + 5] = tb * fade;
            ptr += 6;
            segCount++;
          }
          prevX = wx; prevY = wy; prevZ = wz;
        }
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      this.gravityKeplerOrbitLines.geometry.setDrawRange(0, segCount * 2);
    }

    // 6c. Periapsis (Pe) & Apoapsis (Ap) 3D Diamond Beacons
    const wantApsides = (this.config.showOrbitApsides ?? true) && bodyCount > 0;
    if (this.gravityApsisLines) {
      this.gravityApsisLines.visible = wantApsides;
      if (wantApsides) {
        const markers = this.gravitySandbox.computeOrbitApsides();
        const posAttr = this.gravityApsisLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        const colAttr = this.gravityApsisLines.geometry.getAttribute('color') as THREE.BufferAttribute;
        const pArr = posAttr.array as Float32Array;
        const cArr = colAttr.array as Float32Array;
        const maxSegs = Math.floor(pArr.length / 6);
        let ptr = 0;
        let segs = 0;
        const pushDiamond = (
          mx: number, my: number, mz: number,
          sz: number,
          r: number, g: number, b: number,
        ) => {
          if (segs + 6 > maxSegs) return;
          const pts: ReadonlyArray<[number, number, number, number, number, number]> = [
            [mx - sz, my, mz, mx, my + sz, mz],
            [mx, my + sz, mz, mx + sz, my, mz],
            [mx + sz, my, mz, mx, my - sz, mz],
            [mx, my - sz, mz, mx - sz, my, mz],
            [mx, my, mz - sz, mx, my + sz, mz],
            [mx, my, mz + sz, mx, my - sz, mz],
          ];
          for (const [ax, ay, az, bx, by, bz] of pts) {
            pArr[ptr] = ax; pArr[ptr + 1] = ay; pArr[ptr + 2] = az;
            pArr[ptr + 3] = bx; pArr[ptr + 4] = by; pArr[ptr + 5] = bz;
            cArr[ptr] = r; cArr[ptr + 1] = g; cArr[ptr + 2] = b;
            cArr[ptr + 3] = r; cArr[ptr + 4] = g; cArr[ptr + 5] = b;
            ptr += 6;
            segs++;
          }
        };
        const selId = this.gravitySandbox.selectedBodyId;
        for (const m of markers) {
          if (m.eccentricity < 0.06 && m.bodyId !== selId) continue;
          const sz = Math.max(this.planet.baseRadius * (m.bodyId === selId ? 0.34 : 0.2), 1.4 * scale);
          // Periapsis = crisp cyan-emerald diamond
          pushDiamond(m.periapsisPos[0], m.periapsisPos[1], m.periapsisPos[2], sz, 0.1, 0.96, 0.78);
          // Apoapsis = crisp amber diamond
          if (m.apoapsisPos) {
            pushDiamond(m.apoapsisPos[0], m.apoapsisPos[1], m.apoapsisPos[2], sz, 0.98, 0.65, 0.14);
          }
        }
        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        this.gravityApsisLines.geometry.setDrawRange(0, segs * 2);
      }
    }

    // 6d. World Origin Anchor Ring (shows inertial origin when TerraSphere moves freely, or locks at 0,0,0)
    if (this.gravityOriginAnchorLine) {
      const showAnchor = bodyCount > 0 || !this.gravitySandbox.primaryOriginLocked;
      this.gravityOriginAnchorLine.visible = showAnchor;
      if (showAnchor) {
        const ox = this.gravitySandbox.primaryOriginLocked ? 0 : -this.gravitySandbox.primaryPos[0];
        const oy = this.gravitySandbox.primaryOriginLocked ? 0 : -this.gravitySandbox.primaryPos[1];
        const oz = this.gravitySandbox.primaryOriginLocked ? 0 : -this.gravitySandbox.primaryPos[2];
        const anchorMat = this.gravityOriginAnchorLine.material as THREE.LineBasicNodeMaterial;
        anchorMat.colorNode = color(this.gravitySandbox.primaryOriginLocked ? 0x10b981 : 0xf59e0b);
        this.writeCircleSegments(
          this.gravityOriginAnchorLine,
          this.planet.baseRadius * 1.45,
          [1, 0, 0],
          [0, 0, 1],
          48,
          [ox, oy, oz],
        );
      }
    }

    // 6e. Sync interactive snapshot ghost preview sphere / handle ring / velocity arrow
    this.syncCosmosGhostVisuals();

    // 7. E <-> L Boundary transfer pulse rings & explosion shockwaves
    const evs = this.gravitySandbox.recentEvents;
    this.gravityELPulseLines.visible = evs.length > 0;
    if (evs.length > 0) {
      const posAttr = this.gravityELPulseLines.geometry.getAttribute('position') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const maxSegs = Math.floor(arr.length / 6);
      let ptr = 0;
      let segs = 0;
      let newestSeen = this.lastGravityEventIdSeen;
      for (let ei = 0; ei < Math.min(evs.length, 6); ei++) {
        const ev = evs[ei];
        if (ev.id > this.lastGravityEventIdSeen) {
          newestSeen = Math.max(newestSeen, ev.id);
          if ((ev.kind === 'giant_collision' || ev.kind === 'stellar_evolution') && ev.ageSec < 0.25) {
            this.spawnShockwave(ev.x, ev.y, ev.z, 0, 1, 0, this.planet.baseRadius * 0.85, true, false);
            this.sound.playExplosion(true);
          }
        }
        if (ev.ageSec > 5.0) continue;
        const pulseR = this.planet.baseRadius * (0.12 + ev.ageSec * 0.16);
        const oct = 8;
        if (segs + oct > maxSegs) break;
        for (let k = 0; k < oct; k++) {
          const a0 = (k / oct) * Math.PI * 2;
          const a1 = ((k + 1) / oct) * Math.PI * 2;
          arr[ptr++] = ev.x + Math.cos(a0) * pulseR;
          arr[ptr++] = ev.y;
          arr[ptr++] = ev.z + Math.sin(a0) * pulseR;
          arr[ptr++] = ev.x + Math.cos(a1) * pulseR;
          arr[ptr++] = ev.y;
          arr[ptr++] = ev.z + Math.sin(a1) * pulseR;
          segs++;
        }
      }
      this.lastGravityEventIdSeen = newestSeen;
      posAttr.needsUpdate = true;
      this.gravityELPulseLines.geometry.setDrawRange(0, segs * 2);
    }

    // 8. Aim preview visibility
    if (!this.hasGravityAimPreview) {
      this.gravityAimLine.visible = false;
    }

    // 9. Locked Celestial Coordinate Frame Triad & Reference Circle
    const frameBasis = this.gravitySandbox.getLockedFrameBasis();
    if (this.config.lockedFrameBodyId !== frameBasis.bodyId) {
      this.config.lockedFrameBodyId = frameBasis.bodyId;
    }
    const wantFrameAxes =
      (this.config.showFrameAxes ?? true) && (frameBasis.bodyId !== null || bodyCount > 0);
    if (this.gravityFrameTriadLines && this.gravityFrameRefCircle) {
      this.gravityFrameTriadLines.visible = wantFrameAxes;
      this.gravityFrameRefCircle.visible = wantFrameAxes && frameBasis.bodyId !== null;
      if (wantFrameAxes) {
        const lockBody = frameBasis.bodyId
          ? bodies.find((b) => b.id === frameBasis.bodyId)
          : undefined;
        const arm = lockBody
          ? Math.max(lockBody.radius * 3.4, this.planet.baseRadius * 1.15)
          : this.planet.baseRadius * 2.15;
        const [ox, oy, oz] = frameBasis.origin;
        const [ux, uy, uz] = frameBasis.axisU;
        const [nx, ny, nz] = frameBasis.axisN;
        const [vx, vy, vz] = frameBasis.axisV;

        const posAttr = this.gravityFrameTriadLines.geometry.getAttribute('position') as THREE.BufferAttribute;
        const colAttr = this.gravityFrameTriadLines.geometry.getAttribute('color') as THREE.BufferAttribute;
        const pArr = posAttr.array as Float32Array;
        const cArr = colAttr.array as Float32Array;
        let ptr = 0;
        let segs = 0;
        const pushSeg = (
          ax: number, ay: number, az: number,
          bx: number, by: number, bz: number,
          r: number, g: number, bCol: number,
        ) => {
          pArr[ptr] = ax; pArr[ptr + 1] = ay; pArr[ptr + 2] = az;
          pArr[ptr + 3] = bx; pArr[ptr + 4] = by; pArr[ptr + 5] = bz;
          cArr[ptr] = r; cArr[ptr + 1] = g; cArr[ptr + 2] = bCol;
          cArr[ptr + 3] = r; cArr[ptr + 4] = g; cArr[ptr + 5] = bCol;
          ptr += 6;
          segs++;
        };

        // X/U axis (crimson/rose), Y/N axis (emerald), Z/V axis (cyan)
        pushSeg(ox - ux * arm * 0.45, oy - uy * arm * 0.45, oz - uz * arm * 0.45, ox + ux * arm, oy + uy * arm, oz + uz * arm, 0.96, 0.35, 0.46);
        pushSeg(ox - nx * arm * 0.45, oy - ny * arm * 0.45, oz - nz * arm * 0.45, ox + nx * arm, oy + ny * arm, oz + nz * arm, 0.2, 0.88, 0.56);
        pushSeg(ox - vx * arm * 0.45, oy - vy * arm * 0.45, oz - vz * arm * 0.45, ox + vx * arm, oy + vy * arm, oz + vz * arm, 0.18, 0.84, 0.98);

        // Positive direction chevrons at axis tips
        const tip = arm * 0.14;
        pushSeg(ox + ux * arm, oy + uy * arm, oz + uz * arm, ox + ux * (arm - tip) + vx * tip * 0.5, oy + uy * (arm - tip) + vy * tip * 0.5, oz + uz * (arm - tip) + vz * tip * 0.5, 0.96, 0.35, 0.46);
        pushSeg(ox + ux * arm, oy + uy * arm, oz + uz * arm, ox + ux * (arm - tip) - vx * tip * 0.5, oy + uy * (arm - tip) - vy * tip * 0.5, oz + uz * (arm - tip) - vz * tip * 0.5, 0.96, 0.35, 0.46);
        pushSeg(ox + nx * arm, oy + ny * arm, oz + nz * arm, ox + nx * (arm - tip) + ux * tip * 0.5, oy + ny * (arm - tip) + uy * tip * 0.5, oz + nz * (arm - tip) + uz * tip * 0.5, 0.2, 0.88, 0.56);
        pushSeg(ox + nx * arm, oy + ny * arm, oz + nz * arm, ox + nx * (arm - tip) - ux * tip * 0.5, oy + ny * (arm - tip) - uy * tip * 0.5, oz + nz * (arm - tip) - uz * tip * 0.5, 0.2, 0.88, 0.56);
        pushSeg(ox + vx * arm, oy + vy * arm, oz + vz * arm, ox + vx * (arm - tip) + ux * tip * 0.5, oy + vy * (arm - tip) + uy * tip * 0.5, oz + vz * (arm - tip) + uz * tip * 0.5, 0.18, 0.84, 0.98);
        pushSeg(ox + vx * arm, oy + vy * arm, oz + vz * arm, ox + vx * (arm - tip) - ux * tip * 0.5, oy + vy * (arm - tip) - uy * tip * 0.5, oz + vz * (arm - tip) - uz * tip * 0.5, 0.18, 0.84, 0.98);

        posAttr.needsUpdate = true;
        colAttr.needsUpdate = true;
        this.gravityFrameTriadLines.geometry.setDrawRange(0, segs * 2);

        if (frameBasis.bodyId !== null) {
          this.writeCircleSegments(
            this.gravityFrameRefCircle,
            arm * 0.78,
            frameBasis.axisU,
            frameBasis.axisV,
            64,
            frameBasis.origin,
          );
        }
      }
    }
  }

  private applyGravityEulerianTransfers(
    impacts: ReadonlyArray<EulerianImpactOp>,
    ablations: ReadonlyArray<EulerianAblationOp>,
    needsMassRefresh: boolean,
  ): void {
    const scale = this.getPlanetScale();
    const grid = this.metabolism.grid;
    const S = grid.hypergraph.numSpecies;

    // 1. Aerothermal ablation return (L -> E strictly conserved vapor & enthalpy)
    for (let i = 0; i < ablations.length; i++) {
      const ab = ablations[i];
      const part = this.crossScaleCoupler.transferImpactAndAblation({
        simTimeSec: this.simTimeSec,
        bodyMassKg: Math.max(0, ab.massKg),
        volatileFraction: ab.waterFraction,
        impactSpeedMs: 1200,
        isAblationOnly: true,
        causeEventId: this.lastCosmosCauseId,
        note: '气动消融挥发分入大气',
      });
      if (part.vaporMassKg > 0) {
        const abEv = this.systemScience.recordEvent({
          simTimeSec: this.simTimeSec,
          ageGa: this.lifecycleState.ageGa,
          domain: 'atmosphere',
          severity: 'info',
          code: ScienceEventCode.ATMOS_INJECTION,
          label: `气动消融注入 (${(part.vaporMassKg / 1e15).toFixed(2)} Pg)`,
          causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
          magnitude: part.vaporMassKg / 1e15,
        });
        this.lastAtmosCauseId = abEv.id;
      }
      const [ix, iy, iz] = grid.worldToCell(ab.x, ab.y, ab.z);
      const cellIdx = grid.cellIndex(ix, iy, iz);
      if (grid.activeMask[cellIdx] !== 0) {
        const molarBoost = clamp((ab.massKg / 1e18) * 1.6, 0.02, 2.5);
        if (S > 0) {
          grid.speciesConc[cellIdx * S] += molarBoost * Math.max(0.25, ab.waterFraction);
        }
        grid.temperatureK[cellIdx] = clamp(grid.temperatureK[cellIdx] + molarBoost * 32, 40, 4500);
        grid.internalEnergy[cellIdx] += molarBoost * 45000;
        grid.revision++;
      }
    }

    // 2. Surface impacts & low-speed accretion settling (L -> E VoxelPlanet + Thermal + SPH + FVM)
    let impactedAny = false;
    let totalImpactMassKg = 0;
    for (let i = 0; i < impacts.length; i++) {
      const imp = impacts[i];
      impactedAny = true;
      totalImpactMassKg += Math.max(0, imp.massKg ?? 0);
      const effRad = Math.max(this.planet.nativeVoxelSize * 1.2, imp.radius * 1.35);

      if (imp.isLowSpeedSettling) {
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(
            imp.x,
            imp.y,
            imp.z,
            'build',
            effRad,
            1.45,
            imp.materialId,
            { rimMaterial: imp.materialId },
          );
        });
        this.addThermalHotspot(imp.x, imp.y, imp.z, effRad * 1.8, 180, 35);
      } else {
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(
            imp.x,
            imp.y,
            imp.z,
            'crater',
            effRad * 1.25,
            clamp(1.6 + imp.impactSpeed * 0.14, 1.4, 3.8),
            imp.materialId,
            { rimMaterial: MaterialId.Basalt },
          );
        });
        this.addThermalHotspot(
          imp.x,
          imp.y,
          imp.z,
          effRad * 2.4,
          clamp(420 + imp.impactSpeed * 28, 350, 2200),
          75,
        );
        this.spawnShockwave(imp.x, imp.y, imp.z, imp.nx, imp.ny, imp.nz, effRad * 2.6, true, false);
        this.spawnDebrisBurst(imp.x, imp.y, imp.z, imp.nx, imp.ny, imp.nz, 14);
        if (this.isGpuMultiphaseFluidActive() && this.gpuMultiphaseFluid) {
          this.gpuMultiphaseFluid.applyRadialImpulse(
            imp.x,
            imp.y,
            imp.z,
            effRad * 2.2,
            1.5 * Math.sqrt(scale),
            8.5 * Math.sqrt(scale),
          );
          if (imp.volatileFraction > 0.25) {
            this.gpuMultiphaseFluid.emitBurst(
              imp.x,
              imp.y,
              imp.z,
              imp.nx,
              imp.ny,
              imp.nz,
              FluidPhase.Water,
              12,
              effRad * 0.5,
              3.5 * Math.sqrt(scale),
              335,
            );
          }
        } else {
          this.fluid.applyRadialImpulse(
            imp.x,
            imp.y,
            imp.z,
            effRad * 2.2,
            1.5 * Math.sqrt(scale),
            8.5 * Math.sqrt(scale),
          );
          if (imp.volatileFraction > 0.25) {
            this.fluid.emitStream(
              imp.x,
              imp.y,
              imp.z,
              imp.nx,
              imp.ny,
              imp.nz,
              8,
              effRad * 0.5,
              scale,
            );
          }
          this.waterMeshDirty = true;
        }
        this.sound.playExplosion(false);
      }

      // Inject impact volatiles into FVM grid
      const [ix, iy, iz] = grid.worldToCell(imp.x, imp.y, imp.z);
      const cellIdx = grid.cellIndex(ix, iy, iz);
      if (grid.activeMask[cellIdx] !== 0) {
        const molar = clamp((imp.massKg / 1e19) * 2.0, 0.08, 4.5);
        if (S > 0) {
          grid.speciesConc[cellIdx * S] += molar * Math.max(0.15, imp.volatileFraction);
        }
        grid.temperatureK[cellIdx] = clamp(grid.temperatureK[cellIdx] + (imp.isLowSpeedSettling ? 45 : 320), 40, 4500);
        grid.internalEnergy[cellIdx] += molar * (imp.isLowSpeedSettling ? 25000 : 180000);
        grid.revision++;
      }

      if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
        this.gpuVoxelPipeline.syncLocalRegionFromPlanet(this.planet, imp.x, imp.y, imp.z, effRad * 1.6);
      }
      this.metabolism.syncLocalTerrainPorosity(imp.x, imp.y, imp.z, effRad * 1.3, this.planet);
    }

    if (impactedAny || needsMassRefresh) {
      if (impactedAny) {
        let totalVaporInjectedKg = 0;
        let totalLiquidInjectedKg = 0;
        let avgSpeed = 0;
        for (let i = 0; i < impacts.length; i++) {
          const imp = impacts[i];
          avgSpeed += Math.max(0, imp.impactSpeed ?? 0);
          const part = this.crossScaleCoupler.transferImpactAndAblation({
            simTimeSec: this.simTimeSec,
            bodyMassKg: Math.max(0, imp.massKg ?? 0),
            volatileFraction: imp.volatileFraction,
            impactSpeedMs: Math.max(0, imp.impactSpeed ?? 0) * 120,
            causeEventId: this.lastCosmosCauseId,
            note: imp.isLowSpeedSettling ? '低速吸积并入壳层' : '高速撞击分流对账',
          });
          totalVaporInjectedKg += part.vaporMassKg;
          totalLiquidInjectedKg += part.liquidMassKg;
        }
        this.lastTerrainDeltaMassKg += totalImpactMassKg;
        const colEv = this.systemScience.recordEvent({
          simTimeSec: this.simTimeSec,
          ageGa: this.lifecycleState.ageGa,
          domain: 'terrain',
          severity: impacts.length >= 3 ? 'critical' : 'phase',
          code: ScienceEventCode.BODY_COLLISION,
          label: `地表撞击/吸积事件 (×${impacts.length})`,
          causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
          magnitude: impacts.length,
          metrics: {
            impactCount: impacts.length,
            totalImpactMassKg,
            avgSpeed: impacts.length > 0 ? avgSpeed / impacts.length : 0,
          },
        });
        this.lastVolcanoCauseId = colEv.id;
        if (totalVaporInjectedKg > 0 || totalLiquidInjectedKg > 0) {
          const atEv = this.systemScience.recordEvent({
            simTimeSec: this.simTimeSec,
            ageGa: this.lifecycleState.ageGa,
            domain: 'atmosphere',
            severity: 'phase',
            code: ScienceEventCode.ATMOS_INJECTION,
            label: `撞击挥发分入库 (${((totalVaporInjectedKg + totalLiquidInjectedKg) / 1e15).toFixed(2)} Pg)`,
            causeIds: [colEv.id],
            magnitude: (totalVaporInjectedKg + totalLiquidInjectedKg) / 1e15,
            metrics: { vaporMassKg: totalVaporInjectedKg, liquidMassKg: totalLiquidInjectedKg },
          });
          this.lastAtmosCauseId = atEv.id;
        }
      }
      this.terrainMeshForceDirty = true;
      this.updateChunksWithLod(36);
      this.gravityMassGridDirty = true;
    }
  }

  private isGravityLaunchBehavior(bhv: ToolBehavior): boolean {
    return (
      bhv === 'launchMoon' ||
      bhv === 'launchComet' ||
      bhv === 'launchPlanet' ||
      bhv === 'launchStar' ||
      bhv === 'accretionSwarm' ||
      bhv === 'repulsorWell'
    );
  }

  private resolveOrbitalLaunchTarget(
    bhv: ToolBehavior,
  ): { pos: [number, number, number]; vel: [number, number, number]; comp: BodyComposition } | null {
    if (!this.camera) return null;
    const R0 = this.planet.baseRadius;
    const syn = this.gravitySandbox.getSynodicAnalysis();
    const nx = syn.axisN[0];
    const ny = syn.axisN[1];
    const nz = syn.axisN[2];

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const ro = this.raycaster.ray.origin;
    const rd = this.raycaster.ray.direction;
    const denom = rd.x * nx + rd.y * ny + rd.z * nz;

    let px = 0;
    let py = 0;
    let pz = 0;
    let resolved = false;

    if (Math.abs(denom) > 1e-4) {
      const t = -(ro.x * nx + ro.y * ny + ro.z * nz) / denom;
      if (t > 0) {
        const hx = ro.x + rd.x * t;
        const hy = ro.y + rd.y * t;
        const hz = ro.z + rd.z * t;
        const r = Math.hypot(hx, hy, hz);
        if (r >= R0 * 1.18 && r <= R0 * 85) {
          px = hx;
          py = hy;
          pz = hz;
          resolved = true;
        }
      }
    }

    if (!resolved) {
      const hit = this.raycastFromPointer(false);
      if (hit.hit) {
        const altMult = bhv === 'launchStar' ? 28.0 : bhv === 'launchPlanet' ? 12.0 : bhv === 'launchComet' ? 3.1 : 2.55;
        const len = Math.hypot(hit.x, hit.y, hit.z) || 1;
        px = (hit.x / len) * R0 * altMult;
        py = (hit.y / len) * R0 * altMult;
        pz = (hit.z / len) * R0 * altMult;
        resolved = true;
      }
    }

    if (!resolved) return null;

    // Select dominant orbital parent (star if outside TerraSphere Hill sphere, else TerraSphere)
    const parentInfo =
      bhv === 'launchStar'
        ? null
        : this.gravitySandbox.getDominantAttractorForPoint(px, py, pz);
    const parent = parentInfo?.parentBody ?? null;
    const cx = parent ? parent.x : 0;
    const cy = parent ? parent.y : 0;
    const cz = parent ? parent.z : 0;
    const cvx = parent ? parent.vx : 0;
    const cvy = parent ? parent.vy : 0;
    const cvz = parent ? parent.vz : 0;
    const parentMu = parent ? parent.mu : this.gravitySandbox.getPlanetMu();

    const dx = px - cx;
    const dy = py - cy;
    const dz = pz - cz;
    const r = Math.max(R0 * 1.18, Math.hypot(dx, dy, dz));
    const rx = dx / r;
    const ry = dy / r;
    const rz = dz / r;

    // Prograde tangent: normal x radial
    let tx = ny * rz - nz * ry;
    let ty = nz * rx - nx * rz;
    let tz = nx * ry - ny * rx;
    let tLen = Math.hypot(tx, ty, tz);
    if (tLen < 1e-4) {
      tx = -rz;
      ty = 0;
      tz = rx;
      tLen = Math.hypot(tx, ty, tz) || 1;
    }
    tx /= tLen;
    ty /= tLen;
    tz /= tLen;

    const spdMult = clamp(this.config.gravityLaunchSpeedMult ?? 1.0, 0.1, 2.2);
    const vCirc = computeCircularSpeed(parentMu, r) * spdMult;
    const comp: BodyComposition =
      bhv === 'launchComet'
        ? 'icy'
        : bhv === 'launchStar'
          ? 'plasma'
          : bhv === 'repulsorWell'
            ? 'exotic'
            : this.config.gravityLaunchComposition ?? 'silicate';

    if (bhv === 'launchComet') {
      return {
        pos: [px, py, pz],
        vel: [
          cvx + (tx * 0.84 - rx * 0.36) * vCirc * 0.88,
          cvy + (ty * 0.84 - ry * 0.36) * vCirc * 0.88,
          cvz + (tz * 0.84 - rz * 0.36) * vCirc * 0.88,
        ],
        comp,
      };
    }

    return {
      pos: [px, py, pz],
      vel: [cvx + tx * vCirc, cvy + ty * vCirc, cvz + tz * vCirc],
      comp,
    };
  }

  private performGravityToolLaunch(bhv: ToolBehavior): boolean {
    const tgt = this.resolveOrbitalLaunchTarget(bhv);
    if (!tgt) return false;
    const R0 = this.planet.baseRadius;
    const [x, y, z] = tgt.pos;
    const [vx, vy, vz] = tgt.vel;

    if (bhv === 'launchMoon') {
      this.gravitySandbox.launchBody({
        kind: 'moon',
        composition: tgt.comp,
        x,
        y,
        z,
        vx,
        vy,
        vz,
        radius: R0 * clamp(this.config.brushRadius * 0.08, 0.08, 0.28),
      });
      this.sound.playBuild();
    } else if (bhv === 'launchPlanet') {
      this.gravitySandbox.launchBody({
        kind: 'planet',
        planetType: this.config.gravityLaunchPlanetType ?? 'rocky',
        hasRing: this.config.gravityLaunchHasRing,
        x,
        y,
        z,
        vx,
        vy,
        vz,
      });
      this.sound.playBuild();
    } else if (bhv === 'launchStar') {
      this.gravitySandbox.launchBody({
        kind: 'star',
        spectralClass: this.config.gravityLaunchSpectral ?? 'G',
        x,
        y,
        z,
        vx,
        vy,
        vz,
      });
      this.sound.playLightning();
    } else if (bhv === 'launchComet') {
      this.gravitySandbox.launchBody({
        kind: 'comet',
        composition: 'icy',
        x,
        y,
        z,
        vx,
        vy,
        vz,
        radius: R0 * clamp(this.config.brushRadius * 0.06, 0.06, 0.2),
      });
      this.sound.playVortex();
    } else if (bhv === 'accretionSwarm') {
      const spdMult = clamp(this.config.gravityLaunchSpeedMult ?? 1.0, 0.1, 2.2);
      this.gravitySandbox.spawnAccretionSwarm(
        x,
        y,
        z,
        36,
        R0 * 0.32,
        tgt.comp,
        spdMult,
      );
      this.sound.playBuild();
    } else if (bhv === 'repulsorWell') {
      this.gravitySandbox.launchBody({
        kind: 'repulsor',
        composition: 'exotic',
        x,
        y,
        z,
        vx: vx * 0.45,
        vy: vy * 0.45,
        vz: vz * 0.45,
        radius: R0 * 0.12,
        massScale: 1.5,
      });
      this.sound.playLightning();
    }
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    return true;
  }

  public getGravitySnapshot(): GravitySandboxSnapshot {
    return this.gravitySandbox.getSnapshot();
  }

  public loadGravityScenario(scenario: GravityScenarioId): void {
    this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
    this.gravitySandbox.loadScenario(scenario);
    const scEv = this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'phase',
      code: ScienceEventCode.SCENE_LOAD,
      label: `加载星系预设: ${scenario}`,
      magnitude: this.gravitySandbox.bodies.length,
      metrics: { bodies: this.gravitySandbox.bodies.length },
    });
    this.lastCosmosCauseId = scEv.id;
    this.config.gravityFocusBodyId = null;
    this.config.lockedFrameBodyId = null;
    this.prevCorotFrameId = null;
    // Automatically zoom orbit vista to frame star-system scale presets nicely
    if (scenario === 'solar_system' || scenario === 'binary_stars' || scenario === 'stellar_endgame') {
      const maxR = Math.max(this.planet.baseRadius * 12, ...this.gravitySandbox.bodies.map((b) => Math.hypot(b.x, b.y, b.z)));
      if (this.config.cameraMode === 'orbit') {
        this.orbitDistance = Math.max(this.orbitDistance, maxR * 1.45);
      }
    } else if (scenario === 'planetary_collision') {
      if (this.config.cameraMode === 'orbit') {
        this.orbitDistance = Math.max(this.orbitDistance, this.planet.baseRadius * 28);
      }
    }
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public launchGravityBody(opts: LaunchBodyOptions): void {
    this.gravitySandbox.launchBody(opts);
    const ev = this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'info',
      code: ScienceEventCode.BODY_LAUNCH,
      label: `发射天体: ${opts.name ?? opts.kind}`,
      causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
      magnitude: opts.massScale ?? 1,
      metrics: { radius: opts.radius ?? 1, massScale: opts.massScale ?? 1 },
    });
    this.lastCosmosCauseId = ev.id;
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public spawnGravityAccretionSwarm(
    x: number,
    y: number,
    z: number,
    count = 36,
    spreadRadius?: number,
    composition: BodyComposition = 'silicate',
    orbitalBoost = 1.0,
  ): void {
    this.gravitySandbox.spawnAccretionSwarm(
      x,
      y,
      z,
      count,
      spreadRadius,
      composition,
      orbitalBoost,
    );
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public clearGravitySandbox(): void {
    this.gravitySandbox.clear();
    this.config.gravityFocusBodyId = null;
    this.config.lockedFrameBodyId = null;
    this.prevCorotFrameId = null;
    this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'user',
      severity: 'info',
      code: ScienceEventCode.USER_ACTION,
      label: '清空宇宙沙盒',
    });
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public removeGravityBody(id: string): void {
    const existing = this.gravitySandbox.bodies.find((b) => b.id === id);
    this.gravitySandbox.removeBody(id);
    this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'info',
      code: ScienceEventCode.BODY_REMOVE,
      label: `移除天体: ${existing?.name ?? id}`,
    });
    if (this.config.gravityFocusBodyId === id) {
      this.config.gravityFocusBodyId = null;
    }
    if (this.config.lockedFrameBodyId === id) {
      this.config.lockedFrameBodyId = null;
      this.prevCorotFrameId = null;
    }
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public circularizeGravityBody(id: string): void {
    this.gravitySandbox.circularizeBody(id);
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public evolveGravityBody(id: string): void {
    const evolved = this.gravitySandbox.evolveBodyById(id);
    if (evolved) {
      const b = this.gravitySandbox.bodies.find((x) => x.id === id);
      if (b && b.kind === 'star') {
        this.spawnShockwave(b.x, b.y, b.z, 0, 1, 0, Math.max(b.radius * 3.5, this.planet.baseRadius), true, false);
        this.sound.playExplosion(true);
      }
      this.syncGravitySandboxVisuals();
      this.refreshGravityVisualizer();
      this.telemetryTimer = 1;
      this.emitTelemetrySnapshot();
    }
  }

  public lockGravityFrame(bodyId: string | null, corotating?: boolean): void {
    const basis = this.gravitySandbox.setCoordinateFrameLock(bodyId, corotating);
    this.config.lockedFrameBodyId = basis.bodyId;
    this.config.frameLockCorotating = basis.corotating;
    this.prevCorotFrameId = basis.bodyId && basis.corotating ? basis.bodyId : null;
    this.prevCorotAxisAngle = Math.atan2(basis.axisU[2], basis.axisU[0]);
    if (basis.bodyId !== null) {
      const body = this.gravitySandbox.bodies.find((b) => b.id === basis.bodyId);
      if (this.config.cameraMode !== 'orbit') {
        this.config.cameraMode = 'orbit';
      }
      if (body) {
        this.gravitySandbox.selectedBodyId = basis.bodyId;
        const preferredMin = Math.max(body.radius * 4.5, this.planet.baseRadius * 1.9);
        const preferredMax = Math.max(body.radius * 18, this.planet.baseRadius * 8.5);
        this.orbitDistance = clamp(this.orbitDistance, preferredMin, preferredMax);
      } else {
        this.orbitDistance = clamp(this.orbitDistance, this.planet.baseRadius * 1.8, this.planet.baseRadius * 24);
      }
    } else if (this.config.cameraMode === 'orbit') {
      this.orbitDistance = Math.max(this.orbitDistance, this.planet.baseRadius * 2.6);
    }
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public focusGravityBody(id: string | null): void {
    this.config.gravityFocusBodyId = id;
    if (id !== null) {
      this.gravitySandbox.selectedBodyId = id;
      const body = this.gravitySandbox.bodies.find((b) => b.id === id);
      if (body) {
        if (this.config.cameraMode !== 'orbit') {
          this.config.cameraMode = 'orbit';
        }
        this.orbitDistance = Math.max(body.radius * 6.5, this.planet.baseRadius * 2.2);
      }
    } else if (this.config.cameraMode === 'orbit') {
      this.orbitDistance = Math.max(this.orbitDistance, this.planet.baseRadius * 2.6);
    }
    this.gravitySandbox.updateSynodicAnalysis();
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public updateGravityBodyState(id: string, patch: BodyStatePatch): void {
    if (!this.gravitySandbox.updateBodyState(id, patch)) return;
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public applyGravityRTNImpulse(
    id: string,
    dvTransverse: number,
    dvNormal = 0,
    dvRadial = 0,
  ): boolean {
    if (!this.gravitySandbox.applyRTNImpulse(id, dvTransverse, dvNormal, dvRadial)) return false;
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    return true;
  }

  public computeGravityKeplerian(id: string): KeplerianElements | null {
    return this.gravitySandbox.computeKeplerianElements(id);
  }

  public applyGravityKeplerianElements(
    id: string,
    patch: Partial<Pick<KeplerianElements, 'a' | 'e' | 'incDeg' | 'omegaBigDeg' | 'omegaSmallDeg' | 'nuDeg'>>,
  ): boolean {
    if (!this.gravitySandbox.applyKeplerianElements(id, patch)) return false;
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    return true;
  }

  public computeGravityHohmann(
    srcId: string,
    targetIdOrRadius: string | number,
  ): HohmannTransferPlan {
    return this.gravitySandbox.computeHohmannTransfer(srcId, targetIdOrRadius);
  }

  public executeGravityHohmannBurn(
    srcId: string,
    targetIdOrRadius: string | number,
  ): boolean {
    if (!this.gravitySandbox.executeHohmannBurn(srcId, targetIdOrRadius)) return false;
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    return true;
  }

  public triggerGravityBodyShatter(
    id: string,
    intensityMult = 1.6,
    yieldCount = 26,
  ): boolean {
    const b = this.gravitySandbox.bodies.find((item) => item.id === id);
    const sx = b?.x ?? 0;
    const sy = b?.y ?? 0;
    const sz = b?.z ?? 0;
    const sr = b?.radius ?? this.planet.baseRadius * 0.4;
    if (!this.gravitySandbox.triggerBodyShatterImpact(id, intensityMult, yieldCount)) return false;
    const shEv = this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'critical',
      code: ScienceEventCode.SOLAR_SHATTER,
      label: `高能巨撞碎裂: ${b?.name ?? id}`,
      causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
      magnitude: intensityMult * yieldCount,
      metrics: { intensityMult, yieldCount },
    });
    this.lastCosmosCauseId = shEv.id;
    this.spawnShockwave(sx, sy, sz, 0, 1, 0, Math.max(sr * 3.5, this.planet.baseRadius * 0.8), true, false);
    this.sound.playExplosion(true);
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    return true;
  }

  public sampleGravityFieldAt(
    x: number,
    y: number,
    z: number,
    excludeBodyId?: string,
  ): GravityFieldSample {
    return this.gravitySandbox.evaluateEulerianField(x, y, z, excludeBodyId);
  }

  public generateGravityGalaxy(opts?: GalaxyGenerationOptions): {
    systemName: string;
    bodyCount: number;
    fragmentCount: number;
  } {
    this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
    const res = this.gravitySandbox.generateGalaxySystem(opts);
    this.config.gravityFocusBodyId = null;
    this.config.lockedFrameBodyId = null;
    this.prevCorotFrameId = null;
    const maxR = Math.max(
      this.planet.baseRadius * 16,
      ...this.gravitySandbox.bodies.map((b) => Math.hypot(b.x, b.y, b.z)),
    );
    if (this.config.cameraMode === 'orbit') {
      this.orbitDistance = Math.max(this.orbitDistance, maxR * 1.45);
    }
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.sound.playBuild();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    return res;
  }

  public selectGravityBody(id: string | null): void {
    this.gravitySandbox.selectedBodyId = id;
    this.gravitySandbox.updateSynodicAnalysis();
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public setOnCosmosPlacementChange(cb?: (state: CosmosPlacementHudState | null) => void): void {
    this.onCosmosPlacementChange = cb;
  }

  public setPrimaryOriginLocked(locked: boolean, resetToOrigin = false): void {
    this.gravitySandbox.setPrimaryOriginLocked(locked, resetToOrigin);
    this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'info',
      code: ScienceEventCode.PRIMARY_LOCK_TOGGLE,
      label: locked ? (resetToOrigin ? '主星归位并锁定原点' : '主星锁定至原点') : '释放主星参与自由引力',
    });
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public addCosmosDebrisBelt(opts: Omit<DebrisBelt, 'id' | 'seed'>): void {
    this.gravitySandbox.addDebrisBelt(opts);
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public removeCosmosDebrisBelt(id: string): void {
    this.gravitySandbox.removeDebrisBelt(id);
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public spawnCosmosFormation(
    kind: 'belt' | 'concentric' | 'spiral' | 'trojans',
    hostBodyId: string | null,
    params?: {
      innerR?: number;
      outerR?: number;
      count?: number;
      style?: DebrisBeltStyle;
      inclinationDeg?: number;
      tierCount?: number;
      spacingRatio?: number;
      withMoons?: boolean;
      armCount?: number;
    },
  ): void {
    const R0 = this.planet.baseRadius;
    if (kind === 'belt') {
      const host = hostBodyId ? this.gravitySandbox.bodies.find((b) => b.id === hostBodyId) : null;
      const base = host ? Math.max(host.radius * 2.2, R0 * 2.4) : R0 * 2.6;
      this.gravitySandbox.spawnFormationBelt(
        hostBodyId,
        params?.innerR ?? base,
        params?.outerR ?? base * 1.9,
        params?.count ?? 360,
        params?.style ?? 'rocky',
        params?.inclinationDeg ?? 5,
      );
    } else if (kind === 'concentric') {
      this.gravitySandbox.spawnFormationConcentric(
        hostBodyId,
        params?.tierCount ?? 4,
        undefined,
        params?.spacingRatio ?? 1.48,
        params?.withMoons ?? true,
      );
    } else if (kind === 'spiral') {
      this.gravitySandbox.spawnFormationSpiral(
        hostBodyId,
        params?.armCount ?? 2,
        undefined,
        params?.count ?? 12,
      );
    } else if (kind === 'trojans' && hostBodyId) {
      this.gravitySandbox.spawnFormationTrojans(hostBodyId);
    }
    this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'info',
      code: ScienceEventCode.FORMATION_SPAWN,
      label: `批量编队生成: ${kind}`,
      causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
      magnitude: params?.count ?? params?.tierCount ?? 1,
    });
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.sound.playBuild();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public setGravityBodyParent(id: string, parentId: string | null): void {
    this.gravitySandbox.setBodyParent(id, parentId);
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public duplicateGravityBody(id: string): void {
    this.gravitySandbox.duplicateBody(id);
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public toggleGravityBodyFrozen(id: string): void {
    this.gravitySandbox.toggleBodyFrozen(id);
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public toggleGravityBodyOrbitVisibility(id: string): void {
    this.gravitySandbox.toggleBodyOrbitVisibility(id);
    this.syncGravitySandboxVisuals();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  private emitCosmosPlacementState(): void {
    if (!this.onCosmosPlacementChange) return;
    const p = this.cosmosPlacement;
    if (!p) {
      this.onCosmosPlacementChange(null);
      return;
    }
    this.onCosmosPlacementChange({
      active: true,
      phase: p.phase,
      presetId: p.preset.id,
      label: p.preset.label,
      radius: p.radius,
      radiusMult: p.radius / Math.max(0.1, this.planet.baseRadius),
      massScale: p.massScale,
      speed: Math.hypot(p.vx, p.vy, p.vz),
      vCirc: p.vCirc,
      parentName: p.parentName,
      snappedCircular: p.snappedCircular,
      willEscape: p.willEscape,
      willImpact: p.willImpact,
    });
  }

  private intersectEclipticPlane(clientX: number, clientY: number, planeY: number): THREE.Vector3 | null {
    if (!this.camera) return null;
    this.updatePointerNDC(clientX, clientY);
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const ro = this.raycaster.ray.origin;
    const rd = this.raycaster.ray.direction;
    if (Math.abs(rd.y) < 1e-4) {
      // Fall back to camera-perpendicular plane at origin
      const t = Math.max(8, this.orbitDistance * 0.65);
      return ro.clone().addScaledVector(rd, t);
    }
    const t = (planeY - ro.y) / rd.y;
    if (t <= 0 || t > 5000) return null;
    return ro.clone().addScaledVector(rd, t);
  }

  public beginCosmosSnapshotDrag(presetId: string, clientX: number, clientY: number): boolean {
    const preset = COSMOS_SNAPSHOT_PRESET_MAP[presetId];
    if (!preset || !this.hasWorld) return false;
    const R0 = this.planet.baseRadius;
    const radius = R0 * preset.defaultRadiusMult;
    const hit = this.intersectEclipticPlane(clientX, clientY, 0);
    const startX = hit ? hit.x : R0 * 6;
    const startY = hit ? hit.y : 0;
    const startZ = hit ? hit.z : 0;
    const circ = this.gravitySandbox.computeCircularVelocityVector(startX, startY, startZ);
    this.cosmosPlacement = {
      phase: 'place',
      preset,
      x: startX,
      y: startY,
      z: startZ,
      vx: circ.vx,
      vy: circ.vy,
      vz: circ.vz,
      radius,
      massScale: preset.defaultMassScale,
      planeY: 0,
      parentId: circ.parentId,
      parentName: circ.parentName,
      vCirc: circ.vCirc,
      snappedCircular: true,
      willEscape: false,
      willImpact: false,
      isResizingEdge: false,
      edgeDragStartDist: 1,
      edgeDragStartRadius: radius,
      pointerDownX: clientX,
      pointerDownY: clientY,
    };
    this.syncToolActiveDomFlag();
    this.syncCosmosGhostVisuals();
    this.emitCosmosPlacementState();
    return true;
  }

  public updateCosmosSnapshotDrag(clientX: number, clientY: number): void {
    const p = this.cosmosPlacement;
    if (!p) return;
    const hit = this.intersectEclipticPlane(clientX, clientY, p.planeY);
    if (!hit) return;

    if (p.isResizingEdge) {
      const dist = Math.max(0.2, Math.hypot(hit.x - p.x, hit.z - p.z));
      const ratio = clamp(dist / Math.max(0.2, p.edgeDragStartDist), 0.2, 6.0);
      const R0 = this.planet.baseRadius;
      const nextR = clamp(p.edgeDragStartRadius * ratio, R0 * 0.04, R0 * 2.2);
      const sizeScale = nextR / Math.max(0.01, R0 * p.preset.defaultRadiusMult);
      p.radius = nextR;
      p.massScale = clamp(p.preset.defaultMassScale * Math.pow(sizeScale, 2.2), 0.05, 100);
    } else if (p.phase === 'place') {
      p.x = hit.x;
      p.y = hit.y;
      p.z = hit.z;
      const circ = this.gravitySandbox.computeCircularVelocityVector(p.x, p.y, p.z);
      p.vx = circ.vx;
      p.vy = circ.vy;
      p.vz = circ.vz;
      p.parentId = circ.parentId;
      p.parentName = circ.parentName;
      p.vCirc = circ.vCirc;
      p.snappedCircular = true;
    } else {
      // Tangent velocity pull arrow mode with magnetic circular-speed snap!
      const dx = hit.x - p.x;
      const dy = hit.y - p.y;
      const dz = hit.z - p.z;
      const distFromHost = Math.max(this.planet.baseRadius * 1.5, Math.hypot(p.x, p.y, p.z));
      const gain = Math.max(0.18, p.vCirc / Math.max(this.planet.baseRadius * 2.2, distFromHost * 0.28));
      let vx = dx * gain;
      let vy = dy * gain;
      let vz = dz * gain;
      const spd = Math.hypot(vx, vy, vz);
      const snapBand = p.vCirc * 0.14;
      if (p.vCirc > 0.01 && Math.abs(spd - p.vCirc) <= snapBand) {
        const k = p.vCirc / Math.max(1e-4, spd);
        vx *= k;
        vy *= k;
        vz *= k;
        p.snappedCircular = true;
      } else {
        p.snappedCircular = false;
      }
      p.vx = vx;
      p.vy = vy;
      p.vz = vz;
    }

    // Recompute live prediction flags
    const predDt = p.preset.kind === 'star' || p.preset.kind === 'planet' || p.preset.kind === 'singularity' ? 0.16 : 0.095;
    const pred = this.gravitySandbox.predictTrajectory(
      p.x, p.y, p.z, p.vx, p.vy, p.vz, p.preset.composition, 120, predDt,
    );
    p.willEscape = pred.willEscape;
    p.willImpact = pred.willImpactPlanet;
    this.syncCosmosGhostVisuals();
    this.emitCosmosPlacementState();
  }

  public scaleCosmosSnapshotPreview(factor: number): void {
    const p = this.cosmosPlacement;
    if (!p) return;
    const R0 = this.planet.baseRadius;
    p.radius = clamp(p.radius * factor, R0 * 0.04, R0 * 2.2);
    const sizeScale = p.radius / Math.max(0.01, R0 * p.preset.defaultRadiusMult);
    p.massScale = clamp(p.preset.defaultMassScale * Math.pow(sizeScale, 2.2), 0.05, 100);
    this.syncCosmosGhostVisuals();
    this.emitCosmosPlacementState();
  }

  public confirmCosmosSnapshotPlacement(): void {
    const p = this.cosmosPlacement;
    if (!p) return;
    p.phase = 'velocity';
    this.syncCosmosGhostVisuals();
    this.emitCosmosPlacementState();
  }

  public commitCosmosSnapshotLaunch(): void {
    const p = this.cosmosPlacement;
    if (!p) return;
    this.gravitySandbox.launchBody({
      name: `${p.preset.label}`,
      kind: p.preset.kind,
      composition: p.preset.composition,
      spectralClass: p.preset.spectralClass,
      planetType: p.preset.planetType,
      hasRing: p.preset.hasRing,
      x: p.x,
      y: p.y,
      z: p.z,
      vx: p.vx,
      vy: p.vy,
      vz: p.vz,
      radius: p.radius,
      massScale: p.massScale,
      orbitalParentId: p.parentId,
    });
    this.cosmosPlacement = null;
    this.hasGravityAimPreview = false;
    this.syncToolActiveDomFlag();
    const launchEv = this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'cosmos',
      severity: 'info',
      code: ScienceEventCode.BODY_LAUNCH,
      label: `拖放发射: ${p.preset.label}`,
      causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
      magnitude: p.massScale,
      metrics: { radius: p.radius, massScale: p.massScale, speed: Math.hypot(p.vx, p.vy, p.vz) },
    });
    this.lastCosmosCauseId = launchEv.id;
    if (this.cosmosGhostGroup) this.cosmosGhostGroup.visible = false;
    this.sound.playBuild();
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    this.emitCosmosPlacementState();
  }

  public cancelCosmosSnapshotDrag(): void {
    if (!this.cosmosPlacement) return;
    this.cosmosPlacement = null;
    this.hasGravityAimPreview = false;
    this.syncToolActiveDomFlag();
    if (this.cosmosGhostGroup) this.cosmosGhostGroup.visible = false;
    if (this.gravityAimLine) this.gravityAimLine.visible = false;
    this.emitCosmosPlacementState();
  }

  public getCosmosPlacementState(): CosmosPlacementHudState | null {
    const p = this.cosmosPlacement;
    if (!p) return null;
    return {
      active: true,
      phase: p.phase,
      presetId: p.preset.id,
      label: p.preset.label,
      radius: p.radius,
      radiusMult: p.radius / Math.max(0.1, this.planet.baseRadius),
      massScale: p.massScale,
      speed: Math.hypot(p.vx, p.vy, p.vz),
      vCirc: p.vCirc,
      parentName: p.parentName,
      snappedCircular: p.snappedCircular,
      willEscape: p.willEscape,
      willImpact: p.willImpact,
    };
  }

  private syncCosmosGhostVisuals(): void {
    if (!this.cosmosGhostGroup) return;
    const p = this.cosmosPlacement;
    if (!p) {
      this.cosmosGhostGroup.visible = false;
      return;
    }
    this.cosmosGhostGroup.visible = true;
    this.cosmosGhostSphere.position.set(p.x, p.y, p.z);
    this.cosmosGhostSphere.scale.setScalar(p.radius);
    const ghostMat = this.cosmosGhostSphere.material as THREE.MeshBasicNodeMaterial;
    ghostMat.color.set(p.willEscape ? '#f59e0b' : p.willImpact ? '#f43f5e' : p.preset.secondaryHex);

    // Edge resize handle ring (cyan) + gravity influence ring (amber)
    this.writeCircleSegments(this.cosmosGhostHandleRing, p.radius * 1.38, [1, 0, 0], [0, 0, 1], 48, [p.x, p.y, p.z]);
    this.writeCircleSegments(
      this.cosmosGhostInfluenceRing,
      Math.max(p.radius * 2.8, p.radius * Math.cbrt(Math.max(1, p.massScale)) * 1.8),
      [1, 0, 0],
      [0, 0, 1],
      48,
      [p.x, p.y, p.z],
    );

    // Drop crosshair line onto ecliptic plane
    const dropPos = this.cosmosGhostDropLine.geometry.getAttribute('position') as THREE.BufferAttribute;
    const dArr = dropPos.array as Float32Array;
    const cross = p.radius * 2.2;
    dArr[0] = p.x; dArr[1] = p.y; dArr[2] = p.z;
    dArr[3] = p.x; dArr[4] = 0; dArr[5] = p.z;
    dArr[6] = p.x - cross; dArr[7] = 0; dArr[8] = p.z;
    dArr[9] = p.x + cross; dArr[10] = 0; dArr[11] = p.z;
    dArr[12] = p.x; dArr[13] = 0; dArr[14] = p.z - cross;
    dArr[15] = p.x; dArr[16] = 0; dArr[17] = p.z + cross;
    dropPos.needsUpdate = true;
    this.cosmosGhostDropLine.geometry.setDrawRange(0, 6);

    // Tangent velocity pull arrow
    const vLen = Math.hypot(p.vx, p.vy, p.vz);
    const arrowLen = p.vCirc > 0.01 ? (vLen / p.vCirc) * Math.max(p.radius * 3.8, this.planet.baseRadius * 2.4) : vLen * 1.4;
    const dirX = vLen > 1e-4 ? p.vx / vLen : 0;
    const dirY = vLen > 1e-4 ? p.vy / vLen : 0;
    const dirZ = vLen > 1e-4 ? p.vz / vLen : -1;
    const ex = p.x + dirX * arrowLen;
    const ey = p.y + dirY * arrowLen;
    const ez = p.z + dirZ * arrowLen;
    const sideX = -dirZ;
    const sideZ = dirX;
    const tip = Math.max(this.planet.baseRadius * 0.45, arrowLen * 0.16);
    const aPos = this.cosmosGhostArrowLines.geometry.getAttribute('position') as THREE.BufferAttribute;
    const aCol = this.cosmosGhostArrowLines.geometry.getAttribute('color') as THREE.BufferAttribute;
    const ap = aPos.array as Float32Array;
    const ac = aCol.array as Float32Array;
    const ar = p.willEscape ? 0.98 : p.snappedCircular ? 0.08 : 0.14;
    const ag = p.willEscape ? 0.56 : p.snappedCircular ? 0.96 : 0.85;
    const ab = p.willEscape ? 0.12 : p.snappedCircular ? 0.62 : 0.98;
    const writeArrowSeg = (idx: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
      const o = idx * 6;
      ap[o] = ax; ap[o + 1] = ay; ap[o + 2] = az;
      ap[o + 3] = bx; ap[o + 4] = by; ap[o + 5] = bz;
      ac[o] = ar; ac[o + 1] = ag; ac[o + 2] = ab;
      ac[o + 3] = ar; ac[o + 4] = ag; ac[o + 5] = ab;
    };
    writeArrowSeg(0, p.x, p.y, p.z, ex, ey, ez);
    writeArrowSeg(1, ex, ey, ez, ex - dirX * tip + sideX * tip * 0.45, ey - dirY * tip, ez - dirZ * tip + sideZ * tip * 0.45);
    writeArrowSeg(2, ex, ey, ez, ex - dirX * tip - sideX * tip * 0.45, ey - dirY * tip, ez - dirZ * tip - sideZ * tip * 0.45);
    aPos.needsUpdate = true;
    aCol.needsUpdate = true;
    this.cosmosGhostArrowLines.geometry.setDrawRange(0, 6);

    // Live dashed prediction curve on gravityAimLine!
    if (this.gravityAimLine) {
      const predDt = p.preset.kind === 'star' || p.preset.kind === 'planet' || p.preset.kind === 'singularity' ? 0.16 : 0.095;
      const pred = this.gravitySandbox.predictTrajectory(
        p.x, p.y, p.z, p.vx, p.vy, p.vz, p.preset.composition, 160, predDt,
      );
      const posAttr = this.gravityAimLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = this.gravityAimLine.geometry.getAttribute('color') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const cArr = colAttr.array as Float32Array;
      const maxSegs = Math.floor(arr.length / 6);
      let ptr = 0;
      let segs = 0;
      for (let k = 0; k + 1 < pred.pointCount && segs < maxSegs; k++) {
        if (k % 2 === 1) continue; // crisp dashed prediction!
        const a3 = k * 3;
        const b3 = (k + 1) * 3;
        const fade = 1.0 - (k / Math.max(1, pred.pointCount)) * 0.65;
        arr[ptr] = pred.points[a3]; arr[ptr + 1] = pred.points[a3 + 1]; arr[ptr + 2] = pred.points[a3 + 2];
        arr[ptr + 3] = pred.points[b3]; arr[ptr + 4] = pred.points[b3 + 1]; arr[ptr + 5] = pred.points[b3 + 2];
        cArr[ptr] = ar * fade; cArr[ptr + 1] = ag * fade; cArr[ptr + 2] = ab * fade;
        cArr[ptr + 3] = ar * fade; cArr[ptr + 4] = ag * fade; cArr[ptr + 5] = ab * fade;
        ptr += 6;
        segs++;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      this.gravityAimLine.geometry.setDrawRange(0, segs * 2);
      this.gravityAimLine.visible = segs > 0;
      this.hasGravityAimPreview = segs > 0;
    }
  }

  private beginGravityBodyManipulation(shiftKey: boolean): boolean {
    if (!this.camera || !this.hasWorld) return false;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const ro = this.raycaster.ray.origin;
    const rd = this.raycaster.ray.direction;

    // Check external bodies first
    let body = this.gravitySandbox.raycastBodies(ro.x, ro.y, ro.z, rd.x, rd.y, rd.z, 1.55);

    // If no external body hit, check if user clicked TerraSphere directly while unlocked!
    if (!body && !this.gravitySandbox.primaryOriginLocked) {
      const ocX = -ro.x;
      const ocY = -ro.y;
      const ocZ = -ro.z;
      const proj = ocX * rd.x + ocY * rd.y + ocZ * rd.z;
      const hitR = this.planet.baseRadius * 1.15;
      if (proj > 0.05 && ocX * ocX + ocY * ocY + ocZ * ocZ - proj * proj <= hitR * hitR) {
        const camDir = new THREE.Vector3();
        this.camera.getWorldDirection(camDir);
        if (camDir.lengthSq() < 1e-6) camDir.set(0, 1, 0);
        camDir.normalize();
        const origin = new THREE.Vector3(0, 0, 0);
        const denom = rd.dot(camDir);
        let grabOffset = new THREE.Vector3();
        if (Math.abs(denom) > 1e-4) {
          const t = origin.clone().sub(ro).dot(camDir) / denom;
          if (t > 0) grabOffset = origin.clone().sub(ro.clone().addScaledVector(rd, t));
        }
        this.gravityManipState = {
          bodyId: '__terrasphere__',
          mode: 'move',
          planeNormal: camDir,
          planeOrigin: origin,
          grabOffset,
        };
        this.syncToolActiveDomFlag();
        return true;
      }
    }

    if (!body && shiftKey && this.gravitySandbox.selectedBodyId) {
      body = this.gravitySandbox.bodies.find((b) => b.id === this.gravitySandbox.selectedBodyId) ?? null;
    }
    if (!body) return false;

    this.gravitySandbox.selectedBodyId = body.id;
    const camDir = new THREE.Vector3();
    this.camera.getWorldDirection(camDir);
    if (camDir.lengthSq() < 1e-6) camDir.set(0, 1, 0);
    camDir.normalize();

    const origin = new THREE.Vector3(body.x, body.y, body.z);
    const denom = rd.dot(camDir);
    let grabOffset = new THREE.Vector3();
    if (Math.abs(denom) > 1e-4) {
      const t = origin.clone().sub(ro).dot(camDir) / denom;
      if (t > 0) {
        const hitPt = ro.clone().addScaledVector(rd, t);
        grabOffset = origin.clone().sub(hitPt);
      }
    }

    this.gravityManipState = {
      bodyId: body.id,
      mode: shiftKey ? 'velocity' : 'move',
      planeNormal: camDir,
      planeOrigin: origin,
      grabOffset,
    };
    this.syncToolActiveDomFlag();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
    return true;
  }

  private updateGravityBodyManipulation(shiftKey: boolean): void {
    const st = this.gravityManipState;
    if (!st || !this.camera) return;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const ro = this.raycaster.ray.origin;
    const rd = this.raycaster.ray.direction;
    const denom = rd.dot(st.planeNormal);
    if (Math.abs(denom) <= 1e-4) return;
    const t = st.planeOrigin.clone().sub(ro).dot(st.planeNormal) / denom;
    if (t <= 0) return;
    const hitPt = ro.clone().addScaledVector(rd, t);

    if (st.bodyId === '__terrasphere__') {
      const dx = hitPt.x + st.grabOffset.x;
      const dy = hitPt.y + st.grabOffset.y;
      const dz = hitPt.z + st.grabOffset.z;
      this.gravitySandbox.dragPrimaryPlanet(dx, dy, dz, Boolean(this.config.cosmosMoveWithChildren));
      this.syncGravitySandboxVisuals();
      this.refreshGravityVisualizer();
      this.telemetryTimer = 1;
      this.emitTelemetrySnapshot();
      return;
    }

    const body = this.gravitySandbox.bodies.find((b) => b.id === st.bodyId);
    if (!body) {
      this.gravityManipState = null;
      this.syncToolActiveDomFlag();
      return;
    }
    if (shiftKey && st.mode !== 'velocity') {
      st.mode = 'velocity';
      st.planeOrigin.set(body.x, body.y, body.z);
    }

    if (st.mode === 'move') {
      const nx = hitPt.x + st.grabOffset.x;
      const ny = hitPt.y + st.grabOffset.y;
      const nz = hitPt.z + st.grabOffset.z;
      this.gravitySandbox.updateBodyState(body.id, {
        x: nx,
        y: ny,
        z: nz,
        resetTrail: true,
      });
    } else {
      const dx = hitPt.x - body.x;
      const dy = hitPt.y - body.y;
      const dz = hitPt.z - body.z;
      const dom = this.gravitySandbox.getDominantAttractorForPoint(body.x, body.y, body.z, body.id);
      const refV = computeCircularSpeed(Math.max(1e-3, dom.mu), Math.max(this.planet.baseRadius, dom.relDist));
      const gain = Math.max(0.25, refV / Math.max(this.planet.baseRadius * 2.2, 2.0));
      this.gravitySandbox.updateBodyState(body.id, {
        vx: dx * gain,
        vy: dy * gain,
        vz: dz * gain,
      });
    }

    // Preview updated predicted trajectory on colored dashed gravityAimLine
    if (this.gravityAimLine) {
      const predDt = body.kind === 'star' || body.kind === 'planet' ? 0.14 : 0.085;
      const pred = this.gravitySandbox.predictTrajectory(
        body.x,
        body.y,
        body.z,
        body.vx,
        body.vy,
        body.vz,
        body.composition,
        120,
        predDt,
      );
      const posAttr = this.gravityAimLine.geometry.getAttribute('position') as THREE.BufferAttribute;
      const colAttr = this.gravityAimLine.geometry.getAttribute('color') as THREE.BufferAttribute;
      const arr = posAttr.array as Float32Array;
      const cArr = colAttr.array as Float32Array;
      const maxSegs = Math.floor(arr.length / 6);
      const tr = pred.willEscape ? 0.98 : 0.14;
      const tg = pred.willEscape ? 0.56 : 0.88;
      const tb = pred.willEscape ? 0.14 : 1.0;
      let ptr = 0;
      let segs = 0;
      for (let k = 0; k + 1 < pred.pointCount && segs < maxSegs; k++) {
        const a3 = k * 3;
        const b3 = (k + 1) * 3;
        arr[ptr] = pred.points[a3];
        arr[ptr + 1] = pred.points[a3 + 1];
        arr[ptr + 2] = pred.points[a3 + 2];
        arr[ptr + 3] = pred.points[b3];
        arr[ptr + 4] = pred.points[b3 + 1];
        arr[ptr + 5] = pred.points[b3 + 2];
        cArr[ptr] = tr; cArr[ptr + 1] = tg; cArr[ptr + 2] = tb;
        cArr[ptr + 3] = tr; cArr[ptr + 4] = tg; cArr[ptr + 5] = tb;
        ptr += 6;
        segs++;
      }
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      this.gravityAimLine.geometry.setDrawRange(0, segs * 2);
      this.gravityAimLine.visible = segs > 0;
      this.hasGravityAimPreview = segs > 0;
    }

    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public rebuildEulerianMassGrid(): void {
    this.gravitySandbox.updatePlanetParams(this.getGravityParams());
    this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
    this.gravitySandbox.updateSynodicAnalysis();
    this.syncGravitySandboxVisuals();
    this.refreshGravityVisualizer();
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  public debugRebuildSceneAndShaders(): void {
    this.rebuildAllChunks();
    if (this.renderer && this.scene && this.camera) {
      const maybeCompile = (this.renderer as unknown as {
        compileAsync?: (s: THREE.Scene, c: THREE.Camera) => Promise<void>;
      }).compileAsync;
      if (typeof maybeCompile === 'function') {
        void maybeCompile.call(this.renderer, this.scene, this.camera).catch(() => {});
      }
    }
    this.applyEffectivePixelRatio(true);
    this.telemetryTimer = 1;
    this.emitTelemetrySnapshot();
  }

  private setupBrushAndDebris(): void {
    const bGeo = new THREE.SphereGeometry(1, 20, 16);
    this.brushMat = new THREE.MeshBasicNodeMaterial();
    this.brushMat.colorNode = this.brushColorNode;
    this.brushMat.opacityNode = float(0.32);
    this.brushMat.transparent = true;
    this.brushMat.wireframe = true;
    this.brushPreview = new THREE.Mesh(bGeo, this.brushMat);
    this.brushPreview.visible = false;
    this.scene.add(this.brushPreview);

    // Procedural Landing Site Beacon (orbital ring + vertical guide beam)
    this.landingBeaconGroup = new THREE.Group();
    const ringGeo = new THREE.RingGeometry(0.68, 1.0, 36);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicNodeMaterial();
    ringMat.colorNode = color(0x34d399).mul(1.6);
    ringMat.opacityNode = float(0.82);
    ringMat.transparent = true;
    ringMat.side = THREE.DoubleSide;
    ringMat.depthWrite = false;
    this.landingBeaconGroup.add(new THREE.Mesh(ringGeo, ringMat));

    const innerRingGeo = new THREE.RingGeometry(0.28, 0.42, 24);
    innerRingGeo.rotateX(-Math.PI / 2);
    const innerRingMesh = new THREE.Mesh(innerRingGeo, ringMat);
    innerRingMesh.position.y = 0.04;
    this.landingBeaconGroup.add(innerRingMesh);

    const beamGeo = new THREE.CylinderGeometry(0.055, 0.09, 2.8, 12, 1, true);
    const beamMat = new THREE.MeshBasicNodeMaterial();
    beamMat.colorNode = color(0x38bdf8).mul(1.4);
    beamMat.opacityNode = float(0.45);
    beamMat.transparent = true;
    beamMat.side = THREE.DoubleSide;
    beamMat.depthWrite = false;
    const beamMesh = new THREE.Mesh(beamGeo, beamMat);
    beamMesh.position.y = 1.4;
    this.landingBeaconGroup.add(beamMesh);
    this.landingBeaconGroup.visible = false;
    this.scene.add(this.landingBeaconGroup);

    // Procedural Open-Center Detail Reticle Ring (never obscures target voxels)
    const detGeo = new THREE.RingGeometry(0.86, 1.0, 40);
    detGeo.rotateX(-Math.PI / 2);
    const detMat = new THREE.MeshBasicNodeMaterial();
    detMat.colorNode = color(0x38bdf8).mul(1.3);
    detMat.opacityNode = float(0.42);
    detMat.transparent = true;
    detMat.side = THREE.DoubleSide;
    detMat.depthWrite = false;
    this.detailReticleRing = new THREE.Mesh(detGeo, detMat);
    this.detailReticleRing.visible = false;
    this.scene.add(this.detailReticleRing);

    const dGeo = new THREE.DodecahedronGeometry(0.18, 0);
    const dMat = new THREE.MeshStandardNodeMaterial();
    dMat.colorNode = color(0x94a3b8);
    dMat.roughnessNode = float(0.85);
    this.debrisMesh = new THREE.InstancedMesh(dGeo, dMat, this.MAX_DEBRIS);
    this.debrisMesh.castShadow = true;
    this.debrisMesh.frustumCulled = false;
    this.debrisMesh.count = 0;
    this.scene.add(this.debrisMesh);

    // Procedural Orbital Laser & Tunnel Piercing Beam
    this.laserBeamGroup = new THREE.Group();
    const outerBeamGeo = new THREE.CylinderGeometry(1, 1, 1, 16, 1, true);
    const outerBeamMat = new THREE.MeshBasicNodeMaterial();
    outerBeamMat.colorNode = this.laserBeamColorNode.mul(2.3);
    outerBeamMat.opacityNode = float(0.45);
    outerBeamMat.transparent = true;
    outerBeamMat.side = THREE.DoubleSide;
    outerBeamMat.depthWrite = false;
    this.laserOuterMesh = new THREE.Mesh(outerBeamGeo, outerBeamMat);
    this.laserBeamGroup.add(this.laserOuterMesh);

    const coreBeamGeo = new THREE.CylinderGeometry(0.32, 0.32, 1, 10, 1, true);
    const coreBeamMat = new THREE.MeshBasicNodeMaterial();
    coreBeamMat.colorNode = color(0xffffff).mul(2.8);
    coreBeamMat.opacityNode = float(0.92);
    coreBeamMat.transparent = true;
    coreBeamMat.side = THREE.DoubleSide;
    coreBeamMat.depthWrite = false;
    this.laserCoreMesh = new THREE.Mesh(coreBeamGeo, coreBeamMat);
    this.laserBeamGroup.add(this.laserCoreMesh);

    const impactGeo = new THREE.SphereGeometry(1, 14, 10);
    const impactMat = new THREE.MeshBasicNodeMaterial();
    impactMat.colorNode = this.laserImpactColorNode.mul(2.5);
    impactMat.opacityNode = float(0.68);
    impactMat.transparent = true;
    impactMat.depthWrite = false;
    this.laserImpactMesh = new THREE.Mesh(impactGeo, impactMat);
    this.scene.add(this.laserImpactMesh);
    this.laserImpactMesh.visible = false;

    this.laserBeamGroup.visible = false;
    this.scene.add(this.laserBeamGroup);

    // Molten Magma / Fire Embers Pool
    const magmaGeo = new THREE.DodecahedronGeometry(0.24, 0);
    const magmaMat = new THREE.MeshBasicNodeMaterial();
    magmaMat.colorNode = color(0xff5a1f).mul(2.4);
    this.magmaMesh = new THREE.InstancedMesh(magmaGeo, magmaMat, this.MAX_MAGMA);
    this.magmaMesh.frustumCulled = false;
    this.magmaMesh.count = 0;
    this.scene.add(this.magmaMesh);

    // Living Voxel Worm Segments Pool
    const wormGeo = new THREE.BoxGeometry(1, 1, 1);
    const wormMat = new THREE.MeshStandardNodeMaterial();
    wormMat.colorNode = color(0x84cc16).mul(1.35);
    wormMat.roughnessNode = float(0.45);
    this.wormMesh = new THREE.InstancedMesh(wormGeo, wormMat, this.MAX_WORM_INSTANCES);
    this.wormMesh.castShadow = true;
    this.wormMesh.frustumCulled = false;
    this.wormMesh.count = 0;
    this.scene.add(this.wormMesh);

    // Flaming Meteor Boulders Pool
    const meteorGeo = new THREE.IcosahedronGeometry(0.55, 1);
    const meteorMat = new THREE.MeshBasicNodeMaterial();
    meteorMat.colorNode = color(0xfb923c).mul(2.1);
    this.meteorMesh = new THREE.InstancedMesh(meteorGeo, meteorMat, this.MAX_METEORS);
    this.meteorMesh.frustumCulled = false;
    this.meteorMesh.count = 0;
    this.scene.add(this.meteorMesh);

    // Shockwave Ring & Fireball Mushroom Pools
    const shockGeo = new THREE.TorusGeometry(1.0, 0.08, 8, 36);
    shockGeo.rotateX(Math.PI / 2);
    const shockMat = new THREE.MeshBasicNodeMaterial();
    shockMat.colorNode = color(0xfef08a).mul(2.3);
    shockMat.opacityNode = float(0.62);
    shockMat.transparent = true;
    shockMat.depthWrite = false;
    this.shockwaveRingMesh = new THREE.InstancedMesh(shockGeo, shockMat, this.MAX_SHOCKWAVES);
    this.shockwaveRingMesh.frustumCulled = false;
    this.shockwaveRingMesh.count = 0;
    this.scene.add(this.shockwaveRingMesh);

    const fbGeo = new THREE.SphereGeometry(0.65, 14, 10);
    const fbMat = new THREE.MeshBasicNodeMaterial();
    fbMat.colorNode = color(0xf97316).mul(2.2);
    fbMat.opacityNode = float(0.58);
    fbMat.transparent = true;
    fbMat.depthWrite = false;
    this.fireballMesh = new THREE.InstancedMesh(fbGeo, fbMat, this.MAX_SHOCKWAVES);
    this.fireballMesh.frustumCulled = false;
    this.fireballMesh.count = 0;
    this.scene.add(this.fireballMesh);

    // Tornado & Black Hole Vortex Rings Pool
    const vortexGeo = new THREE.TorusGeometry(1.0, 0.14, 8, 24);
    vortexGeo.rotateX(Math.PI / 2);
    const vortexMat = new THREE.MeshBasicNodeMaterial();
    vortexMat.colorNode = color(0x6366f1).mul(1.85);
    vortexMat.opacityNode = float(0.68);
    vortexMat.transparent = true;
    vortexMat.depthWrite = false;
    this.vortexMesh = new THREE.InstancedMesh(vortexGeo, vortexMat, this.MAX_VORTEX_INSTANCES);
    this.vortexMesh.frustumCulled = false;
    this.vortexMesh.count = 0;
    this.scene.add(this.vortexMesh);

    // Jagged Procedural 3D Lightning Arcs
    const lGeo = new THREE.BufferGeometry();
    lGeo.setAttribute('position', new THREE.BufferAttribute(this.lightningPosArr, 3));
    lGeo.setDrawRange(0, 0);
    const lMat = new THREE.LineBasicNodeMaterial();
    lMat.colorNode = color(0x93c5fd).mul(3.2);
    lMat.transparent = true;
    this.lightningLines = new THREE.LineSegments(lGeo, lMat);
    this.lightningLines.frustumCulled = false;
    this.lightningLines.visible = false;
    this.scene.add(this.lightningLines);

    // Procedural 3D Tractor Beam Cone + Traveling Capture Rings + Stretch Spine
    this.tractorBeamGroup = new THREE.Group();
    const coneGeo = new THREE.CylinderGeometry(0.18, 1.0, 1, 20, 1, true);
    const coneMat = new THREE.MeshBasicNodeMaterial();
    coneMat.colorNode = this.tractorBeamColorNode.mul(1.8);
    coneMat.opacityNode = float(0.24);
    coneMat.transparent = true;
    coneMat.side = THREE.DoubleSide;
    coneMat.depthWrite = false;
    this.tractorConeMesh = new THREE.Mesh(coneGeo, coneMat);
    this.tractorBeamGroup.add(this.tractorConeMesh);

    const tRingGeo = new THREE.TorusGeometry(1.0, 0.055, 8, 28);
    tRingGeo.rotateX(Math.PI / 2);
    const tRingMat = new THREE.MeshBasicNodeMaterial();
    tRingMat.colorNode = this.tractorBeamColorNode.mul(2.4);
    tRingMat.opacityNode = float(0.78);
    tRingMat.transparent = true;
    tRingMat.depthWrite = false;
    this.tractorRings = [];
    for (let r = 0; r < 3; r++) {
      const ringMesh = new THREE.Mesh(tRingGeo, tRingMat);
      this.tractorBeamGroup.add(ringMesh);
      this.tractorRings.push(ringMesh);
    }

    const orbGeo = new THREE.SphereGeometry(0.28, 14, 12);
    const orbMat = new THREE.MeshBasicNodeMaterial();
    orbMat.colorNode = color(0xe0f2fe).mul(2.2);
    orbMat.opacityNode = float(0.78);
    orbMat.transparent = true;
    orbMat.depthWrite = false;
    this.tractorCursorOrb = new THREE.Mesh(orbGeo, orbMat);
    this.tractorBeamGroup.add(this.tractorCursorOrb);
    this.tractorBeamGroup.visible = false;
    this.scene.add(this.tractorBeamGroup);

    const stretchGeo = new THREE.BufferGeometry();
    stretchGeo.setAttribute('position', new THREE.BufferAttribute(this.tractorStretchPosArr, 3));
    const stretchMat = new THREE.LineBasicNodeMaterial();
    stretchMat.colorNode = this.tractorBeamColorNode.mul(2.2);
    stretchMat.opacityNode = float(0.82);
    stretchMat.transparent = true;
    this.tractorStretchLine = new THREE.Line(stretchGeo, stretchMat);
    this.tractorStretchLine.frustumCulled = false;
    this.tractorStretchLine.visible = false;
    this.scene.add(this.tractorStretchLine);
  }

  private clearDynamicEntities(): void {
    this.releaseTractorBeam();
    this.debrisLife.fill(0);
    this.debrisGrabbed.fill(0);
    this.magmaLife.fill(0);
    this.magmaGrabbed.fill(0);
    this.activeWorms.length = 0;
    this.activeMeteors.length = 0;
    this.activeShockwaves.length = 0;
    this.activeVortices.length = 0;
    this.thermalHotspots.length = 0;
    this.lightningLife = 0;
    if (this.debrisMesh) this.debrisMesh.count = 0;
    if (this.magmaMesh) this.magmaMesh.count = 0;
    if (this.wormMesh) this.wormMesh.count = 0;
    if (this.meteorMesh) this.meteorMesh.count = 0;
    if (this.shockwaveRingMesh) this.shockwaveRingMesh.count = 0;
    if (this.fireballMesh) this.fireballMesh.count = 0;
    if (this.vortexMesh) this.vortexMesh.count = 0;
    if (this.lightningLines) this.lightningLines.visible = false;
    if (this.tractorBeamGroup) this.tractorBeamGroup.visible = false;
    if (this.tractorStretchLine) this.tractorStretchLine.visible = false;
  }

  private addThermalHotspot(
    x: number,
    y: number,
    z: number,
    radius: number,
    deltaC: number,
    decayPerSec = 45,
  ): void {
    if (Math.abs(deltaC) < 1) return;
    if (this.thermalHotspots.length >= 24) {
      this.thermalHotspots.shift();
    }
    this.thermalHotspots.push({ x, y, z, radius, deltaC, decayPerSec });
  }

  private spawnShockwave(
    x: number,
    y: number,
    z: number,
    nx: number,
    ny: number,
    nz: number,
    maxRadius: number,
    hasFireball: boolean,
    isNuke = false,
  ): void {
    if (this.activeShockwaves.length >= this.MAX_SHOCKWAVES) {
      this.activeShockwaves.shift();
    }
    this.activeShockwaves.push({
      x,
      y,
      z,
      nx,
      ny,
      nz,
      age: 0,
      maxAge: isNuke ? 2.1 : hasFireball ? 0.95 : 0.65,
      maxRadius,
      hasFireball,
      isNuke,
    });
  }

  private spawnMagmaBurst(
    cx: number,
    cy: number,
    cz: number,
    nx: number,
    ny: number,
    nz: number,
    count: number,
    rad: number,
    speedMult = 1.0,
    burnOnly = false,
  ): void {
    const scale = this.getPlanetScale();
    const velScale = Math.sqrt(scale) * speedMult;
    for (let k = 0; k < count; k++) {
      const i = this.magmaNext;
      this.magmaNext = (this.magmaNext + 1) % this.MAX_MAGMA;
      const i3 = i * 3;
      this.magmaPos[i3] = cx + (Math.random() - 0.5) * rad * 0.7;
      this.magmaPos[i3 + 1] = cy + (Math.random() - 0.5) * rad * 0.7;
      this.magmaPos[i3 + 2] = cz + (Math.random() - 0.5) * rad * 0.7;
      this.magmaVel[i3] = (nx * (1.8 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.8) * velScale;
      this.magmaVel[i3 + 1] = (ny * (1.8 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.8) * velScale;
      this.magmaVel[i3 + 2] = (nz * (1.8 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.8) * velScale;
      this.magmaLife[i] = burnOnly ? 0.65 + Math.random() * 0.55 : 2.6 + Math.random() * 1.4;
      this.magmaRad[i] = burnOnly ? -Math.max(rad * 0.25, 0.2 * scale) : Math.max(rad * 0.35, 0.35 * scale);
    }

    const magmaTempK = clamp(this.config.magmaInjectionTempK ?? 1450, 950, 2400);
    const gpuFluidOn = this.isGpuMultiphaseFluidActive();
    if (!burnOnly) {
      const fluidBurst = clamp(Math.round(count * 3), 4, 48);
      if (!gpuFluidOn) {
        this.fluid.emitMultiphaseStream(
          cx,
          cy,
          cz,
          nx,
          ny,
          nz,
          FluidPhase.Magma,
          fluidBurst,
          Math.max(rad, 0.35 * scale),
          scale,
          speedMult * 1.8,
          magmaTempK,
        );
      }
      this.gpuMultiphaseFluid?.emitBurst(
        cx,
        cy,
        cz,
        nx,
        ny,
        nz,
        FluidPhase.Magma,
        fluidBurst * 5,
        Math.max(rad, 0.35 * scale),
        speedMult * 2.8 * Math.sqrt(scale),
        magmaTempK,
      );
    } else {
      this.gpuMultiphaseFluid?.emitBurst(
        cx,
        cy,
        cz,
        nx,
        ny,
        nz,
        FluidPhase.Steam,
        Math.max(8, count * 2),
        Math.max(rad, 0.3 * scale),
        speedMult * 2.2 * Math.sqrt(scale),
        460,
      );
    }
  }

  private spawnLightningBolt(
    hx: number,
    hy: number,
    hz: number,
    nx: number,
    ny: number,
    nz: number,
    forks = 3,
  ): void {
    const scale = this.getPlanetScale();
    const height = Math.max(this.planet.baseRadius * 0.95, 9 * scale);
    let segIdx = 0;
    const pushSeg = (ax: number, ay: number, az: number, bx: number, by: number, bz: number) => {
      if (segIdx >= this.MAX_LIGHTNING_SEGS) return;
      const o = segIdx * 6;
      this.lightningPosArr[o] = ax;
      this.lightningPosArr[o + 1] = ay;
      this.lightningPosArr[o + 2] = az;
      this.lightningPosArr[o + 3] = bx;
      this.lightningPosArr[o + 4] = by;
      this.lightningPosArr[o + 5] = bz;
      segIdx++;
    };

    const fCount = clamp(Math.round(forks), 1, 6);
    for (let f = 0; f < fCount; f++) {
      let cx = hx + nx * height + (f === 0 ? 0 : (Math.random() - 0.5) * 3.5 * scale);
      let cy = hy + ny * height + (f === 0 ? 0 : (Math.random() - 0.5) * 3.5 * scale);
      let cz = hz + nz * height + (f === 0 ? 0 : (Math.random() - 0.5) * 3.5 * scale);
      const steps = 14;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const jitter = (1 - t) * 1.45 * scale;
        const tx = cx * (1 - 1 / (steps - s + 1)) + hx * (1 / (steps - s + 1)) + (s < steps ? (Math.random() - 0.5) * jitter : 0);
        const ty = cy * (1 - 1 / (steps - s + 1)) + hy * (1 / (steps - s + 1)) + (s < steps ? (Math.random() - 0.5) * jitter : 0);
        const tz = cz * (1 - 1 / (steps - s + 1)) + hz * (1 / (steps - s + 1)) + (s < steps ? (Math.random() - 0.5) * jitter : 0);
        pushSeg(cx, cy, cz, tx, ty, tz);
        // Occasional side arc branch
        if (s > 3 && s < steps - 2 && Math.random() < 0.35) {
          pushSeg(
            tx,
            ty,
            tz,
            tx + (Math.random() - 0.5) * 2.2 * scale,
            ty + (Math.random() - 0.5) * 2.2 * scale,
            tz + (Math.random() - 0.5) * 2.2 * scale,
          );
        }
        cx = tx;
        cy = ty;
        cz = tz;
      }
    }

    this.lightningLines.geometry.setDrawRange(0, segIdx * 2);
    (this.lightningLines.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.lightningLines.visible = segIdx > 0;
    this.lightningLife = 0.24;
  }

  private spawnDebrisBurst(
    cx: number,
    cy: number,
    cz: number,
    nx: number,
    ny: number,
    nz: number,
    count = 8,
    lifeSec = 1.2,
    grabWeight = 0,
  ): void {
    const scale = this.getPlanetScale();
    const velScale = Math.sqrt(scale);
    for (let k = 0; k < count; k++) {
      const i = this.debrisNext;
      this.debrisNext = (this.debrisNext + 1) % this.MAX_DEBRIS;
      const i3 = i * 3;
      this.debrisPos[i3] = cx + (Math.random() - 0.5) * 0.9 * scale;
      this.debrisPos[i3 + 1] = cy + (Math.random() - 0.5) * 0.9 * scale;
      this.debrisPos[i3 + 2] = cz + (Math.random() - 0.5) * 0.9 * scale;
      this.debrisVel[i3] = (nx * (2.2 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.2) * velScale;
      this.debrisVel[i3 + 1] = (ny * (2.2 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.2) * velScale;
      this.debrisVel[i3 + 2] = (nz * (2.2 + Math.random() * 2.4) + (Math.random() - 0.5) * 3.2) * velScale;
      this.debrisLife[i] = lifeSec + Math.random() * 0.65;
      this.debrisGrabbed[i] = grabWeight;
      this.debrisStretchU[i] = count > 1 ? k / (count - 1) : 0.7;
    }
  }

  private updateDebris(dt: number): {
    grabbedCount: number;
    beamForceN: number;
    gravityWeightN: number;
    loadRatioSum: number;
    peakSpeedMs: number;
  } {
    const params = this.getGravityParams();
    const scale = this.getPlanetScale();
    let active = 0;
    let grabbedCount = 0;
    let beamForceN = 0;
    let gravityWeightN = 0;
    let loadRatioSum = 0;
    let peakSpeedMs = 0;
    const attrs = this.getActiveToolAttrs();
    const beamPower = Math.max(0.25, this.config.brushStrength * attrs.strengthMult);
    const debrisRadius = 0.19 * scale;

    if (this.isTractorDragging) {
      this._tractorForceParams.planetRadius = this.planet.baseRadius;
      this._tractorForceParams.beamPower = beamPower;
      this._tractorForceParams.gravityCompFactor = 0.44;
      this._tractorForceParams.maxAccelG = 5.8;
      this._tractorForceParams.massKg = 1.4;
    }

    for (let i = 0; i < this.MAX_DEBRIS; i++) {
      let life = this.debrisLife[i];
      if (life <= 0) continue;
      const grabW = this.isTractorDragging ? this.debrisGrabbed[i] : 0;
      if (grabW > 0) {
        life = Math.max(life, 14.0);
        this.debrisLife[i] = life;
      } else {
        life -= dt;
        this.debrisLife[i] = life;
      }
      const i3 = i * 3;
      const px = this.debrisPos[i3];
      const py = this.debrisPos[i3 + 1];
      const pz = this.debrisPos[i3 + 2];

      computeGravityVector(px, py, pz, params, this._grav);
      let ax = this._grav.x;
      let ay = this._grav.y;
      let az = this._grav.z;

      if (grabW > 0) {
        evaluateStretchedAnchorPoint(
          this.tractorAnchor.x,
          this.tractorAnchor.y,
          this.tractorAnchor.z,
          this.tractorTarget.x,
          this.tractorTarget.y,
          this.tractorTarget.z,
          this.debrisStretchU[i],
          0.72,
          this._tractorTargetPt,
        );
        computeTractorSpringForce(
          px,
          py,
          pz,
          this.debrisVel[i3],
          this.debrisVel[i3 + 1],
          this.debrisVel[i3 + 2],
          this._tractorTargetPt.x,
          this._tractorTargetPt.y,
          this._tractorTargetPt.z,
          this.tractorDragVel.x,
          this.tractorDragVel.y,
          this.tractorDragVel.z,
          params,
          this._tractorForceParams,
          grabW,
          this._tractorForceRes,
        );
        const invM = 1 / this._tractorForceParams.massKg;
        ax += this._tractorForceRes.fx * invM;
        ay += this._tractorForceRes.fy * invM;
        az += this._tractorForceRes.fz * invM;

        grabbedCount++;
        beamForceN += this._tractorForceRes.beamForceN;
        gravityWeightN += this._tractorForceRes.gravityWeightN;
        loadRatioSum += this._tractorForceRes.loadRatio;
      }

      this.debrisVel[i3] += ax * dt;
      this.debrisVel[i3 + 1] += ay * dt;
      this.debrisVel[i3 + 2] += az * dt;

      let npx = px + this.debrisVel[i3] * dt;
      let npy = py + this.debrisVel[i3 + 1] * dt;
      let npz = pz + this.debrisVel[i3 + 2] * dt;

      // Real SDF collision against voxel terrain so boulders bounce & roll across planet
      const d = this.planet.sampleDensityAndNormal(npx, npy, npz, this._normalArr, true);
      if (d > -debrisRadius) {
        const pen = d + debrisRadius;
        const nx = this._normalArr[0];
        const ny = this._normalArr[1];
        const nz = this._normalArr[2];
        npx += nx * pen;
        npy += ny * pen;
        npz += nz * pen;
        const vn = this.debrisVel[i3] * nx + this.debrisVel[i3 + 1] * ny + this.debrisVel[i3 + 2] * nz;
        if (vn < 0) {
          const restitution = 0.32;
          this.debrisVel[i3] -= (1 + restitution) * vn * nx;
          this.debrisVel[i3 + 1] -= (1 + restitution) * vn * ny;
          this.debrisVel[i3 + 2] -= (1 + restitution) * vn * nz;
          this.debrisVel[i3] *= 0.9;
          this.debrisVel[i3 + 1] *= 0.9;
          this.debrisVel[i3 + 2] *= 0.9;
        }
      }

      this.debrisPos[i3] = npx;
      this.debrisPos[i3 + 1] = npy;
      this.debrisPos[i3 + 2] = npz;

      const spd = Math.hypot(this.debrisVel[i3], this.debrisVel[i3 + 1], this.debrisVel[i3 + 2]);
      if (grabW > 0 && spd > peakSpeedMs) peakSpeedMs = spd;

      const s = clamp(life, 0.08, 1.15) * scale;
      this._v1.set(npx, npy, npz);
      this._euler.set(life * 4.5, life * 3.1, i * 0.5);
      this._q1.setFromEuler(this._euler);
      this._s1.set(s, s, s);
      this._m4.compose(this._v1, this._q1, this._s1);
      this.debrisMesh.setMatrixAt(active, this._m4);
      active++;
    }
    this.debrisMesh.count = active;
    if (active > 0) {
      this.debrisMesh.instanceMatrix.needsUpdate = true;
    }
    return { grabbedCount, beamForceN, gravityWeightN, loadRatioSum, peakSpeedMs };
  }

  private updateMagmaProjectiles(dt: number): {
    grabbedCount: number;
    beamForceN: number;
    gravityWeightN: number;
    loadRatioSum: number;
    peakSpeedMs: number;
    terrainDirty: boolean;
  } {
    const params = this.getGravityParams();
    const scale = this.getPlanetScale();
    const attrs = this.getActiveToolAttrs();
    const beamPower = Math.max(0.25, this.config.brushStrength * attrs.strengthMult);

    if (this.isTractorDragging) {
      this._tractorForceParams.planetRadius = this.planet.baseRadius;
      this._tractorForceParams.beamPower = beamPower;
      this._tractorForceParams.gravityCompFactor = 0.44;
      this._tractorForceParams.maxAccelG = 6.0;
      this._tractorForceParams.massKg = 1.6;
    }

    let terrainDirty = false;
    let grabbedCount = 0;
    let beamForceN = 0;
    let gravityWeightN = 0;
    let loadRatioSum = 0;
    let peakSpeedMs = 0;

    // Magma blobs & embers (magmaRad > 0 solidifies into Basalt when settling!)
    let magmaActive = 0;
    for (let i = 0; i < this.MAX_MAGMA; i++) {
      const life = this.magmaLife[i];
      if (life <= 0) continue;
      const grabW = this.isTractorDragging ? this.magmaGrabbed[i] : 0;
      const nextLife = grabW > 0 ? Math.max(life, 3.0) : life - dt;
      this.magmaLife[i] = nextLife;
      const i3 = i * 3;
      const px = this.magmaPos[i3];
      const py = this.magmaPos[i3 + 1];
      const pz = this.magmaPos[i3 + 2];
      computeGravityVector(px, py, pz, params, this._grav);
      let ax = this._grav.x * 0.75;
      let ay = this._grav.y * 0.75;
      let az = this._grav.z * 0.75;

      if (grabW > 0) {
        evaluateStretchedAnchorPoint(
          this.tractorAnchor.x,
          this.tractorAnchor.y,
          this.tractorAnchor.z,
          this.tractorTarget.x,
          this.tractorTarget.y,
          this.tractorTarget.z,
          this.magmaStretchU[i],
          0.7,
          this._tractorTargetPt,
        );
        computeTractorSpringForce(
          px,
          py,
          pz,
          this.magmaVel[i3],
          this.magmaVel[i3 + 1],
          this.magmaVel[i3 + 2],
          this._tractorTargetPt.x,
          this._tractorTargetPt.y,
          this._tractorTargetPt.z,
          this.tractorDragVel.x,
          this.tractorDragVel.y,
          this.tractorDragVel.z,
          params,
          this._tractorForceParams,
          grabW,
          this._tractorForceRes,
        );
        const invM = 1 / this._tractorForceParams.massKg;
        ax += this._tractorForceRes.fx * invM;
        ay += this._tractorForceRes.fy * invM;
        az += this._tractorForceRes.fz * invM;
        grabbedCount++;
        beamForceN += this._tractorForceRes.beamForceN;
        gravityWeightN += this._tractorForceRes.gravityWeightN;
        loadRatioSum += this._tractorForceRes.loadRatio;
      }

      this.magmaVel[i3] += ax * dt;
      this.magmaVel[i3 + 1] += ay * dt;
      this.magmaVel[i3 + 2] += az * dt;
      const nx = px + this.magmaVel[i3] * dt;
      const ny = py + this.magmaVel[i3 + 1] * dt;
      const nz = pz + this.magmaVel[i3 + 2] * dt;

      const d = this.planet.sampleDensity(nx, ny, nz);
      if (d > 0) {
        // Bounce & slide along surface normal with viscous lava drag
        this.magmaVel[i3] *= 0.48;
        this.magmaVel[i3 + 1] *= 0.48;
        this.magmaVel[i3 + 2] *= 0.48;
        const speedSq =
          this.magmaVel[i3] * this.magmaVel[i3] +
          this.magmaVel[i3 + 1] * this.magmaVel[i3 + 1] +
          this.magmaVel[i3 + 2] * this.magmaVel[i3 + 2];
        if (nextLife <= 0.15 && this.magmaRad[i] > 0 && speedSq < 2.2 * scale) {
          this.planet.runWithoutHistory(() => {
            this.planet.applyBrush(px, py, pz, 'build', this.magmaRad[i], 0.9, MaterialId.Basalt);
          });
          this.magmaLife[i] = 0;
          terrainDirty = true;
          continue;
        }
      } else {
        this.magmaPos[i3] = nx;
        this.magmaPos[i3 + 1] = ny;
        this.magmaPos[i3 + 2] = nz;
      }

      const mSpd = Math.hypot(this.magmaVel[i3], this.magmaVel[i3 + 1], this.magmaVel[i3 + 2]);
      if (grabW > 0 && mSpd > peakSpeedMs) peakSpeedMs = mSpd;

      const baseScale = Math.max(Math.abs(this.magmaRad[i]), 0.18 * scale) * clamp(nextLife, 0.25, 1.3);
      this._v1.set(this.magmaPos[i3], this.magmaPos[i3 + 1], this.magmaPos[i3 + 2]);
      this._euler.set(nextLife * 3.1, i * 0.7, 0);
      this._q1.setFromEuler(this._euler);
      this._s1.set(baseScale, baseScale, baseScale);
      this._m4.compose(this._v1, this._q1, this._s1);
      this.magmaMesh.setMatrixAt(magmaActive++, this._m4);
    }
    this.magmaMesh.count = magmaActive;
    if (magmaActive > 0) this.magmaMesh.instanceMatrix.needsUpdate = true;

    if (terrainDirty && !this.isOfflineRendering) {
      this.updateChunksWithLod(24);
      this.updateHighResStreaming(null, 32);
    }
    return { grabbedCount, beamForceN, gravityWeightN, loadRatioSum, peakSpeedMs, terrainDirty };
  }

  private updateDynamicEntities(dt: number): {
    grabbedCount: number;
    beamForceN: number;
    gravityWeightN: number;
    loadRatioSum: number;
    peakSpeedMs: number;
  } {
    const params = this.getGravityParams();
    const scale = this.getPlanetScale();
    let terrainDirty = false;
    let grabbedCount = 0;
    let beamForceN = 0;
    let gravityWeightN = 0;
    let loadRatioSum = 0;
    let peakSpeedMs = 0;
    const attrs = this.getActiveToolAttrs();
    const beamPower = Math.max(0.25, this.config.brushStrength * attrs.strengthMult);

    if (this.isTractorDragging) {
      this._tractorForceParams.planetRadius = this.planet.baseRadius;
      this._tractorForceParams.beamPower = beamPower;
      this._tractorForceParams.gravityCompFactor = 0.44;
      this._tractorForceParams.maxAccelG = 6.0;
      this._tractorForceParams.massKg = 1.6;
    }

    // 1. Decay thermal hotspots
    for (let i = this.thermalHotspots.length - 1; i >= 0; i--) {
      const h = this.thermalHotspots[i];
      const step = h.decayPerSec * dt;
      if (Math.abs(h.deltaC) <= step) {
        this.thermalHotspots.splice(i, 1);
      } else {
        h.deltaC -= Math.sign(h.deltaC) * step;
      }
    }

    // 2. Lightning visibility fade
    if (this.lightningLife > 0) {
      this.lightningLife -= dt;
      if (this.lightningLife <= 0 && this.lightningLines) {
        this.lightningLines.visible = false;
      }
    }

    // 3. Flaming Meteors hurtling from orbit (deflectable mid-air via Tractor Beam!)
    let meteorActive = 0;
    for (let i = this.activeMeteors.length - 1; i >= 0; i--) {
      const m = this.activeMeteors[i];
      m.life -= dt;
      const mGrab = this.isTractorDragging ? (m.grabbedWeight ?? 0) : 0;
      if (mGrab > 0) {
        m.life = Math.max(m.life, 4.0);
        this._tractorForceParams.massKg = 4.2;
        evaluateStretchedAnchorPoint(
          this.tractorAnchor.x,
          this.tractorAnchor.y,
          this.tractorAnchor.z,
          this.tractorTarget.x,
          this.tractorTarget.y,
          this.tractorTarget.z,
          m.stretchU ?? 0.85,
          0.75,
          this._tractorTargetPt,
        );
        computeTractorSpringForce(
          m.x,
          m.y,
          m.z,
          m.vx,
          m.vy,
          m.vz,
          this._tractorTargetPt.x,
          this._tractorTargetPt.y,
          this._tractorTargetPt.z,
          this.tractorDragVel.x,
          this.tractorDragVel.y,
          this.tractorDragVel.z,
          params,
          this._tractorForceParams,
          mGrab,
          this._tractorForceRes,
        );
        computeGravityVector(m.x, m.y, m.z, params, this._grav);
        const invM = 1 / this._tractorForceParams.massKg;
        m.vx += (this._grav.x + this._tractorForceRes.fx * invM) * dt;
        m.vy += (this._grav.y + this._tractorForceRes.fy * invM) * dt;
        m.vz += (this._grav.z + this._tractorForceRes.fz * invM) * dt;
        grabbedCount++;
        beamForceN += this._tractorForceRes.beamForceN;
        gravityWeightN += this._tractorForceRes.gravityWeightN;
        loadRatioSum += this._tractorForceRes.loadRatio;
        const mSpd = Math.hypot(m.vx, m.vy, m.vz);
        if (mSpd > peakSpeedMs) peakSpeedMs = mSpd;
        this._tractorForceParams.massKg = 1.6;
      }
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.z += m.vz * dt;
      // Trail ember
      if (Math.random() < 0.75) {
        this.spawnMagmaBurst(m.x, m.y, m.z, -m.vx * 0.05, -m.vy * 0.05, -m.vz * 0.05, 1, m.radius * 0.28, 0.3, true);
      }

      const d = this.planet.sampleDensity(m.x, m.y, m.z);
      if (d >= 0 || m.life <= 0) {
        // Meteor impact detonation!
        const rLen = Math.hypot(m.x, m.y, m.z) || 1;
        const nrmX = m.x / rLen;
        const nrmY = m.y / rLen;
        const nrmZ = m.z / rLen;
        this.planet.recordHistoryAtomic('陨石撞击', () => {
          this.planet.applyBrush(m.x, m.y, m.z, 'crater', m.radius, m.strength, m.material, {
            rimHeight: m.leaveRim ? 0.85 : 0,
            rimMaterial: m.rimMaterial,
            floorMaterial: m.material,
          });
        });
        this.syncGpuVoxelLocalRegion(m.x, m.y, m.z, m.radius * 1.45);
        this.telemetryTimer = 1;
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid?.applyRadialImpulse(m.x, m.y, m.z, m.radius * 2.2, 16 * Math.sqrt(scale), 7 * Math.sqrt(scale));
        } else {
          this.fluid.applyRadialImpulse(m.x, m.y, m.z, m.radius * 2.2, 16 * Math.sqrt(scale), 7 * Math.sqrt(scale));
        }
        this.spawnShockwave(m.x, m.y, m.z, nrmX, nrmY, nrmZ, m.radius * 2.6, true, false);
        this.spawnDebrisBurst(m.x, m.y, m.z, nrmX, nrmY, nrmZ, m.debrisCount);
        this.addThermalHotspot(m.x, m.y, m.z, m.radius * 2.4, m.thermalDeltaC, 65);
        this.sound.playExplosion(true);
        terrainDirty = true;
        this.activeMeteors.splice(i, 1);
        continue;
      }

      if (meteorActive < this.MAX_METEORS) {
        const ms = clamp(m.radius * 0.75, 0.35 * scale, 5.0 * scale);
        this._v1.set(m.x, m.y, m.z);
        this._euler.set(this.simTimeSec * 4 + i, this.simTimeSec * 3, 0);
        this._q1.setFromEuler(this._euler);
        this._s1.set(ms, ms, ms);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.meteorMesh.setMatrixAt(meteorActive++, this._m4);
      }
    }
    this.meteorMesh.count = meteorActive;
    if (meteorActive > 0) this.meteorMesh.instanceMatrix.needsUpdate = true;

    // 5. Autonomous Burrowing Voxel Worms (can be yanked & stretched out of the crust!)
    let wormSegCount = 0;
    for (let i = this.activeWorms.length - 1; i >= 0; i--) {
      const w = this.activeWorms[i];
      w.life -= dt;
      w.phase += dt * 4.5;
      if (w.life <= 0) {
        this.activeWorms.splice(i, 1);
        continue;
      }
      const head = w.segments[0];
      const wGrab = this.isTractorDragging ? (w.grabbedWeight ?? 0) : 0;
      let nx: number;
      let ny: number;
      let nz: number;
      const prevHeadX = head[0];
      const prevHeadY = head[1];
      const prevHeadZ = head[2];

      if (wGrab > 0) {
        w.life = Math.max(w.life, 6.0);
        this._tractorForceParams.massKg = 2.4;
        evaluateStretchedAnchorPoint(
          this.tractorAnchor.x,
          this.tractorAnchor.y,
          this.tractorAnchor.z,
          this.tractorTarget.x,
          this.tractorTarget.y,
          this.tractorTarget.z,
          w.stretchU ?? 0.9,
          0.72,
          this._tractorTargetPt,
        );
        computeTractorSpringForce(
          head[0],
          head[1],
          head[2],
          w.dir[0] * w.speed * 7.5 * scale,
          w.dir[1] * w.speed * 7.5 * scale,
          w.dir[2] * w.speed * 7.5 * scale,
          this._tractorTargetPt.x,
          this._tractorTargetPt.y,
          this._tractorTargetPt.z,
          this.tractorDragVel.x,
          this.tractorDragVel.y,
          this.tractorDragVel.z,
          params,
          this._tractorForceParams,
          wGrab,
          this._tractorForceRes,
        );
        const pullVecX = this._tractorTargetPt.x - head[0];
        const pullVecY = this._tractorTargetPt.y - head[1];
        const pullVecZ = this._tractorTargetPt.z - head[2];
        const pullRate = clamp(beamPower * 6.5, 2.5, 16) * dt;
        nx = head[0] + pullVecX * clamp(pullRate, 0, 0.75);
        ny = head[1] + pullVecY * clamp(pullRate, 0, 0.75);
        nz = head[2] + pullVecZ * clamp(pullRate, 0, 0.75);
        const pdLen = Math.hypot(nx - prevHeadX, ny - prevHeadY, nz - prevHeadZ);
        if (pdLen > 1e-4) {
          w.dir[0] = (nx - prevHeadX) / pdLen;
          w.dir[1] = (ny - prevHeadY) / pdLen;
          w.dir[2] = (nz - prevHeadZ) / pdLen;
        }
        grabbedCount++;
        beamForceN += this._tractorForceRes.beamForceN;
        gravityWeightN += this._tractorForceRes.gravityWeightN;
        loadRatioSum += this._tractorForceRes.loadRatio;
        const wSpd = pdLen / Math.max(dt, 1e-4);
        if (wSpd > peakSpeedMs) peakSpeedMs = wSpd;
        this._tractorForceParams.massKg = 1.6;
      } else {
        // Steer gently in 3D wiggle and curve back inside planet sphere if far outside
        const rHead = Math.hypot(head[0], head[1], head[2]);
        let dx = w.dir[0] + Math.sin(w.phase * 1.3 + i) * 0.42 * dt * 4;
        let dy = w.dir[1] + Math.cos(w.phase * 1.1 + i * 2) * 0.42 * dt * 4;
        let dz = w.dir[2] + Math.sin(w.phase * 0.9 - i) * 0.42 * dt * 4;
        if (rHead > this.planet.baseRadius * 1.05) {
          dx -= (head[0] / rHead) * dt * 3.5;
          dy -= (head[1] / rHead) * dt * 3.5;
          dz -= (head[2] / rHead) * dt * 3.5;
        }
        const dLen = Math.hypot(dx, dy, dz) || 1;
        w.dir[0] = dx / dLen;
        w.dir[1] = dy / dLen;
        w.dir[2] = dz / dLen;

        const stepDist = w.speed * 7.5 * scale * dt;
        nx = head[0] + w.dir[0] * stepDist;
        ny = head[1] + w.dir[1] * stepDist;
        nz = head[2] + w.dir[2] * stepDist;
      }

      // Follow spine smoothly (stretches elastically when pulled by tractor beam!)
      head[0] = nx;
      head[1] = ny;
      head[2] = nz;
      const stepDist = Math.hypot(nx - prevHeadX, ny - prevHeadY, nz - prevHeadZ);
      const spacing = w.radius * (wGrab > 0 ? 1.45 : 0.95);
      for (let s = 1; s < w.segments.length; s++) {
        const prev = w.segments[s - 1];
        const cur = w.segments[s];
        const vx = prev[0] - cur[0];
        const vy = prev[1] - cur[1];
        const vz = prev[2] - cur[2];
        const dist = Math.hypot(vx, vy, vz);
        if (dist > spacing && dist > 1e-5) {
          const pull = (dist - spacing) / dist;
          cur[0] += vx * pull;
          cur[1] += vy * pull;
          cur[2] += vz * pull;
        }
      }

      w.stepAccum += stepDist;
      if (w.stepAccum >= w.radius * 0.45) {
        w.stepAccum = 0;
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(prevHeadX, prevHeadY, prevHeadZ, 'carve', w.radius, w.strength, w.material, {
            shape: 'cylinder',
            ex: nx,
            ey: ny,
            ez: nz,
            rimMaterial: w.material,
          });
        });
        this.syncGpuVoxelSegmentRegion(prevHeadX, prevHeadY, prevHeadZ, nx, ny, nz, w.radius);
        terrainDirty = true;
      }

      for (let s = 0; s < w.segments.length && wormSegCount < this.MAX_WORM_INSTANCES; s++) {
        const seg = w.segments[s];
        const taper = 1.0 - (s / w.segments.length) * 0.55;
        const sc = Math.max(w.radius * 0.95 * taper, 0.25 * scale);
        this._v1.set(seg[0], seg[1], seg[2]);
        this._euler.set(w.phase + s * 0.3, s * 0.5, 0);
        this._q1.setFromEuler(this._euler);
        this._s1.set(sc, sc, sc);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.wormMesh.setMatrixAt(wormSegCount++, this._m4);
      }
    }
    this.wormMesh.count = wormSegCount;
    if (wormSegCount > 0) this.wormMesh.instanceMatrix.needsUpdate = true;

    // 6. Shockwave Rings & Nuke/Explosion Fireballs
    let shockCount = 0;
    let fbCount = 0;
    for (let i = this.activeShockwaves.length - 1; i >= 0; i--) {
      const sw = this.activeShockwaves[i];
      sw.age += dt;
      if (sw.age >= sw.maxAge) {
        this.activeShockwaves.splice(i, 1);
        continue;
      }
      const p = sw.age / sw.maxAge;
      const easeOut = 1 - Math.pow(1 - p, 3);
      const rad = Math.max(0.1 * scale, sw.maxRadius * easeOut);

      if (shockCount < this.MAX_SHOCKWAVES) {
        this._v1.set(sw.x + sw.nx * 0.25 * scale, sw.y + sw.ny * 0.25 * scale, sw.z + sw.nz * 0.25 * scale);
        this._q1.setFromUnitVectors(this._v3.set(0, 1, 0), this._v2.set(sw.nx, sw.ny, sw.nz));
        this._s1.set(rad, rad * (1 - p * 0.6), rad);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.shockwaveRingMesh.setMatrixAt(shockCount++, this._m4);
      }

      if (sw.hasFireball && fbCount < this.MAX_SHOCKWAVES) {
        const rise = (sw.isNuke ? sw.maxRadius * 0.9 : sw.maxRadius * 0.4) * easeOut;
        const fbScale = Math.max(0.1 * scale, sw.maxRadius * (sw.isNuke ? 0.55 : 0.38) * Math.sin(p * Math.PI));
        this._v1.set(sw.x + sw.nx * rise, sw.y + sw.ny * rise, sw.z + sw.nz * rise);
        this._q1.identity();
        this._s1.set(fbScale, fbScale * (sw.isNuke ? 1.25 : 0.9), fbScale);
        this._m4.compose(this._v1, this._q1, this._s1);
        this.fireballMesh.setMatrixAt(fbCount++, this._m4);
      }
    }
    this.shockwaveRingMesh.count = shockCount;
    this.fireballMesh.count = fbCount;
    if (shockCount > 0) this.shockwaveRingMesh.instanceMatrix.needsUpdate = true;
    if (fbCount > 0) this.fireballMesh.instanceMatrix.needsUpdate = true;

    // 7. Tornados & Black Hole Gravity Vortices
    let vortexInstCount = 0;
    for (let i = this.activeVortices.length - 1; i >= 0; i--) {
      const vx = this.activeVortices[i];
      vx.age += dt;
      if (vx.age >= vx.maxAge) {
        if (vx.kind === 'blackHole') {
          this.planet.recordHistoryAtomic('黑洞坍缩', () => {
            this.planet.applyBrush(vx.x, vx.y, vx.z, 'crater', vx.radius * 0.9, vx.strength * 1.8, vx.material, {
              floorMaterial: MaterialId.Crystal,
            });
          });
          this.syncGpuVoxelLocalRegion(vx.x, vx.y, vx.z, vx.radius * 1.2);
          this.telemetryTimer = 1;
          this.spawnShockwave(vx.x, vx.y, vx.z, vx.nx, vx.ny, vx.nz, vx.radius * 1.8, false, false);
          terrainDirty = true;
        }
        this.activeVortices.splice(i, 1);
        continue;
      }

      if (vx.kind === 'blackHole') {
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid?.applyRadialImpulse(vx.x, vx.y, vx.z, vx.radius * 3.4, -22 * Math.sqrt(scale) * dt * 10, 0);
          this.gpuMultiphaseFluid?.drainWithinRadius(vx.x, vx.y, vx.z, Math.max(vx.radius * 0.45, 0.5 * scale));
        } else {
          this.fluid.applyRadialImpulse(vx.x, vx.y, vx.z, vx.radius * 3.4, -22 * Math.sqrt(scale) * dt * 10, 0);
          this.fluid.drainWithinRadius(vx.x, vx.y, vx.z, Math.max(vx.radius * 0.45, 0.5 * scale));
        }
        vx.carveTimer -= dt;
        if (vx.carveTimer <= 0) {
          vx.carveTimer = 0.35;
          this.planet.runWithoutHistory(() => {
            this.planet.applyBrush(vx.x, vx.y, vx.z, 'paint', vx.radius * 1.1, 1.0, MaterialId.Crystal);
          });
          this.syncGpuVoxelLocalRegion(vx.x, vx.y, vx.z, vx.radius * 1.2);
          terrainDirty = true;
        }
        if (vortexInstCount < this.MAX_VORTEX_INSTANCES) {
          this._v1.set(vx.x + vx.nx * vx.radius * 0.5, vx.y + vx.ny * vx.radius * 0.5, vx.z + vx.nz * vx.radius * 0.5);
          this._euler.set(this.simTimeSec * 7, this.simTimeSec * 4, i);
          this._q1.setFromEuler(this._euler);
          const sc = vx.radius * (0.65 + 0.12 * Math.sin(this.simTimeSec * 12));
          this._s1.set(sc, sc, sc);
          this._m4.compose(this._v1, this._q1, this._s1);
          this.vortexMesh.setMatrixAt(vortexInstCount++, this._m4);
        }
      } else {
        // Tornado: drifts tangentially across planet surface, lifting fluid & scouring dirt
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid?.applySwirlVortex(
            vx.x,
            vx.y,
            vx.z,
            vx.nx,
            vx.ny,
            vx.nz,
            vx.radius * 2.4,
            14 * Math.sqrt(scale) * dt * 10,
            9 * Math.sqrt(scale) * dt * 10,
          );
        } else {
          this.fluid.applySwirlVortex(
            vx.x,
            vx.y,
            vx.z,
            vx.nx,
            vx.ny,
            vx.nz,
            vx.radius * 2.4,
            14 * Math.sqrt(scale) * dt * 10,
            9 * Math.sqrt(scale) * dt * 10,
          );
        }
        vx.carveTimer -= dt;
        if (vx.carveTimer <= 0) {
          vx.carveTimer = 0.25;
          this.planet.runWithoutHistory(() => {
            this.planet.applyBrush(vx.x, vx.y, vx.z, 'carve', vx.radius * 0.55, vx.strength * 0.55, vx.material);
          });
          this.syncGpuVoxelLocalRegion(vx.x, vx.y, vx.z, vx.radius * 0.9);
          terrainDirty = true;
        }
        const rings = 5;
        for (let r = 0; r < rings && vortexInstCount < this.MAX_VORTEX_INSTANCES; r++) {
          const hFrac = r / (rings - 1);
          const h = hFrac * vx.radius * 2.6;
          const swirlAng = this.simTimeSec * 9 + r * 1.1;
          const rScaleRing = vx.radius * (0.28 + hFrac * 0.82);
          this._v1.set(
            vx.x + vx.nx * h + Math.cos(swirlAng) * 0.12 * scale,
            vx.y + vx.ny * h,
            vx.z + vx.nz * h + Math.sin(swirlAng) * 0.12 * scale,
          );
          this._q1.setFromUnitVectors(this._v3.set(0, 1, 0), this._v2.set(vx.nx, vx.ny, vx.nz));
          this._s1.set(rScaleRing, rScaleRing, rScaleRing);
          this._m4.compose(this._v1, this._q1, this._s1);
          this.vortexMesh.setMatrixAt(vortexInstCount++, this._m4);
        }
      }
    }
    this.vortexMesh.count = vortexInstCount;
    if (vortexInstCount > 0) this.vortexMesh.instanceMatrix.needsUpdate = true;

    if (terrainDirty) {
      if (!this.isOfflineRendering) {
        this.updateChunksWithLod(36);
        this.updateHighResStreaming(null, 44);
      }
      this.waterMeshDirty = true;
    }
    return { grabbedCount, beamForceN, gravityWeightN, loadRatioSum, peakSpeedMs };
  }

  public resetPlayerToSpawn(): void {
    const [sx, sy, sz] = this.planet.spawnPosition;
    this.playerPos.set(sx, sy, sz);
    this.playerVel.set(0, 0, 0);
    this.playerUp.copy(this.playerPos).normalize();
    this.playerFwd.set(0, 0, -1);
    parallelTransportTangentFrame(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.playerFwd,
      this._upLike,
      this._fwdLike,
      this._rightLike,
    );
    this.playerUp.set(this._upLike.x, this._upLike.y, this._upLike.z);
    this.playerFwd.set(this._fwdLike.x, this._fwdLike.y, this._fwdLike.z);
    this.playerRight.set(this._rightLike.x, this._rightLike.y, this._rightLike.z);

    const metrics = this.getPlayerMetrics();
    const scale = this.getPlanetScale();
    if (metrics.footRadius > 0.36 * scale) {
      this.playerPos.addScaledVector(this.playerUp, metrics.footRadius - 0.36 * scale);
    }
    this.camPitch = 0.24;
    this.firstPersonPitch = 0.08;
    this.camDistance = metrics.defaultExplorerCamDist;
    const initBasis = transportCameraForwardOnSphere(
      [this.playerUp.x, this.playerUp.y, this.playerUp.z],
      [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z],
      -0.35,
    );
    this.explorerCamFwd.set(
      initBasis.forward[0],
      initBasis.forward[1],
      initBasis.forward[2],
    );
    this.explorerCamAnchor.copy(this.playerPos);

    const horiz = Math.cos(this.camPitch) * this.camDistance;
    const vert = Math.sin(this.camPitch) * this.camDistance + metrics.shoulderLift;
    this.camPosSmooth
      .copy(this.playerPos)
      .addScaledVector(this.playerUp, vert)
      .addScaledVector(this.explorerCamFwd, -horiz);
    this.camLookSmooth.copy(this.playerPos).addScaledVector(this.playerUp, metrics.lookLift);
    if (this.camera) {
      this.camera.position.copy(this.camPosSmooth);
      this.camera.up.copy(this.playerUp);
      this.camera.lookAt(this.camLookSmooth);
    }
    this.syncFpsPoseFromActiveCamera();
    this.syncPlayerTransform();
  }

  private syncFpsPoseFromActiveCamera(): void {
    this.fpsPos.copy(this.camPosSmooth);
    this._v1.copy(this.camLookSmooth).sub(this.camPosSmooth);
    if (this._v1.lengthSq() > 1e-4) {
      this._v1.normalize();
      this.fpsYaw = Math.atan2(-this._v1.x, -this._v1.z);
      this.fpsPitch = clamp(Math.asin(clamp(this._v1.y, -0.99, 0.99)), -1.45, 1.45);
      this.fpsFwdVec.copy(this._v1);
      if (this.camera) {
        this.fpsUpVec.copy(this.camera.up).normalize();
      } else {
        this.fpsUpVec.set(0, 1, 0);
      }
      const basis = stepFreeFlightBasis(
        [this.fpsFwdVec.x, this.fpsFwdVec.y, this.fpsFwdVec.z],
        [this.fpsUpVec.x, this.fpsUpVec.y, this.fpsUpVec.z],
        0,
        0,
      );
      this.fpsFwdVec.set(basis.forward[0], basis.forward[1], basis.forward[2]);
      this.fpsUpVec.set(basis.up[0], basis.up[1], basis.up[2]);
    }
  }

  private raycastDetailAnchor(preferPointer: boolean): boolean {
    if (!this.camera) return false;
    let hit = preferPointer && this.pointerActive ? this.raycastFromPointer() : null;
    if (!hit || !hit.hit) {
      this.raycaster.setFromCamera(this._v2Center, this.camera);
      const orig = this.raycaster.ray.origin;
      const dir = this.raycaster.ray.direction;
      hit = this.planet.raycastTerrain(
        orig.x,
        orig.y,
        orig.z,
        dir.x,
        dir.y,
        dir.z,
        this.planet.worldHalf * 5.0,
      );
    }
    if (hit.hit) {
      this.detailTarget.set(hit.x, hit.y, hit.z);
      this.detailNormal.set(hit.nx, hit.ny, hit.nz).normalize();
      return true;
    }
    return false;
  }

  private initDetailCamera(preferPointer = false): void {
    const scale = this.getPlanetScale();
    if (!this.raycastDetailAnchor(preferPointer)) {
      const refDir = this._v1.copy(this.camPosSmooth);
      if (refDir.lengthSq() < 1e-4) refDir.set(0, 1, 0);
      else refDir.normalize();
      const surfR = this.planet.findSurfaceRadiusAlongRay(refDir.x, refDir.y, refDir.z);
      this.detailTarget.copy(refDir).multiplyScalar(surfR);
      this.detailNormal.copy(refDir);
    }

    const offset = this._v1.copy(this.camPosSmooth).sub(this.detailTarget);
    const rawDist = offset.length();
    this.detailViewDist = clamp(
      rawDist > this.planet.nativeVoxelSize * 2 ? rawDist : 14 * scale,
      Math.max(this.planet.nativeVoxelSize * 4, 0.25 * scale),
      this.planet.baseRadius * 4.5,
    );

    if (rawDist > 1e-4) {
      offset.divideScalar(rawDist);
      const upProj = clamp(offset.dot(this.detailNormal), 0.12, 0.995);
      this.detailPitch = clamp(Math.asin(upProj), 0.14, 1.44);
      const fwdToTarget = this._v2.copy(offset).negate();
      const basis = transportCameraForwardOnSphere(
        [this.detailNormal.x, this.detailNormal.y, this.detailNormal.z],
        [fwdToTarget.x, fwdToTarget.y, fwdToTarget.z],
        0,
      );
      this.detailBasisFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);
    } else {
      this.detailPitch = 0.58;
      const basis = transportCameraForwardOnSphere(
        [this.detailNormal.x, this.detailNormal.y, this.detailNormal.z],
        [this.detailBasisFwd.x, this.detailBasisFwd.y, this.detailBasisFwd.z],
        0,
      );
      this.detailBasisFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);
    }
  }

  private initLandingCamera(): void {
    const scale = this.getPlanetScale();
    this.landingStage = 'selecting';
    this.landingHasHover = false;
    const refDir = this._v1.copy(this.camPosSmooth);
    const dist = Math.max(refDir.length(), this.planet.baseRadius * 2.25);
    if (refDir.lengthSq() > 1e-4) {
      refDir.normalize();
      this.landingOrbitYaw = Math.atan2(refDir.z, refDir.x);
      this.landingOrbitPitch = clamp(Math.asin(clamp(refDir.y, -0.95, 0.95)), -1.35, 1.35);
    } else {
      this.landingOrbitYaw = this.orbitYaw;
      this.landingOrbitPitch = this.orbitPitch;
    }
    this.landingOrbitDist = clamp(
      Math.max(dist, this.planet.baseRadius * 2.15),
      this.planet.baseRadius * 1.45,
      80 * scale,
    );
    this.syncOrbitTrackballFromAngles();
  }

  private initPerspectiveCamera(): void {
    const scale = this.getPlanetScale();
    const lookDir = this._v1.copy(this.camLookSmooth).sub(this.camPosSmooth);
    if (lookDir.lengthSq() > 1e-4 && this.camera) {
      const hit = this.planet.raycastTerrain(
        this.camPosSmooth.x,
        this.camPosSmooth.y,
        this.camPosSmooth.z,
        lookDir.normalize().x,
        lookDir.y,
        lookDir.z,
        this.planet.worldHalf * 4.5,
      );
      if (hit.hit) {
        this.perspTarget.set(hit.x, hit.y, hit.z);
      } else {
        this.perspTarget.set(0, 0, 0);
      }
    } else {
      this.perspTarget.set(0, 0, 0);
    }

    const offset = this._v2.copy(this.camPosSmooth).sub(this.perspTarget);
    const dist = offset.length();
    this.perspDist = clamp(
      dist > 0.2 * scale ? dist : 28 * scale,
      Math.max(this.planet.nativeVoxelSize * 6, 0.05 * scale),
      120 * scale,
    );
    if (dist > 1e-4) {
      offset.divideScalar(dist);
      this.perspYaw = Math.atan2(offset.z, offset.x);
      this.perspPitch = clamp(Math.asin(clamp(offset.y, -0.99, 0.99)), -1.42, 1.42);
    }
    this.syncOrbitTrackballFromAngles();
  }

  public reselectLandingSite(): void {
    if (this.config.cameraMode !== 'landing') {
      this.updateConfig({ cameraMode: 'landing' });
      return;
    }
    const scale = this.getPlanetScale();
    const wasLanded = this.landingStage === 'landed';
    this.landingStage = 'selecting';
    this.landingHasHover = false;
    const refDir = this._v1.copy(wasLanded ? this.landingPos : this.camPosSmooth);
    if (refDir.lengthSq() > 1e-4) {
      refDir.normalize();
      this.landingOrbitYaw = Math.atan2(refDir.z, refDir.x);
      this.landingOrbitPitch = clamp(Math.asin(clamp(refDir.y, -0.95, 0.95)), -1.35, 1.35);
    }
    this.landingOrbitDist = Math.max(this.planet.baseRadius * 2.35, 30 * scale);
    this.syncOrbitTrackballFromAngles();
  }

  public focusCameraAtPointer(): void {
    if (this.phase !== 'playing') return;
    const hit = this.raycastFromPointer();
    if (this.config.cameraMode === 'detail') {
      if (hit.hit) {
        this.detailTarget.set(hit.x, hit.y, hit.z);
        this.detailNormal.set(hit.nx, hit.ny, hit.nz).normalize();
      } else {
        this.raycastDetailAnchor(false);
      }
    } else if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      if (hit.hit) {
        this.perspTarget.set(hit.x, hit.y, hit.z);
        this.perspDist = Math.min(
          this.perspDist,
          Math.max(this.planet.baseRadius * 0.95, this.camera.position.distanceTo(this.perspTarget)),
        );
      } else {
        this.perspTarget.set(0, 0, 0);
      }
    }
  }

  public cancelGeneration(): void {
    this.generationToken++;
    this.isGenerating = false;
  }

  private async prewarmHighResAsync(
    onProgress: (fraction: number, detail: string) => void,
    shouldAbort: () => boolean,
  ): Promise<boolean> {
    if (!this.planet.isHighResStreaming) return true;
    this.updateCamera(1.0);
    const maxPasses = 120;
    let sliceStart = performance.now();
    let initialPending = 0;
    for (let pass = 0; pass < maxPasses; pass++) {
      if (shouldAbort()) return false;
      const batch = this.updateHighResStreaming(null, 48);
      if (!batch) break;
      if (pass === 0) {
        initialPending = Math.max(1, batch.pendingTotal + batch.rebuiltMeshes.length);
      }
      if (batch.pendingTotal === 0) break;
      if (pass >= 60 && batch.globeBuiltComplete && batch.pendingTotal < 120) break;
      if (performance.now() - sliceStart >= 8 || pass === maxPasses - 1) {
        const done = Math.max(1, initialPending - batch.pendingTotal);
        const frac = clamp(done / initialPending, 0.05, 0.99);
        onProgress(frac, `流式构建高分辨率半球表面区块 (剩余 ${batch.pendingTotal})`);
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (shouldAbort()) return false;
        sliceStart = performance.now();
      }
    }
    return true;
  }

  private async rebuildAllChunksAsync(
    onProgress: (fraction: number, detail: string) => void,
    shouldAbort: () => boolean,
  ): Promise<boolean> {
    this.clearHighResMeshes();
    this.ensureMacroChunkCapacity();
    const total = this.planet.totalChunks;
    for (let i = 0; i < total; i++) {
      const existing = this.chunkMeshes[i];
      if (existing) {
        this.scene.remove(existing);
        existing.geometry.dispose();
        this.chunkMeshes[i] = null;
      }
    }
    this.chunkLod.fill(-1);
    this.planet.dirtyChunks.fill(0);

    const n = this.planet.chunksPerAxis;
    const nonUniform = this.planet.nonUniformChunks;
    const tasks: Array<{ ci: number; cx: number; cy: number; cz: number; lod: ChunkLodLevel; prio: number }> = [];
    for (let cz = 0; cz < n; cz++) {
      for (let cy = 0; cy < n; cy++) {
        for (let cx = 0; cx < n; cx++) {
          const ci = this.planet.chunkIndex(cx, cy, cz);
          if (nonUniform[ci] === 0) continue;
          const lod = this.desiredLodForChunk(ci);
          const dx = this.camera.position.x - this.chunkCenters[ci * 3];
          const dy = this.camera.position.y - this.chunkCenters[ci * 3 + 1];
          const dz = this.camera.position.z - this.chunkCenters[ci * 3 + 2];
          tasks.push({ ci, cx, cy, cz, lod, prio: dx * dx + dy * dy + dz * dz });
        }
      }
    }
    tasks.sort((a, b) => a.prio - b.prio);

    let sliceStart = performance.now();
    let builtVerts = 0;
    for (let i = 0; i < tasks.length; i++) {
      if (shouldAbort()) return false;
      const { ci, cx, cy, cz, lod } = tasks[i];
      this.planet.dirtyChunks[ci] = 0;
      this.chunkLod[ci] = lod;

      const smoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
      const smoothOpts = {
        isoLevel: clampIsoSurfaceLevel(this.config.isoSurfaceLevel),
        relaxation: clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation),
      };
      const data =
        this.config.terrainRenderMode === 'blocky'
          ? this.planet.extractBlockyChunkMesh(cx, cy, cz, lod)
          : this.planet.extractChunkMesh(cx, cy, cz, lod, smoothAlgo, smoothOpts);

      if (data.vertexCount > 0) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(data.positions, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(data.normals, 3));
        geo.setAttribute('color', new THREE.BufferAttribute(data.colors, 3));
        geo.setAttribute('aMatProps', new THREE.BufferAttribute(data.matProps, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2));
        geo.computeBoundingSphere();

        const mesh = new THREE.Mesh(geo, this.terrainMaterial);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        mesh.visible =
          !this.isAnyGpuVoxelMeshActive() &&
          (!this.planet.isHighResStreaming || !this.lastHighResHideMacro);
        this.scene.add(mesh);
        this.chunkMeshes[ci] = mesh;
        builtVerts += data.vertexCount;
        this.totalTerrainVertices = builtVerts;
      }

      if (performance.now() - sliceStart >= 8 || i === tasks.length - 1) {
        onProgress((i + 1) / tasks.length, `提取表面区块网格 ${i + 1}/${tasks.length}`);
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
        if (shouldAbort()) return false;
        sliceStart = performance.now();
      }
    }

    let verts = 0;
    let c0 = 0;
    let c1 = 0;
    let c2 = 0;
    let culled = 0;
    for (let i = 0; i < total; i++) {
      const m = this.chunkMeshes[i];
      if (!m) {
        culled++;
      } else {
        verts += m.geometry.getAttribute('position').count;
        const l = this.chunkLod[i];
        if (l === 0) c0++;
        else if (l === 1) c1++;
        else c2++;
      }
    }
    this.totalTerrainVertices = verts;
    this.lodCounts = [c0, c1, c2, culled];
    this.activeChunks = c0 + c1 + c2;
    this.chunkBoundsDirty = true;
    return true;
  }

  public async generateWorldAsync(
    seedOrConfig?: number | Partial<PlanetSeedConfig>,
    onProgress?: (progress: GenerationProgress) => void,
  ): Promise<boolean> {
    const token = ++this.generationToken;
    const shouldAbort = () => this.isDisposed || this.generationToken !== token;
    this.isGenerating = true;

    const targetSeed: number | Partial<PlanetSeedConfig> =
      seedOrConfig !== undefined
        ? seedOrConfig
        : {
            ...this.planet.seedConfig,
            seed: Math.floor(100000 + Math.random() * 899999),
          };

    const previewSeed =
      typeof targetSeed === 'number'
        ? targetSeed
        : (targetSeed.seed ?? this.planet.seedConfig.seed);
    const previewRadius =
      typeof targetSeed === 'number'
        ? this.planet.seedConfig.radius
        : (targetSeed.radius ?? this.planet.seedConfig.radius);
    const previewVoxelRes =
      typeof targetSeed === 'number'
        ? this.planet.seedConfig.voxelRadius
        : (targetSeed.voxelRadius ?? this.planet.seedConfig.voxelRadius);

    const emit = (
      percent: number,
      stage: string,
      detail: string,
      extra?: Partial<GenerationProgress>,
    ) => {
      if (shouldAbort()) return;
      onProgress?.({
        active: true,
        percent: clamp(Math.round(percent), 0, 100),
        stage,
        detail,
        seed: previewSeed,
        radius: previewRadius,
        voxelRadius: previewVoxelRes,
        waterParticles: this.fluid.activeCount,
        terrainVertices: this.totalTerrainVertices,
        ...extra,
      });
    };

    try {
      let lastPreviewRenderMs = 0;
      const renderGenFrame = (force = false) => {
        if (!this.renderer || !this.scene || !this.camera || shouldAbort()) return;
        const now = performance.now();
        if (!force && now - lastPreviewRenderMs < 50) return;
        lastPreviewRenderMs = now;
        this.simTimeSec += 0.04;
        this.simTimeNode.value = this.simTimeSec;
        this.titleAngle += 0.055;
        if (this.genCoreGroup && this.genCoreGroup.visible) {
          this.genCoreGroup.rotation.y += 0.08;
          this.genCoreGroup.rotation.x = Math.sin(this.simTimeSec * 0.8) * 0.18;
        }
        const camR = Math.max(previewRadius, 4);
        this.camera.position.set(
          Math.cos(this.titleAngle) * 2.75 * camR,
          0.82 * camR,
          Math.sin(this.titleAngle) * 2.75 * camR,
        );
        this.camera.up.set(0, 1, 0);
        this.camera.lookAt(0, 0, 0);
        this.updateDynamicShadowFrustum(0, 0, 0, 2.75 * camR);
        this.renderActiveScene();
      };

      // Clear previous terrain & activate visual planetary core accretion rig on open 3D canvas
      this.clearHighResMeshes();
      for (let i = 0; i < this.chunkMeshes.length; i++) {
        const m = this.chunkMeshes[i];
        if (m) {
          this.scene?.remove(m);
          m.geometry.dispose();
          this.chunkMeshes[i] = null;
        }
      }
      this.totalTerrainVertices = 0;
      this.fluid.clear();
      this.rebuildWaterMesh();
      this.lastSeaHidden = false;
      this.updateSplashInstances();
      this.setPlanetRigVisible(false);
      if (this.genCoreGroup) {
        this.genCoreGroup.visible = true;
        this.genCoreGroup.scale.setScalar(Math.max(previewRadius * 0.34, 0.5));
      }

      const targetGenMode = typeof targetSeed === 'object' ? targetSeed.generatorMode : undefined;
      emit(
        2,
        targetGenMode === 'classic_noise' ? '初始化噪声地形场' : '解算球面板块与地质构造场',
        targetGenMode === 'classic_noise'
          ? '构建 3D 连续噪声与陨坑上下文'
          : '构建斐波那契球面格网、欧拉极板块碰撞、水系汇流与撞击坑',
        { phaseIndex: 0 },
      );
      renderGenFrame(true);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (shouldAbort()) return false;

      const okVoxel = await this.planet.generatePlanetAsync(
        targetSeed,
        (fraction, detail) => {
          if (this.genCoreGroup) {
            this.genCoreGroup.scale.setScalar(previewRadius * (0.34 + fraction * 0.62));
          }
          emit(4 + fraction * 36, '合成体素密度场', detail, { phaseIndex: 0 });
          renderGenFrame();
        },
        shouldAbort,
      );
      if (!okVoxel || shouldAbort()) return false;

      if (this.genCoreGroup) {
        // Keep glowing planetary core visible beneath emerging crust chunks until surface seals
        this.genCoreGroup.scale.setScalar(previewRadius * 0.72);
      }
      this.rebuildChunkCenters();
      this.syncScaleDependentRig();
      this.resetPlayerToSpawn();
      // Reveal atmosphere shells & incremental terrain emergence live in 3D
      this.setPlanetRigVisible(true);

      const estNonUniform = Math.max(1, this.planet.nonUniformChunks.reduce((acc, v) => acc + (v > 0 ? 1 : 0), 0));
      const okMesh = await this.rebuildAllChunksAsync((fraction, detail) => {
        emit(40 + fraction * 28, '提取分块等值面几何', detail, {
          phaseIndex: 1,
          builtChunks: Math.round(fraction * estNonUniform),
          totalChunks: estNonUniform,
        });
        renderGenFrame(fraction >= 0.99);
      }, shouldAbort);
      if (!okMesh || shouldAbort()) return false;

      if (this.genCoreGroup) {
        this.genCoreGroup.visible = false;
      }

      const useGpuFluidAtSpawn =
        this.isHardwareWebGpu() &&
        !this.gpuFluidFaulted &&
        (this.config.gpuMultiphaseFluidEnabled ?? true);
      let lastWaterVisualMs = 0;
      const okFluid = await this.fluid.seedInitialLakesAsync(
        this.planet,
        (fraction, detail) => {
          const now = performance.now();
          if (!useGpuFluidAtSpawn && (now - lastWaterVisualMs >= 90 || fraction >= 0.99)) {
            this.rebuildWaterMesh();
            this.updateSplashInstances();
            lastWaterVisualMs = now;
            renderGenFrame(fraction >= 0.99);
          }
          emit(68 + fraction * 16, '注水与静水压平衡', detail, {
            phaseIndex: 2,
          });
        },
        shouldAbort,
        { skipCpuSettle: useGpuFluidAtSpawn },
      );
      if (!okFluid || shouldAbort()) return false;

      if (useGpuFluidAtSpawn) {
        this.fluid.clear();
        this.waterMesh.visible = false;
        this.splashMesh.visible = false;
        this.splashMesh.count = 0;
        this.syncOceanSeaMeshScale();
        emit(85, 'GPU 流体管线预备', '准备 WebGPU Compute 多相流体粒子', { phaseIndex: 2 });
      } else {
        emit(85, '合成地表水体网格', '提取平滑水面与流体粒子', { phaseIndex: 2 });
        this.rebuildWaterMesh();
        this.updateSplashInstances();
      }
      renderGenFrame(true);
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      if (shouldAbort()) return false;

      const okHiRes = await this.prewarmHighResAsync((fraction, detail) => {
        emit(86 + fraction * 13, '构建全视角高分辨率表面', detail, { phaseIndex: 3 });
        renderGenFrame();
      }, shouldAbort);
      if (!okHiRes || shouldAbort()) return false;

      this.gravitySandbox.updatePlanetParams(this.getGravityParams());
      this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
      this.refreshGravityVisualizer();
      this.syncGravitySandboxVisuals();
      this.initLifecycleFromCurrentPlanet();
      this.bindMetabolismToCurrentPlanet();
      this.hasWorld = true;
      this.syncGpuPipelinesFullPlanet();
      this.setPlanetRigVisible(true);
      this.telemetryTimer = 1;
      if (this.renderer) {
        this.emitTelemetrySnapshot();
      }
      emit(100, '星球生成完毕', '进入行星表面工作区', { phaseIndex: 3 });
      return true;
    } finally {
      if (this.genCoreGroup) {
        this.genCoreGroup.visible = false;
      }
      if (this.generationToken === token) {
        this.isGenerating = false;
      }
    }
  }

  public async applySavePayloadAsync(
    payload: PlanetSavePayload,
    onProgress?: (progress: GenerationProgress) => void,
  ): Promise<boolean> {
    const token = ++this.generationToken;
    const shouldAbort = () => this.isDisposed || this.generationToken !== token;
    this.isGenerating = true;

    const cfg = payload.planet.seedConfig;
    const emit = (percent: number, stage: string, detail: string) => {
      if (shouldAbort()) return;
      onProgress?.({
        active: true,
        percent: clamp(Math.round(percent), 0, 100),
        stage,
        detail,
        seed: cfg.seed,
        radius: cfg.radius,
        voxelRadius: cfg.voxelRadius ?? 18,
      });
    };

    try {
      emit(10, '读取持久化体素存档', `恢复种子 #${cfg.seed} 体素与修改块`);
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (shouldAbort()) return false;

      this.lastSeaHidden = false;
      this.planet.importSnapshot(payload.planet);
      this.rebuildChunkCenters();
      this.syncScaleDependentRig();
      const useGpuFluidAtLoad =
        this.isHardwareWebGpu() &&
        !this.gpuFluidFaulted &&
        (this.config.gpuMultiphaseFluidEnabled ?? true);
      if (useGpuFluidAtLoad) {
        this.fluid.clear();
        this.waterMesh.visible = false;
        this.splashMesh.visible = false;
        this.splashMesh.count = 0;
      } else {
        this.fluid.importState(payload.fluid);
      }

      if (payload.playerPos) {
        this.playerPos.set(payload.playerPos[0], payload.playerPos[1], payload.playerPos[2]);
      } else {
        this.resetPlayerToSpawn();
      }
      if (payload.playerFwd) {
        this.playerFwd.set(payload.playerFwd[0], payload.playerFwd[1], payload.playerFwd[2]).normalize();
      }
      this.playerVel.set(0, 0, 0);
      this.syncPlayerTransform();

      const okMesh = await this.rebuildAllChunksAsync((fraction, detail) => {
        emit(20 + fraction * 58, '重建存档区块网格', detail);
      }, shouldAbort);
      if (!okMesh || shouldAbort()) return false;

      emit(80, '重建水面与流体系统', '恢复 SPH 流体粒子');
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
      if (shouldAbort()) return false;

      if (!useGpuFluidAtLoad) {
        this.rebuildWaterMesh();
        this.updateSplashInstances();
      }

      const okHiRes = await this.prewarmHighResAsync((fraction, detail) => {
        emit(82 + fraction * 16, '重建全视角高分辨率表面', detail);
      }, shouldAbort);
      if (!okHiRes || shouldAbort()) return false;

      this.updateConfig({
        gravityScale: payload.gravityScale ?? this.config.gravityScale,
        sunElevationDeg: payload.sunElevationDeg ?? this.config.sunElevationDeg,
        sunAzimuthDeg: payload.sunAzimuthDeg ?? this.config.sunAzimuthDeg,
      });
      this.gravitySandbox.updatePlanetParams(this.getGravityParams());
      this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
      this.refreshGravityVisualizer();
      this.syncGravitySandboxVisuals();
      this.initLifecycleFromCurrentPlanet(payload.lifecycle);
      this.bindMetabolismToCurrentPlanet();
      this.hasWorld = true;
      this.syncGpuPipelinesFullPlanet({ skipFluidReseed: true });
      if (useGpuFluidAtLoad && this.gpuMultiphaseFluid?.gpuHealthy) {
        this.gpuMultiphaseFluid.importFromCpuSnapshot(payload.fluid);
        if (payload.fluid.activeCount > 0 && this.renderer) {
          this.gpuMultiphaseFluid.preSettle(this.renderer, 6);
          if (!this.gpuMultiphaseFluid.gpuHealthy) {
            this.fallbackFluidToCpuOnFault();
          }
        }
        this.syncGpuVoxelMeshVisibility();
      }
      this.setPlanetRigVisible(true);
      this.telemetryTimer = 1;
      emit(100, '存档恢复完成', '进入行星表面工作区');
      return true;
    } finally {
      if (this.generationToken === token) {
        this.isGenerating = false;
      }
    }
  }

  public resetPlanet(seedOrConfig?: number | Partial<PlanetSeedConfig>): void {
    this.lastSeaHidden = false;
    const targetSeed =
      seedOrConfig !== undefined
        ? seedOrConfig
        : {
            ...this.planet.seedConfig,
            seed: Math.floor(100000 + Math.random() * 899999),
          };
    this.planet.generatePlanet(targetSeed);
    this.rebuildChunkCenters();
    this.syncScaleDependentRig();
    this.resetPlayerToSpawn();
    this.rebuildAllChunks();
    const useGpuFluidAtSpawn =
      this.isHardwareWebGpu() &&
      !this.gpuFluidFaulted &&
      (this.config.gpuMultiphaseFluidEnabled ?? true);
    if (useGpuFluidAtSpawn) {
      this.fluid.clear();
      this.waterMesh.visible = false;
      this.splashMesh.visible = false;
      this.splashMesh.count = 0;
      this.syncOceanSeaMeshScale();
    } else {
      this.fluid.seedInitialLakes(this.planet);
      this.rebuildWaterMesh();
      this.updateSplashInstances();
    }
    this.gravitySandbox.updatePlanetParams(this.getGravityParams());
    this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
    this.refreshGravityVisualizer();
    this.syncGravitySandboxVisuals();
    this.initLifecycleFromCurrentPlanet();
    this.bindMetabolismToCurrentPlanet();
    this.hasWorld = true;
    this.syncGpuPipelinesFullPlanet({ skipFluidReseed: !useGpuFluidAtSpawn });
    this.terrainMeshForceDirty = true;
    this.setPlanetRigVisible(true);
    this.telemetryTimer = 1;
    if (this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public stepSimulationOnce(): void {
    this.pendingSingleStep = true;
    if (this.hasWorld && this.renderer) {
      this.telemetryTimer = 1;
    }
  }

  private getResolvedSimSubsystems(): SimulationSubsystemsConfig {
    return resolveSimSubsystems(this.config.simSubsystems);
  }

  private isSubsystemEnabled(id: SimulationSubsystemId): boolean {
    return this.config.simSubsystems?.[id] ?? DEFAULT_SIM_SUBSYSTEMS[id];
  }

  public regenerateWithSeed(seedConfig: PlanetSeedConfig): void {
    this.resetPlanet(seedConfig);
  }

  public clearWater(): void {
    this.lastSeaHidden = true;
    this.fluid.clear();
    this.gpuMultiphaseFluid?.clear();
    this.clearDynamicEntities();
    this.updateSplashInstances();
    this.rebuildWaterMesh();
  }

  public getVoxelStats(): VoxelFormatStats {
    return this.planet.getVoxelStats();
  }

  public getEffectiveRenderQuality(): RenderQualityConfig {
    return { ...this.config.renderQuality };
  }

  public getPlayerPosition(): [number, number, number] {
    return [this.playerPos.x, this.playerPos.y, this.playerPos.z];
  }

  public exportSavePayload(id: string, name: string): PlanetSavePayload {
    const fluidState =
      this.isGpuMultiphaseFluidActive() && this.gpuMultiphaseFluid
        ? this.gpuMultiphaseFluid.exportCpuSnapshot(MAX_FLUID_PARTICLES)
        : this.fluid.exportState();
    return {
      id,
      name,
      updatedAt: Date.now(),
      planet: this.planet.exportSnapshot(),
      fluid: fluidState,
      playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      playerFwd: [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z],
      gravityScale: this.config.gravityScale,
      sunElevationDeg: this.config.sunElevationDeg,
      sunAzimuthDeg: this.config.sunAzimuthDeg,
      lifecycle: this.getLifecycleState(),
    };
  }

  public applySavePayload(payload: PlanetSavePayload): void {
    this.lastSeaHidden = false;
    this.planet.importSnapshot(payload.planet);
    this.rebuildChunkCenters();
    this.syncScaleDependentRig();
    const useGpuFluidAtLoad =
      this.isHardwareWebGpu() &&
      !this.gpuFluidFaulted &&
      (this.config.gpuMultiphaseFluidEnabled ?? true);
    if (useGpuFluidAtLoad) {
      this.fluid.clear();
      this.waterMesh.visible = false;
      this.splashMesh.visible = false;
      this.splashMesh.count = 0;
    } else {
      this.fluid.importState(payload.fluid);
    }

    if (payload.playerPos) {
      this.playerPos.set(payload.playerPos[0], payload.playerPos[1], payload.playerPos[2]);
    } else {
      this.resetPlayerToSpawn();
    }
    if (payload.playerFwd) {
      this.playerFwd.set(payload.playerFwd[0], payload.playerFwd[1], payload.playerFwd[2]).normalize();
    }
    this.playerVel.set(0, 0, 0);
    this.syncPlayerTransform();

    this.rebuildAllChunks();
    if (!useGpuFluidAtLoad) {
      this.rebuildWaterMesh();
      this.updateSplashInstances();
    }

    this.updateConfig({
      gravityScale: payload.gravityScale ?? this.config.gravityScale,
      sunElevationDeg: payload.sunElevationDeg ?? this.config.sunElevationDeg,
      sunAzimuthDeg: payload.sunAzimuthDeg ?? this.config.sunAzimuthDeg,
    });
    this.gravitySandbox.updatePlanetParams(this.getGravityParams());
    this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
    this.refreshGravityVisualizer();
    this.syncGravitySandboxVisuals();
    this.initLifecycleFromCurrentPlanet(payload.lifecycle);
    this.bindMetabolismToCurrentPlanet();
    this.hasWorld = true;
    this.syncGpuPipelinesFullPlanet({ skipFluidReseed: true });
    if (useGpuFluidAtLoad && this.gpuMultiphaseFluid?.gpuHealthy) {
      this.gpuMultiphaseFluid.importFromCpuSnapshot(payload.fluid);
      if (payload.fluid.activeCount > 0 && this.renderer) {
        this.gpuMultiphaseFluid.preSettle(this.renderer, 6);
        if (!this.gpuMultiphaseFluid.gpuHealthy) {
          this.fallbackFluidToCpuOnFault();
        }
      }
      this.syncGpuVoxelMeshVisibility();
    }
    this.setPlanetRigVisible(true);
    this.telemetryTimer = 1;
  }

  public setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (this.playerGroup) {
      this.playerGroup.visible =
        this.hasWorld && phase !== 'title' && this.config.cameraMode !== 'firstPerson';
    }
    if (phase !== 'playing') {
      this.keys.clear();
      this.isSculpting = false;
      this.planet.commitHistoryStroke();
      this.isDraggingOrbit = false;
      this.releaseTractorBeam();
      if (this.brushPreview) {
        this.brushPreview.visible = false;
      }
    }
  }

  private syncEnvironmentUniforms(): void {
    const atmo = this.getEffectiveAtmosphere();
    const th = this.getEffectiveThermal();
    this.isBlockyNode.value = this.config.terrainRenderMode === 'blocky' ? 1.0 : 0.0;
    this.voxelEdgesNode.value = this.config.voxelEdges ? 1.0 : 0.0;
    this.overlayModeNode.value =
      this.config.terrainOverlay === 'temperature'
        ? 1.0
        : this.config.terrainOverlay === 'density'
          ? 2.0
          : this.config.terrainOverlay === 'metabolism'
            ? 3.0
            : this.config.terrainOverlay === 'pressure'
              ? 4.0
              : 0.0;

    this.atmoEnabledNode.value = atmo.enabled ? 1.0 : 0.0;
    this.atmoDensityNode.value = atmo.surfacePressureAtm;
    this.rayleighNode.value = atmo.rayleighStrength;
    this.mieNode.value = atmo.mieHaze;
    this.cloudCoverNode.value = atmo.cloudCover;
    this.windSpeedNode.value = atmo.windSpeed;
    this.scaleHeightNode.value = Math.max(0.02, atmo.scaleHeightRatio);
    this.greenhouseNode.value = computeGreenhouseBoostC(atmo);

    this.solarRatioNode.value = Math.max(
      0.0,
      (th.solarIrradiance / 1361.0) * this.activeSolarIntensity,
    );
    this.solarIntensityNode.value = clamp(this.activeSolarIntensity, 0.05, 4.5);
    if (this.sunLight && !this.directorTimelineLocked) {
      this.sunLight.intensity = 3.25 * clamp(this.activeSolarIntensity, 0.05, 4.5);
    }
    this.coreTempNode.value = th.coreTempC;
    this.lapseRateNode.value = th.lapseRateCPerScale;

    if (this.cloudShellMesh) {
      this.cloudShellMesh.visible = atmo.enabled && atmo.cloudCover > 0.01;
      const cloudRScale =
        (this.planet.baseRadius * (1 + atmo.cloudAltitudeRatio)) / 15.2;
      this.cloudShellMesh.scale.setScalar(cloudRScale);
    }
    if (this.cloudPuffsMesh) {
      this.cloudPuffsMesh.visible = atmo.enabled && atmo.cloudCover > 0.04;
    }
    if (this.atmoMesh) {
      this.atmoMesh.visible = atmo.enabled && atmo.surfacePressureAtm > 0.005;
      const atmoHeightScale =
        1.0 + Math.max(0.05, atmo.scaleHeightRatio) * 1.4;
      this.atmoMesh.scale.setScalar(
        this.getPlanetScale() * (atmoHeightScale / 1.196),
      );
    }
    if (this.atmoInnerMesh) {
      this.atmoInnerMesh.visible = atmo.enabled && atmo.surfacePressureAtm > 0.005;
    }

    const rq = this.config.renderQuality;
    this.pbrEnhancedNode.value = rq.pbrEnhanced ? 1.0 : 0.0;
    this.pbrReliefDepthNode.value = rq.pbrReliefDepth ?? (rq.pbrEnhanced ? 1.15 : 0.0);
    this.nativeVoxelSizeNode.value = this.planet.nativeVoxelSize;
    this.volFogEnabledNode.value = rq.volumetricFog ? 1.0 : 0.0;
    this.atmoScatterEnabledNode.value = rq.atmoScattering ? 1.0 : 0.0;
    this.volStepsNode.value = rq.volumetricSteps;
    this.contactShadowNode.value = rq.contactShadows ? 1.0 : 0.0;
    this.bloomEnabledNode.value = rq.bloomEnabled ? 1.0 : 0.0;
    const volumetricActive =
      Boolean(this.renderPipeline) &&
      !this.pipelineFailed &&
      (rq.atmoScattering || rq.volumetricFog);
    this.legacyAtmoShellScaleNode.value = volumetricActive ? 0.34 : 1.0;
    if (this.scene) {
      this.scene.environmentIntensity = rq.pbrEnhanced ? 0.42 : 0.24;
    }
  }

  private updateCloudPuffs(dt: number): void {
    if (!this.cloudPuffsMesh) return;
    const atmo = this.getEffectiveAtmosphere();
    if (!atmo.enabled || atmo.cloudCover <= 0.04) {
      this.cloudPuffsMesh.count = 0;
      return;
    }

    const scale = this.getPlanetScale();
    const visibleCount = Math.min(
      this.CLOUD_PUFF_COUNT,
      Math.max(0, Math.round(clamp(atmo.cloudCover, 0, 2.0) * 44)),
    );
    this.cloudPuffsMesh.count = visibleCount;

    const baseCloudR = this.planet.baseRadius * (1 + atmo.cloudAltitudeRatio);
    const upDefault = this._v4.set(0, 1, 0);

    for (let i = 0; i < visibleCount; i++) {
      const c = this.cloudSeeds[i];
      const zonalSign = Math.cos(c.lat * 3.0);
      if (dt > 0) {
        c.lon += zonalSign * 0.065 * atmo.windSpeed * dt;
      }
      const r =
        baseCloudR +
        (c.altJitter + Math.sin(this.simTimeSec * 0.4 + c.phase) * 0.015) *
          this.planet.baseRadius;
      const [dx, dy, dz] = lonLatToDir(c.lon, c.lat);
      this._v1.set(dx * r, dy * r, dz * r);
      this._v2.set(dx, dy, dz).normalize();
      this._q1.setFromUnitVectors(upDefault, this._v2);

      const puffScale = clamp(atmo.cloudCover * 0.72 + 0.32, 0.3, 1.85) * scale;
      this._s1.set(c.sx * puffScale, c.sy * puffScale, c.sz * puffScale);
      this._m4.compose(this._v1, this._q1, this._s1);
      this.cloudPuffsMesh.setMatrixAt(i, this._m4);
    }
    this.cloudPuffsMesh.instanceMatrix.needsUpdate = true;
  }

  public teleportToLatLon(latDeg: number, lonDeg: number): void {
    const latRad = (clamp(latDeg, -89.5, 89.5) * Math.PI) / 180;
    const lonRad = (lonDeg * Math.PI) / 180;
    const [dx, dy, dz] = lonLatToDir(lonRad, latRad);
    const surfR = this.planet.findSurfaceRadiusAlongRay(dx, dy, dz);
    const scale = this.getPlanetScale();

    if (this.config.cameraMode === 'fps') {
      const targetR = surfR + 3.2 * scale;
      this.fpsPos.set(dx * targetR, dy * targetR, dz * targetR);
      this.camPosSmooth.copy(this.fpsPos);
    } else if (this.config.cameraMode === 'orbit') {
      this.orbitYaw = Math.atan2(dz, dx);
      this.orbitPitch = clamp(latRad, -1.35, 1.35);
    }

    const metrics = this.getPlayerMetrics();
    const spawnR = surfR + Math.max(metrics.footRadius * 2.2, 0.25 * scale);
    this.playerPos.set(dx * spawnR, dy * spawnR, dz * spawnR);
    this.playerVel.set(0, 0, 0);
    parallelTransportTangentFrame(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.playerFwd,
      this._upLike,
      this._fwdLike,
      this._rightLike,
    );
    this.playerUp.set(this._upLike.x, this._upLike.y, this._upLike.z);
    this.playerFwd.set(this._fwdLike.x, this._fwdLike.y, this._fwdLike.z);
    this.playerRight.set(this._rightLike.x, this._rightLike.y, this._rightLike.z);
    this.explorerCamAnchor.copy(this.playerPos);
    const basis = transportCameraForwardOnSphere(
      [this.playerUp.x, this.playerUp.y, this.playerUp.z],
      [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
      0,
    );
    this.explorerCamFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);
    this.syncOrbitTrackballFromAngles();
    this.syncPlayerTransform();
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public setOnMaterialPicked(cb: ((mat: MaterialId) => void) | null): void {
    this.onMaterialPicked = cb;
  }

  public setOnSurveyAction(
    cb:
      | ((action: {
          kind: SurveyToolKind;
          worldPos: [number, number, number];
          normal: [number, number, number];
          attitude: GeologicalAttitude;
          hasWater: boolean;
        }) => void)
      | null,
  ): void {
    this.onSurveyAction = cb;
  }

  public getCoordDatum(): CoordDatum {
    return {
      planetRadius: this.planet.baseRadius,
      nativeVoxelSize: this.planet.nativeVoxelSize,
      enuOrigin: this.config.enuOrigin,
    };
  }

  public sampleAttitudeAt(wx: number, wy: number, wz: number): GeologicalAttitude {
    const sunDirArr: [number, number, number] = [
      this.sunDirUniform.x,
      this.sunDirUniform.y,
      this.sunDirUniform.z,
    ];
    return measureGeologicalAttitude(
      this.planet,
      this.fluid,
      this.getGravityParams(),
      this.getEffectiveAtmosphere(),
      this.getEffectiveThermal(),
      sunDirArr,
      this.simTimeSec,
      wx,
      wy,
      wz,
    );
  }

  public sampleTransectBetween(
    pointA: [number, number, number],
    pointB: [number, number, number],
    numSamples = 80,
  ): GeologicalTransectReport {
    const sunDirArr: [number, number, number] = [
      this.sunDirUniform.x,
      this.sunDirUniform.y,
      this.sunDirUniform.z,
    ];
    return sampleGeologicalTransect(
      this.planet,
      this.fluid,
      pointA,
      pointB,
      this.getEffectiveAtmosphere(),
      this.getEffectiveThermal(),
      sunDirArr,
      this.simTimeSec,
      numSamples,
    );
  }

  public sampleBoreholeAt(
    wx: number,
    wy: number,
    wz: number,
    maxDepthM?: number,
  ): BoreholeLogReport {
    const sunDirArr: [number, number, number] = [
      this.sunDirUniform.x,
      this.sunDirUniform.y,
      this.sunDirUniform.z,
    ];
    return sampleBoreholeColumn(
      this.planet,
      wx,
      wy,
      wz,
      this.getEffectiveAtmosphere(),
      this.getEffectiveThermal(),
      sunDirArr,
      this.simTimeSec,
      maxDepthM,
    );
  }

  public teleportToWorldPos(wx: number, wy: number, wz: number): void {
    const r = Math.hypot(wx, wy, wz);
    if (r < 1e-4) return;
    const ux = wx / r;
    const uy = wy / r;
    const uz = wz / r;
    const latRad = Math.asin(clamp(uy, -1, 1));
    const surfR = this.planet.findSurfaceRadiusAlongRay(ux, uy, uz);
    const scale = this.getPlanetScale();
    const metrics = this.getPlayerMetrics();
    const targetR = Math.max(r, surfR + Math.max(metrics.footRadius * 2.2, 0.25 * scale));

    this.playerPos.set(ux * targetR, uy * targetR, uz * targetR);
    this.playerVel.set(0, 0, 0);
    parallelTransportTangentFrame(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.playerFwd,
      this._upLike,
      this._fwdLike,
      this._rightLike,
    );
    this.playerUp.set(this._upLike.x, this._upLike.y, this._upLike.z);
    this.playerFwd.set(this._fwdLike.x, this._fwdLike.y, this._fwdLike.z);
    this.playerRight.set(this._rightLike.x, this._rightLike.y, this._rightLike.z);
    this.explorerCamAnchor.copy(this.playerPos);
    const basis = transportCameraForwardOnSphere(
      [this.playerUp.x, this.playerUp.y, this.playerUp.z],
      [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
      0,
    );
    this.explorerCamFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);

    if (this.config.cameraMode === 'orbit') {
      this.orbitYaw = Math.atan2(uz, ux);
      this.orbitPitch = clamp(latRad, -1.35, 1.35);
    } else if (this.config.cameraMode === 'detail') {
      this.detailTarget.set(ux * surfR, uy * surfR, uz * surfR);
      this.detailNormal.set(ux, uy, uz);
    } else if (this.config.cameraMode === 'fps') {
      const standR = surfR + 3.2 * scale;
      this.fpsPos.set(ux * standR, uy * standR, uz * standR);
      this.camPosSmooth.copy(this.fpsPos);
    } else if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      this.perspTarget.set(ux * surfR, uy * surfR, uz * surfR);
    }
    this.syncOrbitTrackballFromAngles();
    this.syncPlayerTransform();
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public updateConfig(partial: Partial<SandboxConfig>): void {
    if (
      partial.atmosphere?.surfacePressureAtm !== undefined &&
      Math.abs(partial.atmosphere.surfacePressureAtm - this.config.atmosphere.surfacePressureAtm) > 1e-3
    ) {
      this.crossScaleCoupler.applyExternalForcing({
        simTimeSec: this.simTimeSec,
        targetPressureAtm: partial.atmosphere.surfacePressureAtm,
        note: '用户手动调整大气压（开放边界强迫）',
      });
    }
    const prevSunEl = this.config.sunElevationDeg;
    const prevSunAz = this.config.sunAzimuthDeg;
    const prevGrav = this.config.gravityScale;
    const prevShowGrav = this.config.showGravityVectors;
    const prevCamMode = this.config.cameraMode;
    const prevWireframe = this.config.wireframe;
    const prevChunkBounds = this.config.showChunkBounds;
    const prevLodMode = this.config.lodMode;
    const prevRenderMode = this.config.terrainRenderMode;
    const prevSmoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
    const prevBlockyAlgo = resolveBlockyRenderAlgorithm(this.config.blockyRenderAlgorithm);
    const prevFluidStyle = resolveFluidRenderStyle(this.config.fluidRenderStyle);
    const prevFluidSmoothScale = clampFluidSmoothScale(this.config.fluidSmoothScale);
    const prevResScale = clampRenderResolutionScale(this.config.renderResolutionScale);
    const prevAdaptiveRes = this.config.adaptiveResolutionEnabled ?? true;
    const prevDdaMaxSteps = clampDdaMaxSteps(this.config.ddaMaxSteps);
    const prevDdaThreshold = clampDdaDensityThreshold(this.config.ddaDensityThreshold);
    const prevVoxelEdgeWidth = clampVoxelEdgeWidth(this.config.voxelEdgeWidth);
    const prevSnRelax = clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation);
    const prevIsoLevel = clampIsoSurfaceLevel(this.config.isoSurfaceLevel);
    const prevSsfrBlur = clampSsfrBlurRadius(this.config.ssfrBlurRadius);
    const prevMetaballIso = clampMetaballIsoLevel(this.config.metaballIsoLevel);
    const prevCoordSystem = this.config.coordSystem;
    const prevShowCoordGrid = this.config.showCoordGrid;
    const prevEnuOrigin = this.config.enuOrigin;

    const prevLod0Dist = this.config.lod0Dist;
    const prevLod1Dist = this.config.lod1Dist;

    const prevPlayerScale = clampPlayerScale(this.config.playerScale);
    const nextPlayerScale =
      partial.playerScale !== undefined
        ? clampPlayerScale(partial.playerScale)
        : prevPlayerScale;

    const prevOrbitUnlocked = Boolean(this.config.orbitCameraUnlocked);
    const prevSmartCam = Boolean(this.config.smartCameraEnabled);
    const prevGyroStyle = resolveGyroscopeStyle(this.config.gyroscopeStyle);
    const prevSimPaused = Boolean(this.config.simPaused);
    const prevPauseLivePreview = Boolean(this.config.pauseModalLivePreview);
    const prevGpuFluidActive = this.isGpuMultiphaseFluidActive();
    const prevGpuFluidPref = this.config.gpuMultiphaseFluidEnabled ?? true;
    const prevSubsystems = this.getResolvedSimSubsystems();
    const nextSubsystems = partial.simSubsystems
      ? resolveSimSubsystems({ ...this.config.simSubsystems, ...partial.simSubsystems })
      : prevSubsystems;

    this.config = {
      ...this.config,
      ...partial,
      smoothMeshAlgorithm: resolveSmoothMeshAlgorithm(
        partial.smoothMeshAlgorithm ?? this.config.smoothMeshAlgorithm,
      ),
      blockyRenderAlgorithm: resolveBlockyRenderAlgorithm(
        partial.blockyRenderAlgorithm ?? this.config.blockyRenderAlgorithm,
      ),
      fluidRenderStyle: resolveFluidRenderStyle(
        partial.fluidRenderStyle ?? this.config.fluidRenderStyle,
      ),
      fluidSmoothScale: clampFluidSmoothScale(
        partial.fluidSmoothScale ?? this.config.fluidSmoothScale,
      ),
      renderResolutionScale: clampRenderResolutionScale(
        partial.renderResolutionScale ?? this.config.renderResolutionScale,
      ),
      adaptiveResolutionEnabled:
        partial.adaptiveResolutionEnabled ?? this.config.adaptiveResolutionEnabled ?? true,
      ddaMaxSteps: clampDdaMaxSteps(partial.ddaMaxSteps ?? this.config.ddaMaxSteps),
      ddaDensityThreshold: clampDdaDensityThreshold(
        partial.ddaDensityThreshold ?? this.config.ddaDensityThreshold,
      ),
      voxelEdgeWidth: clampVoxelEdgeWidth(
        partial.voxelEdgeWidth ?? this.config.voxelEdgeWidth,
      ),
      surfaceNetsRelaxation: clampSurfaceNetsRelaxation(
        partial.surfaceNetsRelaxation ?? this.config.surfaceNetsRelaxation,
      ),
      isoSurfaceLevel: clampIsoSurfaceLevel(
        partial.isoSurfaceLevel ?? this.config.isoSurfaceLevel,
      ),
      ssfrBlurRadius: clampSsfrBlurRadius(
        partial.ssfrBlurRadius ?? this.config.ssfrBlurRadius,
      ),
      metaballIsoLevel: clampMetaballIsoLevel(
        partial.metaballIsoLevel ?? this.config.metaballIsoLevel,
      ),
      gyroscopeStyle: resolveGyroscopeStyle(
        partial.gyroscopeStyle ?? this.config.gyroscopeStyle,
      ),
      compoundEye: clampCompoundEyeConfig(
        partial.compoundEye
          ? { ...this.config.compoundEye, ...partial.compoundEye }
          : this.config.compoundEye,
      ),
      simSubsystems: nextSubsystems,
      playerScale: nextPlayerScale,
      atmosphere: partial.atmosphere
        ? { ...this.config.atmosphere, ...partial.atmosphere }
        : this.config.atmosphere,
      thermal: partial.thermal
        ? { ...this.config.thermal, ...partial.thermal }
        : this.config.thermal,
      renderQuality: partial.renderQuality
        ? { ...this.config.renderQuality, ...partial.renderQuality }
        : this.config.renderQuality,
    };
    this.sound.setMuted(this.config.muted);

    const simSubChanged =
      prevSimPaused !== Boolean(this.config.simPaused) ||
      prevPauseLivePreview !== Boolean(this.config.pauseModalLivePreview) ||
      prevGpuFluidPref !== (this.config.gpuMultiphaseFluidEnabled ?? true) ||
      SIM_SUBSYSTEM_IDS.some((id) => prevSubsystems[id] !== nextSubsystems[id]);

    const nextGpuFluidActive = this.isGpuMultiphaseFluidActive();
    if (this.hasWorld && prevGpuFluidActive !== nextGpuFluidActive) {
      if (nextGpuFluidActive && this.gpuMultiphaseFluid) {
        if (this.fluid.activeCount > 0) {
          this.gpuMultiphaseFluid.importFromCpuSnapshot(this.fluid.exportState());
          this.fluid.clear();
        } else if (this.gpuMultiphaseFluid.getActiveSlotCeiling() === 0 && !this.lastSeaHidden) {
          this.gpuMultiphaseFluid.seedLakesFromPlanet(this.planet);
        }
        if (this.renderer && this.gpuMultiphaseFluid.getActiveSlotCeiling() > 0) {
          this.gpuMultiphaseFluid.preSettle(this.renderer, 6);
          if (!this.gpuMultiphaseFluid.gpuHealthy) {
            this.fallbackFluidToCpuOnFault();
          }
        }
        if (!this.gpuFluidFaulted && this.gpuMultiphaseFluid.gpuHealthy) {
          this.syncFluidVisualsForCurrentMode(this.hasWorld, true);
        }
      } else {
        if (this.fluid.activeCount === 0 && !this.lastSeaHidden) {
          const snap = this.gpuMultiphaseFluid?.exportCpuSnapshot(MAX_FLUID_PARTICLES);
          if (snap && snap.activeCount > 0) {
            this.fluid.importState(snap);
          } else {
            this.fluid.seedInitialLakes(this.planet);
          }
        }
        if (this.gpuMultiphaseFluid) {
          this.gpuMultiphaseFluid.particleMesh.visible = false;
        }
        this.waterMeshDirty = true;
        this.rebuildWaterMesh();
        this.updateSplashInstances();
      }
    }

    if (prevOrbitUnlocked !== Boolean(this.config.orbitCameraUnlocked)) {
      if (this.config.orbitCameraUnlocked) {
        this.syncOrbitTrackballFromAngles();
      } else {
        this.syncOrbitAnglesFromTrackball();
      }
      if (this.hasWorld && this.renderer) {
        queueMicrotask(() => {
          if (!this.isDisposed && this.hasWorld && this.renderer) {
            this.emitTelemetrySnapshot();
          }
        });
      }
    } else if (
      prevSmartCam !== Boolean(this.config.smartCameraEnabled) ||
      prevGyroStyle !== resolveGyroscopeStyle(this.config.gyroscopeStyle) ||
      simSubChanged
    ) {
      if (this.hasWorld && this.renderer) {
        queueMicrotask(() => {
          if (!this.isDisposed && this.hasWorld && this.renderer) {
            this.emitTelemetrySnapshot();
          }
        });
      }
    }

    if (
      partial.playerScale !== undefined &&
      Math.abs(nextPlayerScale - prevPlayerScale) / Math.max(prevPlayerScale, 1e-15) > 1e-4
    ) {
      const nextMetrics = this.getPlayerMetrics();
      const ratio = nextPlayerScale / Math.max(prevPlayerScale, 1e-15);
      this.camDistance = clamp(
        this.camDistance * ratio,
        nextMetrics.minExplorerCamDist,
        nextMetrics.maxExplorerCamDist,
      );
      this.explorerSmartSafeDist = this.camDistance;
      if (this.hasWorld) {
        const contactPos: [number, number, number] = [
          this.playerPos.x,
          this.playerPos.y,
          this.playerPos.z,
        ];
        const contactVel: [number, number, number] = [
          this.playerVel.x,
          this.playerVel.y,
          this.playerVel.z,
        ];
        const res = resolveScaledSurfaceContact({
          pos: contactPos,
          vel: contactVel,
          up: [this.playerUp.x, this.playerUp.y, this.playerUp.z],
          footRadius: nextMetrics.footRadius,
          wasGrounded: this.playerGrounded,
          allowGroundSnap: (this.config.locomotionMode ?? 'walk_jetpack') === 'walk_jetpack',
          sampleDensityAndNormal: (x, y, z, outN) =>
            this.planet.sampleDensityAndNormal(x, y, z, outN),
          sampleDensity: (x, y, z) => this.planet.sampleDensity(x, y, z),
          findSurfaceRadiusAlongRay: (dx, dy, dz) =>
            this.planet.findSurfaceRadiusAlongRay(dx, dy, dz),
        });
        this.playerPos.set(contactPos[0], contactPos[1], contactPos[2]);
        this.playerVel.set(contactVel[0], contactVel[1], contactVel[2]);
        this.playerGrounded = res.grounded;
        this.syncPlayerTransform();
      }
    }

    if (prevCamMode !== this.config.cameraMode) {
      this.isSculpting = false;
      this.isDraggingOrbit = false;
      this.isPanningCamera = false;
      this.pendingLmbLook = null;
      this.releaseTractorBeam();
      if (this.config.cameraMode === 'fps') {
        this.syncFpsPoseFromActiveCamera();
      } else if (this.config.cameraMode === 'detail') {
        this.initDetailCamera(false);
      } else if (this.config.cameraMode === 'landing') {
        this.initLandingCamera();
      } else if (
        this.config.cameraMode === 'perspective' ||
        this.config.cameraMode === 'compoundEye'
      ) {
        const bothPerspLike =
          (prevCamMode === 'perspective' || prevCamMode === 'compoundEye') &&
          (this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye');
        if (!bothPerspLike) {
          this.initPerspectiveCamera();
        }
      } else if (this.config.cameraMode === 'orbit') {
        const ref = this._v1.copy(this.camPosSmooth);
        if (ref.lengthSq() > 1e-4) {
          ref.normalize();
          this.orbitYaw = Math.atan2(ref.z, ref.x);
          this.orbitPitch = clamp(Math.asin(clamp(ref.y, -0.95, 0.95)), -1.35, 1.35);
          this.syncOrbitTrackballFromAngles();
        }
      } else if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
        this.explorerCamAnchor.copy(this.playerPos);
        this.explorerSmartSafeDist = this.camDistance;
        if (prevCamMode !== 'explorer' && prevCamMode !== 'firstPerson' && this.camera) {
          this.camera.getWorldDirection(this._v1);
          const basis = transportCameraForwardOnSphere(
            [this.playerUp.x, this.playerUp.y, this.playerUp.z],
            [this._v1.x, this._v1.y, this._v1.z],
            0,
          );
          this.explorerCamFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);
          if (this.config.cameraMode === 'firstPerson') {
            this.firstPersonPitch = clamp(
              Math.asin(clamp(this._v1.dot(this.playerUp), -0.92, 0.96)),
              -1.42,
              1.48,
            );
          }
        } else if (this.config.cameraMode === 'firstPerson' && prevCamMode === 'explorer') {
          this.firstPersonPitch = 0.08;
        }
      }
      if (prevCamMode === 'compoundEye' && this.config.cameraMode !== 'compoundEye') {
        this.disposeCompoundEyeAtlas();
      }
      if (this.playerGroup) {
        this.playerGroup.visible =
          this.hasWorld && this.phase !== 'title' && this.config.cameraMode !== 'firstPerson';
      }
      if (
        this.camera &&
        this.config.cameraMode !== 'detail' &&
        this.config.cameraMode !== 'perspective' &&
        this.config.cameraMode !== 'compoundEye'
      ) {
        this.camera.fov = 52;
        this.camera.updateProjectionMatrix();
      }
    }

    if (
      this.camera &&
      this.config.cameraMode === 'perspective' &&
      partial.perspectiveFov !== undefined
    ) {
      this.camera.fov = clamp(this.config.perspectiveFov, 18, 115);
      this.camera.updateProjectionMatrix();
    }

    if (
      (partial.sunElevationDeg !== undefined && partial.sunElevationDeg !== prevSunEl) ||
      (partial.sunAzimuthDeg !== undefined && partial.sunAzimuthDeg !== prevSunAz)
    ) {
      this.updateSunDirection();
    }
    if (
      (partial.gravityScale !== undefined && partial.gravityScale !== prevGrav) ||
      (partial.showGravityVectors !== undefined && partial.showGravityVectors !== prevShowGrav)
    ) {
      this.gravitySandbox.updatePlanetParams(this.getGravityParams());
      this.refreshGravityVisualizer();
    }
    if (
      partial.lockedFrameBodyId !== undefined ||
      partial.frameLockCorotating !== undefined
    ) {
      const basis = this.gravitySandbox.setCoordinateFrameLock(
        this.config.lockedFrameBodyId ?? null,
        this.config.frameLockCorotating ?? false,
      );
      this.config.lockedFrameBodyId = basis.bodyId;
      this.config.frameLockCorotating = basis.corotating;
      this.prevCorotFrameId = basis.bodyId && basis.corotating ? basis.bodyId : null;
      this.prevCorotAxisAngle = Math.atan2(basis.axisU[2], basis.axisU[0]);
    }
    if (
      partial.showEquipotentials !== undefined ||
      partial.showRocheRings !== undefined ||
      partial.showLagrangePoints !== undefined ||
      partial.showOrbitTrails !== undefined ||
      partial.showKeplerOrbits !== undefined ||
      partial.showFrameAxes !== undefined ||
      partial.gravityFocusBodyId !== undefined ||
      partial.lockedFrameBodyId !== undefined ||
      partial.frameLockCorotating !== undefined ||
      partial.celestialVoxelMode !== undefined ||
      partial.celestialVoxelResolution !== undefined
    ) {
      this.syncGravitySandboxVisuals();
    }
    if (partial.visualStyle !== undefined) {
      this.applyVisualStylePipeline(resolveVisualStyleMode(this.config.visualStyle));
    }
    if (
      partial.lodHeatmapEnabled !== undefined ||
      partial.terrainOverlay !== undefined
    ) {
      this.syncLodHeatmapOverlayIfChanged();
    }
    if (
      partial.sseLodPreset !== undefined ||
      partial.sseTargetPx !== undefined ||
      partial.sseHysteresisRatio !== undefined ||
      partial.frustumFovPadScale !== undefined ||
      partial.frustumNearExemptSpans !== undefined ||
      partial.minLodDepth !== undefined ||
      partial.maxLodDepth !== undefined ||
      partial.streamMaxBuildPerFrame !== undefined ||
      partial.streamTimeBudgetMs !== undefined ||
      partial.geoCacheMaxEntries !== undefined ||
      partial.macroShellEnabled !== undefined ||
      partial.macroFadeStartRatio !== undefined ||
      partial.macroFadeEndRatio !== undefined ||
      partial.macroBlendCurvePower !== undefined ||
      partial.perspectiveFov !== undefined
    ) {
      this.highResStreamDirty = true;
      this.lastStreamPendingTotal = Math.max(this.lastStreamPendingTotal, 1);
    }
    if (partial.geoCacheMaxEntries !== undefined) {
      this.evictHighResGeoCache(sanitizePrecisionLodSettings(this.config).geoCacheMaxEntries);
    }

    if (this.terrainMaterial && this.config.wireframe !== prevWireframe) {
      this.terrainMaterial.wireframe = this.config.wireframe;
      this.terrainMaterial.needsUpdate = true;
      for (const m of [
        this.highResGlobeMaterial,
        this.highResHemiMaterial,
        this.highResMidOuterMaterial,
        this.highResMidMaterial,
        this.highResNativeMaterial,
      ]) {
        if (m) {
          m.wireframe = this.config.wireframe;
          m.needsUpdate = true;
        }
      }
    }

    if (this.chunkBoundsLines && this.config.showChunkBounds !== prevChunkBounds) {
      this.chunkBoundsLines.visible = this.config.showChunkBounds;
      if (this.config.showChunkBounds) {
        this.chunkBoundsDirty = true;
      }
    }

    if (this.coordGridGroup) {
      this.coordGridGroup.visible = this.config.showCoordGrid;
      if (this.config.showCoordGrid) {
        this.rebuildCoordGridOverlay();
      }
    }

    if (
      (this.config.coordSystem !== prevCoordSystem ||
        this.config.showCoordGrid !== prevShowCoordGrid ||
        this.config.enuOrigin !== prevEnuOrigin) &&
      this.hasWorld &&
      this.renderer
    ) {
      queueMicrotask(() => {
        if (!this.isDisposed && this.hasWorld && this.renderer) {
          this.emitTelemetrySnapshot();
        }
      });
    }

    if (
      (partial.renderQuality ||
        partial.visualFilter !== undefined ||
        partial.filterIntensity !== undefined ||
        partial.filterScale !== undefined) &&
      this.renderer
    ) {
      if (partial.renderQuality) {
        this.applyShadowQualitySettings();
      }
      this.syncRenderPipeline(this.isOfflineRendering);
      if (!this.isOfflineRendering && !this.isGenerating) {
        this.renderActiveScene();
      }
    } else if (
      (partial.compoundEye !== undefined ||
        (partial.cameraMode !== undefined && partial.cameraMode !== prevCamMode)) &&
      this.renderer &&
      !this.isOfflineRendering &&
      !this.isGenerating
    ) {
      this.renderActiveScene();
      if (this.hasWorld) {
        queueMicrotask(() => {
          if (!this.isDisposed && this.hasWorld && this.renderer) {
            this.emitTelemetrySnapshot();
          }
        });
      }
    }

    this.syncEnvironmentUniforms();
    this.syncCouplingZoneLines();
    this.syncMetabolismReadOnlyVisuals(false);
    this.syncGpuVoxelMeshVisibility();

    const nextSmoothAlgo = resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm);
    const nextBlockyAlgo = resolveBlockyRenderAlgorithm(this.config.blockyRenderAlgorithm);
    const nextFluidStyle = resolveFluidRenderStyle(this.config.fluidRenderStyle);
    const nextFluidSmoothScale = clampFluidSmoothScale(this.config.fluidSmoothScale);
    const nextResScale = clampRenderResolutionScale(this.config.renderResolutionScale);
    const nextAdaptiveRes = this.config.adaptiveResolutionEnabled ?? true;
    const nextDdaMaxSteps = clampDdaMaxSteps(this.config.ddaMaxSteps);
    const nextDdaThreshold = clampDdaDensityThreshold(this.config.ddaDensityThreshold);
    const nextVoxelEdgeWidth = clampVoxelEdgeWidth(this.config.voxelEdgeWidth);
    const nextSnRelax = clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation);
    const nextIsoLevel = clampIsoSurfaceLevel(this.config.isoSurfaceLevel);
    const nextSsfrBlur = clampSsfrBlurRadius(this.config.ssfrBlurRadius);
    const nextMetaballIso = clampMetaballIsoLevel(this.config.metaballIsoLevel);

    const resolutionChanged =
      Math.abs(nextResScale - prevResScale) > 1e-8 || nextAdaptiveRes !== prevAdaptiveRes;
    if (resolutionChanged && this.renderer) {
      if (nextAdaptiveRes && !prevAdaptiveRes) {
        this.adaptiveDprScale = 1.0;
      }
      this.applyEffectivePixelRatio(true);
      if (!this.isOfflineRendering && !this.isGenerating) {
        this.renderActiveScene();
      }
      if (this.hasWorld) {
        queueMicrotask(() => {
          if (!this.isDisposed && this.hasWorld && this.renderer) {
            this.emitTelemetrySnapshot();
          }
        });
      }
    }

    const gpuVoxelParamsChanged =
      nextDdaMaxSteps !== prevDdaMaxSteps ||
      Math.abs(nextDdaThreshold - prevDdaThreshold) > 1e-4 ||
      Math.abs(nextVoxelEdgeWidth - prevVoxelEdgeWidth) > 1e-4;
    if (gpuVoxelParamsChanged && this.gpuVoxelPipeline && this.renderer) {
      this.syncGpuVoxelMeshVisibility();
      if (!this.isOfflineRendering && !this.isGenerating) {
        this.renderActiveScene();
      }
    }

    const smoothParamsChanged =
      Math.abs(nextSnRelax - prevSnRelax) > 1e-3 || Math.abs(nextIsoLevel - prevIsoLevel) > 1e-4;
    if (smoothParamsChanged) {
      this.planet.invalidateAllSparseChunks();
    }

    const renderModeChanged = this.config.terrainRenderMode !== prevRenderMode;
    const smoothAlgoChanged = nextSmoothAlgo !== prevSmoothAlgo;
    const blockyAlgoChanged = nextBlockyAlgo !== prevBlockyAlgo;
    const fluidStyleChanged =
      nextFluidStyle !== prevFluidStyle ||
      Math.abs(nextFluidSmoothScale - prevFluidSmoothScale) > 1e-3 ||
      nextSsfrBlur !== prevSsfrBlur ||
      Math.abs(nextMetaballIso - prevMetaballIso) > 1e-4 ||
      smoothParamsChanged;

    if (
      this.scene &&
      (renderModeChanged ||
        (this.config.terrainRenderMode === 'smooth' && (smoothAlgoChanged || smoothParamsChanged)) ||
        (this.config.terrainRenderMode === 'blocky' && blockyAlgoChanged && nextBlockyAlgo === 'triangles'))
    ) {
      this.terrainMeshForceDirty = true;
      this.highResStreamDirty = true;
      this.rebuildAllChunks();
      this.waterMeshDirty = true;
      this.rebuildWaterMesh();
      this.updateSplashInstances();
      this.syncGpuVoxelMeshVisibility();
    } else if (
      (this.config.lodMode !== prevLodMode ||
        this.config.lod0Dist !== prevLod0Dist ||
        this.config.lod1Dist !== prevLod1Dist ||
        partial.lodHysteresisMeters !== undefined ||
        partial.shadowCastMaxDistRatio !== undefined ||
        partial.shadowMaxLodLevel !== undefined) &&
      this.scene
    ) {
      this.terrainMeshForceDirty = true;
      this.highResStreamDirty = true;
      this.updateChunksWithLod(this.planet.totalChunks);
      if (this.planet.isHighResStreaming) {
        for (let pass = 0; pass < 16; pass++) {
          const b = this.updateHighResStreaming(null, 56);
          if (!b || b.pendingTotal === 0) break;
        }
      }
      this.syncGpuVoxelMeshVisibility();
    }

    if (this.scene && (fluidStyleChanged || (smoothAlgoChanged && !renderModeChanged))) {
      this.waterMeshDirty = true;
      this.rebuildWaterMesh();
      this.updateSplashInstances();
      this.syncFluidVisualsForCurrentMode(this.hasWorld, true);
    } else if (blockyAlgoChanged && this.scene) {
      this.syncGpuVoxelMeshVisibility();
    }

    const attrs = this.getActiveToolAttrs();
    if (attrs.behavior !== 'tractorBeam' && this.isTractorDragging) {
      this.releaseTractorBeam();
    }
    this.brushColorNode.value.set(attrs.colorHex);
    this.laserBeamColorNode.value.set(attrs.colorHex);
    this.laserImpactColorNode.value.set(attrs.colorHex);
    this.tractorBeamColorNode.value.set(attrs.colorHex);
  }

  private getActiveToolAttrs(): ToolAttributes {
    return (
      this.config.toolAttributes ??
      resolveToolDefinition(this.config.tool).attributes
    );
  }

  public setTouchEnabled(enabled: boolean): void {
    this.touchEnabled = enabled;
    if (!enabled) {
      this.virtualMoveX = 0;
      this.virtualMoveY = 0;
      this.virtualUp = false;
      this.virtualDown = false;
      this.virtualOrthoX = 0;
      this.virtualOrthoY = 0;
      this.virtualOrthoZ = 0;
      this.activeTouches.clear();
      this.prevPinchDist = 0;
    }
  }

  public setTouchActionMode(mode: 'sculpt' | 'look'): void {
    this.touchActionMode = mode;
  }

  public setVirtualJoystick(x: number, y: number): void {
    this.virtualMoveX = clamp(x, -1, 1);
    this.virtualMoveY = clamp(y, -1, 1);
  }

  public setVirtualVertical(up: boolean, down: boolean): void {
    this.virtualUp = up;
    this.virtualDown = down;
  }

  public setVirtualOrtho(x: number, y: number, z: number): void {
    this.virtualOrthoX = clamp(x, -1, 1);
    this.virtualOrthoY = clamp(y, -1, 1);
    this.virtualOrthoZ = clamp(z, -1, 1);
  }

  public triggerVirtualJump(): void {
    if (this.phase !== 'playing') return;
    if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
      if (this.config.locomotionMode === 'walk_jetpack') {
        this.jumpQueued = true;
      }
    } else if (this.config.cameraMode === 'landing' && this.landingStage === 'landed') {
      this.landingJumpQueued = true;
    }
  }

  private updateSunDirection(): void {
    const el = THREE.MathUtils.degToRad(this.config.sunElevationDeg);
    const az = THREE.MathUtils.degToRad(this.config.sunAzimuthDeg);
    const cosEl = Math.cos(el);
    this.sunDirUniform
      .set(cosEl * Math.cos(az), Math.sin(el), cosEl * Math.sin(az))
      .normalize();
    this.sunDirNode.value.copy(this.sunDirUniform);

    const scale = this.getPlanetScale();
    if (this.sunLight && this.sunOrbMesh) {
      this.sunLight.position
        .copy(this.sunLight.target.position)
        .addScaledVector(this.sunDirUniform, 42 * scale);
      this.sunOrbMesh.position.copy(this.sunDirUniform).multiplyScalar(115 * scale);
    }
  }

  private applyShadowQualitySettings(): void {
    if (!this.sunLight) return;
    const sq = this.config.renderQuality.shadowQuality;
    const mapSize = resolveShadowMapSize(
      sq,
      this.backendDiagnostic.maxTextureDim,
      this.isSoftware,
    );
    if (mapSize !== this.currentShadowMapSize) {
      this.currentShadowMapSize = mapSize;
      this.sunLight.shadow.mapSize.set(mapSize, mapSize);
      if (this.sunLight.shadow.map) {
        this.sunLight.shadow.map.dispose();
        this.sunLight.shadow.map = null;
      }
    }
    const scale = this.getPlanetScale();
    if (sq === 'ultra') {
      this.sunLight.shadow.bias = -0.00025;
      this.sunLight.shadow.normalBias = 0.018 * scale;
      this.sunLight.shadow.radius = 2.6;
    } else if (sq === 'high') {
      this.sunLight.shadow.bias = -0.00038;
      this.sunLight.shadow.normalBias = 0.026 * scale;
      this.sunLight.shadow.radius = 2.2;
    } else {
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.035 * scale;
      this.sunLight.shadow.radius = 1.5;
    }
  }

  private updateDynamicShadowFrustum(
    focusX: number,
    focusY: number,
    focusZ: number,
    viewDistance: number,
  ): void {
    if (!this.sunLight) return;
    const sol = computeTightShadowFrustum(
      this.planet.baseRadius,
      this.planet.nativeVoxelSize,
      focusX,
      focusY,
      focusZ,
      viewDistance,
      this.config.renderQuality.shadowQuality,
    );
    const scale = this.getPlanetScale();
    this.sunLight.target.position.set(sol.centerX, sol.centerY, sol.centerZ);
    this.sunLight.target.updateMatrixWorld();
    this.sunLight.position
      .set(sol.centerX, sol.centerY, sol.centerZ)
      .addScaledVector(this.sunDirUniform, 42 * scale);

    const spanDelta = Math.abs(sol.halfSpan - this.lastShadowHalfSpan) / Math.max(sol.halfSpan, 1e-4);
    const moveDelta = Math.hypot(
      sol.centerX - this.lastShadowCenter.x,
      sol.centerY - this.lastShadowCenter.y,
      sol.centerZ - this.lastShadowCenter.z,
    );
    if (spanDelta > 0.03 || moveDelta > sol.halfSpan * 0.04) {
      this.lastShadowHalfSpan = sol.halfSpan;
      this.lastShadowCenter.set(sol.centerX, sol.centerY, sol.centerZ);
      this.sunLight.shadow.camera.left = -sol.halfSpan;
      this.sunLight.shadow.camera.right = sol.halfSpan;
      this.sunLight.shadow.camera.top = sol.halfSpan;
      this.sunLight.shadow.camera.bottom = -sol.halfSpan;
      this.sunLight.shadow.camera.near = sol.near;
      this.sunLight.shadow.camera.far = sol.far;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }
  }

  private disposeRenderPipeline(): void {
    for (const n of this.pipelineDisposables) {
      try {
        n.dispose?.();
      } catch {
        // Ignore disposal error on already-freed nodes
      }
    }
    this.pipelineDisposables = [];
    if (this.renderPipeline) {
      try {
        this.renderPipeline.dispose();
      } catch {
        // Ignore
      }
      this.renderPipeline = null;
    }
    this.activeSsgiNode = null;
    this.activeSsrNode = null;
    this.activeAoNode = null;
    this.activeBloomNode = null;
    this.activeDenoiseNodes = [];
    this.activePipelineKey = '';
  }

  private syncRenderPipeline(isOffline: boolean, offlineRenderW = 1920): void {
    if (!this.renderer || !this.scene || !this.camera) return;
    const rq = this.config.renderQuality;
    const effectiveFilter: DirectorVisualFilter =
      this.activeVisualFilter !== 'none'
        ? this.activeVisualFilter
        : (this.config.visualFilter ?? 'none');
    const effectiveFilterIntensity =
      this.activeVisualFilter !== 'none'
        ? this.activeFilterIntensity
        : clamp(this.config.filterIntensity ?? 0.85, 0, 1);
    const effectiveFilterScale =
      this.activeVisualFilter !== 'none'
        ? this.activeFilterScale
        : clamp(this.config.filterScale ?? 1.0, 0.25, 3.0);

    const filterMeta = VISUAL_FILTER_META.find((m) => m.id === effectiveFilter);
    this.postFilterModeNode.value = filterMeta?.modeIndex ?? 0;
    this.postFilterIntensityNode.value = effectiveFilterIntensity;
    this.postFilterScaleNode.value = effectiveFilterScale;
    this.integralDampNode.value = clamp(0.68 + effectiveFilterIntensity * 0.28, 0.55, 0.96);

    const hasVol = rq.volumetricFog || rq.atmoScattering || rq.contactShadows;
    const hasFilter = effectiveFilter !== 'none';
    const hasAnyPost =
      rq.rayTracingMode !== 'off' ||
      rq.aoEnabled ||
      hasVol ||
      rq.bloomEnabled ||
      this.activePostGradingEnabled ||
      hasFilter;

    if (!hasAnyPost || this.pipelineFailed) {
      this.disposeRenderPipeline();
      this.syncEnvironmentUniforms();
      return;
    }

    const postScaleCap = isOffline
      ? resolveOfflinePostScaleCap(this.activeOfflineOverrideMode, offlineRenderW)
      : 0.75;
    const resScaleCap =
      isOffline && offlineRenderW > 3840
        ? 'hi6k'
        : isOffline && postScaleCap < 0.75
          ? 'hi_dgpu'
          : isOffline
            ? 'hi'
            : 'live';
    const filterBucket = `flt_${effectiveFilter}`;
    const desiredKey = [
      rq.rayTracingMode,
      rq.aoEnabled ? 'ao1' : 'ao0',
      hasVol ? 'vol1' : 'vol0',
      rq.bloomEnabled ? 'blm1' : 'blm0',
      this.activePostGradingEnabled ? 'pfx1' : 'pfx0',
      filterBucket,
      resScaleCap,
    ].join('|');

    // Update uniform-driven parameters if structural pipeline matches
    if (this.renderPipeline && this.activePipelineKey === desiredKey) {
      if (this.activeSsgiNode) {
        const highSteps = rq.raySteps >= 0.9 || (isOffline && resScaleCap !== 'hi_dgpu');
        this.activeSsgiNode.sliceCount.value = highSteps ? 3 : 2;
        this.activeSsgiNode.stepCount.value = highSteps ? 14 : 8;
        this.activeSsgiNode.radius.value = Math.max(4, this.planet.baseRadius * 0.55);
      }
      if (this.activeSsrNode) {
        this.activeSsrNode.quality.value = Math.max(0.35, Math.min(1.0, rq.raySteps));
        this.activeSsrNode.maxDistance.value = Math.max(8, this.planet.baseRadius * 1.1);
        this.activeSsrNode.thickness.value = Math.max(0.12, this.planet.nativeVoxelSize * 3.5);
      }
      if (this.activeAoNode) {
        this.activeAoNode.samples.value =
          rq.raySteps >= 0.8 || (isOffline && resScaleCap !== 'hi_dgpu') ? 16 : 8;
        this.activeAoNode.radius.value = Math.max(0.45, this.planet.baseRadius * 0.06);
      }
      if (this.activeBloomNode) {
        this.activeBloomNode.strength.value = this.activeBloomStrength;
      }
      this.syncEnvironmentUniforms();
      return;
    }

    this.disposeRenderPipeline();

    try {
      const pipeline = new THREE.RenderPipeline(this.renderer);
      const scenePass = pass(this.scene, this.camera);
      this.pipelineDisposables.push(scenePass);

      const needMrt = rq.rayTracingMode !== 'off' || rq.aoEnabled;
      if (needMrt) {
        scenePass.setMRT(
          mrt({
            output,
            normal: normalView,
            diffuseColor,
            roughness,
          }),
        );
      }

      const scenePassColor = scenePass.getTextureNode('output');
      const scenePassDepth = scenePass.getTextureNode('depth');

      let composedNode: THREE.Node<'vec4'> = scenePassColor;

      if (needMrt) {
        const scenePassNormal = scenePass.getTextureNode('normal');
        const scenePassDiffuse = scenePass.getTextureNode('diffuseColor');
        const scenePassRoughness = scenePass.getTextureNode('roughness');
        const rtScale =
          resScaleCap === 'hi6k' || resScaleCap === 'hi_dgpu'
            ? 0.5
            : resScaleCap === 'hi'
              ? 1.0
              : 0.75;

        if (rq.rayTracingMode === 'ssgi_ssr') {
          const ssgiPass = ssgi(scenePassColor, scenePassDepth, scenePassNormal, this.camera);
          ssgiPass.useTemporalFiltering = false;
          ssgiPass.resolutionScale = rtScale;
          const highSteps = rq.raySteps >= 0.9 || (isOffline && resScaleCap !== 'hi_dgpu');
          ssgiPass.sliceCount.value = highSteps ? 3 : 2;
          ssgiPass.stepCount.value = highSteps ? 14 : 8;
          ssgiPass.radius.value = Math.max(4, this.planet.baseRadius * 0.55);
          ssgiPass.giIntensity.value = 6.2;
          ssgiPass.aoIntensity.value = 1.15;
          ssgiPass.useScreenSpaceSampling.value = true;
          this.activeSsgiNode = ssgiPass;
          this.pipelineDisposables.push(ssgiPass);

          const denoisedGi = denoise(
            ssgiPass.getGINode(),
            scenePassDepth,
            scenePassNormal,
            this.camera,
          );
          this.pipelineDisposables.push(denoisedGi);
          this.activeDenoiseNodes.push(denoisedGi);

          let baseRgb: THREE.Node<'vec3'> = scenePassColor.rgb;
          if (rq.aoEnabled) {
            const denoisedAo = denoise(
              ssgiPass.getAONode(),
              scenePassDepth,
              scenePassNormal,
              this.camera,
            );
            this.pipelineDisposables.push(denoisedAo);
            this.activeDenoiseNodes.push(denoisedAo);
            const aoNode = denoisedAo as unknown as THREE.Node<'vec4'>;
            baseRgb = baseRgb.mul(mix(float(1.0), aoNode.r, float(0.68)));
          }

          const giNode = denoisedGi as unknown as THREE.Node<'vec4'>;
          const indirectGi = giNode.rgb.mul(scenePassDiffuse.rgb).mul(0.55);
          composedNode = vec4(baseRgb.add(indirectGi), scenePassColor.a);
        } else if (rq.aoEnabled) {
          const aoPass = gtao(scenePassDepth, scenePassNormal, this.camera);
          aoPass.resolutionScale =
            resScaleCap === 'hi6k' || resScaleCap === 'hi_dgpu'
              ? 0.5
              : rq.raySteps >= 0.8
                ? 1.0
                : 0.68;
          aoPass.samples.value =
            rq.raySteps >= 0.8 || (isOffline && resScaleCap !== 'hi_dgpu') ? 16 : 8;
          aoPass.radius.value = Math.max(0.45, this.planet.baseRadius * 0.06);
          this.activeAoNode = aoPass;
          this.pipelineDisposables.push(aoPass);

          const denoisedAo = denoise(
            aoPass.getTextureNode(),
            scenePassDepth,
            scenePassNormal,
            this.camera,
          );
          this.pipelineDisposables.push(denoisedAo);
          this.activeDenoiseNodes.push(denoisedAo);

          const aoNode = denoisedAo as unknown as THREE.Node<'vec4'>;
          composedNode = vec4(
            scenePassColor.rgb.mul(mix(float(1.0), aoNode.r, float(0.64))),
            scenePassColor.a,
          );
        }

        if (rq.rayTracingMode === 'ssr' || rq.rayTracingMode === 'ssgi_ssr') {
          const ssrPass = ssr(
            composedNode,
            scenePassDepth,
            scenePassNormal as unknown as THREE.Node<'vec3'>,
            {
              metalnessNode: float(0.05),
            roughnessNode: scenePassRoughness.r,
            diffuseNode: scenePassDiffuse,
            binaryRefine: true,
            reflectNonMetals: true,
            camera: this.camera,
          });
          ssrPass.resolutionScale =
            resScaleCap === 'hi6k' ? 0.65 : resScaleCap === 'hi_dgpu' ? 0.5 : isOffline ? 1.0 : 0.75;
          ssrPass.quality.value = Math.max(0.35, Math.min(1.0, rq.raySteps));
          ssrPass.maxDistance.value = Math.max(8, this.planet.baseRadius * 1.1);
          ssrPass.thickness.value = Math.max(0.12, this.planet.nativeVoxelSize * 3.5);
          ssrPass.intensity.value = 0.88;
          this.activeSsrNode = ssrPass;
          this.pipelineDisposables.push(ssrPass);

          const specMask = float(1.0).sub(smoothstep(0.06, 0.52, scenePassRoughness.r));
          const hasHit = ssrPass.a.greaterThan(0.001).select(float(1.0), float(0.0));
          composedNode = vec4(
            composedNode.rgb.add(ssrPass.rgb.mul(specMask).mul(hasHit).mul(0.85)),
            composedNode.a,
          );
        }
      }

      if (hasVol) {
        composedNode = buildVolumetricAtmoCompositeNode({
          colorNode: composedNode,
          depthNode: scenePassDepth,
          sunDirNode: this.sunDirNode,
          planetRadiusNode: this.planetRadiusNode,
          atmoEnabledNode: this.atmoEnabledNode,
          atmoDensityNode: this.atmoDensityNode,
          rayleighNode: this.rayleighNode,
          mieNode: this.mieNode,
          scaleHeightNode: this.scaleHeightNode,
          volFogEnabledNode: this.volFogEnabledNode,
          atmoScatterEnabledNode: this.atmoScatterEnabledNode,
          volStepsNode: this.volStepsNode,
          contactShadowNode: this.contactShadowNode,
          solarIntensityNode: this.solarIntensityNode,
        });
      }

      if (rq.bloomEnabled) {
        const bloomPass = bloom(composedNode, this.activeBloomStrength, 0.45, 0.88);
        this.activeBloomNode = bloomPass;
        this.pipelineDisposables.push(bloomPass);
        composedNode = vec4(composedNode.rgb.add(bloomPass.rgb), composedNode.a);
      }

      if (this.activePostGradingEnabled) {
        composedNode = buildPostGradingCompositeNode({
          colorNode: composedNode,
          exposureGainNode: this.postExposureGainNode,
          contrastNode: this.postContrastNode,
          saturationNode: this.postSaturationNode,
          lutIntensityNode: this.postLutIntensityNode,
          shadowTintNode: this.postShadowTintNode,
          highlightTintNode: this.postHighlightTintNode,
          vignetteNode: this.postVignetteNode,
          filmGrainNode: this.postFilmGrainNode,
          simTimeNode: this.simTimeNode,
          aspectBarFracNode: this.postAspectBarFracNode,
        });
      }

      if (effectiveFilter === 'integral') {
        const aiNode = afterImage(composedNode, this.integralDampNode);
        this.pipelineDisposables.push(aiNode);
        composedNode = buildVisualFilterNode({
          texNode: aiNode.getTextureNode(),
          filterMode: effectiveFilter,
          filterModeNode: this.postFilterModeNode,
          filterIntensityNode: this.postFilterIntensityNode,
          filterScaleNode: this.postFilterScaleNode,
          simTimeNode: this.simTimeNode,
        });
      } else if (effectiveFilter !== 'none') {
        const texNode = convertToTexture(composedNode);
        composedNode = buildVisualFilterNode({
          texNode,
          filterMode: effectiveFilter,
          filterModeNode: this.postFilterModeNode,
          filterIntensityNode: this.postFilterIntensityNode,
          filterScaleNode: this.postFilterScaleNode,
          simTimeNode: this.simTimeNode,
        });
      }

      pipeline.outputNode = composedNode;
      pipeline.needsUpdate = true;
      this.renderPipeline = pipeline;
      this.activePipelineKey = desiredKey;
    } catch (err) {
      console.warn('[TerraSphere] 构建光追/体积后期管线失败，回退基础管线:', err);
      this.pipelineFailed = true;
      this.disposeRenderPipeline();
    }

    this.syncEnvironmentUniforms();
  }

  public setMultiViewportPanes(
    panes: ReadonlyArray<ViewportPaneConfig>,
    activePaneId?: string,
    onPaneAdjusted?: (
      paneId: string,
      patch: {
        yawOffsetDeg?: number;
        pitchOffsetDeg?: number;
        orthoZoom?: number;
        panOffset?: [number, number, number];
      },
    ) => void,
  ): void {
    if (onPaneAdjusted !== undefined) {
      this.onPaneAdjustedCb = onPaneAdjusted;
    }
    const prevById = new Map(this.multiViewportPanes.map((p) => [p.id, p]));
    const nextPanes = panes.map((p) => {
      const prev = prevById.get(p.id);
      const nextPan = clampPanePanOffset(p.panOffset);
      if (prev) {
        // Explicit UI updates overwrite live pointer overrides
        if (Math.abs((prev.orthoZoom ?? 1) - (p.orthoZoom ?? 1)) > 1e-4) {
          this.multiViewportOrthoZoomOverrides.set(p.id, p.orthoZoom ?? 1);
        }
        if (
          Math.abs((prev.yawOffsetDeg ?? 0) - (p.yawOffsetDeg ?? 0)) > 1e-4 ||
          Math.abs((prev.pitchOffsetDeg ?? 0) - (p.pitchOffsetDeg ?? 0)) > 1e-4
        ) {
          this.multiViewportAngleOverrides.set(p.id, {
            yawDeg: clampPaneYawDeg(p.yawOffsetDeg),
            pitchDeg: clampPanePitchDeg(p.pitchOffsetDeg),
          });
        }
        const prevPan = clampPanePanOffset(prev.panOffset);
        if (
          Math.abs(prevPan[0] - nextPan[0]) > 1e-4 ||
          Math.abs(prevPan[1] - nextPan[1]) > 1e-4 ||
          Math.abs(prevPan[2] - nextPan[2]) > 1e-4
        ) {
          this.multiViewportPanOverrides.set(p.id, nextPan);
        }
      } else {
        this.multiViewportOrthoZoomOverrides.set(p.id, p.orthoZoom ?? 1);
        this.multiViewportAngleOverrides.set(p.id, {
          yawDeg: clampPaneYawDeg(p.yawOffsetDeg),
          pitchDeg: clampPanePitchDeg(p.pitchOffsetDeg),
        });
        this.multiViewportPanOverrides.set(p.id, nextPan);
      }
      const zoomOv = this.multiViewportOrthoZoomOverrides.get(p.id) ?? p.orthoZoom ?? 1.0;
      const angOv = this.multiViewportAngleOverrides.get(p.id);
      const panOv = this.multiViewportPanOverrides.get(p.id) ?? nextPan;
      return {
        ...p,
        orthoZoom: zoomOv,
        yawOffsetDeg: angOv?.yawDeg ?? clampPaneYawDeg(p.yawOffsetDeg),
        pitchOffsetDeg: angOv?.pitchDeg ?? clampPanePitchDeg(p.pitchOffsetDeg),
        panOffset: panOv,
      };
    });
    const validIds = new Set(nextPanes.map((p) => p.id));
    for (const k of Array.from(this.multiViewportOrthoZoomOverrides.keys())) {
      if (!validIds.has(k)) {
        this.multiViewportOrthoZoomOverrides.delete(k);
      }
    }
    for (const k of Array.from(this.multiViewportAngleOverrides.keys())) {
      if (!validIds.has(k)) {
        this.multiViewportAngleOverrides.delete(k);
      }
    }
    for (const k of Array.from(this.multiViewportPanOverrides.keys())) {
      if (!validIds.has(k)) {
        this.multiViewportPanOverrides.delete(k);
      }
    }
    const prevCount = this.multiViewportPanes.length;
    this.multiViewportPanes = nextPanes;
    if (activePaneId && validIds.has(activePaneId)) {
      this.activeViewportPaneId = activePaneId;
    } else if (nextPanes.length > 0 && !validIds.has(this.activeViewportPaneId)) {
      this.activeViewportPaneId = nextPanes[0].id;
    }
    if (nextPanes.length <= 1) {
      this.disposePaneRenderTargets();
    }
    if (this.renderer && (prevCount > 1 || nextPanes.length > 1)) {
      this.applyEffectivePixelRatio(true);
      if (!this.isOfflineRendering && !this.isGenerating) {
        this.renderActiveScene();
      }
    }
  }

  public setActiveViewportPane(paneId: string): void {
    this.activeViewportPaneId = paneId;
  }

  private disposePaneRenderTargets(): void {
    for (const slot of this.paneRtPool) {
      if (!slot) continue;
      slot.rt.dispose();
      slot.blitMat.dispose();
    }
    this.paneRtPool = [];
  }

  private ensurePaneRenderTargetSlot(
    idx: number,
    width: number,
    height: number,
    nearest: boolean,
  ) {
    if (!this.renderer) return null;
    const existing = this.paneRtPool[idx];
    const filter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
    if (
      existing &&
      existing.w === width &&
      existing.h === height &&
      existing.nearest === nearest
    ) {
      return existing;
    }
    if (existing) {
      existing.rt.dispose();
      existing.blitMat.dispose();
    }
    const rt = new THREE.RenderTarget(width, height, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      colorSpace: THREE.NoColorSpace,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
      minFilter: filter,
      magFilter: filter,
      samples: 0,
    });
    const texNode = tslTexture(rt.texture);
    const blitMat = new THREE.MeshBasicNodeMaterial();
    blitMat.name = `PaneResBlit_${idx}`;
    blitMat.toneMapped = true;
    blitMat.depthTest = false;
    blitMat.depthWrite = false;
    blitMat.blending = THREE.NoBlending;
    blitMat.colorNode = texNode.sample(uv());
    const quad = new THREE.QuadMesh(blitMat);
    const entry = { rt, texNode, blitMat, quad, w: width, h: height, nearest };
    this.paneRtPool[idx] = entry;
    return entry;
  }

  private disposeCompoundEyeAtlas(): void {
    if (this.compoundEyeAtlas) {
      this.compoundEyeAtlas.rt.dispose();
      this.compoundEyeAtlas.blitMat.dispose();
      this.compoundEyeAtlas = null;
    }
    this.cachedCompoundEyeLayout = null;
    this.cachedCompoundEyeLayoutKey = '';
  }

  private getOrBuildCompoundEyeLayout(aspect: number): CompoundEyeLayout {
    const ce = clampCompoundEyeConfig(this.config.compoundEye);
    const maxDim = Math.min(2048, Math.max(512, this.backendDiagnostic.maxTextureDim || 2048));
    const safeAspect = Math.max(0.35, Math.min(4.0, aspect));
    const key = [
      ce.ommatidiaCount,
      ce.cellResolution,
      ce.interOmmatidialAngleDeg,
      ce.perEyeFovDeg,
      ce.parallaxBaseline,
      ce.coveragePct,
      ce.lensDistortion,
      ce.brightnessVariance,
      ce.septumWidth,
      safeAspect.toFixed(3),
      maxDim,
    ].join('|');
    if (this.cachedCompoundEyeLayout && this.cachedCompoundEyeLayoutKey === key) {
      return this.cachedCompoundEyeLayout;
    }
    const layout = buildCompoundEyeLayout(ce, safeAspect, maxDim);
    this.cachedCompoundEyeLayout = layout;
    this.cachedCompoundEyeLayoutKey = key;
    return layout;
  }

  private ensureCompoundEyeAtlas(width: number, height: number, nearest: boolean) {
    if (!this.renderer) return null;
    const existing = this.compoundEyeAtlas;
    if (
      existing &&
      existing.w === width &&
      existing.h === height &&
      existing.nearest === nearest
    ) {
      return existing;
    }
    if (existing) {
      existing.rt.dispose();
      existing.blitMat.dispose();
    }
    const filter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
    const rt = new THREE.RenderTarget(width, height, {
      type: THREE.HalfFloatType,
      format: THREE.RGBAFormat,
      colorSpace: THREE.NoColorSpace,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
      minFilter: filter,
      magFilter: filter,
      samples: 0,
    });
    const texNode = tslTexture(rt.texture);

    const uAspect = uniform(16 / 9);
    const uHexScale = uniform(0.16);
    const uMinIx = uniform(-4);
    const uMaxIy = uniform(4);
    const uAtlasCols = uniform(9);
    const uAtlasRows = uniform(9);
    const uCellRes = uniform(20);
    const uCoverageNorm = uniform(0.92);
    const uLensDistortion = uniform(0.34);
    const uBrightnessVariance = uniform(0.16);
    const uSeptumWidth = uniform(0.08);

    const SQRT3 = 1.73205080757;
    const INV_SQRT3_TWO = 1.15470053838; // 2 / sqrt(3)

    const compositeColor = Fn(() => {
      const st = uv();
      const p = vec2(st.x.sub(0.5).mul(uAspect), st.y.sub(0.5));
      const period = vec2(uHexScale, uHexScale.mul(SQRT3));
      const halfP = period.mul(0.5);

      const modA = fract(p.div(period)).mul(period).sub(halfP);
      const pShift = p.sub(halfP);
      const modB = fract(pShift.div(period)).mul(period).sub(halfP);

      const useA = dot(modA, modA).lessThan(dot(modB, modB));
      const gv = select(useA, modA, modB);
      const cellCenter = p.sub(gv);

      // Exact matching axial lattice indices (ix, iy) matching buildCompoundEyeLayout 1:1
      const rowStepY = uHexScale.mul(SQRT3 * 0.5);
      const iy = floor(cellCenter.y.div(rowStepY).add(0.5));
      const isOdd = abs(iy.sub(floor(iy.mul(0.5)).mul(2.0)));
      const ix = floor(cellCenter.x.div(uHexScale).sub(isOdd.mul(0.5)).add(0.5));

      const tileCol = tslClamp(ix.sub(uMinIx), 0.0, uAtlasCols.sub(1.0));
      const tileRow = tslClamp(uMaxIy.sub(iy), 0.0, uAtlasRows.sub(1.0));

      // Hexagonal inradius normalized radial distance (0 at facet center, 1.0 at hex border)
      const agv = abs(gv);
      const hexDist = max(agv.x, agv.x.mul(0.5).add(agv.y.mul(SQRT3 * 0.5))).div(uHexScale);
      const rNorm = tslClamp(hexDist.mul(2.0), 0.0, 1.0);

      // Per-ommatidium radial barrel distortion inside local square tile [0..1]^2
      const dLocal = gv.div(uHexScale.mul(INV_SQRT3_TWO));
      const r2 = dot(dLocal, dLocal);
      const barrelScale = float(1.0).add(uLensDistortion.mul(r2.mul(3.6).sub(0.32)));
      const localRaw = vec2(0.5, 0.5).add(dLocal.mul(barrelScale));
      const halfTexel = float(0.65).div(max(float(4.0), uCellRes));
      const localClamped = tslClamp(localRaw, halfTexel, float(1.0).sub(halfTexel));

      const atlasU = tileCol.add(localClamped.x).div(uAtlasCols);
      const tileFromBottom = uAtlasRows.sub(1.0).sub(tileRow);
      const atlasV = tileFromBottom.add(localClamped.y).div(uAtlasRows);

      const sampled = texNode.sample(vec2(atlasU, atlasV));

      // Subtle biological photoreceptor luminance + spectral sensitivity variance
      const h1 = fract(sin(dot(vec2(ix, iy), vec2(127.1, 311.7))).mul(43758.5453));
      const h2 = fract(sin(dot(vec2(ix, iy), vec2(269.5, 183.3))).mul(43758.5453));
      const lumGain = float(1.0).add(h1.sub(0.5).mul(2.0).mul(uBrightnessVariance));
      const tintScale = uBrightnessVariance.mul(2.2);
      const tintRgb = vec3(
        float(1.0).add(h2.sub(0.5).mul(0.16).mul(tintScale)),
        float(1.0).add(h1.sub(0.5).mul(0.08).mul(tintScale)),
        float(1.0).sub(h2.sub(0.5).mul(0.16).mul(tintScale)),
      );

      // Natural corneal acceptance cosine vignette + dark chitin inter-facet septum
      const lensVignette = tslClamp(
        float(1.0).sub(pow(rNorm, 1.9).mul(float(0.24).add(uSeptumWidth.mul(1.1)))),
        0.12,
        1.0,
      );
      const septumInner = max(float(0.55), float(1.0).sub(uSeptumWidth.mul(1.75)));
      const septumMask = smoothstep(float(0.995), septumInner, rNorm);

      const shadedRgb = sampled.rgb.mul(tintRgb).mul(lumGain).mul(lensVignette);
      const cellRgb = mix(vec3(0.012, 0.016, 0.022), shadedRgb, septumMask);

      // Dome aperture mask when coveragePct < 100%
      const halfW = max(float(0.001), uAspect.mul(0.5));
      const domeDist = length(vec2(cellCenter.x.div(halfW), cellCenter.y.div(0.5)));
      const inDome = step(domeDist, uCoverageNorm);
      const outBg = vec3(0.007, 0.009, 0.014);
      const finalRgb = select(
        uCoverageNorm.greaterThanEqual(0.995),
        cellRgb,
        mix(outBg, cellRgb, inDome),
      );
      return vec4(finalRgb, float(1.0));
    })();

    const blitMat = new THREE.MeshBasicNodeMaterial();
    blitMat.name = 'CompoundEyeComposite';
    blitMat.toneMapped = true;
    blitMat.depthTest = false;
    blitMat.depthWrite = false;
    blitMat.blending = THREE.NoBlending;
    blitMat.colorNode = compositeColor;
    const quad = new THREE.QuadMesh(blitMat);

    const entry = {
      rt,
      texNode,
      blitMat,
      quad,
      w: width,
      h: height,
      nearest,
      uAspect,
      uHexScale,
      uMinIx,
      uMaxIy,
      uAtlasCols,
      uAtlasRows,
      uCellRes,
      uCoverageNorm,
      uLensDistortion,
      uBrightnessVariance,
      uSeptumWidth,
    };
    this.compoundEyeAtlas = entry;
    return entry;
  }

  private renderCompoundEyeScene(
    targetRect?: { x: number; y: number; width: number; height: number },
    logicalW = 1,
    logicalH = 1,
  ): void {
    if (!this.renderer || !this.scene || !this.camera) return;
    const viewW = targetRect ? Math.max(1, targetRect.width) : Math.max(1, this.container?.clientWidth ?? 1);
    const viewH = targetRect ? Math.max(1, targetRect.height) : Math.max(1, this.container?.clientHeight ?? 1);
    const aspect = viewW / viewH;
    const layout = this.getOrBuildCompoundEyeLayout(aspect);
    const atlas = this.ensureCompoundEyeAtlas(
      layout.atlasWidth,
      layout.atlasHeight,
      layout.effectiveCellRes <= 26,
    );
    if (!atlas) {
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const ce = layout.config;
    atlas.uAspect.value = layout.aspect;
    atlas.uHexScale.value = layout.hexScale;
    atlas.uMinIx.value = layout.minIx;
    atlas.uMaxIy.value = layout.maxIy;
    atlas.uAtlasCols.value = layout.atlasCols;
    atlas.uAtlasRows.value = layout.atlasRows;
    atlas.uCellRes.value = layout.effectiveCellRes;
    atlas.uCoverageNorm.value = layout.coverageNorm;
    atlas.uLensDistortion.value = ce.lensDistortion;
    atlas.uBrightnessVariance.value = ce.brightnessVariance;
    atlas.uSeptumWidth.value = ce.septumWidth;

    if (!this.compoundEyeMicroCamera) {
      this.compoundEyeMicroCamera = new THREE.PerspectiveCamera(
        ce.perEyeFovDeg,
        1.0,
        this.camera.near,
        this.camera.far,
      );
    }
    const microCam = this.compoundEyeMicroCamera;
    microCam.fov = ce.perEyeFovDeg;
    microCam.aspect = 1.0;
    microCam.near = this.camera.near;
    microCam.far = this.camera.far;
    microCam.updateProjectionMatrix();

    this.camera.updateMatrixWorld();
    this.camera.getWorldDirection(this._v1).normalize();
    this._v2.crossVectors(this._v1, this.camera.up);
    if (this._v2.lengthSq() < 1e-6) {
      this._v2.set(1, 0, 0);
    } else {
      this._v2.normalize();
    }
    this._v3.crossVectors(this._v2, this._v1).normalize();

    const basePos: [number, number, number] = [
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
    ];
    const baseFwd: [number, number, number] = [this._v1.x, this._v1.y, this._v1.z];
    const baseRight: [number, number, number] = [this._v2.x, this._v2.y, this._v2.z];
    const baseUp: [number, number, number] = [this._v3.x, this._v3.y, this._v3.z];

    const scale = this.getPlanetScale();
    const distToTarget = this.camera.position.distanceTo(this.perspTarget);
    const safeDist = Math.max(this.planet.nativeVoxelSize * 6, distToTarget || this.perspDist);
    const baseDomeSpan = Math.min(
      Math.max(safeDist * 0.045, 0.06 * scale),
      this.planet.baseRadius * 0.35,
    );
    const worldBaseline = baseDomeSpan * ce.parallaxBaseline;

    const prevAutoClear = this.renderer.autoClear;
    const cellRes = layout.effectiveCellRes;
    try {
      this.renderer.autoClear = false;
      this.renderer.setRenderTarget(atlas.rt);
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, layout.atlasWidth, layout.atlasHeight);
      this.renderer.clear(true, true, true);
      this.renderer.setScissorTest(true);

      for (let i = 0; i < layout.cells.length; i++) {
        const cell = layout.cells[i];
        const pose = computeOmmatidiumWorldPose(
          basePos,
          baseFwd,
          baseUp,
          baseRight,
          cell,
          worldBaseline,
          ce.perEyeFovDeg,
          safeDist,
        );
        microCam.position.set(pose.position[0], pose.position[1], pose.position[2]);
        microCam.up.set(pose.up[0], pose.up[1], pose.up[2]);
        microCam.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
        microCam.updateMatrixWorld();

        const px = cell.tileCol * cellRes;
        const py = cell.tileRow * cellRes;
        this.renderer.setViewport(px, py, cellRes, cellRes);
        this.renderer.setScissor(px, py, cellRes, cellRes);
        this.renderer.clearDepth();
        this.renderer.render(this.scene, microCam);
      }

      this.renderer.setRenderTarget(null);
      if (targetRect) {
        this.renderer.setScissorTest(true);
        this.renderer.setViewport(targetRect.x, targetRect.y, targetRect.width, targetRect.height);
        this.renderer.setScissor(targetRect.x, targetRect.y, targetRect.width, targetRect.height);
      } else {
        this.renderer.setScissorTest(false);
        this.renderer.setViewport(0, 0, viewW, viewH);
      }
      this.renderer.clearDepth();
      atlas.quad.render(this.renderer);
    } finally {
      this.renderer.setRenderTarget(null);
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, targetRect ? logicalW : viewW, targetRect ? logicalH : viewH);
      this.renderer.autoClear = prevAutoClear;
    }
  }

  private getEffectiveMultiPaneCanvasScale(): number {
    let effScale = clampRenderResolutionScale(this.config.renderResolutionScale);
    if (this.multiViewportPanes.length > 1) {
      for (const p of this.multiViewportPanes) {
        if (typeof p.resolutionScale === 'number' && Number.isFinite(p.resolutionScale)) {
          effScale = Math.max(effScale, clampRenderResolutionScale(p.resolutionScale));
        }
      }
    }
    return effScale;
  }

  private getPaneLookTarget(out: THREE.Vector3): THREE.Vector3 {
    if (this.config.cameraMode === 'detail') {
      return out.copy(this.detailTarget);
    }
    if (this.config.cameraMode === 'perspective') {
      return out.copy(this.perspTarget);
    }
    if (this.config.cameraMode === 'orbit') {
      return out.set(0, 0, 0);
    }
    if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
      return out.copy(this.playerPos);
    }
    return out.set(0, 0, 0);
  }

  private resolveSubPaneBasis(
    pane: ViewportPaneConfig,
    target: THREE.Vector3,
    yawDeg: number,
    pitchDeg: number,
    dir: THREE.Vector3,
    up: THREE.Vector3,
  ): void {
    if (pane.viewPreset === 'active') {
      this.camera.getWorldDirection(dir).negate();
      up.copy(this.camera.up);
      if (this.camera.position.distanceTo(target) > 1e-4) {
        dir.copy(this.camera.position).sub(target).normalize();
      }
    } else if (pane.viewPreset === 'perspective') {
      dir.copy(this.perspDir).normalize();
      up.copy(this.perspUpVec).normalize();
    } else if (pane.viewPreset === 'top') {
      dir.set(0, 1, 0);
      up.set(0, 0, -1);
    } else if (pane.viewPreset === 'bottom') {
      dir.set(0, -1, 0);
      up.set(0, 0, 1);
    } else if (pane.viewPreset === 'front') {
      dir.set(0, 0, 1);
      up.set(0, 1, 0);
    } else if (pane.viewPreset === 'back') {
      dir.set(0, 0, -1);
      up.set(0, 1, 0);
    } else if (pane.viewPreset === 'right') {
      dir.set(1, 0, 0);
      up.set(0, 1, 0);
    } else if (pane.viewPreset === 'left') {
      dir.set(-1, 0, 0);
      up.set(0, 1, 0);
    } else {
      dir.set(1, 0.82, 1).normalize();
      up.set(0, 1, 0);
    }

    if (Math.abs(yawDeg) > 1e-4 || Math.abs(pitchDeg) > 1e-4) {
      const rotated = computeSubPaneDirectionVectors(
        [dir.x, dir.y, dir.z],
        [up.x, up.y, up.z],
        yawDeg,
        pitchDeg,
      );
      dir.set(rotated.dir[0], rotated.dir[1], rotated.dir[2]);
      up.set(rotated.up[0], rotated.up[1], rotated.up[2]);
    }
  }

  public nudgeSubPanePan(
    paneId: string,
    dxPx: number,
    dyPx: number,
  ): [number, number, number] | null {
    if (Math.abs(dxPx) < 1e-5 && Math.abs(dyPx) < 1e-5) return null;
    const pane = this.multiViewportPanes.find((p) => p.id === paneId);
    if (!pane) return null;
    const radius = Math.max(0.5, this.planet.baseRadius);
    const standOff = Math.max(radius * 2.5, this.perspDist || radius * 2.2);
    const angOv = this.multiViewportAngleOverrides.get(pane.id);
    const yawDeg = angOv?.yawDeg ?? pane.yawOffsetDeg ?? 0;
    const pitchDeg = angOv?.pitchDeg ?? pane.pitchOffsetDeg ?? 0;
    const zoom = Math.max(
      0.15,
      Math.min(24, this.multiViewportOrthoZoomOverrides.get(pane.id) ?? pane.orthoZoom ?? 1.0),
    );
    const baseTarget = this.getPaneLookTarget(this._v1);
    const dir = this._v2;
    const up = this._v3;
    this.resolveSubPaneBasis(pane, baseTarget, yawDeg, pitchDeg, dir, up);
    // dir points target -> camera, so camera right = up × dir, camera up = dir × right
    const right = this._v4.crossVectors(up, dir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    else right.normalize();
    const camUp = new THREE.Vector3().crossVectors(dir, right).normalize();

    const speed =
      pane.projection === 'orthographic'
        ? (2.96 / zoom) * 0.0022
        : ((standOff / Math.sqrt(zoom)) / radius) * 0.0018;
    const cur = this.multiViewportPanOverrides.get(pane.id) ?? clampPanePanOffset(pane.panOffset);
    const next = clampPanePanOffset([
      cur[0] + (-right.x * dxPx + camUp.x * dyPx) * speed,
      cur[1] + (-right.y * dxPx + camUp.y * dyPx) * speed,
      cur[2] + (-right.z * dxPx + camUp.z * dyPx) * speed,
    ]);
    this.multiViewportPanOverrides.set(pane.id, next);
    return next;
  }

  public commitSubPanePan(paneId: string): void {
    const panOv = this.multiViewportPanOverrides.get(paneId);
    if (panOv && this.onPaneAdjustedCb) {
      this.onPaneAdjustedCb(paneId, { panOffset: panOv });
    }
  }

  private configureSubPaneCamera(
    pane: ViewportPaneConfig,
    aspect: number,
  ): THREE.Camera {
    const angOv = this.multiViewportAngleOverrides.get(pane.id);
    const yawDeg = angOv?.yawDeg ?? pane.yawOffsetDeg ?? 0;
    const pitchDeg = angOv?.pitchDeg ?? pane.pitchOffsetDeg ?? 0;
    const zoom = Math.max(
      0.15,
      Math.min(24, this.multiViewportOrthoZoomOverrides.get(pane.id) ?? pane.orthoZoom ?? 1.0),
    );
    const panOv = this.multiViewportPanOverrides.get(pane.id) ?? clampPanePanOffset(pane.panOffset);
    const hasCustomAngle = Math.abs(yawDeg) > 1e-4 || Math.abs(pitchDeg) > 1e-4;
    const hasCustomPan = Math.hypot(panOv[0], panOv[1], panOv[2]) > 1e-4;

    if (
      pane.viewPreset === 'active' &&
      pane.projection === 'perspective' &&
      !hasCustomAngle &&
      !hasCustomPan &&
      Math.abs(zoom - 1.0) < 1e-4
    ) {
      this.camera.aspect = Math.max(0.05, aspect);
      this.camera.updateProjectionMatrix();
      return this.camera;
    }

    const scale = this.getPlanetScale();
    const radius = Math.max(0.5, this.planet.baseRadius);
    const target = this.getPaneLookTarget(this._v1);
    const standOff = Math.max(radius * 2.5, this.perspDist || radius * 2.2);

    const dir = this._v2;
    const up = this._v3;
    this.resolveSubPaneBasis(pane, target, yawDeg, pitchDeg, dir, up);

    if (hasCustomPan) {
      target.x += panOv[0] * radius;
      target.y += panOv[1] * radius;
      target.z += panOv[2] * radius;
    }

    if (pane.projection === 'orthographic') {
      if (!this.paneOrthoCamera) {
        this.paneOrthoCamera = new THREE.OrthographicCamera(-10, 10, 10, -10, 0.05, 500);
      }
      const halfH = Math.max(this.planet.nativeVoxelSize * 8, (radius * 1.48) / zoom);
      const safeAspect = Math.max(0.05, aspect);
      this.paneOrthoCamera.left = -halfH * safeAspect;
      this.paneOrthoCamera.right = halfH * safeAspect;
      this.paneOrthoCamera.top = halfH;
      this.paneOrthoCamera.bottom = -halfH;
      this.paneOrthoCamera.near = Math.max(0.005, 0.05 * scale);
      this.paneOrthoCamera.far = Math.max(420, 420 * scale);
      this.paneOrthoCamera.position.copy(target).addScaledVector(dir, standOff);
      this.paneOrthoCamera.up.copy(up);
      this.paneOrthoCamera.lookAt(target);
      this.paneOrthoCamera.updateProjectionMatrix();
      return this.paneOrthoCamera;
    }

    if (!this.panePerspCamera) {
      this.panePerspCamera = new THREE.PerspectiveCamera(50, Math.max(0.05, aspect), 0.05, 500);
    }
    this.panePerspCamera.fov = clamp(this.config.perspectiveFov ?? 55, 18, 115);
    this.panePerspCamera.aspect = Math.max(0.05, aspect);
    this.panePerspCamera.near = Math.max(0.01, 0.1 * scale);
    this.panePerspCamera.far = Math.max(360, 360 * scale);
    this.panePerspCamera.position.copy(target).addScaledVector(dir, standOff / Math.sqrt(zoom));
    this.panePerspCamera.up.copy(up);
    this.panePerspCamera.lookAt(target);
    this.panePerspCamera.updateProjectionMatrix();
    return this.panePerspCamera;
  }

  private renderWithPaneVisualOverrides(
    pane: ViewportPaneConfig,
    drawFn: () => void,
  ): void {
    const hasModeOverride = pane.terrainMode && pane.terrainMode !== 'inherit';
    const hasOverlayOverride = pane.overlayMode && pane.overlayMode !== 'inherit';
    const hasFluidOverride = pane.fluidStyle && pane.fluidStyle !== 'inherit';
    if (!hasModeOverride && !hasOverlayOverride && !hasFluidOverride) {
      drawFn();
      return;
    }

    const savedWire = this.terrainMaterial ? this.terrainMaterial.wireframe : false;
    const savedWaterWire = this.waterMaterial ? this.waterMaterial.wireframe : false;
    const savedMetaballWire = this.waterMetaballMaterial ? this.waterMetaballMaterial.wireframe : false;
    const savedOverlayVal = Number(this.overlayModeNode.value);
    const savedVoxelEdgesVal = Number(this.voxelEdgesNode.value);
    const savedIsBlockyVal = Number(this.isBlockyNode.value);
    const savedInstVis = this.gpuVoxelPipeline ? this.gpuVoxelPipeline.instancedMesh.visible : false;
    const savedDdaVis = this.gpuVoxelPipeline ? this.gpuVoxelPipeline.ddaMesh.visible : false;
    const savedHighResVis = this.highResGroup ? this.highResGroup.visible : true;
    const savedChunkVis = this.chunkMeshes.map((m) => (m ? m.visible : false));

    const savedGpuFluidParticleVis = this.gpuMultiphaseFluid
      ? this.gpuMultiphaseFluid.particleMesh.visible
      : false;
    const savedGpuFluidSsfrVis = this.gpuMultiphaseFluid
      ? this.gpuMultiphaseFluid.ssfrProxyMesh.visible
      : false;
    const savedGpuFluidStyle = this.gpuMultiphaseFluid
      ? this.gpuMultiphaseFluid.getFluidRenderStyle()
      : null;
    const savedWaterVis = this.waterMesh ? this.waterMesh.visible : false;
    const savedSplashVis = this.splashMesh ? this.splashMesh.visible : false;
    const savedSplashGeo = this.splashMesh ? this.splashMesh.geometry : null;

    const effOverlay = hasOverlayOverride ? pane.overlayMode as TerrainOverlayMode : this.config.terrainOverlay;

    try {
      if (hasOverlayOverride) {
        this.overlayModeNode.value =
          effOverlay === 'temperature'
            ? 1.0
            : effOverlay === 'density'
              ? 2.0
              : effOverlay === 'metabolism'
                ? 3.0
                : effOverlay === 'pressure'
                  ? 4.0
                  : 0.0;
      }

      if (hasModeOverride) {
        const hwGpu = this.isHardwareWebGpu() && Boolean(this.gpuVoxelPipeline?.gpuHealthy);
        if (pane.terrainMode === 'wireframe') {
          if (this.terrainMaterial) this.terrainMaterial.wireframe = true;
          if (this.waterMaterial) this.waterMaterial.wireframe = true;
          if (this.waterMetaballMaterial) this.waterMetaballMaterial.wireframe = true;
          if (this.gpuVoxelPipeline) {
            this.gpuVoxelPipeline.instancedMesh.visible = false;
            this.gpuVoxelPipeline.ddaMesh.visible = false;
          }
          if (this.hasWorld) {
            const showMacro = !this.planet.isHighResStreaming || !this.lastHighResHideMacro;
            for (const m of this.chunkMeshes) if (m) m.visible = showMacro;
            if (this.highResGroup) this.highResGroup.visible = true;
          }
        } else if (pane.terrainMode === 'voxel_edges') {
          if (this.terrainMaterial) this.terrainMaterial.wireframe = false;
          this.voxelEdgesNode.value = 1.0;
        } else if (pane.terrainMode === 'smooth') {
          if (this.terrainMaterial) this.terrainMaterial.wireframe = false;
          this.isBlockyNode.value = 0.0;
          if (this.gpuVoxelPipeline) {
            this.gpuVoxelPipeline.instancedMesh.visible = false;
            this.gpuVoxelPipeline.ddaMesh.visible = false;
          }
          if (this.hasWorld) {
            const showMacro = !this.planet.isHighResStreaming || !this.lastHighResHideMacro;
            for (const m of this.chunkMeshes) if (m) m.visible = showMacro;
            if (this.highResGroup) this.highResGroup.visible = true;
          }
        } else if (pane.terrainMode === 'blocky_dda' || pane.terrainMode === 'blocky_instanced') {
          if (this.terrainMaterial) this.terrainMaterial.wireframe = false;
          if (hwGpu && this.gpuVoxelPipeline) {
            const useInst = pane.terrainMode === 'blocky_instanced';
            if (useInst && this.hasWorld && this.gpuVoxelPipeline.liveVisibleInstances === 0) {
              this.gpuVoxelPipeline.rebuildSurfaceCpu(this.planet.isInteriorCutawayEnabled());
            }
            this.gpuVoxelPipeline.instancedMesh.visible = useInst;
            this.gpuVoxelPipeline.ddaMesh.visible = !useInst;
            for (const m of this.chunkMeshes) if (m) m.visible = false;
            if (this.highResGroup) this.highResGroup.visible = false;
          } else {
            this.isBlockyNode.value = 1.0;
            this.voxelEdgesNode.value = 1.0;
          }
        }
      }

      if ((hasOverlayOverride || hasModeOverride) && this.gpuVoxelPipeline?.gpuHealthy) {
        const wantEdges =
          pane.terrainMode === 'voxel_edges'
            ? true
            : pane.terrainMode === 'smooth'
              ? false
              : this.config.voxelEdges;
        this.gpuVoxelPipeline.syncUniforms({
          planetRadius: this.planet.baseRadius,
          surfaceAtm: this.config.atmosphere.surfacePressureAtm,
          gravityScale: this.config.gravityScale,
          coreTempC: this.config.thermal.coreTempC,
          sunDir: [this.sunDirUniform.x, this.sunDirUniform.y, this.sunDirUniform.z],
          cutawayActive: this.planet.isInteriorCutawayEnabled(),
          overlayMode: effOverlay,
          voxelEdges: wantEdges,
          bloomEnabled: this.config.renderQuality.bloomEnabled,
          visualStyle: resolveVisualStyleMode(this.config.visualStyle),
          ddaMaxSteps: clampDdaMaxSteps(this.config.ddaMaxSteps),
          ddaDensityThreshold: clampDdaDensityThreshold(this.config.ddaDensityThreshold),
          voxelEdgeWidth: clampVoxelEdgeWidth(this.config.voxelEdgeWidth),
        });
      }

      if (hasFluidOverride && this.hasWorld) {
        const fStyle = resolveFluidRenderStyle(pane.fluidStyle);
        const gpuFluidOn = this.isGpuMultiphaseFluidActive() && Boolean(this.gpuMultiphaseFluid);
        if (gpuFluidOn && this.gpuMultiphaseFluid) {
          this.gpuMultiphaseFluid.setFluidRenderStyle(
            fStyle,
            clampFluidSmoothScale(this.config.fluidSmoothScale),
            clampSsfrBlurRadius(this.config.ssfrBlurRadius),
          );
          if (fStyle === 'spheres' || fStyle === 'polyhedra') {
            this.gpuMultiphaseFluid.setSsfrPipelineActive(false);
            this.gpuMultiphaseFluid.ssfrProxyMesh.visible = false;
            this.gpuMultiphaseFluid.particleMesh.visible = true;
            if (this.waterMesh) this.waterMesh.visible = false;
          } else if (fStyle === 'ssfr') {
            this.gpuMultiphaseFluid.setSsfrPipelineActive(true);
            this.gpuMultiphaseFluid.ssfrProxyMesh.visible = true;
            this.gpuMultiphaseFluid.particleMesh.visible = true;
            if (this.waterMesh) this.waterMesh.visible = false;
          } else {
            this.gpuMultiphaseFluid.setSsfrPipelineActive(false);
            this.gpuMultiphaseFluid.ssfrProxyMesh.visible = false;
            this.gpuMultiphaseFluid.particleMesh.visible = true;
            const hasSurf = (this.waterMesh?.geometry.getAttribute('position')?.count ?? 0) > 0;
            if (this.waterMesh) this.waterMesh.visible = hasSurf;
          }
        } else {
          if (this.splashMesh) {
            const targetGeo = fStyle === 'polyhedra' ? this.splashPolyGeo : this.splashSphereGeo;
            if (targetGeo) this.splashMesh.geometry = targetGeo;
            this.splashMesh.visible = true;
          }
          if (this.waterMesh) {
            this.waterMesh.visible = fStyle !== 'spheres' && fStyle !== 'polyhedra';
          }
        }
      }

      drawFn();
    } finally {
      if (this.terrainMaterial) this.terrainMaterial.wireframe = savedWire;
      if (this.waterMaterial) this.waterMaterial.wireframe = savedWaterWire;
      if (this.waterMetaballMaterial) this.waterMetaballMaterial.wireframe = savedMetaballWire;
      this.overlayModeNode.value = savedOverlayVal;
      this.voxelEdgesNode.value = savedVoxelEdgesVal;
      this.isBlockyNode.value = savedIsBlockyVal;
      if (this.gpuVoxelPipeline) {
        this.gpuVoxelPipeline.instancedMesh.visible = savedInstVis;
        this.gpuVoxelPipeline.ddaMesh.visible = savedDdaVis;
        if (hasOverlayOverride || hasModeOverride) {
          this.gpuVoxelPipeline.syncUniforms({
            planetRadius: this.planet.baseRadius,
            surfaceAtm: this.config.atmosphere.surfacePressureAtm,
            gravityScale: this.config.gravityScale,
            coreTempC: this.config.thermal.coreTempC,
            sunDir: [this.sunDirUniform.x, this.sunDirUniform.y, this.sunDirUniform.z],
            cutawayActive: this.planet.isInteriorCutawayEnabled(),
            overlayMode: this.config.terrainOverlay,
            voxelEdges: this.config.voxelEdges,
            bloomEnabled: this.config.renderQuality.bloomEnabled,
            visualStyle: resolveVisualStyleMode(this.config.visualStyle),
            ddaMaxSteps: clampDdaMaxSteps(this.config.ddaMaxSteps),
            ddaDensityThreshold: clampDdaDensityThreshold(this.config.ddaDensityThreshold),
            voxelEdgeWidth: clampVoxelEdgeWidth(this.config.voxelEdgeWidth),
          });
        }
      }
      if (this.highResGroup) this.highResGroup.visible = savedHighResVis;
      for (let ci = 0; ci < this.chunkMeshes.length; ci++) {
        const m = this.chunkMeshes[ci];
        if (m) m.visible = savedChunkVis[ci] ?? false;
      }
      if (hasFluidOverride) {
        if (this.gpuMultiphaseFluid && savedGpuFluidStyle) {
          this.gpuMultiphaseFluid.setFluidRenderStyle(
            savedGpuFluidStyle,
            clampFluidSmoothScale(this.config.fluidSmoothScale),
            clampSsfrBlurRadius(this.config.ssfrBlurRadius),
          );
          this.gpuMultiphaseFluid.setSsfrPipelineActive(savedGpuFluidStyle === 'ssfr');
          this.gpuMultiphaseFluid.particleMesh.visible = savedGpuFluidParticleVis;
          this.gpuMultiphaseFluid.ssfrProxyMesh.visible = savedGpuFluidSsfrVis;
        }
        if (this.waterMesh) this.waterMesh.visible = savedWaterVis;
        if (this.splashMesh) {
          if (savedSplashGeo) this.splashMesh.geometry = savedSplashGeo;
          this.splashMesh.visible = savedSplashVis;
        }
      }
    }
  }

  private renderActiveScene(): void {
    if (this.camera) {
      if (this.starPoints) {
        this.starPoints.position.copy(this.camera.position);
      }
      if (this.skyNebulaMesh) {
        this.skyNebulaMesh.position.copy(this.camera.position);
      }
    }
    const domW = this.renderer?.domElement?.width ?? 1;
    const domH = this.renderer?.domElement?.height ?? 1;
    const activePanes =
      this.phase === 'playing' && !this.isOfflineRendering && this.multiViewportPanes.length > 1
        ? this.multiViewportPanes
        : null;

    if (activePanes && this.container) {
      const logicalW = Math.max(1, this.container.clientWidth);
      const logicalH = Math.max(1, this.container.clientHeight);
      const rects = computeMultiViewportPaneRects(activePanes, logicalW, logicalH);
      const prevAspect = this.camera.aspect;
      const prevAutoClear = this.renderer.autoClear;
      const globalScale = clampRenderResolutionScale(this.config.renderResolutionScale);
      const canvasScale = this.getEffectiveMultiPaneCanvasScale();
      const baseDeviceDpr = computeEffectiveDprWithScale({
        rawDevicePixelRatio:
          typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1,
        isMobile: this.isMobileViewport,
        isSoftware: this.isSoftware || this.backendDiagnostic.isSoftwareRenderer,
        adaptiveScale: this.adaptiveDprScale,
        adaptiveEnabled: this.config.adaptiveResolutionEnabled ?? true,
        resolutionScale: 1.0,
      });

      try {
        this.renderer.autoClear = false;
        this.renderer.setScissorTest(false);
        this.renderer.setViewport(0, 0, logicalW, logicalH);
        this.renderer.clear(true, true, true);
        this.renderer.setScissorTest(true);

        for (let i = 0; i < rects.length; i++) {
          const rect = rects[i];
          const pane = activePanes[i];
          if (!pane || rect.width < 1 || rect.height < 1) continue;
          const cam = this.configureSubPaneCamera(pane, rect.width / rect.height);
          const paneTargetScale =
            typeof pane.resolutionScale === 'number' && Number.isFinite(pane.resolutionScale)
              ? clampRenderResolutionScale(pane.resolutionScale)
              : globalScale;
          const useCustomRt = Math.abs(paneTargetScale - canvasScale) > 1e-4;

          this.renderWithPaneVisualOverrides(pane, () => {
            if (useCustomRt) {
              const rtW = Math.max(
                1,
                Math.min(4096, Math.round(rect.width * baseDeviceDpr * paneTargetScale)),
              );
              const rtH = Math.max(
                1,
                Math.min(4096, Math.round(rect.height * baseDeviceDpr * paneTargetScale)),
              );
              const slot = this.ensurePaneRenderTargetSlot(
                i,
                rtW,
                rtH,
                paneTargetScale < 0.65,
              );
              if (slot) {
                this.renderer.setScissorTest(false);
                this.renderer.setRenderTarget(slot.rt);
                this.renderer.setViewport(0, 0, rtW, rtH);
                this.renderer.clear(true, true, true);
                this.renderer.render(this.scene, cam);
                this.renderer.setRenderTarget(null);

                this.renderer.setScissorTest(true);
                this.renderer.setViewport(rect.x, rect.y, rect.width, rect.height);
                this.renderer.setScissor(rect.x, rect.y, rect.width, rect.height);
                this.renderer.clearDepth();
                slot.quad.render(this.renderer);
                return;
              }
            }

            if (
              pane.viewPreset === 'active' &&
              this.config.cameraMode === 'compoundEye'
            ) {
              this.renderCompoundEyeScene(rect, logicalW, logicalH);
              return;
            }

            this.renderer.setScissorTest(true);
            this.renderer.setViewport(rect.x, rect.y, rect.width, rect.height);
            this.renderer.setScissor(rect.x, rect.y, rect.width, rect.height);
            this.renderer.clearDepth();
            this.renderer.render(this.scene, cam);
          });
        }
      } finally {
        this.renderer.setRenderTarget(null);
        this.renderer.setScissorTest(false);
        this.renderer.setViewport(0, 0, logicalW, logicalH);
        this.renderer.autoClear = prevAutoClear;
        this.camera.aspect = prevAspect;
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (
      this.phase === 'playing' &&
      !this.isOfflineRendering &&
      this.config.cameraMode === 'compoundEye'
    ) {
      this.renderCompoundEyeScene();
      return;
    }

    const tinyBufferBypass = domW < 32 || domH < 32;
    if (this.renderPipeline && !this.pipelineFailed && !tinyBufferBypass) {
      try {
        this.renderPipeline.render();
        return;
      } catch (err) {
        console.warn('[TerraSphere] RenderPipeline 渲染异常，已回退基础管线:', err);
        this.pipelineFailed = true;
        this.disposeRenderPipeline();
        this.syncEnvironmentUniforms();
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);

    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    dom.addEventListener('wheel', this.handleWheel, { passive: false });
    dom.addEventListener('contextmenu', this.handleContextMenu);
    document.addEventListener('pointerlockchange', this.handlePointerLockChange);
    document.addEventListener('pointerlockerror', this.handlePointerLockError);
  }

  private handlePointerLockChange = (): void => {
    const dom = this.renderer?.domElement;
    this.isPointerLocked = Boolean(dom && document.pointerLockElement === dom);
    if (this.isPointerLocked) {
      this.pointerNDC.set(0, 0);
      this.pointerActive = true;
    }
    this.cachedPointerHit = null;
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  };

  private handlePointerLockError = (): void => {
    this.isPointerLocked = false;
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  };

  private isDomViewportBlocked(): boolean {
    if (typeof document === 'undefined') return false;
    const ds = document.documentElement.dataset;
    return (
      ds.tsViewportBlocked === 'true' ||
      ds.tsMenuOpen === 'true' ||
      ds.tsRadialActive === 'true'
    );
  }

  private isCanvasInputTarget(target: EventTarget | null): boolean {
    const dom = this.renderer?.domElement;
    if (!dom || !target || typeof target !== 'object') return false;
    return typeof Node !== 'undefined' && target instanceof Node
      ? target === dom || dom.contains(target)
      : target === dom;
  }

  public cancelActiveViewportInteractions(): void {
    this.keys.clear();
    this.jumpQueued = false;
    this.landingJumpQueued = false;
    const wasSculpting = this.isSculpting;
    this.isSculpting = false;
    this.isDraggingOrbit = false;
    this.isPanningCamera = false;
    this.gravityManipState = null;
    this.pendingLmbLook = null;
    this.pointerActive = false;
    this.activeTouches.clear();
    this.prevPinchDist = 0;
    if (this.brushPreview) {
      this.brushPreview.visible = false;
    }
    if (wasSculpting) {
      this.planet.commitHistoryStroke();
    }
    this.releaseTractorBeam();
    this.syncToolActiveDomFlag();
  }

  public isToolInteractionActive(): boolean {
    const activeTouchSculpt = this.activeTouches.size > 0 && this.touchActionMode === 'sculpt';
    return (
      this.isSculpting ||
      this.isTractorDragging ||
      this.gravityManipState !== null ||
      this.cosmosPlacement !== null ||
      this.pendingLmbLook !== null ||
      activeTouchSculpt ||
      (typeof performance !== 'undefined' && performance.now() - this.lastToolActionAt < 450)
    );
  }

  private syncToolActiveDomFlag(): void {
    if (typeof document === 'undefined') return;
    const activeNow =
      this.isSculpting ||
      this.isTractorDragging ||
      this.gravityManipState !== null ||
      this.cosmosPlacement !== null ||
      this.pendingLmbLook !== null ||
      (this.activeTouches.size > 0 && this.touchActionMode === 'sculpt');
    if (activeNow) {
      document.documentElement.dataset.tsToolActive = 'true';
    } else {
      delete document.documentElement.dataset.tsToolActive;
    }
  }

  private handleContextMenu = (e: MouseEvent): void => {
    if (this.isToolInteractionActive() || (e.buttons & 1) !== 0) {
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    if (
      typeof document !== 'undefined' &&
      document.documentElement.dataset.tsNativeContextOnce === 'true'
    ) {
      return;
    }
    e.preventDefault();
  };

  private applyEffectivePixelRatio(forceResize = false): void {
    if (!this.renderer || this.isOfflineRendering) return;
    const effScale = this.getEffectiveMultiPaneCanvasScale();
    const rawTargetDpr = computeEffectiveDprWithScale({
      rawDevicePixelRatio:
        typeof window !== 'undefined' ? (window.devicePixelRatio || 1) : 1,
      isMobile: this.isMobileViewport,
      isSoftware: this.isSoftware || this.backendDiagnostic.isSoftwareRenderer,
      adaptiveScale: this.adaptiveDprScale,
      adaptiveEnabled: this.config.adaptiveResolutionEnabled ?? true,
      resolutionScale: effScale,
    });
    const w = this.container ? Math.max(1, this.container.clientWidth) : 1;
    const h = this.container ? Math.max(1, this.container.clientHeight) : 1;
    const paneCount = this.multiViewportPanes.length;
    const minPxPerAxis = paneCount > 1 ? 3 : 1;
    const safeBuf = computeSafeDrawingBufferDpr({
      containerWidth: w,
      containerHeight: h,
      desiredDpr: rawTargetDpr,
      minPixelsPerAxis: minPxPerAxis,
    });
    const targetDpr = safeBuf.dpr;
    const dprChanged = Math.abs(targetDpr - this.appliedPixelRatio) > 1e-8;
    if (dprChanged) {
      this.appliedPixelRatio = targetDpr;
      this.renderer.setPixelRatio(targetDpr);
    }
    if ((dprChanged || forceResize) && this.container) {
      this.renderer.setSize(w, h);
    }
    if (this.renderer.domElement) {
      this.renderer.domElement.style.imageRendering = effScale < 0.65 ? 'pixelated' : 'auto';
    }
  }

  private handleResize = (): void => {
    if (this.isDisposed || this.isOfflineRendering) return;
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.isMobileViewport = detectMobileTouchViewport();
    this.applyEffectivePixelRatio(true);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (!this.isGenerating) {
      this.renderActiveScene();
      if (this.hasWorld) {
        this.emitTelemetrySnapshot();
      }
    }
  };

  /**
   * Re-binds the live WebGPU/WebGL canvas and ResizeObserver to a container element
   * without tearing down or rebuilding the planetary scene (e.g. across Director Mode transitions).
   */
  public reattachContainer(nextContainer: HTMLElement | null): void {
    if (!nextContainer || this.isDisposed) return;
    this.container = nextContainer;
    const dom = this.renderer?.domElement;
    if (dom && dom.parentElement !== nextContainer) {
      nextContainer.appendChild(dom);
    }
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver.observe(nextContainer);
    }
    this.handleResize();
  }

  public getDirectorHardwareCaps(): {
    maxGpuTextureDim: number;
    webCodecsAvailable: boolean;
    mediaRecorderAvailable: boolean;
    gpuTier: GpuAdapterTier;
    adapterLabel: string;
    isWebGPU: boolean;
    hardwareEncoders: HardwareEncoderSupport | null;
  } {
    let maxGpuTextureDim = 8192;
    try {
      const backend = this.renderer?.backend as
        | {
            device?: { limits?: { maxTextureDimension2D?: number } };
            gl?: WebGL2RenderingContext;
          }
        | undefined;
      if (backend?.device?.limits?.maxTextureDimension2D) {
        maxGpuTextureDim = backend.device.limits.maxTextureDimension2D;
      } else if (backend?.gl) {
        const val = backend.gl.getParameter(backend.gl.MAX_TEXTURE_SIZE);
        if (typeof val === 'number' && val > 512) {
          maxGpuTextureDim = val;
        }
      }
    } catch {
      // safe default
    }
    const g = globalThis as unknown as {
      VideoEncoder?: unknown;
      VideoFrame?: unknown;
      MediaRecorder?: unknown;
    };
    return {
      maxGpuTextureDim,
      webCodecsAvailable: typeof g.VideoEncoder === 'function' && typeof g.VideoFrame === 'function',
      mediaRecorderAvailable: typeof g.MediaRecorder === 'function',
      gpuTier: this.backendDiagnostic.gpuTier,
      adapterLabel: this.backendDiagnostic.adapterLabel,
      isWebGPU: this.backendDiagnostic.backend === 'WebGPU',
      hardwareEncoders: this.hardwareEncoderCaps,
    };
  }

  private syncGpuAspectBarUniform(
    renderW: number,
    renderH: number,
    aspectMask: 'none' | '2.39:1' | '16:9' | '9:16',
    active: boolean,
  ): void {
    if (!active || aspectMask === 'none' || renderW <= 0 || renderH <= 0) {
      this.postAspectBarFracNode.value.set(0, 0);
      return;
    }
    const targetRatio =
      aspectMask === '2.39:1' ? 2.39 : aspectMask === '16:9' ? 16 / 9 : 9 / 16;
    const curRatio = renderW / renderH;
    if (curRatio < targetRatio - 0.01) {
      const activeHFrac = curRatio / targetRatio;
      this.postAspectBarFracNode.value.set(0, Math.max(0, (1 - activeHFrac) * 0.5));
    } else if (curRatio > targetRatio + 0.01) {
      const activeWFrac = targetRatio / curRatio;
      this.postAspectBarFracNode.value.set(Math.max(0, (1 - activeWFrac) * 0.5), 0);
    } else {
      this.postAspectBarFracNode.value.set(0, 0);
    }
  }

  public captureCameraKeyframe(label?: string): DirectorKeyframe {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);
    const lookDist =
      this.config.cameraMode === 'detail'
        ? Math.max(this.planet.nativeVoxelSize, this.camera.position.distanceTo(this.detailTarget))
        : this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye'
          ? Math.max(this.planet.nativeVoxelSize, this.camera.position.distanceTo(this.perspTarget))
          : Math.max(this.planet.baseRadius * 0.4, 4);
    const lookAt: [number, number, number] =
      this.config.cameraMode === 'detail'
        ? [this.detailTarget.x, this.detailTarget.y, this.detailTarget.z]
        : this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye'
          ? [this.perspTarget.x, this.perspTarget.y, this.perspTarget.z]
          : [
              this.camera.position.x + dir.x * lookDist,
              this.camera.position.y + dir.y * lookDist,
              this.camera.position.z + dir.z * lookDist,
            ];
    return {
      id: `kf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
      label: label ?? '机位',
      position: [this.camera.position.x, this.camera.position.y, this.camera.position.z],
      lookAt,
      up: [this.camera.up.x, this.camera.up.y, this.camera.up.z],
      fovDeg: this.camera.fov,
    };
  }

  public buildDirectorAnchor(): DirectorSceneAnchor {
    const dir = new THREE.Vector3();
    this.camera.getWorldDirection(dir);

    let tp: [number, number, number];
    if (this.config.cameraMode === 'detail') {
      tp = [this.detailTarget.x, this.detailTarget.y, this.detailTarget.z];
    } else if (
      (this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye') &&
      this.perspTarget.lengthSq() > 1e-4
    ) {
      const pLen = this.perspTarget.length();
      const nx = this.perspTarget.x / pLen;
      const ny = this.perspTarget.y / pLen;
      const nz = this.perspTarget.z / pLen;
      const sr = this.planet.findSurfaceRadiusAlongRay(nx, ny, nz);
      tp = [nx * sr, ny * sr, nz * sr];
    } else {
      const hit = this.planet.raycastTerrain(
        this.camera.position.x,
        this.camera.position.y,
        this.camera.position.z,
        dir.x,
        dir.y,
        dir.z,
        this.planet.worldHalf * 6,
      );
      if (hit.hit) {
        tp = [hit.x, hit.y, hit.z];
      } else {
        const pLen = Math.hypot(this.playerPos.x, this.playerPos.y, this.playerPos.z) || 1;
        const nx = this.playerPos.x / pLen;
        const ny = this.playerPos.y / pLen;
        const nz = this.playerPos.z / pLen;
        const sr = this.planet.findSurfaceRadiusAlongRay(nx, ny, nz);
        tp = [nx * sr, ny * sr, nz * sr];
      }
    }

    const tpLen = Math.hypot(tp[0], tp[1], tp[2]) || 1;
    const tn: [number, number, number] = [tp[0] / tpLen, tp[1] / tpLen, tp[2] / tpLen];
    const kf = this.captureCameraKeyframe('seed');

    return {
      baseRadius: this.planet.baseRadius,
      nativeVoxelSize: this.planet.nativeVoxelSize,
      targetPoint: tp,
      targetNormal: tn,
      currentPos: kf.position,
      currentLookAt: kf.lookAt,
      currentUp: kf.up,
      currentFovDeg: kf.fovDeg,
      sampleSurfaceRadius: (dx, dy, dz) => this.planet.findSurfaceRadiusAlongRay(dx, dy, dz),
    };
  }

  public startDirectorPreview(plan: DirectorShotPlan, onEnd?: () => void): void {
    this.directorPreviewPlan = {
      ...plan,
      keyframes: plan.keyframes.map((k) => ({ ...k })),
    };
    this.directorPreviewTime = 0;
    this.directorPreviewAnchor = this.buildDirectorAnchor();
    this.directorPreviewBaseSunAzimuth = this.config.sunAzimuthDeg;
    this.onDirectorPreviewEnd = onEnd;
  }

  public stopDirectorPreview(): void {
    if (!this.directorPreviewPlan) return;
    this.directorPreviewPlan = null;
    this.directorPreviewAnchor = null;
    this.config.sunAzimuthDeg = this.directorPreviewBaseSunAzimuth;
    this.updateSunDirection();
    if (Math.abs(this.camera.fov - 52) > 0.1) {
      this.camera.fov = this.config.cameraMode === 'perspective' ? this.config.perspectiveFov : 52;
      this.camera.updateProjectionMatrix();
    }
    const cb = this.onDirectorPreviewEnd;
    this.onDirectorPreviewEnd = undefined;
    cb?.();
  }

  private setEditorHelpersVisible(visible: boolean): {
    brush: boolean;
    detailRing: boolean;
    landingBeacon: boolean;
    chunkBounds: boolean;
    player: boolean;
    tractorBeam: boolean;
    tractorStretch: boolean;
    directorGizmo: boolean;
  } {
    const prev = {
      brush: this.brushPreview?.visible ?? false,
      detailRing: this.detailReticleRing?.visible ?? false,
      landingBeacon: this.landingBeaconGroup?.visible ?? false,
      chunkBounds: this.chunkBoundsLines?.visible ?? false,
      player: this.playerGroup?.visible ?? false,
      tractorBeam: this.tractorBeamGroup?.visible ?? false,
      tractorStretch: this.tractorStretchLine?.visible ?? false,
      directorGizmo: this.directorGizmoGroup?.visible ?? false,
    };
    if (!visible) {
      if (this.brushPreview) this.brushPreview.visible = false;
      if (this.detailReticleRing) this.detailReticleRing.visible = false;
      if (this.landingBeaconGroup) this.landingBeaconGroup.visible = false;
      if (this.chunkBoundsLines) this.chunkBoundsLines.visible = false;
      if (this.tractorBeamGroup) this.tractorBeamGroup.visible = false;
      if (this.tractorStretchLine) this.tractorStretchLine.visible = false;
      if (this.directorGizmoGroup) this.directorGizmoGroup.visible = false;
      if (this.playerGroup && this.config.cameraMode !== 'explorer') {
        this.playerGroup.visible = false;
      }
    } else {
      if (this.brushPreview) this.brushPreview.visible = prev.brush;
      if (this.detailReticleRing) this.detailReticleRing.visible = prev.detailRing;
      if (this.landingBeaconGroup) this.landingBeaconGroup.visible = prev.landingBeacon;
      if (this.chunkBoundsLines) this.chunkBoundsLines.visible = prev.chunkBounds;
      if (this.tractorBeamGroup) this.tractorBeamGroup.visible = prev.tractorBeam;
      if (this.tractorStretchLine) this.tractorStretchLine.visible = prev.tractorStretch;
      if (this.directorGizmoGroup) this.directorGizmoGroup.visible = prev.directorGizmo;
      if (this.playerGroup) this.playerGroup.visible = prev.player;
    }
    return prev;
  }

  private restoreEditorHelpersVisible(prev: {
    brush: boolean;
    detailRing: boolean;
    landingBeacon: boolean;
    chunkBounds: boolean;
    player: boolean;
    tractorBeam: boolean;
    tractorStretch: boolean;
    directorGizmo?: boolean;
  }): void {
    if (this.brushPreview) this.brushPreview.visible = prev.brush;
    if (this.detailReticleRing) this.detailReticleRing.visible = prev.detailRing;
    if (this.landingBeaconGroup) this.landingBeaconGroup.visible = prev.landingBeacon;
    if (this.chunkBoundsLines) this.chunkBoundsLines.visible = prev.chunkBounds;
    if (this.tractorBeamGroup) this.tractorBeamGroup.visible = prev.tractorBeam;
    if (this.tractorStretchLine) this.tractorStretchLine.visible = prev.tractorStretch;
    if (this.directorGizmoGroup && prev.directorGizmo !== undefined) {
      this.directorGizmoGroup.visible = prev.directorGizmo;
    }
    if (this.playerGroup) this.playerGroup.visible = prev.player;
  }

  private computeRenderBufferSize(
    targetW: number,
    targetH: number,
  ): { renderW: number; renderH: number; maxGpuDim: number } {
    const caps = this.getDirectorHardwareCaps();
    const maxGpuDim = Math.max(1024, caps.maxGpuTextureDim);
    const scaleDown = Math.min(1, maxGpuDim / Math.max(targetW, targetH));
    const renderW = Math.max(2, Math.floor((targetW * scaleDown) / 2) * 2);
    const renderH = Math.max(2, Math.floor((targetH * scaleDown) / 2) * 2);
    return { renderW, renderH, maxGpuDim };
  }

  private async canvasToBlob(
    canvas: HTMLCanvasElement,
    mimeType: string,
    quality?: number,
  ): Promise<Blob> {
    return new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => {
          if (blob) resolve(blob);
          else reject(new Error('Failed to encode canvas image'));
        },
        mimeType,
        quality,
      );
    });
  }

  private isUsingWebGLBackend(): boolean {
    return Boolean(
      (this.renderer?.backend as { isWebGLBackend?: boolean } | undefined)?.isWebGLBackend,
    );
  }

  private syncLaserBeamVisuals(): void {
    if (!this.laserBeamGroup) return;
    const scale = this.getPlanetScale();
    if (this.phase === 'playing' && this.simTimeSec < this.laserBeamActiveUntil) {
      this.laserBeamGroup.visible = true;
      this.laserImpactMesh.visible = true;

      this._v1.copy(this.laserBeamEnd).sub(this.laserBeamStart);
      const beamLen = Math.max(this._v1.length(), 0.01);
      const beamMid = this._v2
        .copy(this.laserBeamStart)
        .add(this.laserBeamEnd)
        .multiplyScalar(0.5);
      this._v1.divideScalar(beamLen);
      this._q1.setFromUnitVectors(this._v3.set(0, 1, 0), this._v1);

      const pulse = 1 + 0.16 * Math.sin(this.simTimeSec * 42);
      const rad = Math.max(this.config.brushRadius * this.laserBeamScaleRad * pulse, 0.06 * scale);
      this.laserBeamGroup.position.copy(beamMid);
      this.laserBeamGroup.quaternion.copy(this._q1);
      this.laserBeamGroup.scale.set(rad, beamLen, rad);

      this.laserImpactMesh.position.copy(this.laserImpactPos);
      this.laserImpactMesh.scale.setScalar(
        Math.max(this.config.brushRadius * this.laserBeamScaleRad * 1.9 * pulse, 0.14 * scale),
      );
    } else {
      this.laserBeamGroup.visible = false;
      this.laserImpactMesh.visible = false;
    }
  }

  private stepOfflineSimulation(
    simDt: number,
    advanceClock: boolean,
    includeEditorVisuals: boolean,
  ): void {
    const scale = this.getPlanetScale();
    const gpuFluidOn = this.isGpuMultiphaseFluidActive();
    if (advanceClock && simDt > 0) {
      const { subSteps, subDt } = computeOfflineSubsteps(simDt, 0.02);
      const gravParams = this.getGravityParams();
      for (let s = 0; s < subSteps; s++) {
        this.simTimeSec += subDt;
        this.simTimeNode.value = this.simTimeSec;
        if (this.moonGroup) {
          this.moonGroup.position.x = Math.cos(this.simTimeSec * 0.12) * -36 * scale;
          this.moonGroup.position.z = Math.sin(this.simTimeSec * 0.12) * -36 * scale;
        }
        if (this.starPoints) {
          this.starPoints.rotation.y += subDt * 0.008;
        }
        this.updateCloudPuffs(subDt);

        if (this.phase === 'playing') {
          if (this.tractorGrabbedPlayer || !this.playerGrounded) {
            this.integrateSuspendedExplorerPhysics(subDt);
          } else {
            this.syncPlayerTransform();
          }
          const activeFluidTractor = this.updateTractorBeamSolver(subDt);
          if (
            gpuFluidOn &&
            this.gpuMultiphaseFluid &&
            !this.gpuFluidFaulted &&
            this.gpuMultiphaseFluid.gpuHealthy
          ) {
            if (s === 0) {
              this.gpuMultiphaseFluid.syncUniforms({
                planetRadius: this.planet.baseRadius,
                surfaceAtm: this.config.atmosphere.surfacePressureAtm,
                gravityScale: this.config.gravityScale,
                pressureScale: this.config.fluidPressureScale ?? 1.0,
                ambientTempK: 288.0 + computeGreenhouseBoostC(this.config.atmosphere),
                fluidGeoCoupling: this.config.fluidGeoCouplingEnabled ?? true,
                cutawayActive: this.planet.isInteriorCutawayEnabled(),
              });
            }
            if (s < 4) {
              this.gpuMultiphaseFluid.dispatchStep(this.renderer, subDt, false);
              if (!this.gpuMultiphaseFluid.gpuHealthy) {
                this.fallbackFluidToCpuOnFault();
              }
            }
          } else {
            this.fluid.step(subDt, this.planet, gravParams, 2, activeFluidTractor);
            if (this.isTractorDragging && this.fluid.tractorCapturedCount > 0) {
              this.waterMeshDirty = true;
            }
          }
          this.updateDebris(subDt);
          this.updateDynamicEntities(subDt);
        }
      }
    } else {
      this.simTimeNode.value = this.simTimeSec;
      if (this.moonGroup) {
        this.moonGroup.position.x = Math.cos(this.simTimeSec * 0.12) * -36 * scale;
        this.moonGroup.position.z = Math.sin(this.simTimeSec * 0.12) * -36 * scale;
      }
      this.updateCloudPuffs(0);
      if (this.phase === 'playing') {
        this.syncPlayerTransform();
      }
    }

    if (this.isGpuMultiphaseFluidActive()) {
      this.syncFluidVisualsForCurrentMode(this.hasWorld, true);
    } else {
      this.updateSplashInstances();
      if (this.fluid.activeCount > 0 || this.waterMeshDirty) {
        this.rebuildWaterMesh();
      }
    }
    this.syncLaserBeamVisuals();
    if (includeEditorVisuals) {
      this.updateTractorBeamVisuals();
    }
  }

  private async convergeOfflineGeometryAndShaders(
    forceCompile: boolean,
    streamOverride?: {
      focus: readonly [number, number, number];
      dist: number;
      lodModeOverride?: LodMode;
    },
    abortSignal?: AbortSignal,
  ): Promise<void> {
    if (this.isAnyGpuVoxelMeshActive()) {
      this.scene.updateMatrixWorld();
      if (forceCompile) {
        await this.renderer.compileAsync(this.scene, this.camera);
      }
      return;
    }

    const rebuiltMacro = this.updateChunksWithLod(this.planet.totalChunks);
    let rebuiltAny = forceCompile || rebuiltMacro > 0;

    if (this.planet.isHighResStreaming) {
      let lastYield = performance.now();
      for (let pass = 0; pass < 1200; pass++) {
        if (abortSignal?.aborted) {
          throw new DOMException('Director offline render aborted', 'AbortError');
        }
        const batch = this.updateHighResStreaming(null, 256, streamOverride);
        if (batch && batch.rebuiltMeshes.length > 0) {
          rebuiltAny = true;
        }
        if (!batch || batch.pendingTotal === 0) break;
        const now = performance.now();
        if (now - lastYield >= 20) {
          lastYield = now;
          await new Promise((r) => setTimeout(r, 0));
        }
      }
    }

    this.scene.updateMatrixWorld();
    if (rebuiltAny) {
      await this.renderer.compileAsync(this.scene, this.camera);
    }
  }

  private createOfflineCaptureTarget(width: number, height: number): THREE.RenderTarget {
    return new THREE.RenderTarget(width, height, {
      type: THREE.UnsignedByteType,
      format: THREE.RGBAFormat,
      colorSpace: THREE.NoColorSpace,
      depthBuffer: true,
      stencilBuffer: false,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      samples: 0,
    });
  }

  private async readCaptureTargetToRgbaTopDown(
    captureRT: THREE.RenderTarget,
    width: number,
    height: number,
    outRgba?: Uint8ClampedArray,
  ): Promise<Uint8ClampedArray> {
    const rawPixels = await this.renderer.readRenderTargetPixelsAsync(
      captureRT,
      0,
      0,
      width,
      height,
    );
    const bytes =
      rawPixels instanceof Uint8Array || rawPixels instanceof Uint8ClampedArray
        ? rawPixels
        : new Uint8Array(rawPixels.buffer, rawPixels.byteOffset, rawPixels.byteLength);
    return normalizeReadbackRgbaToTopDown(
      bytes,
      width,
      height,
      this.isUsingWebGLBackend(),
      outRgba,
    );
  }

  private async renderTargetToRgbaTopDown(
    captureRT: THREE.RenderTarget,
    width: number,
    height: number,
    outRgba?: Uint8ClampedArray,
  ): Promise<Uint8ClampedArray> {
    this.renderer.setOutputRenderTarget(captureRT);
    try {
      this.renderActiveScene();
    } finally {
      this.renderer.setOutputRenderTarget(null);
    }
    return this.readCaptureTargetToRgbaTopDown(captureRT, width, height, outRgba);
  }

  private disposeGpuSsaaResources(): void {
    if (this.gpuSsaaAccumRTs) {
      this.gpuSsaaAccumRTs[0].dispose();
      this.gpuSsaaAccumRTs[1].dispose();
      this.gpuSsaaAccumRTs = null;
    }
    this.gpuSsaaAccumMat?.dispose();
    this.gpuSsaaAccumMat = null;
    this.gpuSsaaBlitMat?.dispose();
    this.gpuSsaaBlitMat = null;
    this.gpuSsaaQuadMesh = null;
    this.gpuSsaaSampleTexNode = null;
    this.gpuSsaaAccumTexNode = null;
    this.gpuSsaaBlitTexNode = null;
    this.gpuSsaaSizeKey = '';
  }

  private ensureGpuSsaaResources(captureRT: THREE.RenderTarget, width: number, height: number): boolean {
    if (this.isUsingWebGLBackend() || !this.renderer) return false;
    try {
      const sizeKey = `${width}x${height}`;
      if (!this.gpuSsaaAccumRTs || this.gpuSsaaSizeKey !== sizeKey) {
        if (this.gpuSsaaAccumRTs) {
          this.gpuSsaaAccumRTs[0].dispose();
          this.gpuSsaaAccumRTs[1].dispose();
        }
        const rtOpts: THREE.RenderTargetOptions = {
          type: THREE.HalfFloatType,
          format: THREE.RGBAFormat,
          colorSpace: THREE.NoColorSpace,
          depthBuffer: false,
          stencilBuffer: false,
          generateMipmaps: false,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          samples: 0,
        };
        this.gpuSsaaAccumRTs = [
          new THREE.RenderTarget(width, height, rtOpts),
          new THREE.RenderTarget(width, height, rtOpts),
        ];
        this.gpuSsaaSizeKey = sizeKey;
      }

      if (!this.gpuSsaaAccumMat || !this.gpuSsaaBlitMat || !this.gpuSsaaQuadMesh) {
        const sampleNode = tslTexture(captureRT.texture);
        const accumNode = tslTexture(this.gpuSsaaAccumRTs[0].texture);
        const blitNode = tslTexture(this.gpuSsaaAccumRTs[0].texture);
        this.gpuSsaaSampleTexNode = sampleNode;
        this.gpuSsaaAccumTexNode = accumNode;
        this.gpuSsaaBlitTexNode = blitNode;

        const accumMat = new THREE.NodeMaterial();
        accumMat.name = 'GpuSsaaAccum';
        accumMat.toneMapped = false;
        accumMat.depthTest = false;
        accumMat.depthWrite = false;
        accumMat.blending = THREE.NoBlending;
        accumMat.fragmentNode = Fn(() => {
          const curUv = uv();
          const curSample = sampleNode.sample(curUv);
          const prevAccum = accumNode.sample(curUv);
          return vec4(mix(prevAccum.rgb, curSample.rgb, this.gpuSsaaWeightNode), float(1.0));
        })();

        const blitMat = new THREE.NodeMaterial();
        blitMat.name = 'GpuSsaaBlit';
        blitMat.toneMapped = false;
        blitMat.depthTest = false;
        blitMat.depthWrite = false;
        blitMat.blending = THREE.NoBlending;
        blitMat.fragmentNode = Fn(() => {
          const finalAccum = blitNode.sample(uv());
          return vec4(finalAccum.rgb, float(1.0));
        })();

        this.gpuSsaaAccumMat = accumMat;
        this.gpuSsaaBlitMat = blitMat;
        this.gpuSsaaQuadMesh = new THREE.QuadMesh(accumMat);
      }

      this.gpuSsaaSampleTexNode!.value = captureRT.texture;
      return true;
    } catch {
      this.disposeGpuSsaaResources();
      return false;
    }
  }

  private async renderTargetAccumulatedRgbaTopDown(
    captureRT: THREE.RenderTarget,
    width: number,
    height: number,
    accumSamples: OfflineAccumSamples,
    outRgba?: Uint8ClampedArray,
    abortSignal?: AbortSignal,
  ): Promise<Uint8ClampedArray> {
    const samples = Math.max(1, Math.min(8, Math.round(accumSamples)));
    if (samples <= 1) {
      this.camera.clearViewOffset();
      return this.renderTargetToRgbaTopDown(captureRT, width, height, outRgba);
    }

    // WebGPU fast-path: accumulate all subpixel samples in FP16 GPU ping-pong RenderTargets
    // and perform only 1 GPU->CPU readback per output frame (instead of `samples` stalls + CPU float accumulation).
    if (this.ensureGpuSsaaResources(captureRT, width, height) && this.gpuSsaaAccumRTs && this.gpuSsaaQuadMesh) {
      let readIdx = 0;
      let writeIdx = 1;
      try {
        for (let s = 0; s < samples; s++) {
          if (abortSignal?.aborted) {
            throw new DOMException('Director offline render aborted', 'AbortError');
          }
          const { offsetX, offsetY } = computeSubpixelJitterOffset(s, samples);
          this.camera.setViewOffset(width, height, offsetX, offsetY, width, height);
          this.camera.updateProjectionMatrix();
          for (const dn of this.activeDenoiseNodes) {
            dn.index.value = s;
          }

          this.renderer.setOutputRenderTarget(captureRT);
          try {
            this.renderActiveScene();
          } finally {
            this.renderer.setOutputRenderTarget(null);
          }

          this.gpuSsaaWeightNode.value = 1.0 / (s + 1);
          this.gpuSsaaSampleTexNode!.value = captureRT.texture;
          this.gpuSsaaAccumTexNode!.value = this.gpuSsaaAccumRTs[readIdx].texture;
          this.gpuSsaaQuadMesh.material = this.gpuSsaaAccumMat!;
          this.renderer.setRenderTarget(this.gpuSsaaAccumRTs[writeIdx]);
          try {
            this.gpuSsaaQuadMesh.render(this.renderer);
          } finally {
            this.renderer.setRenderTarget(null);
          }

          readIdx = writeIdx;
          writeIdx = 1 - writeIdx;
        }

        // Final blit back into UnsignedByte captureRT so single readback reuses standard pipeline
        this.gpuSsaaBlitTexNode!.value = this.gpuSsaaAccumRTs[readIdx].texture;
        this.gpuSsaaQuadMesh.material = this.gpuSsaaBlitMat!;
        this.renderer.setRenderTarget(captureRT);
        try {
          this.gpuSsaaQuadMesh.render(this.renderer);
        } finally {
          this.renderer.setRenderTarget(null);
        }

        return await this.readCaptureTargetToRgbaTopDown(captureRT, width, height, outRgba);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        // Fallback to multi-readback path only if GPU pass raises an unexpected backend error
      } finally {
        this.camera.clearViewOffset();
        this.camera.updateProjectionMatrix();
      }
    }

    const accum = createRgbaAccumulator(width * height);
    const scratch = new Uint8ClampedArray(width * height * 4);
    try {
      for (let s = 0; s < samples; s++) {
        if (abortSignal?.aborted) {
          throw new DOMException('Director offline render aborted', 'AbortError');
        }
        const { offsetX, offsetY } = computeSubpixelJitterOffset(s, samples);
        this.camera.setViewOffset(width, height, offsetX, offsetY, width, height);
        this.camera.updateProjectionMatrix();
        for (const dn of this.activeDenoiseNodes) {
          dn.index.value = s;
        }
        await this.renderTargetToRgbaTopDown(captureRT, width, height, scratch);
        accumulateRgbaSample(accum, scratch);
      }
    } finally {
      this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();
    }

    return finalizeAccumulatedRgba(accum, samples, outRgba);
  }

  /**
   * Renders 1x or 2x Halton-jittered SSAA offline frames directly to the live WebGPU/WebGL
   * display canvas (`this.renderer.domElement`) so WebCodecs `new VideoFrame(canvas)` runs
   * with zero CPU pixel readback.
   */
  private renderOfflineDirectFrameToCanvas(
    width: number,
    height: number,
    accumSamples: OfflineAccumSamples,
    ssaaScratchRT: THREE.RenderTarget,
    abortSignal?: AbortSignal,
  ): void {
    const samples = Math.max(1, Math.min(2, Math.round(accumSamples)));
    if (samples <= 1) {
      this.camera.clearViewOffset();
      this.camera.updateProjectionMatrix();
      this.renderer.setOutputRenderTarget(null);
      this.renderer.setRenderTarget(null);
      this.renderActiveScene();
      return;
    }

    if (
      this.ensureGpuSsaaResources(ssaaScratchRT, width, height) &&
      this.gpuSsaaAccumRTs &&
      this.gpuSsaaQuadMesh
    ) {
      let readIdx = 0;
      let writeIdx = 1;
      try {
        for (let s = 0; s < samples; s++) {
          if (abortSignal?.aborted) {
            throw new DOMException('Director offline render aborted', 'AbortError');
          }
          const { offsetX, offsetY } = computeSubpixelJitterOffset(s, samples);
          this.camera.setViewOffset(width, height, offsetX, offsetY, width, height);
          this.camera.updateProjectionMatrix();
          for (const dn of this.activeDenoiseNodes) {
            dn.index.value = s;
          }

          this.renderer.setOutputRenderTarget(ssaaScratchRT);
          try {
            this.renderActiveScene();
          } finally {
            this.renderer.setOutputRenderTarget(null);
          }

          this.gpuSsaaWeightNode.value = 1.0 / (s + 1);
          this.gpuSsaaSampleTexNode!.value = ssaaScratchRT.texture;
          this.gpuSsaaAccumTexNode!.value = this.gpuSsaaAccumRTs[readIdx].texture;
          this.gpuSsaaQuadMesh.material = this.gpuSsaaAccumMat!;
          this.renderer.setRenderTarget(this.gpuSsaaAccumRTs[writeIdx]);
          try {
            this.gpuSsaaQuadMesh.render(this.renderer);
          } finally {
            this.renderer.setRenderTarget(null);
          }

          readIdx = writeIdx;
          writeIdx = 1 - writeIdx;
        }

        // Blit final FP16 GPU SSAA buffer directly to default display canvas without CPU readback
        this.gpuSsaaBlitTexNode!.value = this.gpuSsaaAccumRTs[readIdx].texture;
        this.gpuSsaaQuadMesh.material = this.gpuSsaaBlitMat!;
        this.renderer.setOutputRenderTarget(null);
        this.renderer.setRenderTarget(null);
        this.gpuSsaaQuadMesh.render(this.renderer);
        return;
      } finally {
        this.camera.clearViewOffset();
        this.camera.updateProjectionMatrix();
      }
    }

    this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.renderer.setOutputRenderTarget(null);
    this.renderer.setRenderTarget(null);
    this.renderActiveScene();
  }

  public async captureDirectorScreenshot(options: {
    width: number;
    height: number;
    format: 'png' | 'webp' | 'jpeg';
    quality?: number;
    hideHelpers?: boolean;
    qualityOverride?: OfflineQualityOverride;
    accumSamples?: OfflineAccumSamples;
    rayTracing?: boolean;
    volumetrics?: boolean;
    shadowQuality?: ShadowQualityLevel;
    pbrEnhanced?: boolean;
  }): Promise<{
    blob: Blob;
    actualWidth: number;
    actualHeight: number;
    previewDataUrl: string;
  }> {
    cancelAnimationFrame(this.frameHandle);
    clearTimeout(this.timerHandle);

    const targetW = Math.max(16, Math.min(8192, Math.round(options.width)));
    const targetH = Math.max(16, Math.min(8192, Math.round(options.height)));
    const { renderW, renderH } = this.computeRenderBufferSize(targetW, targetH);

    const prevAspect = this.camera.aspect;
    const prevPixelRatio = this.renderer.getPixelRatio();
    const prevCssW = Math.max(1, this.container.clientWidth);
    const prevCssH = Math.max(1, this.container.clientHeight);
    const savedQuality = { ...this.config.renderQuality };
    const prevHelpers = options.hideHelpers !== false ? this.setEditorHelpersVisible(false) : null;
    const captureRT = this.createOfflineCaptureTarget(renderW, renderH);

    this.isOfflineRendering = true;
    try {
      const offlineQual = resolveDirectorOfflineQuality(savedQuality, {
        overrideMode: options.qualityOverride ?? 'inherit',
        accumSamples: options.accumSamples,
        rayTracing: options.rayTracing,
        volumetrics: options.volumetrics,
        shadowQuality: options.shadowQuality,
        pbrEnhanced: options.pbrEnhanced,
      });
      this.config.renderQuality = offlineQual;
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(renderW, renderH, false);
      this.applyShadowQualitySettings();
      this.syncRenderPipeline(true, renderW);

      this.camera.aspect = targetW / targetH;
      this.camera.updateProjectionMatrix();

      this.stepOfflineSimulation(0, false, options.hideHelpers === false);
      const focusDist = Math.max(
        this.planet.nativeVoxelSize * 0.5,
        this.camera.position.distanceTo(this.lastHighResFocus),
      );
      this.updateDynamicShadowFrustum(
        this.lastHighResFocus.x,
        this.lastHighResFocus.y,
        this.lastHighResFocus.z,
        focusDist,
      );
      await this.convergeOfflineGeometryAndShaders(true);

      const rgbaTopDown = await this.renderTargetAccumulatedRgbaTopDown(
        captureRT,
        renderW,
        renderH,
        offlineQual.offlineAccumSamples,
      );

      const srcCanvas = document.createElement('canvas');
      srcCanvas.width = renderW;
      srcCanvas.height = renderH;
      const srcCtx = srcCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
      if (!srcCtx) {
        throw new Error('Failed to create 2D screenshot canvas context');
      }

      let outputCanvas: HTMLCanvasElement = srcCanvas;
      if (renderW !== targetW || renderH !== targetH) {
        const dstCanvas = document.createElement('canvas');
        dstCanvas.width = targetW;
        dstCanvas.height = targetH;
        const dstCtx = dstCanvas.getContext('2d', { alpha: false });
        if (dstCtx) {
          blitRgbaTopDownToCanvas2D(rgbaTopDown, renderW, renderH, srcCanvas, srcCtx, dstCanvas, dstCtx);
          outputCanvas = dstCanvas;
        } else {
          blitRgbaTopDownToCanvas2D(rgbaTopDown, renderW, renderH, srcCanvas, srcCtx);
        }
      } else {
        blitRgbaTopDownToCanvas2D(rgbaTopDown, renderW, renderH, srcCanvas, srcCtx);
      }

      const mime =
        options.format === 'webp'
          ? 'image/webp'
          : options.format === 'jpeg'
            ? 'image/jpeg'
            : 'image/png';
      const blob = await this.canvasToBlob(outputCanvas, mime, options.quality ?? 0.96);

      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = 480;
      thumbCanvas.height = Math.max(120, Math.round((480 * targetH) / targetW));
      const tctx = thumbCanvas.getContext('2d', { alpha: false });
      let previewDataUrl = '';
      if (tctx) {
        tctx.fillStyle = '#040711';
        tctx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
        tctx.drawImage(outputCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
        previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.85);
      }

      return {
        blob,
        actualWidth: outputCanvas.width,
        actualHeight: outputCanvas.height,
        previewDataUrl,
      };
    } finally {
      this.renderer.setOutputRenderTarget(null);
      this.renderer.setRenderTarget(null);
      captureRT.dispose();
      this.camera.clearViewOffset();
      this.camera.aspect = prevAspect;
      this.camera.updateProjectionMatrix();
      this.config.renderQuality = savedQuality;
      this.renderer.setPixelRatio(prevPixelRatio);
      this.renderer.setSize(prevCssW, prevCssH, false);
      this.applyShadowQualitySettings();
      this.syncRenderPipeline(false);
      if (prevHelpers) this.restoreEditorHelpersVisible(prevHelpers);
      this.isOfflineRendering = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    }
  }

  public async renderDirectorVideoOffline(
    plan: DirectorShotPlan,
    onProgress: (p: DirectorRenderProgress) => void,
    abortSignal?: AbortSignal,
  ): Promise<{
    blob: Blob;
    mimeType: string;
    filename: string;
    frameCount: number;
    actualWidth: number;
    actualHeight: number;
    fps: number;
    elapsedMs: number;
    encoderLabel: string;
  }> {
    this.stopDirectorPreview();
    cancelAnimationFrame(this.frameHandle);
    clearTimeout(this.timerHandle);

    const targetW = Math.max(64, Math.min(8192, Math.floor(plan.width / 2) * 2));
    const targetH = Math.max(64, Math.min(8192, Math.floor(plan.height / 2) * 2));
    const fps = clamp(Math.round(plan.fps), 1, 300);
    const totalFrames = computePlanFrameCount({ ...plan, fps });
    const dt = 1 / fps;

    const anchor = this.buildDirectorAnchor();
    const { renderW, renderH } = this.computeRenderBufferSize(targetW, targetH);

    // Snapshot live camera, sun, quality, viewport, and simulation clock to restore cleanly after offline export
    const savedPos = this.camera.position.clone();
    const savedQuat = this.camera.quaternion.clone();
    const savedUp = this.camera.up.clone();
    const savedFov = this.camera.fov;
    const savedNear = this.camera.near;
    const savedFar = this.camera.far;
    const savedAspect = this.camera.aspect;
    const savedPixelRatio = this.renderer.getPixelRatio();
    const savedCssW = Math.max(1, this.container.clientWidth);
    const savedCssH = Math.max(1, this.container.clientHeight);
    const savedQuality = { ...this.config.renderQuality };
    const savedSunAzimuth = this.config.sunAzimuthDeg;
    const savedSimTime = this.simTimeSec;
    const prevHelpers = plan.cleanFrame ? this.setEditorHelpersVisible(false) : null;
    const overrideMode: OfflineQualityOverride = plan.offlineQuality?.overrideMode ?? 'inherit';
    this.activeOfflineOverrideMode = overrideMode;

    this.isOfflineRendering = true;
    const renderT0 = performance.now();

    // Scratch / fallback RenderTarget & CPU staging buffers
    const captureRTs: [THREE.RenderTarget, THREE.RenderTarget] = [
      this.createOfflineCaptureTarget(renderW, renderH),
      this.createOfflineCaptureTarget(renderW, renderH),
    ];
    const rgbaBufs: [Uint8ClampedArray, Uint8ClampedArray] = [
      new Uint8ClampedArray(renderW * renderH * 4),
      new Uint8ClampedArray(renderW * renderH * 4),
    ];

    const srcCanvas2D = document.createElement('canvas');
    srcCanvas2D.width = renderW;
    srcCanvas2D.height = renderH;
    const srcCtx2D = srcCanvas2D.getContext('2d', { alpha: false, willReadFrequently: true });
    if (!srcCtx2D) {
      captureRTs[0].dispose();
      captureRTs[1].dispose();
      this.activeOfflineOverrideMode = 'inherit';
      this.isOfflineRendering = false;
      throw new Error('Failed to create offline staging 2D canvas context');
    }

    let encodeCanvas2D: HTMLCanvasElement = srcCanvas2D;
    let encodeCtx2D: CanvasRenderingContext2D = srcCtx2D;
    if (renderW !== targetW || renderH !== targetH) {
      encodeCanvas2D = document.createElement('canvas');
      encodeCanvas2D.width = targetW;
      encodeCanvas2D.height = targetH;
      encodeCtx2D =
        encodeCanvas2D.getContext('2d', { alpha: false, willReadFrequently: true }) ?? srcCtx2D;
    }

    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 360;
    thumbCanvas.height = Math.max(90, Math.round((360 * targetH) / targetW));
    const thumbCtx = thumbCanvas.getContext('2d', { alpha: false });
    let cachedImageData: ImageData | null = null;

    type WebCodecsEnc = {
      configure: (cfg: Record<string, unknown>) => void;
      encode: (frame: unknown, opts?: { keyFrame?: boolean }) => void;
      flush: () => Promise<void>;
      close: () => void;
      encodeQueueSize: number;
    };

    let encoder: WebCodecsEnc | null = null;
    let encoderClosed = false;
    let pendingRead: {
      frameIdx: number;
      readPromise: Promise<Uint8ClampedArray>;
    } | null = null;

    try {
      const offlineQual = resolveDirectorOfflineQuality(savedQuality, plan.offlineQuality);
      this.config.renderQuality = offlineQual;
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(renderW, renderH, false);
      this.applyShadowQualitySettings();
      this.syncRenderPipeline(true, renderW);

      this.camera.aspect = targetW / targetH;
      this.camera.updateProjectionMatrix();

      type WebCodecsCtor = {
        new (init: {
          output: (chunk: {
            byteLength: number;
            timestamp: number;
            type: 'key' | 'delta';
            copyTo: (dest: Uint8Array) => void;
          }) => void;
          error: (err: unknown) => void;
        }): WebCodecsEnc;
        isConfigSupported: (cfg: Record<string, unknown>) => Promise<{ supported?: boolean }>;
      };
      type VideoFrameCtor = new (
        source: BufferSource | Uint8ClampedArray | HTMLCanvasElement,
        init: Record<string, unknown>,
      ) => { close: () => void };

      const g = globalThis as unknown as {
        VideoEncoder?: WebCodecsCtor;
        VideoFrame?: VideoFrameCtor;
      };

      const gpuTierLabel =
        this.backendDiagnostic.gpuTier === 'discrete'
          ? `独显 ${this.backendDiagnostic.backend} · ${this.backendDiagnostic.adapterLabel}`
          : `${this.backendDiagnostic.backend} · ${this.backendDiagnostic.adapterLabel}`;

      let muxer: WebmMuxer | null = null;
      let encoderError: unknown = null;
      let encoderLabel = 'PNG 无损序列 (.tar)';
      let activeEncodeW = targetW;
      let activeEncodeH = targetH;

      const wantWebm = plan.format !== 'png-tar';
      if (wantWebm && typeof g.VideoEncoder === 'function' && typeof g.VideoFrame === 'function') {
        const latencyMode =
          plan.offlineQuality?.encoderLatencyMode ??
          (overrideMode === 'discrete_gpu_fast' ? 'realtime' : 'quality');
        const candidates = buildWebCodecsCandidateConfigs({
          format: plan.format,
          targetW,
          targetH,
          fps,
          preferHardware: true,
          latencyMode,
        });

        let selected: (typeof candidates)[0] | null = null;
        for (const cand of candidates) {
          try {
            const bitrate = Math.min(
              140_000_000,
              Math.max(4_000_000, Math.round(cand.w * cand.h * Math.min(fps, 60) * 0.14)),
            );
            const res = await g.VideoEncoder.isConfigSupported({
              codec: cand.codec,
              width: cand.w,
              height: cand.h,
              bitrate,
              framerate: cand.hintFps,
              hardwareAcceleration: cand.hardwareAcceleration,
              latencyMode: cand.latencyMode,
            });
            if (res.supported) {
              selected = cand;
              break;
            }
          } catch {
            // Try next candidate
          }
        }

        if (selected) {
          activeEncodeW = selected.w;
          activeEncodeH = selected.h;
          if (activeEncodeW !== renderW || activeEncodeH !== renderH) {
            if (encodeCanvas2D === srcCanvas2D) {
              encodeCanvas2D = document.createElement('canvas');
              encodeCtx2D =
                encodeCanvas2D.getContext('2d', { alpha: false, willReadFrequently: true }) ??
                srcCtx2D;
            }
            encodeCanvas2D.width = activeEncodeW;
            encodeCanvas2D.height = activeEncodeH;
          }

          muxer = new WebmMuxer({
            width: activeEncodeW,
            height: activeEncodeH,
            fps,
            codec: selected.webmCodec,
          });
          encoder = new g.VideoEncoder({
            output: (chunk) => {
              const bytes = new Uint8Array(chunk.byteLength);
              chunk.copyTo(bytes);
              muxer!.addVideoChunk(bytes, chunk.timestamp, chunk.type === 'key');
            },
            error: (err) => {
              encoderError = err;
            },
          });
          const bitrate = Math.min(
            140_000_000,
            Math.max(4_000_000, Math.round(activeEncodeW * activeEncodeH * Math.min(fps, 60) * 0.14)),
          );
          encoder.configure({
            codec: selected.codec,
            width: activeEncodeW,
            height: activeEncodeH,
            bitrate,
            framerate: selected.hintFps,
            hardwareAcceleration: selected.hardwareAcceleration,
            latencyMode: selected.latencyMode,
          });
          encoderLabel = `${selected.label} · ${activeEncodeW}×${activeEncodeH} @ ${fps}FPS`;
        }
      }

      const tarEntries: Array<{ name: string; data: Uint8Array }> = [];
      const keyframeInterval = Math.max(12, Math.min(120, fps));
      const frameDurUs = Math.round(1_000_000 / fps);
      const needsResample = activeEncodeW !== renderW || activeEncodeH !== renderH;
      const zeroReadbackActive = Boolean(
        encoder &&
          muxer &&
          g.VideoFrame &&
          offlineQual.offlineAccumSamples <= 2 &&
          (plan.offlineQuality?.gpuZeroReadbackDirect ??
            (overrideMode === 'discrete_gpu_fast' || overrideMode === 'inherit')),
      );
      const usePipelinedReadback = !zeroReadbackActive && offlineQual.offlineAccumSamples <= 1;
      let lastYieldMs = performance.now();
      let lastScopeMs = performance.now();
      let lastProgressEmitMs = 0;

      const processEncodedFrame = async (fIdx: number, rgbaPixels: Uint8ClampedArray) => {
        const nowMs = performance.now();
        const scopeCheck = shouldEmitThrottledScopeAndCheckpoint({
          elapsedSinceLastMs: nowMs - lastScopeMs,
          intervalMs: 2000,
          frameIdx: fIdx,
          startFrame: 0,
          endFrame: totalFrames - 1,
        });
        const wantScopePreview = scopeCheck.emitScope;
        if (wantScopePreview) lastScopeMs = nowMs;

        const wantsCanvasFrame =
          needsResample || !encoder || !muxer || !g.VideoFrame || wantScopePreview;

        if (wantsCanvasFrame) {
          cachedImageData = blitRgbaTopDownToCanvas2D(
            rgbaPixels,
            renderW,
            renderH,
            srcCanvas2D,
            srcCtx2D,
            needsResample ? encodeCanvas2D : undefined,
            needsResample ? encodeCtx2D : null,
            cachedImageData,
          );
        }

        if (encoder && muxer && g.VideoFrame) {
          while (encoder.encodeQueueSize >= 16) {
            await new Promise((r) => setTimeout(r, 2));
          }
          const timestampUs = Math.round((fIdx * 1_000_000) / fps);
          const framePixels = needsResample
            ? encodeCtx2D.getImageData(0, 0, activeEncodeW, activeEncodeH).data
            : rgbaPixels;

          let vf: { close: () => void };
          try {
            vf = new g.VideoFrame(framePixels, {
              format: 'RGBA',
              codedWidth: activeEncodeW,
              codedHeight: activeEncodeH,
              timestamp: timestampUs,
              duration: frameDurUs,
            });
          } catch {
            if (!wantsCanvasFrame) {
              cachedImageData = blitRgbaTopDownToCanvas2D(
                rgbaPixels,
                renderW,
                renderH,
                srcCanvas2D,
                srcCtx2D,
                needsResample ? encodeCanvas2D : undefined,
                needsResample ? encodeCtx2D : null,
                cachedImageData,
              );
            }
            vf = new g.VideoFrame(encodeCanvas2D, {
              timestamp: timestampUs,
              duration: frameDurUs,
            });
          }
          encoder.encode(vf, { keyFrame: fIdx % keyframeInterval === 0 });
          vf.close();
        } else {
          const pngBlob = await this.canvasToBlob(encodeCanvas2D, 'image/png');
          const ab = await pngBlob.arrayBuffer();
          const numStr = String(fIdx).padStart(5, '0');
          tarEntries.push({
            name: `frame_${numStr}.png`,
            data: new Uint8Array(ab),
          });
        }

        const elapsedSec = (performance.now() - renderT0) / 1000;
        const doneCount = fIdx + 1;
        const etaSec = doneCount > 0 ? (elapsedSec / doneCount) * (totalFrames - doneCount) : 0;

        let previewDataUrl: string | undefined;
        if (thumbCtx && wantScopePreview) {
          thumbCtx.fillStyle = '#040711';
          thumbCtx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
          thumbCtx.drawImage(srcCanvas2D, 0, 0, thumbCanvas.width, thumbCanvas.height);
          previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
        }

        if (wantScopePreview || nowMs - lastProgressEmitMs >= 80 || fIdx === totalFrames - 1) {
          lastProgressEmitMs = nowMs;
          onProgress({
            frame: doneCount,
            totalFrames,
            percent: Math.round((doneCount / totalFrames) * 1000) / 10,
            elapsedSec,
            etaSec,
            exportFps: elapsedSec > 0 ? Number((doneCount / elapsedSec).toFixed(1)) : undefined,
            zeroReadbackActive: false,
            gpuTierLabel,
            actualWidth: activeEncodeW,
            actualHeight: activeEncodeH,
            encoderLabel,
            statusText: `GPU 渲染中 · 第 ${doneCount}/${totalFrames} 帧`,
            previewDataUrl,
          });
        }
      };

      for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
        if (abortSignal?.aborted) {
          throw new DOMException('Director offline render aborted', 'AbortError');
        }
        if (encoderError) {
          throw encoderError instanceof Error ? encoderError : new Error(String(encoderError));
        }

        const simT0 = performance.now();
        const u = totalFrames > 1 ? frameIdx / (totalFrames - 1) : 1;
        const pose = evaluateDirectorPose(plan, u, anchor);

        if (frameIdx === 0) {
          this.stepOfflineSimulation(0, false, !plan.cleanFrame);
        } else if (plan.simTimeScale > 0) {
          this.stepOfflineSimulation(dt * plan.simTimeScale, true, !plan.cleanFrame);
        }

        this.config.sunAzimuthDeg = savedSunAzimuth + pose.sunAzimuthDeltaDeg;
        this.updateSunDirection();

        this.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
        this.camera.up.set(pose.up[0], pose.up[1], pose.up[2]).normalize();
        this.camera.fov = pose.fovDeg;
        this.camera.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);

        const distFromCenter = this.camera.position.length();
        const surfDist = Math.max(
          this.planet.nativeVoxelSize * 0.25,
          Math.abs(distFromCenter - this.planet.baseRadius),
        );
        const focusDist = Math.max(
          this.planet.nativeVoxelSize * 0.45,
          Math.hypot(
            this.camera.position.x - pose.streamFocus[0],
            this.camera.position.y - pose.streamFocus[1],
            this.camera.position.z - pose.streamFocus[2],
          ),
        );
        const safeClips = computeSafeClipPlanes(
          surfDist,
          focusDist,
          this.planet.baseRadius,
          this.camera.fov,
        );
        this.camera.near = safeClips.near;
        this.camera.far = safeClips.far;
        this.camera.updateProjectionMatrix();

        this.updateDynamicShadowFrustum(
          pose.streamFocus[0],
          pose.streamFocus[1],
          pose.streamFocus[2],
          focusDist,
        );

        await this.convergeOfflineGeometryAndShaders(
          frameIdx === 0,
          {
            focus: pose.streamFocus,
            dist: pose.streamDist,
            lodModeOverride: plan.forceMaxVoxelDetail ? 0 : this.config.lodMode,
          },
          abortSignal,
        );
        const simMs = performance.now() - simT0;

        if (zeroReadbackActive && encoder && muxer && g.VideoFrame) {
          while (encoder.encodeQueueSize >= 16) {
            await new Promise((r) => setTimeout(r, 2));
          }
          const gpuT0 = performance.now();
          this.renderOfflineDirectFrameToCanvas(
            renderW,
            renderH,
            offlineQual.offlineAccumSamples,
            captureRTs[0],
            abortSignal,
          );
          const gpuRenderMs = performance.now() - gpuT0;

          const encT0 = performance.now();
          let sourceCanvas: HTMLCanvasElement = this.renderer.domElement;
          if (needsResample) {
            encodeCtx2D.fillStyle = '#040711';
            encodeCtx2D.fillRect(0, 0, activeEncodeW, activeEncodeH);
            encodeCtx2D.drawImage(this.renderer.domElement, 0, 0, activeEncodeW, activeEncodeH);
            sourceCanvas = encodeCanvas2D;
          }

          const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
          let vf: { close: () => void };
          try {
            vf = new g.VideoFrame(sourceCanvas, {
              timestamp: timestampUs,
              duration: frameDurUs,
            });
          } catch {
            srcCtx2D.drawImage(this.renderer.domElement, 0, 0, renderW, renderH);
            if (needsResample) {
              encodeCtx2D.drawImage(srcCanvas2D, 0, 0, activeEncodeW, activeEncodeH);
              vf = new g.VideoFrame(encodeCanvas2D, {
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            } else {
              vf = new g.VideoFrame(srcCanvas2D, {
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            }
          }
          encoder.encode(vf, { keyFrame: frameIdx % keyframeInterval === 0 });
          vf.close();

          const nowMs = performance.now();
          const encodeMs = nowMs - encT0;
          const scopeCheck = shouldEmitThrottledScopeAndCheckpoint({
            elapsedSinceLastMs: nowMs - lastScopeMs,
            intervalMs: 2000,
            frameIdx,
            startFrame: 0,
            endFrame: totalFrames - 1,
          });
          let previewDataUrl: string | undefined;
          if (thumbCtx && scopeCheck.emitScope) {
            lastScopeMs = nowMs;
            thumbCtx.fillStyle = '#040711';
            thumbCtx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
            thumbCtx.drawImage(sourceCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
            previewDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
          }

          if (scopeCheck.emitScope || nowMs - lastProgressEmitMs >= 80 || frameIdx === totalFrames - 1) {
            lastProgressEmitMs = nowMs;
            const elapsedSec = (nowMs - renderT0) / 1000;
            const doneCount = frameIdx + 1;
            const etaSec = doneCount > 0 ? (elapsedSec / doneCount) * (totalFrames - doneCount) : 0;
            onProgress({
              frame: doneCount,
              totalFrames,
              percent: Math.round((doneCount / totalFrames) * 1000) / 10,
              elapsedSec,
              etaSec,
              frameRenderMs: simMs + gpuRenderMs + encodeMs,
              exportFps: elapsedSec > 0 ? Number((doneCount / elapsedSec).toFixed(1)) : undefined,
              simMs,
              gpuRenderMs,
              encodeMs,
              zeroReadbackActive: true,
              gpuTierLabel,
              actualWidth: activeEncodeW,
              actualHeight: activeEncodeH,
              encoderLabel,
              statusText: `GPU 零回读直通硬编 · 第 ${doneCount}/${totalFrames} 帧`,
              previewDataUrl,
            });
          }
        } else if (usePipelinedReadback) {
          const slot = frameIdx & 1;
          this.camera.clearViewOffset();
          this.renderer.setOutputRenderTarget(captureRTs[slot]);
          try {
            this.renderActiveScene();
          } finally {
            this.renderer.setOutputRenderTarget(null);
          }

          if (pendingRead) {
            const prevPixels = await pendingRead.readPromise;
            const prevIdx = pendingRead.frameIdx;
            pendingRead = null;
            await processEncodedFrame(prevIdx, prevPixels);
          }

          pendingRead = {
            frameIdx,
            readPromise: this.readCaptureTargetToRgbaTopDown(
              captureRTs[slot],
              renderW,
              renderH,
              rgbaBufs[slot],
            ),
          };
        } else {
          await this.renderTargetAccumulatedRgbaTopDown(
            captureRTs[0],
            renderW,
            renderH,
            offlineQual.offlineAccumSamples,
            rgbaBufs[0],
            abortSignal,
          );
          await processEncodedFrame(frameIdx, rgbaBufs[0]);
        }

        const nowYieldCheck = performance.now();
        if (shouldYieldOfflineFrame(lastYieldMs, nowYieldCheck, 24)) {
          lastYieldMs = nowYieldCheck;
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      if (pendingRead) {
        const finalPixels = await pendingRead.readPromise;
        const finalIdx = pendingRead.frameIdx;
        pendingRead = null;
        await processEncodedFrame(finalIdx, finalPixels);
      }

      const seedTag = this.planet.seedConfig.seed;
      const elapsedMs = performance.now() - renderT0;

      if (encoder && muxer) {
        onProgress({
          frame: totalFrames,
          totalFrames,
          percent: 99.5,
          elapsedSec: elapsedMs / 1000,
          etaSec: 0,
          exportFps: elapsedMs > 0 ? Number((totalFrames / (elapsedMs / 1000)).toFixed(1)) : undefined,
          zeroReadbackActive,
          gpuTierLabel,
          actualWidth: activeEncodeW,
          actualHeight: activeEncodeH,
          encoderLabel,
          statusText: '正在封装 WebM 视频容器...',
        });
        await encoder.flush();
        encoder.close();
        encoderClosed = true;
        const webmBytes = muxer.finalize();
        const blob = new Blob([new Uint8Array(webmBytes)], { type: 'video/webm' });
        return {
          blob,
          mimeType: 'video/webm',
          filename: `terrasphere-${seedTag}-${plan.action}-${activeEncodeW}x${activeEncodeH}-${fps}fps.webm`,
          frameCount: totalFrames,
          actualWidth: activeEncodeW,
          actualHeight: activeEncodeH,
          fps,
          elapsedMs: performance.now() - renderT0,
          encoderLabel,
        };
      }

      const tarBytes = buildTarArchive(tarEntries);
      const blob = new Blob([new Uint8Array(tarBytes)], { type: 'application/x-tar' });
      return {
        blob,
        mimeType: 'application/x-tar',
        filename: `terrasphere-${seedTag}-${plan.action}-${activeEncodeW}x${activeEncodeH}-${fps}fps-frames.tar`,
        frameCount: totalFrames,
        actualWidth: activeEncodeW,
        actualHeight: activeEncodeH,
        fps,
        elapsedMs: performance.now() - renderT0,
        encoderLabel,
      };
    } finally {
      if (pendingRead) {
        try {
          await pendingRead.readPromise;
        } catch {
          // ignore pending readback cleanup failure on abort/error
        }
      }
      if (encoder && !encoderClosed) {
        try {
          encoder.close();
        } catch {
          // ignore already-closed codec state
        }
      }
      this.activeOfflineOverrideMode = 'inherit';
      this.postAspectBarFracNode.value.set(0, 0);
      this.renderer.setOutputRenderTarget(null);
      this.renderer.setRenderTarget(null);
      captureRTs[0].dispose();
      captureRTs[1].dispose();

      this.camera.clearViewOffset();
      this.camera.position.copy(savedPos);
      this.camera.quaternion.copy(savedQuat);
      this.camera.up.copy(savedUp);
      this.camera.fov = savedFov;
      this.camera.near = savedNear;
      this.camera.far = savedFar;
      this.camera.aspect = savedAspect;
      this.camera.updateProjectionMatrix();

      this.config.renderQuality = savedQuality;
      this.renderer.setPixelRatio(savedPixelRatio);
      this.renderer.setSize(savedCssW, savedCssH, false);
      this.applyShadowQualitySettings();
      this.syncRenderPipeline(false);

      this.config.sunAzimuthDeg = savedSunAzimuth;
      this.updateSunDirection();
      this.simTimeSec = savedSimTime;
      this.simTimeNode.value = savedSimTime;

      if (prevHelpers) this.restoreEditorHelpersVisible(prevHelpers);

      this.isOfflineRendering = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    }
  }

  public pickLatLonAtClientXY(
    clientX: number,
    clientY: number,
  ): { latDeg: number; lonDeg: number; worldPos: [number, number, number] } | null {
    if (!this.renderer || !this.camera || !this.hasWorld) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const ndcX = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const orig = this.raycaster.ray.origin;
    const dir = this.raycaster.ray.direction;
    const hit = this.planet.raycastTerrain(
      orig.x,
      orig.y,
      orig.z,
      dir.x,
      dir.y,
      dir.z,
      this.planet.worldHalf * 6.0,
    );
    if (!hit.hit) return null;
    const sph = dirToLonLat(hit.x, hit.y, hit.z);
    return {
      latDeg: Number(((sph.latRad * 180) / Math.PI).toFixed(2)),
      lonDeg: Number(((sph.lonRad * 180) / Math.PI).toFixed(2)),
      worldPos: [hit.x, hit.y, hit.z],
    };
  }

  public applyPostFxState(pfx: EvaluatedPostFxState, rebuildIfNeeded = true): void {
    const lut = getLutColorMatrixParams(pfx.lutPreset);
    this.postExposureGainNode.value = clamp(pfx.exposure / 1.12, 0.25, 3.0);
    this.postContrastNode.value = clamp(pfx.contrast * lut.contrastScale, 0.5, 2.2);
    this.postSaturationNode.value = clamp(pfx.saturation * lut.saturationScale, 0.0, 2.5);
    this.postLutIntensityNode.value = clamp(pfx.lutIntensity, 0.0, 1.4);
    this.postShadowTintNode.value.set(
      lut.shadowTint[0],
      lut.shadowTint[1],
      lut.shadowTint[2],
    );
    this.postHighlightTintNode.value.set(
      lut.highlightTint[0],
      lut.highlightTint[1],
      lut.highlightTint[2],
    );
    this.postVignetteNode.value = clamp(pfx.vignette, 0.0, 0.95);
    this.postFilmGrainNode.value = clamp(pfx.filmGrain, 0.0, 0.35);
    this.activeBloomStrength = clamp(pfx.bloomStrength, 0.0, 1.8);
    this.activeAspectMask = pfx.aspectMask;
    const prevFilter = this.activeVisualFilter;
    this.activeVisualFilter = pfx.visualFilter ?? 'none';
    this.activeFilterIntensity = clamp(pfx.filterIntensity ?? 0.85, 0.0, 1.0);
    this.activeFilterScale = clamp(pfx.filterScale ?? 1.0, 0.25, 3.0);
    if (this.activeBloomNode) {
      this.activeBloomNode.strength.value = this.activeBloomStrength;
    }

    const keepPostGradingStable = this.directorTimelineLocked || this.isOfflineRendering;
    const needsNode =
      keepPostGradingStable ||
      pfx.lutPreset !== 'natural' ||
      Math.abs(pfx.exposure - 1.12) > 0.02 ||
      Math.abs(pfx.contrast - 1.0) > 0.02 ||
      Math.abs(pfx.saturation - 1.0) > 0.02 ||
      pfx.vignette > 0.01 ||
      pfx.filmGrain > 0.005;

    const filterBucketChanged = prevFilter !== this.activeVisualFilter;

    if (rebuildIfNeeded && (needsNode !== this.activePostGradingEnabled || filterBucketChanged)) {
      this.activePostGradingEnabled = needsNode;
      this.syncRenderPipeline(this.isOfflineRendering);
    } else {
      this.activePostGradingEnabled = needsNode;
      const meta = VISUAL_FILTER_META.find(
        (m) => m.id === (this.activeVisualFilter !== 'none' ? this.activeVisualFilter : (this.config.visualFilter ?? 'none')),
      );
      this.postFilterModeNode.value = meta?.modeIndex ?? 0;
      this.postFilterIntensityNode.value =
        this.activeVisualFilter !== 'none' ? this.activeFilterIntensity : clamp(this.config.filterIntensity ?? 0.85, 0, 1);
      this.postFilterScaleNode.value =
        this.activeVisualFilter !== 'none' ? this.activeFilterScale : clamp(this.config.filterScale ?? 1.0, 0.25, 3.0);
      this.integralDampNode.value = clamp(0.68 + this.postFilterIntensityNode.value * 0.28, 0.55, 0.96);
    }
  }

  public resetDirectorPostGradingUniforms(): void {
    this.postExposureGainNode.value = 1.0;
    this.postContrastNode.value = 1.0;
    this.postSaturationNode.value = 1.0;
    this.postLutIntensityNode.value = 0.0;
    this.postShadowTintNode.value.set(1, 1, 1);
    this.postHighlightTintNode.value.set(1, 1, 1);
    this.postVignetteNode.value = 0.0;
    this.postFilmGrainNode.value = 0.0;
    this.activeBloomStrength = 0.34;
    this.activeAspectMask = 'none';
    this.postAspectBarFracNode.value.set(0, 0);
    const hadDirectorFilter = this.activeVisualFilter !== 'none';
    this.activeVisualFilter = 'none';
    this.activeFilterIntensity = this.config.filterIntensity ?? 0.85;
    this.activeFilterScale = this.config.filterScale ?? 1.0;
    if (this.activePostGradingEnabled || hadDirectorFilter) {
      this.activePostGradingEnabled = false;
      this.syncRenderPipeline(this.isOfflineRendering);
    }
  }

  public exportDirectorWorldRestoreSnapshot(): DirectorWorldSnapshot {
    const fluidState =
      this.isGpuMultiphaseFluidActive() && this.gpuMultiphaseFluid
        ? this.gpuMultiphaseFluid.exportCpuSnapshot(MAX_FLUID_PARTICLES)
        : this.fluid.exportState();
    return {
      planet: this.planet.exportSnapshot(),
      fluid: fluidState,
      hotspots: this.thermalHotspots.map((h) => ({ ...h })),
      simTimeSec: this.simTimeSec,
      sunAzimuthDeg: this.config.sunAzimuthDeg,
      sunElevationDeg: this.config.sunElevationDeg,
      atmosphere: { ...this.config.atmosphere },
      thermal: { ...this.config.thermal },
      playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      playerFwd: [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z],
    };
  }

  public restoreDirectorWorldSnapshot(snap: DirectorWorldSnapshot): void {
    this.planet.importSnapshot(snap.planet);
    this.rebuildChunkCenters();
    const useGpuFluid = this.isGpuMultiphaseFluidActive();
    if (!useGpuFluid) {
      this.fluid.importState(snap.fluid);
    } else {
      this.fluid.clear();
    }
    this.thermalHotspots = snap.hotspots.map((h) => ({ ...h }));
    this.simTimeSec = snap.simTimeSec;
    this.simTimeNode.value = snap.simTimeSec;
    this.playerPos.set(snap.playerPos[0], snap.playerPos[1], snap.playerPos[2]);
    this.playerFwd
      .set(snap.playerFwd[0], snap.playerFwd[1], snap.playerFwd[2])
      .normalize();
    this.playerVel.set(0, 0, 0);
    this.syncPlayerTransform();
    this.activeMeteors = [];
    this.activeShockwaves = [];
    this.activeVortices = [];
    this.activeWorms = [];
    this.lightningLife = 0;

    this.config = {
      ...this.config,
      sunAzimuthDeg: snap.sunAzimuthDeg,
      sunElevationDeg: snap.sunElevationDeg,
      atmosphere: { ...snap.atmosphere },
      thermal: { ...snap.thermal },
    };
    this.updateSunDirection();
    this.syncEnvironmentUniforms();
    this.rebuildAllChunks();
    this.syncGpuPipelinesFullPlanet({ skipFluidReseed: true });
    if (useGpuFluid && this.gpuMultiphaseFluid?.gpuHealthy) {
      this.gpuMultiphaseFluid.importFromCpuSnapshot(snap.fluid);
      this.syncFluidVisualsForCurrentMode(this.hasWorld, true);
      this.syncGpuVoxelMeshVisibility();
    } else {
      this.rebuildWaterMesh();
      this.updateSplashInstances();
      this.syncGpuVoxelMeshVisibility();
    }
    this.emitTelemetrySnapshot();
  }

  public dispatchDirectorWorldEvent(
    ev: DirectorWorldEvent,
    phaseScale = 1.0,
  ): void {
    if (!ev.enabled || !this.hasWorld) return;
    const scale = this.getPlanetScale();
    const latRad = (clamp(ev.latDeg, -89.5, 89.5) * Math.PI) / 180;
    const lonRad = (ev.lonDeg * Math.PI) / 180;
    const [nx, ny, nz] = lonLatToDir(lonRad, latRad);
    const surfR = this.planet.findSurfaceRadiusAlongRay(nx, ny, nz);
    const hx = nx * surfR;
    const hy = ny * surfR;
    const hz = nz * surfR;
    const effRad = Math.max(
      this.planet.nativeVoxelSize * 1.4,
      1.9 * scale * clamp(ev.radiusMult, 0.25, 6.0),
    );
    const effStr = clamp(ev.strength, 0.2, 5.0) * Math.max(0.25, phaseScale);

    switch (ev.type) {
      case 'volcano': {
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(hx, hy, hz, 'volcano', effRad, effStr * 1.5, ev.materialId || MaterialId.Basalt);
        });
        this.syncGpuVoxelLocalRegion(hx, hy, hz, effRad * 1.35);
        this.spawnMagmaBurst(
          hx + nx * effRad * 0.45,
          hy + ny * effRad * 0.45,
          hz + nz * effRad * 0.45,
          nx,
          ny,
          nz,
          8,
          effRad * 0.28,
          1.25,
          false,
        );
        this.spawnDebrisBurst(hx, hy, hz, nx, ny, nz, 10, 14, effStr);
        this.addThermalHotspot(hx, hy, hz, effRad * 2.4, 480 * effStr, 35);
        this.updateChunksWithLod(56);
        this.updateHighResStreaming({ hit: true, distance: 0, x: hx, y: hy, z: hz, nx, ny, nz }, 56);
        this.waterMeshDirty = true;
        break;
      }
      case 'nuke': {
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(hx, hy, hz, 'crater', effRad * 1.35, effStr * 2.4, MaterialId.Basalt, {
            rimHeight: 1.1,
            rimMaterial: MaterialId.Basalt,
            floorMaterial: MaterialId.Crystal,
          });
        });
        this.syncGpuVoxelLocalRegion(hx, hy, hz, effRad * 1.6);
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid!.applyRadialImpulse(hx, hy, hz, effRad * 2.8, 28 * Math.sqrt(scale), 14 * Math.sqrt(scale));
          this.gpuMultiphaseFluid!.drainWithinRadius(hx, hy, hz, effRad * 0.9);
        } else {
          this.fluid.applyRadialImpulse(hx, hy, hz, effRad * 2.8, 28 * Math.sqrt(scale), 14 * Math.sqrt(scale));
          this.fluid.drainWithinRadius(hx, hy, hz, effRad * 0.9);
          this.waterMeshDirty = true;
        }
        this.spawnMagmaBurst(hx, hy, hz, nx, ny, nz, 14, effRad * 0.35, 1.35, false);
        this.spawnShockwave(hx, hy, hz, nx, ny, nz, effRad * 2.9, true, true);
        this.spawnDebrisBurst(hx, hy, hz, nx, ny, nz, 14, 18, effStr);
        this.addThermalHotspot(hx, hy, hz, effRad * 2.8, 860 * effStr, 55);
        this.updateChunksWithLod(64);
        this.updateHighResStreaming({ hit: true, distance: 0, x: hx, y: hy, z: hz, nx, ny, nz }, 64);
        break;
      }
      case 'crater': {
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(hx, hy, hz, 'crater', effRad * 1.1, effStr * 1.8, MaterialId.Stone, {
            rimHeight: 0.72,
            rimMaterial: MaterialId.Sandstone,
            floorMaterial: ev.materialId || MaterialId.Stone,
          });
        });
        this.syncGpuVoxelLocalRegion(hx, hy, hz, effRad * 1.4);
        this.spawnShockwave(hx, hy, hz, nx, ny, nz, effRad * 2.1, true, false);
        this.spawnDebrisBurst(hx, hy, hz, nx, ny, nz, 10, 15, effStr);
        this.addThermalHotspot(hx, hy, hz, effRad * 2.0, 260 * effStr, 60);
        this.updateChunksWithLod(56);
        this.updateHighResStreaming({ hit: true, distance: 0, x: hx, y: hy, z: hz, nx, ny, nz }, 56);
        if (!this.isGpuMultiphaseFluidActive()) this.waterMeshDirty = true;
        break;
      }
      case 'meteorShower': {
        const orbitDist = Math.max(this.planet.baseRadius * 1.25, 13 * scale);
        const speed = 26 * Math.sqrt(scale);
        const mCount = clamp(Math.round(2 + ev.strength * 2), 2, 6);
        for (let k = 0; k < mCount; k++) {
          if (this.activeMeteors.length >= this.MAX_METEORS) break;
          const jx = (Math.random() - 0.5) * effRad * 2.2;
          const jy = (Math.random() - 0.5) * effRad * 2.2;
          const jz = (Math.random() - 0.5) * effRad * 2.2;
          const tx = hx + jx * 0.6;
          const ty = hy + jy * 0.6;
          const tz = hz + jz * 0.6;
          const sx = hx + nx * orbitDist + jx;
          const sy = hy + ny * orbitDist + jy;
          const sz = hz + nz * orbitDist + jz;
          const dLen = Math.hypot(tx - sx, ty - sy, tz - sz) || 1;
          this.activeMeteors.push({
            x: sx,
            y: sy,
            z: sz,
            vx: ((tx - sx) / dLen) * speed,
            vy: ((ty - sy) / dLen) * speed,
            vz: ((tz - sz) / dLen) * speed,
            radius: effRad * 0.72,
            strength: effStr * 1.5,
            thermalDeltaC: 340,
            debrisCount: 8,
            material: ev.materialId || MaterialId.Basalt,
            rimMaterial: MaterialId.Sandstone,
            leaveRim: true,
            life: 3.0,
          });
        }
        break;
      }
      case 'waterFlood': {
        const streamCount = clamp(Math.round(18 * ev.strength), 8, 64);
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid!.emitBurst(
            hx,
            hy,
            hz,
            nx,
            ny,
            nz,
            FluidPhase.Water,
            streamCount * 5,
            effRad * 0.85,
            3.2 * Math.sqrt(scale),
            289,
          );
          this.gpuMultiphaseFluid!.applyRadialImpulse(hx, hy, hz, effRad * 1.5, 4.5 * Math.sqrt(scale), 3.0 * Math.sqrt(scale));
        } else {
          this.fluid.emitStream(hx, hy, hz, nx, ny, nz, streamCount, effRad * 0.85, scale);
          this.fluid.applyRadialImpulse(hx, hy, hz, effRad * 1.5, 4.5 * Math.sqrt(scale), 3.0 * Math.sqrt(scale));
          this.waterMeshDirty = true;
        }
        break;
      }
      case 'drain': {
        const drainRad = Math.max(effRad * 1.35, 1.2 * scale);
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid!.drainWithinRadius(hx, hy, hz, drainRad);
        } else {
          this.fluid.drainWithinRadius(hx, hy, hz, drainRad);
          this.waterMeshDirty = true;
        }
        break;
      }
      case 'tractorBurst': {
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid!.applyRadialImpulse(
            hx,
            hy,
            hz,
            effRad * 2.2,
            16 * effStr * Math.sqrt(scale),
            14 * effStr * Math.sqrt(scale),
          );
        } else {
          this.fluid.applyRadialImpulse(
            hx,
            hy,
            hz,
            effRad * 2.2,
            16 * effStr * Math.sqrt(scale),
            14 * effStr * Math.sqrt(scale),
          );
        }
        this.spawnDebrisBurst(hx, hy, hz, nx, ny, nz, 10, 14 * effStr, effStr);
        this.spawnShockwave(hx, hy, hz, nx, ny, nz, effRad * 2.0, false, false);
        break;
      }
      case 'thermalHotspot': {
        this.addThermalHotspot(hx, hy, hz, effRad * 2.6, 550 * effStr, 25);
        this.spawnMagmaBurst(hx, hy, hz, nx, ny, nz, 6, effRad * 0.25, 1.0, true);
        break;
      }
      case 'terraformMaterial': {
        this.planet.runWithoutHistory(() => {
          this.planet.applyBrush(hx, hy, hz, 'build', effRad, effStr * 1.35, ev.materialId || MaterialId.Crystal);
        });
        this.syncGpuVoxelLocalRegion(hx, hy, hz, effRad * 1.2);
        this.updateChunksWithLod(48);
        this.updateHighResStreaming({ hit: true, distance: 0, x: hx, y: hy, z: hz, nx, ny, nz }, 48);
        this.waterMeshDirty = true;
        break;
      }
    }
  }

  public setDirectorTimelineLocked(locked: boolean): void {
    const prevLocked = this.directorTimelineLocked;
    this.directorTimelineLocked = locked;
    if (locked) {
      const gpuFluidCount = this.isGpuMultiphaseFluidActive()
        ? (this.gpuMultiphaseFluid?.getActiveSlotCeiling() ?? 0)
        : 0;
      this.directorWaterBaseCount = Math.max(
        this.fluid.activeCount,
        gpuFluidCount,
        Math.round(560 * this.planet.seedConfig.waterFill),
        320,
      );
      if (!prevLocked && !this.activePostGradingEnabled && this.renderer) {
        // Pre-compile grading node once when entering timeline lock so playback never hitches mid-shot
        this.activePostGradingEnabled = true;
        this.syncRenderPipeline(this.isOfflineRendering);
      }
    } else {
      this.directorWaterBaseCount = null;
      this.gpuMultiphaseFluid?.setVolumeScale(1.0);
      this.activeSolarIntensity = 1.0;
      this.solarIntensityNode.value = 1.0;
      if (this.sunLight) {
        this.sunLight.intensity = 3.25;
      }
      if (this.hasWorld) {
        this.setPlanetRigVisible(true);
        this.syncGpuVoxelMeshVisibility();
      }
      this.syncEnvironmentUniforms();
    }
  }

  /**
   * Applies full NLE timeline state (Camera, Environment/Sun/Clouds, Post-FX LUTs, optional World Events
   * & per-parameter overrides including solarIntensity & waterVolume) at `timeSec`.
   */
  public applyDirectorTimelineAtTime(
    project: DirectorTimelineProject,
    anchor: DirectorSceneAnchor,
    timeSec: number,
    options?: {
      advanceEventsFromSec?: number;
      firedEventIds?: Set<string>;
      updateEnvironment?: boolean;
      updatePostFx?: boolean;
      skipRender?: boolean;
    },
  ): {
    pose: ReturnType<typeof evaluateCameraTrackPose>;
    env: ReturnType<typeof evaluateEnvironmentTrack>;
    pfx: EvaluatedPostFxState;
  } {
    const t = clamp(timeSec, 0, Math.max(0.25, project.durationSec));
    const { pose, env, pfx } = evaluateFullTimelineAtTime(project, anchor, t, {
      sunElevationDeg: this.config.sunElevationDeg,
      sunAzimuthDeg: this.config.sunAzimuthDeg,
      solarIntensity: this.activeSolarIntensity,
      atmoDensity: this.config.atmosphere.surfacePressureAtm,
      scatterStrength: this.config.atmosphere.rayleighStrength,
      cloudCoverage: this.config.atmosphere.cloudCover,
      cloudAltitudeRatio: this.config.atmosphere.cloudAltitudeRatio,
      windSpeed: this.config.atmosphere.windSpeed,
      tempOffsetC: this.config.thermal.baseEquilibriumC + 18,
    });

    if (options?.updateEnvironment !== false) {
      this.config.sunElevationDeg = env.sunElevationDeg;
      this.config.sunAzimuthDeg = env.sunAzimuthDeg;
      this.activeSolarIntensity = clamp(env.solarIntensity, 0.05, 4.5);
      this.solarIntensityNode.value = this.activeSolarIntensity;
      if (this.sunLight) {
        this.sunLight.intensity = 3.25 * this.activeSolarIntensity;
      }
      // Mutate pre-allocated nested config objects in place (zero per-frame heap churn)
      this.config.atmosphere.surfacePressureAtm = env.atmoDensity;
      this.config.atmosphere.rayleighStrength = env.scatterStrength;
      this.config.atmosphere.cloudCover = env.cloudCoverage;
      this.config.atmosphere.cloudAltitudeRatio = env.cloudAltitudeRatio;
      this.config.atmosphere.windSpeed = env.windSpeed;
      this.config.thermal.baseEquilibriumC = -18 + env.tempOffsetC;

      this.updateSunDirection();
      this.syncEnvironmentUniforms();

      if (env.waterVolume !== null) {
        if (this.isGpuMultiphaseFluidActive()) {
          this.gpuMultiphaseFluid!.setVolumeScale(clamp(env.waterVolume, 0, 2.5));
        } else {
          const baseWater =
            this.directorWaterBaseCount ??
            Math.max(480, Math.round(560 * this.planet.seedConfig.waterFill));
          const targetWater = Math.round(
            clamp(baseWater * clamp(env.waterVolume, 0, 2.5), 0, MAX_FLUID_PARTICLES),
          );
          const waterChanged = this.fluid.setTargetParticleCount(
            this.planet,
            targetWater,
            Math.round(t * 10) + 1,
          );
          if (waterChanged) {
            this.rebuildWaterMesh();
            this.updateSplashInstances();
            this.waterMeshDirty = false;
          }
        }
      }
    }

    if (options?.updatePostFx !== false) {
      this.applyPostFxState(pfx, !this.isOfflineRendering);
    }

    if (options?.firedEventIds && options.advanceEventsFromSec !== undefined) {
      const fromT = options.advanceEventsFromSec;
      for (const ev of project.eventTrack) {
        if (!ev.enabled) continue;
        if (options.firedEventIds.has(ev.id)) continue;
        if (ev.triggerTimeSec <= t && ev.triggerTimeSec >= Math.min(fromT - 0.05, 0)) {
          this.dispatchDirectorWorldEvent(ev, 1.0);
          options.firedEventIds.add(ev.id);
        }
      }
    }

    this.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
    this.camera.up.set(pose.up[0], pose.up[1], pose.up[2]).normalize();
    this.camera.fov = pose.fovDeg;
    this.camera.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);

    const distFromCenter = this.camera.position.length();
    const surfDist = Math.max(
      this.planet.nativeVoxelSize * 0.25,
      Math.abs(distFromCenter - this.planet.baseRadius),
    );
    const focusDist = Math.max(
      this.planet.nativeVoxelSize * 0.45,
      Math.hypot(
        this.camera.position.x - pose.streamFocus[0],
        this.camera.position.y - pose.streamFocus[1],
        this.camera.position.z - pose.streamFocus[2],
      ),
    );
    const safeClips = computeSafeClipPlanes(
      surfDist,
      focusDist,
      this.planet.baseRadius,
      this.camera.fov,
    );
    this.camera.near = safeClips.near;
    this.camera.far = safeClips.far;
    this.camera.updateProjectionMatrix();
    this.lastHighResFocus.set(pose.streamFocus[0], pose.streamFocus[1], pose.streamFocus[2]);

    if (!options?.skipRender && !this.isOfflineRendering && !this.isGenerating && this.renderer) {
      this.renderActiveScene();
    }

    return { pose, env, pfx };
  }

  /**
   * Checkpointed & Resumable Offline Multi-Track Director Render Engine.
   * Persists simulation snapshots, encoded chunks, RGB histograms & thumbnails to IndexedDB on every frame
   * so renders survive Pause, Abort-Keep, and full page reload cleanly.
   */
  public async renderDirectorProjectOffline(options: {
    project: DirectorTimelineProject;
    anchor?: DirectorSceneAnchor;
    resumeJob?: RenderCheckpointJob;
    onProgress: (p: DirectorRenderProgress) => void;
    abortSignal?: AbortSignal;
    shouldPause?: () => boolean;
  }): Promise<{
    status: 'completed' | 'paused' | 'aborted';
    job: RenderCheckpointJob;
    result?: {
      blob: Blob;
      mimeType: string;
      filename: string;
      frameCount: number;
      actualWidth: number;
      actualHeight: number;
      fps: number;
      elapsedMs: number;
      encoderLabel: string;
    };
  }> {
    this.stopDirectorPreview();
    cancelAnimationFrame(this.frameHandle);
    clearTimeout(this.timerHandle);

    const project = options.resumeJob?.projectSnapshot ?? options.project;
    const range = computeProjectFrameRange(project);
    const startFrame = options.resumeJob ? options.resumeJob.startFrame : range.startFrame;
    const endFrame = options.resumeJob ? options.resumeJob.endFrame : range.endFrame;
    const fps = range.fps;
    const totalRangeFrames = Math.max(1, endFrame - startFrame + 1);
    const dt = 1 / fps;

    const targetW = Math.max(64, Math.min(8192, Math.floor(project.width / 2) * 2));
    const targetH = Math.max(64, Math.min(8192, Math.floor(project.height / 2) * 2));
    const anchor = options.resumeJob?.anchorSnapshot ?? options.anchor ?? this.buildDirectorAnchor();
    const { renderW, renderH } = this.computeRenderBufferSize(targetW, targetH);

    // Save live interactive sandbox state so exiting/completing never leaves stale viewport settings
    const savedPos = this.camera.position.clone();
    const savedQuat = this.camera.quaternion.clone();
    const savedUp = this.camera.up.clone();
    const savedFov = this.camera.fov;
    const savedNear = this.camera.near;
    const savedFar = this.camera.far;
    const savedAspect = this.camera.aspect;
    const savedPixelRatio = this.renderer.getPixelRatio();
    const savedCssW = Math.max(1, this.container.clientWidth);
    const savedCssH = Math.max(1, this.container.clientHeight);
    const savedQuality = { ...this.config.renderQuality };
    const savedSunAzimuth = this.config.sunAzimuthDeg;
    const savedSunElevation = this.config.sunElevationDeg;
    const savedAtmo = { ...this.config.atmosphere };
    const savedThermal = { ...this.config.thermal };
    const savedSimTime = this.simTimeSec;
    const prevHelpers = project.cleanFrame ? this.setEditorHelpersVisible(false) : null;
    const overrideMode: OfflineQualityOverride = project.offlineQuality?.overrideMode ?? 'inherit';
    this.activeOfflineOverrideMode = overrideMode;

    this.isOfflineRendering = true;
    const renderT0 = performance.now();

    const captureRTs: [THREE.RenderTarget, THREE.RenderTarget] = [
      this.createOfflineCaptureTarget(renderW, renderH),
      this.createOfflineCaptureTarget(renderW, renderH),
    ];
    const rgbaBufs: [Uint8ClampedArray, Uint8ClampedArray] = [
      new Uint8ClampedArray(renderW * renderH * 4),
      new Uint8ClampedArray(renderW * renderH * 4),
    ];

    const srcCanvas2D = document.createElement('canvas');
    srcCanvas2D.width = renderW;
    srcCanvas2D.height = renderH;
    const srcCtx2D = srcCanvas2D.getContext('2d', { alpha: false, willReadFrequently: true });
    if (!srcCtx2D) {
      captureRTs[0].dispose();
      captureRTs[1].dispose();
      this.activeOfflineOverrideMode = 'inherit';
      this.isOfflineRendering = false;
      throw new Error('Failed to create offline staging 2D canvas context');
    }

    let encodeCanvas2D: HTMLCanvasElement = srcCanvas2D;
    let encodeCtx2D: CanvasRenderingContext2D = srcCtx2D;
    if (renderW !== targetW || renderH !== targetH) {
      encodeCanvas2D = document.createElement('canvas');
      encodeCanvas2D.width = targetW;
      encodeCanvas2D.height = targetH;
      encodeCtx2D =
        encodeCanvas2D.getContext('2d', { alpha: false, willReadFrequently: true }) ?? srcCtx2D;
    }

    const thumbCanvas = document.createElement('canvas');
    thumbCanvas.width = 240;
    thumbCanvas.height = Math.max(72, Math.round((240 * targetH) / targetW));
    const thumbCtx = thumbCanvas.getContext('2d', { alpha: false, willReadFrequently: true });
    let cachedImageData: ImageData | null = null;

    type WebCodecsEnc = {
      configure: (cfg: Record<string, unknown>) => void;
      encode: (frame: unknown, opts?: { keyFrame?: boolean }) => void;
      flush: () => Promise<void>;
      close: () => void;
      encodeQueueSize: number;
    };

    let encoder: WebCodecsEnc | null = null;
    let encoderClosed = false;
    const jobId = options.resumeJob?.id ?? `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
    let jobRecord: RenderCheckpointJob | null = null;
    let pendingRead: {
      frameIdx: number;
      isCpBoundary: boolean;
      aspectMask: EvaluatedPostFxState['aspectMask'];
      frameStartMs: number;
      simMs: number;
      readPromise: Promise<Uint8ClampedArray>;
    } | null = null;
    let pendingCpSavePromise: Promise<void> | null = null;

    try {
      const offlineQual = resolveDirectorOfflineQuality(savedQuality, project.offlineQuality);
      this.config.renderQuality = offlineQual;
      this.activePostGradingEnabled = true;
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(renderW, renderH, false);
      this.applyShadowQualitySettings();
      this.syncRenderPipeline(true, renderW);

      this.camera.aspect = targetW / targetH;
      this.camera.updateProjectionMatrix();

      type WebCodecsCtor = {
        new (init: {
          output: (chunk: {
            byteLength: number;
            timestamp: number;
            type: 'key' | 'delta';
            copyTo: (dest: Uint8Array) => void;
          }) => void;
          error: (err: unknown) => void;
        }): WebCodecsEnc;
        isConfigSupported: (cfg: Record<string, unknown>) => Promise<{ supported?: boolean }>;
      };
      type VideoFrameCtor = new (
        source: BufferSource | Uint8ClampedArray | HTMLCanvasElement,
        init: Record<string, unknown>,
      ) => { close: () => void };

      const g = globalThis as unknown as {
        VideoEncoder?: WebCodecsCtor;
        VideoFrame?: VideoFrameCtor;
      };

      const gpuTierLabel =
        this.backendDiagnostic.gpuTier === 'discrete'
          ? `独显 ${this.backendDiagnostic.backend} · ${this.backendDiagnostic.adapterLabel}`
          : `${this.backendDiagnostic.backend} · ${this.backendDiagnostic.adapterLabel}`;

      let useWebm = false;
      let webmCodec: WebmVideoCodec = 'V_VP9';
      let encoderError: unknown = null;
      let encoderLabel = 'PNG 无损序列 (.tar)';
      let activeEncodeW = targetW;
      let activeEncodeH = targetH;

      // Collect serialized WebCodecs chunks tagged chronologically with pending metadata
      const pendingChunkQueue: Array<{
        frameIdx: number;
        timestampUs: number;
        thumbDataUrl: string;
        renderMs: number;
        meanLuma: number;
        alphaMin: number;
        histogram: ReturnType<typeof computeRgbHistogram>;
      }> = [];
      let chunkSavePromises: Promise<void>[] = [];

      const wantWebm = project.format !== 'png-tar';
      if (wantWebm && typeof g.VideoEncoder === 'function' && typeof g.VideoFrame === 'function') {
        const latencyMode =
          project.offlineQuality?.encoderLatencyMode ??
          (overrideMode === 'discrete_gpu_fast' ? 'realtime' : 'quality');
        const candidates = buildWebCodecsCandidateConfigs({
          format: project.format,
          targetW,
          targetH,
          fps,
          preferHardware: true,
          latencyMode,
        });

        let selected: (typeof candidates)[0] | null = null;
        for (const cand of candidates) {
          try {
            const bitrate = Math.min(
              140_000_000,
              Math.max(4_000_000, Math.round(cand.w * cand.h * Math.min(fps, 60) * 0.14)),
            );
            const res = await g.VideoEncoder.isConfigSupported({
              codec: cand.codec,
              width: cand.w,
              height: cand.h,
              bitrate,
              framerate: cand.hintFps,
              hardwareAcceleration: cand.hardwareAcceleration,
              latencyMode: cand.latencyMode,
            });
            if (res.supported) {
              selected = cand;
              break;
            }
          } catch {
            // Try next candidate
          }
        }

        if (selected) {
          useWebm = true;
          webmCodec = selected.webmCodec;
          activeEncodeW = selected.w;
          activeEncodeH = selected.h;
          if (activeEncodeW !== renderW || activeEncodeH !== renderH) {
            if (encodeCanvas2D === srcCanvas2D) {
              encodeCanvas2D = document.createElement('canvas');
              encodeCtx2D =
                encodeCanvas2D.getContext('2d', { alpha: false, willReadFrequently: true }) ??
                srcCtx2D;
            }
            encodeCanvas2D.width = activeEncodeW;
            encodeCanvas2D.height = activeEncodeH;
          }

          encoder = new g.VideoEncoder({
            output: (chunk) => {
              const meta = pendingChunkQueue.shift();
              if (!meta) return;
              const bytes = new Uint8Array(chunk.byteLength);
              chunk.copyTo(bytes);
              chunkSavePromises.push(
                saveEncodedFrameChunkToDb({
                  jobId,
                  frameIdx: meta.frameIdx,
                  timestampUs: chunk.timestamp,
                  isKeyFrame: chunk.type === 'key',
                  isPng: false,
                  payload: bytes.buffer,
                  thumbDataUrl: meta.thumbDataUrl,
                  renderMs: meta.renderMs,
                  meanLuma: meta.meanLuma,
                  alphaMin: meta.alphaMin,
                  histogram: meta.histogram,
                }),
              );
            },
            error: (err) => {
              encoderError = err;
            },
          });

          const bitrate = Math.min(
            140_000_000,
            Math.max(4_000_000, Math.round(activeEncodeW * activeEncodeH * Math.min(fps, 60) * 0.14)),
          );
          encoder.configure({
            codec: selected.codec,
            width: activeEncodeW,
            height: activeEncodeH,
            bitrate,
            framerate: selected.hintFps,
            hardwareAcceleration: selected.hardwareAcceleration,
            latencyMode: selected.latencyMode,
          });
          encoderLabel = `${selected.label} · ${activeEncodeW}×${activeEncodeH} @ ${fps}FPS`;
        }
      }

      const keyframeInterval = clamp(
        Math.round(project.checkpointIntervalFrames || Math.max(12, Math.min(60, Math.round(fps / 2)))),
        4,
        180,
      );
      const frameDurUs = Math.round(1_000_000 / fps);
      const needsResample = activeEncodeW !== renderW || activeEncodeH !== renderH;

      // Determine exact resume startFrame from latest saved SimulationCheckpoint
      let resumeFrame = startFrame;
      const firedEventIds = new Set<string>();
      if (options.resumeJob) {
        const latestCp = await getLatestCheckpointAtOrBefore(
          options.resumeJob.id,
          options.resumeJob.lastCheckpointFrame,
        );
        resumeFrame = computeCheckpointResumeStartFrame({
          startFrame,
          endFrame,
          latestCheckpointFrame: latestCp ? latestCp.frameIdx : null,
        });
        if (latestCp) {
          this.planet.importSnapshot(latestCp.planet);
          this.rebuildChunkCenters();
          if (this.isGpuMultiphaseFluidActive()) {
            this.fluid.clear();
            this.syncGpuPipelinesFullPlanet({ skipFluidReseed: true });
            this.gpuMultiphaseFluid?.importFromCpuSnapshot(latestCp.fluid);
          } else {
            this.fluid.importState(latestCp.fluid);
            this.rebuildWaterMesh();
          }
          this.thermalHotspots = latestCp.hotspots.map((h) => ({ ...h }));
          this.simTimeSec = latestCp.simTimeSec;
          this.simTimeNode.value = latestCp.simTimeSec;
          this.config.sunAzimuthDeg = latestCp.sunAzimuthDeg;
          this.config.sunElevationDeg = latestCp.sunElevationDeg;
          this.updateSunDirection();
          for (const eid of latestCp.firedEventIds) {
            firedEventIds.add(eid);
          }
          this.playerPos.set(latestCp.playerPos[0], latestCp.playerPos[1], latestCp.playerPos[2]);
          this.playerFwd.set(latestCp.playerFwd[0], latestCp.playerFwd[1], latestCp.playerFwd[2]).normalize();
          this.rebuildAllChunks();
        }
      }

      jobRecord = {
        id: jobId,
        projectId: project.id,
        projectName: project.name,
        createdAt: options.resumeJob?.createdAt ?? Date.now(),
        updatedAt: Date.now(),
        status: 'rendering',
        format: project.format,
        webmCodec: useWebm ? webmCodec : undefined,
        encoderLabel,
        width: activeEncodeW,
        height: activeEncodeH,
        fps,
        startFrame,
        endFrame,
        totalFrames: range.totalFrames,
        keyframeInterval,
        completedFrames: options.resumeJob?.completedFrames ?? 0,
        lastCheckpointFrame: options.resumeJob?.lastCheckpointFrame ?? startFrame,
        projectSnapshot: project,
        anchorSnapshot: anchor,
      };
      await saveRenderJobToDb(jobRecord);

      const zeroReadbackActive = Boolean(
        useWebm &&
          encoder &&
          g.VideoFrame &&
          offlineQual.offlineAccumSamples <= 2 &&
          (project.offlineQuality?.gpuZeroReadbackDirect ??
            (overrideMode === 'discrete_gpu_fast' || overrideMode === 'inherit')),
      );
      const usePipelinedReadback = !zeroReadbackActive && offlineQual.offlineAccumSamples <= 1;
      let lastYieldMs = performance.now();
      let lastScopeMs = performance.now();
      let lastProgressEmitMs = 0;
      let lastHistogram: ReturnType<typeof computeRgbHistogram> | null = null;

      const scheduleAsyncCheckpoint = (cpFrameIdx: number) => {
        const prevPending = pendingCpSavePromise;
        const cpSnapshot = {
          jobId,
          frameIdx: cpFrameIdx,
          createdAt: Date.now(),
          simTimeSec: this.simTimeSec,
          sunAzimuthDeg: this.config.sunAzimuthDeg,
          sunElevationDeg: this.config.sunElevationDeg,
          planet: this.planet.exportSnapshot(),
          fluid: this.fluid.exportState(),
          hotspots: this.thermalHotspots.map((h) => ({ ...h })),
          firedEventIds: Array.from(firedEventIds),
          playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z] as [number, number, number],
          playerFwd: [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z] as [number, number, number],
        };
        pendingCpSavePromise = Promise.resolve(prevPending)
          .catch(() => undefined)
          .then(() => saveSimulationCheckpointToDb(cpSnapshot))
          .then(() => {
            if (jobRecord) {
              jobRecord.lastCheckpointFrame = cpFrameIdx;
              return saveRenderJobToDb(jobRecord);
            }
          });
      };

      const processProjectFrame = async (
        fIdx: number,
        cpBoundary: boolean,
        aspectMask: EvaluatedPostFxState['aspectMask'],
        fStartMs: number,
        simMs: number,
        rgbaPixels: Uint8ClampedArray,
      ) => {
        const encT0 = performance.now();
        const wantScopePreview =
          shouldEmitOfflineScopePreview(fIdx, startFrame, endFrame, fps, cpBoundary) ||
          !lastHistogram;
        const wantsAspectMatte = aspectMask !== 'none';
        const wantsCanvasFrame =
          needsResample ||
          wantsAspectMatte ||
          !useWebm ||
          !encoder ||
          !g.VideoFrame ||
          wantScopePreview;

        if (wantsCanvasFrame) {
          cachedImageData = blitRgbaTopDownToCanvas2D(
            rgbaPixels,
            renderW,
            renderH,
            srcCanvas2D,
            srcCtx2D,
            needsResample ? encodeCanvas2D : undefined,
            needsResample ? encodeCtx2D : null,
            cachedImageData,
          );
          if (wantsAspectMatte) {
            applyAspectMatteToCanvas2D(
              encodeCtx2D,
              activeEncodeW,
              activeEncodeH,
              aspectMask,
            );
          }
        }

        const histogram = wantScopePreview
          ? computeRgbHistogram(rgbaPixels, 32, 48)
          : lastHistogram!;
        lastHistogram = histogram;

        let thumbDataUrl = '';
        if (thumbCtx && wantScopePreview) {
          thumbCtx.fillStyle = '#040711';
          thumbCtx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
          thumbCtx.drawImage(
            wantsAspectMatte ? encodeCanvas2D : srcCanvas2D,
            0,
            0,
            thumbCanvas.width,
            thumbCanvas.height,
          );
          thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
        }

        const frameRenderMs = performance.now() - fStartMs;

        if (useWebm && encoder && g.VideoFrame) {
          while (encoder.encodeQueueSize >= 16) {
            await new Promise((r) => setTimeout(r, 2));
          }
          const timestampUs = Math.round((fIdx * 1_000_000) / fps);
          pendingChunkQueue.push({
            frameIdx: fIdx,
            timestampUs,
            thumbDataUrl,
            renderMs: frameRenderMs,
            meanLuma: histogram.meanLuma,
            alphaMin: histogram.alphaMin,
            histogram,
          });

          let vf: { close: () => void };
          if (needsResample || wantsAspectMatte) {
            try {
              vf = new g.VideoFrame(encodeCanvas2D, {
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            } catch {
              const fallbackPixels = encodeCtx2D.getImageData(0, 0, activeEncodeW, activeEncodeH).data;
              vf = new g.VideoFrame(fallbackPixels, {
                format: 'RGBA',
                codedWidth: activeEncodeW,
                codedHeight: activeEncodeH,
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            }
          } else {
            try {
              vf = new g.VideoFrame(rgbaPixels, {
                format: 'RGBA',
                codedWidth: activeEncodeW,
                codedHeight: activeEncodeH,
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            } catch {
              if (!wantsCanvasFrame) {
                cachedImageData = blitRgbaTopDownToCanvas2D(
                  rgbaPixels,
                  renderW,
                  renderH,
                  srcCanvas2D,
                  srcCtx2D,
                  undefined,
                  null,
                  cachedImageData,
                );
              }
              vf = new g.VideoFrame(encodeCanvas2D, {
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            }
          }
          const forceKey =
            cpBoundary || fIdx === startFrame || (fIdx - startFrame) % keyframeInterval === 0;
          encoder.encode(vf, { keyFrame: forceKey });
          vf.close();
        } else {
          const pngBlob = await this.canvasToBlob(encodeCanvas2D, 'image/png');
          const ab = await pngBlob.arrayBuffer();
          await saveEncodedFrameChunkToDb({
            jobId,
            frameIdx: fIdx,
            timestampUs: Math.round((fIdx * 1_000_000) / fps),
            isKeyFrame: true,
            isPng: true,
            payload: ab,
            thumbDataUrl,
            renderMs: frameRenderMs,
            meanLuma: histogram.meanLuma,
            alphaMin: histogram.alphaMin,
            histogram,
          });
        }

        if (chunkSavePromises.length >= 24) {
          await Promise.all(chunkSavePromises);
          chunkSavePromises = [];
        }

        const completedInRange = fIdx - startFrame + 1;
        if (jobRecord) {
          jobRecord.completedFrames = completedInRange;
          jobRecord.updatedAt = Date.now();
          if (cpBoundary || fIdx === endFrame) {
            await saveRenderJobToDb(jobRecord);
          }
        }

        const nowMs = performance.now();
        const encodeMs = nowMs - encT0;
        const elapsedSec = (nowMs - renderT0) / 1000;
        const processedThisRun = fIdx - resumeFrame + 1;
        const etaSec =
          processedThisRun > 0 ? (elapsedSec / processedThisRun) * (endFrame - fIdx) : 0;

        if (wantScopePreview || cpBoundary || nowMs - lastProgressEmitMs >= 80 || fIdx === endFrame) {
          lastProgressEmitMs = nowMs;
          options.onProgress({
            jobId,
            frame: fIdx,
            totalFrames: range.totalFrames,
            completedInRange,
            rangeTotal: totalRangeFrames,
            percent: Math.round((completedInRange / totalRangeFrames) * 1000) / 10,
            elapsedSec,
            etaSec,
            frameRenderMs,
            exportFps: elapsedSec > 0 ? Number((processedThisRun / elapsedSec).toFixed(1)) : undefined,
            simMs,
            gpuRenderMs: Math.max(0, frameRenderMs - simMs - encodeMs),
            encodeMs,
            zeroReadbackActive: false,
            gpuTierLabel,
            actualWidth: activeEncodeW,
            actualHeight: activeEncodeH,
            encoderLabel,
            statusText: `GPU 流水线渲染 · 帧 ${fIdx + 1}/${endFrame + 1} (${offlineQual.offlineAccumSamples}×SSAA)`,
            previewDataUrl: thumbDataUrl || undefined,
            histogram,
            meanLuma: histogram.meanLuma,
            alphaMin: histogram.alphaMin,
            checkpointSaved: cpBoundary,
          });
        }
      };

      let prevTimeSec = resumeFrame * dt;
      for (let frameIdx = resumeFrame; frameIdx <= endFrame; frameIdx++) {
        if (options.shouldPause?.()) {
          if (pendingRead) {
            const prevPixels = await pendingRead.readPromise;
            const prev = pendingRead;
            pendingRead = null;
            await processProjectFrame(
              prev.frameIdx,
              prev.isCpBoundary,
              prev.aspectMask,
              prev.frameStartMs,
              prev.simMs,
              prevPixels,
            );
          }
          if (pendingCpSavePromise) {
            await pendingCpSavePromise;
            pendingCpSavePromise = null;
          }
          if (encoder && !encoderClosed) {
            await encoder.flush();
            await Promise.all(chunkSavePromises);
            chunkSavePromises = [];
          }
          await saveSimulationCheckpointToDb({
            jobId,
            frameIdx,
            createdAt: Date.now(),
            simTimeSec: this.simTimeSec,
            sunAzimuthDeg: this.config.sunAzimuthDeg,
            sunElevationDeg: this.config.sunElevationDeg,
            planet: this.planet.exportSnapshot(),
            fluid: this.fluid.exportState(),
            hotspots: this.thermalHotspots.map((h) => ({ ...h })),
            firedEventIds: Array.from(firedEventIds),
            playerPos: [this.playerPos.x, this.playerPos.y, this.playerPos.z],
            playerFwd: [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z],
          });
          jobRecord = {
            ...jobRecord,
            updatedAt: Date.now(),
            status: 'paused',
            completedFrames: frameIdx - startFrame,
            lastCheckpointFrame: frameIdx,
          };
          await saveRenderJobToDb(jobRecord);
          return { status: 'paused', job: jobRecord };
        }

        if (options.abortSignal?.aborted) {
          if (pendingRead) {
            try {
              await pendingRead.readPromise;
            } catch {
              // ignore pending readback error on abort
            }
            pendingRead = null;
          }
          if (pendingCpSavePromise) {
            try {
              await pendingCpSavePromise;
            } catch {
              // ignore
            }
            pendingCpSavePromise = null;
          }
          if (encoder && !encoderClosed) {
            try {
              await encoder.flush();
              await Promise.all(chunkSavePromises);
            } catch {
              // ignore flush errors on abort
            }
          }
          jobRecord = {
            ...jobRecord,
            updatedAt: Date.now(),
            status: 'aborted',
            completedFrames: frameIdx - startFrame,
          };
          await saveRenderJobToDb(jobRecord);
          return { status: 'aborted', job: jobRecord };
        }

        if (encoderError) {
          throw encoderError instanceof Error ? encoderError : new Error(String(encoderError));
        }

        const frameStartMs = performance.now();
        const curTimeSec = frameIdx * dt;
        const throttle = shouldEmitThrottledScopeAndCheckpoint({
          elapsedSinceLastMs: frameStartMs - lastScopeMs,
          intervalMs: 2000,
          frameIdx,
          startFrame,
          endFrame,
        });
        const isCpBoundary = zeroReadbackActive
          ? throttle.saveCheckpoint
          : frameIdx === startFrame || (frameIdx - startFrame) % keyframeInterval === 0;

        if (isCpBoundary) {
          scheduleAsyncCheckpoint(frameIdx);
        }

        // Advance simulation + evaluate timeline tracks & timed world events
        if (frameIdx === startFrame && !options.resumeJob) {
          this.stepOfflineSimulation(0, false, !project.cleanFrame);
        } else if (project.simTimeScale > 0) {
          this.stepOfflineSimulation(dt * project.simTimeScale, true, !project.cleanFrame);
        }

        const evaluated = this.applyDirectorTimelineAtTime(project, anchor, curTimeSec, {
          advanceEventsFromSec: prevTimeSec,
          firedEventIds,
          updateEnvironment: true,
          updatePostFx: true,
        });
        prevTimeSec = curTimeSec;
        this.syncGpuAspectBarUniform(
          renderW,
          renderH,
          evaluated.pfx.aspectMask,
          zeroReadbackActive,
        );

        this.updateDynamicShadowFrustum(
          evaluated.pose.streamFocus[0],
          evaluated.pose.streamFocus[1],
          evaluated.pose.streamFocus[2],
          Math.max(
            this.planet.nativeVoxelSize * 0.45,
            Math.hypot(
              this.camera.position.x - evaluated.pose.streamFocus[0],
              this.camera.position.y - evaluated.pose.streamFocus[1],
              this.camera.position.z - evaluated.pose.streamFocus[2],
            ),
          ),
        );

        await this.convergeOfflineGeometryAndShaders(
          frameIdx === resumeFrame,
          {
            focus: evaluated.pose.streamFocus,
            dist: evaluated.pose.streamDist,
            lodModeOverride: project.forceMaxVoxelDetail ? 0 : this.config.lodMode,
          },
          options.abortSignal,
        );
        const simMs = performance.now() - frameStartMs;

        if (zeroReadbackActive && encoder && g.VideoFrame) {
          // Backpressure check BEFORE GPU render so swapchain capture + VideoFrame happen in the same tick
          while (encoder.encodeQueueSize >= 16) {
            await new Promise((r) => setTimeout(r, 2));
          }

          const gpuT0 = performance.now();
          this.renderOfflineDirectFrameToCanvas(
            renderW,
            renderH,
            offlineQual.offlineAccumSamples,
            captureRTs[0],
            options.abortSignal,
          );
          const gpuRenderMs = performance.now() - gpuT0;

          const encT0 = performance.now();
          let sourceCanvas: HTMLCanvasElement = this.renderer.domElement;
          if (needsResample) {
            encodeCtx2D.fillStyle = '#040711';
            encodeCtx2D.fillRect(0, 0, activeEncodeW, activeEncodeH);
            encodeCtx2D.drawImage(this.renderer.domElement, 0, 0, activeEncodeW, activeEncodeH);
            sourceCanvas = encodeCanvas2D;
          }

          const emitScope = throttle.emitScope || !lastHistogram;
          if (emitScope) lastScopeMs = performance.now();

          let thumbDataUrl = '';
          let histogram: ReturnType<typeof computeRgbHistogram> | null = lastHistogram;
          if (thumbCtx && (emitScope || !histogram)) {
            thumbCtx.fillStyle = '#040711';
            thumbCtx.fillRect(0, 0, thumbCanvas.width, thumbCanvas.height);
            thumbCtx.drawImage(sourceCanvas, 0, 0, thumbCanvas.width, thumbCanvas.height);
            const thumbRgba = thumbCtx.getImageData(
              0,
              0,
              thumbCanvas.width,
              thumbCanvas.height,
            ).data;
            histogram = computeRgbHistogram(thumbRgba, 32, 4);
            lastHistogram = histogram;
            if (emitScope) {
              thumbDataUrl = thumbCanvas.toDataURL('image/jpeg', 0.72);
            }
          }
          if (!histogram) {
            histogram = {
              bins: 32,
              r: new Array<number>(32).fill(0),
              g: new Array<number>(32).fill(0),
              b: new Array<number>(32).fill(0),
              luma: new Array<number>(32).fill(0),
              meanLuma: 0,
              alphaMin: 255,
              clipHighPct: 0,
              clipLowPct: 0,
            };
            lastHistogram = histogram;
          }

          const timestampUs = Math.round((frameIdx * 1_000_000) / fps);
          const estFrameMs = performance.now() - frameStartMs;
          pendingChunkQueue.push({
            frameIdx,
            timestampUs,
            thumbDataUrl,
            renderMs: estFrameMs,
            meanLuma: histogram.meanLuma,
            alphaMin: histogram.alphaMin,
            histogram,
          });

          let vf: { close: () => void };
          try {
            vf = new g.VideoFrame(sourceCanvas, {
              timestamp: timestampUs,
              duration: frameDurUs,
            });
          } catch {
            srcCtx2D.drawImage(this.renderer.domElement, 0, 0, renderW, renderH);
            if (needsResample) {
              encodeCtx2D.drawImage(srcCanvas2D, 0, 0, activeEncodeW, activeEncodeH);
              vf = new g.VideoFrame(encodeCanvas2D, {
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            } else {
              vf = new g.VideoFrame(srcCanvas2D, {
                timestamp: timestampUs,
                duration: frameDurUs,
              });
            }
          }
          const forceKey =
            isCpBoundary ||
            frameIdx === startFrame ||
            (frameIdx - startFrame) % keyframeInterval === 0;
          encoder.encode(vf, { keyFrame: forceKey });
          vf.close();

          if (chunkSavePromises.length >= 24) {
            await Promise.all(chunkSavePromises);
            chunkSavePromises = [];
          }

          const completedInRange = frameIdx - startFrame + 1;
          if (jobRecord) {
            jobRecord.completedFrames = completedInRange;
            jobRecord.updatedAt = Date.now();
          }

          const nowMs = performance.now();
          const encodeMs = nowMs - encT0;
          const totalFrameMs = nowMs - frameStartMs;
          const elapsedSec = (nowMs - renderT0) / 1000;
          const processedThisRun = frameIdx - resumeFrame + 1;
          const etaSec =
            processedThisRun > 0 ? (elapsedSec / processedThisRun) * (endFrame - frameIdx) : 0;

          if (emitScope || isCpBoundary || nowMs - lastProgressEmitMs >= 80 || frameIdx === endFrame) {
            lastProgressEmitMs = nowMs;
            options.onProgress({
              jobId,
              frame: frameIdx,
              totalFrames: range.totalFrames,
              completedInRange,
              rangeTotal: totalRangeFrames,
              percent: Math.round((completedInRange / totalRangeFrames) * 1000) / 10,
              elapsedSec,
              etaSec,
              frameRenderMs: totalFrameMs,
              exportFps: elapsedSec > 0 ? Number((processedThisRun / elapsedSec).toFixed(1)) : undefined,
              simMs,
              gpuRenderMs,
              encodeMs,
              zeroReadbackActive: true,
              gpuTierLabel,
              actualWidth: activeEncodeW,
              actualHeight: activeEncodeH,
              encoderLabel,
              statusText: `GPU 零回读直通硬编 · 帧 ${frameIdx + 1}/${endFrame + 1} (${offlineQual.offlineAccumSamples}×SSAA)`,
              previewDataUrl: thumbDataUrl || undefined,
              histogram,
              meanLuma: histogram.meanLuma,
              alphaMin: histogram.alphaMin,
              checkpointSaved: isCpBoundary,
            });
          }
        } else if (usePipelinedReadback) {
          const slot = (frameIdx - startFrame) & 1;
          this.camera.clearViewOffset();
          this.renderer.setOutputRenderTarget(captureRTs[slot]);
          try {
            this.renderActiveScene();
          } finally {
            this.renderer.setOutputRenderTarget(null);
          }

          if (pendingRead) {
            const prevPixels = await pendingRead.readPromise;
            const prev = pendingRead;
            pendingRead = null;
            await processProjectFrame(
              prev.frameIdx,
              prev.isCpBoundary,
              prev.aspectMask,
              prev.frameStartMs,
              prev.simMs,
              prevPixels,
            );
          }

          pendingRead = {
            frameIdx,
            isCpBoundary,
            aspectMask: evaluated.pfx.aspectMask,
            frameStartMs,
            simMs,
            readPromise: this.readCaptureTargetToRgbaTopDown(
              captureRTs[slot],
              renderW,
              renderH,
              rgbaBufs[slot],
            ),
          };
        } else {
          await this.renderTargetAccumulatedRgbaTopDown(
            captureRTs[0],
            renderW,
            renderH,
            offlineQual.offlineAccumSamples,
            rgbaBufs[0],
            options.abortSignal,
          );
          await processProjectFrame(
            frameIdx,
            isCpBoundary,
            evaluated.pfx.aspectMask,
            frameStartMs,
            simMs,
            rgbaBufs[0],
          );
        }

        const nowYieldCheck = performance.now();
        if (shouldYieldOfflineFrame(lastYieldMs, nowYieldCheck, 24)) {
          lastYieldMs = nowYieldCheck;
          await new Promise((r) => setTimeout(r, 0));
        }
      }

      if (pendingRead) {
        const finalPixels = await pendingRead.readPromise;
        const finalPrev = pendingRead;
        pendingRead = null;
        await processProjectFrame(
          finalPrev.frameIdx,
          finalPrev.isCpBoundary,
          finalPrev.aspectMask,
          finalPrev.frameStartMs,
          finalPrev.simMs,
          finalPixels,
        );
      }
      if (pendingCpSavePromise) {
        await pendingCpSavePromise;
        pendingCpSavePromise = null;
      }

      if (encoder && !encoderClosed) {
        const elapsedSecFlush = (performance.now() - renderT0) / 1000;
        options.onProgress({
          jobId,
          frame: endFrame,
          totalFrames: range.totalFrames,
          completedInRange: totalRangeFrames,
          rangeTotal: totalRangeFrames,
          percent: 99.5,
          elapsedSec: elapsedSecFlush,
          etaSec: 0,
          exportFps: elapsedSecFlush > 0 ? Number((totalRangeFrames / elapsedSecFlush).toFixed(1)) : undefined,
          zeroReadbackActive,
          gpuTierLabel,
          actualWidth: activeEncodeW,
          actualHeight: activeEncodeH,
          encoderLabel,
          statusText: '正在刷新编码队列并封装视频容器...',
        });
        await encoder.flush();
        encoder.close();
        encoderClosed = true;
      }
      await Promise.all(chunkSavePromises);

      jobRecord = {
        ...jobRecord,
        status: 'completed',
        updatedAt: Date.now(),
        completedFrames: totalRangeFrames,
      };
      await saveRenderJobToDb(jobRecord);

      const assembled = await assembleDirectorJobBlob(jobRecord, this.planet.seedConfig.seed);
      return {
        status: 'completed',
        job: jobRecord,
        result: {
          ...assembled,
          elapsedMs: performance.now() - renderT0,
        },
      };
    } catch (err) {
      if (jobRecord) {
        jobRecord.status = 'error';
        jobRecord.updatedAt = Date.now();
        jobRecord.errorMessage = err instanceof Error ? err.message : String(err);
        await saveRenderJobToDb(jobRecord);
      }
      throw err;
    } finally {
      if (pendingRead) {
        try {
          await pendingRead.readPromise;
        } catch {
          // ignore
        }
        pendingRead = null;
      }
      if (pendingCpSavePromise) {
        try {
          await pendingCpSavePromise;
        } catch {
          // ignore
        }
        pendingCpSavePromise = null;
      }
      if (encoder && !encoderClosed) {
        try {
          encoder.close();
        } catch {
          // ignore
        }
      }
      this.activeOfflineOverrideMode = 'inherit';
      this.renderer.setOutputRenderTarget(null);
      this.renderer.setRenderTarget(null);
      captureRTs[0].dispose();
      captureRTs[1].dispose();

      this.camera.clearViewOffset();
      this.camera.position.copy(savedPos);
      this.camera.quaternion.copy(savedQuat);
      this.camera.up.copy(savedUp);
      this.camera.fov = savedFov;
      this.camera.near = savedNear;
      this.camera.far = savedFar;
      this.camera.aspect = savedAspect;
      this.camera.updateProjectionMatrix();

      this.config.renderQuality = savedQuality;
      this.config.sunAzimuthDeg = savedSunAzimuth;
      this.config.sunElevationDeg = savedSunElevation;
      this.config.atmosphere = savedAtmo;
      this.config.thermal = savedThermal;
      this.activeSolarIntensity = 1.0;
      this.solarIntensityNode.value = 1.0;
      if (this.sunLight) {
        this.sunLight.intensity = 3.25;
      }
      this.resetDirectorPostGradingUniforms();

      this.renderer.setPixelRatio(savedPixelRatio);
      this.renderer.setSize(savedCssW, savedCssH, false);
      this.applyShadowQualitySettings();
      this.syncRenderPipeline(false);

      this.updateSunDirection();
      this.simTimeSec = savedSimTime;
      this.simTimeNode.value = savedSimTime;

      if (prevHelpers) this.restoreEditorHelpersVisible(prevHelpers);

      this.isOfflineRendering = false;
      this.lastTime = performance.now();
      this.scheduleNextFrame();
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.phase !== 'playing') return;
    if (this.isDomViewportBlocked()) {
      this.keys.clear();
      return;
    }
    if (
      e.target instanceof Element &&
      e.target.closest('[data-ui-viewport-shield="true"]')
    ) {
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const code = e.code;
    this.keys.add(code);
    if (matchesSingleKeyEvent(code, this.config.keyBindings, 'jump') && !e.repeat) {
      if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
        if (this.config.locomotionMode === 'walk_jetpack') {
          this.jumpQueued = true;
        }
      } else if (this.config.cameraMode === 'landing' && this.landingStage === 'landed') {
        this.landingJumpQueued = true;
      }
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private pushGamepadDiagEvent(msg: string): void {
    const arr = this.gpDiag.recentEvents;
    if (arr.length >= 6) {
      arr.shift();
    }
    arr.push(msg);
  }

  public resetGamepadRuntimeDiagnostics(): void {
    const d = this.gpDiag;
    d.lastResetReason = 'none';
    d.pollCount = 0;
    d.resetCount = 0;
    d.disconnectBlipCount = 0;
    d.zeroDropCount = 0;
    d.dpadConflictCount = 0;
    d.slotSwitchCount = 0;
    d.tsStallMaxMs = 0;
    d.lastTimestampChangeMs = 0;
    d.steadyHoldStartMs = 0;
    d.steadyHoldMaxMs = 0;
    d.minSpeedDuringHold = 0;
    d.lastDropZeroAtMs = 0;
    d.lastStallEventMs = 0;
    d.recentEvents = [];
  }

  public getGamepadRuntimeDiagnostics(): GamepadRuntimeDiagnostics {
    const d = this.gpDiag;
    return {
      cameraMode: this.config.cameraMode,
      locomotionMode: this.config.locomotionMode ?? 'walk_jetpack',
      movementScheme: resolveGamepadMovementScheme(this.config.gamepadConfig?.movementScheme),
      phase: this.phase,
      blockedReason: d.blockedReason,
      lastResetReason: d.lastResetReason,
      pollCount: d.pollCount,
      resetCount: d.resetCount,
      disconnectBlipCount: d.disconnectBlipCount,
      zeroDropCount: d.zeroDropCount,
      dpadConflictCount: d.dpadConflictCount,
      slotSwitchCount: d.slotSwitchCount,
      gamepadId: d.gamepadId,
      gamepadIndex: d.lastConnectedIndex,
      connectedPadCount: d.connectedPadCount,
      mapping: d.mapping,
      lastTimestamp: d.lastTimestamp,
      tsStallMaxMs: d.tsStallMaxMs,
      axisIndices: { ...d.axisIndices },
      rawLeftX: d.rawLeftX,
      rawLeftY: d.rawLeftY,
      rawAxes: d.rawAxes.slice(0, 10),
      pressedButtonIndices: d.pressedButtonIndices.slice(0, 12),
      gamepadMoveX: this.gamepadMoveX,
      gamepadMoveY: this.gamepadMoveY,
      virtualMoveX: this.virtualMoveX,
      virtualMoveY: this.virtualMoveY,
      lastActiveMovePower: d.lastActiveMovePower,
      playerSpeed: d.lastPlayerSpeed,
      playerGrounded: this.playerGrounded,
      simDt: d.lastSimDt,
      steadyHoldMaxMs: d.steadyHoldMaxMs,
      minSpeedDuringHold: d.minSpeedDuringHold,
      recentEvents: d.recentEvents.slice(),
    };
  }

  public setGamepadUiInputBlocked(blocked: boolean): void {
    this.gamepadUiInputBlocked = blocked;
    if (blocked) {
      this.resetGamepadState('ui_focus');
    }
  }

  private resetGamepadState(reason = 'unknown'): void {
    const hadInput = Math.abs(this.gamepadMoveX) > 0.05 || Math.abs(this.gamepadMoveY) > 0.05;
    if (hadInput) {
      this.gpDiag.resetCount++;
      this.gpDiag.lastResetReason = reason;
      this.pushGamepadDiagEvent(`重置:${reason}`);
    }
    this.gpDiag.steadyHoldStartMs = 0;
    this.gamepadMoveX = 0;
    this.gamepadMoveY = 0;
    this.gamepadRawCanonX = 0;
    this.gamepadRawCanonY = 0;
    this.gamepadMoveActive = false;
    this.gamepadAscend = false;
    this.gamepadDescend = false;
    this.gamepadSprint = false;
    this.prevGamepadJumpDown = false;
    this.gamepadJumpHoldSec = 0;
    if (this.gamepadSculptHeld) {
      this.gamepadSculptHeld = false;
      this.isSculpting = false;
      this.planet.commitHistoryStroke();
    }
  }

  private pollGamepadInputs(dt: number): void {
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const d = this.gpDiag;
    d.lastSimDt = dt;
    d.lastPlayerSpeed = this.playerVel ? this.playerVel.length() : 0;

    if (this.phase !== 'playing') {
      d.blockedReason = 'not_playing';
      this.resetGamepadState('not_playing');
      return;
    }
    if (this.isDomViewportBlocked()) {
      d.blockedReason = 'dom_blocked';
      this.resetGamepadState('dom_blocked');
      return;
    }
    if (this.gamepadUiInputBlocked) {
      d.blockedReason = 'ui_focus';
      this.resetGamepadState('ui_focus');
      return;
    }
    d.blockedReason = 'none';
    d.pollCount++;

    const gCfg = resolveGamepadConfig(this.config.gamepadConfig);
    const snap = readPrimaryGamepadSnapshot(gCfg);
    if (!snap.connected) {
      if (d.wasConnected) {
        d.disconnectBlipCount++;
        this.pushGamepadDiagEvent('手柄断连闪烁');
      }
      d.wasConnected = false;
      d.connectedPadCount = 0;
      d.blockedReason = 'disconnected';
      this.resetGamepadState('disconnected');
      return;
    }

    if (d.wasConnected && d.lastConnectedIndex !== -1 && d.lastConnectedIndex !== snap.index) {
      d.slotSwitchCount++;
      this.pushGamepadDiagEvent(`槽位切换:${d.lastConnectedIndex}->${snap.index}`);
    }
    d.wasConnected = true;
    d.lastConnectedIndex = snap.index;
    d.gamepadId = snap.id;
    d.connectedPadCount = snap.connectedPadCount;
    d.mapping = snap.mapping;
    d.axisIndices = { ...snap.axisIndices };
    d.rawLeftX = snap.rawLeftStick.x;
    d.rawLeftY = snap.rawLeftStick.y;
    d.rawAxes = snap.rawAxes;
    d.pressedButtonIndices = snap.pressedButtonIndices;

    if (snap.timestamp !== d.lastTimestamp) {
      d.lastTimestamp = snap.timestamp;
      d.lastTimestampChangeMs = nowMs;
    } else if (d.lastTimestampChangeMs > 0 && snap.leftPower > 0.25) {
      const stallMs = Math.round(nowMs - d.lastTimestampChangeMs);
      if (stallMs > d.tsStallMaxMs) d.tsStallMaxMs = stallMs;
    }

    const dpadX = (snap.buttons.DRight ? 1 : 0) - (snap.buttons.DLeft ? 1 : 0);
    const dpadY = (snap.buttons.DUp ? 1 : 0) - (snap.buttons.DDown ? 1 : 0);
    if (
      snap.moveStick.power > 0.3 &&
      (dpadX !== 0 || dpadY !== 0) &&
      snap.moveStick.x * dpadX + snap.moveStick.y * dpadY < -0.2
    ) {
      d.dpadConflictCount++;
      this.pushGamepadDiagEvent(`DPad冲突(${dpadX},${dpadY})`);
    }
    const moveInput = combineMoveInputs(snap.moveStick.x, snap.moveStick.y, dpadX, dpadY);
    this.gamepadMoveX = moveInput.x;
    this.gamepadMoveY = moveInput.y;
    this.gamepadRawCanonX = snap.rawLeftStick.x + dpadX;
    this.gamepadRawCanonY = snap.rawLeftStick.y * (gCfg.invertMoveY ? 1 : -1) + dpadY;
    this.gamepadMoveActive = moveInput.active;

    // Detect transient 0-axis dropouts & steady-direction velocity stalls during real gameplay
    if (moveInput.power > 0.45) {
      d.lastActiveMovePower = moveInput.power;
      if (d.lastDropZeroAtMs > 0 && nowMs - d.lastDropZeroAtMs < 450) {
        d.zeroDropCount++;
        this.pushGamepadDiagEvent(`摇杆归零抖动(${Math.round(nowMs - d.lastDropZeroAtMs)}ms)`);
      }
      d.lastDropZeroAtMs = 0;

      const angle = Math.atan2(moveInput.y, moveInput.x);
      if (d.steadyHoldStartMs === 0) {
        d.steadyHoldStartMs = nowMs;
        d.steadyHoldAngleRad = angle;
        d.minSpeedDuringHold = d.lastPlayerSpeed;
      } else {
        let da = Math.abs(angle - d.steadyHoldAngleRad);
        if (da > Math.PI) da = Math.PI * 2 - da;
        if (da < 0.11) {
          const heldMs = Math.round(nowMs - d.steadyHoldStartMs);
          if (heldMs > d.steadyHoldMaxMs) d.steadyHoldMaxMs = heldMs;
          if (heldMs >= 200) {
            if (d.lastPlayerSpeed < d.minSpeedDuringHold) {
              d.minSpeedDuringHold = d.lastPlayerSpeed;
            }
            const expectedMin = this.getPlayerMetrics().walkSpeed * Math.max(0.05, this.config.fpsSpeedMult ?? 1) * moveInput.power * 0.15;
            if (d.lastPlayerSpeed < expectedMin && nowMs - d.lastStallEventMs > 1200) {
              d.lastStallEventMs = nowMs;
              this.pushGamepadDiagEvent(
                `直推低速:${d.lastPlayerSpeed.toFixed(2)}m/s P=${Math.round(moveInput.power * 100)}%`,
              );
            }
          }
        } else {
          d.steadyHoldStartMs = nowMs;
          d.steadyHoldAngleRad = angle;
          d.minSpeedDuringHold = d.lastPlayerSpeed;
        }
      }
    } else {
      if (d.prevMovePower > 0.45 && moveInput.power < 0.08) {
        d.lastDropZeroAtMs = nowMs;
      }
      d.steadyHoldStartMs = 0;
    }
    d.prevMovePower = moveInput.power;

    const isRoleHeld = (roleLabel: string, fallbackBtns: string[]): boolean => {
      const ids = findGamepadButtonIdsForRole(gCfg.buttonMap, roleLabel);
      const list = ids.length > 0 ? ids : fallbackBtns;
      return list.some((id) => Boolean(snap.buttons[id]));
    };

    const jumpDown = isRoleHeld('跳跃 / 确认', ['A']);
    if (jumpDown && !this.prevGamepadJumpDown) {
      this.gamepadJumpHoldSec = 0;
      if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
        if (this.config.locomotionMode === 'walk_jetpack') {
          this.jumpQueued = true;
        }
      } else if (this.config.cameraMode === 'landing' && this.landingStage === 'landed') {
        this.landingJumpQueued = true;
      }
    } else if (jumpDown) {
      this.gamepadJumpHoldSec += dt;
    } else {
      this.gamepadJumpHoldSec = 0;
    }
    this.prevGamepadJumpDown = jumpDown;

    // Tap A = clean jump; hold A (> 0.22s) or fly mode = continuous ascent.
    // Never bind RB to ascend because RB cycles tools.
    const isFlightMode =
      this.config.locomotionMode === 'vector_flight' ||
      this.config.locomotionMode === 'xyz_ortho' ||
      this.config.cameraMode === 'fps';
    this.gamepadAscend = jumpDown && (isFlightMode || this.gamepadJumpHoldSec > 0.22);
    this.gamepadDescend = isRoleHeld('下降 / 取消', ['B']);

    const rtSprint = isRoleHeld('高速推进 / 连发', ['RT']) || snap.rt > 0.45;
    this.gamepadSprint = Boolean(snap.buttons.LS || rtSprint);

    // Pure angular-velocity look rotation (strictly decoupled from mouse sensitivity & mouse invertY)
    const lookStep = computeStickLookAngularStep(
      snap.lookStick,
      gCfg.sensitivity,
      gCfg.invertY,
      dt,
    );
    if (lookStep.active) {
      this.applyCameraAngularRotation(lookStep.yawRightRad, lookStep.pitchUpRad);
    }
    if (moveInput.active) {
      // Keep smart-camera auto-heading suppressed while actively steering with a stick
      this.lastManualLookMs = Math.max(this.lastManualLookMs, performance.now() - 800);
    }

    // Zoom with triggers only in camera modes where RT isn't already acting as sprint boost
    // and never steal LT when LT is bound to open the radial operation wheel.
    const ltOpensRadial = findGamepadButtonIdsForRole(gCfg.buttonMap, '呼出环形轮盘').includes('LT');
    const allowTriggerZoom =
      this.config.cameraMode === 'orbit' ||
      this.config.cameraMode === 'detail' ||
      (this.config.cameraMode === 'landing' && this.landingStage === 'selecting');
    if (allowTriggerZoom) {
      if (!ltOpensRadial && snap.lt > 0.2 && snap.rt < 0.2) {
        this.applyZoomDelta(snap.lt * 8 * dt);
      } else if (snap.rt > 0.2 && (ltOpensRadial || snap.lt < 0.2)) {
        this.applyZoomDelta(-snap.rt * 8 * dt);
      }
    }

    // Primary sculpt/action button (default X) fires at current reticle or screen center
    const sculptDown = isRoleHeld('主工具雕刻', ['X']);
    if (sculptDown) {
      if (!this.gamepadSculptHeld) {
        this.gamepadSculptHeld = true;
        this.pointerActive = true;
        if (Math.abs(this.pointerNDC.x) > 0.99 || Math.abs(this.pointerNDC.y) > 0.99) {
          this.pointerNDC.set(0, 0);
        }
        this.isSculpting = true;
        this.brushCooldown = 0;
      }
    } else if (this.gamepadSculptHeld) {
      this.gamepadSculptHeld = false;
      this.isSculpting = false;
      this.planet.commitHistoryStroke();
    }
  }

  private handleWindowBlur = (): void => {
    this.keys.clear();
    this.isSculpting = false;
    this.planet.commitHistoryStroke();
    this.isDraggingOrbit = false;
    this.isPanningCamera = false;
    this.releaseTractorBeam();
  };

  private updatePointerNDC(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const lx = clientX - rect.left;
    const ly = clientY - rect.top;
    if (this.multiViewportPanes.length > 1) {
      const paneRects = computeMultiViewportPaneRects(
        this.multiViewportPanes,
        rect.width,
        rect.height,
      );
      const hitRect =
        paneRects.find(
          (r) => lx >= r.x && lx <= r.x + r.width && ly >= r.y && ly <= r.y + r.height,
        ) ?? paneRects[0];
      if (hitRect) {
        this.pointerHoverPaneId = hitRect.id;
        this.pointerNDC.x = ((lx - hitRect.x) / Math.max(1, hitRect.width)) * 2 - 1;
        this.pointerNDC.y = -((ly - hitRect.y) / Math.max(1, hitRect.height)) * 2 + 1;
        this.pointerActive = true;
        return;
      }
    }
    this.pointerHoverPaneId = null;
    this.pointerNDC.x = (lx / rect.width) * 2 - 1;
    this.pointerNDC.y = -(ly / rect.height) * 2 + 1;
    this.pointerActive = true;
  }

  private getPinchDistance(): number {
    if (this.activeTouches.size < 2) return 0;
    const pts = Array.from(this.activeTouches.values());
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  private applyZoomDelta(delta: number): void {
    const scale = this.getPlanetScale();
    const minBlockSpan = Math.max(1e-8 * scale, this.planet.nativeVoxelSize * 6);
    if (this.config.cameraMode === 'explorer') {
      const metrics = this.getPlayerMetrics();
      const factor = Math.exp(delta * 0.1);
      this.camDistance = clamp(
        this.camDistance * factor,
        metrics.minExplorerCamDist,
        metrics.maxExplorerCamDist,
      );
    } else if (this.config.cameraMode === 'firstPerson') {
      // Wheel pitch nudge or stride comfort in first-person
      this.firstPersonPitch = clamp(this.firstPersonPitch - delta * 0.04, -1.42, 1.48);
    } else if (this.config.cameraMode === 'orbit') {
      const cosP = Math.cos(this.orbitPitch);
      const focusId = this.config.lockedFrameBodyId ?? this.config.gravityFocusBodyId;
      const focusBody = focusId
        ? this.gravitySandbox.bodies.find((b) => b.id === focusId)
        : undefined;
      const floorR = focusBody
        ? focusBody.radius * 1.35
        : Math.max(
            this.planet.baseRadius * 0.85,
            this.planet.findSurfaceRadiusAlongRay(
              cosP * Math.cos(this.orbitYaw),
              Math.sin(this.orbitPitch),
              cosP * Math.sin(this.orbitYaw),
            ),
          );
      const minClearance = Math.min(3.5 * scale, minBlockSpan);
      const maxOrbitClearance = Math.max(260.0 * scale, this.planet.baseRadius * 145);
      const curClearance = Math.max(minClearance, this.orbitDistance - floorR);
      const nextClearance = clamp(
        curClearance * Math.exp(delta * 0.11),
        minClearance,
        maxOrbitClearance,
      );
      this.orbitDistance = floorR + nextClearance;
    } else if (this.config.cameraMode === 'detail') {
      // Keep detailTarget & detailNormal strictly locked at the inspected spot while zooming
      this.detailViewDist = computeDetailZoomViewDist(
        this.detailViewDist,
        delta,
        this.planet.baseRadius,
        this.planet.nativeVoxelSize,
      );
    } else if (this.config.cameraMode === 'landing') {
      if (this.landingStage === 'selecting') {
        this.landingOrbitDist = clamp(
          this.landingOrbitDist * Math.exp(delta * 0.11),
          this.planet.baseRadius * 1.32,
          120.0 * scale,
        );
      } else if (this.landingStage === 'landed') {
        this.fpsSpeed = clamp(
          this.fpsSpeed * Math.exp(-delta * 0.08),
          Math.max(1e-7 * scale, this.planet.nativeVoxelSize * 6),
          40.0 * scale,
        );
      }
    } else if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      const minPersp = Math.max(this.planet.nativeVoxelSize * 6, 1e-7 * scale);
      this.perspDist = clamp(
        this.perspDist * Math.exp(delta * 0.12),
        minPersp,
        130.0 * scale,
      );
    } else {
      const minFps = Math.min(
        0.1 * scale,
        Math.max(1e-8 * scale, this.planet.nativeVoxelSize * 8),
      );
      this.fpsSpeed = clamp(
        this.fpsSpeed * Math.exp(-delta * 0.1),
        minFps,
        180.0 * scale,
      );
    }
  }

  private getCameraZoomBounds(): { cur: number; min: number; max: number } {
    const scale = this.getPlanetScale();
    const minBlockSpan = Math.max(1e-8 * scale, this.planet.nativeVoxelSize * 6);
    if (this.config.cameraMode === 'explorer') {
      const metrics = this.getPlayerMetrics();
      return {
        cur: this.camDistance,
        min: Math.max(1e-12, metrics.minExplorerCamDist),
        max: Math.max(metrics.minExplorerCamDist * 1.1, metrics.maxExplorerCamDist),
      };
    }
    if (this.config.cameraMode === 'orbit') {
      const cosP = Math.cos(this.orbitPitch);
      const focusId = this.config.lockedFrameBodyId ?? this.config.gravityFocusBodyId;
      const focusBody = focusId
        ? this.gravitySandbox.bodies.find((b) => b.id === focusId)
        : undefined;
      const floorR = focusBody
        ? focusBody.radius * 1.35
        : Math.max(
            this.planet.baseRadius * 0.85,
            this.planet.findSurfaceRadiusAlongRay(
              cosP * Math.cos(this.orbitYaw),
              Math.sin(this.orbitPitch),
              cosP * Math.sin(this.orbitYaw),
            ),
          );
      const minClearance = Math.min(3.5 * scale, minBlockSpan);
      const maxOrbitClearance = Math.max(260.0 * scale, this.planet.baseRadius * 145);
      return {
        cur: Math.max(minClearance, this.orbitDistance - floorR),
        min: minClearance,
        max: Math.max(minClearance * 1.1, maxOrbitClearance),
      };
    }
    if (this.config.cameraMode === 'detail') {
      const minD = Math.max(this.planet.nativeVoxelSize * 0.45, 1e-8);
      return {
        cur: this.detailViewDist,
        min: minD,
        max: Math.max(minD * 1.1, this.planet.baseRadius * 6.0),
      };
    }
    if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      const minPersp = Math.max(this.planet.nativeVoxelSize * 6, 1e-7 * scale);
      return {
        cur: this.perspDist,
        min: minPersp,
        max: Math.max(minPersp * 1.1, 130.0 * scale),
      };
    }
    if (this.config.cameraMode === 'landing' && this.landingStage === 'selecting') {
      return {
        cur: this.landingOrbitDist,
        min: Math.max(0.1, this.planet.baseRadius * 1.32),
        max: Math.max(this.planet.baseRadius * 1.5, 120.0 * scale),
      };
    }
    // First-person / fps / landed fallback: map speed/altitude scale
    const minFps = Math.min(
      0.1 * scale,
      Math.max(1e-8 * scale, this.planet.nativeVoxelSize * 8),
    );
    return {
      cur: this.fpsSpeed,
      min: Math.max(1e-8, minFps),
      max: Math.max(minFps * 2, 180.0 * scale),
    };
  }

  /** Returns normalized camera zoom level: 0 = farthest planet vista, 1 = closest macro zoom. */
  public getCameraZoomNorm(): number {
    const b = this.getCameraZoomBounds();
    const lo = Math.max(1e-12, b.min);
    const hi = Math.max(lo * 1.05, b.max);
    const cur = clamp(b.cur, lo, hi);
    const ratio = Math.log(cur / hi) / Math.log(lo / hi);
    return clamp(Number.isFinite(ratio) ? ratio : 0.4, 0, 1);
  }

  /** Sets camera zoom logarithmically: 0 = farthest panorama, 1 = closest zoom-in. */
  public setCameraZoomNorm(norm: number): void {
    const n = clamp(norm, 0, 1);
    const scale = this.getPlanetScale();
    const minBlockSpan = Math.max(1e-8 * scale, this.planet.nativeVoxelSize * 6);
    const b = this.getCameraZoomBounds();
    const lo = Math.max(1e-12, b.min);
    const hi = Math.max(lo * 1.05, b.max);
    const targetVal = hi * Math.pow(lo / hi, n);

    if (this.config.cameraMode === 'explorer') {
      this.camDistance = targetVal;
    } else if (this.config.cameraMode === 'orbit') {
      const cosP = Math.cos(this.orbitPitch);
      const surfR = this.planet.findSurfaceRadiusAlongRay(
        cosP * Math.cos(this.orbitYaw),
        Math.sin(this.orbitPitch),
        cosP * Math.sin(this.orbitYaw),
      );
      const floorR = Math.max(this.planet.baseRadius * 0.85, surfR);
      const minClearance = Math.min(3.5 * scale, minBlockSpan);
      this.orbitDistance = floorR + Math.max(minClearance, targetVal);
    } else if (this.config.cameraMode === 'detail') {
      this.detailViewDist = targetVal;
    } else if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      this.perspDist = targetVal;
    } else if (this.config.cameraMode === 'landing' && this.landingStage === 'selecting') {
      this.landingOrbitDist = targetVal;
    } else {
      this.fpsSpeed = targetVal;
    }
    this.emitTelemetrySnapshot();
  }

  public nudgeCameraZoom(delta: number): void {
    this.applyZoomDelta(delta);
    this.emitTelemetrySnapshot();
  }

  private confirmLandingSite(hit: ReturnType<VoxelPlanet['raycastTerrain']>): void {
    if (!hit.hit) return;
    const scale = this.getPlanetScale();
    this.landingSite.set(hit.x, hit.y, hit.z);
    this.landingNormal.set(hit.nx, hit.ny, hit.nz).normalize();
    if (this.landingNormal.lengthSq() < 1e-4) {
      this.landingNormal.copy(this.landingSite).normalize();
    }

    const eyeHeight = Math.max(1.65 * scale, this.planet.nativeVoxelSize * 4);
    this.landingDescentStartPos.copy(this.camera.position);
    this.landingDescentEndPos
      .copy(this.landingSite)
      .addScaledVector(this.landingNormal, eyeHeight);

    // Derive horizontal forward vector aligned with orbital view toward landing site
    this._v1.copy(this.landingSite).sub(this.landingDescentStartPos);
    const dotN = this._v1.dot(this.landingNormal);
    this._v1.addScaledVector(this.landingNormal, -dotN);
    if (this._v1.lengthSq() < 1e-4) {
      this._v1.set(0, 0, -1);
      const d = this._v1.dot(this.landingNormal);
      this._v1.addScaledVector(this.landingNormal, -d);
    }
    this.landingFwd.copy(this._v1.normalize());
    this.landingUp.copy(this.landingNormal);
    this.landingDescentEndLook
      .copy(this.landingDescentEndPos)
      .addScaledVector(this.landingFwd, Math.max(8 * scale, this.planet.baseRadius * 0.4));
    this.landingDescentT = 0;
    this.landingStage = 'descending';
    this.isSculpting = false;
    this.isDraggingOrbit = false;
  }

  private syncOrbitTrackballFromAngles(): void {
    const cosO = Math.cos(this.orbitPitch);
    this.orbitDir.set(
      cosO * Math.cos(this.orbitYaw),
      Math.sin(this.orbitPitch),
      cosO * Math.sin(this.orbitYaw),
    ).normalize();
    const oBasis = stepSphericalTrackballBasis(
      [this.orbitDir.x, this.orbitDir.y, this.orbitDir.z],
      [0, 1, 0],
      0,
      0,
    );
    this.orbitDir.set(oBasis.radial[0], oBasis.radial[1], oBasis.radial[2]);
    this.orbitUpVec.set(oBasis.up[0], oBasis.up[1], oBasis.up[2]);

    const cosL = Math.cos(this.landingOrbitPitch);
    this.landingOrbitDir.set(
      cosL * Math.cos(this.landingOrbitYaw),
      Math.sin(this.landingOrbitPitch),
      cosL * Math.sin(this.landingOrbitYaw),
    ).normalize();
    const lBasis = stepSphericalTrackballBasis(
      [this.landingOrbitDir.x, this.landingOrbitDir.y, this.landingOrbitDir.z],
      [0, 1, 0],
      0,
      0,
    );
    this.landingOrbitDir.set(lBasis.radial[0], lBasis.radial[1], lBasis.radial[2]);
    this.landingOrbitUpVec.set(lBasis.up[0], lBasis.up[1], lBasis.up[2]);

    const cosP = Math.cos(this.perspPitch);
    this.perspDir.set(
      cosP * Math.cos(this.perspYaw),
      Math.sin(this.perspPitch),
      cosP * Math.sin(this.perspYaw),
    ).normalize();
    const pBasis = stepSphericalTrackballBasis(
      [this.perspDir.x, this.perspDir.y, this.perspDir.z],
      [0, 1, 0],
      0,
      0,
    );
    this.perspDir.set(pBasis.radial[0], pBasis.radial[1], pBasis.radial[2]);
    this.perspUpVec.set(pBasis.up[0], pBasis.up[1], pBasis.up[2]);

    const cosF = Math.cos(this.fpsPitch);
    this.fpsFwdVec.set(
      -Math.sin(this.fpsYaw) * cosF,
      Math.sin(this.fpsPitch),
      -Math.cos(this.fpsYaw) * cosF,
    ).normalize();
    const fBasis = stepFreeFlightBasis(
      [this.fpsFwdVec.x, this.fpsFwdVec.y, this.fpsFwdVec.z],
      [0, 1, 0],
      0,
      0,
    );
    this.fpsFwdVec.set(fBasis.forward[0], fBasis.forward[1], fBasis.forward[2]);
    this.fpsUpVec.set(fBasis.up[0], fBasis.up[1], fBasis.up[2]);
  }

  private syncOrbitAnglesFromTrackball(): void {
    this.orbitYaw = Math.atan2(this.orbitDir.z, this.orbitDir.x);
    this.orbitPitch = clamp(Math.asin(clamp(this.orbitDir.y, -0.95, 0.95)), -1.35, 1.35);
    this.orbitUpVec.set(0, 1, 0);

    this.landingOrbitYaw = Math.atan2(this.landingOrbitDir.z, this.landingOrbitDir.x);
    this.landingOrbitPitch = clamp(
      Math.asin(clamp(this.landingOrbitDir.y, -0.95, 0.95)),
      -1.35,
      1.35,
    );
    this.landingOrbitUpVec.set(0, 1, 0);

    this.perspYaw = Math.atan2(this.perspDir.z, this.perspDir.x);
    this.perspPitch = clamp(Math.asin(clamp(this.perspDir.y, -0.98, 0.98)), -1.42, 1.42);
    this.perspUpVec.set(0, 1, 0);

    this.fpsYaw = Math.atan2(-this.fpsFwdVec.x, -this.fpsFwdVec.z);
    this.fpsPitch = clamp(Math.asin(clamp(this.fpsFwdVec.y, -0.99, 0.99)), -1.48, 1.48);
    this.fpsUpVec.set(0, 1, 0);
  }

  public togglePointerLock(): boolean {
    const dom = this.renderer?.domElement;
    if (!dom) return false;
    if (document.pointerLockElement === dom) {
      document.exitPointerLock?.();
      return false;
    }
    try {
      const ret = dom.requestPointerLock?.() as unknown as Promise<void> | undefined;
      if (ret && typeof ret.catch === 'function') {
        ret.catch(() => {
          this.isPointerLocked = false;
        });
      }
      return true;
    } catch {
      return false;
    }
  }

  public snapCameraToAxis(axis: CardinalAxisId): void {
    const view = getCardinalAxisViewBasis(axis);
    this.lastManualLookMs = performance.now();
    this.orbitYaw = view.yawRad;
    this.orbitPitch = view.pitchRad;
    this.orbitDir.set(view.radialDir[0], view.radialDir[1], view.radialDir[2]);
    this.orbitUpVec.set(view.upVec[0], view.upVec[1], view.upVec[2]);
    this.perspYaw = view.yawRad;
    this.perspPitch = view.pitchRad;
    this.perspDir.set(view.radialDir[0], view.radialDir[1], view.radialDir[2]);
    this.perspUpVec.set(view.upVec[0], view.upVec[1], view.upVec[2]);
    this.landingOrbitYaw = view.yawRad;
    this.landingOrbitPitch = view.pitchRad;
    this.landingOrbitDir.set(view.radialDir[0], view.radialDir[1], view.radialDir[2]);
    this.landingOrbitUpVec.set(view.upVec[0], view.upVec[1], view.upVec[2]);

    if (
      this.config.cameraMode !== 'orbit' &&
      this.config.cameraMode !== 'perspective' &&
      this.config.cameraMode !== 'compoundEye'
    ) {
      this.updateConfig({ cameraMode: 'perspective' });
      this.perspDir.set(view.radialDir[0], view.radialDir[1], view.radialDir[2]);
      this.perspUpVec.set(view.upVec[0], view.upVec[1], view.upVec[2]);
      this.perspYaw = view.yawRad;
      this.perspPitch = view.pitchRad;
    }

    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public levelCameraHorizon(): void {
    this.lastManualLookMs = performance.now();
    this.camPitch = 0.24;
    this.firstPersonPitch = 0.0;
    this.landingPitch = 0.0;
    this.fpsPitch = 0.0;
    this.orbitPitch = clamp(this.orbitPitch, -1.25, 1.25);
    this.perspPitch = clamp(this.perspPitch, -1.25, 1.25);
    this.landingOrbitPitch = clamp(this.landingOrbitPitch, -1.25, 1.25);
    this.orbitUpVec.set(0, 1, 0);
    this.perspUpVec.set(0, 1, 0);
    this.landingOrbitUpVec.set(0, 1, 0);
    this.fpsUpVec.set(0, 1, 0);
    const cosF = Math.cos(this.fpsPitch);
    this.fpsFwdVec
      .set(-Math.sin(this.fpsYaw) * cosF, Math.sin(this.fpsPitch), -Math.cos(this.fpsYaw) * cosF)
      .normalize();
    if (this.config.orbitCameraUnlocked) {
      const oLen = this.orbitDir.length();
      if (oLen > 1e-4) this.orbitDir.divideScalar(oLen);
      const oBasis = stepSphericalTrackballBasis(
        [this.orbitDir.x, this.orbitDir.y, this.orbitDir.z],
        [0, 1, 0],
        0,
        0,
      );
      this.orbitDir.set(oBasis.radial[0], oBasis.radial[1], oBasis.radial[2]);
      this.orbitUpVec.set(oBasis.up[0], oBasis.up[1], oBasis.up[2]);
    }
    this.orbitPanOffset.set(0, 0, 0);
    if (this.hasWorld && this.renderer) {
      this.emitTelemetrySnapshot();
    }
  }

  public resetCameraPan(): void {
    this.orbitPanOffset.set(0, 0, 0);
    if (this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye') {
      this.perspTarget.set(0, 0, 0);
    }
  }

  /**
   * Canonical right-handed camera rotation entry point used by BOTH mouse/touch drag
   * and gamepad right-stick angular velocity.
   *   yawRightRad > 0: ALWAYS turns view RIGHT (clockwise looking down from +up)
   *   pitchUpRad  > 0: ALWAYS tilts view UP (toward +up sky)
   */
  public applyCameraAngularRotation(yawRightRad: number, pitchUpRad: number): void {
    if (this.phase !== 'playing') return;
    if (Math.abs(yawRightRad) < 1e-6 && Math.abs(pitchUpRad) < 1e-6) return;
    this.lastManualLookMs = performance.now();
    const unlocked = Boolean(this.config.orbitCameraUnlocked);

    if (this.config.cameraMode === 'explorer') {
      const minPitch = unlocked
        ? -1.48
        : this.config.locomotionMode === 'walk_jetpack'
          ? -0.45
          : -1.28;
      const maxPitch = unlocked ? 1.5 : 1.32;
      const next = applySurfaceLookRotation(
        [this.playerUp.x, this.playerUp.y, this.playerUp.z],
        [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
        this.camPitch,
        yawRightRad,
        pitchUpRad,
        minPitch,
        maxPitch,
        true,
      );
      this.explorerCamFwd.set(next.forward[0], next.forward[1], next.forward[2]);
      this.camPitch = next.pitchRad;
    } else if (this.config.cameraMode === 'firstPerson') {
      const next = applySurfaceLookRotation(
        [this.playerUp.x, this.playerUp.y, this.playerUp.z],
        [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
        this.firstPersonPitch,
        yawRightRad,
        pitchUpRad,
        unlocked ? -1.54 : -1.42,
        unlocked ? 1.54 : 1.48,
        false,
      );
      this.explorerCamFwd.set(next.forward[0], next.forward[1], next.forward[2]);
      this.firstPersonPitch = next.pitchRad;
    } else if (this.config.cameraMode === 'orbit') {
      const next = applyTurntableOrbitRotation(
        unlocked,
        [this.orbitDir.x, this.orbitDir.y, this.orbitDir.z],
        [this.orbitUpVec.x, this.orbitUpVec.y, this.orbitUpVec.z],
        this.orbitYaw,
        this.orbitPitch,
        yawRightRad,
        pitchUpRad,
        -1.35,
        1.35,
      );
      this.orbitDir.set(next.radial[0], next.radial[1], next.radial[2]);
      this.orbitUpVec.set(next.up[0], next.up[1], next.up[2]);
      this.orbitYaw = next.yawRad;
      this.orbitPitch = next.pitchRad;
    } else if (this.config.cameraMode === 'detail') {
      const next = applySurfaceLookRotation(
        [this.detailNormal.x, this.detailNormal.y, this.detailNormal.z],
        [this.detailBasisFwd.x, this.detailBasisFwd.y, this.detailBasisFwd.z],
        this.detailPitch,
        yawRightRad,
        pitchUpRad,
        0.1,
        1.46,
        true,
      );
      this.detailBasisFwd.set(next.forward[0], next.forward[1], next.forward[2]);
      this.detailPitch = next.pitchRad;
    } else if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      const next = applyTurntableOrbitRotation(
        unlocked,
        [this.perspDir.x, this.perspDir.y, this.perspDir.z],
        [this.perspUpVec.x, this.perspUpVec.y, this.perspUpVec.z],
        this.perspYaw,
        this.perspPitch,
        yawRightRad,
        pitchUpRad,
        -1.42,
        1.42,
      );
      this.perspDir.set(next.radial[0], next.radial[1], next.radial[2]);
      this.perspUpVec.set(next.up[0], next.up[1], next.up[2]);
      this.perspYaw = next.yawRad;
      this.perspPitch = next.pitchRad;
    } else if (this.config.cameraMode === 'landing') {
      if (this.landingStage === 'selecting') {
        const next = applyTurntableOrbitRotation(
          unlocked,
          [this.landingOrbitDir.x, this.landingOrbitDir.y, this.landingOrbitDir.z],
          [this.landingOrbitUpVec.x, this.landingOrbitUpVec.y, this.landingOrbitUpVec.z],
          this.landingOrbitYaw,
          this.landingOrbitPitch,
          yawRightRad,
          pitchUpRad,
          -1.35,
          1.35,
        );
        this.landingOrbitDir.set(next.radial[0], next.radial[1], next.radial[2]);
        this.landingOrbitUpVec.set(next.up[0], next.up[1], next.up[2]);
        this.landingOrbitYaw = next.yawRad;
        this.landingOrbitPitch = next.pitchRad;
      } else if (this.landingStage === 'landed') {
        const lim = unlocked ? 1.52 : 1.36;
        const next = applySurfaceLookRotation(
          [this.landingUp.x, this.landingUp.y, this.landingUp.z],
          [this.landingFwd.x, this.landingFwd.y, this.landingFwd.z],
          this.landingPitch,
          yawRightRad,
          pitchUpRad,
          -lim,
          lim,
          false,
        );
        this.landingFwd.set(next.forward[0], next.forward[1], next.forward[2]);
        this.landingPitch = next.pitchRad;
      }
    } else if (this.config.cameraMode === 'fps') {
      const next = applyFreeFlightLookRotation(
        unlocked,
        [this.fpsFwdVec.x, this.fpsFwdVec.y, this.fpsFwdVec.z],
        [this.fpsUpVec.x, this.fpsUpVec.y, this.fpsUpVec.z],
        this.fpsYaw,
        this.fpsPitch,
        yawRightRad,
        pitchUpRad,
        1.48,
      );
      this.fpsFwdVec.set(next.forward[0], next.forward[1], next.forward[2]);
      this.fpsUpVec.set(next.up[0], next.up[1], next.up[2]);
      this.fpsYaw = next.yawRad;
      this.fpsPitch = next.pitchRad;
    }
  }

  public nudgeCameraLook(dxPx: number, dyPx: number): void {
    if (this.phase !== 'playing') return;
    if (Math.abs(dxPx) < 1e-5 && Math.abs(dyPx) < 1e-5) return;
    const effMouse = resolveMouseConfig({
      ...(this.config.mouseConfig ?? DEFAULT_MOUSE_CONFIG),
      sensitivity: this.config.mouseConfig?.sensitivity ?? this.config.mouseSensitivity ?? 1.0,
    });
    const ang = computePointerLookAngularStep(
      dxPx,
      dyPx,
      effMouse.sensitivity,
      effMouse.invertY,
    );
    this.applyCameraAngularRotation(ang.yawRightRad, ang.pitchUpRad);
  }

  public nudgeCameraPan(dxPx: number, dyPx: number): void {
    if (this.phase !== 'playing' || !this.camera) return;
    if (Math.abs(dxPx) < 1e-5 && Math.abs(dyPx) < 1e-5) return;
    const scale = this.getPlanetScale();
    if (this.config.cameraMode === 'perspective' || this.config.cameraMode === 'compoundEye') {
      const panSpeed = this.perspDist * 0.0018;
      this.camera.getWorldDirection(this._v1);
      this._v2.crossVectors(this._v1, this.camera.up).normalize();
      this._v3.crossVectors(this._v2, this._v1).normalize();
      this.perspTarget.addScaledVector(this._v2, -dxPx * panSpeed);
      this.perspTarget.addScaledVector(this._v3, dyPx * panSpeed);
      return;
    }
    if (this.config.cameraMode === 'detail') {
      const panSpeed = Math.max(1e-4 * scale, this.detailViewDist * 0.0022);
      this.camera.getWorldDirection(this._v1);
      this._v2.crossVectors(this._v1, this.camera.up).normalize();
      this._v3.crossVectors(this._v2, this._v1).normalize();
      this.detailTarget.addScaledVector(this._v2, -dxPx * panSpeed);
      this.detailTarget.addScaledVector(this._v3, dyPx * panSpeed);
      const len = this.detailTarget.length();
      if (len > 1e-4) {
        this.detailNormal.copy(this.detailTarget).divideScalar(len);
        const surfR = Math.max(
          this.planet.baseRadius * 0.5,
          this.planet.findSurfaceRadiusAlongRay(
            this.detailNormal.x,
            this.detailNormal.y,
            this.detailNormal.z,
          ),
        );
        this.detailTarget.copy(this.detailNormal).multiplyScalar(surfR);
      }
      return;
    }
    if (this.config.cameraMode === 'fps') {
      const panSpeed = Math.max(0.18 * scale, this.planet.baseRadius * 0.0025);
      this.camera.getWorldDirection(this._v1);
      this._v2.crossVectors(this._v1, this.camera.up).normalize();
      this._v3.crossVectors(this._v2, this._v1).normalize();
      this.fpsPos.addScaledVector(this._v2, -dxPx * panSpeed);
      this.fpsPos.addScaledVector(this._v3, dyPx * panSpeed);
      return;
    }
    if (
      this.config.cameraMode === 'orbit' ||
      (this.config.cameraMode === 'landing' && this.landingStage === 'selecting')
    ) {
      const dist =
        this.config.cameraMode === 'landing'
          ? Math.max(this.planet.baseRadius, this.landingOrbitDist)
          : Math.max(this.planet.baseRadius * 0.5, this.orbitDistance);
      const panSpeed = dist * 0.0018;
      this.camera.getWorldDirection(this._v1);
      this._v2.crossVectors(this._v1, this.camera.up);
      if (this._v2.lengthSq() < 1e-6) this._v2.set(1, 0, 0);
      else this._v2.normalize();
      this._v3.crossVectors(this._v2, this._v1).normalize();
      this.orbitPanOffset.addScaledVector(this._v2, -dxPx * panSpeed);
      this.orbitPanOffset.addScaledVector(this._v3, dyPx * panSpeed);
      const maxPan = Math.max(1, this.planet.baseRadius * 4.0);
      if (this.orbitPanOffset.length() > maxPan) {
        this.orbitPanOffset.setLength(maxPan);
      }
      return;
    }
    if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
      const up = this._v4.copy(this.playerUp);
      if (up.lengthSq() < 1e-6) up.set(0, 1, 0);
      else up.normalize();
      this.camera.getWorldDirection(this._v1);
      const right = this._v2.crossVectors(this._v1, up);
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
      else right.normalize();
      // Tangent-plane forward = up × right
      const fwd = this._v3.crossVectors(up, right).normalize();
      const baseDist =
        this.config.cameraMode === 'explorer'
          ? Math.max(this.camDistance, 2.5 * scale)
          : Math.max(this.planet.baseRadius * 0.14, 2.5 * scale);
      const panSpeed = baseDist * 0.0032;
      this.playerPos.addScaledVector(right, -dxPx * panSpeed);
      this.playerPos.addScaledVector(fwd, dyPx * panSpeed);
      const rLen = this.playerPos.length();
      if (rLen > 1e-4) {
        this.playerUp.copy(this.playerPos).divideScalar(rLen);
        const surfR = this.planet.findSurfaceRadiusAlongRay(
          this.playerUp.x,
          this.playerUp.y,
          this.playerUp.z,
        );
        const minR = surfR + this.getPlayerMetrics().footRadius;
        if (rLen < minR) {
          this.playerPos.copy(this.playerUp).multiplyScalar(minR);
        }
      }
      this.explorerCamAnchor.copy(this.playerPos);
      return;
    }
    if (this.config.cameraMode === 'landing' && this.landingStage === 'landed') {
      const up = this._v4.copy(this.landingUp);
      if (up.lengthSq() < 1e-6) up.set(0, 1, 0);
      else up.normalize();
      this.camera.getWorldDirection(this._v1);
      const right = this._v2.crossVectors(this._v1, up);
      if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
      else right.normalize();
      const fwd = this._v3.crossVectors(up, right).normalize();
      const panSpeed = Math.max(this.planet.baseRadius * 0.002, 0.05 * scale);
      this.landingPos.addScaledVector(right, -dxPx * panSpeed);
      this.landingPos.addScaledVector(fwd, dyPx * panSpeed);
      const rLen = this.landingPos.length();
      if (rLen > 1e-4) {
        this.landingUp.copy(this.landingPos).divideScalar(rLen);
        const surfR = this.planet.findSurfaceRadiusAlongRay(
          this.landingUp.x,
          this.landingUp.y,
          this.landingUp.z,
        );
        const minR = surfR + 1.2 * scale;
        if (rLen < minR) {
          this.landingPos.copy(this.landingUp).multiplyScalar(minR);
        }
      }
    }
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    const blockedUi = this.isDomViewportBlocked();
    if (shouldBlockViewportStartOrWheel(this.isCanvasInputTarget(e.target), blockedUi)) {
      if (blockedUi) {
        this.cancelActiveViewportInteractions();
      }
      return;
    }
    if (this.isPointerLocked) {
      this.pointerNDC.set(0, 0);
      this.pointerActive = true;
      this.pointerDownPaneId = null;
    } else {
      this.updatePointerNDC(e.clientX, e.clientY);
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.pointerDownPaneId = this.multiViewportPanes.length > 1 ? this.pointerHoverPaneId : null;
    }

    if (this.cosmosPlacement) {
      if (e.button === 2) {
        this.cancelCosmosSnapshotDrag();
        return;
      }
      const p = this.cosmosPlacement;
      const hit = this.intersectEclipticPlane(e.clientX, e.clientY, p.planeY);
      if (p.phase === 'place' && hit) {
        const dist = Math.hypot(hit.x - p.x, hit.z - p.z);
        if (dist >= p.radius * 0.95 && dist <= p.radius * 2.05) {
          p.isResizingEdge = true;
          p.edgeDragStartDist = Math.max(0.2, dist);
          p.edgeDragStartRadius = p.radius;
          return;
        }
        p.pointerDownX = e.clientX;
        p.pointerDownY = e.clientY;
        this.confirmCosmosSnapshotPlacement();
        return;
      }
      if (p.phase === 'velocity') {
        this.commitCosmosSnapshotLaunch();
        return;
      }
      return;
    }

    const ptrRole = resolvePointerInteractionRole(this.config.pointerMode);
    if (ptrRole === 'ui') {
      return;
    }

    if (this.multiViewportPanes.length > 1 && this.pointerDownPaneId) {
      const targetPane = this.multiViewportPanes.find((p) => p.id === this.pointerDownPaneId);
      if (targetPane && targetPane.viewPreset !== 'active') {
        this.activeViewportPaneId = targetPane.id;
        if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
          e.preventDefault();
          this.isPanningCamera = true;
        } else {
          this.isDraggingOrbit = true;
        }
        return;
      }
    }

    if (ptrRole === 'camera') {
      if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
        e.preventDefault();
        this.isPanningCamera = true;
      } else {
        this.isDraggingOrbit = true;
      }
      return;
    }

    if (ptrRole === 'debug' && (e.button === 0 || e.pointerType === 'touch')) {
      const probeHit = this.raycastFromPointer(false);
      if (probeHit.hit) {
        this.lastHoveredWorldPos = [probeHit.x, probeHit.y, probeHit.z];
        this.lastProbe = this.planet.probeVoxelCell(probeHit.x, probeHit.y, probeHit.z);
        this.lastHoveredAttitude = this.sampleAttitudeAt(probeHit.x, probeHit.y, probeHit.z);
        this.telemetryTimer = 1;
        this.emitTelemetrySnapshot();
      }
      return;
    }

    const bhv = this.getActiveToolAttrs().behavior;
    const isTractorTool = bhv === 'tractorBeam';
    const isBodyManipTool = bhv === 'manipulateBody';
    const isGravityTool = this.isGravityLaunchBehavior(bhv);
    const isSingleShotSurveyTool =
      bhv === 'surveyPin' ||
      bhv === 'surveyTransect' ||
      bhv === 'surveyBorehole' ||
      bhv === 'surveyClinometer';
    const isFpsCharacterMode =
      this.config.cameraMode === 'firstPerson' ||
      this.config.cameraMode === 'fps' ||
      (this.config.cameraMode === 'landing' && this.landingStage === 'landed');

    const canSmartClickDragLook =
      !isGravityTool &&
      (isFpsCharacterMode || bhv === 'probe' || isSingleShotSurveyTool) &&
      (this.config.smartCameraEnabled ?? true);

    if (e.pointerType === 'touch') {
      this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (this.activeTouches.size >= 2) {
        this.isSculpting = false;
        this.pendingLmbLook = null;
        this.planet.commitHistoryStroke();
        this.isDraggingOrbit = false;
        this.isPanningCamera = false;
        this.releaseTractorBeam();
        this.prevPinchDist = this.getPinchDistance();
        return;
      }
      if (this.config.cameraMode === 'landing' && this.landingStage === 'selecting') {
        const hit = this.raycastFromPointer(true);
        if (hit.hit) {
          this.confirmLandingSite(hit);
        } else {
          this.isDraggingOrbit = true;
        }
        return;
      }
      if (this.touchEnabled && this.touchActionMode === 'look') {
        this.isDraggingOrbit = true;
        return;
      }
      if (isTractorTool) {
        if (this.beginTractorBeamDrag()) {
          this.lastToolActionAt = performance.now();
          this.syncToolActiveDomFlag();
          return;
        }
        this.isDraggingOrbit = true;
        this.syncToolActiveDomFlag();
        return;
      }
      if (canSmartClickDragLook) {
        this.pendingLmbLook = {
          startX: e.clientX,
          startY: e.clientY,
          isTouch: true,
          isSingleShotSurvey: isSingleShotSurveyTool || bhv === 'probe',
          decided: false,
        };
        this.syncToolActiveDomFlag();
        return;
      }
      if (isGravityTool) {
        if (this.performGravityToolLaunch(bhv)) {
          this.lastToolActionAt = performance.now();
          return;
        }
      }
      const hit = this.raycastFromPointer(true);
      if (hit.hit) {
        this.isSculpting = !isSingleShotSurveyTool;
        this.lastToolActionAt = performance.now();
        this.brushCooldown = 0;
        const label = resolveToolDefinition(this.config.tool).name || bhv;
        if (!isSingleShotSurveyTool) {
          this.planet.beginHistoryStroke(label);
        }
        this.performBrushAction(hit);
        if (isSingleShotSurveyTool || !this.isSculpting) {
          this.planet.commitHistoryStroke();
        }
        this.syncToolActiveDomFlag();
        this.telemetryTimer = 1;
      } else {
        this.isDraggingOrbit = true;
        this.syncToolActiveDomFlag();
      }
      return;
    }

    if (isBodyManipTool && (e.button === 0 || e.pointerType === 'touch')) {
      if (this.beginGravityBodyManipulation(e.shiftKey)) {
        this.lastToolActionAt = performance.now();
        this.syncToolActiveDomFlag();
        return;
      }
      this.isDraggingOrbit = true;
      return;
    }

    if (e.button === 1 || (e.button === 0 && e.shiftKey)) {
      e.preventDefault();
      this.isPanningCamera = true;
      return;
    }

    if (e.button === 2 || e.altKey) {
      this.isDraggingOrbit = true;
      return;
    }

    if (e.button === 0) {
      if (this.config.cameraMode === 'landing' && this.landingStage === 'selecting') {
        const hit = this.raycastFromPointer(true);
        if (hit.hit) {
          this.confirmLandingSite(hit);
        } else {
          this.isDraggingOrbit = true;
        }
        return;
      }
      if (this.config.cameraMode === 'detail' && e.shiftKey) {
        const hit = this.raycastFromPointer(true);
        if (hit.hit) {
          this.detailTarget.set(hit.x, hit.y, hit.z);
          this.detailNormal.set(hit.nx, hit.ny, hit.nz).normalize();
          return;
        }
      }
      if (isTractorTool) {
        if (this.beginTractorBeamDrag()) {
          this.lastToolActionAt = performance.now();
          this.syncToolActiveDomFlag();
          return;
        }
        this.isDraggingOrbit = true;
        return;
      }
      if (!this.isPointerLocked && canSmartClickDragLook) {
        this.pendingLmbLook = {
          startX: e.clientX,
          startY: e.clientY,
          isTouch: false,
          isSingleShotSurvey: isSingleShotSurveyTool || bhv === 'probe',
          decided: false,
        };
        this.syncToolActiveDomFlag();
        return;
      }
      if (isGravityTool) {
        if (this.performGravityToolLaunch(bhv)) {
          this.lastToolActionAt = performance.now();
          return;
        }
        this.isDraggingOrbit = true;
        return;
      }
      const hit = this.raycastFromPointer(true);
      if (hit.hit) {
        this.isSculpting = !isSingleShotSurveyTool;
        this.lastToolActionAt = performance.now();
        this.brushCooldown = 0;
        const label = resolveToolDefinition(this.config.tool).name || bhv;
        if (!isSingleShotSurveyTool) {
          this.planet.beginHistoryStroke(label);
        }
        this.performBrushAction(hit);
        if (isSingleShotSurveyTool || !this.isSculpting) {
          this.planet.commitHistoryStroke();
        }
        this.syncToolActiveDomFlag();
        this.telemetryTimer = 1;
      } else {
        this.isDraggingOrbit = true;
      }
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (this.phase !== 'playing') return;
    const blockedUi = this.isDomViewportBlocked();
    if (blockedUi) {
      this.cancelActiveViewportInteractions();
      return;
    }
    const hasActiveCanvasDrag =
      this.isDraggingOrbit ||
      this.isSculpting ||
      this.isPanningCamera ||
      this.isTractorDragging ||
      this.gravityManipState !== null ||
      this.cosmosPlacement !== null ||
      this.pendingLmbLook !== null ||
      this.activeTouches.size > 0 ||
      this.isPointerLocked;
    if (
      shouldBlockViewportMove(
        this.isCanvasInputTarget(e.target),
        blockedUi,
        hasActiveCanvasDrag,
      )
    ) {
      this.pointerActive = false;
      if (this.brushPreview) {
        this.brushPreview.visible = false;
      }
      return;
    }
    if (this.cosmosPlacement) {
      this.updateCosmosSnapshotDrag(e.clientX, e.clientY);
      return;
    }
    if (this.isPointerLocked) {
      this.pointerNDC.set(0, 0);
      this.pointerActive = true;
      this.nudgeCameraLook(e.movementX || 0, e.movementY || 0);
      return;
    }

    if (e.pointerType === 'touch') {
      if (this.activeTouches.has(e.pointerId)) {
        this.activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }
      if (this.activeTouches.size >= 2) {
        const dist = this.getPinchDistance();
        if (this.prevPinchDist > 0 && dist > 0) {
          this.applyZoomDelta((this.prevPinchDist - dist) * 0.08);
        }
        this.prevPinchDist = dist;
        return;
      }
    }

    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;

    this.updatePointerNDC(e.clientX, e.clientY);

    if (this.gravityManipState) {
      this.updateGravityBodyManipulation(e.shiftKey);
      return;
    }

    if (this.pendingLmbLook && !this.pendingLmbLook.decided) {
      const moved = Math.hypot(
        e.clientX - this.pendingLmbLook.startX,
        e.clientY - this.pendingLmbLook.startY,
      );
      if (moved >= 5) {
        this.pendingLmbLook.decided = true;
        this.isDraggingOrbit = true;
      } else {
        return;
      }
    }

    if (this.isPanningCamera) {
      if (this.multiViewportPanes.length > 1 && this.pointerDownPaneId) {
        const panPane = this.multiViewportPanes.find((p) => p.id === this.pointerDownPaneId);
        if (panPane && panPane.viewPreset !== 'active') {
          this.nudgeSubPanePan(panPane.id, dx, dy);
          return;
        }
      }
      this.nudgeCameraPan(dx, dy);
      return;
    }

    if (this.isDraggingOrbit) {
      if (this.multiViewportPanes.length > 1 && this.pointerDownPaneId) {
        const dragPane = this.multiViewportPanes.find((p) => p.id === this.pointerDownPaneId);
        if (dragPane && dragPane.viewPreset !== 'active') {
          const sens = clamp(this.config.mouseSensitivity ?? 1.0, 0.15, 4.0);
          const cur = this.multiViewportAngleOverrides.get(dragPane.id) ?? {
            yawDeg: dragPane.yawOffsetDeg ?? 0,
            pitchDeg: dragPane.pitchOffsetDeg ?? 0,
          };
          const nextYaw = clampPaneYawDeg(cur.yawDeg - dx * 0.35 * sens);
          const nextPitch = clampPanePitchDeg(cur.pitchDeg + dy * 0.35 * sens);
          this.multiViewportAngleOverrides.set(dragPane.id, {
            yawDeg: nextYaw,
            pitchDeg: nextPitch,
          });
          return;
        }
      }
      this.nudgeCameraLook(dx, dy);
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') {
      this.activeTouches.delete(e.pointerId);
      if (this.activeTouches.size < 2) {
        this.prevPinchDist = 0;
      }
    }

    const pendingTap = this.pendingLmbLook;
    this.pendingLmbLook = null;
    if (pendingTap && !pendingTap.decided) {
      const hit = this.raycastFromPointer(true);
      if (hit.hit) {
        const bhv = this.getActiveToolAttrs().behavior;
        const label = resolveToolDefinition(this.config.tool).name || bhv;
        if (!pendingTap.isSingleShotSurvey) {
          this.planet.beginHistoryStroke(label);
        }
        this.performBrushAction(hit);
        if (!pendingTap.isSingleShotSurvey) {
          this.planet.commitHistoryStroke();
        }
        this.telemetryTimer = 1;
      }
    }

    const wasDraggingSubPane =
      this.isDraggingOrbit &&
      this.multiViewportPanes.length > 1 &&
      Boolean(this.pointerDownPaneId);
    const wasPanningSubPane =
      this.isPanningCamera &&
      this.multiViewportPanes.length > 1 &&
      Boolean(this.pointerDownPaneId);
    const endedPaneId = this.pointerDownPaneId;
    this.pointerDownPaneId = null;

    if (wasDraggingSubPane && endedPaneId && this.onPaneAdjustedCb) {
      const ov = this.multiViewportAngleOverrides.get(endedPaneId);
      if (ov) {
        this.onPaneAdjustedCb(endedPaneId, {
          yawOffsetDeg: ov.yawDeg,
          pitchOffsetDeg: ov.pitchDeg,
        });
      }
    }
    if (wasPanningSubPane && endedPaneId && this.onPaneAdjustedCb) {
      const panOv = this.multiViewportPanOverrides.get(endedPaneId);
      if (panOv) {
        this.onPaneAdjustedCb(endedPaneId, { panOffset: panOv });
      }
    }

    const wasSculpting = this.isSculpting;
    const wasTractor = this.isTractorDragging;
    this.isSculpting = false;
    if (wasSculpting || wasTractor || (pendingTap && !pendingTap.decided)) {
      this.lastToolActionAt = performance.now();
    }
    if (wasSculpting) {
      if (this.planet.commitHistoryStroke()) {
        this.telemetryTimer = 1;
      }
    } else {
      this.planet.commitHistoryStroke();
    }
    this.isDraggingOrbit = false;
    this.isPanningCamera = false;
    if (this.cosmosPlacement) {
      if (this.cosmosPlacement.isResizingEdge) {
        this.cosmosPlacement.isResizingEdge = false;
        return;
      }
      const moved = Math.hypot(
        e.clientX - this.cosmosPlacement.pointerDownX,
        e.clientY - this.cosmosPlacement.pointerDownY,
      );
      if (this.cosmosPlacement.phase === 'place') {
        this.confirmCosmosSnapshotPlacement();
        return;
      }
      if (this.cosmosPlacement.phase === 'velocity' && moved >= 8) {
        this.commitCosmosSnapshotLaunch();
        return;
      }
      return;
    }

    if (this.gravityManipState) {
      this.gravityManipState = null;
      this.hasGravityAimPreview = false;
      this.telemetryTimer = 1;
      this.emitTelemetrySnapshot();
    }
    this.releaseTractorBeam();
    this.syncToolActiveDomFlag();
  };

  private handleWheel = (e: WheelEvent): void => {
    if (this.phase !== 'playing') return;
    if (this.cosmosPlacement) {
      e.preventDefault();
      this.scaleCosmosSnapshotPreview(Math.exp(-e.deltaY * 0.0016));
      return;
    }
    if (resolvePointerInteractionRole(this.config.pointerMode) === 'ui') {
      return;
    }
    if (shouldBlockViewportStartOrWheel(this.isCanvasInputTarget(e.target), this.isDomViewportBlocked())) {
      return;
    }
    e.preventDefault();
    this.updatePointerNDC(e.clientX, e.clientY);
    const wheelAdjusted = applyMouseWheelAdaptation(e.deltaY, this.config.mouseConfig);
    if (this.multiViewportPanes.length > 1 && this.pointerHoverPaneId) {
      const hoveredPane = this.multiViewportPanes.find(
        (p) => p.id === this.pointerHoverPaneId,
      );
      if (hoveredPane && hoveredPane.viewPreset !== 'active') {
        const curZoom =
          this.multiViewportOrthoZoomOverrides.get(hoveredPane.id) ??
          hoveredPane.orthoZoom ??
          1.0;
        const nextZoom = clamp(curZoom * Math.exp(-wheelAdjusted * 0.0014), 0.15, 24.0);
        this.multiViewportOrthoZoomOverrides.set(hoveredPane.id, nextZoom);
        this.onPaneAdjustedCb?.(hoveredPane.id, { orthoZoom: Number(nextZoom.toFixed(2)) });
        return;
      }
    }
    if (this.isTractorDragging) {
      const scale = this.getPlanetScale();
      const minDepth = Math.max(this.planet.nativeVoxelSize * 8, 1.5 * scale);
      const maxDepth = Math.max(this.planet.baseRadius * 8.0, 110.0 * scale);
      this.tractorDragDepthDist = clamp(
        this.tractorDragDepthDist * Math.exp(wheelAdjusted * 0.0014),
        minDepth,
        maxDepth,
      );
      return;
    }
    this.applyZoomDelta(wheelAdjusted * 0.012);
  };

  private beginTractorBeamDrag(): boolean {
    if (!this.camera || !this.hasWorld) return false;
    const scale = this.getPlanetScale();
    const attrs = this.getActiveToolAttrs();
    const effRad = Math.max(this.planet.nativeVoxelSize * 0.75, this.config.brushRadius * attrs.radiusMult);
    const captureRadius = Math.max(effRad * 1.45, 2.2 * scale);

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const ox = this.raycaster.ray.origin.x;
    const oy = this.raycaster.ray.origin.y;
    const oz = this.raycaster.ray.origin.z;
    const dir = this._v1.copy(this.raycaster.ray.direction);
    if (dir.lengthSq() < 1e-8) return false;
    dir.normalize();
    const dx = dir.x;
    const dy = dir.y;
    const dz = dir.z;

    const gpuFluidOn = this.isGpuMultiphaseFluidActive();
    let bestScore = Infinity;
    let pickX = 0;
    let pickY = 0;
    let pickZ = 0;
    let pickT = 0;
    let foundNonTerrain = false;

    if (!gpuFluidOn) {
      const fHit = this.fluid.findClosestParticleToRay(ox, oy, oz, dx, dy, dz, captureRadius);
      if (fHit) {
        const score = fHit.distSq + fHit.rayT * 0.015;
        if (score < bestScore) {
          bestScore = score;
          pickX = fHit.x;
          pickY = fHit.y;
          pickZ = fHit.z;
          pickT = fHit.rayT;
          foundNonTerrain = true;
        }
      }
    }

    const maxPickSq = captureRadius * captureRadius;
    for (let i = 0; i < this.MAX_DEBRIS; i++) {
      if (this.debrisLife[i] <= 0) continue;
      const i3 = i * 3;
      computeRayPointDistanceSq(
        ox, oy, oz, dx, dy, dz,
        this.debrisPos[i3], this.debrisPos[i3 + 1], this.debrisPos[i3 + 2],
        this._tractorRayPick,
      );
      if (this._tractorRayPick.distSq <= maxPickSq) {
        const score = this._tractorRayPick.distSq + this._tractorRayPick.t * 0.015;
        if (score < bestScore) {
          bestScore = score;
          pickX = this.debrisPos[i3];
          pickY = this.debrisPos[i3 + 1];
          pickZ = this.debrisPos[i3 + 2];
          pickT = this._tractorRayPick.t;
          foundNonTerrain = true;
        }
      }
    }

    for (let i = 0; i < this.MAX_MAGMA; i++) {
      if (this.magmaLife[i] <= 0) continue;
      const i3 = i * 3;
      computeRayPointDistanceSq(
        ox, oy, oz, dx, dy, dz,
        this.magmaPos[i3], this.magmaPos[i3 + 1], this.magmaPos[i3 + 2],
        this._tractorRayPick,
      );
      if (this._tractorRayPick.distSq <= maxPickSq) {
        const score = this._tractorRayPick.distSq + this._tractorRayPick.t * 0.015;
        if (score < bestScore) {
          bestScore = score;
          pickX = this.magmaPos[i3];
          pickY = this.magmaPos[i3 + 1];
          pickZ = this.magmaPos[i3 + 2];
          pickT = this._tractorRayPick.t;
          foundNonTerrain = true;
        }
      }
    }

    const meteorPickSq = Math.max(maxPickSq, (captureRadius * 1.45) ** 2);
    for (let i = 0; i < this.activeMeteors.length; i++) {
      const m = this.activeMeteors[i];
      computeRayPointDistanceSq(ox, oy, oz, dx, dy, dz, m.x, m.y, m.z, this._tractorRayPick);
      if (this._tractorRayPick.distSq <= meteorPickSq) {
        const score = this._tractorRayPick.distSq + this._tractorRayPick.t * 0.015;
        if (score < bestScore) {
          bestScore = score;
          pickX = m.x;
          pickY = m.y;
          pickZ = m.z;
          pickT = this._tractorRayPick.t;
          foundNonTerrain = true;
        }
      }
    }

    for (let i = 0; i < this.activeWorms.length; i++) {
      const head = this.activeWorms[i].segments[0];
      if (!head) continue;
      computeRayPointDistanceSq(ox, oy, oz, dx, dy, dz, head[0], head[1], head[2], this._tractorRayPick);
      if (this._tractorRayPick.distSq <= maxPickSq) {
        const score = this._tractorRayPick.distSq + this._tractorRayPick.t * 0.015;
        if (score < bestScore) {
          bestScore = score;
          pickX = head[0];
          pickY = head[1];
          pickZ = head[2];
          pickT = this._tractorRayPick.t;
          foundNonTerrain = true;
        }
      }
    }

    if (
      this.config.cameraMode !== 'explorer' &&
      this.config.cameraMode !== 'firstPerson' &&
      this.playerGroup?.visible
    ) {
      computeRayPointDistanceSq(
        ox, oy, oz, dx, dy, dz,
        this.playerPos.x, this.playerPos.y, this.playerPos.z,
        this._tractorRayPick,
      );
      if (this._tractorRayPick.distSq <= maxPickSq) {
        const score = this._tractorRayPick.distSq + this._tractorRayPick.t * 0.015;
        if (score < bestScore) {
          bestScore = score;
          pickX = this.playerPos.x;
          pickY = this.playerPos.y;
          pickZ = this.playerPos.z;
          pickT = this._tractorRayPick.t;
          foundNonTerrain = true;
        }
      }
    }

    const terrainHit = this.raycastFromPointer();
    if (!foundNonTerrain) {
      if (!terrainHit.hit) return false;
      pickX = terrainHit.x;
      pickY = terrainHit.y;
      pickZ = terrainHit.z;
      pickT = Math.hypot(pickX - ox, pickY - oy, pickZ - oz);
    }

    this.releaseTractorBeam();

    const pLen = Math.hypot(pickX, pickY, pickZ);
    const axX = pLen > 1e-5 ? pickX / pLen : 0;
    const axY = pLen > 1e-5 ? pickY / pLen : 1;
    const axZ = pLen > 1e-5 ? pickZ / pLen : 0;

    const nearGpuFluid =
      gpuFluidOn &&
      pLen <= this.planet.baseRadius * 1.03 &&
      (this.gpuMultiphaseFluid?.getActiveSlotCeiling() ?? 0) > 0;
    const fluidCount = gpuFluidOn
      ? nearGpuFluid
        ? 240
        : 0
      : this.fluid.captureParticlesForTractor(
          pickX,
          pickY,
          pickZ,
          captureRadius,
          axX,
          axY,
          axZ,
          340,
        );

    this.debrisGrabbed.fill(0);
    this.magmaGrabbed.fill(0);
    let entityCount = 0;

    for (let i = 0; i < this.MAX_DEBRIS; i++) {
      if (this.debrisLife[i] <= 0) continue;
      const i3 = i * 3;
      const ddx = this.debrisPos[i3] - pickX;
      const ddy = this.debrisPos[i3 + 1] - pickY;
      const ddz = this.debrisPos[i3 + 2] - pickZ;
      const dist = Math.hypot(ddx, ddy, ddz);
      if (dist <= captureRadius) {
        this.debrisGrabbed[i] = 0.65 + 0.35 * (1 - dist / captureRadius);
        this.debrisStretchU[i] = clamp(0.5 + ((ddx * axX + ddy * axY + ddz * axZ) / captureRadius) * 0.45, 0.05, 1.0);
        this.debrisLife[i] = Math.max(this.debrisLife[i], 14.0);
        entityCount++;
      }
    }

    for (let i = 0; i < this.MAX_MAGMA; i++) {
      if (this.magmaLife[i] <= 0) continue;
      const i3 = i * 3;
      const ddx = this.magmaPos[i3] - pickX;
      const ddy = this.magmaPos[i3 + 1] - pickY;
      const ddz = this.magmaPos[i3 + 2] - pickZ;
      const dist = Math.hypot(ddx, ddy, ddz);
      if (dist <= captureRadius) {
        this.magmaGrabbed[i] = 0.65 + 0.35 * (1 - dist / captureRadius);
        this.magmaStretchU[i] = clamp(0.5 + ((ddx * axX + ddy * axY + ddz * axZ) / captureRadius) * 0.45, 0.05, 1.0);
        entityCount++;
      }
    }

    for (const m of this.activeMeteors) {
      const dist = Math.hypot(m.x - pickX, m.y - pickY, m.z - pickZ);
      if (dist <= captureRadius * 1.45) {
        m.grabbedWeight = 1.0;
        m.stretchU = 0.88;
        entityCount++;
      }
    }

    for (const w of this.activeWorms) {
      const head = w.segments[0];
      if (!head) continue;
      const dist = Math.hypot(head[0] - pickX, head[1] - pickY, head[2] - pickZ);
      if (dist <= captureRadius) {
        w.grabbedWeight = 1.0;
        w.stretchU = 0.92;
        entityCount++;
      }
    }

    if (
      this.config.cameraMode !== 'explorer' &&
      this.config.cameraMode !== 'firstPerson' &&
      this.playerGroup?.visible
    ) {
      const pDist = Math.hypot(
        this.playerPos.x - pickX,
        this.playerPos.y - pickY,
        this.playerPos.z - pickZ,
      );
      if (pDist <= captureRadius * 1.15) {
        this.tractorGrabbedPlayer = true;
        this.playerGrounded = false;
        entityCount++;
      }
    }

    // Dry terrain click-and-drag automatically detaches loose rock boulders into the beam
    if (fluidCount === 0 && entityCount === 0 && terrainHit.hit) {
      const pocketRad = Math.max(effRad * 0.42, this.planet.nativeVoxelSize * 1.4);
      this.planet.recordHistoryAtomic('牵引剥离岩石', () => {
        this.planet.applyBrush(
          terrainHit.x,
          terrainHit.y,
          terrainHit.z,
          'carve',
          pocketRad,
          Math.max(this.config.brushStrength * 0.78, 0.7),
          MaterialId.Air,
        );
      });
      this.syncGpuVoxelLocalRegion(terrainHit.x, terrainHit.y, terrainHit.z, pocketRad * 1.2);
      this.telemetryTimer = 1;
      const chunkCount = clamp(Math.round(attrs.debrisCount) || 6, 5, 10);
      this.spawnDebrisBurst(
        terrainHit.x + terrainHit.nx * 0.25 * scale,
        terrainHit.y + terrainHit.ny * 0.25 * scale,
        terrainHit.z + terrainHit.nz * 0.25 * scale,
        terrainHit.nx,
        terrainHit.ny,
        terrainHit.nz,
        chunkCount,
        16.0,
        1.0,
      );
      this.updateChunksWithLod(64);
      this.updateHighResStreaming(terrainHit, 64);
      entityCount += chunkCount;
    }

    if (fluidCount === 0 && entityCount === 0) {
      return false;
    }

    this.isTractorDragging = true;
    this.isDraggingOrbit = false;
    this.isSculpting = false;
    this.tractorCapturedEntityCount = entityCount;
    this.tractorDragDepthDist = Math.max(
      pickT,
      Math.max(this.planet.nativeVoxelSize * 8, 1.5 * scale),
    );
    this.tractorAnchor.set(pickX, pickY, pickZ);
    this.tractorTarget.set(pickX, pickY, pickZ);
    this.tractorPrevTarget.set(pickX, pickY, pickZ);
    this.tractorDragVel.set(0, 0, 0);
    this.tractorBeamColorNode.value.set(attrs.colorHex);
    this.sound.playProbe();
    return true;
  }

  private updateTractorBeamSolver(dt: number): ActiveFluidTractorField | null {
    if (!this.isTractorDragging || !this.camera) return null;
    const scale = this.getPlanetScale();
    const attrs = this.getActiveToolAttrs();
    const effRad = Math.max(this.planet.nativeVoxelSize * 0.75, this.config.brushRadius * attrs.radiusMult);
    const captureRadius = Math.max(effRad * 1.45, 2.2 * scale);

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const rayOrig = this.raycaster.ray.origin;
    const rayDir = this.raycaster.ray.direction;
    this.camera.getWorldDirection(this._v1);
    const planeX = rayOrig.x + this._v1.x * this.tractorDragDepthDist;
    const planeY = rayOrig.y + this._v1.y * this.tractorDragDepthDist;
    const planeZ = rayOrig.z + this._v1.z * this.tractorDragDepthDist;

    const minRayDist = Math.max(this.planet.nativeVoxelSize * 6, 1.2 * scale);
    const maxRayDist = Math.max(this.planet.baseRadius * 9.0, 120.0 * scale);
    const ok = intersectCursorWithDragPlane(
      rayOrig.x,
      rayOrig.y,
      rayOrig.z,
      rayDir.x,
      rayDir.y,
      rayDir.z,
      planeX,
      planeY,
      planeZ,
      this._v1.x,
      this._v1.y,
      this._v1.z,
      minRayDist,
      maxRayDist,
      this.planet.baseRadius,
      this._tractorPlaneHit,
    );
    if (ok) {
      this.tractorPrevTarget.copy(this.tractorTarget);
      this.tractorTarget.set(
        this._tractorPlaneHit.x,
        this._tractorPlaneHit.y,
        this._tractorPlaneHit.z,
      );
      const invDt = dt > 1e-4 ? 1 / dt : 60;
      this.tractorDragVel
        .copy(this.tractorTarget)
        .sub(this.tractorPrevTarget)
        .multiplyScalar(clamp(invDt, 1, 90));
    } else {
      this.tractorDragVel.multiplyScalar(0.8);
    }

    const anchorFollow = 1 - Math.exp(-1.9 * dt);
    this.tractorAnchor.lerp(this.tractorTarget, anchorFollow);

    const beamPower = Math.max(0.25, this.config.brushStrength * attrs.strengthMult);
    if (this.isGpuMultiphaseFluidActive()) {
      this.gpuMultiphaseFluid!.setTractorField({
        targetX: this.tractorTarget.x,
        targetY: this.tractorTarget.y,
        targetZ: this.tractorTarget.z,
        dragVelX: this.tractorDragVel.x,
        dragVelY: this.tractorDragVel.y,
        dragVelZ: this.tractorDragVel.z,
        radius: captureRadius,
        beamPower,
      });
      return null;
    }

    this.fluid.entrainParticlesNearTractor(
      this.tractorTarget.x,
      this.tractorTarget.y,
      this.tractorTarget.z,
      this.tractorAnchor.x,
      this.tractorAnchor.y,
      this.tractorAnchor.z,
      captureRadius * 0.85,
      360,
    );

    this._tractorField.anchorX = this.tractorAnchor.x;
    this._tractorField.anchorY = this.tractorAnchor.y;
    this._tractorField.anchorZ = this.tractorAnchor.z;
    this._tractorField.targetX = this.tractorTarget.x;
    this._tractorField.targetY = this.tractorTarget.y;
    this._tractorField.targetZ = this.tractorTarget.z;
    this._tractorField.dragVelX = this.tractorDragVel.x;
    this._tractorField.dragVelY = this.tractorDragVel.y;
    this._tractorField.dragVelZ = this.tractorDragVel.z;
    this._tractorField.radius = captureRadius;
    this._tractorField.beamPower = beamPower;
    this._tractorField.stretchStrength = 0.72;

    return this.fluid.tractorCapturedCount > 0 ? this._tractorField : null;
  }

  private releaseTractorBeam(): void {
    this.isTractorDragging = false;
    this.tractorGrabbedPlayer = false;
    this.tractorCapturedEntityCount = 0;
    this.tractorDragVel.set(0, 0, 0);
    this.debrisGrabbed.fill(0);
    this.magmaGrabbed.fill(0);
    for (const m of this.activeMeteors) {
      m.grabbedWeight = 0;
    }
    for (const w of this.activeWorms) {
      w.grabbedWeight = 0;
    }
    this.fluid.releaseTractorCapture();
    this.gpuMultiphaseFluid?.setTractorField(null);
    if (this.tractorBeamGroup) this.tractorBeamGroup.visible = false;
    if (this.tractorStretchLine) this.tractorStretchLine.visible = false;
    this.tractorTelemetry = createIdleTractorTelemetry();
    const params = this.getGravityParams();
    const r = this.planet.baseRadius;
    this.tractorTelemetry.localGravityMs2 = computeGravityMagnitude(r, params);
    this.tractorTelemetry.escapeVelocityMs = computeEscapeVelocity(r, params);
  }

  private integrateSuspendedExplorerPhysics(dt: number): {
    grabbedCount: number;
    beamForceN: number;
    gravityWeightN: number;
    loadRatioSum: number;
    peakSpeedMs: number;
  } {
    const scale = this.getPlanetScale();
    const params = this.getGravityParams();
    parallelTransportTangentFrame(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      this.playerFwd,
      this._upLike,
      this._fwdLike,
      this._rightLike,
    );
    this.playerUp.set(this._upLike.x, this._upLike.y, this._upLike.z);
    this.playerFwd.set(this._fwdLike.x, this._fwdLike.y, this._fwdLike.z);
    this.playerRight.set(this._rightLike.x, this._rightLike.y, this._rightLike.z);

    const metrics = this.getPlayerMetrics();
    computeGravityVector(
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
      params,
      this._grav,
    );
    const gravScaleEff = this.tractorGrabbedPlayer ? 1.0 : metrics.gravityAccelScale;
    const groundedIdle = this.playerGrounded && !this.tractorGrabbedPlayer;
    let ax = groundedIdle ? 0 : this._grav.x * gravScaleEff;
    let ay = groundedIdle ? 0 : this._grav.y * gravScaleEff;
    let az = groundedIdle ? 0 : this._grav.z * gravScaleEff;

    let grabbedCount = 0;
    let beamForceN = 0;
    let gravityWeightN = 0;
    let loadRatioSum = 0;
    let peakSpeedMs = 0;

    if (this.isTractorDragging && this.tractorGrabbedPlayer) {
      const attrs = this.getActiveToolAttrs();
      this._tractorForceParams.planetRadius = this.planet.baseRadius;
      this._tractorForceParams.beamPower = Math.max(0.25, this.config.brushStrength * attrs.strengthMult);
      this._tractorForceParams.gravityCompFactor = 0.45;
      this._tractorForceParams.maxAccelG = 5.6;
      this._tractorForceParams.massKg = 2.0;

      evaluateStretchedAnchorPoint(
        this.tractorAnchor.x,
        this.tractorAnchor.y,
        this.tractorAnchor.z,
        this.tractorTarget.x,
        this.tractorTarget.y,
        this.tractorTarget.z,
        0.85,
        0.72,
        this._tractorTargetPt,
      );
      computeTractorSpringForce(
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        this.playerVel.x,
        this.playerVel.y,
        this.playerVel.z,
        this._tractorTargetPt.x,
        this._tractorTargetPt.y,
        this._tractorTargetPt.z,
        this.tractorDragVel.x,
        this.tractorDragVel.y,
        this.tractorDragVel.z,
        params,
        this._tractorForceParams,
        1.0,
        this._tractorForceRes,
      );
      const invM = 1 / this._tractorForceParams.massKg;
      ax += this._tractorForceRes.fx * invM;
      ay += this._tractorForceRes.fy * invM;
      az += this._tractorForceRes.fz * invM;

      grabbedCount = 1;
      beamForceN = this._tractorForceRes.beamForceN;
      gravityWeightN = this._tractorForceRes.gravityWeightN;
      loadRatioSum = this._tractorForceRes.loadRatio;
    }

    if (groundedIdle) {
      const damp = Math.exp(-16 * dt);
      this.playerVel.multiplyScalar(damp);
    } else {
      this.playerVel.x += ax * dt;
      this.playerVel.y += ay * dt;
      this.playerVel.z += az * dt;
    }

    const maxVel = Math.max(36 * scale * gravScaleEff, metrics.walkSpeed * 6.0);
    const spd = this.playerVel.length();
    if (spd > maxVel) {
      this.playerVel.multiplyScalar(maxVel / spd);
    }
    if (grabbedCount > 0) {
      peakSpeedMs = Math.min(spd, maxVel);
    }

    this.playerPos.addScaledVector(this.playerVel, dt);
    const maxAtmo = this.planet.baseRadius + Math.max(40.0 * scale, metrics.charScale * 20.0);
    if (this.playerPos.length() > maxAtmo) {
      this.playerPos.setLength(maxAtmo);
    }

    const contactPos: [number, number, number] = [
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
    ];
    const contactVel: [number, number, number] = [
      this.playerVel.x,
      this.playerVel.y,
      this.playerVel.z,
    ];
    const contactRes = resolveScaledSurfaceContact({
      pos: contactPos,
      vel: contactVel,
      up: [this.playerUp.x, this.playerUp.y, this.playerUp.z],
      footRadius: metrics.footRadius,
      wasGrounded: this.playerGrounded,
      allowGroundSnap: !this.tractorGrabbedPlayer,
      sampleDensityAndNormal: (x, y, z, outN) =>
        this.planet.sampleDensityAndNormal(x, y, z, outN),
      sampleDensity: (x, y, z) => this.planet.sampleDensity(x, y, z),
      findSurfaceRadiusAlongRay: (dx, dy, dz) =>
        this.planet.findSurfaceRadiusAlongRay(dx, dy, dz),
    });
    this.playerPos.set(contactPos[0], contactPos[1], contactPos[2]);
    if (contactRes.impactSpeed > 0) {
      const damping = this.tractorGrabbedPlayer ? 0.92 : 0.86;
      this.playerVel.set(contactVel[0] * damping, contactVel[1] * damping, contactVel[2] * damping);
    } else {
      this.playerVel.set(contactVel[0], contactVel[1], contactVel[2]);
    }
    this.playerGrounded = contactRes.grounded;

    this.syncPlayerTransform();
    return { grabbedCount, beamForceN, gravityWeightN, loadRatioSum, peakSpeedMs };
  }

  private updateTractorBeamVisuals(): void {
    if (!this.tractorBeamGroup || !this.tractorStretchLine || !this.camera) return;
    if (this.phase !== 'playing' || !this.isTractorDragging) {
      this.tractorBeamGroup.visible = false;
      this.tractorStretchLine.visible = false;
      return;
    }

    const scale = this.getPlanetScale();
    const attrs = this.getActiveToolAttrs();
    const effRad = Math.max(this.planet.nativeVoxelSize * 0.75, this.config.brushRadius * attrs.radiusMult);
    const coneRadius = clamp(effRad * 0.65, 0.35 * scale, 5.5 * scale);

    // Offset beam origin slightly below-right of lens so perspective shows an oblique energy funnel
    this.camera.getWorldDirection(this._v3);
    this._v4.crossVectors(this._v3, this.camera.up).normalize();
    const beamOrigin = this._v1
      .copy(this.camera.position)
      .addScaledVector(this._v3, 0.8 * scale)
      .addScaledVector(this.camera.up, -0.55 * scale)
      .addScaledVector(this._v4, 0.65 * scale);

    this._v2.copy(this.tractorTarget).sub(beamOrigin);
    const beamLen = Math.max(this._v2.length(), 0.25 * scale);
    const beamDir = this._v2.divideScalar(beamLen);
    const beamMid = this._v3.copy(beamOrigin).addScaledVector(beamDir, beamLen * 0.5);

    this._q1.setFromUnitVectors(this._v4.set(0, 1, 0), beamDir);
    this.tractorBeamGroup.visible = true;
    this.tractorBeamGroup.position.copy(beamMid);
    this.tractorBeamGroup.quaternion.copy(this._q1);

    const pulse = 1 + 0.08 * Math.sin(this.simTimeSec * 12.0);
    this.tractorConeMesh.scale.set(coneRadius * pulse, beamLen, coneRadius * pulse);

    // Three capture rings sweep smoothly from beam waist into dragged target head
    for (let r = 0; r < this.tractorRings.length; r++) {
      const ring = this.tractorRings[r];
      const u = (this.simTimeSec * 1.15 + r / this.tractorRings.length) % 1;
      const yLocal = (u - 0.5) * beamLen;
      const ringR = coneRadius * (0.28 + 0.72 * u) * (1 + 0.06 * Math.sin(this.simTimeSec * 9 + r));
      ring.position.set(0, yLocal, 0);
      ring.scale.set(ringR, 1, ringR);
    }

    this.tractorCursorOrb.position.set(0, beamLen * 0.5, 0);
    const orbScale = clamp(coneRadius * 0.42 * (1 + 0.12 * Math.sin(this.simTimeSec * 16)), 0.14 * scale, 1.8 * scale);
    this.tractorCursorOrb.scale.setScalar(orbScale);

    // Highlight color toward amber under high Newtonian gravitational load
    if (this.tractorTelemetry.loadRatio > 0.85) {
      this.tractorBeamColorNode.value.set(0xf59e0b);
    } else {
      this.tractorBeamColorNode.value.set(attrs.colorHex);
    }

    // Stretch filament line connecting lagging anchor to target cursor head
    this.tractorStretchPosArr[0] = this.tractorAnchor.x;
    this.tractorStretchPosArr[1] = this.tractorAnchor.y;
    this.tractorStretchPosArr[2] = this.tractorAnchor.z;
    this.tractorStretchPosArr[3] = this.tractorTarget.x;
    this.tractorStretchPosArr[4] = this.tractorTarget.y;
    this.tractorStretchPosArr[5] = this.tractorTarget.z;
    (this.tractorStretchLine.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    this.tractorStretchLine.visible =
      this.tractorAnchor.distanceToSquared(this.tractorTarget) > 1e-4;
  }

  private raycastFromPointer(forceFresh = false) {
    const meta = `${this.planet.voxelRevision}|${this.pointerNDC.x.toFixed(4)},${this.pointerNDC.y.toFixed(4)}|${this.camera.position.x.toFixed(3)},${this.camera.position.y.toFixed(3)},${this.camera.position.z.toFixed(3)}|${this.camera.quaternion.x.toFixed(4)},${this.camera.quaternion.y.toFixed(4)},${this.camera.quaternion.z.toFixed(4)},${this.camera.quaternion.w.toFixed(4)}`;
    if (!forceFresh && this.cachedPointerHit && this.cachedPointerMeta === meta) {
      return this.cachedPointerHit;
    }
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const orig = this.raycaster.ray.origin;
    const dir = this.raycaster.ray.direction;
    const hit = this.planet.raycastTerrain(
      orig.x,
      orig.y,
      orig.z,
      dir.x,
      dir.y,
      dir.z,
      this.planet.worldHalf * 5.0,
    );
    this.cachedPointerHit = hit;
    this.cachedPointerMeta = meta;
    return hit;
  }

  private performBrushAction(hit: ReturnType<VoxelPlanet['raycastTerrain']>): void {
    if (!hit.hit) return;
    const { brushRadius, brushStrength, material } = this.config;
    const attrs = this.getActiveToolAttrs();
    const scale = this.getPlanetScale();

    const effRad = Math.max(this.planet.nativeVoxelSize * 0.75, brushRadius * attrs.radiusMult);
    const effStr = Math.max(0.05, brushStrength * attrs.strengthMult);
    const depMat: MaterialId =
      attrs.depositMaterial === 'active' ? material : attrs.depositMaterial;
    const rimMat: MaterialId | undefined =
      attrs.rimMaterial === 'none'
        ? undefined
        : attrs.rimMaterial === 'active'
          ? material
          : attrs.rimMaterial;

    const getRayDir = () => {
      this.raycaster.setFromCamera(this.pointerNDC, this.camera);
      const d = this._v1.copy(this.raycaster.ray.direction);
      if (d.lengthSq() < 1e-6) d.set(-hit.nx, -hit.ny, -hit.nz);
      return d.normalize();
    };

    const bhv = attrs.behavior;

    if (
      bhv === 'surveyPin' ||
      bhv === 'surveyTransect' ||
      bhv === 'surveyBorehole' ||
      bhv === 'surveyClinometer'
    ) {
      const worldPos: [number, number, number] = [hit.x, hit.y, hit.z];
      const attitude = this.sampleAttitudeAt(hit.x, hit.y, hit.z);
      const hasWater = this.isGpuMultiphaseFluidActive()
        ? Math.hypot(hit.x, hit.y, hit.z) <= this.planet.baseRadius * 1.02 &&
          this.planet.seedConfig.waterFill > 0.05
        : this.fluid.sampleWaterAt(hit.x, hit.y, hit.z) > 0.02;
      this.lastProbe = this.planet.probeVoxelCell(hit.x, hit.y, hit.z);
      this.lastHoveredWorldPos = worldPos;
      this.lastHoveredAttitude = attitude;
      this.onSurveyAction?.({
        kind: bhv,
        worldPos,
        normal: [hit.nx, hit.ny, hit.nz],
        attitude,
        hasWater,
      });
      this.sound.playProbe();
      return;
    }

    if (bhv === 'probe' || bhv === 'seismicProbe') {
      const sampleStep = Math.max(this.planet.nativeVoxelSize * 0.6, this.planet.voxelSize * 0.2);
      const picked = this.planet.sampleNearestMaterial(
        hit.x - hit.nx * sampleStep,
        hit.y - hit.ny * sampleStep,
        hit.z - hit.nz * sampleStep,
      );
      this.lastProbe = this.planet.probeVoxelCell(hit.x, hit.y, hit.z);
      if (picked !== MaterialId.Air && picked !== this.config.material) {
        this.config = { ...this.config, material: picked };
        this.onMaterialPicked?.(picked);
      }
      if (bhv === 'seismicProbe') {
        this.spawnShockwave(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, effRad * 2.5, false, false);
      }
      this.sound.playProbe();
      return;
    }

    const gpuFluidOn = this.isGpuMultiphaseFluidActive();

    if (bhv === 'water' || bhv === 'geyser') {
      const streamCount = clamp(Math.round(attrs.entityCount), 4, 48);
      if (bhv === 'geyser') {
        if (gpuFluidOn) {
          this.gpuMultiphaseFluid!.emitBurst(
            hit.x,
            hit.y,
            hit.z,
            hit.nx,
            hit.ny,
            hit.nz,
            FluidPhase.Water,
            streamCount * 5,
            effRad * 0.45,
            6.5 * Math.sqrt(scale) * attrs.entitySpeed,
            368,
          );
          this.gpuMultiphaseFluid!.emitBurst(
            hit.x,
            hit.y,
            hit.z,
            hit.nx,
            hit.ny,
            hit.nz,
            FluidPhase.Steam,
            streamCount * 4,
            effRad * 0.35,
            8.5 * Math.sqrt(scale) * attrs.entitySpeed,
            450,
          );
          this.gpuMultiphaseFluid!.applyRadialImpulse(
            hit.x,
            hit.y,
            hit.z,
            effRad * 1.4,
            3.5 * Math.sqrt(scale) * attrs.entitySpeed,
            12 * Math.sqrt(scale) * attrs.entitySpeed,
          );
        } else {
          this.fluid.emitMultiphaseStream(
            hit.x,
            hit.y,
            hit.z,
            hit.nx,
            hit.ny,
            hit.nz,
            FluidPhase.Water,
            streamCount,
            effRad * 0.45,
            scale,
            2.2 * attrs.entitySpeed,
            368,
          );
          this.fluid.emitMultiphaseStream(
            hit.x,
            hit.y,
            hit.z,
            hit.nx,
            hit.ny,
            hit.nz,
            FluidPhase.Steam,
            Math.max(4, Math.round(streamCount * 0.5)),
            effRad * 0.35,
            scale,
            3.4 * attrs.entitySpeed,
            445,
          );
          this.fluid.applyRadialImpulse(
            hit.x,
            hit.y,
            hit.z,
            effRad * 1.4,
            3.5 * Math.sqrt(scale) * attrs.entitySpeed,
            12 * Math.sqrt(scale) * attrs.entitySpeed,
          );
          this.waterMeshDirty = true;
        }
        this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 1.8, attrs.thermalDeltaC, 40);
      } else {
        if (gpuFluidOn) {
          this.gpuMultiphaseFluid!.emitBurst(
            hit.x,
            hit.y,
            hit.z,
            hit.nx,
            hit.ny,
            hit.nz,
            FluidPhase.Water,
            streamCount * 5,
            effRad * 0.65,
            2.6 * Math.sqrt(scale),
            289,
          );
        } else {
          this.fluid.emitStream(
            hit.x,
            hit.y,
            hit.z,
            hit.nx,
            hit.ny,
            hit.nz,
            streamCount,
            effRad * 0.65,
            scale,
          );
          this.waterMeshDirty = true;
        }
      }
      this.sound.playWater();
      return;
    }

    if (bhv === 'drain') {
      const drainRad = Math.max(effRad, 0.9 * scale);
      if (gpuFluidOn) {
        this.gpuMultiphaseFluid!.drainWithinRadius(hit.x, hit.y, hit.z, drainRad);
      } else {
        this.fluid.drainWithinRadius(hit.x, hit.y, hit.z, drainRad);
        this.waterMeshDirty = true;
      }
      this.sound.playWater();
      return;
    }

    if (bhv === 'pierce' || bhv === 'continuousLaser' || bhv === 'megaLaser') {
      const rayDir = getRayDir();
      const depthMult = Math.max(attrs.pierceDepthRatio, 0.5);
      const pierceLen = Math.max(this.planet.baseRadius * depthMult, effRad * 4.0);
      const backPad = Math.max(effRad * 0.6, this.planet.voxelSize * 0.5);
      const sx = hit.x - rayDir.x * backPad;
      const sy = hit.y - rayDir.y * backPad;
      const sz = hit.z - rayDir.z * backPad;
      const ex = hit.x + rayDir.x * pierceLen;
      const ey = hit.y + rayDir.y * pierceLen;
      const ez = hit.z + rayDir.z * pierceLen;

      const isBeam = attrs.continuousBeam || bhv !== 'pierce';
      this.planet.applyBrush(
        sx,
        sy,
        sz,
        isBeam ? 'laser' : 'tunnel',
        effRad,
        effStr,
        depMat,
        { shape: 'cylinder', ex, ey, ez, rimMaterial: rimMat },
      );
      this.syncGpuVoxelSegmentRegion(sx, sy, sz, ex, ey, ez, effRad);
      if (attrs.leaveRim && bhv === 'megaLaser') {
        this.spawnShockwave(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, effRad * 2.2, true, false);
      }
      this.updateChunksWithLod(64);
      this.updateHighResStreaming(hit, 64);
      this.waterMeshDirty = true;

      const beamOriginDist = Math.max(this.planet.baseRadius * 0.85, 4.0 * scale);
      if (isBeam) {
        this.laserBeamStart.set(
          hit.x - rayDir.x * beamOriginDist,
          hit.y - rayDir.y * beamOriginDist,
          hit.z - rayDir.z * beamOriginDist,
        );
      } else {
        this.laserBeamStart.set(sx, sy, sz);
      }
      this.laserBeamEnd.set(ex, ey, ez);
      this.laserImpactPos.set(hit.x, hit.y, hit.z);
      this.laserBeamScaleRad = bhv === 'megaLaser' ? 0.62 * attrs.radiusMult : 0.42 * attrs.radiusMult;
      this.laserBeamActiveUntil = this.simTimeSec + (bhv === 'continuousLaser' ? 0.09 : 0.18);

      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.2, attrs.thermalDeltaC, 80);
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      if (isBeam) this.sound.playLaser();
      else this.sound.playCarve();
      return;
    }

    if (bhv === 'explosion' || bhv === 'nuke') {
      const isNuke = bhv === 'nuke';
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'crater', effRad, effStr, depMat, {
        rimHeight: attrs.leaveRim ? (isNuke ? 1.1 : 0.72) : 0,
        rimMaterial: rimMat ?? MaterialId.Basalt,
        floorMaterial: depMat,
      });
      this.syncGpuVoxelLocalRegion(hit.x, hit.y, hit.z, effRad * 1.5);
      if (gpuFluidOn) {
        this.gpuMultiphaseFluid!.applyRadialImpulse(
          hit.x,
          hit.y,
          hit.z,
          effRad * 2.6,
          (isNuke ? 28 : 16) * Math.sqrt(scale),
          (isNuke ? 14 : 6) * Math.sqrt(scale),
        );
        if (isNuke) {
          this.gpuMultiphaseFluid!.drainWithinRadius(hit.x, hit.y, hit.z, effRad * 0.85);
        }
      } else {
        this.fluid.applyRadialImpulse(
          hit.x,
          hit.y,
          hit.z,
          effRad * 2.6,
          (isNuke ? 28 : 16) * Math.sqrt(scale),
          (isNuke ? 14 : 6) * Math.sqrt(scale),
        );
        if (isNuke) {
          this.fluid.drainWithinRadius(hit.x, hit.y, hit.z, effRad * 0.85);
        }
        this.waterMeshDirty = true;
      }
      if (isNuke) {
        this.spawnMagmaBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, 14, effRad * 0.3, 1.3, false);
      }
      this.spawnShockwave(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, effRad * (isNuke ? 2.8 : 2.1), true, isNuke);
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.6, attrs.thermalDeltaC, 55);
      this.metabolism.syncLocalTerrainPorosity(hit.x, hit.y, hit.z, effRad, this.planet);
      this.updateChunksWithLod(56);
      this.updateHighResStreaming(hit, 64);
      this.sound.playExplosion(isNuke);
      return;
    }

    if (bhv === 'burn' || bhv === 'magma') {
      const isMagma = bhv === 'magma';
      const magmaCoreMat = isMagma ? MaterialId.Magma : depMat;
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'crater', effRad, effStr * (isMagma ? 0.95 : 0.65), magmaCoreMat, {
        rimHeight: attrs.leaveRim ? 0.38 : 0,
        rimMaterial: rimMat ?? MaterialId.Basalt,
        floorMaterial: magmaCoreMat,
      });
      if (isMagma) {
        if (gpuFluidOn) {
          this.gpuMultiphaseFluid!.drainWithinRadius(hit.x, hit.y, hit.z, effRad * 0.8);
        } else {
          this.fluid.drainWithinRadius(hit.x, hit.y, hit.z, effRad * 0.8);
        }
      }
      if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
        this.gpuVoxelPipeline.dispatchBrush(
          this.renderer,
          hit.x,
          hit.y,
          hit.z,
          effRad,
          effStr,
          isMagma ? 'magma' : 'carve',
          magmaCoreMat,
        );
        this.gpuVoxelPipeline.syncLocalRegionFromPlanet(this.planet, hit.x, hit.y, hit.z, effRad);
      }
      this.spawnMagmaBurst(
        hit.x,
        hit.y,
        hit.z,
        hit.nx,
        hit.ny,
        hit.nz,
        clamp(Math.round(attrs.entityCount), 1, 16),
        effRad * 0.35,
        attrs.entitySpeed,
        !isMagma,
      );
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.0, attrs.thermalDeltaC, 50);
      this.metabolism.syncLocalTerrainPorosity(hit.x, hit.y, hit.z, effRad, this.planet);
      this.updateChunksWithLod(36);
      this.updateHighResStreaming(hit, 48);
      if (!gpuFluidOn) this.waterMeshDirty = true;
      this.sound.playBurnOrMagma();
      return;
    }

    if (bhv === 'lightning') {
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'crater', effRad, effStr, depMat, {
        rimHeight: attrs.leaveRim ? 0.45 : 0,
        rimMaterial: rimMat ?? MaterialId.Crystal,
        floorMaterial: depMat,
      });
      this.syncGpuVoxelLocalRegion(hit.x, hit.y, hit.z, effRad * 1.35);
      this.spawnLightningBolt(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.entityCount);
      this.spawnShockwave(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, effRad * 1.9, false, false);
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.0, attrs.thermalDeltaC, 110);
      this.metabolism.syncLocalTerrainPorosity(hit.x, hit.y, hit.z, effRad, this.planet);
      this.updateChunksWithLod(42);
      this.updateHighResStreaming(hit, 48);
      this.sound.playLightning();
      return;
    }

    if (bhv === 'meteor') {
      const mCount = clamp(Math.round(attrs.entityCount), 1, 6);
      const orbitDist = Math.max(this.planet.baseRadius * 1.3, 14 * scale);
      const speed = 26 * Math.sqrt(scale) * attrs.entitySpeed;
      for (let k = 0; k < mCount; k++) {
        if (this.activeMeteors.length >= this.MAX_METEORS) break;
        const jx = (Math.random() - 0.5) * 3.5 * scale;
        const jy = (Math.random() - 0.5) * 3.5 * scale;
        const jz = (Math.random() - 0.5) * 3.5 * scale;
        const tx = hit.x + (k === 0 ? 0 : (Math.random() - 0.5) * effRad * 1.6);
        const ty = hit.y + (k === 0 ? 0 : (Math.random() - 0.5) * effRad * 1.6);
        const tz = hit.z + (k === 0 ? 0 : (Math.random() - 0.5) * effRad * 1.6);
        const sx = hit.x + hit.nx * orbitDist + jx;
        const sy = hit.y + hit.ny * orbitDist + jy;
        const sz = hit.z + hit.nz * orbitDist + jz;
        const dx = tx - sx;
        const dy = ty - sy;
        const dz = tz - sz;
        const dLen = Math.hypot(dx, dy, dz) || 1;
        this.activeMeteors.push({
          x: sx,
          y: sy,
          z: sz,
          vx: (dx / dLen) * speed,
          vy: (dy / dLen) * speed,
          vz: (dz / dLen) * speed,
          radius: effRad,
          strength: effStr,
          thermalDeltaC: attrs.thermalDeltaC,
          debrisCount: attrs.debrisCount,
          material: depMat,
          rimMaterial: rimMat ?? MaterialId.Sandstone,
          leaveRim: attrs.leaveRim,
          life: 3.0,
        });
      }
      this.sound.playVortex();
      return;
    }

    if (bhv === 'worm') {
      const segs = clamp(Math.round(attrs.entityCount), 4, 16);
      const segments: Array<[number, number, number]> = [];
      for (let s = 0; s < segs; s++) {
        segments.push([
          hit.x + hit.nx * s * 0.25 * scale,
          hit.y + hit.ny * s * 0.25 * scale,
          hit.z + hit.nz * s * 0.25 * scale,
        ]);
      }
      const rLen = Math.hypot(hit.x, hit.y, hit.z) || 1;
      const inX = -hit.x / rLen + (Math.random() - 0.5) * 0.35;
      const inY = -hit.y / rLen + (Math.random() - 0.5) * 0.35;
      const inZ = -hit.z / rLen + (Math.random() - 0.5) * 0.35;
      const dLen = Math.hypot(inX, inY, inZ) || 1;
      if (this.activeWorms.length >= 12) this.activeWorms.shift();
      this.activeWorms.push({
        segments,
        dir: [inX / dLen, inY / dLen, inZ / dLen],
        speed: attrs.entitySpeed,
        radius: effRad,
        strength: effStr,
        material: depMat,
        life: 9.0,
        phase: Math.random() * Math.PI * 2,
        stepAccum: 0,
      });
      this.sound.playWorm();
      return;
    }

    if (bhv === 'orbitalStrike') {
      const rounds = clamp(Math.round(attrs.entityCount), 1, 6);
      const rayDir = getRayDir();
      const depth = Math.max(effRad * 2.2, this.planet.baseRadius * attrs.pierceDepthRatio);
      for (let k = 0; k < rounds; k++) {
        const jx = (k === 0 ? 0 : (Math.random() - 0.5) * effRad * 2.0);
        const jy = (k === 0 ? 0 : (Math.random() - 0.5) * effRad * 2.0);
        const jz = (k === 0 ? 0 : (Math.random() - 0.5) * effRad * 2.0);
        const sx = hit.x + jx;
        const sy = hit.y + jy;
        const sz = hit.z + jz;
        this.planet.applyBrush(sx, sy, sz, 'bore', effRad * 0.72, effStr, depMat, {
          shape: 'cylinder',
          ex: sx + rayDir.x * depth,
          ey: sy + rayDir.y * depth,
          ez: sz + rayDir.z * depth,
          rimMaterial: rimMat ?? MaterialId.Basalt,
        });
      }
      this.syncGpuVoxelSegmentRegion(
        hit.x,
        hit.y,
        hit.z,
        hit.x + rayDir.x * depth,
        hit.y + rayDir.y * depth,
        hit.z + rayDir.z * depth,
        effRad * 2.5,
      );
      this.spawnShockwave(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, effRad * 2.4, true, false);
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.2, attrs.thermalDeltaC, 65);
      this.updateChunksWithLod(56);
      this.updateHighResStreaming(hit, 64);
      this.waterMeshDirty = true;
      this.sound.playExplosion(false);
      return;
    }

    if (bhv === 'blackHole' || bhv === 'tornado') {
      if (this.activeVortices.length >= 6) this.activeVortices.shift();
      this.activeVortices.push({
        x: hit.x,
        y: hit.y,
        z: hit.z,
        nx: hit.nx,
        ny: hit.ny,
        nz: hit.nz,
        radius: effRad,
        strength: effStr,
        speed: attrs.entitySpeed,
        kind: bhv,
        material: depMat,
        age: 0,
        maxAge: bhv === 'blackHole' ? 3.4 : 4.6,
        carveTimer: 0,
      });
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.0, attrs.thermalDeltaC, 30);
      this.sound.playVortex();
      return;
    }

    if (bhv === 'volcano') {
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'volcano', effRad, effStr, depMat);
      this.syncGpuVoxelLocalRegion(hit.x, hit.y, hit.z, effRad * 1.35);
      this.spawnMagmaBurst(
        hit.x + hit.nx * effRad * 0.45,
        hit.y + hit.ny * effRad * 0.45,
        hit.z + hit.nz * effRad * 0.45,
        hit.nx,
        hit.ny,
        hit.nz,
        clamp(Math.round(attrs.entityCount), 2, 12),
        effRad * 0.25,
        attrs.entitySpeed,
        false,
      );
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.2, attrs.thermalDeltaC, 35);
      this.metabolism.syncLocalTerrainPorosity(hit.x, hit.y, hit.z, effRad, this.planet);
      this.updateChunksWithLod(52);
      this.updateHighResStreaming(hit, 56);
      this.waterMeshDirty = true;
      this.sound.playBurnOrMagma();
      return;
    }

    if (bhv === 'crystalGrow') {
      const spires = clamp(Math.round(attrs.entityCount), 1, 8);
      const len = Math.max(effRad * 2.2, this.planet.voxelSize * 1.8);
      for (let k = 0; k < spires; k++) {
        const jx = k === 0 ? 0 : (Math.random() - 0.5) * 0.85;
        const jy = k === 0 ? 0 : (Math.random() - 0.5) * 0.85;
        const jz = k === 0 ? 0 : (Math.random() - 0.5) * 0.85;
        const dLen = Math.hypot(hit.nx + jx, hit.ny + jy, hit.nz + jz) || 1;
        this.planet.applyBrush(hit.x, hit.y, hit.z, 'extrude', effRad * 0.55, effStr, depMat, {
          shape: 'cylinder',
          ex: hit.x + ((hit.nx + jx) / dLen) * len,
          ey: hit.y + ((hit.ny + jy) / dLen) * len,
          ez: hit.z + ((hit.nz + jz) / dLen) * len,
        });
      }
      this.syncGpuVoxelSegmentRegion(
        hit.x,
        hit.y,
        hit.z,
        hit.x + hit.nx * len,
        hit.y + hit.ny * len,
        hit.z + hit.nz * len,
        effRad + len * 0.6,
      );
      this.metabolism.syncLocalTerrainPorosity(hit.x, hit.y, hit.z, Math.max(effRad, len), this.planet);
      this.updateChunksWithLod(48);
      this.updateHighResStreaming(hit, 56);
      this.sound.playBuild();
      return;
    }

    if (bhv === 'quake') {
      const rayDir = getRayDir();
      const faultLen = Math.max(effRad * 2.4, this.planet.baseRadius * attrs.pierceDepthRatio);
      // Tangential fault line perpendicular to strike normal
      let tx = rayDir.y * hit.nz - rayDir.z * hit.ny;
      let ty = rayDir.z * hit.nx - rayDir.x * hit.nz;
      let tz = rayDir.x * hit.ny - rayDir.y * hit.nx;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;
      this.planet.applyBrush(
        hit.x - tx * faultLen * 0.5,
        hit.y - ty * faultLen * 0.5,
        hit.z - tz * faultLen * 0.5,
        'quake',
        effRad,
        effStr,
        depMat,
        {
          shape: 'cylinder',
          ex: hit.x + tx * faultLen * 0.5,
          ey: hit.y + ty * faultLen * 0.5,
          ez: hit.z + tz * faultLen * 0.5,
          rimMaterial: rimMat ?? MaterialId.Basalt,
          jaggedNoise: 1.25,
        },
      );
      this.syncGpuVoxelSegmentRegion(
        hit.x - tx * faultLen * 0.5,
        hit.y - ty * faultLen * 0.5,
        hit.z - tz * faultLen * 0.5,
        hit.x + tx * faultLen * 0.5,
        hit.y + ty * faultLen * 0.5,
        hit.z + tz * faultLen * 0.5,
        effRad * 1.4,
      );
      this.spawnShockwave(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, effRad * 2.0, false, false);
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.updateChunksWithLod(52);
      this.updateHighResStreaming(hit, 56);
      this.sound.playExplosion(false);
      return;
    }

    if (bhv === 'terraform') {
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'paint', effRad, effStr, depMat);
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'smooth', effRad, effStr * 0.65, depMat);
      this.syncGpuVoxelLocalRegion(hit.x, hit.y, hit.z, effRad * 1.25);
      const tfCount = clamp(Math.round(attrs.entityCount), 2, 14);
      if (gpuFluidOn) {
        this.gpuMultiphaseFluid!.emitBurst(
          hit.x,
          hit.y,
          hit.z,
          hit.nx,
          hit.ny,
          hit.nz,
          FluidPhase.Water,
          tfCount * 4,
          effRad * 0.5,
          2.4 * Math.sqrt(scale),
          289,
        );
      } else {
        this.fluid.emitStream(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, tfCount, effRad * 0.5, scale);
        this.waterMeshDirty = true;
      }
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 1.6, attrs.thermalDeltaC, 25);
      this.updateChunksWithLod(40);
      this.updateHighResStreaming(hit, 48);
      this.sound.playBuild();
      return;
    }

    if (bhv === 'freezeBeam') {
      this.planet.applyBrush(hit.x, hit.y, hit.z, 'paint', effRad, effStr, MaterialId.Ice);
      this.syncGpuVoxelLocalRegion(hit.x, hit.y, hit.z, effRad * 1.1);
      this.addThermalHotspot(hit.x, hit.y, hit.z, effRad * 2.2, attrs.thermalDeltaC, 45);
      const rayDir = getRayDir();
      const beamOriginDist = Math.max(this.planet.baseRadius * 0.75, 4.0 * scale);
      this.laserBeamStart.set(
        hit.x - rayDir.x * beamOriginDist,
        hit.y - rayDir.y * beamOriginDist,
        hit.z - rayDir.z * beamOriginDist,
      );
      this.laserBeamEnd.set(hit.x, hit.y, hit.z);
      this.laserImpactPos.set(hit.x, hit.y, hit.z);
      this.laserBeamScaleRad = 0.36 * attrs.radiusMult;
      this.laserBeamActiveUntil = this.simTimeSec + 0.1;
      this.updateChunksWithLod(36);
      this.updateHighResStreaming(hit, 48);
      this.sound.playFreeze();
      return;
    }

    if (bhv === 'bore') {
      const rayDir = getRayDir();
      const boreDepth = Math.max(effRad * 3.4, this.planet.baseRadius * Math.max(attrs.pierceDepthRatio, 0.45));
      const sx = hit.x - rayDir.x * (effRad * 0.25);
      const sy = hit.y - rayDir.y * (effRad * 0.25);
      const sz = hit.z - rayDir.z * (effRad * 0.25);
      const ex = hit.x + rayDir.x * boreDepth;
      const ey = hit.y + rayDir.y * boreDepth;
      const ez = hit.z + rayDir.z * boreDepth;

      this.planet.applyBrush(sx, sy, sz, 'bore', effRad, effStr, depMat, {
        shape: 'cylinder',
        ex,
        ey,
        ez,
        rimMaterial: rimMat,
      });
      this.syncGpuVoxelSegmentRegion(sx, sy, sz, ex, ey, ez, effRad * 1.2);
      this.updateChunksWithLod(48);
      this.updateHighResStreaming(hit, 56);
      this.waterMeshDirty = true;
      this.spawnDebrisBurst(hit.x, hit.y, hit.z, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.sound.playCarve();
      return;
    }

    if (bhv === 'extrude') {
      const len = Math.max(effRad * 2.1, this.planet.voxelSize * 1.6);
      const ex = hit.x + hit.nx * len;
      const ey = hit.y + hit.ny * len;
      const ez = hit.z + hit.nz * len;
      this.planet.applyBrush(
        hit.x,
        hit.y,
        hit.z,
        'extrude',
        effRad,
        effStr * 0.9,
        depMat,
        { shape: 'cylinder', ex, ey, ez },
      );
      this.syncGpuVoxelSegmentRegion(hit.x, hit.y, hit.z, ex, ey, ez, effRad * 1.2);
      this.metabolism.syncLocalTerrainPorosity(hit.x, hit.y, hit.z, Math.max(effRad, len), this.planet);
      this.updateChunksWithLod(44);
      this.updateHighResStreaming(hit, 52);
      this.waterMeshDirty = true;
      this.sound.playBuild();
      return;
    }

    // Standard primitives: carve, build, smooth, flatten, paint
    const primitiveMode =
      bhv === 'build' || bhv === 'smooth' || bhv === 'flatten' || bhv === 'paint'
        ? bhv
        : 'carve';
    const offset = primitiveMode === 'build' ? effRad * 0.25 : 0;
    const bx = hit.x + hit.nx * offset;
    const by = hit.y + hit.ny * offset;
    const bz = hit.z + hit.nz * offset;

    this.planet.applyBrush(
      bx,
      by,
      bz,
      primitiveMode,
      effRad,
      effStr * 0.72,
      depMat,
      { rimMaterial: rimMat },
    );
    if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
      if (primitiveMode === 'carve' || primitiveMode === 'build' || primitiveMode === 'paint') {
        this.gpuVoxelPipeline.dispatchBrush(
          this.renderer,
          bx,
          by,
          bz,
          effRad,
          effStr * 0.72,
          primitiveMode,
          depMat,
        );
      }
      this.gpuVoxelPipeline.syncLocalRegionFromPlanet(this.planet, bx, by, bz, effRad);
    }
    this.metabolism.syncLocalTerrainPorosity(bx, by, bz, effRad, this.planet);
    if (primitiveMode === 'carve' || primitiveMode === 'build') {
      this.planet
        .getGeodynamicField()
        ?.applyLocalizedIsostaticUnloading(
          bx,
          by,
          bz,
          effRad,
          (primitiveMode === 'carve' ? -1 : 1) * Math.min(0.45, effStr * 0.12),
        );
    }
    this.updateChunksWithLod(36);
    this.updateHighResStreaming(hit, 48);
    this.waterMeshDirty = true;
    this.gravityMassGridDirty = true;

    if (primitiveMode === 'carve') {
      this.spawnDebrisBurst(bx, by, bz, hit.nx, hit.ny, hit.nz, attrs.debrisCount);
      this.sound.playCarve();
    } else {
      this.sound.playBuild();
    }
  }

  private updateExplorerPhysics(dt: number): void {
    const params = this.getGravityParams();
    const scale = this.getPlanetScale();
    const metrics = this.getPlayerMetrics();
    const coreGuardR = this.planet.baseRadius * 0.08;
    const locoMode: PlayerLocomotionMode = this.config.locomotionMode ?? 'walk_jetpack';
    const speedMult = clamp(this.config.fpsSpeedMult ?? 1.0, 0.05, 10.0);

    const radialUp = resolveSphericalCoreUp(
      [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      [this.playerUp.x, this.playerUp.y, this.playerUp.z],
      coreGuardR,
    );

    if (locoMode === 'xyz_ortho') {
      // Smoothly align explorer up-reference with global +Y Cartesian engineering axis
      this._v1.set(0, 1, 0);
      this.playerUp.lerp(this._v1, 1 - Math.exp(-10 * dt)).normalize();
      if (this.playerUp.lengthSq() < 0.5) this.playerUp.set(0, 1, 0);
    } else {
      const dotUp =
        this.playerUp.x * radialUp[0] +
        this.playerUp.y * radialUp[1] +
        this.playerUp.z * radialUp[2];
      if (dotUp > 0.996) {
        this.playerUp.set(radialUp[0], radialUp[1], radialUp[2]);
      } else {
        this._v1.set(radialUp[0], radialUp[1], radialUp[2]);
        this.playerUp.lerp(this._v1, 1 - Math.exp(-12 * dt)).normalize();
      }
    }

    const activeUp: [number, number, number] = [this.playerUp.x, this.playerUp.y, this.playerUp.z];
    const bodyBasis = transportCameraForwardOnSphere(
      activeUp,
      [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z],
      0,
    );
    this.playerFwd.set(bodyBasis.forward[0], bodyBasis.forward[1], bodyBasis.forward[2]);
    this.playerRight.set(bodyBasis.right[0], bodyBasis.right[1], bodyBasis.right[2]);

    let keyYawDelta = 0;
    if (this.keys.has('KeyQ')) keyYawDelta += 1.9 * dt;
    if (this.keys.has('KeyE')) keyYawDelta -= 1.9 * dt;
    let keyPitchPx = 0;
    if (this.keys.has('BracketLeft')) keyPitchPx -= 260 * dt;
    if (this.keys.has('BracketRight')) keyPitchPx += 260 * dt;
    if (Math.abs(keyPitchPx) > 1e-4) {
      this.nudgeCameraLook(0, keyPitchPx);
    }

    // Decoupled from camera.position: transport persistent explorerCamFwd strictly around activeUp
    const camBasis = transportCameraForwardOnSphere(
      activeUp,
      [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
      keyYawDelta,
    );
    this.explorerCamFwd.set(camBasis.forward[0], camBasis.forward[1], camBasis.forward[2]);
    this._v1.copy(this.explorerCamFwd);
    this._v2.set(camBasis.right[0], camBasis.right[1], camBasis.right[2]);

    let moveF = this.virtualMoveY + this.gamepadMoveY;
    let moveR = this.virtualMoveX + this.gamepadMoveX;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) moveF += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) moveF -= 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) moveR += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) moveR -= 1;
    moveF = clamp(moveF, -1, 1);
    moveR = clamp(moveR, -1, 1);

    const descendHeld =
      matchesActionKey(this.keys, this.config.keyBindings, 'descend', ['ControlRight', 'KeyZ']) ||
      this.virtualDown ||
      this.gamepadDescend;
    const ascendHeld =
      matchesActionKey(this.keys, this.config.keyBindings, 'jump') ||
      this.virtualUp ||
      this.gamepadAscend;
    const shiftHeld =
      matchesActionKey(this.keys, this.config.keyBindings, 'sprint', ['ShiftRight']) ||
      this.gamepadSprint;

    this.jetpackActive = false;

    if (locoMode === 'vector_flight') {
      // 3D Look-Vector 6DoF flight aligned to camera aim direction
      const aimPitch =
        this.config.cameraMode === 'firstPerson'
          ? clamp(this.firstPersonPitch, -1.42, 1.48)
          : clamp(-this.camPitch, -1.32, 1.28);
      const cosP = Math.cos(aimPitch);
      const sinP = Math.sin(aimPitch);
      const lookDir: [number, number, number] = [
        this._v1.x * cosP + activeUp[0] * sinP,
        this._v1.y * cosP + activeUp[1] * sinP,
        this._v1.z * cosP + activeUp[2] * sinP,
      ];
      const lLen = Math.hypot(lookDir[0], lookDir[1], lookDir[2]) || 1;
      lookDir[0] /= lLen;
      lookDir[1] /= lLen;
      lookDir[2] /= lLen;

      // Orthogonal up perpendicular to 3D lookDir & camRight
      const camRight: [number, number, number] = [this._v2.x, this._v2.y, this._v2.z];
      const orthoUp: [number, number, number] = [
        camRight[1] * lookDir[2] - camRight[2] * lookDir[1],
        camRight[2] * lookDir[0] - camRight[0] * lookDir[2],
        camRight[0] * lookDir[1] - camRight[1] * lookDir[0],
      ];
      const oLen = Math.hypot(orthoUp[0], orthoUp[1], orthoUp[2]) || 1;
      orthoUp[0] /= oLen;
      orthoUp[1] /= oLen;
      orthoUp[2] /= oLen;

      const moveU = (ascendHeld ? 1 : 0) - (descendHeld ? 1 : 0);
      const flightBase = Math.max(metrics.walkSpeed * 2.2, 6.5 * scale) * speedMult;
      const stepRes = computeVectorFlightVelocityStep({
        prevVel: [this.playerVel.x, this.playerVel.y, this.playerVel.z],
        lookDir,
        rightDir: camRight,
        upDir: orthoUp,
        moveForward: moveF,
        moveRight: moveR,
        moveUp: moveU,
        boost: shiftHeld,
        baseSpeed: flightBase,
        dt,
      });
      this.playerVel.set(stepRes.vel[0], stepRes.vel[1], stepRes.vel[2]);
      this.jetpackActive = stepRes.thrusting;
      this.jumpQueued = false;

      if (stepRes.thrusting) {
        const horizWish = this._v3
          .set(0, 0, 0)
          .addScaledVector(this._v1, moveF)
          .addScaledVector(this._v2, moveR);
        if (horizWish.lengthSq() > 0.01) {
          horizWish.normalize();
          this.playerFwd.lerp(horizWish, 1 - Math.exp(-10 * dt)).normalize();
        } else {
          this.playerFwd.lerp(this._v1, 1 - Math.exp(-8 * dt)).normalize();
        }
      } else if (this.config.cameraMode === 'firstPerson') {
        this.playerFwd.copy(this._v1);
      }
    } else if (locoMode === 'xyz_ortho') {
      // World Cartesian +X/-X, +Y/-Y, +Z/-Z orthogonal CAD flight
      const inputX = clamp(moveR + this.virtualOrthoX, -1, 1);
      const inputY = clamp((ascendHeld ? 1 : 0) - (descendHeld ? 1 : 0) + this.virtualOrthoY, -1, 1);
      const inputZ = clamp(-moveF + this.virtualOrthoZ, -1, 1);

      const flightBase = Math.max(metrics.walkSpeed * 2.2, 6.5 * scale) * speedMult;
      const stepRes = computeXyzOrthoFlightStep({
        prevVel: [this.playerVel.x, this.playerVel.y, this.playerVel.z],
        inputX,
        inputY,
        inputZ,
        boost: shiftHeld,
        baseSpeed: flightBase,
        dt,
      });
      this.playerVel.set(stepRes.vel[0], stepRes.vel[1], stepRes.vel[2]);
      this.jetpackActive = stepRes.thrusting;
      this.jumpQueued = false;

      const horizLen = Math.hypot(inputX, inputZ);
      if (horizLen > 0.005) {
        this._v3.set(inputX / horizLen, 0, inputZ / horizLen);
        this.playerFwd.lerp(this._v3, 1 - Math.exp(-12 * dt)).normalize();
      } else if (this.config.cameraMode === 'firstPerson') {
        this.playerFwd.copy(this._v1);
      }
    } else {
      // Default: 'walk_jetpack' (Spherical surface gravity walk + jump + continuous jetpack)
      const gCfg = resolveGamepadConfig(this.config.gamepadConfig);
      let keyR = 0;
      let keyF = 0;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) keyF += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) keyF -= 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) keyR += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) keyR -= 1;
      const nonGpR = clamp(this.virtualMoveX + keyR, -1, 1);
      const nonGpF = clamp(this.virtualMoveY + keyF, -1, 1);
      const nonGpActive = Math.hypot(nonGpR, nonGpF) > 0.04;
      const usePhysicalScheme = this.gamepadMoveActive && !nonGpActive;
      const maxWalkSpeed = metrics.walkSpeed * speedMult;

      let desireVx = 0;
      let desireVy = 0;
      let desireVz = 0;
      let desireActive = false;
      let accelRate = this.playerGrounded ? 16 : 6.5;
      let brakeRate = this.playerGrounded ? 16 : 1.5;
      let useSurfaceTangent = false;
      let directDispX = 0;
      let directDispY = 0;
      let directDispZ = 0;
      let hasDirectDisp = false;
      let extraStepLift = 0;

      if (usePhysicalScheme) {
        if (this.camera) {
          this.camera.getWorldDirection(this._gpLiveCamFwd);
        } else {
          this._gpLiveCamFwd.copy(this.explorerCamFwd);
        }
        const physStep = computePhysicalGamepadMovementStep({
          scheme: resolveGamepadMovementScheme(gCfg.movementScheme),
          inputX: this.gamepadMoveX,
          inputY: this.gamepadMoveY,
          rawX: this.gamepadRawCanonX,
          rawY: this.gamepadRawCanonY,
          deadzone: gCfg.deadzone,
          maxWalkSpeed,
          dt,
          grounded: this.playerGrounded,
          walkPhase: this.walkPhase,
          camPitchRad: this.config.cameraMode === 'firstPerson' ? this.firstPersonPitch : this.camPitch,
          up: activeUp,
          surfaceNormal: [
            this.lastPlayerSurfaceNormal.x,
            this.lastPlayerSurfaceNormal.y,
            this.lastPlayerSurfaceNormal.z,
          ],
          explorerCamFwd: [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
          liveCameraForward: [this._gpLiveCamFwd.x, this._gpLiveCamFwd.y, this._gpLiveCamFwd.z],
          playerFwd: [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z],
        });

        desireActive = physStep.active;
        desireVx = physStep.targetVel[0];
        desireVy = physStep.targetVel[1];
        desireVz = physStep.targetVel[2];
        useSurfaceTangent = physStep.useSurfaceTangent && this.playerGrounded;
        extraStepLift = physStep.extraUpVelocity;

        if (this.playerGrounded) {
          accelRate = physStep.accelRate;
          brakeRate = physStep.brakeRate;
        } else {
          accelRate = Math.max(6.5, physStep.accelRate * 0.45);
          brakeRate = 1.5;
        }

        if (Math.abs(physStep.camYawDeltaRad) > 1e-6) {
          const carveRot = transportCameraForwardOnSphere(
            activeUp,
            [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
            physStep.camYawDeltaRad,
          );
          this.explorerCamFwd.set(carveRot.forward[0], carveRot.forward[1], carveRot.forward[2]);
        }

        if (physStep.desiredBodyFwd) {
          this._v3.set(
            physStep.desiredBodyFwd[0],
            physStep.desiredBodyFwd[1],
            physStep.desiredBodyFwd[2],
          );
          this.playerFwd.lerp(this._v3, 1 - Math.exp(-physStep.bodyTurnRateScale * dt)).normalize();
        } else if (this.config.cameraMode === 'firstPerson') {
          this.playerFwd.copy(this._v1);
        }

        const dMag = Math.hypot(
          physStep.directDisplacement[0],
          physStep.directDisplacement[1],
          physStep.directDisplacement[2],
        );
        if (dMag > 1e-8) {
          hasDirectDisp = true;
          directDispX = physStep.directDisplacement[0];
          directDispY = physStep.directDisplacement[1];
          directDispZ = physStep.directDisplacement[2];
        }
      } else {
        // Unified camera-relative pure-velocity locomotion for virtual touch pad & WASD keyboard
        const moveSample = combineMoveInputs(moveR, moveF, 0, 0);
        const desiredMove = computeCameraRelativeMoveVelocity(
          moveSample,
          [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
          activeUp,
          maxWalkSpeed,
        );
        desireActive = desiredMove.active;
        desireVx = desiredMove.vx;
        desireVy = desiredMove.vy;
        desireVz = desiredMove.vz;
        if (desiredMove.active) {
          this._v3.set(desiredMove.dirX, desiredMove.dirY, desiredMove.dirZ);
          this.playerFwd.lerp(this._v3, 1 - Math.exp(-14 * dt)).normalize();
        } else if (this.config.cameraMode === 'firstPerson') {
          this.playerFwd.copy(this._v1);
        }
      }

      computeGravityVector(
        this.playerPos.x,
        this.playerPos.y,
        this.playerPos.z,
        params,
        this._grav,
      );
      const gScaleEff = metrics.gravityAccelScale;
      if (!this.playerGrounded || this.jumpQueued || shiftHeld || ascendHeld) {
        this.playerVel.x += this._grav.x * gScaleEff * dt;
        this.playerVel.y += this._grav.y * gScaleEff * dt;
        this.playerVel.z += this._grav.z * gScaleEff * dt;
      }

      if (this.jumpQueued && this.playerGrounded) {
        this.playerVel.addScaledVector(this.playerUp, metrics.jumpSpeed);
        this.playerGrounded = false;
        this.squashY = 1.24;
        this.sound.playJump();
      }
      this.jumpQueued = false;

      if (shiftHeld || ascendHeld) {
        this.playerVel.addScaledVector(this.playerUp, metrics.jetpackThrust * dt);
        this.playerGrounded = false;
        this.jetpackActive = true;
      } else if (descendHeld && !this.playerGrounded) {
        this.playerVel.addScaledVector(this.playerUp, -metrics.jetpackThrust * 0.75 * dt);
      }

      const projAxis = useSurfaceTangent ? this.lastPlayerSurfaceNormal : this.playerUp;
      const radialSpeed = this.playerVel.dot(projAxis);
      const curTanX = this.playerVel.x - projAxis.x * radialSpeed;
      const curTanY = this.playerVel.y - projAxis.y * radialSpeed;
      const curTanZ = this.playerVel.z - projAxis.z * radialSpeed;

      if (hasDirectDisp) {
        const upVelBefore = this.playerVel.dot(this.playerUp);
        this._v4.set(desireVx, desireVy, desireVz);
        this.playerPos.x += directDispX;
        this.playerPos.y += directDispY;
        this.playerPos.z += directDispZ;
        if (!this.playerGrounded) {
          this.playerPos.addScaledVector(this.playerUp, upVelBefore * dt);
        }
        this.playerVel.copy(this._v4);
        if (!this.playerGrounded) {
          this.playerVel.addScaledVector(this.playerUp, upVelBefore);
        }
      } else {
        const nextTan = stepVelocityTowards(
          [curTanX, curTanY, curTanZ],
          [desireVx, desireVy, desireVz],
          desireActive,
          accelRate,
          brakeRate,
          dt,
        );
        this._v4.set(nextTan[0], nextTan[1], nextTan[2]);
        const upVelKeep = this.playerGrounded && !useSurfaceTangent ? 0 : radialSpeed;
        this.playerVel.copy(this._v4).addScaledVector(projAxis, upVelKeep);
        if (extraStepLift > 0 && this.playerGrounded) {
          this.playerPos.addScaledVector(this.playerUp, extraStepLift * dt);
        }
      }
      if (desireActive) {
        this.walkPhase += (this._v4.length() / Math.max(metrics.charScale, 1e-12)) * dt * 2.2;
      }

      const maxVel = Math.max(24 * scale * gScaleEff, maxWalkSpeed * 3.5);
      if (this.playerVel.length() > maxVel) {
        this.playerVel.setLength(maxVel);
      }

      if (!hasDirectDisp) {
        this.playerPos.addScaledVector(this.playerVel, dt);
      }
    }

    if (locoMode !== 'walk_jetpack') {
      this.playerPos.addScaledVector(this.playerVel, dt);
    }
    const maxAtmo =
      locoMode === 'walk_jetpack'
        ? this.planet.baseRadius + Math.max(10.0 * scale, metrics.charScale * 4.5)
        : this.planet.baseRadius + Math.max(95.0 * scale, metrics.charScale * 24.0);
    if (this.playerPos.length() > maxAtmo) {
      this.playerPos.setLength(maxAtmo);
      const outDot = this.playerVel.dot(this._v4.copy(this.playerPos).normalize());
      if (outDot > 0) {
        this.playerVel.addScaledVector(this._v4, -outDot);
      }
    }

    const wasGrounded = this.playerGrounded;
    const contactPos: [number, number, number] = [
      this.playerPos.x,
      this.playerPos.y,
      this.playerPos.z,
    ];
    const contactVel: [number, number, number] = [
      this.playerVel.x,
      this.playerVel.y,
      this.playerVel.z,
    ];
    const contactRes = resolveScaledSurfaceContact({
      pos: contactPos,
      vel: contactVel,
      up: [this.playerUp.x, this.playerUp.y, this.playerUp.z],
      footRadius: metrics.footRadius,
      wasGrounded,
      allowGroundSnap: locoMode === 'walk_jetpack' && !this.jetpackActive && !this.tractorGrabbedPlayer,
      sampleDensityAndNormal: (x, y, z, outN) =>
        this.planet.sampleDensityAndNormal(x, y, z, outN),
      sampleDensity: (x, y, z) => this.planet.sampleDensity(x, y, z),
      findSurfaceRadiusAlongRay: (dx, dy, dz) =>
        this.planet.findSurfaceRadiusAlongRay(dx, dy, dz),
    });
    this.playerPos.set(contactPos[0], contactPos[1], contactPos[2]);
    this.playerVel.set(contactVel[0], contactVel[1], contactVel[2]);
    this.playerGrounded = contactRes.grounded;
    if (contactRes.grounded) {
      this.lastPlayerSurfaceNormal
        .set(contactRes.normal[0], contactRes.normal[1], contactRes.normal[2])
        .normalize();
    } else {
      this.lastPlayerSurfaceNormal.copy(this.playerUp);
    }
    if (
      locoMode === 'walk_jetpack' &&
      !wasGrounded &&
      contactRes.grounded &&
      contactRes.impactSpeed > 2.2 * Math.sqrt(Math.max(metrics.charScale, 1e-10)) * metrics.gravityAccelScale
    ) {
      this.squashY = 0.78;
    }

    this.squashY += (1.0 - this.squashY) * (1 - Math.exp(-14 * dt));
    this.syncPlayerTransform();
  }

  private syncPlayerTransform(): void {
    const metrics = this.getPlayerMetrics();
    const charScale = metrics.charScale;
    this.playerGroup.position.copy(this.playerPos);
    this.playerGroup.visible =
      this.hasWorld && this.phase !== 'title' && this.config.cameraMode !== 'firstPerson';

    this._v1.crossVectors(this.playerFwd, this.playerUp).normalize();
    this._v2.crossVectors(this.playerUp, this._v1).normalize();
    this._m4.makeBasis(this._v1, this.playerUp, this._v2.negate());
    this.playerGroup.quaternion.setFromRotationMatrix(this._m4);

    const invSq = 1 / Math.sqrt(Math.max(0.5, this.squashY));
    this.playerGroup.scale.set(
      invSq * charScale,
      this.squashY * charScale,
      invSq * charScale,
    );

    const swing = this.playerGrounded ? Math.sin(this.walkPhase) * 0.45 : 0.2;
    this.playerLeftLeg.rotation.x = swing;
    this.playerRightLeg.rotation.x = -swing;
    this.playerLeftArm.rotation.x = -swing * 0.7;
    this.playerRightArm.rotation.x = swing * 0.7;
  }

  private updateFpsCamera(dt: number): void {
    const scale = this.getPlanetScale();
    const unlocked = Boolean(this.config.orbitCameraUnlocked);
    let keyPitchPx = 0;
    if (this.keys.has('BracketLeft')) keyPitchPx -= 260 * dt;
    if (this.keys.has('BracketRight')) keyPitchPx += 260 * dt;
    if (Math.abs(keyPitchPx) > 1e-4) {
      this.nudgeCameraLook(0, keyPitchPx);
    }

    if (unlocked) {
      this._v1.copy(this.fpsFwdVec).normalize();
      this._v4.copy(this.fpsUpVec).normalize();
      this._v2.crossVectors(this._v1, this._v4).normalize(); // right
    } else {
      const cosP = Math.cos(this.fpsPitch);
      const lookX = -Math.sin(this.fpsYaw) * cosP;
      const lookY = Math.sin(this.fpsPitch);
      const lookZ = -Math.cos(this.fpsYaw) * cosP;
      this._v1.set(lookX, lookY, lookZ).normalize(); // forward
      this._v2.set(Math.cos(this.fpsYaw), 0, -Math.sin(this.fpsYaw)).normalize(); // right
      this._v4.set(0, 1, 0);
    }

    let mf = this.virtualMoveY + this.gamepadMoveY;
    let mr = this.virtualMoveX + this.gamepadMoveX;
    let mu =
      (this.virtualUp || this.gamepadAscend ? 1 : 0) -
      (this.virtualDown || this.gamepadDescend ? 1 : 0);
    if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) mf += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) mf -= 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) mr += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) mr -= 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'jump', ['KeyE'])) mu += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'descend', ['KeyC', 'KeyQ'])) mu -= 1;
    mf = clamp(mf, -1, 1);
    mr = clamp(mr, -1, 1);

    const boost =
      matchesActionKey(this.keys, this.config.keyBindings, 'sprint', ['ShiftRight']) ||
      this.gamepadSprint
        ? 2.2
        : 1.0;
    const spd = this.fpsSpeed * boost * clamp(this.config.fpsSpeedMult ?? 1.0, 0.05, 10.0);

    this._v3
      .set(0, 0, 0)
      .addScaledVector(this._v1, mf)
      .addScaledVector(this._v2, mr)
      .addScaledVector(this._v4, mu);
    if (this._v3.lengthSq() > 2.5e-5) {
      if (this._v3.lengthSq() > 1) this._v3.normalize();
      this._v3.multiplyScalar(spd * dt);
      this.fpsPos.add(this._v3);
      const maxFpsDist = 70 * scale;
      if (this.fpsPos.length() > maxFpsDist) {
        this.fpsPos.setLength(maxFpsDist);
      }
    }

    const dampMult = clamp(this.config.cameraDamping ?? 1.0, 0.25, 3.0);
    const damp = 1 - Math.exp(-16 * dampMult * dt);
    this.camPosSmooth.lerp(this.fpsPos, damp);
    this._v3.copy(this.fpsPos).add(this._v1);
    this.camLookSmooth.lerp(this._v3, damp);

    this.camera.position.copy(this.camPosSmooth);
    this.lerpCameraUpSafe(this._v4, 1 - Math.exp(-12 * dampMult * dt));
    this.camera.lookAt(this.camLookSmooth);
  }

  private lerpCameraUpSafe(targetUp: THREE.Vector3, alpha: number): void {
    if (this.camera.up.dot(targetUp) < -0.92) {
      this.camera.up.copy(targetUp);
    } else {
      this.camera.up.lerp(targetUp, alpha);
      if (this.camera.up.lengthSq() < 1e-6) {
        this.camera.up.copy(targetUp);
      } else {
        this.camera.up.normalize();
      }
    }
  }

  private updateDetailCamera(dt: number): void {
    const scale = this.getPlanetScale();

    let moveF = clamp(this.virtualMoveY + this.gamepadMoveY, -1, 1);
    let moveR = clamp(this.virtualMoveX + this.gamepadMoveX, -1, 1);
    if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) moveF += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) moveF -= 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) moveR += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) moveR -= 1;
    moveF = clamp(moveF, -1, 1);
    moveR = clamp(moveR, -1, 1);

    let keyYaw = 0;
    if (this.keys.has('KeyQ')) keyYaw += 1.6 * dt;
    if (this.keys.has('KeyE')) keyYaw -= 1.6 * dt;

    let basis = transportCameraForwardOnSphere(
      [this.detailNormal.x, this.detailNormal.y, this.detailNormal.z],
      [this.detailBasisFwd.x, this.detailBasisFwd.y, this.detailBasisFwd.z],
      keyYaw,
    );
    this.detailBasisFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);

    const detailInput = combineMoveInputs(moveR, moveF, 0, 0);
    if (detailInput.active) {
      const panSpeed = computeDetailPanSpeed(
        this.detailViewDist,
        this.planet.nativeVoxelSize,
        clampDetailJoystickSensitivity(this.config.detailJoystickSensitivity),
      );
      const panVel = computeCameraRelativeMoveVelocity(
        detailInput,
        [basis.forward[0], basis.forward[1], basis.forward[2]],
        [this.detailNormal.x, this.detailNormal.y, this.detailNormal.z],
        panSpeed,
      );
      this.detailTarget.x += panVel.vx * dt;
      this.detailTarget.y += panVel.vy * dt;
      this.detailTarget.z += panVel.vz * dt;

      const rLen = this.detailTarget.length();
      if (rLen > 1e-4) {
        const rx = this.detailTarget.x / rLen;
        const ry = this.detailTarget.y / rLen;
        const rz = this.detailTarget.z / rLen;
        const surfR = this.planet.findSurfaceRadiusAlongRay(rx, ry, rz);
        this.detailTarget.set(rx * surfR, ry * surfR, rz * surfR);
        this.detailNormal.set(rx, ry, rz);
        basis = transportCameraForwardOnSphere(
          [rx, ry, rz],
          [this.detailBasisFwd.x, this.detailBasisFwd.y, this.detailBasisFwd.z],
          0,
        );
        this.detailBasisFwd.set(basis.forward[0], basis.forward[1], basis.forward[2]);
      }
    }

    this.detailOptics = computeDetailCameraOptics(
      this.detailViewDist,
      this.planet.baseRadius,
      this.planet.nativeVoxelSize,
      55,
    );

    const cosP = Math.cos(this.detailPitch);
    const dirToCam = this._v1
      .set(0, 0, 0)
      .addScaledVector(this.detailNormal, Math.sin(this.detailPitch))
      .addScaledVector(this.detailBasisFwd, -cosP)
      .normalize();

    let safeDist = this.detailOptics.physicalDist;
    const rayStartOffset = Math.max(this.planet.nativeVoxelSize * 2.5, 0.04 * scale);
    const occHit = this.planet.raycastTerrain(
      this.detailTarget.x + this.detailNormal.x * rayStartOffset,
      this.detailTarget.y + this.detailNormal.y * rayStartOffset,
      this.detailTarget.z + this.detailNormal.z * rayStartOffset,
      dirToCam.x,
      dirToCam.y,
      dirToCam.z,
      safeDist,
    );
    if (occHit.hit && occHit.distance < safeDist) {
      safeDist = Math.max(this.planet.nativeVoxelSize * 4.5, occHit.distance * 0.82);
    }

    const desiredPos = this._v2
      .copy(this.detailTarget)
      .addScaledVector(dirToCam, safeDist);

    const minSurfaceClear = Math.max(this.planet.nativeVoxelSize * 3.0, 0.06 * scale);
    const dCam = this.planet.sampleDensityAndNormal(
      desiredPos.x,
      desiredPos.y,
      desiredPos.z,
      this._normalArr,
    );
    if (dCam > -minSurfaceClear) {
      const push = dCam + minSurfaceClear;
      desiredPos.x += this._normalArr[0] * push;
      desiredPos.y += this._normalArr[1] * push;
      desiredPos.z += this._normalArr[2] * push;
    }

    const damp = 1 - Math.exp(-15 * dt);
    this.camPosSmooth.lerp(desiredPos, damp);
    this.camLookSmooth.lerp(this.detailTarget, damp);

    if (Math.abs(this.camera.fov - this.detailOptics.fovDeg) > 0.05) {
      this.camera.fov = this.detailOptics.fovDeg;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPosSmooth);
    this.camera.up.lerp(this.detailNormal, 1 - Math.exp(-10 * dt)).normalize();
    this.camera.lookAt(this.camLookSmooth);
  }

  private updateLandingCamera(dt: number, allowPlayerPhysics = true): void {
    const scale = this.getPlanetScale();
    this.lastLandingPhysicsMs = 0;

    if (this.landingStage === 'selecting') {
      let yawDelta = this.virtualMoveX + this.gamepadMoveX;
      let pitchDelta = this.virtualMoveY + this.gamepadMoveY;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) yawDelta -= 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) yawDelta += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) pitchDelta += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) pitchDelta -= 1;
      yawDelta = clamp(yawDelta, -1, 1);
      pitchDelta = clamp(pitchDelta, -1, 1);

      const orbitInput = combineMoveInputs(yawDelta, pitchDelta, 0, 0);
      const orbNext = applyTurntableOrbitRotation(
        Boolean(this.config.orbitCameraUnlocked),
        [this.landingOrbitDir.x, this.landingOrbitDir.y, this.landingOrbitDir.z],
        [this.landingOrbitUpVec.x, this.landingOrbitUpVec.y, this.landingOrbitUpVec.z],
        this.landingOrbitYaw,
        this.landingOrbitPitch,
        orbitInput.x * 1.4 * dt,
        orbitInput.y * 1.1 * dt,
        -1.35,
        1.35,
      );
      this.landingOrbitDir.set(orbNext.radial[0], orbNext.radial[1], orbNext.radial[2]);
      this.landingOrbitUpVec.set(orbNext.up[0], orbNext.up[1], orbNext.up[2]);
      this.landingOrbitYaw = orbNext.yawRad;
      this.landingOrbitPitch = orbNext.pitchRad;
      const rx = orbNext.radial[0];
      const ry = orbNext.radial[1];
      const rz = orbNext.radial[2];

      const desired = this._v1.set(
        this.landingOrbitDist * rx + this.orbitPanOffset.x,
        this.landingOrbitDist * ry + this.orbitPanOffset.y,
        this.landingOrbitDist * rz + this.orbitPanOffset.z,
      );
      const damp = 1 - Math.exp(-10 * dt);
      this.camPosSmooth.lerp(desired, damp);
      this.camLookSmooth.lerp(this.orbitPanOffset, damp);
      this.camera.position.copy(this.camPosSmooth);
      this.lerpCameraUpSafe(this.landingOrbitUpVec, 1 - Math.exp(-12 * dt));
      this.camera.lookAt(this.camLookSmooth);
      return;
    }

    if (this.landingStage === 'descending') {
      this.landingDescentT = Math.min(1, this.landingDescentT + dt / 0.95);
      const pose = evaluateLandingDescentPose(
        this.landingDescentT,
        [
          this.landingDescentStartPos.x,
          this.landingDescentStartPos.y,
          this.landingDescentStartPos.z,
        ],
        [
          this.landingDescentEndPos.x,
          this.landingDescentEndPos.y,
          this.landingDescentEndPos.z,
        ],
        [this.landingSite.x, this.landingSite.y, this.landingSite.z],
        [
          this.landingDescentEndLook.x,
          this.landingDescentEndLook.y,
          this.landingDescentEndLook.z,
        ],
      );
      this.camPosSmooth.set(pose.pos[0], pose.pos[1], pose.pos[2]);
      this.camLookSmooth.set(pose.look[0], pose.look[1], pose.look[2]);
      this.camera.position.copy(this.camPosSmooth);
      this.camera.up.lerp(this.landingNormal, 1 - Math.exp(-7 * dt)).normalize();
      this.camera.lookAt(this.camLookSmooth);

      if (pose.done) {
        this.landingStage = 'landed';
        this.landingPos.copy(this.landingDescentEndPos);
        this.landingVel.set(0, 0, 0);
        this.landingUp.copy(this.landingNormal);
        this.landingPitch = -0.04;
        this.landingGrounded = false;
      }
      return;
    }

    // Stage 3: 'landed' -> Planetary gravity-aligned surface FPS walk (with core-pass guard)
    const coreUp = resolveSphericalCoreUp(
      [this.landingPos.x, this.landingPos.y, this.landingPos.z],
      [this.landingUp.x, this.landingUp.y, this.landingUp.z],
      this.planet.baseRadius * 0.08,
    );
    this.landingUp.set(coreUp[0], coreUp[1], coreUp[2]);
    const landedBasis = transportCameraForwardOnSphere(
      coreUp,
      [this.landingFwd.x, this.landingFwd.y, this.landingFwd.z],
      0,
    );
    this.landingFwd.set(landedBasis.forward[0], landedBasis.forward[1], landedBasis.forward[2]);
    const rightVec = this._v4.set(landedBasis.right[0], landedBasis.right[1], landedBasis.right[2]);

    if (this.keys.has('KeyQ')) {
      this.landingFwd.applyAxisAngle(this.landingUp, 1.8 * dt).normalize();
    }
    if (this.keys.has('KeyE')) {
      this.landingFwd.applyAxisAngle(this.landingUp, -1.8 * dt).normalize();
    }
    let keyPitchPx = 0;
    if (this.keys.has('BracketLeft')) keyPitchPx -= 260 * dt;
    if (this.keys.has('BracketRight')) keyPitchPx += 260 * dt;
    if (Math.abs(keyPitchPx) > 1e-4) {
      this.nudgeCameraLook(0, keyPitchPx);
    }

    if (allowPlayerPhysics) {
      const lpT0 = performance.now();
      let mf = this.virtualMoveY + this.gamepadMoveY;
      let mr = this.virtualMoveX + this.gamepadMoveX;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) mf += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) mf -= 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) mr += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) mr -= 1;
      mf = clamp(mf, -1, 1);
      mr = clamp(mr, -1, 1);

      const landInput = combineMoveInputs(mr, mf, 0, 0);
      const sprint =
        matchesActionKey(this.keys, this.config.keyBindings, 'sprint', ['ShiftRight']) ||
        this.gamepadSprint
          ? 1.85
          : 1.0;
      const walkSpd = Math.min(this.fpsSpeed, 14 * scale) * sprint;
      const landMove = computeCameraRelativeMoveVelocity(
        landInput,
        [this.landingFwd.x, this.landingFwd.y, this.landingFwd.z],
        [this.landingUp.x, this.landingUp.y, this.landingUp.z],
        walkSpd,
      );

      const params = this.getGravityParams();
      computeGravityVector(
        this.landingPos.x,
        this.landingPos.y,
        this.landingPos.z,
        params,
        this._grav,
      );
      this.landingVel.x += this._grav.x * dt;
      this.landingVel.y += this._grav.y * dt;
      this.landingVel.z += this._grav.z * dt;

      if (this.landingJumpQueued && this.landingGrounded) {
        const jumpSpd = 6.8 * Math.sqrt(Math.max(0.08, this.config.gravityScale * scale));
        this.landingVel.addScaledVector(this.landingUp, jumpSpd);
        this.landingGrounded = false;
        this.sound.playJump();
      }
      this.landingJumpQueued = false;

      const radialV = this.landingVel.dot(this.landingUp);
      const curTanX = this.landingVel.x - this.landingUp.x * radialV;
      const curTanY = this.landingVel.y - this.landingUp.y * radialV;
      const curTanZ = this.landingVel.z - this.landingUp.z * radialV;
      const nextTan = stepVelocityTowards(
        [curTanX, curTanY, curTanZ],
        [landMove.vx, landMove.vy, landMove.vz],
        landMove.active,
        this.landingGrounded ? 15 : 5.5,
        this.landingGrounded ? 15 : 1.5,
        dt,
      );
      this.landingVel.set(nextTan[0], nextTan[1], nextTan[2]).addScaledVector(this.landingUp, radialV);
      this.landingPos.addScaledVector(this.landingVel, dt);

      // Collide feet against voxel terrain keeping eye height clear above ground
      const eyeHeight = Math.max(1.65 * scale, this.planet.nativeVoxelSize * 4);
      const footClear = eyeHeight * 0.85;
      const footCheckPos = this._v1
        .copy(this.landingPos)
        .addScaledVector(this.landingUp, -footClear);
      const dGround = this.planet.sampleDensityAndNormal(
        footCheckPos.x,
        footCheckPos.y,
        footCheckPos.z,
        this._normalArr,
      );
      this.landingGrounded = false;
      const stepRadius = Math.max(0.28 * scale, this.planet.nativeVoxelSize * 1.5);
      if (dGround > -stepRadius) {
        const pen = dGround + stepRadius;
        const nx = this._normalArr[0];
        const ny = this._normalArr[1];
        const nz = this._normalArr[2];
        this.landingPos.x += nx * pen;
        this.landingPos.y += ny * pen;
        this.landingPos.z += nz * pen;
        this._v2.set(nx, ny, nz);
        const vn = this.landingVel.dot(this._v2);
        if (vn < 0) {
          this.landingVel.addScaledVector(this._v2, -vn);
        }
        if (this._v2.dot(this.landingUp) > 0.3) {
          this.landingGrounded = true;
        }
      }
      this.lastLandingPhysicsMs = performance.now() - lpT0;
    } else {
      this.landingJumpQueued = false;
    }

    const lookDir = this._v2
      .copy(this.landingFwd)
      .multiplyScalar(Math.cos(this.landingPitch))
      .addScaledVector(this.landingUp, Math.sin(this.landingPitch))
      .normalize();

    const damp = 1 - Math.exp(-18 * dt);
    this.camPosSmooth.lerp(this.landingPos, damp);
    this._v1.copy(this.landingPos).add(lookDir);
    this.camLookSmooth.lerp(this._v1, damp);

    this.camera.position.copy(this.camPosSmooth);
    this.camera.up.lerp(this.landingUp, 1 - Math.exp(-12 * dt)).normalize();
    this.camera.lookAt(this.camLookSmooth);
  }

  private updatePerspectiveCamera(dt: number): void {
    const scale = this.getPlanetScale();
    const unlocked = Boolean(this.config.orbitCameraUnlocked);

    // Free CAD target panning via WASD / Space / C
    const offsetDir = unlocked
      ? this._v1.copy(this.perspDir).normalize()
      : this._v1
          .set(
            Math.cos(this.perspPitch) * Math.cos(this.perspYaw),
            Math.sin(this.perspPitch),
            Math.cos(this.perspPitch) * Math.sin(this.perspYaw),
          )
          .normalize();
    const targetUp = unlocked ? this.perspUpVec : this._v4.set(0, 1, 0);

    let mf = this.virtualMoveY + this.gamepadMoveY;
    let mr = this.virtualMoveX + this.gamepadMoveX;
    let mu =
      (this.virtualUp || this.gamepadAscend ? 1 : 0) -
      (this.virtualDown || this.gamepadDescend ? 1 : 0);
    if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) mf += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) mf -= 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) mr += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) mr -= 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'jump', ['KeyE'])) mu += 1;
    if (matchesActionKey(this.keys, this.config.keyBindings, 'descend', ['KeyC', 'KeyQ'])) mu -= 1;
    mf = clamp(mf, -1, 1);
    mr = clamp(mr, -1, 1);

    const panMag = Math.hypot(mf, mr, mu);
    if (panMag > 0.005) {
      if (panMag > 1) {
        mf /= panMag;
        mr /= panMag;
        mu /= panMag;
      }
      const fwdHoriz = this._v2
        .copy(offsetDir)
        .negate()
        .addScaledVector(targetUp, offsetDir.dot(targetUp));
      if (fwdHoriz.lengthSq() < 1e-4) fwdHoriz.set(0, 0, -1);
      fwdHoriz.normalize();
      const rightHoriz = this._v3.crossVectors(fwdHoriz, targetUp).normalize();
      const panRate = Math.max(this.perspDist * 0.75, 2.0 * scale);
      this.perspTarget
        .addScaledVector(fwdHoriz, mf * panRate * dt)
        .addScaledVector(rightHoriz, mr * panRate * dt)
        .addScaledVector(targetUp, mu * panRate * dt);
      const maxTargetOff = 45 * scale;
      if (this.perspTarget.length() > maxTargetOff) {
        this.perspTarget.setLength(maxTargetOff);
      }
    }

    const desiredPos = this._v4
      .copy(this.perspTarget)
      .addScaledVector(offsetDir, this.perspDist);
    const damp = 1 - Math.exp(-12 * dt);
    this.camPosSmooth.lerp(desiredPos, damp);
    this.camLookSmooth.lerp(this.perspTarget, damp);

    const targetFov = clamp(this.config.perspectiveFov, 18, 115);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = targetFov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.copy(this.camPosSmooth);
    this.lerpCameraUpSafe(
      unlocked ? this.perspUpVec : this._v3.set(0, 1, 0),
      1 - Math.exp(-12 * dt),
    );
    this.camera.lookAt(this.camLookSmooth);
  }

  private updateCamera(dt: number, allowPlayerPhysics = true): void {
    const scale = this.getPlanetScale();
    if (this.phase === 'title') {
      this.titleAngle += dt * 0.16;
      const dist = 35.5 * scale;
      const cx = Math.cos(this.titleAngle) * dist;
      const cz = Math.sin(this.titleAngle) * dist;
      const cy = 10.5 * scale + Math.sin(this.titleAngle * 0.7) * 2.5 * scale;
      this.camera.position.set(cx, cy, cz);
      this.camera.up.set(0, 1, 0);
      this._v1.set(-cx, -cy + 0.3 * scale, -cz).normalize();
      this._v2.crossVectors(this._v1, this.camera.up).normalize();
      this._v3.set(0, 0.3 * scale, 0).addScaledVector(this._v2, -4.4 * scale);
      this.camera.lookAt(this._v3);
      return;
    }

    if (this.directorPreviewPlan && this.directorPreviewAnchor) {
      this.directorPreviewTime += dt;
      const dur = Math.max(0.25, this.directorPreviewPlan.durationSec);
      const u = clamp(this.directorPreviewTime / dur, 0, 1);
      const pose = evaluateDirectorPose(
        this.directorPreviewPlan,
        u,
        this.directorPreviewAnchor,
      );
      this.config.sunAzimuthDeg = this.directorPreviewBaseSunAzimuth + pose.sunAzimuthDeltaDeg;
      this.updateSunDirection();
      this.camera.position.set(pose.position[0], pose.position[1], pose.position[2]);
      this.camera.up.set(pose.up[0], pose.up[1], pose.up[2]).normalize();
      this.camera.fov = pose.fovDeg;
      this.camera.updateProjectionMatrix();
      this.camera.lookAt(pose.lookAt[0], pose.lookAt[1], pose.lookAt[2]);
      this.lastHighResFocus.set(pose.streamFocus[0], pose.streamFocus[1], pose.streamFocus[2]);
      if (this.directorPreviewTime >= dur) {
        this.stopDirectorPreview();
      }
      return;
    }

    if (this.directorTimelineLocked) {
      return;
    }

    if (this.config.cameraMode === 'fps') {
      this.updateFpsCamera(dt);
      return;
    }

    if (this.config.cameraMode === 'detail') {
      this.updateDetailCamera(dt);
      return;
    }

    if (this.config.cameraMode === 'landing') {
      this.updateLandingCamera(dt, allowPlayerPhysics);
      return;
    }

    if (
      this.config.cameraMode === 'perspective' ||
      this.config.cameraMode === 'compoundEye'
    ) {
      this.updatePerspectiveCamera(dt);
      return;
    }

    if (this.config.cameraMode === 'orbit') {
      let yawDelta = this.virtualMoveX + this.gamepadMoveX;
      let pitchDelta = this.virtualMoveY + this.gamepadMoveY;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'left', ['ArrowLeft'])) yawDelta -= 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'right', ['ArrowRight'])) yawDelta += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'forward', ['ArrowUp'])) pitchDelta += 1;
      if (matchesActionKey(this.keys, this.config.keyBindings, 'backward', ['ArrowDown'])) pitchDelta -= 1;
      yawDelta = clamp(yawDelta, -1, 1);
      pitchDelta = clamp(pitchDelta, -1, 1);

      const orbitInput = combineMoveInputs(yawDelta, pitchDelta, 0, 0);
      const orbNext = applyTurntableOrbitRotation(
        Boolean(this.config.orbitCameraUnlocked),
        [this.orbitDir.x, this.orbitDir.y, this.orbitDir.z],
        [this.orbitUpVec.x, this.orbitUpVec.y, this.orbitUpVec.z],
        this.orbitYaw,
        this.orbitPitch,
        orbitInput.x * 1.4 * dt,
        orbitInput.y * 1.1 * dt,
        -1.35,
        1.35,
      );
      this.orbitDir.set(orbNext.radial[0], orbNext.radial[1], orbNext.radial[2]);
      this.orbitUpVec.set(orbNext.up[0], orbNext.up[1], orbNext.up[2]);
      this.orbitYaw = orbNext.yawRad;
      this.orbitPitch = orbNext.pitchRad;
      let rx = orbNext.radial[0];
      let ry = orbNext.radial[1];
      let rz = orbNext.radial[2];

      const lockedBasis = this.config.lockedFrameBodyId
        ? this.gravitySandbox.getLockedFrameBasis()
        : null;
      const hasVirtualLock = Boolean(lockedBasis && lockedBasis.bodyId !== null);
      const focusId = hasVirtualLock ? lockedBasis!.bodyId : this.config.gravityFocusBodyId;
      const focusBody = focusId
        ? this.gravitySandbox.bodies.find((b) => b.id === focusId)
        : undefined;

      if (this.config.lockedFrameBodyId && !hasVirtualLock) {
        this.config.lockedFrameBodyId = null;
      }
      if (!hasVirtualLock && !focusBody) {
        if (this.config.gravityFocusBodyId) this.config.gravityFocusBodyId = null;
        this.prevCorotFrameId = null;
      } else if (hasVirtualLock && this.config.frameLockCorotating && lockedBasis) {
        const curAng = Math.atan2(lockedBasis.axisU[2], lockedBasis.axisU[0]);
        if (this.prevCorotFrameId === lockedBasis.bodyId) {
          let dAng = curAng - this.prevCorotAxisAngle;
          while (dAng > Math.PI) dAng -= Math.PI * 2;
          while (dAng < -Math.PI) dAng += Math.PI * 2;
          if (!this.config.orbitCameraUnlocked && Math.abs(dAng) > 1e-7) {
            this.orbitYaw += dAng;
            const cosP = Math.cos(this.orbitPitch);
            rx = cosP * Math.cos(this.orbitYaw);
            ry = Math.sin(this.orbitPitch);
            rz = cosP * Math.sin(this.orbitYaw);
          }
        }
        this.prevCorotFrameId = lockedBasis.bodyId;
        this.prevCorotAxisAngle = curAng;
      } else {
        this.prevCorotFrameId = null;
      }

      if (hasVirtualLock && lockedBasis) {
        const minOrbitR = focusBody
          ? Math.max(focusBody.radius * 1.65, 0.35 * scale)
          : Math.max(0.5 * scale, this.planet.baseRadius * 0.45);
        if (this.orbitDistance < minOrbitR) {
          this.orbitDistance = minOrbitR;
        }
        const [ox, oy, oz] = lockedBasis.origin;
        this._v2.set(ox, oy, oz);
        this._v1.set(
          ox + this.orbitDistance * rx,
          oy + this.orbitDistance * ry,
          oz + this.orbitDistance * rz,
        );
      } else if (focusBody) {
        const minOrbitR = Math.max(focusBody.radius * 1.65, 0.35 * scale);
        if (this.orbitDistance < minOrbitR) {
          this.orbitDistance = minOrbitR;
        }
        this._v2.set(focusBody.x, focusBody.y, focusBody.z);
        this._v1.set(
          focusBody.x + this.orbitDistance * rx,
          focusBody.y + this.orbitDistance * ry,
          focusBody.z + this.orbitDistance * rz,
        );
      } else {
        const surfR = this.planet.findSurfaceRadiusAlongRay(rx, ry, rz);
        const minOrbitR =
          surfR +
          Math.min(
            1.5 * scale,
            Math.max(1e-7 * scale, this.planet.nativeVoxelSize * 4),
          );
        if (this.orbitDistance < minOrbitR) {
          this.orbitDistance = minOrbitR;
        }
        this._v2.copy(this.orbitPanOffset);
        this._v1.set(
          this.orbitDistance * rx + this.orbitPanOffset.x,
          this.orbitDistance * ry + this.orbitPanOffset.y,
          this.orbitDistance * rz + this.orbitPanOffset.z,
        );
      }
      if (hasVirtualLock || focusBody) {
        this._v2.add(this.orbitPanOffset);
        this._v1.add(this.orbitPanOffset);
      }
      const damp = 1 - Math.exp(-9 * dt);
      this.camPosSmooth.lerp(this._v1, damp);
      this.camLookSmooth.lerp(this._v2, damp);
      this.camera.position.copy(this.camPosSmooth);
      this.lerpCameraUpSafe(this.orbitUpVec, 1 - Math.exp(-12 * dt));
      this.camera.lookAt(this.camLookSmooth);
      return;
    }

    if (this.config.cameraMode === 'firstPerson') {
      this.updateFirstPersonCamera(dt);
      return;
    }

    const metrics = this.getPlayerMetrics();
    const charScale = metrics.charScale;
    const up = this.playerUp;
    const smartCam = this.config.smartCameraEnabled ?? true;
    const dampMult = clamp(this.config.cameraDamping ?? 1.0, 0.25, 3.0);
    const radAlpha = 1 - Math.exp(-9.5 * dampMult * dt);
    const tanAlpha = 1 - Math.exp(-22 * dampMult * dt);
    const stabilized = stabilizeRadialAnchor(
      [this.explorerCamAnchor.x, this.explorerCamAnchor.y, this.explorerCamAnchor.z],
      [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      [up.x, up.y, up.z],
      radAlpha,
      tanAlpha,
    );
    this.explorerCamAnchor.set(stabilized[0], stabilized[1], stabilized[2]);

    // Gentle smart travel-heading assist ONLY when walking mostly forward and not steering camera
    if (
      smartCam &&
      !this.isDraggingOrbit &&
      !this.isPointerLocked &&
      Math.abs(this.virtualMoveX + this.gamepadMoveX) < 0.08 &&
      performance.now() - this.lastManualLookMs > 2400
    ) {
      const tangentSpeedSq =
        this.playerVel.lengthSq() - Math.pow(this.playerVel.dot(up), 2);
      if (tangentSpeedSq > Math.pow(metrics.walkSpeed * 0.35, 2)) {
        const alignDot = this.explorerCamFwd.dot(this.playerFwd);
        if (alignDot > 0.55 && alignDot < 0.999) {
          const cross = this._v3.crossVectors(this.explorerCamFwd, this.playerFwd);
          const signedAngle = Math.atan2(cross.dot(up), alignDot);
          const rotStep = transportCameraForwardOnSphere(
            [up.x, up.y, up.z],
            [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
            signedAngle * (1 - Math.exp(-0.7 * dt)),
          );
          this.explorerCamFwd.set(rotStep.forward[0], rotStep.forward[1], rotStep.forward[2]);
        }
      }
    }

    const expBasis = transportCameraForwardOnSphere(
      [up.x, up.y, up.z],
      [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
      0,
    );
    this.explorerCamFwd.set(expBasis.forward[0], expBasis.forward[1], expBasis.forward[2]);

    const lookLift = Math.min(metrics.lookLift, this.camDistance * 0.24);
    const desiredLook = this._v1
      .copy(this.explorerCamAnchor)
      .addScaledVector(up, lookLift);

    const cosP = Math.cos(this.camPitch);
    const shoulderLift = Math.min(metrics.shoulderLift, this.camDistance * 0.16);
    const camOffsetDir = this._v2
      .copy(this.explorerCamFwd)
      .multiplyScalar(-cosP)
      .addScaledVector(up, Math.sin(this.camPitch))
      .normalize();

    let safeCamDist = this.camDistance;
    const occHit = this.planet.raycastTerrain(
      desiredLook.x,
      desiredLook.y,
      desiredLook.z,
      camOffsetDir.x,
      camOffsetDir.y,
      camOffsetDir.z,
      this.camDistance,
    );
    let minHitDist: number | null = occHit.hit ? occHit.distance * 0.84 : null;

    // Smart Camera: asymmetric spring-arm hysteresis + lateral shoulder whisker clearance
    if (smartCam) {
      if (occHit.hit) {
        const lateralShift = Math.min(metrics.charScale * 0.6, this.camDistance * 0.15);
        this._v3.set(expBasis.right[0], expBasis.right[1], expBasis.right[2]);
        for (const sgn of [-1, 1]) {
          const whiskerStart = this._v4
            .copy(desiredLook)
            .addScaledVector(this._v3, sgn * lateralShift);
          const whHit = this.planet.raycastTerrain(
            whiskerStart.x,
            whiskerStart.y,
            whiskerStart.z,
            camOffsetDir.x,
            camOffsetDir.y,
            camOffsetDir.z,
            this.camDistance,
          );
          if (whHit.hit) {
            const whSafe = whHit.distance * 0.86;
            minHitDist = minHitDist === null ? whSafe : Math.min(minHitDist, whSafe);
          }
        }
      }
      const minSafeDist = Math.min(1.5 * charScale, this.camDistance * 0.45);
      this.explorerSmartSafeDist = computeSmartCameraSpringDistance(
        this.explorerSmartSafeDist > 0 ? this.explorerSmartSafeDist : this.camDistance,
        this.camDistance,
        minHitDist,
        minSafeDist,
        dt,
      );
      safeCamDist = this.explorerSmartSafeDist;
    } else if (minHitDist !== null && minHitDist < safeCamDist) {
      safeCamDist = Math.max(
        Math.min(1.5 * charScale, this.camDistance * 0.45),
        minHitDist,
      );
      this.explorerSmartSafeDist = safeCamDist;
    }

    const desiredPos = this._v4
      .copy(desiredLook)
      .addScaledVector(camOffsetDir, safeCamDist)
      .addScaledVector(up, shoulderLift);

    const minClear = Math.max(
      1e-11 * scale,
      Math.min(this.planet.nativeVoxelSize * 1.8, 0.35 * charScale),
    );
    const dCam = this.planet.sampleDensityAndNormal(
      desiredPos.x,
      desiredPos.y,
      desiredPos.z,
      this._normalArr,
    );
    if (dCam > -minClear) {
      const push = dCam + minClear;
      desiredPos.x += this._normalArr[0] * push;
      desiredPos.y += this._normalArr[1] * push;
      desiredPos.z += this._normalArr[2] * push;
    }

    const damp = 1 - Math.exp(-15 * dampMult * dt);
    this.camPosSmooth.lerp(desiredPos, damp);
    this.camLookSmooth.lerp(desiredLook, damp);

    this.camera.position.copy(this.camPosSmooth);
    this.lerpCameraUpSafe(up, 1 - Math.exp(-11 * dampMult * dt));
    this.camera.lookAt(this.camLookSmooth);
  }

  private updateFirstPersonCamera(dt: number): void {
    const scale = this.getPlanetScale();
    const metrics = this.getPlayerMetrics();
    const up = this.playerUp;
    const dampMult = clamp(this.config.cameraDamping ?? 1.0, 0.25, 3.0);
    const radAlpha = 1 - Math.exp(-14 * dampMult * dt);
    const tanAlpha = 1 - Math.exp(-28 * dampMult * dt);
    const stabilized = stabilizeRadialAnchor(
      [this.explorerCamAnchor.x, this.explorerCamAnchor.y, this.explorerCamAnchor.z],
      [this.playerPos.x, this.playerPos.y, this.playerPos.z],
      [up.x, up.y, up.z],
      radAlpha,
      tanAlpha,
    );
    this.explorerCamAnchor.set(stabilized[0], stabilized[1], stabilized[2]);

    const expBasis = transportCameraForwardOnSphere(
      [up.x, up.y, up.z],
      [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
      0,
    );
    this.explorerCamFwd.set(expBasis.forward[0], expBasis.forward[1], expBasis.forward[2]);

    const eyePose = computeFirstPersonEyePose(
      [this.explorerCamAnchor.x, this.explorerCamAnchor.y, this.explorerCamAnchor.z],
      [up.x, up.y, up.z],
      [this.explorerCamFwd.x, this.explorerCamFwd.y, this.explorerCamFwd.z],
      this.firstPersonPitch,
      metrics.eyeHeight,
    );

    const desiredEye = this._v4.set(eyePose.eyePos[0], eyePose.eyePos[1], eyePose.eyePos[2]);
    const minClear = Math.max(
      1e-11 * scale,
      Math.min(this.planet.nativeVoxelSize * 0.9, 0.22 * metrics.charScale),
    );
    const dCam = this.planet.sampleDensityAndNormal(
      desiredEye.x,
      desiredEye.y,
      desiredEye.z,
      this._normalArr,
    );
    if (dCam > -minClear) {
      const push = dCam + minClear;
      desiredEye.x += this._normalArr[0] * push;
      desiredEye.y += this._normalArr[1] * push;
      desiredEye.z += this._normalArr[2] * push;
    }

    const posDamp = 1 - Math.exp(-26 * dampMult * dt);
    const lookDamp = 1 - Math.exp(-28 * dampMult * dt);
    this.camPosSmooth.lerp(desiredEye, posDamp);
    this._v1
      .copy(desiredEye)
      .add(this._v2.set(eyePose.lookDir[0], eyePose.lookDir[1], eyePose.lookDir[2]));
    this.camLookSmooth.lerp(this._v1, lookDamp);

    this.camera.position.copy(this.camPosSmooth);
    this.lerpCameraUpSafe(up, 1 - Math.exp(-14 * dampMult * dt));
    this.camera.lookAt(this.camLookSmooth);
  }

  private scheduleNextFrame(): void {
    if (this.isDisposed) return;
    // Always pace the main loop with native display-synced requestAnimationFrame.
    // Never inject artificial setTimeout(80) sleeps or blocking fenceSync polling loops.
    this.frameHandle = requestAnimationFrame(this.tick);
  }

  private tick = (): void => {
    if (this.isDisposed || this.isOfflineRendering) return;

    const frameStart = performance.now();
    const rawDt = (frameStart - this.lastTime) / 1000;
    this.lastTime = frameStart;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.045);

    if (rawDt > 0) {
      const instFps = 1 / rawDt;
      this.fpsSmooth = this.fpsSmooth * 0.88 + instFps * 0.12;
      this.frameTimeSmooth = this.frameTimeSmooth * 0.88 + rawDt * 1000 * 0.12;
    }

    const scale = this.getPlanetScale();

    if (!this.hasWorld || this.isGenerating) {
      this.simTimeSec += dt;
      this.simTimeNode.value = this.simTimeSec;
      this.titleAngle += dt * (this.isGenerating ? 0.35 : 0.08);
      if (this.starPoints) {
        this.starPoints.rotation.y = this.titleAngle * 0.12;
      }
      if (this.genCoreGroup && this.genCoreGroup.visible) {
        this.genCoreGroup.rotation.y += dt * 0.65;
        this.genCoreGroup.rotation.x = Math.sin(this.simTimeSec * 0.8) * 0.18;
      }
      if (this.moonGroup) {
        this.moonGroup.position.x = Math.cos(this.simTimeSec * 0.12) * -36 * scale;
        this.moonGroup.position.z = Math.sin(this.simTimeSec * 0.12) * -36 * scale;
      }
      this.camera.position.set(
        Math.cos(this.titleAngle) * 35.5 * scale,
        10.5 * scale,
        Math.sin(this.titleAngle) * 35.5 * scale,
      );
      this.camera.up.set(0, 1, 0);
      this.camera.lookAt(0, 0, 0);
      this.updateDynamicShadowFrustum(0, 0, 0, 35.5 * scale);
      const renderT0 = performance.now();
      this.renderActiveScene();
      const renderSubmitMs = performance.now() - renderT0;
      this.pollGpuTimestamps();
      this.perfTracker.recordCpuFrame({
        frameIntervalMs: rawDt > 0 ? rawDt * 1000 : 16.6,
        cpuTickMs: performance.now() - frameStart,
        simStepMs: 0,
        meshBuildMs: 0,
        renderSubmitMs,
      });
      this.scheduleNextFrame();
      return;
    }

    let simStepMsThisFrame = 0;
    let meshBuildMsThisFrame = 0;

    const subCfg = this.getResolvedSimSubsystems();
    const stepOnce = this.pendingSingleStep;
    this.pendingSingleStep = false;
    const simDt = stepOnce ? 1 / 60 : dt;
    const worldLive =
      stepOnce ||
      (this.phase === 'playing' && !this.config.simPaused) ||
      (this.phase === 'paused' && Boolean(this.config.pauseModalLivePreview));

    const subTimings: Partial<Record<SimulationSubsystemId, number>> = {};
    const subActive: Partial<Record<SimulationSubsystemId, boolean>> = {};

    const runAtmo =
      (this.phase === 'title' && subCfg.atmosphereClouds) ||
      (worldLive && subCfg.atmosphereClouds);
    if (runAtmo) {
      const atmoT0 = performance.now();
      this.simTimeSec += simDt;
      this.simTimeNode.value = this.simTimeSec;
      this.moonGroup.position.x = Math.cos(this.simTimeSec * 0.12) * -36 * scale;
      this.moonGroup.position.z = Math.sin(this.simTimeSec * 0.12) * -36 * scale;
      this.updateCloudPuffs(simDt);
      const atmoMs = performance.now() - atmoT0;
      subActive.atmosphereClouds = true;
      subTimings.atmosphereClouds = atmoMs;
      simStepMsThisFrame += atmoMs;
    }

    let playerStats = {
      grabbedCount: 0,
      beamForceN: 0,
      gravityWeightN: 0,
      loadRatioSum: 0,
      peakSpeedMs: 0,
    };

    // Poll hardware gamepad sticks/triggers BEFORE player physics so movement has zero frame lag
    this.pollGamepadInputs(dt);

    const runPlayerPhys = worldLive && subCfg.playerPhysics;
    if (runPlayerPhys && (this.phase === 'playing' || this.phase === 'paused')) {
      const ppT0 = performance.now();
      let steppedPlayer = false;
      if (this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson') {
        this.updateExplorerPhysics(simDt);
        steppedPlayer = true;
      } else if (this.tractorGrabbedPlayer || !this.playerGrounded) {
        playerStats = this.integrateSuspendedExplorerPhysics(simDt);
        steppedPlayer = true;
      }
      if (steppedPlayer) {
        const ppMs = performance.now() - ppT0;
        subActive.playerPhysics = true;
        subTimings.playerPhysics = ppMs;
        simStepMsThisFrame += ppMs;
      }
    }

    let hoveredHit: ReturnType<VoxelPlanet['raycastTerrain']> | null = null;
    if (this.phase === 'playing') {
      // Live brush hover preview, voxel probe, landing site hover & sculpting
      if (this.pointerActive) {
        const activeAttrs = this.getActiveToolAttrs();
        const isLandingSelect = this.config.cameraMode === 'landing' && this.landingStage === 'selecting';
        const needFreshHover =
          this.isSculpting ||
          this.isTractorDragging ||
          isLandingSelect ||
          (!this.isDraggingOrbit && frameStart - this.lastHoverRaycastMs >= 55);
        if (needFreshHover) {
          this.lastHoverRaycastMs = frameStart;
          hoveredHit = this.raycastFromPointer(this.isSculpting);
        } else {
          hoveredHit = this.cachedPointerHit;
        }
        if (isLandingSelect) {
          this.brushPreview.visible = false;
          if (hoveredHit?.hit) {
            this.landingHasHover = true;
            this.landingHoverPos.set(hoveredHit.x, hoveredHit.y, hoveredHit.z);
            this.landingHoverNormal.set(hoveredHit.nx, hoveredHit.ny, hoveredHit.nz).normalize();
          } else {
            this.landingHasHover = false;
          }
        } else if (this.isGravityLaunchBehavior(activeAttrs.behavior) && !this.isDraggingOrbit) {
          this.brushPreview.visible = false;
          const aim = this.resolveOrbitalLaunchTarget(activeAttrs.behavior);
          if (aim && this.gravityAimLine) {
            const predDt =
              activeAttrs.behavior === 'launchStar' || activeAttrs.behavior === 'launchPlanet'
                ? 0.16
                : 0.085;
            const pred = this.gravitySandbox.predictTrajectory(
              aim.pos[0],
              aim.pos[1],
              aim.pos[2],
              aim.vel[0],
              aim.vel[1],
              aim.vel[2],
              aim.comp,
              110,
              predDt,
            );
            const posAttr = this.gravityAimLine.geometry.getAttribute('position') as THREE.BufferAttribute;
            const colAttr = this.gravityAimLine.geometry.getAttribute('color') as THREE.BufferAttribute | undefined;
            const arr = posAttr.array as Float32Array;
            const cArr = colAttr ? (colAttr.array as Float32Array) : null;
            const segs = Math.min(Math.max(0, pred.pointCount - 1), Math.floor(arr.length / 6));
            let ptr = 0;
            for (let k = 0; k < segs; k++) {
              const a3 = k * 3;
              const b3 = (k + 1) * 3;
              arr[ptr] = pred.points[a3];
              arr[ptr + 1] = pred.points[a3 + 1];
              arr[ptr + 2] = pred.points[a3 + 2];
              arr[ptr + 3] = pred.points[b3];
              arr[ptr + 4] = pred.points[b3 + 1];
              arr[ptr + 5] = pred.points[b3 + 2];
              if (cArr) {
                cArr[ptr] = 0.14; cArr[ptr + 1] = 0.88; cArr[ptr + 2] = 0.96;
                cArr[ptr + 3] = 0.14; cArr[ptr + 4] = 0.88; cArr[ptr + 5] = 0.96;
              }
              ptr += 6;
            }
            posAttr.needsUpdate = true;
            if (colAttr) colAttr.needsUpdate = true;
            this.gravityAimLine.geometry.setDrawRange(0, segs * 2);
            this.gravityAimLine.visible = segs > 0;
            this.hasGravityAimPreview = segs > 0;
          } else {
            this.hasGravityAimPreview = false;
          }
        } else if (
          this.gravityManipState ||
          this.isTractorDragging ||
          this.isDraggingOrbit ||
          resolvePointerInteractionRole(this.config.pointerMode) === 'ui' ||
          resolvePointerInteractionRole(this.config.pointerMode) === 'camera' ||
          resolvePointerInteractionRole(this.config.pointerMode) === 'debug'
        ) {
          this.brushPreview.visible = false;
          if (!this.gravityManipState) {
            this.hasGravityAimPreview = false;
          }
        } else if (activeAttrs.behavior === 'manipulateBody') {
          this.brushPreview.visible = false;
          this.hasGravityAimPreview = false;
        } else if (hoveredHit?.hit) {
          this.hasGravityAimPreview = false;
          this.brushPreview.visible = true;
          this.brushPreview.position.set(hoveredHit.x, hoveredHit.y, hoveredHit.z);
          this.brushPreview.scale.setScalar(
            Math.max(this.planet.nativeVoxelSize * 0.75, this.config.brushRadius * activeAttrs.radiusMult),
          );
          if (this.isSculpting && activeAttrs.behavior !== 'tractorBeam') {
            this.brushCooldown -= dt;
            if (this.brushCooldown <= 0) {
              this.lastToolActionAt = performance.now();
              this.performBrushAction(hoveredHit);
              this.brushCooldown = activeAttrs.cooldownSec;
            }
          }
        } else {
          this.hasGravityAimPreview = false;
          this.brushPreview.visible = false;
        }
      } else {
        this.hasGravityAimPreview = false;
      }
    }

    const gpuFluidOn = this.isGpuMultiphaseFluidActive();
    if (worldLive && (this.phase === 'playing' || this.phase === 'paused')) {
      const gravParams = this.getGravityParams();
      const runWater = subCfg.waterFluid;
      const runMagma = subCfg.magmaFluid;
      const runSteam = subCfg.steamFluid;
      const anyFluidOn = runWater || runMagma || runSteam;

      const activeFluidTractor =
        anyFluidOn || subCfg.debrisEntities ? this.updateTractorBeamSolver(simDt) : null;

      let magmaProjStats = {
        grabbedCount: 0,
        beamForceN: 0,
        gravityWeightN: 0,
        loadRatioSum: 0,
        peakSpeedMs: 0,
        terrainDirty: false,
      };
      let magmaProjMs = 0;
      if (runMagma) {
        const mpT0 = performance.now();
        magmaProjStats = this.updateMagmaProjectiles(simDt);
        magmaProjMs = performance.now() - mpT0;
      }

      if (anyFluidOn) {
        const flT0 = performance.now();
        if (gpuFluidOn) {
          this.waterRebuildCooldown -= simDt;
          const style = resolveFluidRenderStyle(this.config.fluidRenderStyle);
          const wantsMesh =
            style === 'hybrid_surface' || style === 'eulerian_mesh' || style === 'metaball';
          if (wantsMesh && this.gpuMultiphaseFluid) {
            this.gpuMultiphaseFluid.scheduleSurfaceReadback(this.renderer);
            const snap = this.gpuMultiphaseFluid.getCachedSurfaceSnapshot();
            const snRelax = clampSurfaceNetsRelaxation(this.config.surfaceNetsRelaxation);
            const isoVal =
              style === 'metaball'
                ? clampMetaballIsoLevel(this.config.metaballIsoLevel)
                : clampIsoSurfaceLevel(this.config.isoSurfaceLevel);
            const styleKey = `${style}|${resolveSmoothMeshAlgorithm(this.config.smoothMeshAlgorithm)}|${clampFluidSmoothScale(this.config.fluidSmoothScale).toFixed(2)}|${snRelax.toFixed(2)}|${isoVal.toFixed(3)}|${this.config.terrainRenderMode === 'blocky' ? 1 : 0}`;
            if (
              this.waterMeshDirty ||
              this.lastGpuWaterVersion !== snap.version ||
              this.lastWaterStyleKey !== styleKey ||
              this.waterRebuildCooldown <= 0
            ) {
              const wT0 = performance.now();
              this.syncFluidVisualsForCurrentMode(this.hasWorld, false);
              meshBuildMsThisFrame += performance.now() - wT0;
              this.waterRebuildCooldown = 0.06;
            }
          } else {
            this.syncFluidVisualsForCurrentMode(this.hasWorld, false);
          }
        } else {
          this.fluid.step(simDt, this.planet, gravParams, 2, activeFluidTractor, {
            runWater,
            runMagma,
            runSteam,
          });
          if (this.isTractorDragging && this.fluid.tractorCapturedCount > 0) {
            this.waterMeshDirty = true;
          }
          this.updateSplashInstances();
          if (runWater) {
            this.waterRebuildCooldown -= simDt;
            if (this.waterRebuildCooldown <= 0 || this.waterMeshDirty) {
              if (this.fluid.activeCount > 0 || this.waterMeshDirty) {
                const wT0 = performance.now();
                this.rebuildWaterMesh();
                meshBuildMsThisFrame += performance.now() - wT0;
              }
              this.waterRebuildCooldown = 0.05;
            }
          }
        }
        const flPreMs = performance.now() - flT0;
        const gpuDispatchCost = this.dispatchGpuVoxelAndFluidStep(
          simDt,
          runWater,
          runMagma,
          runSteam,
          subCfg.gpuVoxel,
        );
        const coreFluidMs = flPreMs + gpuDispatchCost.fluidDispatchMs;

        const gpuFluidStillOn = this.isGpuMultiphaseFluidActive();
        const gTeleNow = gpuFluidStillOn ? this.gpuMultiphaseFluid?.getTelemetry(true) : undefined;
        const wCnt = gpuFluidStillOn ? (gTeleNow?.waterCount ?? 0) : this.fluid.waterCount;
        const mCnt = gpuFluidStillOn ? (gTeleNow?.magmaCount ?? 0) : this.fluid.magmaCount;
        const sCnt = gpuFluidStillOn ? (gTeleNow?.steamCount ?? 0) : this.fluid.steamCount;
        const hasAnyParticles =
          (runWater ? wCnt : 0) + (runMagma ? mCnt : 0) + (runSteam ? sCnt : 0) > 0;
        const wWeight = runWater ? (hasAnyParticles ? (wCnt > 0 ? wCnt : 0.05) : 1) : 0;
        const mWeight = runMagma ? (hasAnyParticles ? (mCnt > 0 ? mCnt : 0.05) : 1) : 0;
        const sWeight = runSteam ? (hasAnyParticles ? (sCnt > 0 ? sCnt : 0.05) : 1) : 0;
        const weightDenom = Math.max(1e-4, wWeight + mWeight + sWeight);

        const waterStepMs = runWater
          ? (coreFluidMs * wWeight) / weightDenom + gpuDispatchCost.waterFbMs
          : 0;
        const magmaStepMs = runMagma
          ? (coreFluidMs * mWeight) / weightDenom + gpuDispatchCost.magmaFbMs + magmaProjMs
          : 0;
        const steamStepMs = runSteam ? (coreFluidMs * sWeight) / weightDenom : 0;

        if (runWater) {
          subActive.waterFluid = true;
          subTimings.waterFluid = waterStepMs;
        }
        if (runMagma) {
          subActive.magmaFluid = true;
          subTimings.magmaFluid = magmaStepMs;
        }
        if (runSteam) {
          subActive.steamFluid = true;
          subTimings.steamFluid = steamStepMs;
        }
        simStepMsThisFrame += waterStepMs + magmaStepMs + steamStepMs;
        if (gpuDispatchCost.gpuVoxelRan) {
          subActive.gpuVoxel = true;
          subTimings.gpuVoxel = gpuDispatchCost.gpuVoxelMs;
          simStepMsThisFrame += gpuDispatchCost.gpuVoxelMs;
        }
      } else {
        if (gpuFluidOn && this.gpuMultiphaseFluid) {
          this.gpuMultiphaseFluid.flushPendingToolMutations(this.renderer);
          this.syncFluidVisualsForCurrentMode(this.hasWorld, this.waterMeshDirty);
        } else if (!gpuFluidOn && this.waterMeshDirty) {
          const wT0 = performance.now();
          this.updateSplashInstances();
          this.rebuildWaterMesh();
          meshBuildMsThisFrame += performance.now() - wT0;
        }
        if (subCfg.gpuVoxel) {
          const gpuDispatchCost = this.dispatchGpuVoxelAndFluidStep(
            simDt,
            false,
            false,
            false,
            true,
          );
          if (gpuDispatchCost.gpuVoxelRan) {
            subActive.gpuVoxel = true;
            subTimings.gpuVoxel = gpuDispatchCost.gpuVoxelMs;
            simStepMsThisFrame += gpuDispatchCost.gpuVoxelMs;
          }
        }
      }

      if (subCfg.debrisEntities || (this.isTractorDragging && anyFluidOn)) {
        const debT0 = performance.now();
        let debrisStats = {
          grabbedCount: 0,
          beamForceN: 0,
          gravityWeightN: 0,
          loadRatioSum: 0,
          peakSpeedMs: 0,
        };
        let entityStats = {
          grabbedCount: 0,
          beamForceN: 0,
          gravityWeightN: 0,
          loadRatioSum: 0,
          peakSpeedMs: 0,
        };
        if (subCfg.debrisEntities) {
          debrisStats = this.updateDebris(simDt);
          entityStats = this.updateDynamicEntities(simDt);
        }

        if (this.isTractorDragging) {
          const fluidCount = this.fluid.tractorCapturedCount;
          const totalEntities =
            debrisStats.grabbedCount +
            entityStats.grabbedCount +
            magmaProjStats.grabbedCount +
            playerStats.grabbedCount;
          const totalBeamForceN =
            this.fluid.tractorTotalBeamForceN +
            debrisStats.beamForceN +
            entityStats.beamForceN +
            magmaProjStats.beamForceN +
            playerStats.beamForceN;
          const totalGravityWeightN =
            this.fluid.tractorTotalGravityWeightN +
            debrisStats.gravityWeightN +
            entityStats.gravityWeightN +
            magmaProjStats.gravityWeightN +
            playerStats.gravityWeightN;
          const totalUnits = fluidCount + totalEntities;
          const weightedLoad =
            totalUnits > 0
              ? (this.fluid.tractorAvgLoadRatio * fluidCount +
                  debrisStats.loadRatioSum +
                  entityStats.loadRatioSum +
                  magmaProjStats.loadRatioSum +
                  playerStats.loadRatioSum) /
                totalUnits
              : 0;
          const peakSpeedMs = Math.max(
            this.fluid.tractorPeakSpeedMs,
            debrisStats.peakSpeedMs,
            entityStats.peakSpeedMs,
            magmaProjStats.peakSpeedMs,
            playerStats.peakSpeedMs,
          );
          const esc = summarizeEscapeStatus(
            this.tractorTarget.x,
            this.tractorTarget.y,
            this.tractorTarget.z,
            peakSpeedMs,
            gravParams,
          );
          this.tractorTelemetry = {
            active: true,
            capturedFluidCount: fluidCount,
            capturedEntityCount: totalEntities,
            localGravityMs2: esc.localGravityMs2,
            beamForceN: totalBeamForceN,
            gravityWeightN: totalGravityWeightN,
            loadRatio: weightedLoad,
            stretchDistanceM: this.tractorAnchor.distanceTo(this.tractorTarget),
            peakSpeedMs,
            escapeVelocityMs: esc.escapeVelocityMs,
            nearEscape: esc.nearEscape,
          };
        } else {
          const rCur = this.planet.baseRadius;
          this._idleTractorTelemetry.localGravityMs2 = computeGravityMagnitude(rCur, gravParams);
          this._idleTractorTelemetry.escapeVelocityMs = computeEscapeVelocity(rCur, gravParams);
          this.tractorTelemetry = this._idleTractorTelemetry;
        }
        if (subCfg.debrisEntities) {
          const debMs = performance.now() - debT0;
          subActive.debrisEntities = true;
          subTimings.debrisEntities = debMs;
          simStepMsThisFrame += debMs;
        }
      }

      // Gravity Sandbox N-Body + Roche Tidal Disruption + E<->L Bidirectional Coupling Step
      if (this.hasWorld && (this.gravitySandbox.bodies.length > 0 || this.gravitySandbox.fragments.length > 0 || this.gravityMassGridDirty || this.config.showEquipotentials)) {
        const effAtmoG = this.getEffectiveAtmosphere();
        const gravScaleH = this.planet.baseRadius * effAtmoG.scaleHeightRatio;
        const gDt = simDt * clamp(this.config.gravityTimeScale ?? 1.0, 0.05, 10.0);
        const requestedSubsteps = clamp(Math.round(this.config.gravitySubsteps ?? 2), 1, 16);
        const effectiveSubsteps = Math.max(requestedSubsteps, Math.ceil(gDt / 0.08));
        const subDt = gDt / effectiveSubsteps;
        const allImpactOps: EulerianImpactOp[] = [];
        const allAblationOps: EulerianAblationOp[] = [];
        let anyMassRefresh = false;
        for (let gs = 0; gs < effectiveSubsteps; gs++) {
          if (!this.config.simPaused) {
            this.beltAnimTimeSec += (dt / effectiveSubsteps) * (this.config.gravityTimeScale ?? 1.0);
          }
          const elTransfer = this.gravitySandbox.step(
            subDt,
            this.planet,
            effAtmoG.surfacePressureAtm,
            gravScaleH,
          );
          if (elTransfer.impactOps.length > 0) allImpactOps.push(...elTransfer.impactOps);
          if (elTransfer.ablationOps.length > 0) allAblationOps.push(...elTransfer.ablationOps);
          if (elTransfer.terrainNeedsMassRefresh) anyMassRefresh = true;
        }
        if (allImpactOps.length > 0 || allAblationOps.length > 0 || anyMassRefresh) {
          this.applyGravityEulerianTransfers(
            allImpactOps,
            allAblationOps,
            anyMassRefresh,
          );
        }
        if (this.gravityMassGridDirty) {
          this.gravityMassGridCooldown -= simDt;
          if (this.gravityMassGridCooldown <= 0) {
            this.gravityMassGridDirty = false;
            this.gravityMassGridCooldown = 0.55;
            this.gravitySandbox.rebuildVoxelMassGrid(this.planet);
            if (this.config.showGravityVectors) {
              this.refreshGravityVisualizer();
            }
          }
        }
        this.syncGravitySandboxVisuals();
      }

      const runFvmFlux = subCfg.fvmFlux;
      const runMetReact = subCfg.metabolismReaction;
      if (runFvmFlux || runMetReact) {
        const metT0 = performance.now();
        const steppedFvm = this.metabolism.advanceAsync(simDt, 2, {
          runFlux: runFvmFlux,
          runReaction: runMetReact,
        });
        let feedbackMs = 0;
        if (runMetReact) {
          const fbT0 = performance.now();
          this.planet.runWithoutHistory(() => {
            this.metabolism.tickPlanetaryFeedback(
              simDt,
              this.planet,
              (hs) => this.applyMetabolismThermalHotspots(hs),
              (op) => this.applyMetabolismMineralOp(op),
              (fop) => this.applyMetabolismFluidOp(fop),
            );
          });

          if (this.geologicalVisuals) {
            this.geologicalVisuals.update(
              this.simTimeSec,
              this.planet.baseRadius,
              this.metabolism.getGeologicalStatsFast(),
              this.hasWorld,
            );
            this.syncOceanSeaMeshScale();
          }

          if (this.protocellVisual) {
            const zones = this.metabolism.couplingRegistry.listZones();
            const primaryZone = zones[0];
            const zoneCenter = this.metabolism.getPrimaryProtocellZoneCenter();
            const zoneHalf = primaryZone
              ? Math.max(0.5, 0.5 * (primaryZone.aabbMax[0] - primaryZone.aabbMin[0]))
              : Math.max(0.8, this.planet.baseRadius * 0.18);
            const showVisGroup =
              this.hasWorld &&
              (Boolean(this.config.showCouplingZones) ||
                this.config.terrainOverlay === 'metabolism' ||
                this.metabolismUiOpen);
            const showCell = showVisGroup && Boolean(this.config.showProtocell3d ?? true);
            const showPicPts = showVisGroup;
            this.protocellVisual.update(
              simDt,
              this.simTimeSec,
              zoneCenter,
              zoneHalf,
              this.metabolism.getCellularBioFast(),
              showCell,
              showPicPts,
            );
          }
          feedbackMs = performance.now() - fbT0;
        }

        const visSyncT0 = performance.now();
        this.syncMetabolismReadOnlyVisuals(false);
        const visSyncMs = performance.now() - visSyncT0;

        const breakdown = this.metabolism.lastStepBreakdownMs;
        const totalMetMs = performance.now() - metT0;

        if (runFvmFlux) {
          subActive.fvmFlux = true;
          subTimings.fvmFlux =
            (steppedFvm ? breakdown.fluxMs : 0) + (runMetReact ? visSyncMs * 0.45 : visSyncMs);
        }
        if (runMetReact) {
          subActive.metabolismReaction = true;
          subTimings.metabolismReaction =
            (steppedFvm ? breakdown.reactionMs : 0) +
            feedbackMs +
            (runFvmFlux ? visSyncMs * 0.55 : visSyncMs);
        }
        simStepMsThisFrame += totalMetMs;
      }

      // Planetary Lifecycle & Bidirectional Flux-Atmosphere-Thermal Coupling
      if (this.lifecycleState.lifecycleEnabled) {
        this.lifecycleAccumSec += simDt;
        const stepInterval = this.lifecycleState.timeScaleGaPerSec > 0 ? 0.04 : 0.14;
        if (this.lifecycleAccumSec >= stepInterval) {
          const stepDt = this.lifecycleAccumSec;
          this.lifecycleAccumSec = 0;
          const gpuFluidTeleLive = gpuFluidOn ? this.gpuMultiphaseFluid?.getTelemetry(true) : undefined;
          const geoFast = this.metabolism.getGeologicalStatsFast();
          const geoField = this.hasWorld ? this.planet.getGeodynamicField() : null;
          const isostasyStats = geoField
            ? geoField.stepIsostaticRebound({
                dGa: Math.max(0, this.lifecycleState.timeScaleGaPerSec) * stepDt,
                surfaceMeanTempC: this.lifecycleState.surfaceMeanTempC,
                oceanLiquidFraction: this.lifecycleState.oceanLiquidFraction,
                tectonicVigor: this.lifecycleState.tectonicVigor,
                erosionMult: this.lifecycleRates.erosionMult,
              })
            : undefined;
          const lcRes = stepPlanetaryLifecycle(
            this.lifecycleState,
            stepDt,
            this.metabolism.getSummarySnapshot(),
            {
              waterCount: gpuFluidOn ? (gpuFluidTeleLive?.waterCount ?? 0) : this.fluid.waterCount,
              magmaCount:
                (gpuFluidOn ? (gpuFluidTeleLive?.magmaCount ?? 0) : this.fluid.magmaCount) +
                (this.magmaMesh?.count ?? 0),
              steamCount: gpuFluidOn ? (gpuFluidTeleLive?.steamCount ?? 0) : this.fluid.steamCount,
              activeVolcanoCount: geoFast.activeVolcanoCount,
              isostasyStats,
              hydrothermalFluxRate: geoFast.hydrothermalFluxRate,
            },
            this.config.atmosphere,
            this.config.thermal,
          );
          this.lifecycleState = lcRes.state;
          this.effectiveAtmosphere = lcRes.effectiveAtmosphere;
          this.effectiveThermal = lcRes.effectiveThermal;
          this.lifecycleRates = {
            volcanismMult: lcRes.volcanismMult,
            erosionMult: lcRes.erosionMult,
            degasRate: lcRes.degasRate,
            weatheringRate: lcRes.state.weatheringRate,
          };
          if (lcRes.slingshotTriggered && this.hasWorld) {
            this.executePhysicalSlingshotImpact(false);
          }
          this.recordLifecycleHistoryPoint(false);
          if (this.lifecycleState.couplingEnabled) {
            this.metabolism.grid.ambientTempK +=
              (lcRes.targetFvmAmbientTempK - this.metabolism.grid.ambientTempK) * 0.15;
            this.metabolism.grid.ambientPressureAtm +=
              (lcRes.targetFvmAmbientPressureAtm - this.metabolism.grid.ambientPressureAtm) * 0.15;
            this.lifecycleGeoSyncAccumSec += stepDt;
            if (this.lifecycleGeoSyncAccumSec >= 0.8) {
              this.lifecycleGeoSyncAccumSec = 0;
              this.metabolism.setGeologicalEvolutionConfig({
                volcanismSensitivity: clamp(0.65 * lcRes.volcanismMult, 0.05, 2.5),
                erosionSensitivity: clamp(0.6 * lcRes.erosionMult, 0.05, 2.5),
              });
            }
            this.syncEnvironmentUniforms();
          }
        }
      }
    } else if (gpuFluidOn && this.gpuMultiphaseFluid) {
      this.gpuMultiphaseFluid.flushPendingToolMutations(this.renderer);
      this.syncFluidVisualsForCurrentMode(this.hasWorld, this.waterMeshDirty);
    } else if (!gpuFluidOn && this.waterMeshDirty) {
      const wT0 = performance.now();
      this.updateSplashInstances();
      this.rebuildWaterMesh();
      meshBuildMsThisFrame += performance.now() - wT0;
    }

    if (this.phase === 'playing') {
      if (hoveredHit && hoveredHit.hit) {
        this.lastHoveredWorldPos = [hoveredHit.x, hoveredHit.y, hoveredHit.z];
        const curBhv = this.getActiveToolAttrs().behavior;
        const ptrRoleHover = resolvePointerInteractionRole(this.config.pointerMode);
        const liveProbeMode =
          this.config.debugProbeEnabled ||
          ptrRoleHover === 'debug' ||
          this.config.pointerMode === 'survey_probe' ||
          curBhv === 'probe' ||
          curBhv.startsWith('survey');
        if (liveProbeMode) {
          this.lastHoveredAttitude = this.sampleAttitudeAt(hoveredHit.x, hoveredHit.y, hoveredHit.z);
          this.lastProbe = this.planet.probeVoxelCell(hoveredHit.x, hoveredHit.y, hoveredHit.z);
        } else {
          this.lastHoveredAttitude = null;
        }
        if (this.hoveredVoxVisual) {
          const showHoveredBox =
            Boolean(this.config.showHoveredFvmVox ?? true) &&
            (this.metabolismUiOpen ||
              this.config.terrainOverlay === 'metabolism' ||
              this.config.debugProbeEnabled);
          if (showHoveredBox) {
            const [ix, iy, iz] = this.metabolism.grid.worldToCell(hoveredHit.x, hoveredHit.y, hoveredHit.z);
            const cellCenter = this.metabolism.grid.cellCenterWorld(ix, iy, iz);
            this.hoveredVoxVisual.update(cellCenter, this.metabolism.grid.voxelSize, true);
          } else {
            this.hoveredVoxVisual.update(null, 0, false);
          }
        }
      } else {
        this.lastHoveredWorldPos = null;
        this.lastHoveredAttitude = null;
        this.hoveredVoxVisual?.update(null, 0, false);
      }

      if (this.lockedVoxVisual) {
        const showLockedBox =
          Boolean(this.lockedVoxWorldPos) &&
          (this.metabolismUiOpen ||
            this.config.terrainOverlay === 'metabolism' ||
            this.config.debugProbeEnabled);
        if (showLockedBox && this.lockedVoxWorldPos) {
          const [ix, iy, iz] = this.metabolism.grid.worldToCell(
            this.lockedVoxWorldPos[0],
            this.lockedVoxWorldPos[1],
            this.lockedVoxWorldPos[2],
          );
          const cellCenter = this.metabolism.grid.cellCenterWorld(ix, iy, iz);
          this.lockedVoxVisual.update(cellCenter, this.metabolism.grid.voxelSize * 1.03, true);
        } else {
          this.lockedVoxVisual.update(null, 0, false);
        }
      }
    }

    this.simStepMsSmooth = this.simStepMsSmooth * 0.85 + simStepMsThisFrame * 0.15;

    // Update Camera (gamepad inputs already polled before player physics)
    this.updateCamera(dt, runPlayerPhys);
    if (runPlayerPhys && this.config.cameraMode === 'landing' && this.landingStage === 'landed') {
      subActive.playerPhysics = true;
      subTimings.playerPhysics = (subTimings.playerPhysics ?? 0) + this.lastLandingPhysicsMs;
      simStepMsThisFrame += this.lastLandingPhysicsMs;
    }
    this.updateTractorBeamVisuals();

    if (this.landingBeaconGroup) {
      if (
        this.phase === 'playing' &&
        this.config.cameraMode === 'landing' &&
        (this.landingStage === 'descending' ||
          (this.landingStage === 'selecting' && this.landingHasHover))
      ) {
        const bPos =
          this.landingStage === 'descending' ? this.landingSite : this.landingHoverPos;
        const bNorm =
          this.landingStage === 'descending' ? this.landingNormal : this.landingHoverNormal;
        this.landingBeaconGroup.visible = true;
        this.landingBeaconGroup.position.copy(bPos).addScaledVector(bNorm, 0.03 * scale);
        this._q1.setFromUnitVectors(this._v1.set(0, 1, 0), bNorm);
        this.landingBeaconGroup.quaternion.copy(this._q1);
        const pulse = 1.0 + Math.sin(this.simTimeSec * 5.0) * 0.1;
        const bScale = Math.max(
          this.planet.nativeVoxelSize * 5,
          this.camera.position.distanceTo(bPos) * 0.035,
        );
        this.landingBeaconGroup.scale.set(bScale * pulse, bScale, bScale * pulse);
      } else {
        this.landingBeaconGroup.visible = false;
      }
    }

    if (this.detailReticleRing) {
      if (this.phase === 'playing' && this.config.cameraMode === 'detail') {
        this.detailReticleRing.visible = true;
        this.detailReticleRing.position
          .copy(this.detailTarget)
          .addScaledVector(this.detailNormal, Math.max(this.planet.nativeVoxelSize * 0.35, 0.004 * scale));
        this._q1.setFromUnitVectors(this._v1.set(0, 1, 0), this.detailNormal);
        this.detailReticleRing.quaternion.copy(this._q1);
        const rScale = clamp(
          this.detailOptics.effectiveStreamDist * 0.055,
          this.planet.nativeVoxelSize * 2.5,
          2.6 * scale,
        );
        this.detailReticleRing.scale.setScalar(rScale);
      } else {
        this.detailReticleRing.visible = false;
      }
    }

    this.syncLaserBeamVisuals();

    if (
      this.planet.isHighResStreaming ||
      this.config.cameraMode === 'detail' ||
      this.config.cameraMode === 'firstPerson' ||
      this.config.cameraMode === 'explorer' ||
      this.gravitySandbox.bodies.length > 0 ||
      this.orbitDistance > 75 * scale
    ) {
      const metrics = this.getPlayerMetrics();
      const microCharMode =
        this.config.cameraMode === 'explorer' || this.config.cameraMode === 'firstPerson';
      const minClipRef = microCharMode
        ? Math.max(1e-11 * scale, Math.min(this.planet.nativeVoxelSize * 0.25, metrics.charScale * 0.25))
        : this.planet.nativeVoxelSize * 0.25;
      const camR = this.camera.position.length();
      const surfDist = Math.max(
        minClipRef,
        microCharMode ? Math.min(this.camDistance, Math.abs(camR - this.planet.baseRadius)) : Math.abs(camR - this.planet.baseRadius),
      );
      const focusDist =
        this.config.cameraMode === 'firstPerson'
          ? Math.max(minClipRef, metrics.eyeHeight * 0.65)
          : this.config.cameraMode === 'explorer'
            ? Math.max(minClipRef, Math.max(this.camDistance, this.camera.position.distanceTo(this.lastHighResFocus)))
            : Math.max(minClipRef, this.camera.position.distanceTo(this.lastHighResFocus));
      const safeClips = computeSafeClipPlanes(
        microCharMode ? Math.min(surfDist, this.camDistance) : surfDist,
        focusDist,
        this.planet.baseRadius,
        this.camera.fov,
      );
      let maxOrbitalSpan = 0;
      for (let bi = 0; bi < this.gravitySandbox.bodies.length; bi++) {
        const b = this.gravitySandbox.bodies[bi];
        const d = Math.hypot(b.x, b.y, b.z) + b.radius * 3;
        if (d > maxOrbitalSpan) maxOrbitalSpan = d;
      }
      const targetNear =
        !microCharMode && this.camera.position.length() > this.planet.baseRadius * 16
          ? Math.max(safeClips.near, this.planet.baseRadius * 0.08)
          : safeClips.near;
      const targetFar = Math.max(
        safeClips.far,
        camR + maxOrbitalSpan * 1.4 + 450 * scale,
      );

      if (
        Math.abs(this.camera.near - targetNear) / Math.max(this.camera.near, 1e-13) > 0.15 ||
        Math.abs(this.camera.far - targetFar) / Math.max(this.camera.far, 1) > 0.15
      ) {
        this.camera.near = targetNear;
        this.camera.far = targetFar;
        this.camera.updateProjectionMatrix();
      }
    }

    const gpuInstancingNow = this.isGpuVoxelInstancingActive();
    const runTerrainStreaming =
      this.phase === 'title' ||
      (worldLive && subCfg.terrainStreaming) ||
      this.terrainMeshForceDirty ||
      this.highResStreamDirty;
    if (runTerrainStreaming) {
      const meshT0 = performance.now();
      if (!gpuInstancingNow) {
        // Keep Macro Planet Shell baked & smoothly cross-faded (GPU compute preferred, CPU fallback)
        if (this.hasWorld && !this.macroPlanetShell) {
          this.scheduleOrBakeMacroShell();
        }
        const usingGpuBake = Boolean(
          this.isHardwareWebGpu() && this.gpuMacroShellBaker && this.gpuVoxelPipeline?.gpuHealthy,
        );
        const curBakeRev = usingGpuBake
          ? this.gpuMacroShellBaker!.lastBakedRevision
          : this.lastMacroShellBakeRev;
        if (
          this.hasWorld &&
          this.planet.voxelRevision !== curBakeRev &&
          !this.macroShellBaker.isBaking
        ) {
          this.scheduleOrBakeMacroShell();
        }
        if (this.macroShellBaker.isBaking) {
          const bakeRes = this.macroShellBaker.stepBake(48, 6.0);
          if (bakeRes.finished && this.macroPlanetShell) {
            this.macroPlanetShell.radiusBaseNode.value = bakeRes.minRadius;
            this.macroPlanetShell.dispScaleNode.value = Math.max(
              0.05,
              bakeRes.maxRadius - bakeRes.minRadius,
            );
          }
        }

        const camDistFromOrigin = this.camera.position.length();
        this.lastCamPosForLod.copy(this.camera.position);

        const precLod = sanitizePrecisionLodSettings(this.config);
        const macroShellReady =
          (this.gpuMacroShellBaker?.lastBakedRevision ?? -1) >= 0 ||
          this.macroShellBaker.lastBakedRevision >= 0;
        const blend = computeMacroShellBlend(
          camDistFromOrigin,
          this.planet.baseRadius,
          precLod.macroShellEnabled,
          macroShellReady,
          this.cutawayActiveNode.value > 0.5,
          {
            fadeStartRatio: precLod.macroFadeStartRatio,
            fadeEndRatio: precLod.macroFadeEndRatio,
            blendCurvePower: precLod.macroBlendCurvePower,
          },
        );
        const macroTakeover = blend.showMacroShell && !blend.showVoxelChunks;
        if (macroTakeover !== this.macroShellBlendActive) {
          this.macroShellBlendActive = macroTakeover;
          for (const m of this.chunkMeshes) {
            if (m) {
              m.visible =
                !macroTakeover &&
                !this.isAnyGpuVoxelMeshActive() &&
                (!this.planet.isHighResStreaming || !this.lastHighResHideMacro);
            }
          }
          if (resolveVisualStyleMode(this.config.visualStyle) === 'cartoon') {
            this.syncCartoonOutlineMeshes();
          }
        }
        if (this.macroPlanetShell) {
          const showShell =
            this.hasWorld && blend.showMacroShell && !this.isAnyGpuVoxelMeshActive();
          this.macroPlanetShell.mesh.visible = showShell;
          this.macroPlanetShell.outlineMesh.visible =
            showShell && resolveVisualStyleMode(this.config.visualStyle) === 'cartoon';
          this.macroPlanetShell.opacityNode.value = blend.macroOpacity;
        }
        if (resolveVisualStyleMode(this.config.visualStyle) === 'cartoon') {
          this.cartoonOutlineSyncTick = (this.cartoonOutlineSyncTick + 1) % 6;
          if (this.cartoonOutlineSyncTick === 0) {
            this.syncCartoonOutlineMeshes();
          }
        }

        const streamScale = clamp(this.config.horizonStreamBudget ?? 1.0, 0.25, 3.0);
        if (
          !macroTakeover &&
          (!this.planet.isHighResStreaming ||
            !this.lastHighResHideMacro ||
            this.highResActiveCount === 0)
        ) {
          const chunkMax = clamp(Math.round(precLod.streamMaxBuildPerFrame * 0.5), 4, 128);
          const effBudget = this.chunkMeshingTracker.computeEffectiveBudget(
            chunkMax,
            precLod.streamTimeBudgetMs,
            false,
          );
          this.updateChunksWithLod(effBudget, precLod.streamTimeBudgetMs);
        }
        const baseStreamBudget =
          this.config.streamMaxBuildPerFrame !== undefined
            ? precLod.streamMaxBuildPerFrame
            : this.config.lodMode === 0
              ? 56
              : precLod.streamMaxBuildPerFrame;
        const streamBudget = clamp(Math.round(baseStreamBudget * streamScale), 1, 512);
        const baseTimeBudgetMs =
          this.config.streamTimeBudgetMs !== undefined
            ? precLod.streamTimeBudgetMs
            : this.config.lodMode === 0
              ? 11.0
              : precLod.streamTimeBudgetMs;
        const streamTimeBudgetMs = clamp(baseTimeBudgetMs * streamScale, 0.5, 45.0);
        let previewStreamOverride:
          | {
              focus: readonly [number, number, number];
              dist: number;
              lodModeOverride?: LodMode;
            }
          | undefined;
        if (this.directorPreviewPlan && this.directorPreviewAnchor) {
          const dur = Math.max(0.25, this.directorPreviewPlan.durationSec);
          const u = clamp(this.directorPreviewTime / dur, 0, 1);
          const pose = evaluateDirectorPose(
            this.directorPreviewPlan,
            u,
            this.directorPreviewAnchor,
          );
          previewStreamOverride = {
            focus: pose.streamFocus,
            dist: pose.streamDist,
            lodModeOverride: this.directorPreviewPlan.forceMaxVoxelDetail ? 0 : this.config.lodMode,
          };
        }

        this.updateHighResStreaming(
          hoveredHit,
          streamBudget,
          previewStreamOverride,
          streamTimeBudgetMs,
        );
      }
      if (this.config.showChunkBounds && this.chunkBoundsDirty) {
        this.refreshChunkBoundsOverlay();
      }
      this.terrainMeshForceDirty = false;
      const meshElapsed = performance.now() - meshT0;
      meshBuildMsThisFrame += meshElapsed;
      if (this.phase === 'title' || (worldLive && subCfg.terrainStreaming)) {
        subActive.terrainStreaming = true;
        subTimings.terrainStreaming = meshElapsed;
      }
    }

    if (this.adaptiveDprScale !== 1.0) {
      this.adaptiveDprScale = 1.0;
      this.applyEffectivePixelRatio();
    }

    const activeFocusDist = Math.max(
      this.planet.nativeVoxelSize * 0.5,
      this.camera.position.distanceTo(this.lastHighResFocus),
    );
    this.updateDynamicShadowFrustum(
      this.lastHighResFocus.x,
      this.lastHighResFocus.y,
      this.lastHighResFocus.z,
      activeFocusDist,
    );

    const renderT0 = performance.now();
    this.renderActiveScene();
    const renderSubmitMs = performance.now() - renderT0;
    this.pollGpuTimestamps();

    const gpuFluidStillOn = this.isGpuMultiphaseFluidActive();
    const gpuFluidTeleNow = gpuFluidStillOn ? this.gpuMultiphaseFluid?.getTelemetry(true) : undefined;
    const activeWaterCount = gpuFluidStillOn
      ? (gpuFluidTeleNow?.waterCount ?? 0)
      : this.fluid.waterCount;
    const activeMagmaCount =
      (gpuFluidStillOn ? (gpuFluidTeleNow?.magmaCount ?? 0) : this.fluid.magmaCount) +
      (this.magmaMesh?.count ?? 0);
    const activeSteamCount = gpuFluidStillOn
      ? (gpuFluidTeleNow?.steamCount ?? 0)
      : this.fluid.steamCount;
    const gpuVoxCount = this.gpuVoxelPipeline?.liveVisibleInstances ?? 0;
    const fvmCells = this.metabolism.grid.temperatureK.length;
    const entityCount =
      this.activeMeteors.length +
      this.activeWorms.length +
      this.activeVortices.length +
      this.activeShockwaves.length +
      (this.debrisMesh?.count ?? 0);
    const cloudCount = this.cloudPuffsMesh?.count ?? 0;
    const activeChunkTotal = this.activeChunks + this.highResActiveCount;

    this.perfTracker.recordSubsystemFrame({
      timingsMs: subTimings,
      enabled: subCfg,
      active: subActive,
      workloadLabels: {
        waterFluid: `${gpuFluidOn ? 'GPU ' : ''}${activeWaterCount} 粒子`,
        magmaFluid: `${gpuFluidOn ? 'GPU ' : ''}${activeMagmaCount} 熔滴`,
        steamFluid: `${gpuFluidOn ? 'GPU ' : ''}${activeSteamCount} 气团`,
        fvmFlux: `${fvmCells} 控制体`,
        metabolismReaction: `${this.metabolism.grid.hypergraph.numReactions} 反应`,
        terrainStreaming: `${activeChunkTotal} 区块`,
        gpuVoxel: this.isHardwareWebGpu()
          ? gpuVoxCount > 0
            ? `${gpuVoxCount} 实例`
            : 'WebGPU 就绪'
          : '非 WebGPU',
        playerPhysics:
          this.config.cameraMode === 'landing'
            ? `着陆 ${this.landingStage}`
            : this.config.locomotionMode === 'walk_jetpack'
              ? '步喷模式'
              : this.config.locomotionMode === 'vector_flight'
                ? '矢量飞行'
                : '正交机动',
        debrisEntities: `${entityCount} 实体`,
        atmosphereClouds: `${cloudCount} 云团`,
      },
    });

    this.perfTracker.recordCpuFrame({
      frameIntervalMs: rawDt > 0 ? rawDt * 1000 : 16.6,
      cpuTickMs: performance.now() - frameStart,
      simStepMs: simStepMsThisFrame,
      meshBuildMs: meshBuildMsThisFrame,
      renderSubmitMs,
    });

    // Throttled telemetry emission (~8Hz)
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.12) {
      this.telemetryTimer = 0;
      this.emitTelemetrySnapshot();
    }

    this.scheduleNextFrame();
  };

  private pollGpuTimestamps(): void {
    if (
      !this.config.gpuTimestampPollingEnabled ||
      !this.backendDiagnostic.gpuTimestampSupported ||
      this.gpuTimestampInFlight ||
      this.isOfflineRendering ||
      this.isDisposed
    ) {
      return;
    }
    const now = performance.now();
    if (now - this.lastGpuTimestampPollMs < 220) {
      return;
    }
    this.lastGpuTimestampPollMs = now;
    this.gpuTimestampInFlight = true;
    void this.renderer
      .resolveTimestampsAsync('render')
      .then((gpuMs) => {
        if (!this.isDisposed && typeof gpuMs === 'number' && Number.isFinite(gpuMs)) {
          this.perfTracker.recordGpuTime(gpuMs);
        }
      })
      .catch(() => {
        // Ignore transient timestamp loss/disjoint query errors
      })
      .finally(() => {
        this.gpuTimestampInFlight = false;
      });
  }

  private emitTelemetrySnapshot(): void {
    const refPos =
      this.config.cameraMode === 'fps'
        ? this.fpsPos
        : this.config.cameraMode === 'landing' && this.landingStage === 'landed'
          ? this.landingPos
          : this.config.cameraMode === 'detail'
            ? this.detailTarget
            : this.config.cameraMode === 'perspective'
              ? this.camera.position
              : this.playerPos;
    const r = refPos.length();
    const params = this.getGravityParams();

    const sunDirArr: [number, number, number] = [
      this.sunDirUniform.x,
      this.sunDirUniform.y,
      this.sunDirUniform.z,
    ];
    const nearWater = this.isGpuMultiphaseFluidActive()
      ? clamp(
          (1.0 -
            Math.abs(r - this.planet.baseRadius) / Math.max(0.8, this.planet.baseRadius * 0.12)) *
            this.planet.seedConfig.waterFill,
          0,
          1,
        )
      : clamp((this.fluid.sampleWaterAt(refPos.x, refPos.y, refPos.z) + 0.15) * 2.5, 0, 1);
    const localMat = this.planet.sampleNearestMaterial(
      refPos.x,
      refPos.y,
      refPos.z,
    );
    const activeAtmo = this.getEffectiveAtmosphere();
    const activeThermal = this.getEffectiveThermal();
    const atmoSample = sampleAtmosphereAtPoint(
      refPos.x,
      refPos.y,
      refPos.z,
      this.planet.baseRadius,
      activeAtmo,
      this.simTimeSec,
      nearWater,
    );
    const thermalSample = sampleThermalField(
      refPos.x,
      refPos.y,
      refPos.z,
      this.planet.baseRadius,
      sunDirArr,
      activeAtmo,
      activeThermal,
      this.simTimeSec,
      localMat,
      nearWater,
      computeHotspotDeltaC(refPos.x, refPos.y, refPos.z, this.thermalHotspots),
    );
    const sph = dirToLonLat(refPos.x, refPos.y, refPos.z);

    const renderInfo = this.renderer?.info?.render;
    const memInfo = this.renderer?.info?.memory;
    const perfWithMem = performance as Performance & {
      memory?: { usedJSHeapSize?: number; jsHeapSizeLimit?: number };
    };
    const jsHeapUsedMb =
      typeof perfWithMem.memory?.usedJSHeapSize === 'number'
        ? Number((perfWithMem.memory.usedJSHeapSize / (1024 * 1024)).toFixed(1))
        : null;
    const jsHeapLimitMb =
      typeof perfWithMem.memory?.jsHeapSizeLimit === 'number'
        ? Number((perfWithMem.memory.jsHeapSizeLimit / (1024 * 1024)).toFixed(0))
        : null;
    const dom = this.renderer?.domElement;

    const perf = this.perfTracker.buildSnapshot({
      backendInfo: this.backendDiagnostic,
      drawCalls: renderInfo?.drawCalls ?? 0,
      renderPasses: renderInfo?.frameCalls ?? 0,
      triangles: renderInfo?.triangles ?? 0,
      points: renderInfo?.points ?? 0,
      lines: renderInfo?.lines ?? 0,
      geometriesCount: memInfo?.geometries ?? 0,
      texturesCount: memInfo?.textures ?? 0,
      renderTargetsCount: memInfo?.renderTargets ?? 0,
      gpuMemoryBytes: memInfo?.total ?? 0,
      jsHeapUsedMb,
      jsHeapLimitMb,
      pixelRatio: this.renderer?.getPixelRatio?.() ?? 1,
      canvasWidth: dom?.width ?? Math.max(1, this.container.clientWidth),
      canvasHeight: dom?.height ?? Math.max(1, this.container.clientHeight),
    });

    const datum = this.getCoordDatum();
    const playerCoord = worldToCoord([refPos.x, refPos.y, refPos.z], this.config.coordSystem, datum);
    const hoveredCoord = this.lastHoveredWorldPos
      ? worldToCoord(this.lastHoveredWorldPos, this.config.coordSystem, datum)
      : null;

    const probeWorldPos = this.lockedVoxWorldPos ?? this.lastHoveredWorldPos;
    const hoveredVoxProfile =
      probeWorldPos &&
      (this.metabolismUiOpen ||
        this.config.terrainOverlay === 'metabolism' ||
        this.config.debugProbeEnabled)
        ? this.metabolism.getVoxChemicalProfile(
            probeWorldPos[0],
            probeWorldPos[1],
            probeWorldPos[2],
          )
        : null;

    const histSnap = this.planet.getHistorySnapshot();
    const gpuVoxelTele = this.gpuVoxelPipeline
      ? this.gpuVoxelPipeline.getTelemetry(
          this.config.gpuVoxelPipelineEnabled ?? true,
          this.isGpuVoxelInstancingActive(),
        )
      : undefined;
    const gpuFluidTele = this.gpuMultiphaseFluid
      ? this.gpuMultiphaseFluid.getTelemetry(
          !this.gpuFluidFaulted && (this.config.gpuMultiphaseFluidEnabled ?? true),
        )
      : undefined;
    const gpuFluidOn = Boolean(gpuFluidTele?.active) && this.isGpuMultiphaseFluidActive();

    const lookVec: [number, number, number] = this.camera
      ? (() => {
          this.camera.getWorldDirection(this._v3);
          return [this._v3.x, this._v3.y, this._v3.z];
        })()
      : [this.playerFwd.x, this.playerFwd.y, this.playerFwd.z];
    const attitude = computeFlightTelemetryAttitude(
      [refPos.x, refPos.y, refPos.z],
      [this.playerVel.x, this.playerVel.y, this.playerVel.z],
      lookVec,
    );
    const localRefUp: [number, number, number] =
      this.config.cameraMode === 'landing' && this.landingStage === 'landed'
        ? [this.landingUp.x, this.landingUp.y, this.landingUp.z]
        : [this.playerUp.x, this.playerUp.y, this.playerUp.z];
    const camPosForGyro: [number, number, number] = this.camera
      ? [this.camera.position.x, this.camera.position.y, this.camera.position.z]
      : [refPos.x, refPos.y, refPos.z];
    const camUpForGyro: [number, number, number] = this.camera
      ? [this.camera.up.x, this.camera.up.y, this.camera.up.z]
      : localRefUp;
    const gyro = computeCameraGyroscopeAttitude(
      camPosForGyro,
      lookVec,
      camUpForGyro,
      localRefUp,
    );
    const basisProj = computeCameraBasisAxes(lookVec, camUpForGyro);

    this.onTelemetry({
      altitude: r - this.planet.baseRadius,
      localGravity: computeGravityMagnitude(r, params),
      escapeVelocity: computeEscapeVelocity(r, params),
      waterParticles: gpuFluidOn
        ? Math.max(this.fluid.waterCount, gpuFluidTele?.waterCount ?? 0)
        : this.fluid.activeCount,
      terrainVertices: this.totalTerrainVertices + this.highResVertices,
      backend: this.backendDiagnostic.backend,
      grounded:
        this.config.cameraMode === 'landing'
          ? this.landingGrounded
          : this.playerGrounded,
      cameraMode: this.config.cameraMode,
      fps: perf.fps,
      frameTimeMs: perf.frameTimeMs,
      simStepMs: perf.simStepMs,
      lodCounts: [...this.lodCounts] as [number, number, number, number],
      activeChunks: this.activeChunks + this.highResActiveCount,
      planetRadius: this.planet.baseRadius,
      voxelRadius: this.planet.voxelRadius,
      nativeVoxelSize: this.planet.nativeVoxelSize,
      seed: this.planet.seedConfig.seed,
      fpsSpeed: this.fpsSpeed,
      hoveredProbe: this.lastProbe,
      localTempC: thermalSample.tempC,
      localTempK: thermalSample.tempK,
      localPressureAtm: atmoSample.pressureAtm,
      localHumidity: atmoSample.humidity,
      windSpeedMs: atmoSample.windSpeedMs,
      atmoLayer: atmoSample.layerName,
      thermalRegime: thermalSample.regime,
      playerLatDeg: (sph.latRad * 180) / Math.PI,
      playerLonDeg: (sph.lonRad * 180) / Math.PI,
      sunDir: sunDirArr,
      simTimeSec: this.simTimeSec,
      voxelRevision: this.planet.voxelRevision,
      landingStage: this.landingStage,
      detailZoomMag: Number(this.detailOptics.magnification.toFixed(1)),
      perspectiveFov: this.config.perspectiveFov,
      tractorBeam: { ...this.tractorTelemetry },
      backendInfo: this.backendDiagnostic,
      perf,
      playerCoord,
      hoveredCoord,
      hoveredWorldPos: this.lastHoveredWorldPos,
      hoveredAttitude: this.lastHoveredAttitude,
      hoveredVoxProfile,
      voxLocked: Boolean(this.lockedVoxWorldPos),
      interiorCutawayEnabled: this.planet.isInteriorCutawayEnabled(),
      metabolismSummary: this.metabolism.getSummarySnapshot(),
      gpuVoxel: gpuVoxelTele,
      gpuFluid: gpuFluidTele,
      magmaParticles: gpuFluidOn ? (gpuFluidTele?.magmaCount ?? 0) : this.fluid.magmaCount,
      steamParticles: gpuFluidOn ? (gpuFluidTele?.steamCount ?? 0) : this.fluid.steamCount,
      peakFluidPressureAtm: Math.max(
        this.fluid.peakPressureAtm,
        gpuFluidTele?.peakPressureAtm ?? 1.0,
        gpuVoxelTele?.peakPressureAtm ?? 1.0,
      ),
      peakFluidTempK: Math.max(this.fluid.peakTempK, gpuFluidTele?.peakTempK ?? 289),
      gpuFluidActive: gpuFluidOn,
      canUndo: histSnap.canUndo,
      canRedo: histSnap.canRedo,
      undoCount: histSnap.undoCount,
      redoCount: histSnap.redoCount,
      historyCapacity: histSnap.capacity,
      undoLabel: histSnap.undoLabel,
      redoLabel: histSnap.redoLabel,
      locomotionMode: this.config.locomotionMode ?? 'walk_jetpack',
      playerVelocity: [this.playerVel.x, this.playerVel.y, this.playerVel.z],
      playerSpeedMs: attitude.speedMs,
      playerHeadingDeg: attitude.headingDeg,
      playerPitchDeg: attitude.pitchDeg,
      jetpackActive: this.jetpackActive,
      cameraZoomNorm: this.getCameraZoomNorm(),
      cameraZoomDistM: this.getCameraZoomBounds().cur,
      gyroPitchDeg: gyro.pitchDeg,
      gyroRollDeg: gyro.rollDeg,
      gyroHeadingDeg: gyro.headingDeg,
      gyroInverted: gyro.isInverted,
      gyroPitchState: gyro.pitchState,
      gyroPitchLabel: gyro.pitchLabel,
      gyroCamForward: basisProj.camForward,
      gyroCamUp: basisProj.camUp,
      gyroCamRight: basisProj.camRight,
      orbitCameraUnlocked: Boolean(this.config.orbitCameraUnlocked),
      smartCameraEnabled: this.config.smartCameraEnabled ?? true,
      pointerLocked: this.isPointerLocked,
      compoundEyeActualFacets: this.cachedCompoundEyeLayout?.cells.length,
      compoundEyeCellRes: this.cachedCompoundEyeLayout?.effectiveCellRes,
      compoundEyeAtlasSize: this.cachedCompoundEyeLayout
        ? [this.cachedCompoundEyeLayout.atlasWidth, this.cachedCompoundEyeLayout.atlasHeight]
        : undefined,
      generatorMode: this.planet.seedConfig.generatorMode ?? 'geodynamic',
      geodynamicSummary: this.planet.getGeodynamicSummary(),
      lifecycle: this.getLifecycleState(),
      lifecycleHistory: [...this.lifecycleHistory],
      effectiveAtmosphere: activeAtmo,
      effectiveThermal: activeThermal,
      lifecycleRates: { ...this.lifecycleRates },
      hoveredGeodynamics: (() => {
        const gf = this.planet.getGeodynamicField();
        const hp = this.lastHoveredWorldPos;
        if (!gf || !hp) return null;
        const len = Math.hypot(hp[0], hp[1], hp[2]);
        if (len < 1e-6) return null;
        const s = gf.sampleSphericalFields(hp[0] / len, hp[1] / len, hp[2] / len);
        const cls = classifyTectonicRegime(s);
        return {
          ...s,
          regimeLabel: cls.regimeLabel,
          crustType: cls.crustType,
        };
      })(),
      playerGeodynamics: (() => {
        const gf = this.planet.getGeodynamicField();
        if (!gf || r < 1e-6) return null;
        const s = gf.sampleSphericalFields(refPos.x / r, refPos.y / r, refPos.z / r);
        const cls = classifyTectonicRegime(s);
        return {
          ...s,
          regimeLabel: cls.regimeLabel,
          crustType: cls.crustType,
        };
      })(),
      activePipelines: {
        terrainEngine: this.isGpuVoxelDdaActive()
          ? 'GPU DDA 光追体素'
          : this.isGpuVoxelInstancingActive()
            ? 'GPU 实例化体素'
            : this.config.terrainRenderMode === 'blocky'
              ? `CPU 方块 (${this.config.blockyRenderAlgorithm})`
              : `CPU 平滑 (${this.config.smoothMeshAlgorithm})`,
        fluidEngine: gpuFluidOn
          ? `WebGPU 多相 SPH (${this.config.fluidRenderStyle})`
          : `CPU SPH (${this.config.fluidRenderStyle})`,
        fvmEngine: `${this.metabolism.computeBackend === 'webgpu' ? 'WebGPU' : 'CPU'} FVM (${this.metabolism.mode})`,
        couplingActive: Boolean(this.lifecycleState.lifecycleEnabled && this.lifecycleState.couplingEnabled),
        geoFluidActive: Boolean(this.config.fluidGeoCouplingEnabled ?? true),
      },
      explorerEnv: evaluateExplorerEnvironment(
        thermalSample.tempC,
        atmoSample.pressureAtm,
        this.lifecycleState.atmosphericO2Pct,
        hoveredVoxProfile,
      ),
      gravitySandbox: this.gravitySandbox.getSnapshot(),
      systemScience: this.sampleSystemScience(),
      climateReservoir: this.crossScaleCoupler.getAuditSnapshot().reservoir,
    });
  }

  public getSystemScienceSnapshot(): SystemScienceSnapshot {
    return {
      ...this.systemScience.getSnapshot(),
      crossScaleAudit: this.crossScaleCoupler.getAuditSnapshot(),
    };
  }

  public setClosedLoopClimateEnabled(enabled: boolean): void {
    this.crossScaleCoupler.setClosedLoopEnabled(enabled);
    this.systemScience.recordEvent({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      domain: 'user',
      severity: 'info',
      code: ScienceEventCode.USER_ACTION,
      label: enabled ? '启用跨尺度严格闭环气候耦合' : '切换至手动气候参数模式',
    });
    this.emitTelemetrySnapshot();
  }

  public recordSystemScienceEvent(input: RecordScienceEventInput): void {
    this.systemScience.recordEvent({
      ...input,
      simTimeSec: input.simTimeSec ?? this.simTimeSec,
      ageGa: input.ageGa ?? this.lifecycleState.ageGa,
    });
  }

  public clearSystemScience(): void {
    this.systemScience.reset();
    this.crossScaleCoupler.reset();
    this.lastSeenGeoEventCount = 0;
    this.lastSeenFeedbackLogCount = 0;
    this.lastSeenGeoEventKey = '';
    this.lastSeenFeedbackKey = '';
    this.lastCosmosCauseId = null;
    this.lastVolcanoCauseId = null;
    this.lastAtmosCauseId = null;
    this.lastCouplerSampleSimSec = this.simTimeSec;
    this.lastTerrainDeltaMassKg = 0;
  }

  private sampleSystemScience(): SystemScienceCompactTelemetry {
    const met = this.metabolism.getSummarySnapshot();
    const grav = this.gravitySandbox.getSnapshot();

    // Bridge newly emitted geological & feedback logs with explicit causal edges
    const geoLogs = met.geologicalStats.recentGeoEvents;
    if (geoLogs.length > 0) {
      const latestGeo = geoLogs[geoLogs.length - 1];
      const geoKey = `${latestGeo.stepIndex}:${latestGeo.kind}:${geoLogs.length}`;
      if (geoKey !== this.lastSeenGeoEventKey) {
        const startIdx = geoLogs.length > this.lastSeenGeoEventCount ? this.lastSeenGeoEventCount : Math.max(0, geoLogs.length - 1);
        for (let i = startIdx; i < geoLogs.length; i++) {
          const g = geoLogs[i];
          const code =
            g.kind === 'volcano'
              ? ScienceEventCode.VOLCANO_ERUPTION
              : g.kind === 'quake'
                ? ScienceEventCode.TECTONIC_QUAKE
                : g.kind === 'uplift'
                  ? ScienceEventCode.PLATEAU_UPLIFT
                  : g.kind === 'hydrothermal' || g.kind === 'magma_chamber'
                    ? ScienceEventCode.THERMAL_HOTSPOT
                    : ScienceEventCode.FLUVIAL_EROSION;
          const ev = this.systemScience.recordEvent({
            simTimeSec: this.simTimeSec,
            ageGa: this.lifecycleState.ageGa,
            domain: 'geology',
            severity: g.kind === 'volcano' || g.kind === 'quake' ? 'phase' : 'info',
            code,
            label: g.summary,
            causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
            magnitude: g.magnitudeMw ?? 1,
          });
          if (g.kind === 'volcano' || g.kind === 'quake') {
            this.lastVolcanoCauseId = ev.id;
            if (g.kind === 'volcano') {
              const deg = this.crossScaleCoupler.transferVolcanicDegassing({
                simTimeSec: this.simTimeSec,
                requestedH2oKg: 3.5e15 * Math.max(0.5, g.magnitudeMw ?? 1),
                requestedCo2Kg: 1.8e15 * Math.max(0.5, g.magnitudeMw ?? 1),
                requestedAerosolKg: 4.5e14 * Math.max(0.5, g.magnitudeMw ?? 1),
                requestedHeatJ: 4.0e20 * Math.max(0.5, g.magnitudeMw ?? 1),
                causeEventId: ev.id,
              });
              if (deg.h2oMassKg + deg.co2MassKg > 0) {
                const dgEv = this.systemScience.recordEvent({
                  simTimeSec: this.simTimeSec,
                  ageGa: this.lifecycleState.ageGa,
                  domain: 'atmosphere',
                  severity: 'phase',
                  code: ScienceEventCode.ATMOS_DEGASSING,
                  label: `火山脱气入大气 (${((deg.h2oMassKg + deg.co2MassKg) / 1e15).toFixed(2)} Pg)`,
                  causeIds: [ev.id],
                  magnitude: (deg.h2oMassKg + deg.co2MassKg) / 1e15,
                  metrics: { h2oMassKg: deg.h2oMassKg, co2MassKg: deg.co2MassKg, aerosolMassKg: deg.aerosolMassKg },
                });
                this.lastAtmosCauseId = dgEv.id;
              }
            }
          }
        }
        this.lastSeenGeoEventCount = geoLogs.length;
        this.lastSeenGeoEventKey = geoKey;
      }
    }

    const fbLogs = met.feedbackStats.eventLogs;
    if (fbLogs.length > 0) {
      const latestFb = fbLogs[fbLogs.length - 1];
      const fbKey = `${latestFb.stepIndex}:${latestFb.kind}:${fbLogs.length}`;
      if (fbKey !== this.lastSeenFeedbackKey) {
        const startIdx = fbLogs.length > this.lastSeenFeedbackLogCount ? this.lastSeenFeedbackLogCount : Math.max(0, fbLogs.length - 1);
        for (let i = startIdx; i < fbLogs.length; i++) {
          const f = fbLogs[i];
          const isTerrain = f.kind === 'porosity_sync' || f.kind === 'mineral_crystal' || f.kind === 'mineral_basalt' || f.kind === 'acid_etch';
          const code =
            f.kind === 'thermal'
              ? ScienceEventCode.THERMAL_HOTSPOT
              : f.kind === 'mineral_crystal' || f.kind === 'mineral_basalt'
                ? ScienceEventCode.MINERAL_DEPOSIT
                : f.kind === 'acid_etch'
                  ? ScienceEventCode.ACID_ETCH
                  : f.kind === 'porosity_sync'
                    ? ScienceEventCode.POROSITY_SYNC
                    : ScienceEventCode.USER_ACTION;
          this.systemScience.recordEvent({
            simTimeSec: this.simTimeSec,
            ageGa: this.lifecycleState.ageGa,
            domain: isTerrain ? 'terrain' : 'fvm',
            severity: 'info',
            code,
            label: f.summary,
            causeIds: this.lastVolcanoCauseId ? [this.lastVolcanoCauseId] : [],
          });
        }
        this.lastSeenFeedbackLogCount = fbLogs.length;
        this.lastSeenFeedbackKey = fbKey;
      }
    }

    // Roll up real cross-scale conservation & entropy channels
    const latestHist = grav.history[grav.history.length - 1];
    let gravMass = 0;
    let gravKE = 0;
    let gravPx = 0;
    let gravPy = 0;
    let gravPz = 0;
    let tidalSum = 0;
    for (const b of grav.bodies) {
      const m = Math.max(0, b.massKg ?? 0);
      gravMass += m;
      const spdSq = b.vx * b.vx + b.vy * b.vy + b.vz * b.vz;
      gravKE += 0.5 * m * spdSq;
      gravPx += m * b.vx;
      gravPy += m * b.vy;
      gravPz += m * b.vz;
      tidalSum += Math.abs(b.tidalStretchAccel ?? 0);
    }

    const fvmTel = met.telemetry;
    const fvmCons = fvmTel.conservation;
    const openFvm = fvmTel.boundaryMode === 'open';
    const r0 = this.planet.baseRadius;
    const estShellMassKg = (4 / 3) * Math.PI * Math.pow(r0, 3) * 2800;
    const stellarRate = Math.max(0.05, (this.lifecycleState.stellarLuminosityRel ?? 1.0) * 0.25);
    const volcanicRate = Math.max(0, met.geologicalStats.hydrothermalFluxRate * 0.4 + met.feedbackStats.peakExothermicDeltaC * 0.01);
    const fluidRate = Math.max(0, this.fluid.activeCount * 0.0005);

    // Step Batch 2 closed-loop coupler (tidal heat -> mantle, radiative/ice/weathering/hydrology feedback)
    const dtCoupler = clamp(this.simTimeSec - this.lastCouplerSampleSimSec, 0, 1.5);
    this.lastCouplerSampleSimSec = this.simTimeSec;
    if (dtCoupler > 0) {
      const tidalRes = this.crossScaleCoupler.transferTidalDissipation({
        simTimeSec: this.simTimeSec,
        dtSec: dtCoupler,
        tidalPowerW: tidalSum * 2.5e12,
        causeEventId: this.lastCosmosCauseId,
      });
      if (tidalRes.shouldTriggerVolcano) {
        const tvEv = this.systemScience.recordEvent({
          simTimeSec: this.simTimeSec,
          ageGa: this.lifecycleState.ageGa,
          domain: 'astrophysics',
          severity: 'phase',
          code: ScienceEventCode.TIDAL_HEATING,
          label: `潮汐耗散热阈值突破 (${(tidalRes.depositedJ / 1e18).toFixed(1)} EJ)`,
          causeIds: this.lastCosmosCauseId ? [this.lastCosmosCauseId] : [],
          magnitude: tidalRes.depositedJ / 1e18,
        });
        this.lastVolcanoCauseId = tvEv.id;
      }

      const cliRes = this.crossScaleCoupler.stepClimateFeedback({
        simTimeSec: this.simTimeSec,
        dtSec: dtCoupler,
        solarIrradianceWm2: this.config.thermal.solarIrradiance,
        greenhouseMult: this.config.atmosphere.greenhouseFactor,
        causeEventId: this.lastAtmosCauseId ?? this.lastVolcanoCauseId,
      });
      if (cliRes.phaseAlert) {
        const cCode =
          cliRes.phaseAlert.code === 'condensation'
            ? ScienceEventCode.CLOUD_CONDENSATION
            : cliRes.phaseAlert.code === 'evaporation'
              ? ScienceEventCode.EVAPORATION_PULSE
              : cliRes.phaseAlert.code === 'ice_shift'
                ? ScienceEventCode.ICE_ALBEDO_SHIFT
                : cliRes.phaseAlert.code === 'weathering'
                  ? ScienceEventCode.WEATHERING_DRAWDOWN
                  : ScienceEventCode.CLIMATE_FEEDBACK;
        const clEv = this.systemScience.recordEvent({
          simTimeSec: this.simTimeSec,
          ageGa: this.lifecycleState.ageGa,
          domain: 'atmosphere',
          severity: cliRes.phaseAlert.code === 'condensation' || cliRes.phaseAlert.code === 'aerosol_cooling' ? 'phase' : 'info',
          code: cCode,
          label: cliRes.phaseAlert.label,
          causeIds: this.lastAtmosCauseId ? [this.lastAtmosCauseId] : this.lastVolcanoCauseId ? [this.lastVolcanoCauseId] : [],
          magnitude: cliRes.phaseAlert.magnitude,
        });
        this.lastAtmosCauseId = clEv.id;
      }
      // Project dynamic closed-loop state back into renderer atmosphere/thermal configs
      this.crossScaleCoupler.projectOntoConfigs(this.config.atmosphere, this.config.thermal);
    }

    const couplerAudit = this.crossScaleCoupler.getAuditSnapshot();
    const latentEntropyRate =
      (couplerAudit.reservoir.latentCoolingFluxW + couplerAudit.reservoir.latentWarmingFluxW) * 1e-22;

    this.systemScience.updateConservationAndSample({
      simTimeSec: this.simTimeSec,
      ageGa: this.lifecycleState.ageGa,
      cosmos: {
        bodyCount: grav.bodies.length,
        totalMassKg: gravMass,
        kineticEnergyJ: gravKE,
        potentialEnergyJ: 0,
        energyDriftRel: latestHist?.energyDriftRel ?? 0,
        momentum: [gravPx, gravPy, gravPz],
        tidalHeatRate: tidalSum * 0.35,
      },
      atmosphere: {
        massKg: this.crossScaleCoupler.getTotalAtmosMassKg(),
        thermalEnergyJ: couplerAudit.reservoir.atmosThermalEnergyJ,
        latentHeatEntropyRate: Math.max(0, latentEntropyRate),
        relErr: Math.max(couplerAudit.globalClosedMassRelErr, couplerAudit.globalClosedEnergyRelErr),
        openBoundary: !couplerAudit.reservoir.closedLoopEnabled,
        note: couplerAudit.reservoir.closedLoopEnabled
          ? `闭环 P=${couplerAudit.reservoir.surfacePressureAtm.toFixed(2)}atm · RH=${Math.round(couplerAudit.reservoir.relativeHumidity * 100)}%`
          : '手动强迫模式',
      },
      fvm: {
        totalMassKg: fvmCons.totalMassPostReactKg,
        totalEnergyJ: fvmTel.totalInternalEnergyJ,
        boundaryFeedMassKg: fvmCons.boundaryFeedMassKg,
        boundaryExhaustMassKg: fvmCons.boundaryExhaustMassKg,
        absMassErrKg: fvmCons.totalMassBalanceResidualKg,
        relMassErr: fvmCons.relativeError,
        openBoundary: openFvm,
        entropyProdRate: Math.max(0, fvmTel.totalEntropyProdRate),
      },
      terrain: {
        estimatedMassKg: estShellMassKg,
        deltaMassKg: this.lastTerrainDeltaMassKg,
      },
      fluid: {
        activeCount: this.fluid.activeCount,
        dissipationRate: fluidRate,
      },
      astrophysics: {
        stellarFluxRate: stellarRate,
        volcanicHeatRate: volcanicRate,
        lifeEntropyRate: Math.max(0, (met.cellularBio?.protocellBiomassMolM3 ?? 0) * 0.02),
      },
    });
    this.lastTerrainDeltaMassKg *= 0.85;
    return this.systemScience.getCompactTelemetry();
  }

  private isHardwareWebGpu(): boolean {
    return Boolean(this.renderer) && this.backendDiagnostic.backend === 'WebGPU';
  }

  private isGpuVoxelInstancingActive(): boolean {
    return (
      this.hasWorld &&
      !this.gpuVoxelFaulted &&
      Boolean(this.gpuVoxelPipeline?.gpuHealthy) &&
      (this.gpuVoxelPipeline?.liveVisibleInstances ?? 0) > 0 &&
      this.isHardwareWebGpu() &&
      (this.config.gpuVoxelPipelineEnabled ?? true) &&
      this.config.terrainRenderMode === 'blocky' &&
      resolveBlockyRenderAlgorithm(this.config.blockyRenderAlgorithm) === 'gpu_instanced'
    );
  }

  private isGpuVoxelDdaActive(): boolean {
    return (
      this.hasWorld &&
      !this.gpuVoxelFaulted &&
      Boolean(this.gpuVoxelPipeline?.gpuHealthy) &&
      this.isHardwareWebGpu() &&
      (this.config.gpuVoxelPipelineEnabled ?? true) &&
      this.config.terrainRenderMode === 'blocky' &&
      resolveBlockyRenderAlgorithm(this.config.blockyRenderAlgorithm) === 'gpu_dda'
    );
  }

  private isAnyGpuVoxelMeshActive(): boolean {
    return this.isGpuVoxelInstancingActive() || this.isGpuVoxelDdaActive();
  }

  private isGpuMultiphaseFluidActive(): boolean {
    return (
      this.hasWorld &&
      !this.gpuFluidFaulted &&
      Boolean(this.gpuMultiphaseFluid?.gpuHealthy) &&
      this.isHardwareWebGpu() &&
      (this.config.gpuMultiphaseFluidEnabled ?? true)
    );
  }

  private fallbackFluidToCpuOnFault(): void {
    this.gpuFluidFaulted = true;
    if (this.gpuMultiphaseFluid) {
      if (this.fluid.activeCount === 0 && !this.lastSeaHidden) {
        const snap = this.gpuMultiphaseFluid.exportCpuSnapshot(MAX_FLUID_PARTICLES);
        if (snap.activeCount > 0) {
          this.fluid.importState(snap);
        }
      }
      this.gpuMultiphaseFluid.gpuHealthy = false;
      this.gpuMultiphaseFluid.particleMesh.visible = false;
      this.gpuMultiphaseFluid.ssfrProxyMesh.visible = false;
    }
    if (this.fluid.activeCount === 0 && !this.lastSeaHidden) {
      this.fluid.seedInitialLakes(this.planet);
    }
    this.waterMeshDirty = true;
    this.rebuildWaterMesh();
    this.updateSplashInstances();
    this.syncGpuVoxelMeshVisibility();
    this.telemetryTimer = 1;
  }

  private syncGpuVoxelLocalRegion(wx: number, wy: number, wz: number, radius: number): void {
    if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
      this.gpuVoxelPipeline.syncLocalRegionFromPlanet(this.planet, wx, wy, wz, radius);
    }
  }

  private syncGpuVoxelSegmentRegion(
    sx: number,
    sy: number,
    sz: number,
    ex: number,
    ey: number,
    ez: number,
    radius: number,
  ): void {
    if (this.gpuVoxelPipeline && this.isHardwareWebGpu()) {
      const mx = (sx + ex) * 0.5;
      const my = (sy + ey) * 0.5;
      const mz = (sz + ez) * 0.5;
      const halfLen = Math.hypot(ex - sx, ey - sy, ez - sz) * 0.5;
      this.gpuVoxelPipeline.syncLocalRegionFromPlanet(this.planet, mx, my, mz, halfLen + radius);
    }
  }

  private initGpuVoxelAndFluidPipelines(): void {
    if (!this.scene || !this.isHardwareWebGpu()) return;
    if (this.gpuMacroShellBaker) {
      this.gpuMacroShellBaker.dispose();
      this.gpuMacroShellBaker = null;
    }
    if (this.gpuVoxelPipeline) {
      this.scene.remove(this.gpuVoxelPipeline.instancedMesh);
      this.scene.remove(this.gpuVoxelPipeline.ddaMesh);
      this.gpuVoxelPipeline.dispose();
    }
    if (this.gpuMultiphaseFluid) {
      this.scene.remove(this.gpuMultiphaseFluid.particleMesh);
      this.scene.remove(this.gpuMultiphaseFluid.ssfrProxyMesh);
      this.gpuMultiphaseFluid.dispose();
    }

    this.ensureWebGpuDeviceErrorListener();
    const { maxComputeStorage, maxFragStorage } = this.getWebGpuStorageLimits();
    const gpuSolver =
      maxFragStorage >= FVM_FRAGMENT_STORAGE_BUFFER_COUNT &&
      maxComputeStorage >= 8 &&
      !this.metabolismFaulted &&
      this.metabolism.gpuSolver?.gpuHealthy
        ? this.metabolism.gpuSolver
        : null;
    const fvmSampler = gpuSolver
      ? (
          worldPos: Parameters<typeof gpuSolver.buildTerrainColorSampleFn>[0],
          channel: Parameters<typeof gpuSolver.buildTerrainColorSampleFn>[1],
        ) => gpuSolver.buildTerrainColorSampleFn(worldPos, channel)
      : undefined;

    this.gpuVoxelPipeline = new GpuVoxelPipeline(
      this.planet,
      undefined,
      fvmSampler,
      this.gpuFvmActiveNode,
      this.gpuFvmChannelNode,
    );
    this.gpuVoxelPipeline.onSurfaceCountReady = () => {
      if (!this.isDisposed) {
        this.syncGpuVoxelMeshVisibility();
      }
    };
    if (this.gpuVoxelFaulted) {
      this.gpuVoxelPipeline.gpuHealthy = false;
    }
    this.scene.add(this.gpuVoxelPipeline.instancedMesh);
    this.scene.add(this.gpuVoxelPipeline.ddaMesh);

    this.gpuMacroShellBaker = new GpuMacroShellBaker(this.gpuVoxelPipeline);

    this.gpuMultiphaseFluid = new GpuMultiphaseFluidSolver(
      this.planet,
      this.gpuVoxelPipeline,
    );
    if (maxComputeStorage < 7) {
      this.gpuFluidFaulted = true;
    }
    this.gpuMultiphaseFluid.gpuHealthy = !this.gpuFluidFaulted && maxComputeStorage >= 7;
    this.gpuMultiphaseFluid.setFluidRenderStyle(
      resolveFluidRenderStyle(this.config.fluidRenderStyle),
      clampFluidSmoothScale(this.config.fluidSmoothScale),
    );
    this.scene.add(this.gpuMultiphaseFluid.particleMesh);
    this.scene.add(this.gpuMultiphaseFluid.ssfrProxyMesh);
  }

  private syncGpuVoxelMeshVisibility(): void {
    const blockyAlgo = resolveBlockyRenderAlgorithm(this.config.blockyRenderAlgorithm);
    if (
      this.hasWorld &&
      this.config.terrainRenderMode === 'blocky' &&
      blockyAlgo === 'gpu_instanced' &&
      this.gpuVoxelPipeline?.gpuHealthy &&
      this.gpuVoxelPipeline.liveVisibleInstances === 0 &&
      (this.config.gpuVoxelPipelineEnabled ?? true) &&
      this.isHardwareWebGpu()
    ) {
      if (this.renderer) {
        const dispatched = this.gpuVoxelPipeline.rebuildSurfaceGpu(
          this.renderer,
          this.planet.isInteriorCutawayEnabled(),
        );
        if (!dispatched) {
          this.gpuVoxelPipeline.rebuildSurfaceCpu(this.planet.isInteriorCutawayEnabled());
        }
      } else {
        this.gpuVoxelPipeline.rebuildSurfaceCpu(this.planet.isInteriorCutawayEnabled());
      }
    }
    const gpuInstancingOn = this.isGpuVoxelInstancingActive();
    const gpuDdaOn = this.isGpuVoxelDdaActive();
    const gpuVoxelMeshOn = gpuInstancingOn || gpuDdaOn;
    if (this.gpuVoxelPipeline) {
      this.gpuVoxelPipeline.instancedMesh.visible = gpuInstancingOn;
      this.gpuVoxelPipeline.ddaMesh.visible = gpuDdaOn;
      if (gpuInstancingOn) {
        this.gpuVoxelPipeline.needsSurfaceExtract = true;
      }
      if (gpuVoxelMeshOn) {
        const effAtmo = this.getEffectiveAtmosphere();
        const effTh = this.getEffectiveThermal();
        this.gpuVoxelPipeline.syncUniforms({
          planetRadius: this.planet.baseRadius,
          surfaceAtm: effAtmo.surfacePressureAtm,
          gravityScale: this.config.gravityScale,
          coreTempC: effTh.coreTempC,
          sunDir: [this.sunDirUniform.x, this.sunDirUniform.y, this.sunDirUniform.z],
          cutawayActive: this.planet.isInteriorCutawayEnabled(),
          overlayMode: this.config.terrainOverlay,
          voxelEdges: this.config.voxelEdges,
          bloomEnabled: this.config.renderQuality.bloomEnabled,
          visualStyle: resolveVisualStyleMode(this.config.visualStyle),
          ddaMaxSteps: clampDdaMaxSteps(this.config.ddaMaxSteps),
          ddaDensityThreshold: clampDdaDensityThreshold(this.config.ddaDensityThreshold),
          voxelEdgeWidth: clampVoxelEdgeWidth(this.config.voxelEdgeWidth),
        });
      }
    }
    this.syncFluidVisualsForCurrentMode(this.hasWorld, false);
    if (gpuVoxelMeshOn) {
      for (const m of this.chunkMeshes) {
        if (m) m.visible = false;
      }
      if (this.highResGroup) {
        this.highResGroup.visible = false;
      }
    } else if (this.hasWorld) {
      const showMacro = !this.planet.isHighResStreaming || !this.lastHighResHideMacro;
      for (const m of this.chunkMeshes) {
        if (m) m.visible = showMacro;
      }
      if (this.highResGroup) {
        this.highResGroup.visible = true;
      }
    }
  }

  private syncGpuPipelinesFullPlanet(options?: { skipFluidReseed?: boolean }): void {
    if (!this.isHardwareWebGpu()) return;
    const desiredAxis = Math.min(MAX_GPU_VOXEL_AXIS, Math.max(16, this.planet.gridN));
    if (
      !this.gpuVoxelPipeline ||
      Math.abs(this.gpuVoxelPipeline.worldHalf - this.planet.worldHalf) > 1e-4 ||
      this.gpuVoxelPipeline.axisSize !== desiredAxis ||
      Math.abs(this.gpuVoxelPipeline.baseRadius - this.planet.baseRadius) > 1e-4
    ) {
      this.initGpuVoxelAndFluidPipelines();
      this.rebuildTerrainMaterialBindings();
    }
    if (this.gpuVoxelPipeline) {
      this.gpuVoxelPipeline.uploadFromPlanet(this.planet, this.renderer);
    }
    this.scheduleOrBakeMacroShell();
    if (this.gpuMultiphaseFluid && !this.gpuFluidFaulted && !options?.skipFluidReseed) {
      this.gpuMultiphaseFluid.seedLakesFromPlanet(this.planet);
      if (
        (this.config.gpuMultiphaseFluidEnabled ?? true) &&
        this.renderer &&
        this.gpuMultiphaseFluid.gpuHealthy
      ) {
        this.gpuMultiphaseFluid.preSettle(this.renderer, 12);
        if (!this.gpuMultiphaseFluid.gpuHealthy) {
          this.fallbackFluidToCpuOnFault();
        }
      }
    }
    this.syncGpuVoxelMeshVisibility();
  }

  private dispatchGpuVoxelAndFluidStep(
    dt: number,
    runWater = true,
    runMagma = true,
    runSteam = true,
    runGpuVoxel = true,
  ): {
    fluidDispatchMs: number;
    waterFbMs: number;
    magmaFbMs: number;
    gpuVoxelMs: number;
    gpuVoxelRan: boolean;
  } {
    const scale = this.getPlanetScale();
    const sunDirArr: [number, number, number] = [
      this.sunDirUniform.x,
      this.sunDirUniform.y,
      this.sunDirUniform.z,
    ];

    const anyFluidOn = runWater || runMagma || runSteam;
    let fluidDispatchMs = 0;
    let waterFbMs = 0;
    let magmaFbMs = 0;
    let gpuVoxelMs = 0;
    let gpuVoxelRan = false;

    if (
      anyFluidOn &&
      this.isHardwareWebGpu() &&
      !this.gpuFluidFaulted &&
      this.gpuMultiphaseFluid?.gpuHealthy &&
      (this.config.gpuMultiphaseFluidEnabled ?? true)
    ) {
      const fT0 = performance.now();
      const effAtmo = this.getEffectiveAtmosphere();
      this.gpuMultiphaseFluid.syncUniforms({
        planetRadius: this.planet.baseRadius,
        surfaceAtm: effAtmo.surfacePressureAtm,
        gravityScale: this.config.gravityScale,
        pressureScale: this.config.fluidPressureScale ?? 1.0,
        ambientTempK: 288.0 + computeGreenhouseBoostC(effAtmo),
        fluidGeoCoupling: this.config.fluidGeoCouplingEnabled ?? true,
        cutawayActive: this.planet.isInteriorCutawayEnabled(),
        runWater,
        runMagma,
        runSteam,
      });
      this.gpuMultiphaseFluid.dispatchStep(this.renderer, dt);
      if (!this.gpuMultiphaseFluid.gpuHealthy) {
        this.fallbackFluidToCpuOnFault();
      } else if (this.gpuMultiphaseFluid.didCouplingDispatchLastStep) {
        this.gpuVoxelPipeline?.noteFluidCouplingUpdated();
      }
      fluidDispatchMs += performance.now() - fT0;
    }

    if (
      runGpuVoxel &&
      this.isHardwareWebGpu() &&
      this.gpuVoxelPipeline &&
      (this.config.gpuVoxelPipelineEnabled ?? true)
    ) {
      const gT0 = performance.now();
      const effAtmoG = this.getEffectiveAtmosphere();
      const effThG = this.getEffectiveThermal();
      this.gpuVoxelPipeline.syncUniforms({
        planetRadius: this.planet.baseRadius,
        surfaceAtm: effAtmoG.surfacePressureAtm,
        gravityScale: this.config.gravityScale,
        coreTempC: effThG.coreTempC,
        sunDir: sunDirArr,
        cutawayActive: this.planet.isInteriorCutawayEnabled(),
        overlayMode: this.config.terrainOverlay,
        voxelEdges: this.config.voxelEdges,
        bloomEnabled: this.config.renderQuality.bloomEnabled,
        visualStyle: resolveVisualStyleMode(this.config.visualStyle),
        ddaMaxSteps: clampDdaMaxSteps(this.config.ddaMaxSteps),
        ddaDensityThreshold: clampDdaDensityThreshold(this.config.ddaDensityThreshold),
        voxelEdgeWidth: clampVoxelEdgeWidth(this.config.voxelEdgeWidth),
      });

      const doExtract =
        this.isGpuVoxelInstancingActive() && this.gpuVoxelPipeline.needsSurfaceExtract;
      this.gpuVoxelPipeline.dispatchStep(this.renderer, dt, doExtract);
      gpuVoxelMs += performance.now() - gT0;
      gpuVoxelRan = true;
    }

    // Drain solidified magma -> Basalt (gated by runMagma) & pressurized hydraulic erosion (gated by runWater)
    if (runWater || runMagma) {
      const solidSites = runMagma ? this.fluid.solidifiedSites.splice(0, 8) : [];
      const erodeSites = runWater ? this.fluid.erosionSites.splice(0, 8) : [];
      const gpuEvents = this.gpuMultiphaseFluid ? this.gpuMultiphaseFluid.drainGeoFeedbackEvents() : [];
      const solidGpuEv = runMagma
        ? gpuEvents.filter((e) => e.kind === 'solidify_basalt').slice(0, 6)
        : [];
      const erodeGpuEv = runWater
        ? gpuEvents.filter((e) => e.kind !== 'solidify_basalt').slice(0, 6)
        : [];

      if (
        solidSites.length > 0 ||
        erodeSites.length > 0 ||
        solidGpuEv.length > 0 ||
        erodeGpuEv.length > 0
      ) {
        let dirtyGeo = false;
        this.planet.runWithoutHistory(() => {
          if (solidSites.length > 0 || solidGpuEv.length > 0) {
            const mT0 = performance.now();
            for (const s of solidSites) {
              this.planet.applyBrush(
                s.x,
                s.y,
                s.z,
                'build',
                Math.max(this.planet.voxelSize * 0.72, 0.42 * scale),
                0.55,
                MaterialId.Basalt,
              );
              this.gpuVoxelPipeline?.syncLocalRegionFromPlanet(
                this.planet,
                s.x,
                s.y,
                s.z,
                Math.max(this.planet.voxelSize, 0.5 * scale),
              );
              dirtyGeo = true;
            }
            for (const ev of solidGpuEv) {
              this.planet.applyBrush(
                ev.x,
                ev.y,
                ev.z,
                'build',
                Math.max(this.planet.voxelSize * 0.9, 0.55 * scale),
                ev.intensity * 0.45,
                MaterialId.Basalt,
              );
              this.gpuVoxelPipeline?.syncLocalRegionFromPlanet(
                this.planet,
                ev.x,
                ev.y,
                ev.z,
                Math.max(this.planet.voxelSize * 1.1, 0.65 * scale),
              );
              dirtyGeo = true;
            }
            magmaFbMs += performance.now() - mT0;
          }
          if (erodeSites.length > 0 || erodeGpuEv.length > 0) {
            const wT0 = performance.now();
            for (const e of erodeSites) {
              this.planet.applyBrush(
                e.x,
                e.y,
                e.z,
                'carve',
                Math.max(this.planet.voxelSize * 0.65, 0.36 * scale),
                clamp(e.pressureAtm * 0.015, 0.05, 0.25),
                MaterialId.Soil,
              );
              this.gpuVoxelPipeline?.syncLocalRegionFromPlanet(
                this.planet,
                e.x,
                e.y,
                e.z,
                Math.max(this.planet.voxelSize, 0.45 * scale),
              );
              dirtyGeo = true;
            }
            for (const ev of erodeGpuEv) {
              this.planet.applyBrush(
                ev.x,
                ev.y,
                ev.z,
                'carve',
                Math.max(this.planet.voxelSize * 0.85, 0.48 * scale),
                ev.intensity * 0.25,
                MaterialId.Soil,
              );
              this.gpuVoxelPipeline?.syncLocalRegionFromPlanet(
                this.planet,
                ev.x,
                ev.y,
                ev.z,
                Math.max(this.planet.voxelSize * 1.1, 0.65 * scale),
              );
              dirtyGeo = true;
            }
            waterFbMs += performance.now() - wT0;
          }
        });
        if (dirtyGeo) {
          this.terrainMeshForceDirty = true;
          this.updateChunksWithLod(16);
          this.waterMeshDirty = true;
        }
      }
    }

    return { fluidDispatchMs, waterFbMs, magmaFbMs, gpuVoxelMs, gpuVoxelRan };
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameHandle);
    clearTimeout(this.timerHandle);

    this.resizeObserver?.disconnect();
    this.resizeObserver = null;

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    document.removeEventListener('pointerlockchange', this.handlePointerLockChange);
    document.removeEventListener('pointerlockerror', this.handlePointerLockError);

    if (this.metabolismFieldPoints) {
      this.metabolismFieldPoints.geometry.dispose();
      (this.metabolismFieldPoints.material as THREE.Material).dispose();
    }
    if (this.couplingZoneLines) {
      this.couplingZoneLines.geometry.dispose();
      (this.couplingZoneLines.material as THREE.Material).dispose();
    }
    this.protocellVisual?.dispose();
    this.fvmFluxVisual?.dispose();
    this.hoveredVoxVisual?.dispose();
    this.lockedVoxVisual?.dispose();
    this.fvmVoxelBlocksVisual?.dispose();
    this.geologicalVisuals?.dispose();
    if (this.skyNebulaMesh) {
      this.skyNebulaMesh.geometry.dispose();
      (this.skyNebulaMesh.material as THREE.Material).dispose();
    }
    if (this.gravitySandboxGroup) {
      this.scene?.remove(this.gravitySandboxGroup);
      for (const entry of this.gravityVoxelCache.values()) {
        entry.mesh.geometry.dispose();
        entry.ringMesh?.geometry.dispose();
      }
      this.gravityVoxelCache.clear();
      this.gravityVoxelSolidMat?.dispose();
      this.gravityVoxelEmissiveMat?.dispose();
      this.gravityVoxelRingMat?.dispose();
      this.gravityBodiesMesh?.geometry.dispose();
      (this.gravityBodiesMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityStarGlowMesh?.geometry.dispose();
      (this.gravityStarGlowMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityPlanetRingsMesh?.geometry.dispose();
      (this.gravityPlanetRingsMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityFragmentsMesh?.geometry.dispose();
      (this.gravityFragmentsMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityDebrisBeltMesh?.geometry.dispose();
      (this.gravityDebrisBeltMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityAccretionDiscsMesh?.geometry.dispose();
      (this.gravityAccretionDiscsMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityPulsarJetsMesh?.geometry.dispose();
      (this.gravityPulsarJetsMesh?.material as THREE.Material | undefined)?.dispose();
      this.gravityTrailRibbonMesh?.geometry.dispose();
      (this.gravityTrailRibbonMesh?.material as THREE.Material | undefined)?.dispose();
      for (const l of [
        this.gravityContourLines,
        this.gravityFluidRocheLine,
        this.gravityRigidRocheLine,
        this.gravityLagrangeLines,
        this.gravityOrbitTrailsLine,
        this.gravityKeplerOrbitLines,
        this.gravityApsisLines,
        this.gravityOriginAnchorLine,
        this.gravityELPulseLines,
        this.gravityAimLine,
        this.cosmosGhostHandleRing,
        this.cosmosGhostInfluenceRing,
        this.cosmosGhostArrowLines,
        this.cosmosGhostDropLine,
      ]) {
        l?.geometry.dispose();
        (l?.material as THREE.Material | undefined)?.dispose();
      }
      this.cosmosGhostSphere?.geometry.dispose();
      (this.cosmosGhostSphere?.material as THREE.Material | undefined)?.dispose();
      if (this.cosmosDustPoints) {
        this.scene?.remove(this.cosmosDustPoints);
        this.cosmosDustPoints.geometry.dispose();
        (this.cosmosDustPoints.material as THREE.Material | undefined)?.dispose();
      }
    }
    if (this.monitoredWebGpuDevice) {
      this.monitoredWebGpuDevice.removeEventListener(
        'uncapturederror',
        this.handleWebGpuUncapturedError as EventListener,
      );
      this.monitoredWebGpuDevice = null;
    }
    if (this.gpuVoxelPipeline) {
      this.scene?.remove(this.gpuVoxelPipeline.instancedMesh);
      this.scene?.remove(this.gpuVoxelPipeline.ddaMesh);
      this.gpuVoxelPipeline.dispose();
      this.gpuVoxelPipeline = null;
    }
    if (this.gpuMultiphaseFluid) {
      this.scene?.remove(this.gpuMultiphaseFluid.particleMesh);
      this.scene?.remove(this.gpuMultiphaseFluid.ssfrProxyMesh);
      this.gpuMultiphaseFluid.dispose();
      this.gpuMultiphaseFluid = null;
    }
    if (this.oceanSeaMesh) {
      this.oceanSeaMesh.geometry.dispose();
      this.oceanSeaMesh = null;
    }
    this.splashSphereGeo?.dispose();
    this.splashPolyGeo?.dispose();
    this.waterMaterial?.dispose();
    this.waterMetaballMaterial?.dispose();
    if (this.macroPlanetShell) {
      this.scene?.remove(this.macroPlanetShell.mesh);
      this.scene?.remove(this.macroPlanetShell.outlineMesh);
      this.macroPlanetShell.dispose();
      this.macroPlanetShell = null;
    }
    this.clearCartoonOutlineMeshes();
    if (this.cartoonOutlineGroup) {
      this.scene?.remove(this.cartoonOutlineGroup);
      this.cartoonOutlineGroup = null;
    }
    this.cartoonOutlineMat?.dispose();
    this.cartoonOutlineMat = null;
    this.gpuMacroShellBaker?.dispose();
    this.gpuMacroShellBaker = null;
    this.macroShellBaker.dispose();
    this.oceanMaterial?.dispose();
    this.oceanMaterial = null;

    if (this.renderer) {
      this.disposePaneRenderTargets();
      this.disposeCompoundEyeAtlas();
      this.disposeGpuSsaaResources();
      this.disposeRenderPipeline();
      const dom = this.renderer.domElement;
      dom.removeEventListener('pointerdown', this.handlePointerDown);
      dom.removeEventListener('wheel', this.handleWheel);
      dom.removeEventListener('contextmenu', this.handleContextMenu);
      dom.remove();
      this.renderer.dispose();
    }
  }
}
