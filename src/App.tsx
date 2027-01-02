import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import {
  DEFAULT_BROWSER_ADAPT_CONFIG,
  resolveBrowserAdaptConfig,
} from './engine/browserAdapt';
import { useBrowserPrecisionAdapt } from './hooks/useBrowserPrecisionAdapt';
import { useGamepadNavigation } from './hooks/useGamepadNavigation';
import { SmartShareModal } from './components/SmartShareModal';
import { CustomContextMenu } from './components/CustomContextMenu';
import { SemanticMeshOverlay } from './components/SemanticMeshOverlay';
import {
  clearLegendHighlight,
  getActiveLegendIds,
  setActiveLegendIds,
  subscribeLegendHighlight,
} from './engine/buttonColorMarkers';
import { toggleSemanticMesh } from './engine/semanticMesh';
import {
  applyAreaMaximizeAttributes,
  clearAreaMaximizeAttributes,
  MaximizableAreaMeta,
  resolveAreaUnderPointer,
} from './engine/areaMaximize';
import { StudioWorkspaceId } from './engine/studioWorkspace';
import { RadialMarkingMenu } from './components/RadialMarkingMenu';
import { NativeBrowserMenuPanel } from './components/NativeBrowserMenuPanel';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  hashSeedString,
  MaterialId,
  PlanetSeedConfig,
} from './engine/voxelPlanet';
import {
  createInitialLifecycleState,
  evaluateExplorerEnvironment,
} from './engine/planetaryLifecycle';
import {
  BUILTIN_TOOLS,
  loadCustomTools,
  loadToolAttributeOverrides,
  PlanetToolDef,
  resolveToolDefinition,
  saveCustomTools,
  saveToolAttributeOverrides,
  ToolAttributes,
} from './engine/toolRegistry';
import { DEFAULT_PLANET_RADIUS } from './engine/gravity';
import { createIdleGravitySandboxSnapshot } from './engine/gravitySandbox';
import {
  createIdleTractorTelemetry,
} from './engine/tractorBeam';
import {
  CameraMode,
  clampCompoundEyeConfig,
  CosmosPlacementHudState,
  GamePhase,
  GenerationProgress,
  PlanetarySandboxEngine,
  SandboxConfig,
  SandboxTelemetry,
} from './engine/webgpuScene';
import {
  DEFAULT_GAMEPAD_CONFIG,
  DEFAULT_KEY_BINDINGS,
  DEFAULT_MOUSE_CONFIG,
  DEFAULT_REMOTE_CONFIG,
  DEFAULT_TOUCH_CONFIG,
  formatKeyCodeShort,
  matchesKeyBindingEvent,
  matchesSingleKeyEvent,
  resolveGamepadConfig,
  resolveKeyBindings,
  resolveMouseConfig,
  resolveRemoteConfig,
  resolveTouchConfig,
} from './engine/inputDevices';
import {
  ADAPTIVE_ICON_DENSITIES,
  ADAPTIVE_ICON_SHAPE_PREFS,
  AdaptiveIconDensity,
  AdaptiveIconShapePref,
  AUTOSAVE_SLOT_ID,
  buildNewTabLaunchUrl,
  clearStoredPrefs,
  computeAutosaveStateKey,
  deletePlanetSaveFromDb,
  extractSaveSummary,
  HANDOFF_SLOT_PREFIX,
  listPlanetSavesFromDb,
  loadPlanetFromDb,
  loadStoredPrefs,
  nextUiButtonDisplayMode,
  PlanetSaveSummary,
  resolveAdaptiveIconDensity,
  resolveAdaptiveIconShapePref,
  resolveUiButtonDisplayMode,
  resolveUiIconStyle,
  savePlanetToDb,
  saveStoredPrefs,
  setCurrentAdaptiveIconDensity,
  setCurrentAdaptiveIconShapePref,
  setCurrentUiIconStyle,
  UI_BUTTON_DISPLAY_MODES,
  UI_ICON_STYLES,
  UiButtonDisplayMode,
  UiIconStyle,
  upsertSaveSummaryInList,
} from './engine/persistence';
import {
  BlockyRenderAlgorithm,
  clampDdaDensityThreshold,
  clampDdaMaxSteps,
  clampIsoSurfaceLevel,
  clampMetaballIsoLevel,
  clampRenderResolutionScale,
  clampSsfrBlurRadius,
  clampSurfaceNetsRelaxation,
  clampVoxelEdgeWidth,
  DEFAULT_DDA_DENSITY_THRESHOLD,
  DEFAULT_DDA_MAX_STEPS,
  DEFAULT_ISO_SURFACE_LEVEL,
  DEFAULT_METABALL_ISO_LEVEL,
  DEFAULT_RENDER_RESOLUTION_SCALE,
  DEFAULT_SSFR_BLUR_RADIUS,
  DEFAULT_SURFACE_NETS_RELAXATION,
  DEFAULT_VOXEL_EDGE_WIDTH,
  FluidRenderStyle,
  getBlockyRenderMeta,
  getFluidRenderMeta,
  getNextBlockyRenderAlgorithm,
  getNextSmoothMeshAlgorithm,
  getSmoothMeshMeta,
  SmoothMeshAlgorithm,
} from './engine/renderStyle';
import {
  DEFAULT_PRECISION_LOD_SETTINGS,
  sanitizePrecisionLodSettings,
} from './engine/asyncChunkMesher';
import { DEFAULT_ATMOS_CONFIG } from './engine/atmosphere';
import { DEFAULT_THERMAL_CONFIG } from './engine/thermal';
import {
  resolveSimSubsystems,
  SimulationSubsystemId,
} from './engine/perfMonitor';
import { buildSelfArchitectureSnapshot } from './engine/selfArchitectureModel';
import { ArchitectureObservatoryModal } from './components/ArchitectureObservatoryModal';
import { SystemScienceTimeline } from './components/SystemScienceTimeline';
import {
  createEmptySystemScienceSnapshot,
  SystemScienceSnapshot,
} from './engine/systemScience';
import { TitleOverlay } from './components/TitleOverlay';
import {
  BottomParameterBench,
  TopCommandBar,
  ViewportContextStrip,
} from './components/GameHud';
import { LeftToolPalette } from './components/LeftToolPalette';
import { ToolStudioDrawer } from './components/ToolStudioDrawer';
import {
  RightInspectorDock,
  RightInspectorTab,
} from './components/RightInspectorDock';
import { SystemSettingsPanel } from './components/SystemSettingsPanel';
import { PauseModal } from './components/PauseModal';
import { DebugMenu } from './components/DebugMenu';
import { WorldSeedModal } from './components/WorldSeedModal';
import { TouchControlsOverlay } from './components/TouchControlsOverlay';
import { GyroscopeAttitudeIndicator } from './components/GyroscopeAttitudeIndicator';
import { MapsModal } from './components/MapsModal';
import { AtmosphereThermalPanel } from './components/AtmosphereThermalPanel';
import { PlanetaryObservatoryPanel } from './components/PlanetaryObservatoryPanel';
import { GravitySandboxPanel } from './components/GravitySandboxPanel';
import { GenerationProgressOverlay } from './components/GenerationProgressOverlay';
import {
  DirectorCinemaStudio,
  ProgramRect,
} from './components/DirectorCinemaStudio';
import {
  createDefaultDirectorProject,
  DirectorTimelineProject,
} from './engine/director';
import {
  createDefaultBackendDiagnostic,
  createDefaultPerfSnapshot,
} from './engine/perfMonitor';
import {
  buildRenderQualityConfig,
  DEFAULT_RENDER_QUALITY,
} from './engine/renderQuality';
import { clampPlayerScale, DEFAULT_PLAYER_SCALE, resolveGyroscopeStyle } from './engine/cameraMath';
import {
  CoordDatum,
  lonLatRadiusToWorld,
  worldToCoord,
} from './engine/coordinates';
import {
  BoreholeLogReport,
  GeologicalAttitude,
  GeologicalTransectReport,
  measureSurveyPolygonArea,
  SurveyBenchmark,
} from './engine/geologySurvey';
import { SurveyPanel, SurveyPanelTab } from './components/SurveyPanel';
import { MetabolismPanel, MetabolismPanelTab } from './components/MetabolismPanel';
import { VoxelFieldLegend } from './components/VoxelFieldLegend';
import {
  DEFAULT_UI_LAYOUT_MODE,
  getLocomotionMeta,
  getUiLayoutLabel,
  NEXT_LOCOMOTION_MODE,
  NEXT_UI_LAYOUT_MODE,
  PlayerLocomotionMode,
  UiLayoutMode,
} from './engine/locomotion';
import {
  ObservatoryBottomVernier,
  ObservatoryCornerReticles,
  ObservatoryLeftRail,
  ObservatoryRightDrawer,
  ObservatoryTopBar,
} from './components/ObservatoryWidescreenShell';
import { SporeHudOverlay } from './components/SporeHudOverlay';
import {
  StudioMultiViewportOverlays,
  StudioProBottomTimeline,
  StudioProDialogs,
  StudioProLeftRail,
  StudioProRightDock,
  StudioProTopChrome,
  StudioProViewportHeader,
  StudioProViewportOverlays,
  useStudioProController,
} from './components/StudioProWorkspace';
import { ParentChildCompanionPanel } from './components/ParentChildCompanionPanel';
import {
  CompanionProgress,
  CompanionSceneAction,
  COOP_ROLE_PROFILES,
  isToolRestrictedForKidSafeGuard,
  loadCompanionProgress,
  saveCompanionProgress,
} from './engine/parentChildCompanion';
import {
  clampLeftPaletteWidth,
  clampMobileLeftPaneWidth,
  computeResponsiveWorkspaceLayout,
  LEFT_PALETTE_MIN_W,
} from './engine/viewportLayout';
import {
  MobileCompactBottomDock,
  MobileCompactTopBar,
  MobileRenderQuickStrip,
  MobileControlWidgetRack,
  MobileLandscapeLeftDeck,
  MobileSheetKind,
  MobileWorkspaceSheets,
} from './components/MobileWorkspaceShell';
import {
  resolveEffectiveIconOnlyMode,
  setMobileUiActive,
} from './engine/smartSlider';
import { shouldBootTitle3DEngine } from './engine/seedTiles';
import {
  applyUiElementOverridesToDom,
  clearAllUiElementOverridesFromDom,
  createEmptyUiOverride,
  deriveUiDebugTargetInfo,
  isUiOverrideModified,
  loadPointerPrefs,
  loadUiElementOverrides,
  pickInspectableUiElement,
  POINTER_PRESET_MAP,
  PointerPrefs,
  PointerPresetDef,
  resolveEffectivePointerVisual,
  savePointerPrefs,
  saveUiElementOverrides,
  UiDebugTargetInfo,
  UiElementOverride,
} from './engine/pointerSystem';
import { PointerIndicatorOverlay } from './components/PointerIndicatorOverlay';
import { PointerDebugInspector } from './components/PointerDebugInspector';
import { installGlobalButtonMarkerObserver } from './engine/buttonColorMarkers';

const NEXT_CAMERA: Record<CameraMode, CameraMode> = {
  explorer: 'firstPerson',
  firstPerson: 'orbit',
  orbit: 'detail',
  detail: 'fps',
  fps: 'landing',
  landing: 'perspective',
  perspective: 'compoundEye',
  compoundEye: 'explorer',
};

interface InitialLaunchParams {
  autostart: boolean;
  seedConfig?: PlanetSeedConfig;
  slotId?: string;
}

function parseInitialLaunchParams(): InitialLaunchParams {
  if (typeof window === 'undefined') {
    return { autostart: false };
  }
  const params = new URLSearchParams(window.location.search);
  const autostart = params.get('autostart') === '1';
  const slotParam = params.get('slot')?.trim() || undefined;
  const seedParam = params.get('seed')?.trim();

  let seedConfig: PlanetSeedConfig | undefined;
  if (seedParam) {
    const decoded = decodeSeedCode(seedParam);
    if (decoded) {
      seedConfig = decoded;
    } else {
      seedConfig = {
        ...DEFAULT_SEED_CONFIG,
        seed: hashSeedString(seedParam),
      };
    }
  }

  return { autostart, seedConfig, slotId: slotParam };
}

function buildInitialConfig(initialRadius?: number): SandboxConfig {
  const prefs = loadStoredPrefs();
  const rScale =
    initialRadius && initialRadius > 0.05
      ? initialRadius / DEFAULT_PLANET_RADIUS
      : 1.0;

  return {
    tool: 'carve',
    toolAttributes: resolveToolDefinition('carve').attributes,
    material: MaterialId.Soil,
    brushRadius: Number((1.9 * rScale).toPrecision(4)),
    brushStrength: 1.85,
    gravityScale: prefs.gravityScale ?? 1.0,
    sunElevationDeg: prefs.sunElevationDeg ?? 28,
    sunAzimuthDeg: prefs.sunAzimuthDeg ?? 28,
    showGravityVectors: prefs.showGravityVectors ?? false,
    cameraMode: 'explorer',
    locomotionMode: prefs.locomotionMode ?? 'walk_jetpack',
    perspectiveFov: prefs.perspectiveFov ?? 55,
    compoundEye: clampCompoundEyeConfig(prefs.compoundEye),
    playerScale: clampPlayerScale(prefs.playerScale ?? DEFAULT_PLAYER_SCALE),
    muted: prefs.muted ?? false,
    simPaused: false,
    simSubsystems: resolveSimSubsystems(prefs.simSubsystems),
    pauseModalLivePreview: false,
    ...(() => {
      const prec = sanitizePrecisionLodSettings({
        sseTargetPx: prefs.sseTargetPx,
        macroShellEnabled: prefs.macroShellEnabled,
        macroFadeStartRatio: prefs.macroFadeStartRatio,
        macroFadeEndRatio: prefs.macroFadeEndRatio,
        macroBlendCurvePower: prefs.macroBlendCurvePower,
        sseHysteresisRatio: prefs.sseHysteresisRatio,
        lodHysteresisMeters: prefs.lodHysteresisMeters,
        frustumFovPadScale: prefs.frustumFovPadScale,
        frustumNearExemptSpans: prefs.frustumNearExemptSpans,
        minLodDepth: prefs.minLodDepth,
        maxLodDepth: prefs.maxLodDepth,
        streamMaxBuildPerFrame: prefs.streamMaxBuildPerFrame,
        streamTimeBudgetMs: prefs.streamTimeBudgetMs,
        geoCacheMaxEntries: prefs.geoCacheMaxEntries,
        shadowCastMaxDistRatio: prefs.shadowCastMaxDistRatio,
        shadowMaxLodLevel: prefs.shadowMaxLodLevel,
      });
      return {
        ...prec,
        lodMode: prefs.lodMode ?? 'auto',
        lod0Dist: Number(((prefs.lod0Dist ?? 38.0) * rScale).toPrecision(4)),
        lod1Dist: Number(((prefs.lod1Dist ?? 56.0) * rScale).toPrecision(4)),
        lodHeatmapEnabled: prefs.lodHeatmapEnabled ?? false,
      };
    })(),
    wireframe: false,
    showChunkBounds: false,
    debugProbeEnabled: false,
    terrainRenderMode: prefs.terrainRenderMode ?? 'smooth',
    smoothMeshAlgorithm: prefs.smoothMeshAlgorithm ?? 'marching_cubes',
    blockyRenderAlgorithm: prefs.blockyRenderAlgorithm ?? 'triangles',
    fluidRenderStyle: prefs.fluidRenderStyle ?? 'hybrid_surface',
    fluidSmoothScale: prefs.fluidSmoothScale ?? 1.0,
    renderResolutionScale: clampRenderResolutionScale(
      prefs.renderResolutionScale ?? DEFAULT_RENDER_RESOLUTION_SCALE,
    ),
    adaptiveResolutionEnabled: prefs.adaptiveResolutionEnabled ?? true,
    ddaMaxSteps: clampDdaMaxSteps(prefs.ddaMaxSteps ?? DEFAULT_DDA_MAX_STEPS),
    ddaDensityThreshold: clampDdaDensityThreshold(
      prefs.ddaDensityThreshold ?? DEFAULT_DDA_DENSITY_THRESHOLD,
    ),
    voxelEdgeWidth: clampVoxelEdgeWidth(prefs.voxelEdgeWidth ?? DEFAULT_VOXEL_EDGE_WIDTH),
    surfaceNetsRelaxation: clampSurfaceNetsRelaxation(
      prefs.surfaceNetsRelaxation ?? DEFAULT_SURFACE_NETS_RELAXATION,
    ),
    isoSurfaceLevel: clampIsoSurfaceLevel(prefs.isoSurfaceLevel ?? DEFAULT_ISO_SURFACE_LEVEL),
    ssfrBlurRadius: clampSsfrBlurRadius(prefs.ssfrBlurRadius ?? DEFAULT_SSFR_BLUR_RADIUS),
    metaballIsoLevel: clampMetaballIsoLevel(prefs.metaballIsoLevel ?? DEFAULT_METABALL_ISO_LEVEL),
    terrainOverlay: 'material',
    voxelEdges: prefs.voxelEdges ?? true,
    coordSystem: prefs.coordSystem ?? 'geo_dd',
    showCoordGrid: prefs.showCoordGrid ?? false,
    enuOrigin: [initialRadius ?? DEFAULT_PLANET_RADIUS, 0, 0],
    atmosphere: { ...DEFAULT_ATMOS_CONFIG },
    thermal: { ...DEFAULT_THERMAL_CONFIG },
    renderQuality: { ...DEFAULT_RENDER_QUALITY },
    visualFilter: 'none',
    filterIntensity: 0.85,
    filterScale: 1.0,
    showFvmFluxVectors: true,
    showProtocell3d: true,
    showHoveredFvmVox: true,
    showFvmVoxelBlocks: true,
    gpuVoxelPipelineEnabled: true,
    gpuMultiphaseFluidEnabled: true,
    fluidGeoCouplingEnabled: true,
    magmaInjectionTempK: 1480,
    fluidPressureScale: 1.0,
    mouseSensitivity: prefs.mouseSensitivity ?? 1.0,
    detailJoystickSensitivity: prefs.detailJoystickSensitivity ?? 1.0,
    cameraDamping: prefs.cameraDamping ?? 1.0,
    fpsSpeedMult: prefs.fpsSpeedMult ?? 1.0,
    horizonStreamBudget: prefs.horizonStreamBudget ?? 1.0,
    orbitCameraUnlocked: prefs.orbitCameraUnlocked ?? false,
    smartCameraEnabled: prefs.smartCameraEnabled ?? true,
    showGyroscopeHud: prefs.showGyroscopeHud ?? true,
    gyroscopeStyle: resolveGyroscopeStyle(prefs.gyroscopeStyle),
    browserAdapt: prefs.browserAdapt
      ? { ...DEFAULT_BROWSER_ADAPT_CONFIG, ...prefs.browserAdapt }
      : { ...DEFAULT_BROWSER_ADAPT_CONFIG },
    showEquipotentials: false,
    showRocheRings: true,
    showLagrangePoints: true,
    showOrbitTrails: true,
    gravityTimeScale: 1.0,
    gravityLaunchSpeedMult: 1.0,
    gravityLaunchComposition: 'silicate',
    pointerMode: loadPointerPrefs().presetId,
    keyBindings: resolveKeyBindings(prefs.keyBindings),
    gamepadConfig: resolveGamepadConfig(prefs.gamepadConfig),
    mouseConfig: resolveMouseConfig({
      ...(prefs.mouseConfig ?? DEFAULT_MOUSE_CONFIG),
      sensitivity: prefs.mouseConfig?.sensitivity ?? prefs.mouseSensitivity ?? 1.0,
    }),
    touchOverlayConfig: resolveTouchConfig(prefs.touchOverlayConfig),
    stylusConfig: prefs.stylusConfig ?? { pressureSensitivity: 1.0, palmRejection: true },
    remoteConfig: resolveRemoteConfig(prefs.remoteConfig),
  };
}

function detectInitialTouchEnabled(): boolean {
  const prefs = loadStoredPrefs();
  if (prefs.touchEnabled !== undefined) {
    return prefs.touchEnabled;
  }
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(pointer: coarse)').matches;
  }
  return false;
}

const INITIAL_TELEMETRY: SandboxTelemetry = {
  altitude: 1.4,
  localGravity: 9.81,
  escapeVelocity: 16.0,
  waterParticles: 560,
  terrainVertices: 48000,
  backend: 'WebGPU',
  grounded: true,
  cameraMode: 'explorer',
  fps: 60,
  frameTimeMs: 16.6,
  simStepMs: 0.4,
  lodCounts: [120, 0, 0, 223],
  activeChunks: 120,
  planetRadius: DEFAULT_SEED_CONFIG.radius,
  voxelRadius: DEFAULT_SEED_CONFIG.voxelRadius,
  nativeVoxelSize: DEFAULT_SEED_CONFIG.radius / DEFAULT_SEED_CONFIG.voxelRadius,
  seed: DEFAULT_SEED_CONFIG.seed,
  fpsSpeed: 12.0,
  hoveredProbe: null,
  localTempC: 18.4,
  localTempK: 291.55,
  localPressureAtm: 1.0,
  localHumidity: 0.46,
  windSpeedMs: 4.2,
  atmoLayer: '对流层',
  thermalRegime: '温带',
  playerLatDeg: 0,
  playerLonDeg: 0,
  sunDir: [0.7, 0.5, 0.5],
  simTimeSec: 0,
  voxelRevision: 0,
  landingStage: 'selecting',
  detailZoomMag: 1,
  perspectiveFov: 55,
  tractorBeam: createIdleTractorTelemetry(),
  backendInfo: createDefaultBackendDiagnostic(),
  perf: createDefaultPerfSnapshot(),
  playerCoord: worldToCoord([DEFAULT_PLANET_RADIUS + 1.4, 0, 0], 'geo_dd', {
    planetRadius: DEFAULT_PLANET_RADIUS,
    nativeVoxelSize: DEFAULT_SEED_CONFIG.radius / DEFAULT_SEED_CONFIG.voxelRadius,
    enuOrigin: [DEFAULT_PLANET_RADIUS, 0, 0],
  }),
  hoveredCoord: null,
  hoveredWorldPos: null,
  hoveredAttitude: null,
  voxLocked: false,
  magmaParticles: 0,
  steamParticles: 0,
  peakFluidPressureAtm: 1.0,
  peakFluidTempK: 289,
  gpuFluidActive: false,
  canUndo: false,
  canRedo: false,
  undoCount: 0,
  redoCount: 0,
  historyCapacity: 64,
  undoLabel: null,
  redoLabel: null,
  locomotionMode: 'walk_jetpack',
  playerVelocity: [0, 0, 0],
  playerSpeedMs: 0,
  playerHeadingDeg: 0,
  playerPitchDeg: 0,
  jetpackActive: false,
  cameraZoomNorm: 0.45,
  cameraZoomDistM: 12.0,
  gyroPitchDeg: 0,
  gyroRollDeg: 0,
  gyroHeadingDeg: 0,
  gyroInverted: false,
  gyroPitchState: 'level',
  gyroPitchLabel: '平视地平',
  gyroCamForward: [0, 0, -1],
  gyroCamUp: [0, 1, 0],
  gyroCamRight: [1, 0, 0],
  orbitCameraUnlocked: false,
  smartCameraEnabled: true,
  pointerLocked: false,
  generatorMode: DEFAULT_SEED_CONFIG.generatorMode ?? 'geodynamic',
  geodynamicSummary: null,
  lifecycle: createInitialLifecycleState(
    DEFAULT_SEED_CONFIG.initialEpoch ?? 'epoch3_tectonic_metabolism',
    DEFAULT_SEED_CONFIG.mantleConvection ?? 1.0,
    DEFAULT_SEED_CONFIG.waterFill ?? 1.0,
  ),
  lifecycleHistory: [],
  effectiveAtmosphere: { ...DEFAULT_ATMOS_CONFIG },
  effectiveThermal: { ...DEFAULT_THERMAL_CONFIG },
  lifecycleRates: {
    volcanismMult: 1.0,
    erosionMult: 1.0,
    degasRate: 0.42,
    weatheringRate: 0.44,
  },
  hoveredGeodynamics: null,
  playerGeodynamics: null,
  activePipelines: {
    terrainEngine: 'CPU 平滑 (marching_cubes)',
    fluidEngine: 'CPU SPH (hybrid_surface)',
    fvmEngine: 'CPU FVM (planetary_carbon_water)',
    couplingActive: true,
    geoFluidActive: true,
  },
  explorerEnv: evaluateExplorerEnvironment(18.4, 1.0, 9.5, null),
  gravitySandbox: createIdleGravitySandboxSnapshot(
    DEFAULT_SEED_CONFIG.radius,
    9.81,
  ),
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<PlanetarySandboxEngine | null>(null);
  const engineReadyRef = useRef<PlanetarySandboxEngine | null>(null);
  const engineReadyResolversRef = useRef<Array<(eng: PlanetarySandboxEngine | null) => void>>([]);
  const launchParamsRef = useRef<InitialLaunchParams | null>(null);
  if (!launchParamsRef.current) {
    launchParamsRef.current = parseInitialLaunchParams();
  }
  const launchParams = launchParamsRef.current;

  const tabHandoffIdRef = useRef<string>(
    `${HANDOFF_SLOT_PREFIX}${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
  );

  const [phase, setPhase] = useState<GamePhase>(() =>
    launchParams.autostart || launchParams.slotId ? 'playing' : 'title',
  );
  const [engineBootRequested, setEngineBootRequested] = useState<boolean>(() =>
    shouldBootTitle3DEngine(
      launchParams.autostart || launchParams.slotId ? 'playing' : 'title',
      false,
      Boolean(launchParams.autostart || launchParams.slotId),
    ),
  );
  const [config, setConfig] = useState<SandboxConfig>(() =>
    buildInitialConfig(launchParams.seedConfig?.radius),
  );
  const [telemetry, setTelemetry] = useState<SandboxTelemetry>(() => ({
    ...INITIAL_TELEMETRY,
    planetRadius: launchParams.seedConfig?.radius ?? DEFAULT_SEED_CONFIG.radius,
    voxelRadius: launchParams.seedConfig?.voxelRadius ?? DEFAULT_SEED_CONFIG.voxelRadius,
    nativeVoxelSize:
      (launchParams.seedConfig?.radius ?? DEFAULT_SEED_CONFIG.radius) /
      (launchParams.seedConfig?.voxelRadius ?? DEFAULT_SEED_CONFIG.voxelRadius),
    seed: launchParams.seedConfig?.seed ?? DEFAULT_SEED_CONFIG.seed,
  }));
  const [initError, setInitError] = useState<string | null>(null);
  const [rightTab, setRightTab] = useState<RightInspectorTab | null>(null);
  const [mapsOpen, setMapsOpen] = useState(false);
  const [metabolismTabOverride, setMetabolismTabOverride] = useState<{
    tab: MetabolismPanelTab;
    nonce: number;
  } | null>(null);
  const [seedModalOpen, setSeedModalOpen] = useState(false);
  const [architectureOpen, setArchitectureOpen] = useState(false);
  const [scienceTimelineOpen, setScienceTimelineOpen] = useState(false);
  const [scienceSnapshot, setScienceSnapshot] = useState<SystemScienceSnapshot>(() =>
    createEmptySystemScienceSnapshot(),
  );
  const [leftDockOpen, setLeftDockOpen] = useState<boolean>(
    () => loadStoredPrefs().leftDockOpen ?? true,
  );
  const [paletteExpanded, setPaletteExpanded] = useState(true);
  const [leftPaletteWidthPx, setLeftPaletteWidthPx] = useState<number>(() =>
    clampLeftPaletteWidth(loadStoredPrefs().leftPaletteWidthPx),
  );
  const [customMobileLeftPaneWidthPx, setCustomMobileLeftPaneWidthPx] = useState<
    number | undefined
  >(() => loadStoredPrefs().mobileLeftPaneWidthPx);
  const [dockOpen, setDockOpen] = useState<boolean>(
    () => loadStoredPrefs().bottomDockOpen ?? true,
  );
  const [workspaceDensity, setWorkspaceDensity] = useState<'compact' | 'standard'>(
    () => loadStoredPrefs().workspaceDensity ?? 'standard',
  );
  const [uiLayoutMode, setUiLayoutMode] = useState<UiLayoutMode>(() => {
    try {
      const migrationKey = 'metabolism_ui_layout_observatory_v1';
      if (typeof localStorage !== 'undefined' && !localStorage.getItem(migrationKey)) {
        localStorage.setItem(migrationKey, '1');
        return DEFAULT_UI_LAYOUT_MODE;
      }
    } catch {
      // Ignore storage access errors
    }
    return loadStoredPrefs().uiLayoutMode ?? DEFAULT_UI_LAYOUT_MODE;
  });
  const [buttonDisplayMode, setButtonDisplayMode] = useState<UiButtonDisplayMode>(() => {
    const stored = loadStoredPrefs();
    return resolveUiButtonDisplayMode(stored.buttonDisplayMode, stored.iconOnlyMode);
  });
  const [iconStyle, setIconStyle] = useState<UiIconStyle>(() => {
    try {
      const migrationKey = 'metabolism_icon_style_cad_eng_v1';
      if (typeof localStorage !== 'undefined' && !localStorage.getItem(migrationKey)) {
        localStorage.setItem(migrationKey, '1');
        return 'cad_eng';
      }
    } catch {
      // Ignore storage access errors
    }
    return resolveUiIconStyle(loadStoredPrefs().iconStyle);
  });
  const [adaptiveIconShape, setAdaptiveIconShape] = useState<AdaptiveIconShapePref>(() =>
    resolveAdaptiveIconShapePref(loadStoredPrefs().adaptiveIconShape),
  );
  const [adaptiveIconDensity, setAdaptiveIconDensity] = useState<AdaptiveIconDensity>(() =>
    resolveAdaptiveIconDensity(loadStoredPrefs().adaptiveIconDensity),
  );
  const iconOnlyMode = buttonDisplayMode === 'icon_only';

  useLayoutEffect(() => {
    document.documentElement.dataset.tsPhase = phase;
  }, [phase]);
  useLayoutEffect(() => {
    setCurrentUiIconStyle(iconStyle);
  }, [iconStyle]);
  useLayoutEffect(() => {
    setCurrentAdaptiveIconShapePref(adaptiveIconShape);
  }, [adaptiveIconShape]);
  useLayoutEffect(() => {
    setCurrentAdaptiveIconDensity(adaptiveIconDensity);
  }, [adaptiveIconDensity]);
  useEffect(() => {
    const savedLegends = loadStoredPrefs().activeLegendIds;
    if (savedLegends && savedLegends.length > 0) {
      setActiveLegendIds(savedLegends);
    }
    const unsub = subscribeLegendHighlight(() => {
      saveStoredPrefs({
        ...loadStoredPrefs(),
        activeLegendIds: [...getActiveLegendIds()],
      });
    });
    return unsub;
  }, []);
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.tsBindingKeyActive === 'true') return;
      if (
        matchesKeyBindingEvent(e, configRef.current.keyBindings, 'toggleSemanticMesh') ||
        (e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyG')
      ) {
        e.preventDefault();
        toggleSemanticMesh();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [maximizedArea, setMaximizedArea] = useState<MaximizableAreaMeta | null>(null);
  const maximizedAreaElRef = useRef<HTMLElement | null>(null);
  const lastPointerPosRef = useRef<{ x: number; y: number } | null>(null);
  const applyWorkspacePresetRef = useRef<((presetId: StudioWorkspaceId) => void) | null>(null);

  const dispatchAreaResize = useCallback(() => {
    window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    window.setTimeout(() => {
      window.dispatchEvent(new Event('resize'));
    }, 60);
  }, []);

  const restoreMaximizedArea = useCallback(() => {
    clearAreaMaximizeAttributes(document);
    maximizedAreaElRef.current = null;
    setMaximizedArea(null);
    dispatchAreaResize();
  }, [dispatchAreaResize]);

  useEffect(() => {
    if (phase !== 'playing' && maximizedArea) {
      restoreMaximizedArea();
    }
  }, [maximizedArea, phase, restoreMaximizedArea]);

  useEffect(() => {
    const updatePointer = (e: PointerEvent | MouseEvent) => {
      lastPointerPosRef.current = { x: e.clientX, y: e.clientY };
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.tsBindingKeyActive === 'true') return;
      if (
        !e.isComposing &&
        matchesKeyBindingEvent(e, configRef.current.keyBindings, 'maximizeArea')
      ) {
        if (phaseRef.current !== 'playing') return;
        e.preventDefault();
        e.stopPropagation();
        if (e.repeat) return;

        if (maximizedAreaElRef.current && maximizedAreaElRef.current.isConnected) {
          restoreMaximizedArea();
          return;
        }
        if (maximizedAreaElRef.current) {
          restoreMaximizedArea();
        }

        const pt = lastPointerPosRef.current;
        const resolved = resolveAreaUnderPointer({
          pointerX: pt?.x ?? null,
          pointerY: pt?.y ?? null,
          eventTarget: e.target,
          doc: document,
        });
        if (!resolved) return;

        applyAreaMaximizeAttributes(document, resolved.element, resolved.meta);
        maximizedAreaElRef.current = resolved.element;
        setMaximizedArea(resolved.meta);
        dispatchAreaResize();
        return;
      }

      if (e.key === 'Escape' && maximizedAreaElRef.current) {
        if (document.querySelector('[data-testid="radial-marking-menu"]')) return;
        e.preventDefault();
        e.stopPropagation();
        restoreMaximizedArea();
      }
    };

    window.addEventListener('pointermove', updatePointer, { passive: true, capture: true });
    window.addEventListener('pointerdown', updatePointer, { passive: true, capture: true });
    window.addEventListener('mousemove', updatePointer, { passive: true, capture: true });
    window.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      window.removeEventListener('pointermove', updatePointer, { capture: true });
      window.removeEventListener('pointerdown', updatePointer, { capture: true });
      window.removeEventListener('mousemove', updatePointer, { capture: true });
      window.removeEventListener('keydown', onKeyDown, { capture: true });
      clearAreaMaximizeAttributes(document);
    };
  }, [dispatchAreaResize, restoreMaximizedArea]);

  useEffect(() => {
    if (!maximizedArea) return;
    const observer = new MutationObserver(() => {
      const el = maximizedAreaElRef.current;
      if (el && !el.isConnected) {
        restoreMaximizedArea();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [maximizedArea, restoreMaximizedArea]);
  const [gyroMinimalMode, setGyroMinimalMode] = useState<boolean>(
    () => loadStoredPrefs().gyroMinimalMode ?? false,
  );
  const [gyroHudOffset, setGyroHudOffset] = useState<{ x: number; y: number } | null>(
    () => loadStoredPrefs().gyroHudOffset ?? null,
  );
  const [mobileIconOnlyOverride, setMobileIconOnlyOverride] = useState<boolean | null>(null);
  const [mobileWidgetRackOpen, setMobileWidgetRackOpen] = useState<boolean>(true);
  const [touchEnabled, setTouchEnabled] = useState<boolean>(
    detectInitialTouchEnabled,
  );
  const [touchActionMode, setTouchActionMode] = useState<'sculpt' | 'look'>(
    'sculpt',
  );
  const [saves, setSaves] = useState<PlanetSaveSummary[]>([]);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState<boolean>(
    () => loadStoredPrefs().autoSaveEnabled,
  );
  const [customTools, setCustomTools] = useState<PlanetToolDef[]>(loadCustomTools);
  const [toolOverrides, setToolOverrides] = useState<
    Record<string, Partial<ToolAttributes>>
  >(loadToolAttributeOverrides);
  const [directorOpen, setDirectorOpen] = useState(false);
  const [directorPreviewing, setDirectorPreviewing] = useState(false);
  const [directorProject, setDirectorProject] = useState<DirectorTimelineProject>(
    () => createDefaultDirectorProject(),
  );
  const [directorProgramRect, setDirectorProgramRect] = useState<ProgramRect | null>(null);
  const [shotToast, setShotToast] = useState<string | null>(null);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [cosmosPlacement, setCosmosPlacement] = useState<CosmosPlacementHudState | null>(null);
  const [seedVersion, setSeedVersion] = useState(0);
  const [genProgress, setGenProgress] = useState<GenerationProgress | null>(null);
  const [surveyTab, setSurveyTab] = useState<SurveyPanelTab>('pins');
  const [benchmarks, setBenchmarks] = useState<SurveyBenchmark[]>([]);
  const [pendingTransectA, setPendingTransectA] = useState<[number, number, number] | null>(null);
  const [transectReport, setTransectReport] = useState<GeologicalTransectReport | null>(null);
  const [boreholeReport, setBoreholeReport] = useState<BoreholeLogReport | null>(null);
  const [boreholeDepthRatio, setBoreholeDepthRatio] = useState<number>(0.55);
  const [lockedAttitude, setLockedAttitude] = useState<GeologicalAttitude | null>(null);
  const [companionProgress, setCompanionProgress] = useState<CompanionProgress>(
    () => loadCompanionProgress(),
  );
  const [pointerPrefs, setPointerPrefs] = useState<PointerPrefs>(() => loadPointerPrefs());
  const [debugInspectorOpen, setDebugInspectorOpen] = useState(false);
  const [debugPickModeActive, setDebugPickModeActive] = useState(true);
  const [selectedDebugTarget, setSelectedDebugTarget] = useState<UiDebugTargetInfo | null>(null);
  const [uiOverrides, setUiOverrides] = useState<Record<string, UiElementOverride>>(() =>
    loadUiElementOverrides(),
  );

  const notifyPrecisionToast = useCallback((msg: string) => {
    setShotToast(msg);
    window.setTimeout(() => setShotToast(null), 2400);
  }, []);

  const browserAdapt = useBrowserPrecisionAdapt(
    config.browserAdapt,
    notifyPrecisionToast,
  );

  // Guarantee the live WebGPU canvas stays attached & properly sized across Director Mode transitions
  const directorPinnedLayout =
    phase === 'playing' && directorOpen && Boolean(directorProgramRect);
  useLayoutEffect(() => {
    if (!engineBootRequested) return;
    const engine = engineRef.current;
    const container = mountRef.current;
    if (engine && container) {
      engine.reattachContainer(container);
    }
  }, [engineBootRequested, directorOpen, directorPinnedLayout, directorProgramRect]);

  // Responsive viewport & strict 1:1 square stage tracking
  const mainRef = useRef<HTMLElement | null>(null);
  const stageBoxRef = useRef<HTMLDivElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [stageBoxSize, setStageBoxSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const [mobileSheet, setMobileSheet] = useState<MobileSheetKind>(null);

  const observatoryOpen = rightTab === 'observatory';
  const gravityOpen = rightTab === 'gravity';
  const systemOpen = rightTab === 'system';
  const debugOpen = rightTab === 'debug';
  const atmosPanelOpen = rightTab === 'atmos';
  const metabolismOpen = rightTab === 'metabolism';
  const surveyOpen = rightTab === 'survey';
  const studioOpen = rightTab === 'studio';
  const companionOpen = rightTab === 'companion';

  useEffect(() => {
    const syncWindowSize = () => {
      const mainEl = mainRef.current;
      const w = mainEl ? mainEl.clientWidth : window.innerWidth;
      const h = mainEl ? mainEl.clientHeight : window.innerHeight;
      if (w > 0 && h > 0) {
        setViewportSize((prev) =>
          prev.width === w && prev.height === h ? prev : { width: w, height: h },
        );
      }
    };
    syncWindowSize();
    window.addEventListener('resize', syncWindowSize);
    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && mainRef.current) {
      ro = new ResizeObserver(syncWindowSize);
      ro.observe(mainRef.current);
    }
    return () => {
      window.removeEventListener('resize', syncWindowSize);
      ro?.disconnect();
    };
  }, []);

  // Automatically equip every UI button with typed semantic multi-color outer contours
  useEffect(() => {
    const target = mainRef.current ?? document.getElementById('root');
    if (!target) return;
    return installGlobalButtonMarkerObserver(target);
  }, []);

  const layoutPlan = useMemo(
    () =>
      computeResponsiveWorkspaceLayout({
        viewportWidth: viewportSize.width,
        viewportHeight: viewportSize.height,
        uiLayoutMode,
        wantLeftDock: leftDockOpen,
        leftExpanded: paletteExpanded,
        customLeftWidthPx: paletteExpanded ? leftPaletteWidthPx : LEFT_PALETTE_MIN_W,
        rightTabOpen: rightTab !== null,
        wantBottomDock: dockOpen,
      }),
    [
      viewportSize.width,
      viewportSize.height,
      uiLayoutMode,
      leftDockOpen,
      paletteExpanded,
      leftPaletteWidthPx,
      rightTab,
      dockOpen,
    ],
  );

  const isMobileUi = layoutPlan.isMobileMode;
  const isMobileLandscape = layoutPlan.isMobileLandscape;
  const effectiveMobileLeftPaneWidthPx = isMobileLandscape
    ? customMobileLeftPaneWidthPx !== undefined
      ? clampMobileLeftPaneWidth(customMobileLeftPaneWidthPx, viewportSize.width)
      : layoutPlan.mobileLeftPaneWidthPx
    : 0;
  const isMobileUiRef = useRef<boolean>(isMobileUi);
  isMobileUiRef.current = isMobileUi;
  const effectiveIconOnlyMode = resolveEffectiveIconOnlyMode(
    isMobileUi,
    iconOnlyMode,
    mobileIconOnlyOverride,
  );
  const effectiveButtonDisplayMode: UiButtonDisplayMode =
    isMobileUi && mobileIconOnlyOverride !== null
      ? mobileIconOnlyOverride
        ? 'icon_only'
        : buttonDisplayMode === 'text_only'
          ? 'text_only'
          : 'both'
      : buttonDisplayMode;

  useEffect(() => {
    const stageEl = stageBoxRef.current;
    if (!stageEl) return;
    const syncStage = () => {
      const w = stageEl.clientWidth;
      const h = stageEl.clientHeight;
      setStageBoxSize((prev) =>
        prev.width === w && prev.height === h ? prev : { width: w, height: h },
      );
    };
    syncStage();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(syncStage);
    ro.observe(stageEl);
    return () => ro.disconnect();
  }, [
    uiLayoutMode,
    phase,
    directorOpen,
    leftDockOpen,
    paletteExpanded,
    dockOpen,
    rightTab,
    isMobileLandscape,
    effectiveMobileLeftPaneWidthPx,
    browserAdapt.zenViewport,
    browserAdapt.fullscreenMode,
  ]);

  useEffect(() => {
    setMobileUiActive(isMobileUi);
    if (!isMobileUi && mobileSheet !== null) {
      setMobileSheet(null);
    }
  }, [isMobileUi, mobileSheet]);

  const companionProgressRef = useRef<CompanionProgress>(companionProgress);
  companionProgressRef.current = companionProgress;

  const pendingTransectARef = useRef<[number, number, number] | null>(null);
  pendingTransectARef.current = pendingTransectA;
  const boreholeDepthRatioRef = useRef<number>(boreholeDepthRatio);
  boreholeDepthRatioRef.current = boreholeDepthRatio;

  const allTools = useMemo(() => {
    const builtins = BUILTIN_TOOLS.map((t) => {
      const ov = toolOverrides[t.id];
      return ov ? { ...t, attributes: { ...t.attributes, ...ov } } : t;
    });
    return [...customTools, ...builtins];
  }, [customTools, toolOverrides]);

  const activeTool = useMemo(
    () => resolveToolDefinition(config.tool, customTools, toolOverrides),
    [config.tool, customTools, toolOverrides],
  );

  const phaseRef = useRef<GamePhase>(phase);
  phaseRef.current = phase;

  const configRef = useRef<SandboxConfig>(config);
  configRef.current = config;

  const touchEnabledRef = useRef(touchEnabled);
  touchEnabledRef.current = touchEnabled;

  const refreshSavesList = useCallback(async () => {
    const list = await listPlanetSavesFromDb();
    setSaves(list);
  }, []);

  // Scale brush & LOD thresholds proportionally when planet radius jumps
  const syncScaledConfigForRadius = useCallback(
    (oldRadius: number, newRadius: number) => {
      if (Math.abs(newRadius - oldRadius) <= 0.01) return;
      const ratio = Math.max(newRadius, 0.05) / Math.max(oldRadius, 0.05);
      setConfig((prev) => {
        const next: SandboxConfig = {
          ...prev,
          brushRadius: Number((prev.brushRadius * ratio).toPrecision(4)),
          lod0Dist: Number((prev.lod0Dist * ratio).toPrecision(4)),
          lod1Dist: Number((prev.lod1Dist * ratio).toPrecision(4)),
        };
        engineRef.current?.updateConfig(next);
        return next;
      });
    },
    [],
  );

  // Sync game state machine to document.body.dataset.state
  useEffect(() => {
    document.body.dataset.state = phase;
    engineRef.current?.setPhase(phase);
  }, [phase]);

  // Sync touch control flags to engine
  useEffect(() => {
    engineRef.current?.setTouchEnabled(touchEnabled);
  }, [touchEnabled]);

  useEffect(() => {
    engineRef.current?.setTouchActionMode(touchActionMode);
  }, [touchActionMode]);

  useEffect(() => {
    engineRef.current?.setMetabolismUiOpen(metabolismOpen);
  }, [metabolismOpen]);

  // Load saved world summaries immediately without booting the 3D renderer
  useEffect(() => {
    void refreshSavesList();
  }, [refreshSavesList]);

  const ensureEngineReady = useCallback((): Promise<PlanetarySandboxEngine | null> => {
    if (engineReadyRef.current) {
      return Promise.resolve(engineReadyRef.current);
    }
    return new Promise((resolve) => {
      engineReadyResolversRef.current.push(resolve);
      setEngineBootRequested(true);
    });
  }, []);

  // Mount WebGPU/WebGL renderer & planetary engine ONLY when requested (zero 3D work on Title Screen)
  useEffect(() => {
    if (!engineBootRequested) return;
    const container = mountRef.current;
    if (!container) return;

    const hasExplicitLaunch = Boolean(
      launchParams.autostart || launchParams.slotId,
    );
    const shouldDeferInitialPlanet =
      !hasExplicitLaunch || Boolean(launchParams.slotId);

    const engine = new PlanetarySandboxEngine(
      container,
      (t) => setTelemetry(t),
      configRef.current,
      launchParams.seedConfig,
      { deferInitialPlanet: shouldDeferInitialPlanet },
    );
    engineRef.current = engine;
    engine.setPhase(phaseRef.current);
    engine.setTouchEnabled(touchEnabledRef.current);
    engine.setOnMaterialPicked((picked) => {
      setConfig((prev) => ({ ...prev, material: picked }));
    });
    engine.setOnCosmosPlacementChange((state) => {
      setCosmosPlacement(state);
    });
    engine.setOnSurveyAction((action) => {
      setRightTab('survey');
      if (action.kind === 'surveyPin') {
        setSurveyTab('pins');
        setBenchmarks((prev) => {
          const idx = prev.length + 1;
          const code = `BM-${String(idx).padStart(2, '0')}`;
          const next: SurveyBenchmark = {
            id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            code,
            name: `控制点 ${code}`,
            createdAt: Date.now(),
            worldPos: action.worldPos,
            normal: action.normal,
            elevationM: action.attitude.elevationM,
            material: action.attitude.material,
            slopeDeg: action.attitude.slopeDeg,
            dipDirectionDeg: action.attitude.dipDirectionDeg,
            strikeDeg: action.attitude.strikeDeg,
            gravityMs2: action.attitude.gravityMs2,
            tempC: action.attitude.tempC,
            hasWater: action.hasWater,
          };
          return [...prev, next];
        });
      } else if (action.kind === 'surveyTransect') {
        setSurveyTab('transect');
        const startA = pendingTransectARef.current;
        if (!startA) {
          setPendingTransectA(action.worldPos);
        } else {
          const report = engine.sampleTransectBetween(startA, action.worldPos, 80);
          setTransectReport(report);
          setPendingTransectA(null);
        }
      } else if (action.kind === 'surveyBorehole') {
        setSurveyTab('borehole');
        const bh = engine.sampleBoreholeAt(
          action.worldPos[0],
          action.worldPos[1],
          action.worldPos[2],
          engine.planet.baseRadius * boreholeDepthRatioRef.current,
        );
        setBoreholeReport(bh);
      } else if (action.kind === 'surveyClinometer') {
        setSurveyTab('attitude');
        setLockedAttitude(action.attitude);
      }
    });

    let cancelled = false;

    engine
      .init()
      .then(async () => {
        if (cancelled) return;
        engineReadyRef.current = engine;
        engineReadyResolversRef.current.splice(0).forEach((fn) => fn(engine));
        const effectiveRq = engine.getEffectiveRenderQuality();
        setConfig((prev) => {
          const next = { ...prev, renderQuality: effectiveRq };
          configRef.current = next;
          return next;
        });
        // If opened from another tab via IndexedDB handoff slot, restore full sculpted state asynchronously
        if (launchParams.slotId) {
          let payload = await loadPlanetFromDb(launchParams.slotId);
          if (!payload && !cancelled) {
            await new Promise((r) => window.setTimeout(r, 180));
            payload = await loadPlanetFromDb(launchParams.slotId);
          }
          if (payload && !cancelled) {
            const oldR = engine.planet.baseRadius;
            const ok = await engine.applySavePayloadAsync(payload, (p) => {
              if (!cancelled) setGenProgress(p);
            });
            if (!cancelled) {
              setGenProgress(null);
            }
            if (ok && !cancelled) {
              const newR = engine.planet.baseRadius;
              syncScaledConfigForRadius(oldR, newR);
              setConfig((prev) => ({
                ...prev,
                gravityScale: payload.gravityScale ?? prev.gravityScale,
                sunElevationDeg: payload.sunElevationDeg ?? prev.sunElevationDeg,
                sunAzimuthDeg: payload.sunAzimuthDeg ?? prev.sunAzimuthDeg,
              }));
              setSeedVersion((v) => v + 1);
            }
          }
        }
      })
      .catch((err) => {
        console.error('WebGPU/WebGL initialization failed:', err);
        engineReadyRef.current = null;
        engineReadyResolversRef.current.splice(0).forEach((fn) => fn(null));
        setInitError(
          err instanceof Error ? err.message : '图形渲染器初始化失败',
        );
      });

    return () => {
      cancelled = true;
      engineReadyRef.current = null;
      engineReadyResolversRef.current.splice(0).forEach((fn) => fn(null));
      engine.dispose();
      engineRef.current = null;
    };
  }, [engineBootRequested, launchParams, syncScaledConfigForRadius]);

  // Persist user preferences when LOD/gravity/sun/scale/controls/workspace change
  useEffect(() => {
    saveStoredPrefs({
      autoSaveEnabled,
      gravityScale: config.gravityScale,
      sunElevationDeg: config.sunElevationDeg,
      sunAzimuthDeg: config.sunAzimuthDeg,
      lodMode: config.lodMode,
      lod0Dist: config.lod0Dist,
      lod1Dist: config.lod1Dist,
      touchEnabled,
      perspectiveFov: config.perspectiveFov,
      playerScale: config.playerScale,
      coordSystem: config.coordSystem,
      mouseSensitivity: config.mouseSensitivity,
      detailJoystickSensitivity: config.detailJoystickSensitivity,
      cameraDamping: config.cameraDamping,
      fpsSpeedMult: config.fpsSpeedMult,
      horizonStreamBudget: config.horizonStreamBudget,
      sseTargetPx: config.sseTargetPx ?? DEFAULT_PRECISION_LOD_SETTINGS.sseTargetPx,
      macroShellEnabled: config.macroShellEnabled ?? DEFAULT_PRECISION_LOD_SETTINGS.macroShellEnabled,
      macroFadeStartRatio: config.macroFadeStartRatio,
      macroFadeEndRatio: config.macroFadeEndRatio,
      macroBlendCurvePower: config.macroBlendCurvePower,
      sseHysteresisRatio: config.sseHysteresisRatio,
      lodHysteresisMeters: config.lodHysteresisMeters,
      frustumFovPadScale: config.frustumFovPadScale,
      frustumNearExemptSpans: config.frustumNearExemptSpans,
      minLodDepth: config.minLodDepth,
      maxLodDepth: config.maxLodDepth,
      streamMaxBuildPerFrame: config.streamMaxBuildPerFrame,
      streamTimeBudgetMs: config.streamTimeBudgetMs,
      geoCacheMaxEntries: config.geoCacheMaxEntries,
      shadowCastMaxDistRatio: config.shadowCastMaxDistRatio,
      shadowMaxLodLevel: config.shadowMaxLodLevel,
      lodHeatmapEnabled: config.lodHeatmapEnabled,
      voxelEdges: config.voxelEdges,
      showCoordGrid: config.showCoordGrid,
      showGravityVectors: config.showGravityVectors,
      muted: config.muted,
      leftDockOpen,
      leftPaletteWidthPx,
      mobileLeftPaneWidthPx: customMobileLeftPaneWidthPx,
      bottomDockOpen: dockOpen,
      workspaceDensity,
      uiLayoutMode,
      locomotionMode: config.locomotionMode,
      iconOnlyMode,
      buttonDisplayMode,
      iconStyle,
      adaptiveIconShape,
      adaptiveIconDensity,
      orbitCameraUnlocked: config.orbitCameraUnlocked ?? false,
      smartCameraEnabled: config.smartCameraEnabled ?? true,
      showGyroscopeHud: config.showGyroscopeHud ?? true,
      gyroscopeStyle: resolveGyroscopeStyle(config.gyroscopeStyle),
      gyroMinimalMode,
      gyroHudOffset,
      simSubsystems: resolveSimSubsystems(config.simSubsystems),
      browserAdapt: browserAdapt.adaptConfig,
      terrainRenderMode: config.terrainRenderMode,
      smoothMeshAlgorithm: config.smoothMeshAlgorithm,
      blockyRenderAlgorithm: config.blockyRenderAlgorithm,
      fluidRenderStyle: config.fluidRenderStyle,
      fluidSmoothScale: config.fluidSmoothScale,
      renderResolutionScale: config.renderResolutionScale,
      adaptiveResolutionEnabled: config.adaptiveResolutionEnabled,
      ddaMaxSteps: config.ddaMaxSteps,
      ddaDensityThreshold: config.ddaDensityThreshold,
      voxelEdgeWidth: config.voxelEdgeWidth,
      surfaceNetsRelaxation: config.surfaceNetsRelaxation,
      isoSurfaceLevel: config.isoSurfaceLevel,
      ssfrBlurRadius: config.ssfrBlurRadius,
      metaballIsoLevel: config.metaballIsoLevel,
      compoundEye: clampCompoundEyeConfig(config.compoundEye),
      keyBindings: resolveKeyBindings(config.keyBindings),
      gamepadConfig: resolveGamepadConfig(config.gamepadConfig),
      mouseConfig: resolveMouseConfig(config.mouseConfig),
      touchOverlayConfig: {
        ...resolveTouchConfig(config.touchOverlayConfig),
        showVirtualPad: true,
      },
      stylusConfig: config.stylusConfig,
      remoteConfig: resolveRemoteConfig(config.remoteConfig),
    });
  }, [
    autoSaveEnabled,
    touchEnabled,
    leftDockOpen,
    leftPaletteWidthPx,
    customMobileLeftPaneWidthPx,
    dockOpen,
    workspaceDensity,
    uiLayoutMode,
    iconOnlyMode,
    buttonDisplayMode,
    iconStyle,
    adaptiveIconShape,
    adaptiveIconDensity,
    gyroMinimalMode,
    gyroHudOffset,
    config.gravityScale,
    config.sunElevationDeg,
    config.sunAzimuthDeg,
    config.lodMode,
    config.lod0Dist,
    config.lod1Dist,
    config.perspectiveFov,
    config.compoundEye,
    config.playerScale,
    config.coordSystem,
    config.mouseSensitivity,
    config.detailJoystickSensitivity,
    config.cameraDamping,
    config.fpsSpeedMult,
    config.horizonStreamBudget,
    config.sseTargetPx,
    config.macroShellEnabled,
    config.macroFadeStartRatio,
    config.macroFadeEndRatio,
    config.macroBlendCurvePower,
    config.sseHysteresisRatio,
    config.lodHysteresisMeters,
    config.frustumFovPadScale,
    config.frustumNearExemptSpans,
    config.minLodDepth,
    config.maxLodDepth,
    config.streamMaxBuildPerFrame,
    config.streamTimeBudgetMs,
    config.geoCacheMaxEntries,
    config.shadowCastMaxDistRatio,
    config.shadowMaxLodLevel,
    config.lodHeatmapEnabled,
    config.voxelEdges,
    config.showCoordGrid,
    config.showGravityVectors,
    config.muted,
    config.locomotionMode,
    config.orbitCameraUnlocked,
    config.smartCameraEnabled,
    config.showGyroscopeHud,
    config.gyroscopeStyle,
    config.simSubsystems,
    config.terrainRenderMode,
    config.smoothMeshAlgorithm,
    config.blockyRenderAlgorithm,
    config.fluidRenderStyle,
    config.fluidSmoothScale,
    config.renderResolutionScale,
    config.adaptiveResolutionEnabled,
    config.ddaMaxSteps,
    config.ddaDensityThreshold,
    config.voxelEdgeWidth,
    config.surfaceNetsRelaxation,
    config.isoSurfaceLevel,
    config.ssfrBlurRadius,
    config.metaballIsoLevel,
    config.keyBindings,
    config.gamepadConfig,
    config.mouseConfig,
    config.touchOverlayConfig,
    config.stylusConfig,
    config.remoteConfig,
    browserAdapt.adaptConfig,
  ]);

  // Block 3D viewport interactions whenever UI menus, radial wheels, or modals are open
  const uiBlocksViewport =
    phase !== 'playing' ||
    Boolean(browserAdapt.radialMenu) ||
    Boolean(browserAdapt.contextMenu) ||
    Boolean(browserAdapt.nativeMenuPanel) ||
    shareModalOpen ||
    seedModalOpen ||
    architectureOpen ||
    mapsOpen ||
    Boolean(mobileSheet);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      if (uiBlocksViewport) {
        document.documentElement.dataset.tsViewportBlocked = 'true';
      } else {
        delete document.documentElement.dataset.tsViewportBlocked;
      }
    }
    if (uiBlocksViewport) {
      engineRef.current?.cancelActiveViewportInteractions();
    }
    return () => {
      if (typeof document !== 'undefined') {
        delete document.documentElement.dataset.tsViewportBlocked;
      }
    };
  }, [uiBlocksViewport]);

  // Sync 3D surveying pins/transect/borehole/clinometer overlays to engine
  useEffect(() => {
    engineRef.current?.updateSurveyOverlays(
      benchmarks,
      transectReport?.samples ?? [],
      pendingTransectA,
      boreholeReport,
      lockedAttitude,
    );
  }, [benchmarks, boreholeReport, lockedAttitude, pendingTransectA, transectReport]);

  // Persist Parent-Child Companion progress & badges
  useEffect(() => {
    saveCompanionProgress(companionProgress);
  }, [companionProgress]);

  // Auto-track scientific exploration milestones from live planetary telemetry
  useEffect(() => {
    if (phase !== 'playing') return;
    setCompanionProgress((prev) => {
      const nVisitedNorth = prev.visitedNorth || telemetry.playerLatDeg > 15;
      const nVisitedSouth = prev.visitedSouth || telemetry.playerLatDeg < -15;
      const nUsedFlight =
        prev.usedFlightMode || telemetry.locomotionMode !== 'walk_jetpack';
      const nUsedMicro = prev.usedMicroScale || config.playerScale <= 0.1;
      const nWitnessedMagma =
        prev.witnessedMagmaOrTemp ||
        telemetry.peakFluidTempK >= 800 ||
        config.terrainOverlay === 'temperature';
      const nBuiltOcean = prev.builtOcean || telemetry.waterParticles >= 250;
      if (
        nVisitedNorth === prev.visitedNorth &&
        nVisitedSouth === prev.visitedSouth &&
        nUsedFlight === prev.usedFlightMode &&
        nUsedMicro === prev.usedMicroScale &&
        nWitnessedMagma === prev.witnessedMagmaOrTemp &&
        nBuiltOcean === prev.builtOcean
      ) {
        return prev;
      }
      return {
        ...prev,
        visitedNorth: nVisitedNorth,
        visitedSouth: nVisitedSouth,
        usedFlightMode: nUsedFlight,
        usedMicroScale: nUsedMicro,
        witnessedMagmaOrTemp: nWitnessedMagma,
        builtOcean: nBuiltOcean,
      };
    });
  }, [
    config.playerScale,
    config.terrainOverlay,
    phase,
    telemetry.locomotionMode,
    telemetry.peakFluidTempK,
    telemetry.playerLatDeg,
    telemetry.waterParticles,
  ]);

  const lastAutosavedKeyRef = useRef<string>('');
  const autosaveInFlightRef = useRef<boolean>(false);

  // Dirty-gated, idle-scheduled IndexedDB autosave during active gameplay (no full-DB reloads)
  useEffect(() => {
    if (phase !== 'playing' || !autoSaveEnabled) return;
    let cancelled = false;
    let idleHandle: number | null = null;

    const runIdleAutosave = () => {
      if (cancelled || autosaveInFlightRef.current) return;
      const eng = engineRef.current;
      if (!eng || !eng.hasWorld) return;
      const stateKey = computeAutosaveStateKey({
        seed: eng.planet.seedConfig.seed,
        voxelRevision: eng.planet.voxelRevision,
        waterCount: eng.fluid.activeCount,
        gravityScale: configRef.current.gravityScale,
        sunElevationDeg: configRef.current.sunElevationDeg,
        sunAzimuthDeg: configRef.current.sunAzimuthDeg,
        playerPos: eng.getPlayerPosition(),
      });
      if (stateKey === lastAutosavedKeyRef.current) return;

      const executeSave = () => {
        if (cancelled || autosaveInFlightRef.current) return;
        const activeEng = engineRef.current;
        if (!activeEng || !activeEng.hasWorld) return;
        autosaveInFlightRef.current = true;
        const payload = activeEng.exportSavePayload(
          AUTOSAVE_SLOT_ID,
          `星球 #${activeEng.planet.seedConfig.seed}`,
        );
        lastAutosavedKeyRef.current = stateKey;
        const summary = extractSaveSummary(payload);
        void savePlanetToDb(payload)
          .then(() => {
            if (!cancelled) {
              setSaves((prev) => upsertSaveSummaryInList(prev, summary));
            }
          })
          .catch(() => {})
          .finally(() => {
            autosaveInFlightRef.current = false;
          });
      };

      const winWithIdle = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      };
      if (typeof winWithIdle.requestIdleCallback === 'function') {
        idleHandle = winWithIdle.requestIdleCallback(executeSave, { timeout: 2500 });
      } else {
        idleHandle = window.setTimeout(executeSave, 32);
      }
    };

    const timer = window.setInterval(runIdleAutosave, 25000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (idleHandle !== null) {
        const winWithCancelIdle = window as Window & {
          cancelIdleCallback?: (id: number) => void;
        };
        if (typeof winWithCancelIdle.cancelIdleCallback === 'function') {
          winWithCancelIdle.cancelIdleCallback(idleHandle);
        } else {
          window.clearTimeout(idleHandle);
        }
      }
    };
  }, [autoSaveEnabled, phase]);


  const handleUpdateConfig = useCallback((partial: Partial<SandboxConfig>) => {
    const prev = configRef.current;
    const next: SandboxConfig = { ...prev, ...partial };
    if (partial.mouseConfig && partial.mouseSensitivity === undefined) {
      next.mouseSensitivity = partial.mouseConfig.sensitivity;
    } else if (partial.mouseSensitivity !== undefined && !partial.mouseConfig) {
      next.mouseConfig = {
        ...resolveMouseConfig(prev.mouseConfig),
        sensitivity: partial.mouseSensitivity,
      };
    }
    configRef.current = next;
    setConfig(next);
    engineRef.current?.updateConfig(next);
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.dataset.tsRemoteFocus =
        (config.remoteConfig?.focusRing ?? true) ? 'true' : 'false';
    }
  }, [config.remoteConfig?.focusRing]);

  const handleSelectTool = useCallback(
    (toolDef: PlanetToolDef) => {
      if (
        companionProgressRef.current.kidSafeGuard &&
        isToolRestrictedForKidSafeGuard(toolDef)
      ) {
        setShotToast(
          `儿童安全守护已锁定「${toolDef.name}」— 请先在陪娃舱 [F6] 解锁`,
        );
        window.setTimeout(() => setShotToast(null), 2400);
        return;
      }
      handleUpdateConfig({
        tool: toolDef.id,
        toolAttributes: { ...toolDef.attributes },
      });
    },
    [handleUpdateConfig],
  );

  const handleSelectToolById = useCallback(
    (toolId: string) => {
      const resolved = resolveToolDefinition(toolId, customTools, toolOverrides);
      handleSelectTool(resolved);
    },
    [customTools, handleSelectTool, toolOverrides],
  );

  const handleUpdatePointerPrefs = useCallback(
    (partial: Partial<PointerPrefs>) => {
      setPointerPrefs((prev) => {
        const next: PointerPrefs = { ...prev, ...partial };
        savePointerPrefs(next);
        return next;
      });
      if (partial.presetId) {
        handleUpdateConfig({ pointerMode: partial.presetId });
      }
    },
    [handleUpdateConfig],
  );

  const handleSelectPointerPreset = useCallback(
    (preset: PointerPresetDef) => {
      setPointerPrefs((prev) => {
        const next: PointerPrefs = { ...prev, enabled: true, presetId: preset.id };
        savePointerPrefs(next);
        return next;
      });
      handleUpdateConfig({
        pointerMode: preset.id,
        ...(preset.id === 'debug_inspector' || preset.id === 'survey_probe'
          ? { debugProbeEnabled: true }
          : {}),
      });
      if (preset.suggestedToolId) {
        handleSelectToolById(preset.suggestedToolId);
      }
      if (preset.id === 'debug_inspector') {
        setDebugPickModeActive(true);
        setDebugInspectorOpen(true);
      } else {
        setDebugPickModeActive(false);
      }
      notifyPrecisionToast(`已切换指针：${preset.label}`);
    },
    [handleSelectToolById, handleUpdateConfig, notifyPrecisionToast],
  );

  const handleUpdateUiOverride = useCallback(
    (selectorKey: string, label: string, partial: Partial<UiElementOverride>) => {
      setUiOverrides((prev) => {
        const cur = prev[selectorKey] ?? createEmptyUiOverride(selectorKey, label);
        const updated: UiElementOverride = {
          ...cur,
          ...partial,
          label: label || cur.label,
        };
        const next = { ...prev };
        if (isUiOverrideModified(updated)) {
          next[selectorKey] = updated;
        } else {
          delete next[selectorKey];
        }
        saveUiElementOverrides(next);
        return next;
      });
    },
    [],
  );

  const handleResetUiOverride = useCallback((selectorKey: string) => {
    setUiOverrides((prev) => {
      const next = { ...prev };
      delete next[selectorKey];
      saveUiElementOverrides(next);
      return next;
    });
  }, []);

  const handleClearAllUiOverrides = useCallback(() => {
    setUiOverrides({});
    saveUiElementOverrides({});
    clearAllUiElementOverridesFromDom();
    notifyPrecisionToast('已恢复全部被修改/隐藏的 UI 界面元素');
  }, [notifyPrecisionToast]);

  // Apply persistent UI overrides across layout / phase / tab switches
  useEffect(() => {
    applyUiElementOverridesToDom(uiOverrides);
  }, [
    uiOverrides,
    phase,
    uiLayoutMode,
    rightTab,
    leftDockOpen,
    paletteExpanded,
    dockOpen,
    directorOpen,
    mapsOpen,
    seedModalOpen,
    architectureOpen,
  ]);

  // Intercept UI clicks in capture phase when Debug Pointer / UI Pick Mode is active
  useEffect(() => {
    const isDebugPicking =
      phase === 'playing' &&
      pointerPrefs.enabled &&
      (resolveEffectivePointerVisual(pointerPrefs.presetId, activeTool).interactionRole === 'debug' ||
        (debugInspectorOpen && debugPickModeActive));

    if (!isDebugPicking) return;

    const onCapturePointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const picked = pickInspectableUiElement(e.target);
      if (!picked) return;
      e.preventDefault();
      e.stopPropagation();
    };

    const onCaptureClick = (e: MouseEvent) => {
      if (e.button !== 0) return;
      const picked = pickInspectableUiElement(e.target);
      if (!picked) return;
      e.preventDefault();
      e.stopPropagation();
      const info = deriveUiDebugTargetInfo(picked);
      setSelectedDebugTarget(info);
      setDebugInspectorOpen(true);
    };

    window.addEventListener('pointerdown', onCapturePointerDown, true);
    window.addEventListener('click', onCaptureClick, true);
    return () => {
      window.removeEventListener('pointerdown', onCapturePointerDown, true);
      window.removeEventListener('click', onCaptureClick, true);
    };
  }, [
    activeTool,
    debugInspectorOpen,
    debugPickModeActive,
    phase,
    pointerPrefs.enabled,
    pointerPrefs.presetId,
  ]);

  const handleUpdateActiveAttributes = useCallback(
    (partial: Partial<ToolAttributes>) => {
      if (activeTool.isCustom) {
        const nextList = customTools.map((t) =>
          t.id === activeTool.id
            ? { ...t, attributes: { ...t.attributes, ...partial } }
            : t,
        );
        setCustomTools(nextList);
        saveCustomTools(nextList);
        handleUpdateConfig({
          tool: activeTool.id,
          toolAttributes: { ...activeTool.attributes, ...partial },
        });
      } else {
        const nextOverrides = {
          ...toolOverrides,
          [activeTool.id]: {
            ...(toolOverrides[activeTool.id] ?? {}),
            ...partial,
          },
        };
        setToolOverrides(nextOverrides);
        saveToolAttributeOverrides(nextOverrides);
        handleUpdateConfig({
          tool: activeTool.id,
          toolAttributes: { ...activeTool.attributes, ...partial },
        });
      }
    },
    [activeTool, customTools, handleUpdateConfig, toolOverrides],
  );

  const handleResetBuiltinOverride = useCallback(
    (toolId: string) => {
      const nextOverrides = { ...toolOverrides };
      delete nextOverrides[toolId];
      setToolOverrides(nextOverrides);
      saveToolAttributeOverrides(nextOverrides);
      const base = resolveToolDefinition(toolId, customTools, nextOverrides);
      handleUpdateConfig({ tool: base.id, toolAttributes: { ...base.attributes } });
    },
    [customTools, handleUpdateConfig, toolOverrides],
  );

  const handleSaveCustomTool = useCallback(
    (newTool: PlanetToolDef, activate = true) => {
      const nextList = [newTool, ...customTools.filter((t) => t.id !== newTool.id)];
      setCustomTools(nextList);
      saveCustomTools(nextList);
      if (activate) {
        handleSelectTool(newTool);
      }
    },
    [customTools, handleSelectTool],
  );

  const handleDeleteCustomTool = useCallback(
    (toolId: string) => {
      const nextList = customTools.filter((t) => t.id !== toolId);
      setCustomTools(nextList);
      saveCustomTools(nextList);
      if (configRef.current.tool === toolId) {
        const fallback = resolveToolDefinition('carve', nextList, toolOverrides);
        handleSelectTool(fallback);
      }
    },
    [customTools, handleSelectTool, toolOverrides],
  );

  const selectRightTab = useCallback(
    (tab: RightInspectorTab) => {
      setRightTab((prev) => {
        const next = prev === tab ? null : tab;
        handleUpdateConfig({ debugProbeEnabled: next === 'debug' });
        return next;
      });
    },
    [handleUpdateConfig],
  );

  const handleToggleDebug = useCallback(() => {
    selectRightTab('debug');
  }, [selectRightTab]);

  const handleResetAllDefaults = useCallback(() => {
    clearStoredPrefs();
    const radius = engineRef.current?.planet.baseRadius ?? DEFAULT_PLANET_RADIUS;
    const fresh = buildInitialConfig(radius);
    configRef.current = fresh;
    setConfig(fresh);
    engineRef.current?.updateConfig(fresh);
    setAutoSaveEnabled(true);
    setTouchEnabled(false);
    setLeftDockOpen(true);
    setPaletteExpanded(true);
    setLeftPaletteWidthPx(clampLeftPaletteWidth(undefined, viewportSize.width));
    setCustomMobileLeftPaneWidthPx(undefined);
    setDockOpen(true);
    setWorkspaceDensity('standard');
    setUiLayoutMode('workstation');
    setButtonDisplayMode('both');
    setIconStyle('cad_eng');
    setCurrentUiIconStyle('cad_eng');
    clearLegendHighlight();
    setAdaptiveIconShape('auto');
    setCurrentAdaptiveIconShapePref('auto');
    setAdaptiveIconDensity('standard');
    setCurrentAdaptiveIconDensity('standard');
    setMobileIconOnlyOverride(null);
    setMobileWidgetRackOpen(true);
    const defaultPtr = loadPointerPrefs();
    savePointerPrefs({
      ...defaultPtr,
      enabled: true,
      presetId: 'auto_tool',
      hideOsCursorOnCanvas: true,
      autoSwitchUiOnHover: true,
      uiCursorStyle: 'aerospace_prism',
      accentColor: '#38BDF8',
      clickRipple: true,
      showReadout: true,
      showTagArcs: true,
      scale: 1,
      opacity: 0.96,
    });
    setPointerPrefs(loadPointerPrefs());
    setUiOverrides({});
    saveUiElementOverrides({});
    clearAllUiElementOverridesFromDom();
    setSelectedDebugTarget(null);
    setDebugInspectorOpen(false);
    setShotToast('已恢复全局默认系统设置');
    window.setTimeout(() => setShotToast(null), 2200);
  }, []);

  const handleChangeIconStyle = useCallback((nextStyle: UiIconStyle) => {
    setIconStyle(nextStyle);
    setCurrentUiIconStyle(nextStyle);
    const meta = UI_ICON_STYLES.find((s) => s.id === nextStyle) ?? UI_ICON_STYLES[0];
    setShotToast(`图标风格：${meta.label}`);
    window.setTimeout(() => setShotToast(null), 1900);
  }, []);

  const handleChangeAdaptiveIconShape = useCallback((nextPref: AdaptiveIconShapePref) => {
    setAdaptiveIconShape(nextPref);
    setCurrentAdaptiveIconShapePref(nextPref);
    const meta =
      ADAPTIVE_ICON_SHAPE_PREFS.find((s) => s.id === nextPref) ?? ADAPTIVE_ICON_SHAPE_PREFS[0];
    setShotToast(`图标形态倾向：${meta.label}`);
    window.setTimeout(() => setShotToast(null), 1800);
  }, []);

  const handleChangeAdaptiveIconDensity = useCallback((nextDensity: AdaptiveIconDensity) => {
    setAdaptiveIconDensity(nextDensity);
    setCurrentAdaptiveIconDensity(nextDensity);
    const meta =
      ADAPTIVE_ICON_DENSITIES.find((d) => d.id === nextDensity) ?? ADAPTIVE_ICON_DENSITIES[1];
    setShotToast(`图标信息密度：${meta.label}`);
    window.setTimeout(() => setShotToast(null), 1800);
  }, []);

  const handleChangeButtonDisplayMode = useCallback((nextMode: UiButtonDisplayMode) => {
    setButtonDisplayMode(nextMode);
    if (isMobileUiRef.current) {
      setMobileIconOnlyOverride(nextMode === 'icon_only');
    }
    const meta =
      UI_BUTTON_DISPLAY_MODES.find((m) => m.id === nextMode) ?? UI_BUTTON_DISPLAY_MODES[2];
    setShotToast(`按钮显示模式：${meta.label} [F8]`);
    window.setTimeout(() => setShotToast(null), 1900);
  }, []);

  const handleToggleIconOnlyMode = useCallback(() => {
    if (isMobileUiRef.current) {
      setMobileIconOnlyOverride((prev) => {
        const curEffective = prev ?? true;
        const next = !curEffective;
        setButtonDisplayMode(next ? 'icon_only' : 'both');
        setShotToast(next ? '已开启移动端仅图标模式 [F8]' : '已显示移动端文字标签 [F8]');
        window.setTimeout(() => setShotToast(null), 1900);
        return next;
      });
      return;
    }
    setButtonDisplayMode((prev) => {
      const next = nextUiButtonDisplayMode(prev);
      const meta = UI_BUTTON_DISPLAY_MODES.find((m) => m.id === next) ?? UI_BUTTON_DISPLAY_MODES[2];
      setShotToast(`按钮显示模式：${meta.label} [F8]`);
      window.setTimeout(() => setShotToast(null), 1900);
      return next;
    });
  }, []);

  const handleChangeUiLayoutMode = useCallback((mode: UiLayoutMode) => {
    setUiLayoutMode(mode);
    setShotToast(`已切换至${getUiLayoutLabel(mode)} [F4]`);
    window.setTimeout(() => setShotToast(null), 1900);
  }, []);

  const handleChangeLocomotionMode = useCallback(
    (mode: PlayerLocomotionMode) => {
      const curCam = configRef.current.cameraMode;
      const shouldSwitchToExplorer =
        curCam === 'orbit' ||
        curCam === 'detail' ||
        curCam === 'landing' ||
        curCam === 'perspective' ||
        curCam === 'compoundEye';
      handleUpdateConfig({
        locomotionMode: mode,
        ...(shouldSwitchToExplorer ? { cameraMode: 'explorer' as CameraMode } : {}),
      });
      const meta = getLocomotionMeta(mode);
      setShotToast(`运动模式：${meta.label} (${meta.controlsHint})`);
      window.setTimeout(() => setShotToast(null), 2400);
    },
    [handleUpdateConfig],
  );

  const handleToggleTouch = useCallback(() => {
    setTouchEnabled((prev) => !prev);
  }, []);

  const handleUpdateCompanionProgress = useCallback(
    (updater: (prev: CompanionProgress) => CompanionProgress) => {
      setCompanionProgress((prev) => {
        const next = updater(prev);
        if (!prev.kidSafeGuard && next.kidSafeGuard) {
          const curTool = resolveToolDefinition(
            configRef.current.tool,
            customTools,
            toolOverrides,
          );
          if (isToolRestrictedForKidSafeGuard(curTool)) {
            const safeTool = resolveToolDefinition(
              'build',
              customTools,
              toolOverrides,
            );
            handleUpdateConfig({
              tool: safeTool.id,
              toolAttributes: { ...safeTool.attributes },
            });
          }
        }
        return next;
      });
    },
    [customTools, handleUpdateConfig, toolOverrides],
  );

  const handleExecuteCompanionAction = useCallback(
    (action: CompanionSceneAction) => {
      const partial: Partial<SandboxConfig> = {};
      if (action.terrainOverlay !== undefined) {
        partial.terrainOverlay = action.terrainOverlay;
      }
      if (action.cameraMode !== undefined) {
        partial.cameraMode = action.cameraMode;
      }
      if (action.locomotionMode !== undefined) {
        partial.locomotionMode = action.locomotionMode;
      }
      if (action.playerScale !== undefined) {
        partial.playerScale = clampPlayerScale(action.playerScale);
      }
      if (action.gravityScale !== undefined) {
        partial.gravityScale = action.gravityScale;
      }
      if (action.sunElevationDeg !== undefined) {
        partial.sunElevationDeg = action.sunElevationDeg;
      }
      if (action.showGravityVectors !== undefined) {
        partial.showGravityVectors = action.showGravityVectors;
      }
      if (action.material !== undefined) {
        partial.material = action.material;
      }
      if (action.brushRadius !== undefined) {
        const engRadius =
          engineRef.current?.planet.baseRadius ?? DEFAULT_PLANET_RADIUS;
        partial.brushRadius = Number(
          (action.brushRadius * (engRadius / DEFAULT_PLANET_RADIUS)).toPrecision(3),
        );
      }
      if (action.toolId !== undefined) {
        const resolved = resolveToolDefinition(
          action.toolId,
          customTools,
          toolOverrides,
        );
        if (
          companionProgressRef.current.kidSafeGuard &&
          isToolRestrictedForKidSafeGuard(resolved)
        ) {
          setShotToast(
            `儿童安全守护已锁定「${resolved.name}」— 请先关闭守护锁后体验`,
          );
          window.setTimeout(() => setShotToast(null), 2400);
        } else {
          partial.tool = resolved.id;
          partial.toolAttributes = { ...resolved.attributes };
        }
      }
      if (Object.keys(partial).length > 0) {
        handleUpdateConfig(partial);
      }
      const eng = engineRef.current;
      if (eng) {
        if (action.focusProtocell) {
          eng.focusCameraOnProtocellZone();
        }
        if (action.toggleCutaway) {
          eng.togglePlanetInteriorCutaway();
        }
        if (
          action.teleportLatDeg !== undefined &&
          action.teleportLonDeg !== undefined
        ) {
          eng.teleportToLatLon(action.teleportLatDeg, action.teleportLonDeg);
        }
        if (action.waterBurst) {
          const rScale = eng.planet.baseRadius / DEFAULT_PLANET_RADIUS;
          const [wx, wy, wz] = lonLatRadiusToWorld(
            telemetry.playerLatDeg,
            telemetry.playerLonDeg,
            eng.planet.baseRadius + 1.8 * rScale,
          );
          const len = Math.hypot(wx, wy, wz) || 1;
          eng.fluid.emitStream(
            wx,
            wy,
            wz,
            -wx / len,
            -wy / len,
            -wz / len,
            26,
            2.2 * rScale,
            rScale,
          );
        }
      }
      setShotToast(`亲子实验联动：${action.label}`);
      window.setTimeout(() => setShotToast(null), 2200);
    },
    [
      customTools,
      handleUpdateConfig,
      telemetry.playerLatDeg,
      telemetry.playerLonDeg,
      toolOverrides,
    ],
  );

  const handleSelectRoleProfile = useCallback(
    (roleId: 'kid_builder' | 'parent_guide') => {
      const profile = COOP_ROLE_PROFILES.find((p) => p.id === roleId);
      if (!profile) return;
      const defaultToolId = profile.recommendedTools[0] ?? 'build';
      const resolved = resolveToolDefinition(
        defaultToolId,
        customTools,
        toolOverrides,
      );
      const rScale =
        (engineRef.current?.planet.baseRadius ?? DEFAULT_PLANET_RADIUS) /
        DEFAULT_PLANET_RADIUS;
      handleUpdateConfig({
        tool: resolved.id,
        toolAttributes: { ...resolved.attributes },
        brushRadius: Number((profile.brushRadius * rScale).toPrecision(3)),
        brushStrength: profile.brushStrength,
        terrainOverlay: profile.recommendedOverlay,
      });
      setShotToast(`已切换协作角色：${profile.name}`);
      window.setTimeout(() => setShotToast(null), 2100);
    },
    [customTools, handleUpdateConfig, toolOverrides],
  );

  const handlePrepareNewTab = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const payload = eng.exportSavePayload(
      tabHandoffIdRef.current,
      'Tab Handoff',
    );
    void savePlanetToDb(payload).catch(() => {});
  }, []);

  const handleCancelGeneration = useCallback(() => {
    engineRef.current?.cancelGeneration();
    setGenProgress(null);
    if (phaseRef.current === 'title') {
      engineReadyRef.current = null;
      setEngineBootRequested(false);
    }
  }, []);

  const handleReturnTitle = useCallback(() => {
    setRightTab(null);
    setMapsOpen(false);
    setDirectorOpen(false);
    setSeedModalOpen(false);
    setGenProgress(null);
    setPhase('title');
    document.body.dataset.state = 'title';
    engineReadyRef.current = null;
    setEngineBootRequested(false);
  }, []);

  const handleResetPlanet = useCallback(async () => {
    const nextSeed = Math.floor(100000 + Math.random() * 899999);
    const seedBase = engineRef.current?.planet.seedConfig ?? DEFAULT_SEED_CONFIG;
    const nextCfg: PlanetSeedConfig = {
      ...seedBase,
      seed: nextSeed,
    };
    setGenProgress({
      active: true,
      percent: 1,
      stage: '初始化随机星球参数',
      detail: `准备种子 #${nextCfg.seed}`,
      seed: nextCfg.seed,
      radius: nextCfg.radius,
      voxelRadius: nextCfg.voxelRadius,
    });
    const eng = await ensureEngineReady();
    if (!eng) {
      setGenProgress(null);
      return;
    }
    const oldR = eng.planet.baseRadius;
    const ok = await eng.generateWorldAsync(nextCfg, (p) => setGenProgress(p));
    setGenProgress(null);
    if (!ok) return;
    syncScaledConfigForRadius(oldR, eng.planet.baseRadius);
    setSeedVersion((v) => v + 1);
    if (phaseRef.current !== 'playing') {
      setPhase('playing');
      document.body.dataset.state = 'playing';
      eng.setPhase('playing');
    }
  }, [ensureEngineReady, syncScaledConfigForRadius]);

  const handleGenerateWithSeed = useCallback(
    async (seedCfg: PlanetSeedConfig, openCompanion = false) => {
      setGenProgress({
        active: true,
        percent: 1,
        stage: '初始化图形引擎与星球体素',
        detail: `准备种子 #${seedCfg.seed} · R₀=${seedCfg.radius}m`,
        seed: seedCfg.seed,
        radius: seedCfg.radius,
        voxelRadius: seedCfg.voxelRadius,
      });
      const eng = await ensureEngineReady();
      if (!eng) {
        setGenProgress(null);
        return;
      }
      const oldR = eng.planet.baseRadius;
      const ok = await eng.generateWorldAsync(seedCfg, (p) => setGenProgress(p));
      setGenProgress(null);
      if (!ok) return;
      syncScaledConfigForRadius(oldR, eng.planet.baseRadius);
      setSeedVersion((v) => v + 1);
      setSeedModalOpen(false);
      setPhase('playing');
      document.body.dataset.state = 'playing';
      eng.setPhase('playing');
      if (openCompanion) {
        setRightTab('companion');
      }
    },
    [ensureEngineReady, syncScaledConfigForRadius],
  );

  const handleClearWater = useCallback(() => {
    engineRef.current?.clearWater();
  }, []);

  const handleSaveSlot = useCallback(
    async (name: string) => {
      const eng = engineRef.current;
      if (!eng || !eng.hasWorld) return;
      const id = `slot_${Date.now()}`;
      const payload = eng.exportSavePayload(id, name);
      await savePlanetToDb(payload);
      await refreshSavesList();
    },
    [refreshSavesList],
  );

  const handleQuickSave = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng || !eng.hasWorld) return;
    const payload = eng.exportSavePayload(
      AUTOSAVE_SLOT_ID,
      `星球 #${eng.planet.seedConfig.seed}`,
    );
    await savePlanetToDb(payload);
    await refreshSavesList();
  }, [refreshSavesList]);

  const handleLoadSlot = useCallback(
    async (id: string) => {
      const payload = await loadPlanetFromDb(id);
      if (!payload) return;
      const cfg = payload.planet.seedConfig;
      setGenProgress({
        active: true,
        percent: 4,
        stage: '启动三维引擎并读取体素存档',
        detail: `载入 ${payload.name}`,
        seed: cfg.seed,
        radius: cfg.radius,
        voxelRadius: cfg.voxelRadius ?? 18,
      });
      const eng = await ensureEngineReady();
      if (!eng) {
        setGenProgress(null);
        return;
      }
      const oldR = eng.planet.baseRadius;
      const ok = await eng.applySavePayloadAsync(payload, (p) =>
        setGenProgress(p),
      );
      setGenProgress(null);
      if (!ok) return;
      syncScaledConfigForRadius(oldR, eng.planet.baseRadius);
      setConfig((prev) => ({
        ...prev,
        gravityScale: payload.gravityScale ?? prev.gravityScale,
        sunElevationDeg: payload.sunElevationDeg ?? prev.sunElevationDeg,
        sunAzimuthDeg: payload.sunAzimuthDeg ?? prev.sunAzimuthDeg,
      }));
      setSeedVersion((v) => v + 1);
      setSeedModalOpen(false);
      setPhase('playing');
      document.body.dataset.state = 'playing';
      eng.setPhase('playing');
    },
    [ensureEngineReady, syncScaledConfigForRadius],
  );

  const handleDeleteSlot = useCallback(
    async (id: string) => {
      await deletePlanetSaveFromDb(id);
      await refreshSavesList();
    },
    [refreshSavesList],
  );

  const handleQuickScreenshot = useCallback(async () => {
    const eng = engineRef.current;
    if (!eng || !eng.hasWorld) return;
    const w = Math.max(64, mountRef.current?.clientWidth || window.innerWidth);
    const h = Math.max(64, mountRef.current?.clientHeight || window.innerHeight);
    const res = await eng.captureDirectorScreenshot({
      width: w,
      height: h,
      format: 'png',
      hideHelpers: true,
    });
    const url = URL.createObjectURL(res.blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `terrasphere-shot-${res.actualWidth}x${res.actualHeight}.png`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 8000);
    setShotToast(`已保存截屏 ${res.actualWidth}×${res.actualHeight} PNG`);
    window.setTimeout(() => setShotToast(null), 2600);
  }, []);

  const handleStopDirectorPreview = useCallback(() => {
    engineRef.current?.stopDirectorPreview();
    setDirectorPreviewing(false);
  }, []);

  const handleUndo = useCallback(() => {
    const res = engineRef.current?.undo();
    if (res?.ok) {
      setShotToast(`已撤销：${res.label ?? '地形修改'}`);
      window.setTimeout(() => setShotToast(null), 1800);
    }
  }, []);

  const handleRedo = useCallback(() => {
    const res = engineRef.current?.redo();
    if (res?.ok) {
      setShotToast(`已重做：${res.label ?? '地形修改'}`);
      window.setTimeout(() => setShotToast(null), 1800);
    }
  }, []);

  const handleDropBenchmarkAtPlayer = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const pos = lonLatRadiusToWorld(
      telemetry.playerLatDeg,
      telemetry.playerLonDeg,
      telemetry.planetRadius + telemetry.altitude,
    );
    const rLen = Math.hypot(pos[0], pos[1], pos[2]) || telemetry.planetRadius;
    const surfR = eng.planet.findSurfaceRadiusAlongRay(
      pos[0] / rLen,
      pos[1] / rLen,
      pos[2] / rLen,
    );
    const surfPos: [number, number, number] = [
      (pos[0] / rLen) * surfR,
      (pos[1] / rLen) * surfR,
      (pos[2] / rLen) * surfR,
    ];
    const att = eng.sampleAttitudeAt(surfPos[0], surfPos[1], surfPos[2]);
    const hasWater = eng.fluid.sampleWaterAt(surfPos[0], surfPos[1], surfPos[2]) > 0.02;
    setBenchmarks((prev) => {
      const code = `BM-${String(prev.length + 1).padStart(2, '0')}`;
      return [
        ...prev,
        {
          id: `bm_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          code,
          name: `控制点 ${code}`,
          createdAt: Date.now(),
          worldPos: surfPos,
          normal: att.normal,
          elevationM: att.elevationM,
          material: att.material,
          slopeDeg: att.slopeDeg,
          dipDirectionDeg: att.dipDirectionDeg,
          strikeDeg: att.strikeDeg,
          gravityMs2: att.gravityMs2,
          tempC: att.tempC,
          hasWater,
        },
      ];
    });
  }, [telemetry.altitude, telemetry.planetRadius, telemetry.playerLatDeg, telemetry.playerLonDeg]);

  const handleDrillBoreholeAtPlayer = useCallback(() => {
    const eng = engineRef.current;
    if (!eng) return;
    const pos = lonLatRadiusToWorld(
      telemetry.playerLatDeg,
      telemetry.playerLonDeg,
      telemetry.planetRadius,
    );
    const bh = eng.sampleBoreholeAt(
      pos[0],
      pos[1],
      pos[2],
      eng.planet.baseRadius * boreholeDepthRatio,
    );
    setBoreholeReport(bh);
  }, [boreholeDepthRatio, telemetry.planetRadius, telemetry.playerLatDeg, telemetry.playerLonDeg]);

  // Global keyboard shortcuts (fully driven by configurable keyBindings)
  useEffect(() => {
    const showToast = (msg: string, ms = 1900) => {
      setShotToast(msg);
      window.setTimeout(() => setShotToast(null), ms);
    };

    const switchLayout = (mode: UiLayoutMode, actionId: string) => {
      handleChangeUiLayoutMode(mode);
      const label = formatKeyCodeShort(configRef.current.keyBindings?.[actionId] ?? '');
      showToast(`已切换至${getUiLayoutLabel(mode)}${label ? ` [${label}]` : ''}`);
    };

    const switchStudioWorkspace = (presetId: StudioWorkspaceId, label: string, actionId: string) => {
      handleChangeUiLayoutMode('studio_pro');
      applyWorkspacePresetRef.current?.(presetId);
      const keyLabel = formatKeyCodeShort(configRef.current.keyBindings?.[actionId] ?? '');
      showToast(`已切换工作台：${label}${keyLabel ? ` [${keyLabel}]` : ''}`);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (document.documentElement.dataset.tsBindingKeyActive === 'true') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (phaseRef.current === 'title') return;

      const bindings = configRef.current.keyBindings;
      const match = (id: string) => matchesKeyBindingEvent(e, bindings, id);

      if (match('modalDirector')) {
        if (e.defaultPrevented) return;
        e.preventDefault();
        setDirectorOpen((prev) => {
          const next = !prev;
          if (!next) setDirectorProgramRect(null);
          return next;
        });
        return;
      }

      const isCustomPauseKey = match('pause') || matchesSingleKeyEvent(e.code, bindings, 'pause');
      if (e.code === 'Escape' || isCustomPauseKey) {
        if (directorOpen && e.code !== 'Escape') return;
        e.preventDefault();
        if (e.code === 'Escape' && engineRef.current?.getCosmosPlacementState()?.active) {
          engineRef.current.cancelCosmosSnapshotDrag();
          return;
        }
        if (directorPreviewing && e.code === 'Escape') {
          handleStopDirectorPreview();
          return;
        }
        if (scienceTimelineOpen) {
          setScienceTimelineOpen(false);
          return;
        }
        if (architectureOpen) {
          setArchitectureOpen(false);
          return;
        }
        if (mapsOpen) {
          setMapsOpen(false);
          return;
        }
        if (seedModalOpen) {
          setSeedModalOpen(false);
          return;
        }
        if (directorOpen && e.code === 'Escape') {
          if (!e.defaultPrevented) {
            setDirectorOpen(false);
            setDirectorProgramRect(null);
          }
          return;
        }
        if (rightTab === 'survey' && e.code === 'Escape') {
          setRightTab(null);
          return;
        }
        setPhase((prev) => (prev === 'playing' ? 'paused' : 'playing'));
        return;
      }

      if (phaseRef.current !== 'playing' || directorOpen) return;

      // Undo / Redo (configurable + Ctrl+Shift+Z fallback)
      if (match('undo')) {
        e.preventDefault();
        handleUndo();
        return;
      }
      if (
        match('redo') ||
        ((e.ctrlKey || e.metaKey) && e.shiftKey && e.code === 'KeyZ')
      ) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // UI Layout & Studio Pro Workspace Switching
      if (match('layoutCycle')) {
        e.preventDefault();
        setUiLayoutMode((prev) => {
          const next = NEXT_UI_LAYOUT_MODE[prev];
          const keyLabel = formatKeyCodeShort(bindings?.layoutCycle ?? 'F4');
          showToast(`已切换至${getUiLayoutLabel(next)} [${keyLabel}]`);
          return next;
        });
      } else if (match('layoutObservatory')) {
        e.preventDefault();
        switchLayout('observatory', 'layoutObservatory');
      } else if (match('layoutWorkstation')) {
        e.preventDefault();
        switchLayout('workstation', 'layoutWorkstation');
      } else if (match('layoutSpore')) {
        e.preventDefault();
        switchLayout('spore', 'layoutSpore');
      } else if (match('layoutStudioPro')) {
        e.preventDefault();
        switchLayout('studio_pro', 'layoutStudioPro');
      } else if (match('wsGame')) {
        e.preventDefault();
        switchStudioWorkspace('game', '游戏探索', 'wsGame');
      } else if (match('wsModeling')) {
        e.preventDefault();
        switchStudioWorkspace('modeling', '体素建模', 'wsModeling');
      } else if (match('wsRendering')) {
        e.preventDefault();
        switchStudioWorkspace('rendering', '渲染着色', 'wsRendering');
      } else if (match('wsVideo')) {
        e.preventDefault();
        switchStudioWorkspace('video', '导演剪辑', 'wsVideo');
      } else if (match('wsGeology')) {
        e.preventDefault();
        switchStudioWorkspace('geology', '地质勘测', 'wsGeology');
      } else if (match('wsMetabolism')) {
        e.preventDefault();
        switchStudioWorkspace('metabolism', '生态代谢', 'wsMetabolism');
      } else if (match('wsCosmos')) {
        e.preventDefault();
        switchStudioWorkspace('cosmos', '宇宙引力', 'wsCosmos');
      } else if (match('panelSurvey')) {
        e.preventDefault();
        selectRightTab('survey');
      } else if (match('panelSystem')) {
        e.preventDefault();
        selectRightTab('system');
      } else if (match('panelDebug') || (!e.ctrlKey && !e.altKey && !e.metaKey && e.code === 'Backquote')) {
        e.preventDefault();
        handleToggleDebug();
      } else if (match('panelArchitecture')) {
        e.preventDefault();
        setArchitectureOpen((prev) => !prev);
      } else if (match('panelCompanion')) {
        e.preventDefault();
        selectRightTab('companion');
      } else if (match('panelGravity')) {
        e.preventDefault();
        selectRightTab('gravity');
      } else if (match('panelAtmos')) {
        e.preventDefault();
        selectRightTab('atmos');
      } else if (match('panelMetabolism')) {
        e.preventDefault();
        selectRightTab('metabolism');
      } else if (match('panelStudio')) {
        e.preventDefault();
        selectRightTab('studio');
      } else if (match('panelObservatory')) {
        e.preventDefault();
        selectRightTab('observatory');
      } else if (match('modalSeed')) {
        e.preventDefault();
        setSeedModalOpen((prev) => !prev);
      } else if (match('modalMaps')) {
        e.preventDefault();
        setMapsOpen((prev) => !prev);
      } else if (match('toggleLeftDock')) {
        e.preventDefault();
        setLeftDockOpen((v) => !v);
      } else if (match('toggleBottomDock')) {
        e.preventDefault();
        setDockOpen((v) => !v);
      } else if (match('screenshot')) {
        e.preventDefault();
        void handleQuickScreenshot();
      } else if (match('toggleFullscreen')) {
        e.preventDefault();
        void browserAdapt.toggleFullscreen();
      } else if (match('toggleIconOnly')) {
        e.preventDefault();
        handleToggleIconOnlyMode();
      } else if (match('toggleMetabolismLock')) {
        e.preventDefault();
        engineRef.current?.toggleMetabolismVoxLock();
      } else if (match('toggleRenderMode')) {
        e.preventDefault();
        handleUpdateConfig({
          terrainRenderMode:
            configRef.current.terrainRenderMode === 'blocky'
              ? 'smooth'
              : 'blocky',
        });
      } else if (match('cycleOverlay')) {
        e.preventDefault();
        const cur = configRef.current.terrainOverlay;
        handleUpdateConfig({
          terrainOverlay:
            cur === 'material'
              ? 'temperature'
              : cur === 'temperature'
                ? 'pressure'
                : cur === 'pressure'
                  ? 'density'
                  : cur === 'density'
                    ? 'metabolism'
                    : 'material',
        });
      } else if (match('toggleSimPause')) {
        e.preventDefault();
        handleUpdateConfig({ simPaused: !configRef.current.simPaused });
      } else if (match('toolProbe')) {
        handleSelectToolById('probe');
      } else if (match('toolCarve')) {
        handleSelectToolById('carve');
      } else if (match('toolTunnel')) {
        handleSelectToolById('tunnel');
      } else if (match('toolLaser')) {
        handleSelectToolById('laser');
      } else if (match('toolContinuousLaser')) {
        handleSelectToolById('continuousLaser');
      } else if (match('toolMegaLaser')) {
        handleSelectToolById('megaLaser');
      } else if (match('toolExplosion')) {
        handleSelectToolById('explosion');
      } else if (match('toolNuke')) {
        handleSelectToolById('nuke');
      } else if (match('toolBurn')) {
        handleSelectToolById('burn');
      } else if (match('toolMagma')) {
        handleSelectToolById('magma');
      } else if (match('toolWater')) {
        handleSelectToolById('water');
      } else if (match('toolDrain')) {
        handleSelectToolById('drain');
      } else if (match('toolTractorBeam')) {
        handleSelectToolById('tractorBeam');
      } else if (match('cameraMode')) {
        e.preventDefault();
        handleUpdateConfig({
          cameraMode: NEXT_CAMERA[configRef.current.cameraMode],
        });
      } else if (match('focus')) {
        if (
          configRef.current.cameraMode === 'detail' ||
          configRef.current.cameraMode === 'perspective' ||
          configRef.current.cameraMode === 'compoundEye'
        ) {
          e.preventDefault();
          engineRef.current?.focusCameraAtPointer();
        }
      } else if (match('reselectLanding')) {
        if (configRef.current.cameraMode === 'landing') {
          e.preventDefault();
          engineRef.current?.reselectLandingSite();
        }
      } else if (match('toggleGravityVectors')) {
        handleUpdateConfig({
          showGravityVectors: !configRef.current.showGravityVectors,
        });
      } else if (match('toggleMute')) {
        handleUpdateConfig({ muted: !configRef.current.muted });
      } else if (match('locomotionCycle')) {
        e.preventDefault();
        handleChangeLocomotionMode(NEXT_LOCOMOTION_MODE[configRef.current.locomotionMode]);
      } else if (match('orbitUnlock')) {
        e.preventDefault();
        const next = !configRef.current.orbitCameraUnlocked;
        handleUpdateConfig({ orbitCameraUnlocked: next });
        showToast(
          next
            ? '已解锁环绕极点限制：可 360° 无限环绕星球'
            : '已恢复常规极点俯仰限位',
          2100,
        );
      } else if (match('levelHorizon')) {
        e.preventDefault();
        engineRef.current?.levelCameraHorizon();
        showToast('已一键平视归正地平线', 1700);
      } else if (match('toggleGyro')) {
        e.preventDefault();
        const next = !(configRef.current.showGyroscopeHud ?? true);
        handleUpdateConfig({ showGyroscopeHud: next });
        showToast(next ? '已显示三维陀螺仪姿态仪' : '已隐藏三维陀螺仪姿态仪', 1700);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    browserAdapt,
    directorOpen,
    directorPreviewing,
    handleChangeLocomotionMode,
    handleChangeUiLayoutMode,
    handleQuickScreenshot,
    handleRedo,
    handleSelectToolById,
    handleStopDirectorPreview,
    handleToggleDebug,
    handleToggleIconOnlyMode,
    handleUndo,
    handleUpdateConfig,
    architectureOpen,
    mapsOpen,
    rightTab,
    seedModalOpen,
    selectRightTab,
  ]);

  const surveyDatum: CoordDatum = useMemo(
    () => ({
      planetRadius: telemetry.planetRadius,
      nativeVoxelSize: telemetry.nativeVoxelSize,
      enuOrigin: config.enuOrigin,
    }),
    [config.enuOrigin, telemetry.nativeVoxelSize, telemetry.planetRadius],
  );

  const polygonReport = useMemo(
    () =>
      measureSurveyPolygonArea(
        telemetry.planetRadius,
        benchmarks.map((b) => b.worldPos),
      ),
    [benchmarks, telemetry.planetRadius],
  );

  const voxelStats = useMemo(() => {
    void seedVersion;
    void telemetry.voxelRevision;
    return engineRef.current && debugOpen
      ? engineRef.current.getVoxelStats()
      : {
          gridN: 57,
          cellsPerAxis: 56,
          chunkCells: 8,
          chunksPerAxis: 7,
          totalVoxels: 185193,
          totalCells: 175616,
          totalChunks: 343,
          voxelSize: 40 / 56,
          worldHalf: 20,
          densityBytes: 185193 * 4,
          materialBytes: 185193,
          totalBytes: 185193 * 5 + 343,
          solidVoxels: 0,
          materialCounts: {
            [MaterialId.Air]: 0,
            [MaterialId.Soil]: 0,
            [MaterialId.Stone]: 0,
            [MaterialId.Basalt]: 0,
            [MaterialId.Crystal]: 0,
            [MaterialId.Ice]: 0,
            [MaterialId.Sandstone]: 0,
            [MaterialId.Magma]: 0,
          },
          voxelRadius: DEFAULT_SEED_CONFIG.voxelRadius,
          nativeVoxelSize: DEFAULT_SEED_CONFIG.radius / DEFAULT_SEED_CONFIG.voxelRadius,
          virtualCellsPerAxis: 56,
          fullCellsPerAxis: 56,
          fullChunksPerAxis: 7,
          fullGridN: 57,
          octreeDepth: 3,
          fullTotalVoxelsLabel: (56 * 56 * 56).toLocaleString(),
          sparseActiveChunks: 0,
          isSparseStreaming: false,
        };
  }, [debugOpen, seedVersion, telemetry.voxelRevision]);

  const currentSeedConfig =
    engineRef.current?.planet.seedConfig ??
    launchParams.seedConfig ??
    DEFAULT_SEED_CONFIG;

  const newTabUrl = useMemo(() => {
    void seedVersion;
    const cfg =
      engineRef.current?.planet.seedConfig ??
      launchParams.seedConfig ??
      DEFAULT_SEED_CONFIG;
    return buildNewTabLaunchUrl(cfg, tabHandoffIdRef.current);
  }, [launchParams.seedConfig, seedVersion]);

  const inGameArchSnapshot = useMemo(() => {
    if (phase !== 'playing' || !architectureOpen) return null;
    return buildSelfArchitectureSnapshot({
      runtimePhase: 'playing',
      seedConfig: currentSeedConfig,
      sandboxConfig: config,
      telemetry,
      perfSnapshot: telemetry.perf,
      backendInfo: telemetry.backendInfo,
    });
  }, [architectureOpen, config, currentSeedConfig, phase, telemetry]);

  useEffect(() => {
    if (phase !== 'playing' || !scienceTimelineOpen) return;
    const refresh = () => {
      const next = engineRef.current?.getSystemScienceSnapshot();
      if (next) setScienceSnapshot(next);
    };
    refresh();
    const id = window.setInterval(refresh, 250);
    return () => window.clearInterval(id);
  }, [phase, scienceTimelineOpen]);

  const renderSystemSettingsContent = (
    onCloseCallback: () => void,
    fusedBridge?: {
      fusedMobileHeader: boolean;
      onHeaderBridgeChange: (state: any) => void;
    },
  ): React.ReactNode => (
    <SystemSettingsPanel
      config={config}
      telemetry={telemetry}
      autoSaveEnabled={autoSaveEnabled}
      touchEnabled={touchEnabled}
      leftDockOpen={leftDockOpen}
      bottomDockOpen={dockOpen}
      workspaceDensity={workspaceDensity}
      uiLayoutMode={uiLayoutMode}
      iconOnlyMode={effectiveIconOnlyMode}
      buttonDisplayMode={effectiveButtonDisplayMode}
      onChangeButtonDisplayMode={handleChangeButtonDisplayMode}
      iconStyle={iconStyle}
      onChangeIconStyle={handleChangeIconStyle}
      adaptiveIconShape={adaptiveIconShape}
      onChangeAdaptiveIconShape={handleChangeAdaptiveIconShape}
      adaptiveIconDensity={adaptiveIconDensity}
      onChangeAdaptiveIconDensity={handleChangeAdaptiveIconDensity}
      newTabUrl={newTabUrl}
      browserCaps={browserAdapt.capabilities}
      fullscreenMode={browserAdapt.fullscreenMode}
      zenViewport={browserAdapt.zenViewport}
      onUpdateConfig={handleUpdateConfig}
      onChangeLocomotionMode={handleChangeLocomotionMode}
      onChangeUiLayoutMode={handleChangeUiLayoutMode}
      onToggleIconOnlyMode={handleToggleIconOnlyMode}
      onToggleAutoSave={setAutoSaveEnabled}
      onToggleTouch={handleToggleTouch}
      onToggleLeftDock={() => setLeftDockOpen((v) => !v)}
      onToggleBottomDock={() => setDockOpen((v) => !v)}
      onChangeDensity={setWorkspaceDensity}
      onResetAllDefaults={handleResetAllDefaults}
      onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
      onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
      pointerPrefs={pointerPrefs}
      onUpdatePointerPrefs={handleUpdatePointerPrefs}
      onSelectPointerPreset={handleSelectPointerPreset}
      getGamepadDiagnostics={() => engineRef.current?.getGamepadRuntimeDiagnostics() ?? null}
      onResetGamepadDiagnostics={() => engineRef.current?.resetGamepadRuntimeDiagnostics()}
      onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
      onToggleZenViewport={() => void browserAdapt.toggleZenViewport()}
      onOpenShareModal={() => setShareModalOpen(true)}
      onOpenCompanion={() => selectRightTab('companion')}
      fusedMobileHeader={fusedBridge?.fusedMobileHeader}
      onHeaderBridgeChange={fusedBridge?.onHeaderBridgeChange}
      onClose={onCloseCallback}
    />
  );

  const renderGravityInspector = (): React.ReactNode => (
    <GravitySandboxPanel
      snapshot={
        telemetry.gravitySandbox ?? engineRef.current?.getGravitySnapshot() ?? INITIAL_TELEMETRY.gravitySandbox
      }
      telemetry={telemetry}
      config={config}
      onUpdateConfig={handleUpdateConfig}
      onLoadScenario={(sc) => engineRef.current?.loadGravityScenario(sc)}
      onGenerateGalaxy={(opts) => engineRef.current?.generateGravityGalaxy(opts)}
      onUpdateBodyState={(id, patch) => engineRef.current?.updateGravityBodyState(id, patch)}
      onLaunchBody={(opts) => engineRef.current?.launchGravityBody(opts)}
      onSpawnSwarm={(x, y, z, count, spread, comp, boost) =>
        engineRef.current?.spawnGravityAccretionSwarm(x, y, z, count, spread, comp, boost)
      }
      onClearSandbox={() => engineRef.current?.clearGravitySandbox()}
      onSelectBody={(id) => engineRef.current?.selectGravityBody(id)}
      onFocusBody={(id) => engineRef.current?.focusGravityBody(id)}
      onEvolveBody={(id) => engineRef.current?.evolveGravityBody(id)}
      onRemoveBody={(id) => engineRef.current?.removeGravityBody(id)}
      onCircularizeBody={(id) => engineRef.current?.circularizeGravityBody(id)}
      onLockFrame={(id, corot) => engineRef.current?.lockGravityFrame(id, corot)}
      onRebuildMassGrid={() => engineRef.current?.rebuildEulerianMassGrid()}
      onSelectLaunchTool={(toolId) => {
        const found = resolveToolDefinition(toolId, customTools, toolOverrides);
        handleSelectTool(found);
      }}
      onApplyRTNImpulse={(id, dvT, dvN, dvR) =>
        engineRef.current?.applyGravityRTNImpulse(id, dvT, dvN, dvR)
      }
      onComputeKeplerian={(id) => engineRef.current?.computeGravityKeplerian(id) ?? null}
      onApplyKeplerian={(id, patch) => engineRef.current?.applyGravityKeplerianElements(id, patch)}
      onComputeHohmann={
        engineRef.current
          ? (srcId, target) => engineRef.current!.computeGravityHohmann(srcId, target)
          : undefined
      }
      onExecuteHohmann={(srcId, target) =>
        engineRef.current?.executeGravityHohmannBurn(srcId, target)
      }
      onTriggerShatter={(id, intensity, yieldCount) =>
        engineRef.current?.triggerGravityBodyShatter(id, intensity, yieldCount)
      }
      onClose={() => setRightTab(null)}
    />
  );

  const renderActiveInspectorContent = (): React.ReactNode => {
    if (rightTab === 'observatory') {
      return (
        <PlanetaryObservatoryPanel
          telemetry={telemetry}
          config={config}
          lutSnapshot={engineRef.current?.getGeodynamicLutSnapshot() ?? null}
          crossEpochProfiles={engineRef.current?.getCrossEpochComparison()}
          onJumpLifecycleEpoch={(epoch) => engineRef.current?.jumpToPlanetaryEpoch(epoch)}
          onSetLifecycleParams={(p) => engineRef.current?.setLifecycleParams(p)}
          onSetAstrophysicsParams={(p) => engineRef.current?.setAstrophysicsParams(p)}
          onTriggerGiantSlingshot={() => engineRef.current?.triggerGiantSlingshotBombardment()}
          onTriggerGeologicalEvent={(kind) => engineRef.current?.triggerGeologicalEvent(kind)}
          onSelectRightTab={selectRightTab}
          onOpenMaps={() => setMapsOpen(true)}
          onOpenSeedModal={() => setSeedModalOpen(true)}
          onClose={() => setRightTab(null)}
        />
      );
    }

    if (rightTab === 'gravity') {
      return renderGravityInspector();
    }

    if (rightTab === 'system') {
      return renderSystemSettingsContent(() => setRightTab(null));
    }

    if (rightTab === 'debug') {
      return (
        <DebugMenu
          telemetry={telemetry}
          config={config}
          voxelStats={voxelStats}
          pointerDebugActive={pointerPrefs.presetId === 'debug_inspector'}
          onActivateDebugPointer={() => {
            handleSelectPointerPreset(POINTER_PRESET_MAP.debug_inspector);
          }}
          onUpdateConfig={handleUpdateConfig}
          onStepOnce={() => engineRef.current?.stepSimulationOnce()}
          onClose={handleToggleDebug}
        />
      );
    }

    if (rightTab === 'studio') {
      return (
        <ToolStudioDrawer
          activeTool={activeTool}
          paletteExpanded={paletteExpanded}
          hasOverride={Boolean(toolOverrides[activeTool.id])}
          onUpdateActiveAttributes={handleUpdateActiveAttributes}
          onResetBuiltinOverride={handleResetBuiltinOverride}
          onSaveCustomTool={handleSaveCustomTool}
          onDeleteCustomTool={handleDeleteCustomTool}
          onClose={() => setRightTab(null)}
        />
      );
    }

    if (rightTab === 'atmos') {
      return (
        <AtmosphereThermalPanel
          telemetry={telemetry}
          config={config}
          onUpdateConfig={handleUpdateConfig}
          onToggleClosedLoopClimate={(enabled) =>
            engineRef.current?.setClosedLoopClimateEnabled(enabled)
          }
          onClose={() => setRightTab(null)}
        />
      );
    }

    if (rightTab === 'survey') {
      return (
        <SurveyPanel
          activeTab={surveyTab}
          onChangeTab={setSurveyTab}
          config={config}
          telemetry={telemetry}
          datum={surveyDatum}
          benchmarks={benchmarks}
          polygonReport={polygonReport}
          pendingTransectA={pendingTransectA}
          transect={transectReport}
          borehole={boreholeReport}
          boreholeDepthRatio={boreholeDepthRatio}
          lockedAttitude={lockedAttitude}
          onUpdateConfig={handleUpdateConfig}
          onSelectSurveyTool={(toolId) => handleSelectToolById(toolId)}
          onDropBenchmarkAtPlayer={handleDropBenchmarkAtPlayer}
          onDeleteBenchmark={(id) =>
            setBenchmarks((prev) => prev.filter((b) => b.id !== id))
          }
          onClearBenchmarks={() => setBenchmarks([])}
          onResetTransect={() => {
            setPendingTransectA(null);
            setTransectReport(null);
          }}
          onSampleTransectPlayerToHover={() => {
            const eng = engineRef.current;
            if (!eng) return;
            const posA = lonLatRadiusToWorld(
              telemetry.playerLatDeg,
              telemetry.playerLonDeg,
              telemetry.planetRadius,
            );
            const posB =
              telemetry.hoveredWorldPos ??
              lonLatRadiusToWorld(
                Math.max(-85, Math.min(85, telemetry.playerLatDeg + 18)),
                telemetry.playerLonDeg + 42,
                telemetry.planetRadius,
              );
            const rep = eng.sampleTransectBetween(posA, posB, 80);
            setTransectReport(rep);
            setPendingTransectA(null);
          }}
          onDrillBoreholeAtPlayer={handleDrillBoreholeAtPlayer}
          onChangeBoreholeDepthRatio={(ratio) => {
            setBoreholeDepthRatio(ratio);
            const eng = engineRef.current;
            if (eng && boreholeReport) {
              const bh = eng.sampleBoreholeAt(
                boreholeReport.collarPos[0],
                boreholeReport.collarPos[1],
                boreholeReport.collarPos[2],
                eng.planet.baseRadius * ratio,
              );
              setBoreholeReport(bh);
            }
          }}
          onSetEnuOrigin={(worldPos) => {
            handleUpdateConfig({ enuOrigin: worldPos });
            setShotToast('已更新 ENU 局部站心原点');
            window.setTimeout(() => setShotToast(null), 2200);
          }}
          onTeleportToWorld={(worldPos) => {
            engineRef.current?.teleportToWorldPos(worldPos[0], worldPos[1], worldPos[2]);
          }}
          onClose={() => setRightTab(null)}
        />
      );
    }

    if (rightTab === 'metabolism' && engineRef.current) {
      return (
        <MetabolismPanel
          snapshot={
            telemetry.metabolismSummary ?? engineRef.current.getMetabolismSnapshot()
          }
          config={config}
          hoveredVoxProfile={telemetry.hoveredVoxProfile}
          voxLocked={Boolean(telemetry.voxLocked)}
          activeTabOverride={metabolismTabOverride}
          onUpdateConfig={handleUpdateConfig}
          onToggleVoxLock={() => {
            engineRef.current?.toggleMetabolismVoxLock();
          }}
          onSetMode={(mode) => engineRef.current?.setMetabolismMode(mode)}
          onSetBackend={(cells, backend) => engineRef.current?.setMetabolismBackend(cells, backend)}
          onSetRunning={(running) => engineRef.current?.setMetabolismRunning(running)}
          onStepOnce={() => engineRef.current?.stepMetabolismOnce()}
          onSetParams={(params) => engineRef.current?.setMetabolismParams(params)}
          onInjectPerturbation={() => engineRef.current?.injectMetabolismPerturbation(1, 1.8)}
          onInjectNutrientBurst={() => {
            engineRef.current?.injectMetabolismNutrientBurst();
          }}
          onFocusProtocell={() => {
            engineRef.current?.focusCameraOnProtocellZone();
          }}
          onRunBifurcationSweep={() => {
            engineRef.current?.runMetabolismBifurcationSweep();
          }}
          onRunMicroCalibration={(zoneId) => {
            engineRef.current?.runMetabolismMicroCalibration(zoneId);
          }}
          onSetAutoCalibrate={(enabled) => {
            engineRef.current?.setMetabolismAutoCalibrate(enabled);
          }}
          onSetFeedbackConfig={(partial) => {
            engineRef.current?.setMetabolismFeedbackConfig(partial);
          }}
          interiorCutawayEnabled={Boolean(telemetry.interiorCutawayEnabled)}
          onToggleInteriorCutaway={() => {
            engineRef.current?.togglePlanetInteriorCutaway();
          }}
          onSetGeologicalConfig={(partial) => {
            engineRef.current?.setMetabolismGeologicalConfig(partial);
          }}
          onTriggerGeoEvent={(kind) => {
            engineRef.current?.triggerGeologicalEvent(kind);
          }}
          onRunDeepTimeEpoch={(deltaMyr) => {
            engineRef.current?.runDeepTimeGeologicalEpoch(deltaMyr);
          }}
          onClose={() => setRightTab(null)}
        />
      );
    }

    if (rightTab === 'companion') {
      return (
        <ParentChildCompanionPanel
          config={config}
          telemetry={telemetry}
          progress={companionProgress}
          iconOnlyMode={effectiveIconOnlyMode}
          onUpdateProgress={handleUpdateCompanionProgress}
          onExecuteSceneAction={handleExecuteCompanionAction}
          onSelectRoleProfile={handleSelectRoleProfile}
          onQuickSaveSnapshot={() => {
            void handleQuickSave().then(() => {
              setShotToast('亲子探索快照已保存至本地存档');
              window.setTimeout(() => setShotToast(null), 2200);
            });
          }}
          onTeleportToLatLon={(latDeg, lonDeg) => {
            engineRef.current?.teleportToLatLon(latDeg, lonDeg);
          }}
          onClose={() => setRightTab(null)}
        />
      );
    }

    return null;
  };

  const legendElement =
    phase === 'playing' &&
    !directorOpen &&
    engineRef.current &&
    (config.terrainOverlay !== 'material' || metabolismOpen) ? (
      <VoxelFieldLegend
        config={config}
        telemetry={telemetry}
        snapshot={
          telemetry.metabolismSummary ?? engineRef.current.getMetabolismSnapshot()
        }
        hoveredVoxProfile={telemetry.hoveredVoxProfile}
        voxLocked={Boolean(telemetry.voxLocked)}
        metabolismOpen={metabolismOpen}
        onUpdateConfig={handleUpdateConfig}
        onToggleVoxLock={() => {
          engineRef.current?.toggleMetabolismVoxLock();
        }}
        onOpenFormulas={() => {
          setRightTab('metabolism');
          setMetabolismTabOverride((prev) => ({
            tab: 'formulas',
            nonce: (prev?.nonce ?? 0) + 1,
          }));
        }}
      />
    ) : null;

  const showHud = phase === 'playing' && !directorOpen && !browserAdapt.zenViewport;
  const showObservatoryChrome = showHud && uiLayoutMode === 'observatory';
  const showWorkstationChrome = showHud && uiLayoutMode === 'workstation';
  const showDesktopWorkstationChrome = showWorkstationChrome && !isMobileUi;
  const showMobileWorkstationChrome = showWorkstationChrome && isMobileUi;
  const showSporeHud = showHud && uiLayoutMode === 'spore';
  const showStudioProChrome = showHud && uiLayoutMode === 'studio_pro';
  const isDirectorProgramPinned =
    phase === 'playing' && directorOpen && Boolean(directorProgramRect);

  const studioCtrl = useStudioProController({
    enabled: showStudioProChrome,
    telemetry,
    config,
    tools: allTools,
    activeTool,
    rightTab,
    benchmarkCount: benchmarks.length,
    touchEnabled,
    isMobileUi,
    kidSafeGuard: companionProgress.kidSafeGuard,
    stageBoxSize,
    onSelectRightTab: (tab) => {
      setRightTab(tab);
      handleUpdateConfig({ debugProbeEnabled: tab === 'debug' });
    },
    onSelectTool: handleSelectTool,
    onSelectToolById: handleSelectToolById,
    onUpdateConfig: handleUpdateConfig,
    onChangeLocomotionMode: handleChangeLocomotionMode,
    onChangeUiLayoutMode: handleChangeUiLayoutMode,
    onChangeQualityPreset: (preset) =>
      handleUpdateConfig({
        renderQuality: buildRenderQualityConfig(
          preset,
          telemetry.backendInfo.isSoftwareRenderer,
        ),
      }),
    onToggleTouch: handleToggleTouch,
    onToggleFullscreen: () => void browserAdapt.toggleFullscreen(),
    onToggleZenViewport: () => void browserAdapt.toggleZenViewport(),
    onOpenShare: () => setShareModalOpen(true),
    onOpenSeedModal: () => setSeedModalOpen(true),
    onToggleMaps: () => setMapsOpen((v) => !v),
    onToggleDirector: () => setDirectorOpen((v) => !v),
    onQuickSave: () => void handleQuickSave(),
    onQuickScreenshot: () => void handleQuickScreenshot(),
    onUndo: handleUndo,
    onRedo: handleRedo,
    onStepOnce: () => engineRef.current?.stepSimulationOnce(),
    onClearWater: handleClearWater,
    onResetPlanet: () => void handleResetPlanet(),
    onPauseModal: () => setPhase('paused'),
    onReturnTitle: handleReturnTitle,
    onFocusCamera: () => engineRef.current?.focusCameraAtPointer(),
    onLevelHorizon: () => engineRef.current?.levelCameraHorizon(),
    onLookDelta: (dx, dy) => engineRef.current?.nudgeCameraLook(dx, dy),
    onPanDelta: (dx, dy) => engineRef.current?.nudgeCameraPan(dx, dy),
    onResetPan: () => engineRef.current?.resetCameraPan(),
    onSubPanePan: (paneId, dx, dy) => engineRef.current?.nudgeSubPanePan(paneId, dx, dy),
    onSubPanePanCommit: (paneId) => engineRef.current?.commitSubPanePan(paneId),
    onZoomDelta: (delta) => engineRef.current?.nudgeCameraZoom(delta),
    onToggleCutaway: () => engineRef.current?.togglePlanetInteriorCutaway(),
    onDropBenchmarkAtPlayer: handleDropBenchmarkAtPlayer,
    onDrillBoreholeAtPlayer: handleDrillBoreholeAtPlayer,
    onRunDeepTimeEpoch: (deltaMyr) => engineRef.current?.runDeepTimeGeologicalEpoch(deltaMyr),
    onInjectMetabolismPerturbation: () =>
      engineRef.current?.injectMetabolismPerturbation(1, 1.8),
    onNotify: notifyPrecisionToast,
    gravitySnapshot:
      telemetry.gravitySandbox ?? engineRef.current?.getGravitySnapshot() ?? INITIAL_TELEMETRY.gravitySandbox,
    onLockGravityFrame: (bodyId, corot) => engineRef.current?.lockGravityFrame(bodyId, corot),
    onSelectGravityBody: (id) => engineRef.current?.selectGravityBody(id),
    onFocusGravityBody: (id) => engineRef.current?.focusGravityBody(id),
    onGenerateGravityGalaxy: (opts) => engineRef.current?.generateGravityGalaxy(opts),
    onLoadGravityScenario: (scenario) => engineRef.current?.loadGravityScenario(scenario),
    onRebuildMassGrid: () => engineRef.current?.rebuildEulerianMassGrid(),
    onClearGravitySandbox: () => engineRef.current?.clearGravitySandbox(),
    onUpdateGravityBodyState: (id, patch) => engineRef.current?.updateGravityBodyState(id, patch),
    onApplyGravityRTNImpulse: (id, dvT, dvN, dvR) =>
      engineRef.current?.applyGravityRTNImpulse(id, dvT, dvN, dvR),
    onCircularizeGravityBody: (id) => engineRef.current?.circularizeGravityBody(id),
    onTriggerGravityBodyShatter: (id, intensity, yieldCount) =>
      engineRef.current?.triggerGravityBodyShatter(id, intensity, yieldCount),
    onBeginCosmosSnapshotDrag: (presetId, clientX, clientY) => {
      engineRef.current?.beginCosmosSnapshotDrag(presetId, clientX, clientY);
    },
    onSetPrimaryOriginLocked: (locked, resetToOrigin) =>
      engineRef.current?.setPrimaryOriginLocked(locked, resetToOrigin),
    onSpawnCosmosFormation: (kind, hostBodyId, params) =>
      engineRef.current?.spawnCosmosFormation(kind, hostBodyId, params),
    onRemoveCosmosDebrisBelt: (id) => engineRef.current?.removeCosmosDebrisBelt(id),
    onSetGravityBodyParent: (id, parentId) => engineRef.current?.setGravityBodyParent(id, parentId),
    onDuplicateGravityBody: (id) => engineRef.current?.duplicateGravityBody(id),
    onToggleGravityBodyFrozen: (id) => engineRef.current?.toggleGravityBodyFrozen(id),
    onToggleGravityBodyOrbit: (id) => engineRef.current?.toggleGravityBodyOrbitVisibility(id),
    onRemoveGravityBody: (id) => engineRef.current?.removeGravityBody(id),
    pointerPrefs,
    onUpdatePointerPrefs: handleUpdatePointerPrefs,
    onSelectPointerPreset: handleSelectPointerPreset,
    onOpenDebugInspector: () => {
      setDebugPickModeActive(true);
      setDebugInspectorOpen(true);
    },
    buttonDisplayMode: effectiveButtonDisplayMode,
    onChangeButtonDisplayMode: handleChangeButtonDisplayMode,
    iconStyle,
    onChangeIconStyle: handleChangeIconStyle,
    scienceTimelineOpen,
    onToggleScienceTimeline: () => setScienceTimelineOpen((v) => !v),
  });
  applyWorkspacePresetRef.current = studioCtrl.applyWorkspacePreset;

  const startViewportFrameDrag = useCallback(
    (axis: 'x' | 'y' | 'xy', e: React.PointerEvent<HTMLDivElement>) => {
      if (isMobileUi) return;
      e.preventDefault();
      e.stopPropagation();

      const maxW = Math.max(220, stageBoxSize.width || 1920);
      const maxH = Math.max(180, stageBoxSize.height || 1080);
      const startW = studioCtrl.viewportFrameRect.width || maxW;
      const startH = studioCtrl.viewportFrameRect.height || maxH;
      const startX = e.clientX;
      const startY = e.clientY;
      const centeredSymmetric = !isMobileLandscape;

      studioCtrl.setViewportDragActive(true);
      studioCtrl.setStudioPrefs((prev) => ({
        ...prev,
        viewportFrameMode: 'free',
        viewportCustomWidthPx: startW,
        viewportCustomHeightPx: startH,
      }));

      const onMove = (mv: PointerEvent) => {
        const dx = (mv.clientX - startX) * (centeredSymmetric ? 2 : 1);
        const dy = (mv.clientY - startY) * 2;
        const nextW =
          axis === 'x' || axis === 'xy'
            ? Math.max(Math.min(220, maxW), Math.min(maxW, Math.round(startW + dx)))
            : startW;
        const nextH =
          axis === 'y' || axis === 'xy'
            ? Math.max(Math.min(180, maxH), Math.min(maxH, Math.round(startH + dy)))
            : startH;
        studioCtrl.setStudioPrefs((prev) => ({
          ...prev,
          viewportFrameMode: 'free',
          viewportCustomWidthPx: nextW,
          viewportCustomHeightPx: nextH,
        }));
      };

      const onUp = () => {
        studioCtrl.setViewportDragActive(false);
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
    },
    [isMobileLandscape, isMobileUi, stageBoxSize.height, stageBoxSize.width, studioCtrl],
  );

  // Always notify WebGPU/WebGL canvas when viewport frame mode or size changes across any layout
  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      window.dispatchEvent(new Event('resize'));
    });
    return () => window.cancelAnimationFrame(id);
  }, [
    studioCtrl.studioPrefs.viewportFrameMode,
    studioCtrl.viewportFrameRect.width,
    studioCtrl.viewportFrameRect.height,
    uiLayoutMode,
  ]);

  const resetViewportFrameFill = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      studioCtrl.setStudioPrefs((prev) => ({
        ...prev,
        viewportFrameMode: 'fill',
        viewportCustomWidthPx: null,
        viewportCustomHeightPx: null,
      }));
    },
    [studioCtrl],
  );

  useEffect(() => {
    if (
      studioCtrl.quickPopupOpen ||
      studioCtrl.quickManagerOpen ||
      studioCtrl.shortcutsHelpOpen ||
      Boolean(studioCtrl.openViewportPopover)
    ) {
      document.documentElement.dataset.tsViewportBlocked = 'true';
      engineRef.current?.cancelActiveViewportInteractions();
    } else if (!uiBlocksViewport) {
      delete document.documentElement.dataset.tsViewportBlocked;
    }
  }, [
    studioCtrl.openViewportPopover,
    studioCtrl.quickManagerOpen,
    studioCtrl.quickPopupOpen,
    studioCtrl.shortcutsHelpOpen,
    uiBlocksViewport,
  ]);

  const radialGamepadConfirmRef = useRef<(() => boolean) | null>(null);
  const handleRegisterRadialGamepadConfirm = useCallback((fn: (() => boolean) | null) => {
    radialGamepadConfirmRef.current = fn;
  }, []);

  const handleCycleToolGamepad = useCallback(
    (delta: number) => {
      if (allTools.length === 0) return;
      const curIdx = allTools.findIndex((t) => t.id === configRef.current.tool);
      const base = curIdx >= 0 ? curIdx : 0;
      const next = allTools[(base + delta + allTools.length) % allTools.length];
      if (next) {
        handleSelectTool(next);
        notifyPrecisionToast(`工具：${next.name}`);
      }
    },
    [allTools, handleSelectTool, notifyPrecisionToast],
  );

  const handleCloseTopOverlayGamepad = useCallback((): boolean => {
    if (browserAdapt.radialMenu) {
      browserAdapt.closeRadialMenu();
      return true;
    }
    if (browserAdapt.nativeMenuPanel) {
      browserAdapt.closeNativeMenuPanel();
      browserAdapt.cancelNativeContextArm();
      return true;
    }
    if (browserAdapt.contextMenu) {
      browserAdapt.closeContextMenu();
      return true;
    }
    if (shareModalOpen) {
      setShareModalOpen(false);
      return true;
    }
    if (seedModalOpen) {
      setSeedModalOpen(false);
      return true;
    }
    if (scienceTimelineOpen) {
      setScienceTimelineOpen(false);
      return true;
    }
    if (architectureOpen) {
      setArchitectureOpen(false);
      return true;
    }
    if (mapsOpen) {
      setMapsOpen(false);
      return true;
    }
    if (directorOpen) {
      setDirectorOpen(false);
      setDirectorProgramRect(null);
      return true;
    }
    if (mobileSheet) {
      setMobileSheet(null);
      return true;
    }
    if (studioCtrl.quickPopupOpen || studioCtrl.quickManagerOpen || studioCtrl.shortcutsHelpOpen) {
      studioCtrl.setQuickPopupOpen?.(false);
      studioCtrl.setQuickManagerOpen?.(false);
      studioCtrl.setShortcutsHelpOpen?.(false);
      return true;
    }
    if (rightTab !== null) {
      setRightTab(null);
      return true;
    }
    return false;
  }, [
    architectureOpen,
    browserAdapt,
    directorOpen,
    mapsOpen,
    mobileSheet,
    rightTab,
    scienceTimelineOpen,
    seedModalOpen,
    shareModalOpen,
    studioCtrl,
  ]);

  const gamepadNav = useGamepadNavigation({
    gamepadConfig: config.gamepadConfig,
    phase,
    hasBlockingOverlay: uiBlocksViewport || directorOpen || debugInspectorOpen,
    hasAnyPanelOpen: rightTab !== null,
    radialMenu: browserAdapt.radialMenu,
    onOpenRadialMenu: (group, x, y) => browserAdapt.openRadialMenu(group, x, y, 'gamepad'),
    onUpdateRadialPointer: browserAdapt.updateRadialPointer,
    onSwitchRadialGroup: browserAdapt.switchRadialGroup,
    onConfirmRadialSector: () => radialGamepadConfirmRef.current?.() ?? false,
    onCloseRadialMenu: browserAdapt.closeRadialMenu,
    onTogglePause: () => {
      if (phaseRef.current === 'title') return;
      const nextPhase: GamePhase = phaseRef.current === 'playing' ? 'paused' : 'playing';
      setPhase(nextPhase);
      document.body.dataset.state = nextPhase;
      engineRef.current?.setPhase(nextPhase);
    },
    onNextCameraMode: () => {
      const nextCam = NEXT_CAMERA[configRef.current.cameraMode];
      handleUpdateConfig({ cameraMode: nextCam });
      notifyPrecisionToast(`视角：${nextCam}`);
    },
    onCycleTool: handleCycleToolGamepad,
    onLevelHorizon: () => engineRef.current?.levelCameraHorizon(),
    onCloseTopOverlay: handleCloseTopOverlayGamepad,
    onSetEngineUiBlocked: (blocked) => engineRef.current?.setGamepadUiInputBlocked(blocked),
    onNotify: notifyPrecisionToast,
  });

  useEffect(() => {
    const eng = engineRef.current;
    if (!eng) return;
    if (showStudioProChrome && !directorOpen && phase === 'playing') {
      eng.setMultiViewportPanes(
        studioCtrl.studioPrefs.viewportPanes,
        studioCtrl.studioPrefs.activeViewportPaneId,
        (paneId, patch) => {
          studioCtrl.setStudioPrefs((prev) => ({
            ...prev,
            activeViewportPaneId: paneId,
            viewportPanes: prev.viewportPanes.map((p) =>
              p.id === paneId
                ? {
                    ...p,
                    ...(patch.yawOffsetDeg !== undefined ? { yawOffsetDeg: patch.yawOffsetDeg } : {}),
                    ...(patch.pitchOffsetDeg !== undefined ? { pitchOffsetDeg: patch.pitchOffsetDeg } : {}),
                    ...(patch.orthoZoom !== undefined ? { orthoZoom: patch.orthoZoom } : {}),
                    ...(patch.panOffset !== undefined ? { panOffset: patch.panOffset } : {}),
                  }
                : p,
            ),
          }));
        },
      );
    } else {
      eng.setMultiViewportPanes([]);
    }
  }, [
    directorOpen,
    engineBootRequested,
    phase,
    seedVersion,
    showStudioProChrome,
    studioCtrl.setStudioPrefs,
    studioCtrl.studioPrefs.activeViewportPaneId,
    studioCtrl.studioPrefs.viewportPanes,
  ]);

  return (
    <main
      ref={mainRef}
      className="relative w-full h-full overflow-hidden bg-[#050810] flex flex-col"
    >
      {showDesktopWorkstationChrome && (
        <TopCommandBar
          telemetry={telemetry}
          config={config}
          systemOpen={systemOpen}
          directorOpen={directorOpen}
          debugOpen={debugOpen}
          mapsOpen={mapsOpen}
          surveyOpen={surveyOpen}
          surveyBenchmarkCount={benchmarks.length}
          atmosPanelOpen={atmosPanelOpen}
          metabolismOpen={metabolismOpen}
          companionOpen={companionOpen}
          kidSafeGuard={companionProgress.kidSafeGuard}
          touchEnabled={touchEnabled}
          uiLayoutMode={uiLayoutMode}
          iconOnlyMode={iconOnlyMode}
          buttonDisplayMode={effectiveButtonDisplayMode}
          onChangeButtonDisplayMode={handleChangeButtonDisplayMode}
          iconStyle={iconStyle}
          onChangeIconStyle={handleChangeIconStyle}
          newTabUrl={newTabUrl}
          fullscreenMode={browserAdapt.fullscreenMode}
          onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
          onOpenShare={() => setShareModalOpen(true)}
          onToggleSystem={() => selectRightTab('system')}
          onToggleDirector={() => setDirectorOpen((v) => !v)}
          onQuickScreenshot={() => void handleQuickScreenshot()}
          onPrepareNewTab={handlePrepareNewTab}
          onUpdateConfig={handleUpdateConfig}
          onChangeUiLayoutMode={handleChangeUiLayoutMode}
          onToggleIconOnlyMode={handleToggleIconOnlyMode}
          onOpenSeedModal={() => setSeedModalOpen(true)}
          onToggleMaps={() => setMapsOpen((v) => !v)}
          onToggleSurvey={() => selectRightTab('survey')}
          onToggleAtmosPanel={() => selectRightTab('atmos')}
          onToggleMetabolism={() => selectRightTab('metabolism')}
          gravityOpen={gravityOpen}
          onToggleGravity={() => selectRightTab('gravity')}
          onToggleCompanion={() => selectRightTab('companion')}
          onToggleDebug={handleToggleDebug}
          architectureOpen={architectureOpen}
          onToggleArchitecture={() => setArchitectureOpen((v) => !v)}
          scienceTimelineOpen={scienceTimelineOpen}
          onToggleScienceTimeline={() => setScienceTimelineOpen((v) => !v)}
          onToggleTouch={handleToggleTouch}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onPause={() => setPhase('paused')}
        />
      )}

      {showObservatoryChrome && (
        <ObservatoryTopBar
          activeTab={rightTab}
          mapsOpen={mapsOpen}
          onSelectTab={selectRightTab}
          onToggleMaps={() => setMapsOpen((v) => !v)}
          onPause={() => setPhase('paused')}
        />
      )}

      {showStudioProChrome && <StudioProTopChrome ctrl={studioCtrl} />}

      {showMobileWorkstationChrome && !isMobileLandscape && (
        <>
          <MobileCompactTopBar
            telemetry={telemetry}
            config={config}
            kidSafeGuard={companionProgress.kidSafeGuard}
            mapsOpen={mapsOpen}
            directorOpen={directorOpen}
            directorPreviewing={directorPreviewing}
            activeSheet={mobileSheet}
            iconOnlyMode={effectiveIconOnlyMode}
            fullscreenMode={browserAdapt.fullscreenMode}
            onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
            onOpenShare={() => setShareModalOpen(true)}
            onToggleIconOnlyMode={handleToggleIconOnlyMode}
            onChangeActiveSheet={setMobileSheet}
            onSelectRightTab={setRightTab}
            onUpdateConfig={handleUpdateConfig}
            onChangeLocomotionMode={handleChangeLocomotionMode}
            onOpenSeedModal={() => setSeedModalOpen(true)}
            onToggleMaps={() => setMapsOpen((v) => !v)}
            onToggleDirector={() => setDirectorOpen((v) => !v)}
            onQuickScreenshot={() => void handleQuickScreenshot()}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onStopDirectorPreview={handleStopDirectorPreview}
          />
          <MobileRenderQuickStrip
            config={config}
            telemetry={telemetry}
            onUpdateConfig={handleUpdateConfig}
          />
        </>
      )}

      {/* Main Docked Middle Workstation Area (Canvas stays continuously mounted) */}
      <div
        key="main-middle-stage-row"
        className="flex-1 min-h-0 flex overflow-hidden relative"
      >
        {showDesktopWorkstationChrome && leftDockOpen && (
          <LeftToolPalette
            config={config}
            telemetry={telemetry}
            tools={allTools}
            activeTool={activeTool}
            expanded={paletteExpanded && !layoutPlan.collapseLeftDockToCompact}
            widthPx={leftPaletteWidthPx}
            studioOpen={studioOpen}
            iconOnlyMode={iconOnlyMode}
            buttonDisplayMode={effectiveButtonDisplayMode}
            canUndo={telemetry.canUndo}
            canRedo={telemetry.canRedo}
            onToggleExpanded={() => setPaletteExpanded((v) => !v)}
            onSetExpanded={setPaletteExpanded}
            onResizeWidth={(w) => setLeftPaletteWidthPx(w)}
            onResetWidth={() =>
              setLeftPaletteWidthPx(clampLeftPaletteWidth(undefined, viewportSize.width))
            }
            onToggleStudio={() => selectRightTab('studio')}
            onSelectTool={handleSelectTool}
            onUpdateConfig={handleUpdateConfig}
            onUndo={handleUndo}
            onRedo={handleRedo}
            pointerPrefs={pointerPrefs}
            onSelectPointerPreset={handleSelectPointerPreset}
            onOpenDebugInspector={() => {
              setDebugPickModeActive(true);
              setDebugInspectorOpen(true);
            }}
          />
        )}

        {showObservatoryChrome && (
          <ObservatoryLeftRail
            tools={allTools}
            activeTool={activeTool}
            config={config}
            canUndo={telemetry.canUndo}
            canRedo={telemetry.canRedo}
            cutawayEnabled={telemetry.interiorCutawayEnabled}
            onSelectTool={handleSelectTool}
            onUpdateConfig={handleUpdateConfig}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onClearWater={handleClearWater}
            onOpenStudio={() => selectRightTab('studio')}
            onToggleCutaway={() => engineRef.current?.togglePlanetInteriorCutaway()}
            onToggleMaps={() => setMapsOpen((v) => !v)}
            onToggleDirector={() => setDirectorOpen((v) => !v)}
          />
        )}

        {showStudioProChrome && <StudioProLeftRail ctrl={studioCtrl} />}

        {showMobileWorkstationChrome && isMobileLandscape && (
          <MobileLandscapeLeftDeck
            paneWidthPx={effectiveMobileLeftPaneWidthPx}
            onResizeWidth={(w) => setCustomMobileLeftPaneWidthPx(w)}
            onResetWidth={() => setCustomMobileLeftPaneWidthPx(undefined)}
            telemetry={telemetry}
            config={config}
            tools={allTools}
            activeTool={activeTool}
            benchmarks={benchmarks}
            rightTab={rightTab}
            touchEnabled={touchEnabled}
            uiLayoutMode={uiLayoutMode}
            iconOnlyMode={effectiveIconOnlyMode}
            studioOpen={studioOpen}
            mapsOpen={mapsOpen}
            directorOpen={directorOpen}
            directorPreviewing={directorPreviewing}
            kidSafeGuard={companionProgress.kidSafeGuard}
            newTabUrl={newTabUrl}
            onSelectRightTab={setRightTab}
            onSelectTool={handleSelectTool}
            onUpdateConfig={handleUpdateConfig}
            onChangeLocomotionMode={handleChangeLocomotionMode}
            onVirtualOrthoChange={(x, y, z) =>
              engineRef.current?.setVirtualOrtho(x, y, z)
            }
            onChangeUiLayoutMode={handleChangeUiLayoutMode}
            onToggleIconOnlyMode={handleToggleIconOnlyMode}
            onToggleDirector={() => setDirectorOpen((v) => !v)}
            onQuickScreenshot={() => void handleQuickScreenshot()}
            onPrepareNewTab={handlePrepareNewTab}
            onOpenSeedModal={() => setSeedModalOpen(true)}
            onToggleMaps={() => setMapsOpen((v) => !v)}
            onToggleTouch={handleToggleTouch}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onClearWater={handleClearWater}
            onResetPlanet={handleResetPlanet}
            onPause={() => setPhase('paused')}
            onReselectLanding={() => engineRef.current?.reselectLandingSite()}
            onFocusCamera={() => engineRef.current?.focusCameraAtPointer()}
            onStopDirectorPreview={handleStopDirectorPreview}
            onChangeCameraZoomNorm={(norm) =>
              engineRef.current?.setCameraZoomNorm(norm)
            }
            onNudgeCameraZoom={(delta) =>
              engineRef.current?.nudgeCameraZoom(delta)
            }
            onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
            onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
            fullscreenMode={browserAdapt.fullscreenMode}
            onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
            onOpenShare={() => setShareModalOpen(true)}
            onOpenBrowserSettings={() => selectRightTab('system')}
            legendNode={legendElement}
            inspectorContent={renderActiveInspectorContent()}
          />
        )}

        {showSporeHud &&
          isMobileLandscape &&
          effectiveMobileLeftPaneWidthPx > 0 && (
            <div
              className="shrink-0 h-full"
              style={{ width: `${effectiveMobileLeftPaneWidthPx}px` }}
              aria-hidden="true"
            />
          )}

        {/* Center Pane: Docked Telemetry Header + 1:1 Square 3D Viewport Stage */}
        <div
          key="center-stage-pane"
          className={`flex-1 min-w-0 min-h-0 flex flex-col relative bg-[#04070e] ${
            showSporeHud && isMobileUi && !isMobileLandscape ? 'pt-9 pb-11' : ''
          }`}
        >
          {showDesktopWorkstationChrome && (
            <ViewportContextStrip
              telemetry={telemetry}
              config={config}
              activeTool={activeTool}
              debugOpen={debugOpen}
              directorPreviewing={directorPreviewing}
              iconOnlyMode={iconOnlyMode}
              buttonDisplayMode={effectiveButtonDisplayMode}
              onUpdateConfig={handleUpdateConfig}
              onChangeLocomotionMode={handleChangeLocomotionMode}
              onVirtualOrthoChange={(x, y, z) =>
                engineRef.current?.setVirtualOrtho(x, y, z)
              }
              onToggleDebug={handleToggleDebug}
              onReselectLanding={() => engineRef.current?.reselectLandingSite()}
              onFocusCamera={() => engineRef.current?.focusCameraAtPointer()}
              onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
              onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
              onStopDirectorPreview={handleStopDirectorPreview}
              observatoryOpen={observatoryOpen}
              onToggleObservatory={() => selectRightTab('observatory')}
              onJumpLifecycleEpoch={(epoch) => engineRef.current?.jumpToPlanetaryEpoch(epoch)}
              onSetLifecycleParams={(p) => engineRef.current?.setLifecycleParams(p)}
              viewportFrameMode={studioCtrl.studioPrefs.viewportFrameMode}
              onChangeViewportFrameMode={(mode) =>
                studioCtrl.setStudioPrefs((prev) => ({
                  ...prev,
                  viewportFrameMode: mode,
                  ...(mode === 'fill'
                    ? { viewportCustomWidthPx: null, viewportCustomHeightPx: null }
                    : mode === 'free' &&
                        (!prev.viewportCustomWidthPx || !prev.viewportCustomHeightPx)
                      ? {
                          viewportCustomWidthPx:
                            studioCtrl.viewportFrameRect.width || stageBoxSize.width || null,
                          viewportCustomHeightPx:
                            studioCtrl.viewportFrameRect.height || stageBoxSize.height || null,
                        }
                      : {}),
                }))
              }
            />
          )}

          {showStudioProChrome && <StudioProViewportHeader ctrl={studioCtrl} />}

          {showHud &&
            isMobileUi &&
            !isMobileLandscape &&
            !mapsOpen && (
              <MobileControlWidgetRack
                telemetry={telemetry}
                config={config}
                iconOnlyMode={effectiveIconOnlyMode}
                widgetRackOpen={mobileWidgetRackOpen}
                onToggleWidgetRack={() => setMobileWidgetRackOpen((v) => !v)}
                onUpdateConfig={handleUpdateConfig}
                onChangeLocomotionMode={handleChangeLocomotionMode}
                onClearWater={handleClearWater}
                onFocusCamera={() => engineRef.current?.focusCameraAtPointer()}
                onResetPlanet={handleResetPlanet}
                onChangeCameraZoomNorm={(norm) =>
                  engineRef.current?.setCameraZoomNorm(norm)
                }
                onNudgeCameraZoom={(delta) =>
                  engineRef.current?.nudgeCameraZoom(delta)
                }
                onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
              />
            )}

          {/* Unobstructed Centered / Landscape Right-Docked 1:1 Square 3D Canvas Stage (only mounted when 3D requested) */}
          <div
            key="planet-stage-wrapper"
            ref={stageBoxRef}
            data-testid="planet-stage-wrapper"
            className={`flex-1 min-w-0 min-h-0 flex items-center ${
              isMobileLandscape ? 'justify-end' : 'justify-center'
            } relative overflow-hidden bg-[#04070e]`}
          >
            {engineBootRequested ? (
              <div
                key="planet-square-frame-persistent"
                data-testid={
                  isDirectorProgramPinned && directorProgramRect
                    ? 'planet-director-frame'
                    : 'planet-square-frame'
                }
                className={
                  isDirectorProgramPinned && directorProgramRect
                    ? 'contents'
                    : `relative shrink-0 bg-[#03050a] ${
                        studioCtrl.viewportFrameRect.isFill
                          ? 'w-full h-full border border-slate-800/60'
                          : 'border border-sky-500/45 shadow-[0_0_0_1px_rgba(56,189,248,0.16)]'
                      }`
                }
                style={
                  isDirectorProgramPinned && directorProgramRect
                    ? undefined
                    : studioCtrl.viewportFrameRect.isFill
                      ? { width: '100%', height: '100%' }
                      : studioCtrl.viewportFrameRect.width > 0
                        ? {
                            width: `${studioCtrl.viewportFrameRect.width}px`,
                            height: `${studioCtrl.viewportFrameRect.height}px`,
                          }
                        : { width: '100%', height: '100%' }
                }
              >
                <div
                  key="planet-canvas-mount-persistent"
                  ref={mountRef}
                  data-testid="planet-canvas-mount"
                  className={
                    isDirectorProgramPinned && directorProgramRect
                      ? 'fixed z-[32]'
                      : 'w-full h-full'
                  }
                  style={
                    isDirectorProgramPinned && directorProgramRect
                      ? {
                          top: `${directorProgramRect.top}px`,
                          left: `${directorProgramRect.left}px`,
                          width: `${directorProgramRect.width}px`,
                          height: `${directorProgramRect.height}px`,
                          touchAction: 'none',
                        }
                      : { touchAction: 'none' }
                  }
                />

                {!isDirectorProgramPinned && !isMobileUi && (
                    <>
                      <div
                        data-testid="studio-viewport-resize-right"
                        data-ui-viewport-shield="true"
                        title="向右/左拖拽实时调节视口宽度 · 双击重置铺满"
                        onPointerDown={(e) => startViewportFrameDrag('x', e)}
                        onDoubleClick={resetViewportFrameFill}
                        className="absolute top-3 bottom-4 right-0 w-1.5 cursor-ew-resize z-[22] hover:bg-sky-400/65 active:bg-sky-400/90 transition-colors"
                      />
                      <div
                        data-testid="studio-viewport-resize-bottom"
                        data-ui-viewport-shield="true"
                        title="向上/下拖拽实时调节视口高度 · 双击重置铺满"
                        onPointerDown={(e) => startViewportFrameDrag('y', e)}
                        onDoubleClick={resetViewportFrameFill}
                        className="absolute left-3 right-4 bottom-0 h-1.5 cursor-ns-resize z-[22] hover:bg-sky-400/65 active:bg-sky-400/90 transition-colors"
                      />
                      <div
                        data-testid="studio-viewport-resize-corner"
                        data-ui-viewport-shield="true"
                        title="斜向拖拽同时调节视口宽高 · 双击重置铺满"
                        onPointerDown={(e) => startViewportFrameDrag('xy', e)}
                        onDoubleClick={resetViewportFrameFill}
                        className="absolute right-0 bottom-0 w-3.5 h-3.5 cursor-nwse-resize z-[23] border-r-2 border-b-2 border-sky-400/80 hover:border-white bg-sky-500/20 hover:bg-sky-400/40 transition-colors"
                      />
                    </>
                  )}

                {showHud && (
                  <div
                    className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  >
                    <div className="w-1.5 h-1.5 rounded-full border border-white/70 bg-sky-400/50" />
                  </div>
                )}

                {cosmosPlacement?.active && (
                  <div
                    data-testid="cosmos-placement-hud"
                    data-ui-viewport-shield="true"
                    data-radial-ignore="true"
                    data-no-context-menu="true"
                    className="absolute bottom-3 left-1/2 -translate-x-1/2 z-[45] flex flex-wrap items-center gap-2 px-2.5 py-1.5 border border-[#06B6D4]/80 bg-[#07090E]/95 text-[#F8FAFC] text-[10px] font-mono tabular-nums shadow-lg max-w-[92vw]"
                  >
                    <span className="font-semibold text-[#06B6D4] whitespace-nowrap">
                      {cosmosPlacement.label}
                    </span>
                    <span className="text-[#94A3B8] whitespace-nowrap">
                      {cosmosPlacement.radiusMult.toFixed(2)}×R₀ · {cosmosPlacement.massScale.toFixed(2)}×M
                    </span>
                    <span className="whitespace-nowrap">
                      v={cosmosPlacement.speed.toFixed(2)}
                      <span className="text-[#94A3B8]">
                        /{cosmosPlacement.vCirc > 1e-3 ? cosmosPlacement.vCirc.toFixed(2) : '—'}
                      </span>
                    </span>
                    {cosmosPlacement.willImpact ? (
                      <span className="px-1 py-0.5 border border-[#F43F5E]/80 bg-rose-950/70 text-[#F43F5E] font-semibold whitespace-nowrap">
                        撞星预警
                      </span>
                    ) : cosmosPlacement.willEscape ? (
                      <span className="px-1 py-0.5 border border-[#F59E0B]/80 bg-amber-950/70 text-[#F59E0B] font-semibold whitespace-nowrap">
                        逃逸预警
                      </span>
                    ) : cosmosPlacement.snappedCircular ? (
                      <span className="px-1 py-0.5 border border-[#10B981]/80 bg-emerald-950/70 text-[#10B981] font-semibold whitespace-nowrap">
                        圆轨磁吸
                      </span>
                    ) : null}
                    <span className="text-slate-300 hidden sm:inline whitespace-nowrap">
                      {cosmosPlacement.phase === 'place'
                        ? '滚轮/边缘环调大小 · 点击进入拉速'
                        : `拖动拉箭定速 (${cosmosPlacement.parentName}) · 点击发射`}
                    </span>
                    <div className="flex items-center gap-1 ml-0.5">
                      {cosmosPlacement.phase === 'place' ? (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.confirmCosmosSnapshotPlacement()}
                          className="h-5 px-2 border border-[#06B6D4] bg-cyan-950/70 hover:bg-cyan-900/80 text-cyan-100 cursor-pointer whitespace-nowrap"
                        >
                          确定位置
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => engineRef.current?.commitCosmosSnapshotLaunch()}
                          className="h-5 px-2 border border-[#10B981] bg-emerald-950/70 hover:bg-emerald-900/80 text-emerald-100 cursor-pointer whitespace-nowrap"
                        >
                          立即发射
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => engineRef.current?.cancelCosmosSnapshotDrag()}
                        className="h-5 px-2 border border-[#1E293B] bg-[#0B0E17] hover:border-[#F43F5E] text-[#F43F5E] cursor-pointer whitespace-nowrap"
                      >
                        取消 ESC
                      </button>
                    </div>
                  </div>
                )}

                {phase === 'playing' &&
                  showHud &&
                  !directorPreviewing &&
                  (config.showGyroscopeHud ?? true) &&
                  !(showStudioProChrome && studioCtrl.studioPrefs.viewportHudCompact) && (
                    <div
                      style={
                        gyroHudOffset
                          ? { left: `${gyroHudOffset.x}px`, top: `${gyroHudOffset.y}px` }
                          : undefined
                      }
                      className={`absolute z-[24] pointer-events-none ${
                        gyroHudOffset
                          ? ''
                          : showSporeHud && rightTab && !isMobileUi
                            ? 'top-2 right-[405px]'
                            : showStudioProChrome && studioCtrl.studioPrefs.viewportPanes.length > 1
                              ? 'top-7 right-2.5'
                              : 'top-2 right-2'
                      }`}
                    >
                      <GyroscopeAttitudeIndicator
                        pitchDeg={telemetry.gyroPitchDeg}
                        rollDeg={telemetry.gyroRollDeg}
                        headingDeg={telemetry.gyroHeadingDeg}
                        isInverted={telemetry.gyroInverted}
                        pitchState={telemetry.gyroPitchState}
                        pitchLabel={telemetry.gyroPitchLabel}
                        orbitCameraUnlocked={Boolean(config.orbitCameraUnlocked)}
                        smartCameraEnabled={config.smartCameraEnabled ?? true}
                        pointerLocked={telemetry.pointerLocked}
                        styleId={config.gyroscopeStyle}
                        camForward={telemetry.gyroCamForward}
                        camUp={telemetry.gyroCamUp}
                        compact={isMobileUi}
                        iconOnlyMode={effectiveIconOnlyMode}
                        minimalMode={gyroMinimalMode}
                        onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
                        onToggleOrbitUnlock={() =>
                          handleUpdateConfig({
                            orbitCameraUnlocked: !configRef.current.orbitCameraUnlocked,
                          })
                        }
                        onToggleSmartCamera={() =>
                          handleUpdateConfig({
                            smartCameraEnabled: !(configRef.current.smartCameraEnabled ?? true),
                          })
                        }
                        onTogglePointerLock={
                          isMobileUi
                            ? undefined
                            : () => engineRef.current?.togglePointerLock()
                        }
                        onChangeStyle={(nextStyle) =>
                          handleUpdateConfig({ gyroscopeStyle: nextStyle, showGyroscopeHud: true })
                        }
                        onSnapAxis={(axis) => engineRef.current?.snapCameraToAxis(axis)}
                        onToggleMinimal={() => setGyroMinimalMode((v) => !v)}
                        onClose={() => handleUpdateConfig({ showGyroscopeHud: false })}
                        onPositionChange={(next) => setGyroHudOffset(next)}
                      />
                    </div>
                  )}

                  {showStudioProChrome && !directorOpen && phase === 'playing' && (
                    <StudioMultiViewportOverlays ctrl={studioCtrl} />
                  )}
              </div>
            ) : null}
            {showStudioProChrome && !directorOpen && (
              <StudioProViewportOverlays ctrl={studioCtrl} />
            )}
          </div>
        </div>

        {showDesktopWorkstationChrome && (
          <RightInspectorDock
            activeTab={rightTab}
            onSelectTab={selectRightTab}
            config={config}
            surveyBenchmarkCount={benchmarks.length}
            overlayMode={layoutPlan.overlayInspector}
            iconOnlyMode={iconOnlyMode}
            legendNode={legendElement}
          >
            {renderActiveInspectorContent()}
          </RightInspectorDock>
        )}

        {showObservatoryChrome && <ObservatoryCornerReticles />}

        {showObservatoryChrome && (
          <ObservatoryRightDrawer
            activeTab={rightTab}
            uiLayoutMode={uiLayoutMode}
            onSelectTab={selectRightTab}
            onClose={() => setRightTab(null)}
            onChangeUiLayoutMode={handleChangeUiLayoutMode}
          >
            {renderActiveInspectorContent()}
          </ObservatoryRightDrawer>
        )}

        {showStudioProChrome && (
          <StudioProRightDock
            ctrl={studioCtrl}
            legendNode={legendElement}
            inspectorContent={renderActiveInspectorContent()}
            cosmosGravityContent={renderGravityInspector()}
          />
        )}
      </div>

      {showObservatoryChrome && (
        <ObservatoryBottomVernier
          telemetry={telemetry}
          locomotionMode={config.locomotionMode}
          uiLayoutMode={uiLayoutMode}
          onFocusCamera={() => engineRef.current?.focusCameraAtPointer()}
          onOpenSeedModal={() => setSeedModalOpen(true)}
          onToggleDirector={() => setDirectorOpen((v) => !v)}
          onCycleLayout={() => handleChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode])}
          onToggleMaps={() => setMapsOpen((v) => !v)}
        />
      )}

      {showDesktopWorkstationChrome && (
        <BottomParameterBench
          telemetry={telemetry}
          config={config}
          activeTool={activeTool}
          studioOpen={studioOpen}
          dockOpen={dockOpen}
          iconOnlyMode={iconOnlyMode}
          buttonDisplayMode={effectiveButtonDisplayMode}
          onToggleDock={() => setDockOpen((v) => !v)}
          onToggleStudio={() => selectRightTab('studio')}
          onToggleSystem={() => selectRightTab('system')}
          onUpdateConfig={handleUpdateConfig}
          onClearWater={handleClearWater}
          onResetPlanet={handleResetPlanet}
        />
      )}

      {showStudioProChrome && <StudioProBottomTimeline ctrl={studioCtrl} />}

      {showMobileWorkstationChrome && !isMobileLandscape && (
        <>
          <MobileCompactBottomDock
            config={config}
            tools={allTools}
            activeTool={activeTool}
            rightTab={rightTab}
            uiLayoutMode={uiLayoutMode}
            activeSheet={mobileSheet}
            iconOnlyMode={effectiveIconOnlyMode}
            widgetRackOpen={mobileWidgetRackOpen}
            onToggleWidgetRack={() => setMobileWidgetRackOpen((v) => !v)}
            onChangeActiveSheet={setMobileSheet}
            onSelectRightTab={setRightTab}
            onSelectTool={handleSelectTool}
            onUpdateConfig={handleUpdateConfig}
            onChangeUiLayoutMode={handleChangeUiLayoutMode}
          />
          <MobileWorkspaceSheets
            telemetry={telemetry}
            config={config}
            tools={allTools}
            activeTool={activeTool}
            benchmarks={benchmarks}
            rightTab={rightTab}
            touchEnabled={touchEnabled}
            uiLayoutMode={uiLayoutMode}
            iconOnlyMode={effectiveIconOnlyMode}
            studioOpen={studioOpen}
            mapsOpen={mapsOpen}
            directorOpen={directorOpen}
            directorPreviewing={directorPreviewing}
            kidSafeGuard={companionProgress.kidSafeGuard}
            newTabUrl={newTabUrl}
            activeSheet={mobileSheet}
            onChangeActiveSheet={setMobileSheet}
            onSelectRightTab={setRightTab}
            onSelectTool={handleSelectTool}
            onUpdateConfig={handleUpdateConfig}
            onChangeLocomotionMode={handleChangeLocomotionMode}
            onVirtualOrthoChange={(x, y, z) =>
              engineRef.current?.setVirtualOrtho(x, y, z)
            }
            onChangeUiLayoutMode={handleChangeUiLayoutMode}
            onToggleIconOnlyMode={handleToggleIconOnlyMode}
            onToggleDirector={() => setDirectorOpen((v) => !v)}
            onQuickScreenshot={() => void handleQuickScreenshot()}
            onPrepareNewTab={handlePrepareNewTab}
            onOpenSeedModal={() => setSeedModalOpen(true)}
            onToggleMaps={() => setMapsOpen((v) => !v)}
            onToggleTouch={handleToggleTouch}
            onUndo={handleUndo}
            onRedo={handleRedo}
            onClearWater={handleClearWater}
            onResetPlanet={handleResetPlanet}
            onPause={() => setPhase('paused')}
            onReselectLanding={() => engineRef.current?.reselectLandingSite()}
            onFocusCamera={() => engineRef.current?.focusCameraAtPointer()}
            onStopDirectorPreview={handleStopDirectorPreview}
            fullscreenMode={browserAdapt.fullscreenMode}
            onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
            onOpenShare={() => setShareModalOpen(true)}
            onOpenBrowserSettings={() => selectRightTab('system')}
            legendNode={legendElement}
            inspectorContent={renderActiveInspectorContent()}
          />
        </>
      )}

      {showSporeHud && (
        <SporeHudOverlay
          engine={engineRef.current}
          telemetry={telemetry}
          config={config}
          tools={allTools}
          activeTool={activeTool}
          benchmarks={benchmarks}
          rightTab={rightTab}
          touchEnabled={touchEnabled}
          isMobileMode={isMobileUi}
          isLandscape={isMobileLandscape}
          leftPaneWidthPx={effectiveMobileLeftPaneWidthPx}
          iconOnlyMode={effectiveIconOnlyMode}
          widgetRackOpen={mobileWidgetRackOpen}
          onToggleWidgetRack={() => setMobileWidgetRackOpen((v) => !v)}
          onToggleIconOnlyMode={handleToggleIconOnlyMode}
          onSelectRightTab={selectRightTab}
          onCloseRightTab={() => setRightTab(null)}
          onSelectTool={handleSelectTool}
          onUpdateConfig={handleUpdateConfig}
          onChangeLocomotionMode={handleChangeLocomotionMode}
          onChangeUiLayoutMode={handleChangeUiLayoutMode}
          onToggleMaps={() => setMapsOpen((v) => !v)}
          onToggleDirector={() => setDirectorOpen((v) => !v)}
          onQuickScreenshot={() => void handleQuickScreenshot()}
          onOpenSeedModal={() => setSeedModalOpen(true)}
          onToggleTouch={handleToggleTouch}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onClearWater={handleClearWater}
          onResetPlanet={handleResetPlanet}
          onPause={() => setPhase('paused')}
          onVirtualOrthoChange={(x, y, z) =>
            engineRef.current?.setVirtualOrtho(x, y, z)
          }
          onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
          onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
          fullscreenMode={browserAdapt.fullscreenMode}
          onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
          onOpenShare={() => setShareModalOpen(true)}
          onOpenBrowserSettings={() => selectRightTab('system')}
          newTabUrl={newTabUrl}
          kidSafeGuard={companionProgress.kidSafeGuard}
          legendNode={legendElement}
          inspectorContent={renderActiveInspectorContent()}
        />
      )}

      {initError && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-6 bg-[#050810]/95">
          <div className="max-w-md rounded-sm border border-rose-500/40 bg-slate-900 p-6 text-center">
            <h2 className="font-display text-lg font-semibold text-white mb-2">
              3D 渲染环境不可用
            </h2>
            <p className="text-sm text-slate-300">{initError}</p>
          </div>
        </div>
      )}

      {phase === 'title' && !genProgress?.active && (
        <TitleOverlay
          saves={saves}
          initialSeedConfig={launchParams.seedConfig}
          isGenerating={Boolean(genProgress?.active)}
          config={config}
          browserCaps={browserAdapt.capabilities}
          browserZoomScale={browserAdapt.browserZoomScale}
          manualUiZoomScale={browserAdapt.manualUiZoomScale}
          uiZoomDisplayScale={browserAdapt.uiZoomDisplayScale}
          backendInfo={telemetry.backendInfo}
          uiLayoutMode={uiLayoutMode}
          locomotionMode={config.locomotionMode}
          gravityScale={config.gravityScale}
          playerScale={config.playerScale}
          qualityTier={config.renderQuality.preset}
          iconOnlyMode={effectiveIconOnlyMode}
          fullscreenMode={browserAdapt.fullscreenMode}
          zenViewport={browserAdapt.zenViewport}
          onToggleIconOnlyMode={handleToggleIconOnlyMode}
          onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
          onToggleZenViewport={() => void browserAdapt.toggleZenViewport()}
          onSetManualUiZoomScale={browserAdapt.setManualUiZoomScale}
          onResetUiZoom={browserAdapt.resetUiZoom}
          onOpenShare={() => setShareModalOpen(true)}
          onUpdateConfig={handleUpdateConfig}
          renderSystemSettings={(onBack, fusedBridge) =>
            renderSystemSettingsContent(onBack, fusedBridge)
          }
          onGenerateAndEnter={(cfg, openComp) => void handleGenerateWithSeed(cfg, openComp)}
          onLoadSaveSlot={(id) => void handleLoadSlot(id)}
          onDeleteSaveSlot={(id) => void handleDeleteSlot(id)}
          onChangeUiLayoutMode={handleChangeUiLayoutMode}
          onChangeLocomotionMode={handleChangeLocomotionMode}
          onChangeGravityScale={(v) => handleUpdateConfig({ gravityScale: v })}
          onChangePlayerScale={(v) => handleUpdateConfig({ playerScale: v })}
          onChangeQualityTier={(preset) =>
            handleUpdateConfig({
              renderQuality: buildRenderQualityConfig(
                preset,
                telemetry.backendInfo.isSoftwareRenderer,
              ),
            })
          }
        />
      )}

      {phase === 'playing' &&
        touchEnabled &&
        (config.touchOverlayConfig?.showVirtualPad ?? true) &&
        !browserAdapt.zenViewport && (
        <TouchControlsOverlay
          cameraMode={config.cameraMode}
          locomotionMode={config.locomotionMode}
          touchOverlayConfig={config.touchOverlayConfig}
          uiLayoutMode={uiLayoutMode}
          isCompactMobile={isMobileUi}
          isLandscapeLayout={isMobileLandscape}
          leftInsetPx={
            isMobileLandscape
              ? effectiveMobileLeftPaneWidthPx
              : showDesktopWorkstationChrome && leftDockOpen
                ? paletteExpanded && !layoutPlan.collapseLeftDockToCompact
                  ? clampLeftPaletteWidth(leftPaletteWidthPx, viewportSize.width)
                  : LEFT_PALETTE_MIN_W
                : showStudioProChrome && studioCtrl.studioPrefs.leftRailOpen
                  ? studioCtrl.studioPrefs.workspacePreset === 'cosmos'
                    ? viewportSize.width < 640
                      ? Math.round(viewportSize.width * 0.46)
                      : 264
                    : isMobileUi
                      ? 48
                      : 216
                  : 0
          }
          iconOnlyMode={effectiveIconOnlyMode}
          touchActionMode={touchActionMode}
          dockOpen={dockOpen}
          orbitCameraUnlocked={Boolean(config.orbitCameraUnlocked)}
          detailJoystickSensitivity={config.detailJoystickSensitivity ?? 1.0}
          onChangeDetailJoystickSensitivity={(sens) =>
            handleUpdateConfig({ detailJoystickSensitivity: sens })
          }
          onChangeTouchActionMode={setTouchActionMode}
          onJoystickMove={(x, y) =>
            engineRef.current?.setVirtualJoystick(x, y)
          }
          onLookDelta={(dx, dy) => engineRef.current?.nudgeCameraLook(dx, dy)}
          onVerticalChange={(up, down) =>
            engineRef.current?.setVirtualVertical(up, down)
          }
          onOrthoMove={(x, y, z) => engineRef.current?.setVirtualOrtho(x, y, z)}
          onJump={() => engineRef.current?.triggerVirtualJump()}
          onZoomDelta={(delta) => engineRef.current?.nudgeCameraZoom(delta)}
          onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
          onToggleOrbitUnlock={() =>
            handleUpdateConfig({
              orbitCameraUnlocked: !configRef.current.orbitCameraUnlocked,
            })
          }
          onCycleLocomotion={() =>
            handleChangeLocomotionMode(
              NEXT_LOCOMOTION_MODE[configRef.current.locomotionMode],
            )
          }
        />
      )}

      {phase === 'playing' && directorOpen && engineRef.current && (
        <DirectorCinemaStudio
          engine={engineRef.current}
          project={directorProject}
          hardwareCaps={engineRef.current.getDirectorHardwareCaps()}
          simPaused={config.simPaused}
          onSetSimPaused={(paused) => handleUpdateConfig({ simPaused: paused })}
          onUpdateProject={(updater) => setDirectorProject((prev) => updater(prev))}
          onReplaceProject={(next) => setDirectorProject(next)}
          onProgramRectChange={setDirectorProgramRect}
          onClose={() => {
            setDirectorOpen(false);
            setDirectorProgramRect(null);
          }}
        />
      )}

      {shotToast && (
        <div className="fixed top-10 right-14 z-[60] pointer-events-none px-3 py-1.5 rounded-xs border border-emerald-500/60 bg-[#080c15] text-xs text-emerald-200 font-mono-tabular shadow-xl">
          {shotToast}
        </div>
      )}

      {browserAdapt.nativeContextArmed && !browserAdapt.nativeMenuPanel && (
        <div
          data-testid="native-context-armed-chip"
          className="fixed top-10 left-1/2 -translate-x-1/2 z-[60] px-2.5 py-1 rounded-xs border border-amber-400/75 bg-[#0a0f1d]/95 text-[11px] text-amber-100 shadow-xl flex items-center gap-2 select-none"
        >
          <span>原生右键/长按已放行</span>
          <button
            type="button"
            onClick={browserAdapt.cancelNativeContextArm}
            className="px-1.5 py-0.5 rounded-xs border border-amber-500/50 bg-amber-950/60 hover:bg-amber-900/70 text-[10px] text-amber-200 cursor-pointer"
          >
            取消
          </button>
        </div>
      )}

      {phase === 'playing' && mapsOpen && engineRef.current && (
        <MapsModal
          planet={engineRef.current.planet}
          fluid={engineRef.current.fluid}
          telemetry={telemetry}
          config={config}
          datum={surveyDatum}
          benchmarks={benchmarks}
          transect={transectReport}
          onTeleport={(latDeg, lonDeg) => {
            engineRef.current?.teleportToLatLon(latDeg, lonDeg);
            setMapsOpen(false);
          }}
          onClose={() => setMapsOpen(false)}
        />
      )}

      {phase === 'paused' && (
        <PauseModal
          telemetry={telemetry}
          gravityScale={config.gravityScale}
          config={config}
          newTabUrl={newTabUrl}
          fullscreenMode={browserAdapt.fullscreenMode}
          onUpdateConfig={handleUpdateConfig}
          onStepOnce={() => engineRef.current?.stepSimulationOnce()}
          onPrepareNewTab={handlePrepareNewTab}
          onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
          onOpenShare={() => setShareModalOpen(true)}
          onResume={() => setPhase('playing')}
          onQuickSave={handleQuickSave}
          onOpenSeedModal={() => setSeedModalOpen(true)}
          onResetPlanet={handleResetPlanet}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {phase === 'playing' && browserAdapt.zenViewport && (
        <button
          type="button"
          data-testid="exit-zen-fullscreen-btn"
          onClick={() => void browserAdapt.toggleZenViewport()}
          className="fixed bottom-4 right-4 z-40 h-9 px-3 rounded-xs border border-emerald-400/80 bg-[#080c15]/90 backdrop-blur-md text-xs font-medium text-emerald-100 hover:bg-emerald-950/80 shadow-xl flex items-center gap-1.5 cursor-pointer"
        >
          <Minimize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span>退出纯享全屏</span>
        </button>
      )}

      <SmartShareModal
        open={shareModalOpen}
        seedConfig={currentSeedConfig}
        waterParticles={telemetry.waterParticles}
        capabilities={browserAdapt.capabilities}
        onPrepareNewTab={handlePrepareNewTab}
        onNotify={notifyPrecisionToast}
        onClose={() => setShareModalOpen(false)}
      />

      {showStudioProChrome && <StudioProDialogs ctrl={studioCtrl} />}

      <CustomContextMenu
        position={browserAdapt.contextMenu}
        telemetry={telemetry}
        simPaused={config.simPaused}
        fullscreenMode={browserAdapt.fullscreenMode}
        iconOnlyMode={effectiveIconOnlyMode}
        fluidRadialDrag={browserAdapt.adaptConfig.fluidRadialDrag}
        onFocusHere={() => engineRef.current?.focusCameraAtPointer()}
        onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
        onNextCameraMode={() =>
          handleUpdateConfig({ cameraMode: NEXT_CAMERA[configRef.current.cameraMode] })
        }
        onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
        onOpenRadialMenu={(group, x, y) => browserAdapt.openRadialMenu(group, x, y, 'menu')}
        onToggleUiLayout={() => handleChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode])}
        onShowNativeBrowserMenu={(x, y) => browserAdapt.openNativeBrowserMenuPanel(x, y)}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onToggleSimPause={() =>
          handleUpdateConfig({ simPaused: !configRef.current.simPaused })
        }
        onQuickScreenshot={() => void handleQuickScreenshot()}
        onOpenSmartShare={() => setShareModalOpen(true)}
        onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
        onToggleIconOnly={handleToggleIconOnlyMode}
        onToggleFluidRadialDrag={() => {
          const current = resolveBrowserAdaptConfig(configRef.current.browserAdapt);
          const nextVal = !current.fluidRadialDrag;
          handleUpdateConfig({ browserAdapt: { ...current, fluidRadialDrag: nextVal } });
          notifyPrecisionToast(
            nextVal
              ? '已开启流畅模式径向菜单：从按钮直接拉出并松手即可触发'
              : '已切换为经典长按/右键圆环模式',
          );
        }}
        onOpenBrowserSettings={() => {
          if (phaseRef.current !== 'playing') {
            setPhase('playing');
            document.body.dataset.state = 'playing';
            engineRef.current?.setPhase('playing');
          }
          setRightTab('system');
        }}
        onClose={browserAdapt.closeContextMenu}
      />

      <NativeBrowserMenuPanel
        position={browserAdapt.nativeMenuPanel}
        capabilities={browserAdapt.capabilities}
        onNotify={notifyPrecisionToast}
        onClose={() => {
          browserAdapt.closeNativeMenuPanel();
          browserAdapt.cancelNativeContextArm();
        }}
      />

      <RadialMarkingMenu
        state={browserAdapt.radialMenu}
        cameraMode={config.cameraMode}
        locomotionMode={config.locomotionMode}
        terrainOverlay={config.terrainOverlay}
        activeToolId={activeTool.id}
        simPaused={config.simPaused}
        isFullscreen={browserAdapt.fullscreenMode !== 'off'}
        zenViewport={browserAdapt.zenViewport}
        iconOnlyMode={effectiveIconOnlyMode}
        buttonDisplayMode={effectiveButtonDisplayMode}
        uiLayoutMode={uiLayoutMode}
        iconStyle={iconStyle}
        fluidRadialDrag={browserAdapt.adaptConfig.fluidRadialDrag}
        radialMenuMode={browserAdapt.adaptConfig.radialMenuMode}
        radialLayerCount={browserAdapt.adaptConfig.radialLayerCount}
        radialLayerSlotCounts={browserAdapt.adaptConfig.radialLayerSlotCounts}
        touchEnabled={touchEnabled}
        muted={config.muted}
        leftDockOpen={leftDockOpen}
        bottomDockOpen={dockOpen}
        activeRightTab={rightTab}
        showCoordGrid={config.showCoordGrid}
        showGravityVectors={config.showGravityVectors}
        wireframe={config.wireframe}
        cutawayActive={Boolean(telemetry.interiorCutawayEnabled)}
        orbitUnlocked={Boolean(config.orbitCameraUnlocked)}
        pointerLocked={telemetry.pointerLocked}
        mapsOpen={mapsOpen}
        directorOpen={directorOpen}
        seedModalOpen={seedModalOpen}
        architectureOpen={architectureOpen}
        debugInspectorOpen={debugInspectorOpen}
        qualityPreset={config.renderQuality.preset}
        customTools={customTools}
        terrainRenderMode={config.terrainRenderMode}
        smoothMeshAlgorithm={config.smoothMeshAlgorithm}
        blockyRenderAlgorithm={config.blockyRenderAlgorithm}
        fluidRenderStyle={config.fluidRenderStyle}
        onSelectCameraMode={(mode) => handleUpdateConfig({ cameraMode: mode })}
        onSelectLocomotionMode={handleChangeLocomotionMode}
        onSelectTerrainOverlay={(mode) => handleUpdateConfig({ terrainOverlay: mode })}
        onSelectToolId={handleSelectToolById}
        onSelectRightTab={(tab) => {
          if (tab !== null && phaseRef.current === 'paused') {
            setPhase('playing');
          }
          setRightTab(tab);
          handleUpdateConfig({ debugProbeEnabled: tab === 'debug' });
        }}
        onOpenSeedModal={() => setSeedModalOpen(true)}
        onToggleMaps={() => setMapsOpen((v) => !v)}
        onToggleDirector={() => setDirectorOpen((v) => !v)}
        onOpenSemanticMesh={() => toggleSemanticMesh()}
        onToggleArchitecture={() => setArchitectureOpen((v) => !v)}
        onOpenPauseModal={() => setPhase('paused')}
        onOpenDebugInspector={() => {
          setDebugPickModeActive(true);
          setDebugInspectorOpen(true);
        }}
        onReturnTitle={handleReturnTitle}
        onChangeUiLayoutMode={handleChangeUiLayoutMode}
        onCycleUiLayoutMode={() =>
          handleChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode])
        }
        onChangeButtonDisplayMode={handleChangeButtonDisplayMode}
        onCycleButtonDisplayMode={() =>
          handleChangeButtonDisplayMode(
            nextUiButtonDisplayMode(effectiveButtonDisplayMode),
          )
        }
        onChangeIconStyle={handleChangeIconStyle}
        onCycleIconStyle={() => {
          const idx = UI_ICON_STYLES.findIndex((s) => s.id === iconStyle);
          const next =
            UI_ICON_STYLES[(idx + 1) % UI_ICON_STYLES.length] ??
            UI_ICON_STYLES[0];
          handleChangeIconStyle(next.id);
        }}
        onQuickSave={() => {
          void handleQuickSave();
          notifyPrecisionToast('已快速保存当前星球状态');
        }}
        onQuickScreenshot={() => void handleQuickScreenshot()}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onStepOnce={() => engineRef.current?.stepSimulationOnce()}
        onClearWater={handleClearWater}
        onResetPlanet={() => void handleResetPlanet()}
        onFocusCamera={() => engineRef.current?.focusCameraAtPointer()}
        onTogglePointerLock={() => engineRef.current?.togglePointerLock()}
        onToggleCutaway={() => engineRef.current?.togglePlanetInteriorCutaway()}
        onToggleCoordGrid={() =>
          handleUpdateConfig({ showCoordGrid: !configRef.current.showCoordGrid })
        }
        onToggleWireframe={() =>
          handleUpdateConfig({ wireframe: !configRef.current.wireframe })
        }
        onToggleGravityVectors={() =>
          handleUpdateConfig({
            showGravityVectors: !configRef.current.showGravityVectors,
          })
        }
        onToggleMuted={() =>
          handleUpdateConfig({ muted: !configRef.current.muted })
        }
        onToggleTouch={handleToggleTouch}
        onToggleLeftDock={() => setLeftDockOpen((v) => !v)}
        onToggleBottomDock={() => setDockOpen((v) => !v)}
        onToggleZenViewport={() => void browserAdapt.toggleZenViewport()}
        onLevelHorizon={() => engineRef.current?.levelCameraHorizon()}
        onToggleOrbitUnlock={() =>
          handleUpdateConfig({
            orbitCameraUnlocked: !configRef.current.orbitCameraUnlocked,
          })
        }
        onOpenSmartShare={() => setShareModalOpen(true)}
        onToggleFullscreen={() => void browserAdapt.toggleFullscreen()}
        onToggleSimPause={() =>
          handleUpdateConfig({ simPaused: !configRef.current.simPaused })
        }
        onShowNativeBrowserMenu={(x, y) =>
          browserAdapt.openNativeBrowserMenuPanel(x, y)
        }
        onToggleFluidRadialDrag={() => {
          const current = resolveBrowserAdaptConfig(
            configRef.current.browserAdapt,
          );
          const nextVal = !current.fluidRadialDrag;
          handleUpdateConfig({
            browserAdapt: { ...current, fluidRadialDrag: nextVal },
          });
          notifyPrecisionToast(
            nextVal
              ? '已开启流畅模式径向菜单：从按钮直接拉出并松手即可触发'
              : '已切换为经典长按/右键圆环模式',
          );
        }}
        onChangeRadialMenuMode={(mode) => {
          const current = resolveBrowserAdaptConfig(
            configRef.current.browserAdapt,
          );
          const nextCfg = resolveBrowserAdaptConfig({
            ...current,
            radialMenuMode: mode,
          });
          handleUpdateConfig({ browserAdapt: nextCfg });
          notifyPrecisionToast(
            mode === 'fisheye_cluster'
              ? '环形菜单模式 2：无缝六边形蜂窝纯图标 + 独立六边放大框（仅显示临近一圈，互不重叠）'
              : '环形菜单模式 1：经典多层扇环分层模式',
          );
        }}
        onUpdateRadialLayoutConfig={(layerCount, slotCounts) => {
          const current = resolveBrowserAdaptConfig(
            configRef.current.browserAdapt,
          );
          const nextCfg = resolveBrowserAdaptConfig({
            ...current,
            radialLayerCount: layerCount,
            radialLayerSlotCounts: slotCounts,
          });
          handleUpdateConfig({ browserAdapt: nextCfg });
          notifyPrecisionToast(
            `环形菜单布局：${nextCfg.radialLayerCount} 层 (${nextCfg.radialLayerSlotCounts.slice(0, nextCfg.radialLayerCount).join('/')}格)`,
          );
        }}
        onCycleSmoothMeshAlgorithm={() => {
          const next = getNextSmoothMeshAlgorithm(
            configRef.current.smoothMeshAlgorithm,
          );
          handleUpdateConfig({
            terrainRenderMode: 'smooth',
            smoothMeshAlgorithm: next,
          });
          const meta = getSmoothMeshMeta(next);
          notifyPrecisionToast(`平滑等值面算法：${meta.label}`);
        }}
        onSelectSmoothMeshAlgorithm={(algo) => {
          handleUpdateConfig({
            terrainRenderMode: 'smooth',
            smoothMeshAlgorithm: algo,
          });
          const meta = getSmoothMeshMeta(algo);
          notifyPrecisionToast(`平滑等值面算法：${meta.label}`);
        }}
        onCycleBlockyRenderAlgorithm={() => {
          const next = getNextBlockyRenderAlgorithm(
            configRef.current.blockyRenderAlgorithm,
          );
          handleUpdateConfig({
            terrainRenderMode: 'blocky',
            blockyRenderAlgorithm: next,
          });
          const meta = getBlockyRenderMeta(next);
          notifyPrecisionToast(`方块渲染算法：${meta.label}`);
        }}
        onSelectBlockyRenderAlgorithm={(algo) => {
          handleUpdateConfig({
            terrainRenderMode: 'blocky',
            blockyRenderAlgorithm: algo,
          });
          const meta = getBlockyRenderMeta(algo);
          notifyPrecisionToast(`方块渲染算法：${meta.label}`);
        }}
        onSelectFluidRenderStyle={(style) => {
          handleUpdateConfig({ fluidRenderStyle: style });
          const meta = getFluidRenderMeta(style);
          notifyPrecisionToast(`流体渲染模式：${meta.label}`);
        }}
        onSelectQualityPreset={(preset) => {
          handleUpdateConfig({
            renderQuality: buildRenderQualityConfig(
              preset,
              telemetry.backendInfo.isSoftwareRenderer,
            ),
          });
          notifyPrecisionToast(`画质档位：${preset}`);
        }}
        onSwitchGroup={browserAdapt.switchRadialGroup}
        onRegisterGestureCallbacks={browserAdapt.registerRadialGestureCallbacks}
        onRegisterGamepadConfirm={handleRegisterRadialGamepadConfirm}
        onReleaseGesturePin={browserAdapt.releaseRadialGesturePin}
        onSetRadialLocked={browserAdapt.setRadialMenuLocked}
        onClose={browserAdapt.closeRadialMenu}
      />

      {seedModalOpen && (
        <WorldSeedModal
          currentSeedConfig={currentSeedConfig}
          geodynamicSummary={telemetry.geodynamicSummary}
          saves={saves}
          autoSaveEnabled={autoSaveEnabled}
          onToggleAutoSave={setAutoSaveEnabled}
          onGenerateWithSeed={(cfg) => void handleGenerateWithSeed(cfg)}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setSeedModalOpen(false)}
        />
      )}

      {phase === 'playing' && architectureOpen && inGameArchSnapshot && (
        <ArchitectureObservatoryModal
          open={architectureOpen}
          snapshot={inGameArchSnapshot}
          appearanceMode="dark"
          onToggleSubsystem={(id: SimulationSubsystemId) => {
            const resolved = resolveSimSubsystems(configRef.current.simSubsystems);
            handleUpdateConfig({
              simSubsystems: { ...resolved, [id]: !resolved[id] },
            });
          }}
          onToggleSimPause={() =>
            handleUpdateConfig({ simPaused: !configRef.current.simPaused })
          }
          onClose={() => setArchitectureOpen(false)}
        />
      )}

      {phase === 'playing' && scienceTimelineOpen && (
        <SystemScienceTimeline
          open={scienceTimelineOpen}
          snapshot={scienceSnapshot}
          onRefreshSnapshot={() => {
            const next = engineRef.current?.getSystemScienceSnapshot();
            if (next) setScienceSnapshot(next);
          }}
          onClearLedger={() => {
            engineRef.current?.clearSystemScience();
            setScienceSnapshot(
              engineRef.current?.getSystemScienceSnapshot() ??
                createEmptySystemScienceSnapshot(),
            );
          }}
          onClose={() => setScienceTimelineOpen(false)}
        />
      )}

      <GenerationProgressOverlay
        progress={genProgress}
        onCancel={handleCancelGeneration}
      />

      {phase === 'playing' && (
        <PointerIndicatorOverlay
          prefs={pointerPrefs}
          activeTool={activeTool}
          config={config}
          telemetry={telemetry}
          selectedUiKey={selectedDebugTarget?.selectorKey ?? null}
          pickModeActive={
            pointerPrefs.presetId === 'debug_inspector' ||
            (debugInspectorOpen && debugPickModeActive)
          }
          nativeMenuActive={
            Boolean(browserAdapt.nativeMenuPanel) || Boolean(browserAdapt.nativeContextArmed)
          }
        />
      )}

      <PointerDebugInspector
        open={debugInspectorOpen}
        pickModeActive={debugPickModeActive}
        selectedTarget={selectedDebugTarget}
        overrides={uiOverrides}
        config={config}
        telemetry={telemetry}
        onTogglePickMode={() => setDebugPickModeActive((v) => !v)}
        onSelectTargetByKey={(selectorKey) => {
          try {
            const el = document.querySelector<HTMLElement>(selectorKey);
            if (el) {
              setSelectedDebugTarget(deriveUiDebugTargetInfo(el));
            }
          } catch {
            // ignore invalid selector
          }
        }}
        onUpdateOverride={handleUpdateUiOverride}
        onResetOverride={handleResetUiOverride}
        onClearAllOverrides={handleClearAllUiOverrides}
        onUpdateConfig={handleUpdateConfig}
        onDebugRebuildWebGpu={() => {
          engineRef.current?.debugRebuildSceneAndShaders();
          notifyPrecisionToast('已重建 WebGPU 着色器管线与体素区块网格');
        }}
        onStepOnce={() => engineRef.current?.stepSimulationOnce()}
        onToggleCutaway={() => engineRef.current?.togglePlanetInteriorCutaway()}
        onOpenFullDebugTab={() => {
          setRightTab('debug');
          handleUpdateConfig({ debugProbeEnabled: true });
        }}
        onClose={() => setDebugInspectorOpen(false)}
      />

      <SemanticMeshOverlay
        tools={allTools}
        onSelectToolById={(toolId) => {
          const found = allTools.find((t) => t.id === toolId);
          if (found) handleSelectTool(found);
        }}
        onExecuteCommand={(cmdId) => studioCtrl.executeCommand(cmdId)}
      />

      {maximizedArea && (
        <div
          data-testid="area-maximize-bar"
          data-area-max-chrome="true"
          data-ui-viewport-shield="true"
          className="fixed top-2 right-2 z-[72] flex items-center gap-2 px-2.5 py-1 rounded-xs border border-sky-400/75 bg-[#070b14]/95 text-[11px] font-mono-tabular text-sky-100 shadow-xl backdrop-blur-sm select-none"
        >
          <span className="w-1.5 h-1.5 rounded-full bg-sky-400 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">
            全屏模块：<strong className="text-white font-semibold">{maximizedArea.label}</strong>
          </span>
          <span className="hidden sm:inline text-slate-400 whitespace-nowrap">
            Ctrl+空格 还原
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-btn-raw="true"
            data-testid="area-maximize-restore-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              restoreMaximizedArea();
            }}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-xs border border-sky-400/60 bg-sky-500/20 hover:bg-sky-500/35 text-sky-100 text-[10px] font-semibold cursor-pointer transition-colors whitespace-nowrap shrink-0"
          >
            <Minimize2 className="w-3 h-3" />
            <span>还原</span>
          </button>
        </div>
      )}

      {gamepadNav.uiFocusActive && (
        <div
          data-testid="gamepad-ui-focus-banner"
          className="fixed bottom-3 left-1/2 -translate-x-1/2 z-[70] pointer-events-none px-3 py-1 rounded-xs border border-amber-400/80 bg-[#080d18]/95 text-[11px] font-mono-tabular text-amber-200 shadow-lg whitespace-nowrap"
        >
          手柄 UI 焦点：{gamepadNav.focusedLabel || '已激活'} · [十字键/摇杆]选 · [LB/RB]切 · [A]确认 · [B]返回 · [LT/Select/LB+RB]轮盘 · [RS]退出
        </div>
      )}
    </main>
  );
}
