import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEscapeVelocity,
  computeGravityMagnitude,
  computeGravityVector,
  DEFAULT_PLANET_RADIUS,
  EARTH_SURFACE_GRAVITY,
  parallelTransportTangentFrame,
} from './gravity';
import {
  computeCircularSpeed,
  computeRocheLimits,
  GravitySandboxEngine,
  transformLockedFrameToWorld,
  transformWorldToLockedFrame,
} from './gravitySandbox';
import {
  classifyConservationStatus,
  exportEntropyTimelineAsCsv,
  exportLedgerAsJsonl,
  ScienceEventCode,
  SystemScienceHub,
} from './systemScience';
import {
  CrossScaleCoupler,
  REF_ATMOS_MASS_KG,
  WATER_LATENT_HEAT_J_PER_KG,
} from './crossScaleCoupler';
import {
  computeMacroShellBlend,
  computeSmartLodWithHysteresis,
  computeUniformSsePixelSize,
  DEFAULT_PRECISION_LOD_SETTINGS,
  FrameBudgetMeshingTracker,
  getLodHeatmapRgb,
  resolveSseTargetPx,
  sanitizePrecisionLodSettings,
  scoreChunkWorkPriority,
  shouldChunkCastShadow,
} from './asyncChunkMesher';
import {
  clampLeftPaletteWidth,
  clampMobileLeftPaneWidth,
  computeCompactAutoCols,
  computeResponsiveWorkspaceLayout,
  computeSquareStageSize,
  LEFT_PALETTE_DEFAULT_W,
  LEFT_PALETTE_MIN_W,
  MOBILE_LEFT_PANE_DEFAULT_MAX_W,
} from './viewportLayout';
import {
  computeTileFitZoom,
  computeTileViewportMaxHeight,
  resolveTileViewportFit,
  resolveViewportFitTier,
} from './viewportTileFit';
import {
  decodeSeedCode,
  DEFAULT_SEED_CONFIG,
  encodeSeedCode,
  MaterialId,
  PLANET_PRESETS,
  PLANET_PREVIEW_ALGORITHMS,
  PLANET_SEED_PARAM_LIMITS,
  VoxelPlanet,
} from './voxelPlanet';
import {
  classifyTectonicRegime,
  GeodynamicPlanetaryField,
} from './geodynamicPlanetogenesis';
import {
  computeCrossEpochComparison,
  createInitialLifecycleState,
  evaluateExplorerEnvironment,
  PLANETARY_EPOCHS,
  PLANETARY_FATE_META,
  stepPlanetaryLifecycle,
} from './planetaryLifecycle';
import {
  deriveSeedConfigFromGalaxyBody,
  evaluateStellarAstrophysics,
  FRACTAL_BODY_ASTROPHYSICS,
} from './stellarAstrophysics';
import {
  CircularVoxelHistoryBuffer,
  VoxelHistoryEntry,
} from './voxelHistory';
import { FluidSim, MAX_FLUID_PARTICLES } from './fluidSim';
import {
  clampDetailJoystickSensitivity,
  clampGyroHudOffset,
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
  evaluateLandingDescentPose,
  formatPlayerScaleLabel,
  getCardinalAxisViewBasis,
  getNextGyroscopeStyle,
  GYROSCOPE_STYLE_OPTIONS,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
  resolveGyroscopeStyle,
  resolveScaledSurfaceContact,
  resolveSphericalCoreUp,
  stabilizeRadialAnchor,
  stepFreeFlightBasis,
  stepSphericalTrackballBasis,
  transportCameraForwardOnSphere,
} from './cameraMath';
import {
  BUILTIN_TOOLS,
  createCustomToolTemplate,
  filterToolsByCategoryTags,
  getToolCategoryTags,
  resolveToolDefinition,
  TOOL_BEHAVIOR_PRESETS,
  TOOL_CATEGORY_TAG_MAP,
  TOOL_CATEGORY_TAGS,
} from './toolRegistry';
import {
  applyMouseLookAdaptation,
  applyMouseWheelAdaptation,
  applyRadialDeadzone,
  assignKeyBinding,
  classifyTouchTestGesture,
  DEFAULT_KEY_BINDINGS,
  formatKeyBindingFromEvent,
  formatKeyCodeShort,
  KEY_BINDING_ACTIONS,
  KEYBOARD_BINDING_PRESETS,
  matchesActionKey,
  matchesKeyBindingEvent,
  matchesSingleKeyEvent,
  matchRemoteButtonFromCode,
  normalizeKeyCombo,
  resolveKeyBindings,
  resolveRemoteConfig,
  resolveTouchConfig,
} from './inputDevices';
import {
  filterPointerPresetsByCategoryTags,
  POINTER_CATEGORY_TAG_MAP,
  POINTER_CATEGORY_TAGS,
  POINTER_PRESET_MAP,
  POINTER_PRESETS,
  resolveEffectivePointerVisual,
  resolvePointerInteractionRole,
} from './pointerSystem';
import {
  computeRayPointDistanceSq,
  computeTractorSpringForce,
  evaluateStretchedAnchorPoint,
  intersectCursorWithDragPlane,
  summarizeEscapeStatus,
} from './tractorBeam';
import { computeHotspotDeltaC } from './thermal';
import {
  bakeShotActionIntoProject,
  computePlanFrameCount,
  computeProjectFrameRange,
  createDefaultDirectorPlan,
  createDefaultDirectorProject,
  DirectorSceneAnchor,
  evaluateCameraTrackPose,
  evaluateCubicBezierEasing,
  evaluateDirectorPose,
  evaluateEnvironmentTrack,
  evaluateFullTimelineAtTime,
  evaluateParameterTrack,
  evaluatePostFxTrack,
  formatSmpteTimecode,
  FPS_PRESETS,
  getLutColorMatrixParams,
  parseDirectorProjectJson,
  RESOLUTION_PRESETS,
  serializeDirectorProjectJson,
  upsertParamKeyframe,
  VISUAL_FILTER_META,
} from './director';
import { buildTarArchive, WebmMuxer } from './webmMuxer';
import {
  analyzeRgbaFrameLuma,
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
  classifyAdapterGpuTier,
  classifyBackendDiagnostic,
  countEnabledSubsystems,
  createDefaultPerfSnapshot,
  DEFAULT_SIM_SUBSYSTEMS,
  RollingPerfTracker,
  SIM_SUBSYSTEM_IDS,
} from './perfMonitor';
import {
  accumulateRgbaSample,
  buildRenderQualityConfig,
  computeSubpixelJitterOffset,
  computeTightShadowFrustum,
  createDefaultDirectorQuality,
  createRgbaAccumulator,
  finalizeAccumulatedRgba,
  halton,
  resolveAdaptiveDprCap,
  resolveDefaultLiveQualityConfig,
  resolveDirectorOfflineQuality,
  resolveOfflinePostScaleCap,
  resolveShadowMapSize,
} from './renderQuality';
import {
  computeSphericalSurveyMetrics,
  CoordDatum,
  coordToWorld,
  dmsToDecimal,
  formatDms,
  lonLatRadiusToWorld,
  planetaryUtmToWorld,
  worldToAllCoords,
  worldToCoord,
  worldToPlanetaryUtm,
} from './coordinates';
import {
  exportBenchmarksToCsv,
  exportBoreholeToCsv,
  exportSurveyGeoJson,
  exportTransectToCsv,
  measureGeologicalAttitude,
  measureSurveyPolygonArea,
  sampleBoreholeColumn,
  sampleGeologicalTransect,
} from './geologySurvey';
import {
  buildFvmGridDescriptor,
  COMPOUND_CATALOG,
  compileReactionHypergraph,
  computeCellularBioTelemetry,
  computeCompoundMolarMassKgPerMol,
  computeMaterialElementalBreakdown,
  createCellularMetabolismHypergraph,
  createClosedEquilibriumHypergraph,
  createOpenAutocatalyticHypergraph,
  createPlanetaryCarbonWaterHypergraph,
  createPlanetaryHydrologyHypergraph,
  DEFAULT_GEOLOGICAL_EVOLUTION_CONFIG,
  DEFAULT_PLANETARY_FEEDBACK_CONFIG,
  EulerianFvmGrid,
  evaluateArrheniusRateConstant,
  evaluateFeedbackCandidatesFromCpuGrid,
  evaluateSubsurfaceHydrothermalAndRheology,
  evaluateSymmetricFluxReactionStepCpuReference,
  evaluateTectonicAndFluvialCandidatesFromCpuGrid,
  evaluateTpWindowGate,
  FVM_COMPUTE_PASS_STORAGE_COUNTS,
  FVM_FRAGMENT_STORAGE_BUFFER_COUNT,
  FVM_RESOLUTION_PRESETS,
  MatterPhase,
  MetabolismSimRunner,
  PACKED_KINETICS_VEC4_COUNT,
  packHypergraphKineticsVec4,
  PERIODIC_ELEMENTS,
  PicCouplingRegistry,
  runLocalMicroCalibration,
  sampleFvmRenderColor,
  syncLocalBrushToCpuFvmGrid,
  verifyHypergraphElementBalance,
  VOXEL_MATERIAL_COMPOSITIONS,
  WebGpuFvmComputeSolver,
} from './metabolism';
import {
  clamp3DOrientation,
  clampArmParameters,
  clampGalaxyZoom,
  computeFocusSystemPan,
  computeZoomToCursorPan,
  GALAXY_3D_VIEW_PRESETS,
  GALAXY_PRESETS,
  GALAXY_ZOOM_DEFAULT,
  GALAXY_ZOOM_MAX,
  GALAXY_ZOOM_MIN,
  project3DPointToScreen,
} from './galaxyArmMath';
import {
  GALAXY_MORPHOLOGY_SPECS,
  clampMorphologyMode,
} from './galaxyMorphology';
import * as THREE from 'three/webgpu';
import {
  computeVoxelLithostaticPressureAtm,
  evaluateBlackbodyMagmaRgb,
  GpuVoxelPipeline,
  MAX_GPU_SURFACE_INSTANCES,
  MAX_GPU_VOXEL_AXIS,
  pressureAtmToRgb,
  raymarchVoxelGridDda,
} from './gpuVoxelPipeline';
import {
  computeAdaptiveFluidDispatchCount,
  computeBoilingPointK,
  computeMultiphaseCellPressureAtm,
  evaluateArrheniusMagmaViscosity,
  evaluateMagmaBlackbodyColor,
  FLUID_COUNTERS_FEEDBACK_TOTAL,
  FluidPhase,
  GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS,
  GpuMultiphaseFluidSolver,
} from './gpuMultiphaseFluid';
import {
  GPU_MACRO_SHELL_HEIGHT,
  GPU_MACRO_SHELL_WIDTH,
  GpuMacroShellBaker,
} from './macroPlanetShell';
import { classifyWebGpuUncapturedFaultScope } from './webgpuScene';
import {
  computeFlightTelemetryAttitude,
  computeVectorFlightVelocityStep,
  computeXyzOrthoFlightStep,
  formatSpeedMetric,
  getUiLayoutLabel,
  NEXT_LOCOMOTION_MODE,
  NEXT_UI_LAYOUT_MODE,
  UI_LAYOUT_MODE_META,
} from './locomotion';
import {
  addQuickFavoriteId,
  addViewportPane,
  clampPanePitchDeg,
  clampPanePanOffset,
  clampPaneYawDeg,
  clampRightDockWidth,
  computeMultiViewportPaneRects,
  computeOverflowSplitIndex,
  computeStudioViewportFrameRect,
  computeSubPaneDirectionVectors,
  computeWorkspaceSwitcherBudgetPx,
  createDefaultStudioProPrefs,
  createSingleViewportPanes,
  createTriViewQuadPanes,
  DEFAULT_QAT_IDS,
  DEFAULT_QUICK_FAVORITE_IDS,
  getStudioCommandMeta,
  isTriViewQuadActive,
  loadStudioProPrefs,
  MAX_VIEWPORT_PANES,
  moveQuickFavoriteId,
  partitionOverflowWithActive,
  partitionRibbonCommandGroup,
  removeQuickFavoriteId,
  removeViewportPane,
  resolveMenuDropdownLayout,
  resolveStudioWorkspacePreset,
  resolveViewportFrameMode,
  resolveViewportPaneFluidStyle,
  resolveViewportPaneOverlayMode,
  resolveViewportPaneTerrainMode,
  saveStudioProPrefs,
  searchStudioCommands,
  STUDIO_COMMAND_CATALOG,
  STUDIO_WORKSPACE_PRESETS,
  toggleQuickFavoriteId,
} from './studioWorkspace';
import {
  buildSectionStops,
  clampScrubberStepPx,
  clampTileIndex,
  computeCompositeRulerTicks,
  computeContentProgress,
  computeContentProgressMaxScroll,
  computeDragScrollFromDelta,
  computeExpandedScrollbarThicknessPx,
  applySmoothScrollImpulse,
  computeFixedPageStops,
  computeFixedPixelStepOffset,
  computePagedScrollMetrics,
  computeRestingScrollbarThicknessPx,
  computeScrollJumpCue,
  computeScrubberMagneticOrbs,
  computeScrubTargetFromFraction,
  computeSectionScrubTarget,
  computeSteppedPageOffset,
  computeTileIndexProgress,
  computeTrackClickPageJump,
  createSmoothScrollIntegratorState,
  cycleScrubberStrategy,
  cycleUiScrollMode,
  DEFAULT_SMOOTH_SCROLL_PHYSICS,
  detectTrackpadWheelEvent,
  evaluateScrubberDragGesture,
  MAX_SCROLLBAR_CONTENT_RATIO,
  normalizeScrubberRailPrefs,
  normalizeSmoothScrollPhysics,
  normalizeSnapEdgeStops,
  normalizeTileEdgeStops,
  parseUiScrollMode,
  resolveActiveSectionIndex,
  resolveActiveTileIndexFromOffsets,
  resolveDirectionalSnapOffset,
  resolveEffectiveScrollBehavior,
  resolveJumpTrackingRule,
  resolveNearestSnapOffset,
  resolveNonAdjacentHueSlot,
  resolvePageTargetOffset,
  resolveScrubberQuarterTicks,
  resolveScrubberTrackClickAction,
  resolveSnapTileWheelStep,
  resolveThreeTierPrecisionTicks,
  resolveTileIndexFromFraction,
  setSmoothScrollTarget,
  stepSmoothScrollIntegrator,
} from './customScrollbar';
import {
  ADAPTIVE_ICON_DENSITIES,
  ADAPTIVE_ICON_SHAPE_PREFS,
  AUTOSAVE_SLOT_ID,
  computeAutosaveStateKey,
  extractSaveSummary,
  getCurrentAdaptiveIconDensity,
  getCurrentAdaptiveIconShapePref,
  getCurrentUiIconStyle,
  HANDOFF_SLOT_PREFIX,
  loadStoredPrefs,
  nextUiIconStyle,
  PlanetSavePayload,
  resolveAdaptiveIconDensity,
  resolveAdaptiveIconShapePref,
  resolveUiIconStyle,
  saveStoredPrefs,
  setCurrentAdaptiveIconDensity,
  setCurrentAdaptiveIconShapePref,
  setCurrentUiIconStyle,
  UI_ICON_STYLES,
  upsertSaveSummaryInList,
} from './persistence';
import {
  buildCompoundEyeLayout,
  clampCompoundEyeConfig,
  COMPOUND_EYE_PRESETS,
  computeOmmatidiumWorldPose,
  DEFAULT_COMPOUND_EYE_CONFIG,
  ommatidiumHash01,
} from './compoundEye';
import {
  buildTerrainSubVoxelPbrBundle,
  buildWaterWaveNormalNode,
} from './tslVolumetrics';
import {
  buyHangarUpgrade,
  computeScifiTelemetryMetrics,
  createInitialSpaceGameState,
  cullOctreeAsteroids,
  evalMiniSpaceSdf,
  evalMiniTerrainRaymarchHeight,
  getDefaultScifiCareerSave,
  getUpgradeCost,
  HANGAR_UPGRADES,
  runScifiTerminalCommand,
  SCIFI_RENDER_TECHS,
  stepSpaceGame,
  triggerOverdriveNova,
} from './scifiToys';
import {
  buildWire3dFrameVertices,
  buyWire3dUpgrade,
  createInitialWire3dState,
  engageWire3dWarp,
  getDefaultWire3dCareer,
  liftoffWire3dFromPlanet,
  startWire3dLanding,
  stepWire3dSpaceGame,
  WIREFRAME_SPACE_WGSL,
} from './scifiWireframe3d';
import {
  createInitialOrbitalDefenseState,
  interactOrbitalGridCell,
  stepOrbitalDefense,
} from './scifiOrbitalDefense';
import {
  applyCameraLookDelta6DoF,
  computeCascadeUniformParams,
  computeDynamicFovScale,
  computeDynamicScaleBar,
  computeFractalFlightTelemetry,
  computeOrbitalWorldPos,
  computePlanetLocalEnuBasis,
  computeShipSpeedNorm,
  computeWarpFieldStrength,
  createInitialFractalFlightState,
  expandObserverStep,
  FRACTAL_CELESTIAL_BODIES,
  FRACTAL_PLANET_WGSL,
  FRACTAL_WARP_POST_WGSL,
  projectVectorToLocalEnu,
  renderFractalPlanetSoftware,
  sampleSphericalFbmTerrain,
  shrinkObserverStep,
  slewShipTowardCelestialBody,
  stepFractalFlight6DoF,
  triggerFractalLaser,
  triggerFractalWarpPulse,
  warpShipToCelestialBody,
} from './fractalPlanetRaymarch';
import { uniform, vec3 } from 'three/tsl';
import {
  APP_RELEASE_NOTES,
  compareSemver,
  DEFAULT_APP_VERSION,
  evaluateVersionComparison,
  getCurrentReleaseNote,
  getNextSequentialVersion,
  getReleaseNoteForVersion,
  parseRemoteVersionInfo,
} from './appVersion';
import {
  BEGINNER_TUTORIAL_STEPS,
  clampBeginnerTutorialStepIndex,
  loadBeginnerTutorialState,
  markBeginnerTutorialCompleted,
  resetBeginnerTutorialState,
} from './beginnerTutorial';
import {
  ARCH_EDGE_DEFS,
  ARCH_MODULE_DEFS,
  buildSelfArchitectureSnapshot,
  formatBytesCompact,
} from './selfArchitectureModel';
import {
  buildHomeAppUrl,
  buildSmartSharePayload,
  buildViewportMetaContent,
  clampContextMenuPosition,
  clampUiZoomScale,
  computeUiZoomCompensationScale,
  createSmoothZoomIntegratorState,
  DEFAULT_BROWSER_ADAPT_CONFIG,
  detectBrowserCapabilities,
  detectBrowserZoomScale,
  isEditableOrSelectableTarget,
  isNoContextMenuTarget,
  resolveBrowserAdaptConfig,
  resolveContextMenuTriggerTiming,
  resolveFullscreenStrategy,
  resolveUiZoomMode,
  setSmoothZoomTarget,
  shouldAllowRightClickContextTrigger,
  shouldBlockEdgeSwipeStart,
  shouldBlockViewportMove,
  shouldBlockViewportStartOrWheel,
  shouldSuppressContextMenuForSwipe,
  stepSmoothZoomIntegrator,
} from './browserAdapt';
import {
  computeTapDragAxisValue,
  computeZoomSliderDelta,
  normToSensitivity,
  resolveJoystickStyleProfile,
  sensitivityToNorm,
  stepDetailSensitivity,
} from './touchWidgets';
import {
  buildCameraRadialSectors,
  buildLocomotionRadialSectors,
  buildMultiLayerRadialSectors,
  buildOverlayRadialSectors,
  buildRadialMenuNavItems,
  buildRadialWedgePath,
  buildRenderStyleRadialSectors,
  buildToolsRadialSectors,
  buildUiHubRadialSectors,
  buildFisheyeDenseItems,
  canFluidPullRadialFromTarget,
  clampRadialHubCenter,
  computeFisheyeConstellationLayout,
  computeFisheyeNodeTransforms,
  computeHexLoupePlacement,
  computeMultiRingRadialGeometry,
  DEFAULT_RADIAL_LAYER_COUNT,
  DEFAULT_RADIAL_LAYER_SLOT_COUNTS,
  distributeSectorsIntoRings,
  extractHexNeighborhood,
  isMenuNavRadialItem,
  isMultiLevelRadialItem,
  isRadialLongPressExemptTarget,
  isSpecialContextTriggerTarget,
  MultiLayerRadialContext,
  normalizeRadialLayerCount,
  normalizeRadialLayerSlotCounts,
  resolveContrastIconColor,
  resolveFisheyeRadialSelection,
  resolveMultiRingRadialSelection,
  resolveRadialGroupFromTarget,
  resolveRadialSelection,
  shouldAllowUiRadialGestureStart,
} from './radialMenu';
import {
  isCtrlSpaceAreaShortcut,
  MAXIMIZABLE_AREA_RULES,
} from './areaMaximize';
import {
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
  DEFAULT_BLOCKY_RENDER_ALGORITHM,
  DEFAULT_FLUID_RENDER_STYLE,
  DEFAULT_SMOOTH_MESH_ALGORITHM,
  formatPixelRatioLabel,
  formatRenderStyleSummary,
  formatResolutionScalePct,
  getNextBlockyRenderAlgorithm,
  getNextFluidRenderStyle,
  getNextSmoothMeshAlgorithm,
  MIN_RENDER_RESOLUTION_SCALE,
  RENDER_RESOLUTION_PRESETS,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
} from './renderStyle';
import { extractSurfaceNetsRegion } from './isosurfaceAlgorithms';
import {
  bearingToChineseCompass,
  COMPANION_BADGES,
  COMPANION_STORIES,
  computeSphericalBearingDeg,
  computeSphericalGreatCircleDistanceM,
  COOP_ROLE_PROFILES,
  DEFAULT_COMPANION_PROGRESS,
  formatTimerMmSs,
  generateParentMathChallenge,
  isToolRestrictedForKidSafeGuard,
  KID_FUN_PRESETS,
  SCIENCE_QUIZ_QUESTIONS,
  verifyParentGateAnswer,
} from './parentChildCompanion';
import {
  clampTileSpan,
  computeTileBoardColumns,
  COSMIC_FIVE_UI_STYLE_IDS,
  createFeatureTile,
  createStarterTiles,
  cycleTileSizeSpan,
  DEFAULT_TITLE_APPEARANCE_MODE,
  DEFAULT_TITLE_DENSITY_MODE,
  loadTitleAppearanceMode,
  loadTitleDensityMode,
  MAIN_LAUNCHER_TILE_SPECS,
  NEW_FIVE_UI_STYLE_IDS,
  reorderDesktopTiles,
  saveTitleAppearanceMode,
  saveTitleDensityMode,
  shouldBootTitle3DEngine,
  START_COLOR_BLOCK_THEMES,
  TITLE_UI_STYLE_SPECS,
} from './seedTiles';
import {
  buildExplicitButtonMarkerProps,
  BUTTON_TYPE_COLORS,
  classifyButtonAspect,
  applyButtonColorMarkersToElement,
  classifyButtonInstrumentCode,
  classifyButtonMarkerColors,
  classifyButtonShape,
  classifyConstructivistGroups,
  classifyToolIconToLegend,
  clearLegendHighlight,
  CONSTRUCTIVIST_LEGENDS,
  getActiveLegendIds,
  getPointerButtonMarkerColors,
  getToolButtonMarkerColors,
  GOUACHE_MORANDI_PALETTE,
  GOUACHE_SHAPE_PATHS,
  mapColorsToConstructGroups,
  normalizeButtonMarkerColors,
  resolveButtonContourGradient,
  toggleActiveLegendId,
  typesToMarkerColors,
} from './buttonColorMarkers';
import {
  CAD_ENG_LIGHT_PALETTE,
  CAD_ENG_PALETTE,
  CAD_ENG_PRIMS,
} from '../components/CadEngVectorGlyph';
import {
  buildSemanticMeshGraph,
  computeConstructivistMeshLayout,
  getRelatedTagsForSelection,
  getSemanticNeighborhood,
  searchSemanticMesh,
} from './semanticMesh';

const GRAVITY_PARAMS = {
  referenceRadius: DEFAULT_PLANET_RADIUS,
  surfaceGravity: EARTH_SURFACE_GRAVITY,
};

test('Newtonian gravity follows inverse-square law outside and Shell Theorem inside', () => {
  const r0 = DEFAULT_PLANET_RADIUS;
  const gSurface = computeGravityMagnitude(r0, GRAVITY_PARAMS);
  assert.ok(Math.abs(gSurface - EARTH_SURFACE_GRAVITY) < 1e-6);

  const gDouble = computeGravityMagnitude(r0 * 2, GRAVITY_PARAMS);
  assert.ok(Math.abs(gDouble - EARTH_SURFACE_GRAVITY / 4) < 1e-6);

  const gHalf = computeGravityMagnitude(r0 * 0.5, GRAVITY_PARAMS);
  assert.ok(Math.abs(gHalf - EARTH_SURFACE_GRAVITY * 0.5) < 1e-6);

  assert.equal(computeGravityMagnitude(0, GRAVITY_PARAMS), 0);

  const gv = { x: 0, y: 0, z: 0 };
  computeGravityVector(0, r0, 0, GRAVITY_PARAMS, gv);
  assert.ok(gv.y < -9.8 && Math.abs(gv.x) < 1e-6 && Math.abs(gv.z) < 1e-6);

  const vEsc = computeEscapeVelocity(r0, GRAVITY_PARAMS);
  assert.ok(Math.abs(vEsc - Math.sqrt(2 * EARTH_SURFACE_GRAVITY * r0)) < 1e-6);
});

test('Parallel transport tangent frame remains orthonormal even at north and south poles', () => {
  const up = { x: 0, y: 0, z: 0 };
  const fwd = { x: 0, y: 0, z: 0 };
  const right = { x: 0, y: 0, z: 0 };

  parallelTransportTangentFrame(0, 14, 0, { x: 0, y: 1, z: 0 }, up, fwd, right);
  assert.ok(Math.abs(up.y - 1) < 1e-5);
  const dotUF = up.x * fwd.x + up.y * fwd.y + up.z * fwd.z;
  const dotUR = up.x * right.x + up.y * right.y + up.z * right.z;
  const dotFR = fwd.x * right.x + fwd.y * right.y + fwd.z * right.z;
  assert.ok(Math.abs(dotUF) < 1e-5);
  assert.ok(Math.abs(dotUR) < 1e-5);
  assert.ok(Math.abs(dotFR) < 1e-5);
});

test('VoxelPlanet extracts closed outward-normal Marching Cubes terrain and supports sculpting/building', () => {
  const planet = new VoxelPlanet(202611);

  const [sx, sy, sz] = planet.spawnPosition;
  const spawnDensity = planet.sampleDensity(sx, sy, sz);
  assert.ok(spawnDensity < 0, 'Spawn point should be in open air above surface');

  const sLen = Math.hypot(sx, sy, sz);
  const hit = planet.raycastTerrain(
    sx,
    sy,
    sz,
    -sx / sLen,
    -sy / sLen,
    -sz / sLen,
    10,
  );
  assert.equal(hit.hit, true);
  assert.ok(hit.distance > 0.3 && hit.distance < 3.0);

  const radialDot =
    (hit.nx * hit.x + hit.ny * hit.y + hit.nz * hit.z) /
    Math.hypot(hit.x, hit.y, hit.z);
  assert.ok(radialDot > 0.5, 'Surface normal must point outward');

  let totalVerts = 0;
  for (let cz = 0; cz < planet.chunksPerAxis; cz++) {
    for (let cy = 0; cy < planet.chunksPerAxis; cy++) {
      for (let cx = 0; cx < planet.chunksPerAxis; cx++) {
        const mesh = planet.extractChunkMesh(cx, cy, cz, 0);
        totalVerts += mesh.vertexCount;
      }
    }
  }
  assert.ok(totalVerts > 15000, `Expected rich planet mesh, got ${totalVerts} verts`);

  const revBefore = planet.voxelRevision;
  const statsBefore = planet.getVoxelStats();

  const carveRes = planet.applyBrush(
    hit.x,
    hit.y,
    hit.z,
    'carve',
    2.4,
    2.5,
    MaterialId.Air,
  );
  assert.ok(carveRes.deltaVolume < 0);
  assert.ok(carveRes.modifiedChunks.length > 0);
  assert.ok(planet.sampleDensity(hit.x, hit.y, hit.z) < 0);
  assert.equal(planet.voxelRevision, revBefore + 1);

  const buildPos = [
    hit.x + hit.nx * 1.5,
    hit.y + hit.ny * 1.5,
    hit.z + hit.nz * 1.5,
  ];
  const buildRes = planet.applyBrush(
    buildPos[0],
    buildPos[1],
    buildPos[2],
    'build',
    2.0,
    3.5,
    MaterialId.Crystal,
  );
  assert.ok(buildRes.deltaVolume > 0);
  assert.ok(planet.sampleDensity(buildPos[0], buildPos[1], buildPos[2]) > 0);
  assert.equal(planet.voxelRevision, revBefore + 2);
  const statsAfter = planet.getVoxelStats();
  assert.ok(
    statsAfter.materialCounts[MaterialId.Crystal] > statsBefore.materialCounts[MaterialId.Crystal],
    'Material counts must immediately reflect newly sculpted Crystal voxels',
  );
});

test('Multi-resolution Chunk LOD reduces triangle counts monotonically across LOD 0, 1, and 2', () => {
  const planet = new VoxelPlanet(202611);
  const countVertsAtLod = (lod: 0 | 1 | 2) => {
    let total = 0;
    for (let cz = 0; cz < planet.chunksPerAxis; cz++) {
      for (let cy = 0; cy < planet.chunksPerAxis; cy++) {
        for (let cx = 0; cx < planet.chunksPerAxis; cx++) {
          total += planet.extractChunkMesh(cx, cy, cz, lod).vertexCount;
        }
      }
    }
    return total;
  };

  const v0 = countVertsAtLod(0);
  const v1 = countVertsAtLod(1);
  const v2 = countVertsAtLod(2);
  assert.ok(v0 > v1, `Expected LOD0 (${v0}) > LOD1 (${v1})`);
  assert.ok(v1 > v2, `Expected LOD1 (${v1}) > LOD2 (${v2})`);
  assert.ok(v2 > 500, `Expected LOD2 (${v2}) to remain a valid closed shell`);
});

test('Complex seed configuration scales planet radius, encodes/decodes cleanly, and probes voxel format', () => {
  const customCfg = {
    ...DEFAULT_SEED_CONFIG,
    seed: 77419,
    radius: 9.2,
    craterCount: 5,
    waterFill: 0.6,
    hasArch: false,
  };
  const code = encodeSeedCode(customCfg);
  const decoded = decodeSeedCode(code);
  assert.ok(decoded !== null);
  assert.equal(decoded.seed, 77419);
  assert.ok(Math.abs(decoded.radius - 9.2) < 1e-6);
  assert.equal(decoded.craterCount, 5);
  assert.equal(decoded.hasArch, false);

  const planet = new VoxelPlanet(customCfg);
  assert.ok(Math.abs(planet.baseRadius - 9.2) < 1e-6);
  const spawnR = Math.hypot(...planet.spawnPosition);
  assert.ok(spawnR > 8.5 && spawnR < 13.0, `Expected compact spawn radius, got ${spawnR}`);

  const stats = planet.getVoxelStats();
  assert.equal(stats.gridN, 57);
  assert.equal(stats.totalVoxels, 57 * 57 * 57);
  assert.equal(stats.densityBytes, 57 * 57 * 57 * 4);
  assert.equal(stats.materialBytes, 57 * 57 * 57);

  // Probe surface hit cell
  const sLen = spawnR;
  const hit = planet.raycastTerrain(
    planet.spawnPosition[0],
    planet.spawnPosition[1],
    planet.spawnPosition[2],
    -planet.spawnPosition[0] / sLen,
    -planet.spawnPosition[1] / sLen,
    -planet.spawnPosition[2] / sLen,
    10,
  );
  assert.equal(hit.hit, true);
  const probe = planet.probeVoxelCell(hit.x, hit.y, hit.z);
  assert.equal(probe.corners.length, 8);
  assert.equal(probe.slice5x5.length, 25);
  assert.ok(probe.cubeIndex > 0 && probe.cubeIndex < 255, 'Surface cell must cross isosurface');
  assert.ok(probe.triangleCount >= 1);
});

test('VoxelPlanet & FluidSim snapshots round-trip edited terrain and fluid state losslessly', () => {
  const planetA = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 551199, radius: 11.4 });
  const fluidA = new FluidSim();
  fluidA.seedInitialLakes(planetA);

  // Apply custom crystal spire edit
  planetA.applyBrush(0, 11.4, 0, 'build', 2.2, 3.0, MaterialId.Crystal);
  const snapPlanet = planetA.exportSnapshot();
  const snapFluid = fluidA.exportState();

  const planetB = new VoxelPlanet(1);
  const fluidB = new FluidSim();
  planetB.importSnapshot(snapPlanet);
  fluidB.importState(snapFluid);

  assert.equal(planetB.baseRadius, planetA.baseRadius);
  assert.equal(planetB.seedConfig.seed, 551199);
  assert.equal(
    planetB.sampleNearestMaterial(0, 11.4, 0),
    planetA.sampleNearestMaterial(0, 11.4, 0),
  );
  assert.equal(
    planetB.sampleDensity(0, 11.4, 0),
    planetA.sampleDensity(0, 11.4, 0),
  );
  assert.equal(fluidB.activeCount, fluidA.activeCount);
});

test('SPH FluidSim pulls water toward planet center and collides with voxel terrain', () => {
  const planet = new VoxelPlanet(202611);
  const fluid = new FluidSim();

  const [sx, sy, sz] = planet.spawnPosition;
  const sLen = Math.hypot(sx, sy, sz);
  const dropR = sLen + 2.5;
  fluid.spawnParticle(
    (sx / sLen) * dropR,
    (sy / sLen) * dropR,
    (sz / sLen) * dropR,
  );

  const initialR = Math.hypot(fluid.px[0], fluid.py[0], fluid.pz[0]);
  for (let i = 0; i < 45; i++) {
    fluid.step(1 / 60, planet, GRAVITY_PARAMS, 2);
  }
  const settledR = Math.hypot(fluid.px[0], fluid.py[0], fluid.pz[0]);

  assert.ok(settledR < initialR - 1.0, 'Fluid particle should fall radially inward');
  assert.ok(
    planet.sampleDensity(fluid.px[0], fluid.py[0], fluid.pz[0]) <= 0.05,
    'Fluid particle should rest on terrain surface without tunneling into rock',
  );

  fluid.seedInitialLakes(planet);
  assert.ok(fluid.activeCount >= 500);
  fluid.step(1 / 60, planet, GRAVITY_PARAMS, 2);
  const waterMesh = fluid.extractWaterSurface(planet);
  assert.ok(
    waterMesh.vertexCount > 500,
    `Expected smooth water isosurface triangles, got ${waterMesh.vertexCount} verts`,
  );
});

test('Unrestricted seed parameters support arbitrary extreme radii (2m & 150m), TS2/TS1 decode, and scale-invariant SPH fluid', () => {
  // Tiny 2.0m micro-asteroid with 12 craters and unrestricted amplitudes
  const tinyCfg = {
    ...DEFAULT_SEED_CONFIG,
    seed: 9102,
    radius: 2.0,
    continentAmp: 0.35,
    ridgeAmp: 0.3,
    craterCount: 12,
    craterDepth: 0.5,
    waterFill: 1.0,
  };
  const tinyCode = encodeSeedCode(tinyCfg);
  assert.ok(tinyCode.startsWith('TS3|'), `Expected TS3| prefix, got ${tinyCode}`);
  const decodedTiny = decodeSeedCode(tinyCode);
  assert.ok(decodedTiny !== null);
  assert.equal(decodedTiny.radius, 2.0);
  assert.equal(decodedTiny.craterCount, 12);

  // Backwards-compatible TS2 and TS1 decode
  const ts2Decoded = decodeSeedCode('TS2|888|240|3.5|4.1|2.5|10|6.2|1.5|0.8|2.0|1');
  assert.ok(ts2Decoded !== null);
  assert.equal(ts2Decoded.radius, 240);
  assert.equal(ts2Decoded.voxelRadius, 18);

  const legacyDecoded = decodeSeedCode('TS1-888-240-3.5-4.1-2.5-10-6.2-1.5-0.8-2.0-1');
  assert.ok(legacyDecoded !== null);
  assert.equal(legacyDecoded.radius, 240);
  assert.equal(legacyDecoded.craterCount, 10);

  const tinyPlanet = new VoxelPlanet(tinyCfg);
  assert.ok(tinyPlanet.worldHalf < 4.5, `Expected tiny worldHalf < 4.5m, got ${tinyPlanet.worldHalf}`);
  const tinySpawnR = Math.hypot(...tinyPlanet.spawnPosition);
  assert.ok(tinySpawnR > 1.5 && tinySpawnR < 3.5, `Expected tiny spawnR ~2.2m, got ${tinySpawnR}`);

  const tinyFluid = new FluidSim();
  tinyFluid.seedInitialLakes(tinyPlanet);
  assert.ok(tinyFluid.activeCount > 100);
  const tinyGrav = { referenceRadius: tinyPlanet.baseRadius, surfaceGravity: EARTH_SURFACE_GRAVITY };
  for (let i = 0; i < 15; i++) {
    tinyFluid.step(1 / 60, tinyPlanet, tinyGrav, 2);
  }
  const tinyWater = tinyFluid.extractWaterSurface(tinyPlanet);
  assert.ok(tinyWater.vertexCount > 100, 'Expected valid water surface on 2m planet');

  // Giant 150.0m super-planet
  const giantCfg = {
    ...DEFAULT_SEED_CONFIG,
    seed: 4411,
    radius: 150.0,
    continentAmp: 18.0,
    ridgeAmp: 22.0,
    craterCount: 8,
    craterDepth: 25.0,
    waterFill: 1.0,
  };
  const giantPlanet = new VoxelPlanet(giantCfg);
  assert.ok(giantPlanet.worldHalf > 220, `Expected giant worldHalf > 220m, got ${giantPlanet.worldHalf}`);
  const giantSpawnR = Math.hypot(...giantPlanet.spawnPosition);
  assert.ok(giantSpawnR > 130 && giantSpawnR < 210, `Expected giant spawnR ~160m, got ${giantSpawnR}`);

  const giantFluid = new FluidSim();
  giantFluid.seedInitialLakes(giantPlanet);
  const giantGrav = { referenceRadius: giantPlanet.baseRadius, surfaceGravity: EARTH_SURFACE_GRAVITY };
  for (let i = 0; i < 10; i++) {
    giantFluid.step(1 / 60, giantPlanet, giantGrav, 2);
  }
  const giantWater = giantFluid.extractWaterSurface(giantPlanet);
  assert.ok(giantWater.vertexCount > 100, 'Expected valid water surface on 150m planet');
});

import { DEFAULT_ATMOS_CONFIG, sampleAtmosphereAtPoint } from './atmosphere';
import { DEFAULT_THERMAL_CONFIG, sampleThermalField, temperatureToRgb } from './thermal';
import {
  buildPlanetarySurfaceAtlas,
  lonLatToDir,
  MapProjection,
  projectLonLatToUV,
  renderCrossSectionImageData,
  renderPlanarMapImageData,
  unprojectUVToLonLat,
} from './cartography';
import {
  applySliderSnap,
  computeAdaptiveDragStep,
  computeShuttleAccelerationRate,
  computeZoomedWindow,
  DEFAULT_GLOBAL_SLIDER_PREFS,
  evaluateLfoWaveform,
  evaluateSmartMathInput,
  formatPrecisionSmartNumber,
  formatSliderDeltaReadout,
  generateSmartFixedDetents,
  generateZoomableRulerTicks,
  getGlobalSliderPrefs,
  isMobileUiActive,
  nudgeByMagnitudePlace,
  pushRecentSliderValue,
  resolveEffectiveIconOnlyMode,
  setMobileUiActive,
  shouldLockNumericKeyboard,
  sliderNormToValue,
  stepInertiaMomentum,
  stepRotaryVernierAngle,
  updateGlobalSliderPrefs,
  valueToSliderNorm,
} from './smartSlider';

test('Blocky voxel cube extraction emits outward faces, UVs [0..1], and scales monotonically with LOD', () => {
  const planet = new VoxelPlanet(202611);
  const countBlockyVerts = (lod: 0 | 1 | 2) => {
    let verts = 0;
    let validUV = true;
    for (let cz = 0; cz < planet.chunksPerAxis; cz++) {
      for (let cy = 0; cy < planet.chunksPerAxis; cy++) {
        for (let cx = 0; cx < planet.chunksPerAxis; cx++) {
          const m = planet.extractBlockyChunkMesh(cx, cy, cz, lod);
          verts += m.vertexCount;
          if (m.vertexCount > 0 && lod === 0) {
            if (m.uvs.length !== m.vertexCount * 2) validUV = false;
            // Verify vertex normals point along canonical cube axes
            for (let i = 0; i < Math.min(30, m.vertexCount); i++) {
              const nMag = Math.hypot(
                m.normals[i * 3],
                m.normals[i * 3 + 1],
                m.normals[i * 3 + 2],
              );
              if (Math.abs(nMag - 1) > 1e-4) validUV = false;
            }
          }
        }
      }
    }
    return { verts, validUV };
  };

  const b0 = countBlockyVerts(0);
  const b1 = countBlockyVerts(1);
  const b2 = countBlockyVerts(2);
  assert.equal(b0.validUV, true);
  assert.ok(b0.verts > b1.verts, `Expected blocky LOD0 (${b0.verts}) > LOD1 (${b1.verts})`);
  assert.ok(b1.verts > b2.verts, `Expected blocky LOD1 (${b1.verts}) > LOD2 (${b2.verts})`);
  assert.ok(b2.verts > 200, `Expected valid blocky LOD2 shell (${b2.verts} verts)`);

  // Also test blocky SPH fluid cube meshing
  const fluid = new FluidSim();
  fluid.seedInitialLakes(planet);
  const blockyWater = fluid.extractWaterSurface(planet, true);
  assert.ok(blockyWater.vertexCount > 100, 'Expected valid blocky SPH water cubes');
});

test('Atmospheric simulation obeys barometric scale height, vacuum toggle, and Coriolis winds', () => {
  const r0 = DEFAULT_PLANET_RADIUS;
  const surface = sampleAtmosphereAtPoint(r0, 0, 0, r0, DEFAULT_ATMOS_CONFIG, 12.0);
  const highAlt = sampleAtmosphereAtPoint(r0 * 1.4, 0, 0, r0, DEFAULT_ATMOS_CONFIG, 12.0);

  assert.ok(Math.abs(surface.pressureAtm - DEFAULT_ATMOS_CONFIG.surfacePressureAtm) < 0.05);
  assert.ok(highAlt.pressureAtm < surface.pressureAtm * 0.25, 'Pressure must decay exponentially with altitude');
  assert.ok(surface.windSpeedMs > 0.1, 'Planetary atmosphere must generate Coriolis zonal winds');

  const vacuum = sampleAtmosphereAtPoint(
    r0,
    0,
    0,
    r0,
    { ...DEFAULT_ATMOS_CONFIG, enabled: false },
    12.0,
  );
  assert.equal(vacuum.pressureAtm, 0);
  assert.equal(vacuum.cloudDensity, 0);
});

test('3D Thermal field couples solar incidence, latitude, lapse rate, and geothermal core conduction', () => {
  const r0 = DEFAULT_PLANET_RADIUS;
  const sunDir: [number, number, number] = [1, 0, 0];

  const daysideEq = sampleThermalField(r0, 0, 0, r0, sunDir, DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);
  const nightsideEq = sampleThermalField(-r0, 0, 0, r0, sunDir, DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);
  const northPole = sampleThermalField(0, r0, 0, r0, sunDir, DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);
  const highAltitude = sampleThermalField(r0 * 1.35, 0, 0, r0, sunDir, DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);
  const deepCore = sampleThermalField(r0 * 0.15, 0, 0, r0, sunDir, DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);

  assert.ok(daysideEq.tempC > nightsideEq.tempC, `Dayside (${daysideEq.tempC}) must exceed nightside (${nightsideEq.tempC})`);
  assert.ok(daysideEq.tempC > northPole.tempC, `Equator (${daysideEq.tempC}) must exceed pole (${northPole.tempC})`);
  assert.ok(daysideEq.tempC > highAltitude.tempC, `Surface (${daysideEq.tempC}) must exceed high altitude (${highAltitude.tempC})`);
  assert.ok(deepCore.tempC > 400, `Deep core (${deepCore.tempC}°C) must reflect geothermal heating`);
  assert.equal(deepCore.regime, '地热熔岩带');

  const rgbCold = temperatureToRgb(-60);
  const rgbHot = temperatureToRgb(600);
  assert.ok(rgbCold[2] > rgbCold[0], 'Cryogenic temperatures map to cool blue');
  assert.ok(rgbHot[0] > rgbHot[2], 'Geothermal core temperatures map to warm red/yellow');
});

test('Cartographic projections round-trip cleanly and planetary atlas / slope / cross-section render valid RGBA buffers', () => {
  const projections: MapProjection[] = [
    'equirectangular',
    'mollweide',
    'sinusoidal',
    'robinson',
    'lambertAzimuthal',
    'mercator',
    'polar',
    'orthographic',
  ];

  const testLon = 0.52;
  const testLat = 0.38;
  for (const proj of projections) {
    const uv = projectLonLatToUV(testLon, testLat, proj, 0, 0);
    assert.ok(uv !== null, `Expected valid UV for ${proj}`);
    const back = unprojectUVToLonLat(uv.u, uv.v, proj, 0, 0);
    assert.ok(back !== null, `Expected valid inverse lon/lat for ${proj}`);
    const [dx1, dy1, dz1] = lonLatToDir(testLon, testLat);
    const [dx2, dy2, dz2] = lonLatToDir(back.lonRad, back.latRad);
    const dot = dx1 * dx2 + dy1 * dy2 + dz1 * dz2;
    assert.ok(dot > 0.998, `Projection ${proj} round-trip direction mismatch (dot=${dot})`);
  }

  const planet = new VoxelPlanet(202611);
  const fluid = new FluidSim();
  fluid.seedInitialLakes(planet);
  const atlas = buildPlanetarySurfaceAtlas(planet, fluid, 48, 24);
  assert.equal(atlas.surfaceRadius.length, 48 * 24);

  const mapPixels = renderPlanarMapImageData(80, 40, {
    mode: 'geology',
    projection: 'robinson',
    atlas,
    sunDir: [1, 0, 0],
    atmosCfg: DEFAULT_ATMOS_CONFIG,
    thermalCfg: DEFAULT_THERMAL_CONFIG,
    simTimeSec: 0,
    centerLonDeg: 0,
    centerLatDeg: 0,
    gridStepDeg: 15,
  });
  assert.equal(mapPixels.length, 80 * 40 * 4);

  const slopePixels = renderPlanarMapImageData(80, 40, {
    mode: 'slope',
    projection: 'sinusoidal',
    atlas,
    sunDir: [1, 0, 0],
    atmosCfg: DEFAULT_ATMOS_CONFIG,
    thermalCfg: DEFAULT_THERMAL_CONFIG,
    simTimeSec: 0,
    centerLonDeg: 0,
    centerLatDeg: 0,
  });
  assert.equal(slopePixels.length, 80 * 40 * 4);

  const section = renderCrossSectionImageData(64, 64, {
    plane: 'xy',
    azimuthDeg: 25,
    offsetRatio: 0,
    showThermalOverlay: true,
    planet,
    fluid,
    sunDir: [1, 0, 0],
    atmosCfg: DEFAULT_ATMOS_CONFIG,
    thermalCfg: DEFAULT_THERMAL_CONFIG,
    simTimeSec: 0,
  });
  assert.equal(section.pixels.length, 64 * 64 * 4);
  assert.equal(section.radialElevProfile.length, 180);
  assert.equal(section.radialTempProfile.length, 180);
});

test('Ultra-high voxel resolution (voxelRadius=20000) streams sparse chunks, sculpts single blocks, and persists editedChunks', () => {
  const hiCfg = {
    ...DEFAULT_SEED_CONFIG,
    seed: 99123,
    radius: 20.0,
    voxelRadius: 20000,
  };
  const code = encodeSeedCode(hiCfg);
  assert.ok(code.startsWith('TS3|'));
  const decoded = decodeSeedCode(code);
  assert.ok(decoded !== null && decoded.voxelRadius === 20000);

  const planet = new VoxelPlanet(hiCfg);
  assert.equal(planet.isHighResStreaming, true);
  assert.ok(Math.abs(planet.nativeVoxelSize - 0.001) < 1e-6);

  const stats = planet.getVoxelStats();
  assert.equal(stats.voxelRadius, 20000);
  assert.equal(stats.isSparseStreaming, true);
  assert.ok(stats.virtualCellsPerAxis >= 60000);

  // Stream around actual surface hit point in smooth and blocky modes
  const [sx, sy, sz] = planet.spawnPosition;
  const sLen = Math.hypot(sx, sy, sz);
  const hit = planet.raycastTerrain(sx, sy, sz, -sx / sLen, -sy / sLen, -sz / sLen, 10);
  assert.equal(hit.hit, true);

  let nonEmpty = 0;
  for (let pass = 0; pass < 4; pass++) {
    const batch = planet.streamHighResAround(hit.x, hit.y, hit.z, 'blocky', 48);
    assert.equal(batch.active, true);
    for (const m of batch.rebuiltMeshes) {
      if (m.mesh.vertexCount > 0) nonEmpty++;
    }
  }
  assert.ok(planet.sparseChunks.size > 0, 'Expected sparse chunks streamed');
  assert.ok(nonEmpty > 0, 'Expected non-empty blocky high-res surface chunks');

  // Sculpt single crystal tower at fine brush radius inside streamed native chunks
  const fineHit = planet.raycastTerrain(sx, sy, sz, -sx / sLen, -sy / sLen, -sz / sLen, 10);
  assert.equal(fineHit.hit, true);

  const bx = fineHit.x + fineHit.nx * 0.004;
  const by = fineHit.y + fineHit.ny * 0.004;
  const bz = fineHit.z + fineHit.nz * 0.004;
  planet.applyBrush(bx, by, bz, 'build', 0.006, 3.0, MaterialId.Crystal);

  const editedCount = Array.from(planet.sparseChunks.values()).filter((c) => c.edited).length;
  assert.ok(editedCount >= 1, 'Fine brush must mark native sparse chunks as edited');
  assert.ok(planet.sampleDensity(bx, by, bz) > 0, 'Built fine crystal spire must be solid');
  assert.equal(planet.sampleNearestMaterial(bx, by, bz), MaterialId.Crystal);

  // Verify snapshot preserves sparse edited chunks
  const snap = planet.exportSnapshot();
  assert.ok(snap.editedChunks && snap.editedChunks.length === editedCount);
  const restored = new VoxelPlanet(1);
  restored.importSnapshot(snap);
  assert.equal(restored.voxelRadius, 20000);
  assert.equal(restored.sampleNearestMaterial(bx, by, bz), MaterialId.Crystal);
});

test('Deferred VoxelPlanet skipGenerate + generatePlanetAsync + FluidSim.seedInitialLakesAsync match sync results without blocking', async () => {
  const deferred = new VoxelPlanet(482910, { skipGenerate: true });
  assert.equal(deferred.hasGenerated, false);

  const slices: number[] = [];
  const okVoxel = await deferred.generatePlanetAsync(
    { ...DEFAULT_SEED_CONFIG, seed: 482910, radius: 14.5 },
    (fraction) => slices.push(fraction),
  );
  assert.equal(okVoxel, true);
  assert.equal(deferred.hasGenerated, true);
  assert.ok(slices.length >= 1 && slices[slices.length - 1] === 1);

  const fluid = new FluidSim();
  const fluidSteps: number[] = [];
  const okFluid = await fluid.seedInitialLakesAsync(deferred, (f) => fluidSteps.push(f));
  assert.equal(okFluid, true);
  assert.ok(fluid.activeCount > 300);
  assert.ok(fluidSteps.length >= 1 && fluidSteps[fluidSteps.length - 1] === 1);
});

test('Dynamic macro grid scales full-planet resolution (voxelRadius=32) and snapshot resizes cleanly', () => {
  const base18 = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 314159, voxelRadius: 18 });
  const med32 = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 314159, voxelRadius: 32 });

  assert.equal(base18.chunksPerAxis, 7);
  assert.equal(base18.cellsPerAxis, 56);
  assert.ok(med32.chunksPerAxis >= 12, `Expected >= 12 chunks/axis at res=32, got ${med32.chunksPerAxis}`);
  assert.ok(med32.cellsPerAxis >= 96, `Expected >= 96 cells/axis at res=32, got ${med32.cellsPerAxis}`);
  assert.equal(med32.isHighResStreaming, false);

  let verts18 = 0;
  for (let cz = 0; cz < base18.chunksPerAxis; cz++) {
    for (let cy = 0; cy < base18.chunksPerAxis; cy++) {
      for (let cx = 0; cx < base18.chunksPerAxis; cx++) {
        verts18 += base18.extractBlockyChunkMesh(cx, cy, cz, 0).vertexCount;
      }
    }
  }
  let verts32 = 0;
  for (let cz = 0; cz < med32.chunksPerAxis; cz++) {
    for (let cy = 0; cy < med32.chunksPerAxis; cy++) {
      for (let cx = 0; cx < med32.chunksPerAxis; cx++) {
        verts32 += med32.extractBlockyChunkMesh(cx, cy, cz, 0).vertexCount;
      }
    }
  }
  assert.ok(verts32 > verts18 * 2.2, `Expected full-globe blocky vertex count at res=32 (${verts32}) >> res=18 (${verts18})`);

  // Snapshot created at 105^3 must restore cleanly into a default 57^3 instance
  const snap = med32.exportSnapshot();
  const target = new VoxelPlanet(1);
  target.importSnapshot(snap);
  assert.equal(target.cellsPerAxis, med32.cellsPerAxis);
  assert.equal(target.chunksPerAxis, med32.chunksPerAxis);
  assert.equal(target.density.length, med32.density.length);
});

test('High-res planets exceed 160³ limit natively (voxelRadius=64->200³, 96->296³) and stream full visible cap at 512', () => {
  const hi64 = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 808123, voxelRadius: 64 });
  assert.equal(hi64.chunksPerAxis, 25);
  assert.equal(hi64.cellsPerAxis, 200);
  assert.equal(hi64.isHighResStreaming, false);

  const hi96 = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 808123, voxelRadius: 96 });
  assert.equal(hi96.chunksPerAxis, 37);
  assert.equal(hi96.cellsPerAxis, 296);
  assert.equal(hi96.isHighResStreaming, false);

  let verts64 = 0;
  for (let cz = 0; cz < hi64.chunksPerAxis; cz++) {
    for (let cy = 0; cy < hi64.chunksPerAxis; cy++) {
      for (let cx = 0; cx < hi64.chunksPerAxis; cx++) {
        if (hi64.nonUniformChunks[hi64.chunkIndex(cx, cy, cz)] === 0) continue;
        verts64 += hi64.extractBlockyChunkMesh(cx, cy, cz, 0).vertexCount;
      }
    }
  }
  assert.ok(verts64 > 180000, `Expected dense native 200³ blocky surface verts (>180k), got ${verts64}`);

  const hi512 = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 808123, voxelRadius: 512 });
  assert.equal(hi512.chunksPerAxis, 24);
  assert.equal(hi512.cellsPerAxis, 192);
  assert.equal(hi512.isHighResStreaming, true);
  const surfR512 = hi512.findSurfaceRadiusAlongRay(0, 1, 0);
  const tiersBuilt = new Set<string>();
  let nonEmptyHemi = 0;
  let lastDiscard = 0;
  for (let pass = 0; pass < 50; pass++) {
    const batch = hi512.streamHighResAround(0, surfR512, 0, 'blocky', 48, 22);
    assert.equal(batch.active, true);
    for (const m of batch.rebuiltMeshes) {
      if (m.mesh.vertexCount > 0) {
        tiersBuilt.add(m.tier);
        if (m.tier === 'hemi') nonEmptyHemi++;
      }
    }
    lastDiscard = batch.hemiDiscardRadius;
    if (batch.pendingTotal === 0) break;
  }
  assert.ok(nonEmptyHemi > 200, `Expected high-density visible cap chunks (>200), got ${nonEmptyHemi}`);
  assert.ok(lastDiscard > hi512.baseRadius * 0.8, `Expected hemisphere discard radius > 0.8*R, got ${lastDiscard}`);
  assert.ok(
    tiersBuilt.has('hemi') && tiersBuilt.has('mid') && tiersBuilt.has('native'),
    `Expected hemi/mid/native tiers, got ${Array.from(tiersBuilt).join(',')}`,
  );
});

test('Full 360° SVO scales past 1,000,000,000³ (voxelRadius=500M -> 1.54B³), covers all 6 directions, and streams 1:1 native blocks', () => {
  const ultraCfg = {
    ...DEFAULT_SEED_CONFIG,
    seed: 998877,
    radius: 13.0,
    voxelRadius: 500_000_000,
  };
  const code = encodeSeedCode(ultraCfg);
  assert.ok(code.startsWith('TS3|'));
  const decoded = decodeSeedCode(code);
  assert.ok(decoded !== null && decoded.voxelRadius === 500_000_000);

  const planet = new VoxelPlanet(ultraCfg);
  assert.equal(planet.isHighResStreaming, true);
  assert.ok(
    planet.fullCellsPerAxis > 1_000_000_000,
    `Expected fullCellsPerAxis > 1,000,000,000, got ${planet.fullCellsPerAxis}`,
  );
  assert.ok(planet.octreeDepth >= 28, `Expected octreeDepth >= 28, got ${planet.octreeDepth}`);
  assert.equal(planet.chunksPerAxis, 24);

  const stats = planet.getVoxelStats();
  assert.equal(stats.fullCellsPerAxis, planet.fullCellsPerAxis);
  assert.equal(stats.virtualCellsPerAxis, planet.fullCellsPerAxis);
  assert.ok(stats.fullTotalVoxelsLabel.includes('10^27'));

  // 1. Verify full 360° coverage around the sphere (globe + hemi tiers close all 6 cardinal hemispheres)
  const surfY = planet.findSurfaceRadiusAlongRay(0, 1, 0);
  let dirFlags = { posX: 0, negX: 0, posY: 0, negY: 0, posZ: 0, negZ: 0 };
  let lastBatch = planet.streamHighResAround(0, surfY, 0, 'blocky', 48, 28);
  const allRebuilt = [...lastBatch.rebuiltMeshes];
  for (let pass = 0; pass < 60 && lastBatch.pendingTotal > 0; pass++) {
    lastBatch = planet.streamHighResAround(0, surfY, 0, 'blocky', 48, 28);
    allRebuilt.push(...lastBatch.rebuiltMeshes);
  }
  assert.equal(lastBatch.globeBuiltComplete, true, 'Full 360° globe+hemi shell should complete');
  assert.equal(lastBatch.hideMacro, true, 'Macro fallback must hide once full 360° sparse octree is built');

  for (const item of allRebuilt) {
    if (item.mesh.vertexCount === 0 || !item.mesh.origin) continue;
    const ox = item.mesh.origin[0] + item.mesh.positions[0];
    const oy = item.mesh.origin[1] + item.mesh.positions[1];
    const oz = item.mesh.origin[2] + item.mesh.positions[2];
    if (ox > 1) dirFlags.posX++;
    if (ox < -1) dirFlags.negX++;
    if (oy > 1) dirFlags.posY++;
    if (oy < -1) dirFlags.negY++;
    if (oz > 1) dirFlags.posZ++;
    if (oz < -1) dirFlags.negZ++;
  }
  assert.ok(
    dirFlags.posX > 0 &&
      dirFlags.negX > 0 &&
      dirFlags.posY > 0 &&
      dirFlags.negY > 0 &&
      dirFlags.posZ > 0 &&
      dirFlags.negZ > 0,
    `Expected full 360° surface coverage across ±X/±Y/±Z, got ${JSON.stringify(dirFlags)}`,
  );

  // 2. Verify zoomed-in cascade streams midOuter, mid, and 1:1 native blocks with chunk-local coords
  const [sx, sy, sz] = planet.spawnPosition;
  const sLen = Math.hypot(sx, sy, sz);
  const hit = planet.raycastTerrain(sx, sy, sz, -sx / sLen, -sy / sLen, -sz / sLen, 10);
  assert.equal(hit.hit, true, 'Adaptive sphere-assisted raycast must hit 1.54B³ surface cleanly');

  const zoomTiers = new Set<string>();
  let nativeMeshOriginOk = false;
  for (let pass = 0; pass < 30; pass++) {
    const zb = planet.streamHighResAround(hit.x, hit.y, hit.z, 'blocky', 48, 0.0001);
    for (const item of zb.rebuiltMeshes) {
      if (item.mesh.vertexCount > 0) {
        zoomTiers.add(item.tier);
        if (item.tier === 'native' && item.mesh.origin) {
          const span = 8 * planet.nativeVoxelSize;
          const lx = item.mesh.positions[0];
          const ly = item.mesh.positions[1];
          const lz = item.mesh.positions[2];
          if (
            lx >= -1e-9 &&
            lx <= span + 1e-9 &&
            ly >= -1e-9 &&
            ly <= span + 1e-9 &&
            lz >= -1e-9 &&
            lz <= span + 1e-9
          ) {
            nativeMeshOriginOk = true;
          }
        }
      }
    }
    if (zb.pendingTotal === 0) break;
  }
  assert.ok(
    zoomTiers.has('midOuter') && zoomTiers.has('mid') && zoomTiers.has('native'),
    `Expected midOuter/mid/native zoom cascade at 1.54B³, got ${Array.from(zoomTiers).join(',')}`,
  );
  assert.equal(nativeMeshOriginOk, true, '1:1 native sparse chunk must emit chunk-local coordinates + origin');

  // 3. Sculpt 1:1 sub-micron crystal block & verify snapshot persistence
  const bx = hit.x + hit.nx * planet.nativeVoxelSize * 2.5;
  const by = hit.y + hit.ny * planet.nativeVoxelSize * 2.5;
  const bz = hit.z + hit.nz * planet.nativeVoxelSize * 2.5;
  planet.applyBrush(bx, by, bz, 'build', planet.nativeVoxelSize * 5, 3.0, MaterialId.Crystal);
  assert.equal(planet.sampleNearestMaterial(bx, by, bz), MaterialId.Crystal);

  const snap = planet.exportSnapshot();
  const restored = new VoxelPlanet(1);
  restored.importSnapshot(snap);
  assert.equal(restored.voxelRadius, 500_000_000);
  assert.ok(restored.fullCellsPerAxis > 1_000_000_000);
  assert.equal(restored.sampleNearestMaterial(bx, by, bz), MaterialId.Crystal);
});

test('Dyadic SVO partition is strictly non-overlapping, never flickers hideMacro on focus move, and emits seam sealing geometry', () => {
  const planet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 774411,
    radius: 13.0,
    voxelRadius: 512,
  });

  const surfY = planet.findSurfaceRadiusAlongRay(0, 1, 0);
  let lastBatch = planet.streamHighResAround(0, surfY, 0, 'smooth', 48, 22);
  for (let pass = 0; pass < 60 && lastBatch.pendingTotal > 0; pass++) {
    lastBatch = planet.streamHighResAround(0, surfY, 0, 'smooth', 48, 22);
  }
  assert.equal(lastBatch.globeBuiltComplete, true, 'SVO should converge completely at res=512');
  assert.equal(lastBatch.hideMacro, true, 'hideMacro must be true after root globe completes');

  // Verify strict non-overlapping dyadic partition invariant in desiredKeys
  const verifyNonOverlapping = (keys: Set<string>) => {
    const keySet = keys;
    for (const kStr of keySet) {
      const [smStr, coords] = kStr.split(':');
      const sm = Number(smStr);
      const [cx, cy, cz] = coords.split(',').map(Number);
      let ax = cx;
      let ay = cy;
      let az = cz;
      for (let asm = sm * 2; asm <= 1024; asm *= 2) {
        ax = Math.floor(ax / 2);
        ay = Math.floor(ay / 2);
        az = Math.floor(az / 2);
        const ancKey = `${asm}:${ax},${ay},${az}`;
        assert.equal(
          keySet.has(ancKey),
          false,
          `Overlapping SVO desiredKeys detected: ${kStr} and ancestor ${ancKey}`,
        );
      }
    }
  };

  verifyNonOverlapping(lastBatch.desiredKeys);
  assert.ok(lastBatch.desiredKeys.size > 100, 'Expected non-empty desiredKeys cut');

  // Move focus & camera to another hemisphere/direction and verify hideMacro stays true permanently
  const surfX = planet.findSurfaceRadiusAlongRay(1, 0, 0);
  const movedBatch = planet.streamHighResAround(surfX, 0, 0, 'blocky', 48, 12);
  assert.equal(movedBatch.globeBuiltComplete, true);
  assert.equal(movedBatch.hideMacro, true);
  verifyNonOverlapping(movedBatch.desiredKeys);

  // Verify seam-sealing emits extra geometry in both blocky (boundary caps) and smooth (skirts) modes
  let testChunk = null;
  for (const ch of planet.sparseChunks.values()) {
    if (!ch.isEmpty && ch.scaleMult <= 8) {
      testChunk = ch;
      break;
    }
  }
  assert.ok(testChunk !== null, 'Expected a non-empty surface sparse chunk');

  const smoothNoSeam = planet.extractSparseChunkMesh(testChunk!, false, 0);
  const smoothAllSeam = planet.extractSparseChunkMesh(testChunk!, false, 0b111111);
  assert.ok(
    smoothAllSeam.vertexCount > smoothNoSeam.vertexCount,
    `Expected smooth T-junction skirts to add vertices (${smoothAllSeam.vertexCount} > ${smoothNoSeam.vertexCount})`,
  );

  const blockyNoSeam = planet.extractSparseChunkMesh(testChunk!, true, 0);
  const blockyAllSeam = planet.extractSparseChunkMesh(testChunk!, true, 0b111111);
  assert.ok(
    blockyAllSeam.vertexCount > blockyNoSeam.vertexCount,
    `Expected blocky boundary caps to add vertices (${blockyAllSeam.vertexCount} > ${blockyNoSeam.vertexCount})`,
  );
});

test('Forced LOD 0 disables concentric LOD degradation across viewport and scales LOD 1/2 limits cleanly', () => {
  const planet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 512009,
    radius: 13.0,
    voxelRadius: 512,
  });
  const sy = planet.findSurfaceRadiusAlongRay(0, 1, 0);

  // Forced LOD 0 at close-up view (camDist=1.8m -> ~102 blocks across view < 360) must render 100% 1:1 native in viewport
  let batch;
  for (let pass = 0; pass < 70; pass++) {
    batch = planet.streamHighResAround(
      0,
      sy,
      0,
      'blocky',
      64,
      1.8,
      [0, sy + 1.8, 0],
      [0, -1, 0],
      { lodMode: 0, lod0Dist: 38 },
    );
    if (batch.pendingTotal === 0) break;
  }
  assert.ok(batch && batch.desiredKeys.size > 200);

  let nativeInView = 0;
  let coarserInView = 0;
  for (const key of batch!.desiredKeys) {
    const ch = planet.sparseChunks.get(key);
    if (!ch) continue;
    const cx = ch.originX + 4 * ch.stepSize;
    const cy = ch.originY + 4 * ch.stepSize;
    const cz = ch.originZ + 4 * ch.stepSize;
    if (Math.hypot(cx, cy - sy, cz) <= 1.8) {
      if (ch.scaleMult === 1) nativeInView++;
      else coarserInView++;
    }
  }
  assert.ok(nativeInView > 150, `Expected dense 1:1 native chunks filling viewport, got ${nativeInView}`);
  assert.equal(coarserInView, 0, `Expected zero coarser blocks inside LOD0 viewport, got ${coarserInView}`);

  // Verify LOD 2 mode constrains leaf granularity to scaleMult >= 4
  const planetLod2 = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 512009,
    radius: 13.0,
    voxelRadius: 512,
  });
  let lod2Batch;
  for (let pass = 0; pass < 35; pass++) {
    lod2Batch = planetLod2.streamHighResAround(
      0,
      sy,
      0,
      'blocky',
      64,
      1.8,
      [0, sy + 1.8, 0],
      [0, -1, 0],
      { lodMode: 2, lod0Dist: 38 },
    );
    if (lod2Batch.pendingTotal === 0) break;
  }
  let minScaleSeen = Infinity;
  for (const key of lod2Batch!.desiredKeys) {
    const ch = planetLod2.sparseChunks.get(key);
    if (ch && ch.scaleMult < minScaleSeen) minScaleSeen = ch.scaleMult;
  }
  assert.ok(minScaleSeen >= 4, `Expected LOD 2 mode minimum scaleMult >= 4, got ${minScaleSeen}`);
});

test('Detail Camera optics prevent surface penetration, preserve depth precision, and Landing descent eases cleanly to touchdown', () => {
  const baseRadius = 13.0;
  const nativeVoxelSize = baseRadius / 500_000_000;

  // Even when zoomed to micron voxel spacing, physicalDist never collapses inside voxels
  const macroOpt = computeDetailCameraOptics(20.0, baseRadius, nativeVoxelSize, 55);
  assert.ok(Math.abs(macroOpt.fovDeg - 55) < 0.01);
  assert.ok(macroOpt.physicalDist >= macroOpt.effectiveStreamDist - 1e-9);

  const microOpt = computeDetailCameraOptics(nativeVoxelSize * 2, baseRadius, nativeVoxelSize, 55);
  assert.ok(
    microOpt.physicalDist >= baseRadius * 0.0015 - 1e-9,
    `Expected physical standoff >= surface safety floor, got ${microOpt.physicalDist}`,
  );
  assert.ok(
    microOpt.fovDeg < 15,
    `Expected telephoto FOV < 15° under extreme magnification, got ${microOpt.fovDeg}`,
  );
  assert.ok(
    microOpt.magnification > macroOpt.magnification * 100,
    `Expected substantial detail magnification, got ${microOpt.magnification}`,
  );
  assert.ok(
    microOpt.effectiveStreamDist <= nativeVoxelSize * 2.1,
    `Expected SVO stream distance to stay tied to zoom target, got ${microOpt.effectiveStreamDist}`,
  );

  // Depth-buffer clip planes must maintain safe far/near ratio (< 2.5e5) at telephoto micro standoff
  const clips = computeSafeClipPlanes(
    microOpt.physicalDist,
    microOpt.physicalDist,
    baseRadius,
    microOpt.fovDeg,
  );
  assert.ok(clips.near > 0 && clips.far > clips.near);
  assert.ok(
    clips.far / clips.near <= 2.5e5,
    `Expected safe 24-bit depth ratio far/near <= 2.5e5, got ${clips.far / clips.near}`,
  );

  // Landing descent eases monotonically from orbit pose down to eye height looking toward horizon
  const startPos: [number, number, number] = [0, 32, 18];
  const sitePos: [number, number, number] = [0, 13, 0];
  const endPos: [number, number, number] = [0, 14.65, 0];
  const endLook: [number, number, number] = [0, 14.65, -8];

  const p0 = evaluateLandingDescentPose(0, startPos, endPos, sitePos, endLook);
  assert.equal(p0.done, false);
  assert.deepEqual(p0.pos, startPos);
  assert.deepEqual(p0.look, sitePos);

  const pMid = evaluateLandingDescentPose(0.5, startPos, endPos, sitePos, endLook);
  assert.equal(pMid.done, false);
  // Cubic ease-out at t=0.5 reaches 87.5% of trajectory while look begins sweeping toward horizon
  assert.ok(pMid.pos[1] < 18 && pMid.pos[1] > 14.65);

  const pEnd = evaluateLandingDescentPose(1.0, startPos, endPos, sitePos, endLook);
  assert.equal(pEnd.done, true);
  assert.deepEqual(pEnd.pos, endPos);
  assert.deepEqual(pEnd.look, endLook);
});

test('Spherical camera parallel transport, radial jitter stabilizer, and core up-guard remain jitter-free across axes and planet center', () => {
  // Walk a great-circle trajectory passing directly across |up.x| = 0.85, (1,0,0), and poles (0,±1,0)
  let fwd: [number, number, number] = [0, 0, -1];
  const steps = 180;
  for (let i = 0; i <= steps; i++) {
    const theta = (i / steps) * Math.PI * 2;
    // Tilted great circle hitting both X-axis (±1,0,0) and high Y/Z latitudes
    const up: [number, number, number] = [
      Math.cos(theta),
      Math.sin(theta) * 0.72,
      Math.sin(theta) * 0.694,
    ];
    const basis = transportCameraForwardOnSphere(up, fwd, 0.01);
    const fLen = Math.hypot(basis.forward[0], basis.forward[1], basis.forward[2]);
    const rLen = Math.hypot(basis.right[0], basis.right[1], basis.right[2]);
    assert.ok(Math.abs(fLen - 1) < 1e-5, `forward not unit: ${fLen}`);
    assert.ok(Math.abs(rLen - 1) < 1e-5, `right not unit: ${rLen}`);

    const uLen = Math.hypot(up[0], up[1], up[2]);
    const dotFU =
      (basis.forward[0] * up[0] + basis.forward[1] * up[1] + basis.forward[2] * up[2]) / uLen;
    assert.ok(Math.abs(dotFU) < 1e-5, `forward not tangent to sphere: ${dotFU}`);

    // Continuity check: adjacent steps never snap or flip (dot > 0.96 even with small yaw + curve step)
    const dotStep =
      basis.forward[0] * fwd[0] + basis.forward[1] * fwd[1] + basis.forward[2] * fwd[2];
    assert.ok(dotStep > 0.96, `Camera forward discontinuity detected at step ${i}: dot=${dotStep}`);
    fwd = basis.forward;
  }

  // Radial stabilizer damps high-frequency vertical ground bumps while tracking horizontal movement closely
  const prevAnchor: [number, number, number] = [0, 14.0, 0];
  const bumpedTarget: [number, number, number] = [1.0, 14.5, 0];
  const damped = stabilizeRadialAnchor(prevAnchor, bumpedTarget, [0, 1, 0], 0.2, 0.9);
  assert.ok(Math.abs(damped[0] - 0.9) < 1e-6, `Expected fast tangent tracking ~0.9, got ${damped[0]}`);
  assert.ok(Math.abs(damped[1] - 14.1) < 1e-6, `Expected damped radial tracking ~14.1, got ${damped[1]}`);

  // Core up-guard freezes up vector inside tunnel core (r < guard) and recovers outside
  const lockedCore = resolveSphericalCoreUp([0.05, -0.02, 0.01], [0, 1, 0], 0.85);
  assert.deepEqual(lockedCore, [0, 1, 0]);
  const outsideCore = resolveSphericalCoreUp([0, -5, 0], [0, 1, 0], 0.85);
  assert.ok(outsideCore[1] < -0.99);
});

test('Through-planet laser/tunnel piercing punches clean tunnels through core on macro and >1B^3 SVO worlds, plus paint, extrude, and drain', () => {
  // 1. Macro grid through-planet piercing
  const macro = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 18, radius: 13 });
  const R = macro.baseRadius;
  const solidBefore = macro.sampleDensity(0, 0, 0);
  assert.ok(solidBefore > 0, `Planet core should initially be solid, got ${solidBefore}`);

  macro.applyBrush(0, R + 2, 0, 'laser', 2.4, 2.2, MaterialId.Air, {
    ex: 0,
    ey: -R - 2,
    ez: 0,
    shape: 'cylinder',
  });

  assert.ok(macro.sampleDensity(0, 0, 0) < 0, 'Core center should be carved hollow by through-planet laser');
  assert.ok(macro.sampleDensity(0, R, 0) < 0, 'North entry should be carved');
  assert.ok(macro.sampleDensity(0, -R, 0) < 0, 'South antipode exit should be carved');

  const rayThrough = macro.raycastTerrain(0, R + 5, 0, 0, -1, 0, R * 3.5);
  assert.equal(rayThrough.hit, false, 'Raycast straight down pierced bore axis should pass completely through planet');

  // 2. Paint preserves density while changing surface material; extrude builds rock outward
  const px = R;
  const py = 0;
  const pz = 0;
  const surfaceHit = macro.raycastTerrain(R + 8, 0, 0, -1, 0, 0, 20);
  assert.equal(surfaceHit.hit, true);
  const densBeforePaint = macro.sampleDensity(surfaceHit.x, surfaceHit.y, surfaceHit.z);
  macro.applyBrush(surfaceHit.x, surfaceHit.y, surfaceHit.z, 'paint', 2.0, 1.0, MaterialId.Crystal);
  const densAfterPaint = macro.sampleDensity(surfaceHit.x, surfaceHit.y, surfaceHit.z);
  assert.ok(Math.abs(densAfterPaint - densBeforePaint) < 1e-4, 'Paint tool must not deform terrain density');

  // Sample slightly inside surface after paint to check crystal material
  const innerMat = macro.sampleNearestMaterial(
    surfaceHit.x - surfaceHit.nx * 0.4,
    surfaceHit.y - surfaceHit.ny * 0.4,
    surfaceHit.z - surfaceHit.nz * 0.4,
  );
  assert.equal(innerMat, MaterialId.Crystal, 'Paint tool should repaint subsurface material to Crystal');

  // Extrude adds solid rock outside the previous surface
  const outX = px + 6;
  const probeOutX = surfaceHit.x + surfaceHit.nx * 1.1;
  const probeOutY = surfaceHit.y + surfaceHit.ny * 1.1;
  const probeOutZ = surfaceHit.z + surfaceHit.nz * 1.1;
  assert.ok(macro.sampleDensity(probeOutX, probeOutY, probeOutZ) < 0);
  macro.applyBrush(surfaceHit.x, surfaceHit.y, surfaceHit.z, 'extrude', 2.2, 2.0, MaterialId.Basalt, {
    ex: surfaceHit.x + surfaceHit.nx * 2.5,
    ey: surfaceHit.y + surfaceHit.ny * 2.5,
    ez: surfaceHit.z + surfaceHit.nz * 2.5,
    shape: 'cylinder',
  });
  assert.ok(
    macro.sampleDensity(probeOutX, probeOutY, probeOutZ) > 0,
    `Extrude cylinder should add solid rock beyond surface (probe=${outX})`,
  );

  // 3. FluidSim.drainWithinRadius removes only nearby fluid
  const fluid = new FluidSim();
  fluid.spawnParticle(0, R + 1, 0);
  fluid.spawnParticle(0.5, R + 1, 0);
  fluid.spawnParticle(0, -R - 1, 0);
  const drained = fluid.drainWithinRadius(0, R + 1, 0, 2.0);
  assert.equal(drained, 2);
  assert.equal(fluid.activeCount, 1);

  // 4. High-res (>1B^3) SVO tunnel core piercing & interior mesh generation
  const svoPlanet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 512, radius: 13 });
  svoPlanet.applyBrush(0, 15, 0, 'tunnel', 2.4, 2.4, MaterialId.Air, {
    ex: 0,
    ey: -15,
    ez: 0,
    shape: 'cylinder',
  });
  assert.ok(svoPlanet.sampleDensity(0, 0, 0) < 0, 'SVO planet core should be hollow inside tunnel');
  assert.ok(svoPlanet.sampleDensity(2.6, 0, 0) > 0, 'SVO planet core outside tunnel wall stays solid');

  // Stream SVO chunks directly around the core (0,0,0) and confirm tunnel walls emit triangles
  let coreVerts = 0;
  for (let pass = 0; pass < 12; pass++) {
    const batch = svoPlanet.streamHighResAround(0, 0, 0, 'smooth', 64, 4.0, [0, 0, 0], [0, -1, 0], {
      lodMode: 0,
      lod0Dist: 38,
    });
    for (const m of batch.rebuiltMeshes) {
      coreVerts += m.mesh.vertexCount;
    }
    if (batch.pendingTotal === 0) break;
  }
  assert.ok(coreVerts > 0, `Expected SVO core tunnel walls to generate mesh vertices near (0,0,0), got ${coreVerts}`);
});

test('Tool registry (30+ tools & custom creation), crater/volcano/quake/rimMaterial primitives, fluid impulses, and thermal hotspots', () => {
  // 1. Built-in tool catalog completeness & custom tool creation / overrides
  assert.ok(BUILTIN_TOOLS.length >= 30, `Expected at least 30 built-in tools, got ${BUILTIN_TOOLS.length}`);
  const requiredIds = [
    'megaLaser',
    'continuousLaser',
    'explosion',
    'burn',
    'magma',
    'lightning',
    'meteor',
    'nuke',
    'worm',
  ];
  for (const id of requiredIds) {
    assert.ok(
      BUILTIN_TOOLS.some((t) => t.id === id),
      `Expected built-in tool '${id}' to exist in BUILTIN_TOOLS`,
    );
  }

  const customTool = createCustomToolTemplate('nuke', { name: '自定义聚变核弹' });
  assert.equal(customTool.isCustom, true);
  assert.equal(customTool.group, 'custom');
  assert.equal(customTool.name, '自定义聚变核弹');
  assert.equal(customTool.attributes.behavior, 'nuke');

  const resolvedOverridden = resolveToolDefinition(
    'megaLaser',
    [customTool],
    { megaLaser: { radiusMult: 3.1, thermalDeltaC: 2400 } },
  );
  assert.equal(resolvedOverridden.attributes.radiusMult, 3.1);
  assert.equal(resolvedOverridden.attributes.thermalDeltaC, 2400);

  const resolvedCustom = resolveToolDefinition(customTool.id, [customTool], {});
  assert.equal(resolvedCustom.id, customTool.id);
  assert.equal(resolvedCustom.name, '自定义聚变核弹');

  // 2. VoxelPlanet crater, volcano, quake & rimMaterial on macro grid
  const R = 13;
  const macro = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 32, radius: R });
  const surfaceHit = macro.raycastTerrain(0, R + 8, 0, 0, -1, 0, 20);
  assert.ok(surfaceHit.hit, 'Raycast should hit north pole surface');

  // Crater: hollows pit center while depositing floor & rim basalt
  macro.applyBrush(surfaceHit.x, surfaceHit.y, surfaceHit.z, 'crater', 3.2, 2.6, MaterialId.Basalt, {
    rimMaterial: MaterialId.Basalt,
    floorMaterial: MaterialId.Basalt,
  });
  const pitCheckY = surfaceHit.y + 0.1;
  assert.ok(macro.sampleDensity(surfaceHit.x, pitCheckY, surfaceHit.z) < 0, 'Crater should excavate pit center');

  // Laser with rimMaterial chars surrounding wall to Basalt
  const laserHit = macro.raycastTerrain(0, -R - 8, 0, 0, 1, 0, 20);
  assert.ok(laserHit.hit);
  macro.applyBrush(laserHit.x, laserHit.y, laserHit.z, 'laser', 1.5, 2.0, MaterialId.Air, {
    ex: laserHit.x,
    ey: laserHit.y + 6,
    ez: laserHit.z,
    shape: 'cylinder',
    rimMaterial: MaterialId.Basalt,
  });
  assert.ok(macro.sampleDensity(laserHit.x, laserHit.y + 2.0, laserHit.z) < 0, 'Laser channel should be hollowed');

  // Volcano at equatorial east pole builds a positive cone above surface
  const eastHit = macro.raycastTerrain(R + 8, 0, 0, -1, 0, 0, 20);
  assert.ok(eastHit.hit);
  const aboveVolcanoX = eastHit.x + 1.4;
  macro.applyBrush(eastHit.x, eastHit.y, eastHit.z, 'volcano', 3.0, 2.8, MaterialId.Basalt, {
    rimMaterial: MaterialId.Basalt,
  });
  assert.ok(
    macro.sampleDensity(aboveVolcanoX, eastHit.y, eastHit.z) > 0,
    'Volcano cone should raise solid terrain above original equator surface',
  );

  // Quake applies jagged displacement & preserves non-NaN density
  macro.applyBrush(0, 0, -R, 'quake', 3.5, 1.5, MaterialId.Stone);
  const quakeSample = macro.sampleDensity(0, 0, -R);
  assert.ok(Number.isFinite(quakeSample));

  // SVO (>1B^3) crater operation also records and hollows center
  const svo = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 512, radius: R });
  svo.applyBrush(0, R, 0, 'crater', 3.2, 2.8, MaterialId.Basalt, {
    rimMaterial: MaterialId.Basalt,
    floorMaterial: MaterialId.Basalt,
  });
  assert.ok(svo.sampleDensity(0, R + 0.2, 0) < 0, 'SVO crater pit center should be carved');

  // 3. FluidSim radial explosion impulse & swirl vortex
  const fluid = new FluidSim();
  fluid.spawnParticle(1.0, R + 1, 0, 0, 0, 0);
  const blasted = fluid.applyRadialImpulse(0, R + 1, 0, 4.0, 8.0, 3.0);
  assert.equal(blasted, 1);
  assert.ok(fluid.vx[0] > 0.5 && fluid.vy[0] > 0.5, 'Explosion impulse should accelerate fluid outward and upward');

  const swirled = fluid.applySwirlVortex(0, R + 1, 0, 0, 1, 0, 5.0, 6.0, 2.0);
  assert.equal(swirled, 1);
  assert.ok(Math.abs(fluid.vz[0]) > 0.1, 'Vortex should impart tangential swirl velocity around Y axis');

  // 4. Thermal hotspots heat the planetary field smoothly and decay
  const hotspots = [{ x: 0, y: R, z: 0, radius: 5.0, deltaC: 900, decayPerSec: 120 }];
  const deltaCenter = computeHotspotDeltaC(0, R, 0, hotspots);
  const deltaFar = computeHotspotDeltaC(0, -R, 0, hotspots);
  assert.ok(deltaCenter > 850);
  assert.equal(deltaFar, 0);

  const coolSample = sampleThermalField(0, R, 0, R, [0, 1, 0], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG, 0, MaterialId.Soil, 0, 0);
  const hotSample = sampleThermalField(0, R, 0, R, [0, 1, 0], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG, 0, MaterialId.Soil, 0, deltaCenter);
  assert.ok(hotSample.tempC > coolSample.tempC + 800);
  assert.equal(hotSample.regime, '地热熔岩带');
});

test('Director choreography (6K/165fps presets, micro-to-planet zoom, 360 orbit, surface flyover, keyframe spline) & WebM/TAR muxing', () => {
  // 1. Resolution (6K) & FPS (165) presets + frame count math
  const p6k = RESOLUTION_PRESETS.find((r) => r.id === '6k');
  const p6kDci = RESOLUTION_PRESETS.find((r) => r.id === '6k-dci');
  assert.ok(p6k && p6k.width === 5760 && p6k.height === 3240);
  assert.ok(p6kDci && p6kDci.width === 6144 && p6kDci.height === 3456);
  assert.ok(FPS_PRESETS.includes(165) && FPS_PRESETS.includes(240));

  const defaultPlan = createDefaultDirectorPlan();
  assert.equal(defaultPlan.width, 5760);
  assert.equal(defaultPlan.height, 3240);
  assert.equal(defaultPlan.fps, 165);
  assert.equal(computePlanFrameCount(defaultPlan), 6 * 165);

  const R = 13.0;
  const nativeVoxelSize = R / 500_000_000;
  const anchor: DirectorSceneAnchor = {
    baseRadius: R,
    nativeVoxelSize,
    targetPoint: [0, R, 0],
    targetNormal: [0, 1, 0],
    currentPos: [0, R * 2.5, 0],
    currentLookAt: [0, 0, 0],
    currentUp: [0, 1, 0],
    currentFovDeg: 52,
    sampleSurfaceRadius: (dx, dy, dz) => R + 0.4 * Math.sin(dx * 3 + dy * 2 - dz),
  };

  // 2. micro_to_planet: log-space streamDist strictly increases & transitions from telephoto micro to wide planet
  const microStart = evaluateDirectorPose(defaultPlan, 0, anchor);
  const microMid = evaluateDirectorPose(defaultPlan, 0.5, anchor);
  const microEnd = evaluateDirectorPose(defaultPlan, 1, anchor);

  assert.ok(
    microStart.streamDist <= nativeVoxelSize * 2.5,
    `Expected start streamDist near native voxel (~${nativeVoxelSize * 2}), got ${microStart.streamDist}`,
  );
  assert.ok(microMid.streamDist > microStart.streamDist * 100, 'Mid shot should pull far away from 1:1 voxel');
  assert.ok(microEnd.streamDist > R * 2.0, `Expected macro end distance > 2R, got ${microEnd.streamDist}`);
  assert.ok(microStart.fovDeg < 15, `Expected telephoto zoom at micro voxel end, got ${microStart.fovDeg}`);
  assert.ok(Math.abs(microEnd.fovDeg - defaultPlan.baseFovDeg) < 1.0);
  assert.ok(Math.abs(Math.hypot(...microMid.up) - 1) < 1e-4, 'Pose up vector must stay unit length');

  // 3. orbit_360: completes full 360° revolution back to same horizontal azimuth & sweeps sunlight
  const orbitPlan = { ...defaultPlan, action: 'orbit_360' as const, orbitSweepDeg: 360, sunSweepDeg: 90 };
  const orb0 = evaluateDirectorPose(orbitPlan, 0, anchor);
  const orbHalf = evaluateDirectorPose(orbitPlan, 0.5, anchor);
  const orb1 = evaluateDirectorPose(orbitPlan, 1, anchor);
  assert.ok(orb0.position[0] * orbHalf.position[0] + orb0.position[2] * orbHalf.position[2] < 0, 'Halfway through 360 orbit must be on opposite side');
  assert.ok(Math.hypot(orb0.position[0] - orb1.position[0], orb0.position[1] - orb1.position[1], orb0.position[2] - orb1.position[2]) < 1e-3, '360 orbit should close loop seamlessly');
  assert.equal(orb1.sunAzimuthDeltaDeg, 90);

  // 4. surface_flyover: maintains altitude clearance above sampled terrain height
  const flyPlan = { ...defaultPlan, action: 'surface_flyover' as const, planetEndDistMult: 1.35 };
  const flyPose = evaluateDirectorPose(flyPlan, 0.4, anchor);
  const dirLen = Math.hypot(...flyPose.position);
  const nx = flyPose.position[0] / dirLen;
  const ny = flyPose.position[1] / dirLen;
  const nz = flyPose.position[2] / dirLen;
  const groundR = anchor.sampleSurfaceRadius!(nx, ny, nz);
  assert.ok(dirLen > groundR + 1.0, `Expected flyover clearance above terrain (${groundR}), got r=${dirLen}`);

  // 5. keyframe_path: Catmull-Rom passes smoothly through captured keyframes
  const kfPlan = {
    ...defaultPlan,
    action: 'keyframe_path' as const,
    keyframes: [
      { id: '1', label: 'KF1', position: [0, 20, 0] as [number, number, number], lookAt: [0, 0, 0] as [number, number, number], up: [0, 1, 0] as [number, number, number], fovDeg: 40 },
      { id: '2', label: 'KF2', position: [20, 10, 10] as [number, number, number], lookAt: [0, 0, 0] as [number, number, number], up: [0, 1, 0] as [number, number, number], fovDeg: 55 },
      { id: '3', label: 'KF3', position: [0, 0, 25] as [number, number, number], lookAt: [0, 0, 0] as [number, number, number], up: [0, 1, 0] as [number, number, number], fovDeg: 65 },
    ],
  };
  const kfStart = evaluateDirectorPose(kfPlan, 0, anchor);
  const kfEnd = evaluateDirectorPose(kfPlan, 1, anchor);
  assert.ok(Math.hypot(kfStart.position[0] - 0, kfStart.position[1] - 20, kfStart.position[2] - 0) < 1e-4);
  assert.ok(Math.hypot(kfEnd.position[0] - 0, kfEnd.position[1] - 0, kfEnd.position[2] - 25) < 1e-4);

  // 6. WebmMuxer produces valid EBML + WebM VP9 container at 5760x3240 @ 165fps
  const muxer = new WebmMuxer({ width: 5760, height: 3240, fps: 165, codec: 'V_VP9' });
  const frameStepUs = 1_000_000 / 165;
  for (let i = 0; i < 6; i++) {
    const dummyChunk = new Uint8Array(64).fill(0x2a + i);
    muxer.addVideoChunk(dummyChunk, Math.round(i * frameStepUs), i % 3 === 0);
  }
  const webmBytes = muxer.finalize();
  // Starts with EBML Header ID 0x1A 0x45 0xDF 0xA3
  assert.deepEqual(Array.from(webmBytes.subarray(0, 4)), [0x1a, 0x45, 0xdf, 0xa3]);
  const ascii = new TextDecoder('latin1').decode(webmBytes);
  assert.ok(ascii.includes('webm'), 'WebM EBML DocType should be webm');
  assert.ok(ascii.includes('V_VP9'), 'WebM Tracks should declare V_VP9');
  assert.ok(webmBytes.length > 450, 'Muxed WebM output should contain header, tracks, and frame blocks');

  // 7. buildTarArchive emits 512-byte ustar aligned archive with EOF padding
  const tar = buildTarArchive([
    { name: 'frame_00001.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47]) },
    { name: 'frame_00002.png', data: new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]) },
  ]);
  assert.equal(tar.length % 512, 0);
  const tarHeaderText = new TextDecoder('latin1').decode(tar.subarray(0, 265));
  assert.ok(tarHeaderText.startsWith('frame_00001.png'));
  assert.ok(tarHeaderText.includes('ustar'));
});

test('Tractor Beam tool registry, ray/drag-plane math, Newtonian gravity load & sag coupling, and SPH tidal fluid stretch', () => {
  // 1. Tool registry & custom template support
  const tractorDef = BUILTIN_TOOLS.find((t) => t.id === 'tractorBeam');
  assert.ok(tractorDef, 'tractorBeam tool should be registered in BUILTIN_TOOLS');
  assert.equal(tractorDef.iconName, 'magnet');
  assert.equal(tractorDef.attributes.behavior, 'tractorBeam');
  const tractorPreset = TOOL_BEHAVIOR_PRESETS.find((p) => p.behavior === 'tractorBeam');
  assert.equal(tractorPreset?.defaultIcon, 'magnet');

  const customTractor = createCustomToolTemplate('tractorBeam', { name: '重型潮汐牵引器' });
  assert.equal(customTractor.attributes.behavior, 'tractorBeam');
  assert.equal(customTractor.isCustom, true);

  // 2. Ray-point proximity & camera drag plane intersection
  const rayHit = computeRayPointDistanceSq(0, 25, 0, 0, -1, 0, 1.2, 14, 0);
  assert.equal(rayHit.hit, true);
  assert.ok(Math.abs(rayHit.t - 11) < 1e-6);
  assert.ok(Math.abs(rayHit.distSq - 1.44) < 1e-6);

  const dragPt = { x: 0, y: 0, z: 0 };
  const planeOk = intersectCursorWithDragPlane(
    0,
    30,
    0,
    0.2,
    -1,
    0,
    0,
    15,
    0,
    0,
    -1,
    0,
    2,
    100,
    13,
    dragPt,
  );
  assert.equal(planeOk, true);
  assert.ok(Math.abs(dragPt.y - 15) < 1e-4);
  assert.ok(Math.abs(dragPt.x - 3.0) < 1e-4);

  // 3. Newtonian inverse-square & Shell Theorem load + realistic gravitational sag
  const R = DEFAULT_PLANET_RADIUS;
  const g1Params = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const g0Params = { referenceRadius: R, surfaceGravity: 0 };
  const g3Params = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY * 3 };

  const beamParams = {
    planetRadius: R,
    beamPower: 1.8,
    gravityCompFactor: 0.44,
    maxAccelG: 5.8,
    massKg: 2.0,
  };
  const out0 = { fx: 0, fy: 0, fz: 0, beamForceN: 0, gravityWeightN: 0, localGravityMs2: 0, loadRatio: 0, saturated: false };
  const out1 = { ...out0 };
  const out3 = { ...out0 };

  // At rest in equilibrium below target: 0g needs 0 force at target; 3g demands ~3x gravityWeightN than 1g
  computeTractorSpringForce(0, R, 0, 0, 0, 0, 0, R, 0, 0, 0, 0, g0Params, beamParams, 1.0, out0);
  assert.equal(out0.gravityWeightN, 0);
  assert.ok(out0.beamForceN < 1e-6);

  // Simulate steady hover integration under 0g vs 1g vs 3g toward target at (0, R + 3, 0)
  const simulateHoverY = (gp: { referenceRadius: number; surfaceGravity: number }) => {
    let py = R + 3;
    let vy = 0;
    const res = { ...out0 };
    const gv = { x: 0, y: 0, z: 0 };
    const dt = 0.015;
    for (let s = 0; s < 160; s++) {
      computeGravityVector(0, py, 0, gp, gv);
      computeTractorSpringForce(0, py, 0, 0, vy, 0, 0, R + 3, 0, 0, 0, 0, gp, beamParams, 1.0, res);
      vy += (gv.y + res.fy / beamParams.massKg) * dt;
      py += vy * dt;
    }
    return { steadyY: py, res };
  };

  const sim0 = simulateHoverY(g0Params);
  const sim1 = simulateHoverY(g1Params);
  const sim3 = simulateHoverY(g3Params);
  const sag0 = R + 3 - sim0.steadyY;
  const sag1 = R + 3 - sim1.steadyY;
  const sag3 = R + 3 - sim3.steadyY;
  assert.ok(Math.abs(sag0) < 1e-4, `Expected zero gravitational sag in 0g, got ${sag0}`);
  assert.ok(sag1 > 0.01, `Expected downward gravitational sag in 1g, got ${sag1}`);
  assert.ok(sag3 > sag1 * 2.2, `Expected 3g sag (${sag3}) > 2.2x 1g sag (${sag1})`);

  // Inverse-square weight attenuation at 2*R0 altitude vs surface R0, and Shell Theorem inside (0.5*R0)
  computeTractorSpringForce(0, R, 0, 0, 0, 0, 0, R, 0, 0, 0, 0, g1Params, beamParams, 1.0, out1);
  computeTractorSpringForce(0, R * 2, 0, 0, 0, 0, 0, R * 2, 0, 0, 0, 0, g1Params, beamParams, 1.0, out3);
  assert.ok(Math.abs(out3.gravityWeightN - out1.gravityWeightN / 4) < 1e-3, 'Gravity weight at 2*R0 must drop by 1/4');

  const outInner = { ...out0 };
  computeTractorSpringForce(0, R * 0.5, 0, 0, 0, 0, 0, R * 0.5, 0, 0, 0, 0, g1Params, beamParams, 1.0, outInner);
  assert.ok(Math.abs(outInner.gravityWeightN - out1.gravityWeightN * 0.5) < 1e-3, 'Shell theorem inside at 0.5*R0 halves weight');

  const escNear = summarizeEscapeStatus(0, R + 2, 0, computeEscapeVelocity(R + 2, g1Params) * 0.9, g1Params);
  assert.equal(escNear.nearEscape, true);

  // 4. Stretch interpolation + FluidSim real-time upward lifting, tidal elongation & release drop
  const stretchPt0 = evaluateStretchedAnchorPoint(0, 14, 0, 0, 22, 0, 0, 0.72, { x: 0, y: 0, z: 0 });
  const stretchPt1 = evaluateStretchedAnchorPoint(0, 14, 0, 0, 22, 0, 1, 0.72, { x: 0, y: 0, z: 0 });
  assert.ok(stretchPt1.y - stretchPt0.y > 5.0);

  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  const fluid = new FluidSim();
  for (let k = 0; k < 28; k++) {
    fluid.spawnParticle(
      (k % 5 - 2) * 0.25,
      R + 0.8 + Math.floor(k / 5) * 0.22,
      ((k % 3) - 1) * 0.25,
    );
  }
  const captured = fluid.captureParticlesForTractor(0, R + 1.2, 0, 3.0, 0, 1, 0, 64);
  assert.equal(captured, 28);

  let minU = 1;
  let maxU = 0;
  for (let i = 0; i < fluid.activeCount; i++) {
    if (fluid.tractorStretchU[i] < minU) minU = fluid.tractorStretchU[i];
    if (fluid.tractorStretchU[i] > maxU) maxU = fluid.tractorStretchU[i];
  }
  assert.ok(maxU - minU > 0.75, 'Captured particles should span [0, 1] along stretch axis');

  // Step fluid upward while dragging tractor beam high above planet surface
  for (let s = 0; s < 35; s++) {
    const progress = s / 34;
    const headY = R + 2.0 + progress * 7.5;
    const anchorY = R + 1.2 + progress * 2.5;
    fluid.step(0.02, planet, g1Params, 2, {
      anchorX: 0,
      anchorY,
      anchorZ: 0,
      targetX: 0,
      targetY: headY,
      targetZ: 0,
      dragVelX: 0,
      dragVelY: 6.0,
      dragVelZ: 0,
      radius: 3.0,
      beamPower: 2.8,
      stretchStrength: 0.74,
    });
  }

  let avgYDragged = 0;
  let minYLifted = Infinity;
  let maxYLifted = -Infinity;
  for (let i = 0; i < fluid.activeCount; i++) {
    avgYDragged += fluid.py[i];
    if (fluid.py[i] < minYLifted) minYLifted = fluid.py[i];
    if (fluid.py[i] > maxYLifted) maxYLifted = fluid.py[i];
  }
  avgYDragged /= fluid.activeCount;
  assert.ok(avgYDragged > R + 3.0, `Expected fluid plume lifted above R+3 (${R + 3}), got ${avgYDragged}`);
  assert.ok(maxYLifted - minYLifted > 1.8, `Expected tidal elongation span > 1.8m, got ${maxYLifted - minYLifted}`);
  assert.ok(fluid.tractorTotalBeamForceN > 0 && fluid.tractorTotalGravityWeightN > 0);

  // Release beam: particles must fall back toward planet under Newtonian gravity
  fluid.releaseTractorCapture();
  assert.equal(fluid.tractorCapturedCount, 0);
  for (let s = 0; s < 55; s++) {
    fluid.step(0.02, planet, g1Params, 2, null);
  }
  let avgYDropped = 0;
  for (let i = 0; i < fluid.activeCount; i++) {
    avgYDropped += fluid.py[i];
  }
  avgYDropped /= fluid.activeCount;
  assert.ok(avgYDropped < avgYDragged - 1.5, `Released water should fall back under gravity (${avgYDropped} < ${avgYDragged})`);
});

test('Director Capture normalizes WebGL2 bottom-up vs WebGPU top-down RGBA readback and forces opaque alpha', () => {
  const width = 2;
  const height = 3;
  // Synthetic 2x3 image where row 0 is red-ish (alpha=0!), row 1 is green-ish (alpha=128), row 2 is blue-ish (alpha=255)
  const src = new Uint8Array([
    10, 20, 30, 0,    40, 50, 60, 12,
    70, 80, 90, 128,  100, 110, 120, 200,
    130, 140, 150, 0, 160, 170, 180, 255,
  ]);

  // WebGPU readback (flipY = false): preserves row order, forces alpha = 255
  const webgpuOut = normalizeReadbackRgbaToTopDown(src, width, height, false);
  assert.equal(webgpuOut.length, width * height * 4);
  assert.equal(webgpuOut[0], 10);
  assert.equal(webgpuOut[3], 255);
  assert.equal(webgpuOut[7], 255);
  assert.equal(webgpuOut[11], 255);
  assert.equal(webgpuOut[16], 130);
  assert.equal(webgpuOut[19], 255);

  // WebGL2 readback (flipY = true): row 2 from bottom becomes row 0 at top, forces alpha = 255
  const reusableOut = new Uint8ClampedArray(width * height * 4);
  const webglOut = normalizeReadbackRgbaToTopDown(src, width, height, true, reusableOut);
  assert.equal(webglOut, reusableOut);
  assert.equal(webglOut[0], 130);
  assert.equal(webglOut[1], 140);
  assert.equal(webglOut[2], 150);
  assert.equal(webglOut[3], 255);
  assert.equal(webglOut[4], 160);
  assert.equal(webglOut[7], 255);
  // Middle row preserved
  assert.equal(webglOut[8], 70);
  assert.equal(webglOut[11], 255);
  // Original row 0 moved to bottom row 2
  assert.equal(webglOut[16], 10);
  assert.equal(webglOut[19], 255);

  const lumaStats = analyzeRgbaFrameLuma(webglOut, 1);
  assert.equal(lumaStats.sampleCount, 6);
  assert.equal(lumaStats.nonZeroRgbSamples, 6);
  assert.equal(lumaStats.alphaMin, 255);
  assert.ok(lumaStats.meanLuma > 50);
});

test('Director offline simulation substepping runs uncapped physics across long/fast-forward frame intervals', () => {
  assert.deepEqual(computeOfflineSubsteps(0, 0.02), { subSteps: 0, subDt: 0 });
  assert.deepEqual(computeOfflineSubsteps(-0.5, 0.02), { subSteps: 0, subDt: 0 });

  // 30 FPS with 2.4x time scale => simDt = 0.08s => 4 substeps of 0.02s
  const plan = computeOfflineSubsteps(0.08, 0.02);
  assert.equal(plan.subSteps, 4);
  assert.ok(Math.abs(plan.subDt - 0.02) < 1e-9);
  assert.ok(Math.abs(plan.subSteps * plan.subDt - 0.08) < 1e-9);

  // Compare FluidSim multi-substepped 0.08s offline integration vs single clamped 0.03s tick
  const R = 14;
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };

  const fluidOffline = new FluidSim();
  const fluidClamped = new FluidSim();
  fluidOffline.spawnParticle(0, R + 6, 0);
  fluidClamped.spawnParticle(0, R + 6, 0);

  for (let frame = 0; frame < 10; frame++) {
    const { subSteps, subDt } = computeOfflineSubsteps(0.08, 0.02);
    for (let s = 0; s < subSteps; s++) {
      fluidOffline.step(subDt, planet, gParams, 2, null);
    }
    // Live clamped behavior used to cap dt at 0.03s
    fluidClamped.step(Math.min(0.08, 0.03), planet, gParams, 2, null);
  }

  // After 10 frames (0.8s elapsed vs 0.3s clamped), offline particle should have fallen noticeably further
  assert.ok(
    fluidOffline.py[0] < fluidClamped.py[0] - 0.5,
    `Offline substepped fluid (${fluidOffline.py[0]}) should advance full sim interval past clamped (${fluidClamped.py[0]})`,
  );
});

test('PerfMonitor classifies WebGPU vs WebGL2 downgrade states, software rasterizers, and GPU timer sources', () => {
  const hwWebGpu = classifyBackendDiagnostic({
    isWebGPUBackend: true,
    navigatorGpuAvailable: true,
    gpuTimestampSupported: true,
    adapterLabel: 'Apple M3 Max GPU',
    maxTextureDim: 16384,
  });
  assert.equal(hwWebGpu.backend, 'WebGPU');
  assert.equal(hwWebGpu.isDowngraded, false);
  assert.equal(hwWebGpu.downgradeSeverity, 'none');
  assert.equal(hwWebGpu.gpuTimestampSource, 'WebGPU timestamp-query');

  const webglFallback = classifyBackendDiagnostic({
    isWebGPUBackend: false,
    navigatorGpuAvailable: false,
    gpuTimestampSupported: true,
    adapterLabel: 'ANGLE (NVIDIA GeForce RTX 4080)',
  });
  assert.equal(webglFallback.backend, 'WebGL2');
  assert.equal(webglFallback.isDowngraded, true);
  assert.equal(webglFallback.downgradeSeverity, 'warn');
  assert.equal(webglFallback.isSoftwareRenderer, false);
  assert.equal(webglFallback.gpuTimestampSource, 'WebGL2 EXT_disjoint_timer_query');
  assert.ok(webglFallback.downgradeReason.includes('WebGL2'));

  const swiftshaderWebgl = classifyBackendDiagnostic({
    isWebGPUBackend: false,
    navigatorGpuAvailable: true,
    gpuTimestampSupported: false,
    adapterLabel: 'Google SwiftShader (ANGLE Vulkan)',
  });
  assert.equal(swiftshaderWebgl.backend, 'WebGL2');
  assert.equal(swiftshaderWebgl.isDowngraded, true);
  assert.equal(swiftshaderWebgl.isSoftwareRenderer, true);
  assert.equal(swiftshaderWebgl.downgradeSeverity, 'critical');
  assert.equal(swiftshaderWebgl.gpuTimestampSource, '不可用 (仅CPU提交计时)');
});

test('RollingPerfTracker computes GPU time, CPU stage breakdown, P95, and 1% low FPS across ring wrap', () => {
  const tracker = new RollingPerfTracker(16);
  for (let i = 0; i < 24; i++) {
    const spike = i === 18 ? 32 : 16;
    tracker.recordCpuFrame({
      frameIntervalMs: spike,
      cpuTickMs: 3.5,
      simStepMs: 1.2,
      meshBuildMs: 1.1,
      renderSubmitMs: 0.9,
    });
    tracker.recordGpuTime(i === 18 ? 14.5 : 4.2);
  }

  const history = tracker.getOrderedHistory();
  assert.equal(history.length, 16, 'Ring buffer must stay capped at capacity 16');

  const diag = classifyBackendDiagnostic({
    isWebGPUBackend: true,
    navigatorGpuAvailable: true,
    gpuTimestampSupported: true,
    adapterLabel: 'Test GPU',
  });
  const snap = tracker.buildSnapshot({
    backendInfo: diag,
    drawCalls: 42,
    renderPasses: 2,
    triangles: 120000,
    points: 0,
    lines: 120,
    geometriesCount: 88,
    texturesCount: 6,
    renderTargetsCount: 1,
    gpuMemoryBytes: 64 * 1024 * 1024,
    jsHeapUsedMb: 128.5,
    jsHeapLimitMb: 4096,
    pixelRatio: 2,
    canvasWidth: 2560,
    canvasHeight: 1440,
  });

  assert.ok(snap.gpuTimeMs !== null && snap.gpuTimeMs > 3.5 && snap.gpuTimeMs < 15);
  assert.equal(snap.gpuTimeLastMs, 4.2);
  assert.ok(snap.gpuTimeP95Ms !== null && snap.gpuTimeP95Ms >= 4.2);
  assert.ok(snap.frameTimeP95Ms >= 16);
  assert.ok(snap.fps1PercentLow <= snap.fps);
  assert.equal(snap.drawCalls, 42);
  assert.equal(snap.triangles, 120000);
  assert.equal(snap.history.length, 16);
});

test('RenderQuality presets & software fallback downgrade guard behave deterministically', () => {
  const highHw = buildRenderQualityConfig('high', false);
  assert.equal(highHw.preset, 'high');
  assert.equal(highHw.pbrEnhanced, true);
  assert.ok(highHw.pbrReliefDepth > 1.0);
  assert.equal(highHw.rayTracingMode, 'ssr');
  assert.equal(highHw.volumetricFog, true);
  assert.equal(highHw.atmoScattering, true);
  assert.equal(highHw.shadowQuality, 'high');

  // Software rasterizer auto-downgrades balanced/high to performance,
  // while still honoring explicit cinematic / offline_raytraced overrides.
  const highSw = buildRenderQualityConfig('high', true);
  assert.equal(highSw.preset, 'performance');
  assert.equal(highSw.rayTracingMode, 'off');
  assert.equal(highSw.volumetricFog, false);

  const offlineSw = buildRenderQualityConfig('offline_raytraced', true);
  assert.equal(offlineSw.preset, 'offline_raytraced');
  assert.ok(offlineSw.pbrReliefDepth >= 1.4);
  assert.equal(offlineSw.rayTracingMode, 'ssgi_ssr');
  assert.equal(offlineSw.volumetricSteps, 40);
  assert.equal(offlineSw.offlineAccumSamples, 4);
});

test('RenderQuality resolveDirectorOfflineQuality elevates live settings for time-for-quality offline rendering', () => {
  const livePerf = buildRenderQualityConfig('performance', false);
  assert.equal(livePerf.pbrReliefDepth, 0);
  const inherited = resolveDirectorOfflineQuality(livePerf, {
    overrideMode: 'inherit',
    accumSamples: 4,
  });
  assert.equal(inherited.rayTracingMode, 'off');
  assert.equal(inherited.offlineAccumSamples, 4);

  const elevated = resolveDirectorOfflineQuality(livePerf, {
    overrideMode: 'offline_raytraced',
    accumSamples: 8,
    rayTracing: true,
    volumetrics: true,
    shadowQuality: 'ultra',
    pbrEnhanced: true,
  });
  assert.equal(elevated.preset, 'offline_raytraced');
  assert.ok(elevated.pbrReliefDepth >= 1.4);
  assert.equal(elevated.rayTracingMode, 'ssgi_ssr');
  assert.equal(elevated.aoEnabled, true);
  assert.equal(elevated.volumetricFog, true);
  assert.equal(elevated.atmoScattering, true);
  assert.equal(elevated.shadowQuality, 'ultra');
  assert.equal(elevated.contactShadows, true);
  assert.equal(elevated.offlineAccumSamples, 8);

  const defPlan = createDefaultDirectorPlan();
  assert.ok(defPlan.offlineQuality);
  assert.deepEqual(defPlan.offlineQuality, createDefaultDirectorQuality());
});

test('RenderQuality shadow map sizing and tight dynamic frustum focusing tighten on close-up voxels', () => {
  assert.equal(resolveShadowMapSize('standard', 8192, false), 1024);
  assert.equal(resolveShadowMapSize('high', 8192, false), 2048);
  assert.equal(resolveShadowMapSize('ultra', 8192, false), 4096);
  // Clamped safely to hardware limit
  assert.equal(resolveShadowMapSize('ultra', 3000, false), 2048);
  assert.equal(resolveShadowMapSize('ultra', 8192, true), 2048);

  // Close-up voxel focus tightens halfSpan & shifts frustum center toward surface target
  const closeFrustum = computeTightShadowFrustum(13, 0.02, 0, 13, 0, 0.8, 'ultra');
  const orbitFrustum = computeTightShadowFrustum(13, 0.02, 0, 13, 0, 32, 'ultra');
  assert.ok(
    closeFrustum.halfSpan < orbitFrustum.halfSpan * 0.25,
    `Expected close frustum (${closeFrustum.halfSpan}) << orbit (${orbitFrustum.halfSpan})`,
  );
  assert.ok(closeFrustum.centerY > 10);
  assert.ok(Math.abs(orbitFrustum.centerY) < 1e-6);
});

test('RenderQuality Halton subpixel jittering and RGBA accumulator produce clean SSAA averages', () => {
  assert.equal(halton(1, 2), 0.5);
  assert.equal(halton(2, 2), 0.25);
  assert.equal(halton(3, 2), 0.75);

  const single = computeSubpixelJitterOffset(0, 1);
  assert.deepEqual(single, { offsetX: 0, offsetY: 0 });

  for (let i = 0; i < 8; i++) {
    const j = computeSubpixelJitterOffset(i, 8);
    assert.ok(j.offsetX >= -0.5 && j.offsetX <= 0.5);
    assert.ok(j.offsetY >= -0.5 && j.offsetY <= 0.5);
  }

  const acc = createRgbaAccumulator(2);
  accumulateRgbaSample(acc, new Uint8ClampedArray([10, 20, 30, 0, 100, 150, 200, 128]));
  accumulateRgbaSample(acc, new Uint8ClampedArray([20, 40, 50, 255, 120, 170, 220, 255]));
  const finalRgba = finalizeAccumulatedRgba(acc, 2);
  assert.deepEqual(Array.from(finalRgba), [15, 30, 40, 255, 110, 160, 210, 255]);
});

test('Character size controller keeps default eye well under atmosphere shell and scales monotonically across extreme 1e-12..1e12 range', () => {
  assert.equal(clampPlayerScale(undefined), DEFAULT_PLAYER_SCALE);
  assert.ok(MIN_PLAYER_SCALE <= 1e-12);
  assert.ok(MAX_PLAYER_SCALE >= 1e12);
  assert.equal(clampPlayerScale(1e-7), 1e-7);
  assert.equal(clampPlayerScale(1e6), 1e6);
  assert.equal(clampPlayerScale(1e-20), MIN_PLAYER_SCALE);
  assert.equal(clampPlayerScale(1e20), MAX_PLAYER_SCALE);

  const planetR = 13.0;
  const atmoScaleHeight = planetR * DEFAULT_ATMOS_CONFIG.scaleHeightRatio;
  const defM = computeCharacterScaleMetrics(1.0, DEFAULT_PLAYER_SCALE, 1.0, 0.02);
  assert.ok(
    defM.eyeHeight + defM.footRadius < atmoScaleHeight * 0.4,
    `Expected default player standing eye (${defM.eyeHeight + defM.footRadius}m) well under atmosphere scale height (${atmoScaleHeight}m)`,
  );

  const scales = [1e-12, 1e-7, 1e-4, 0.01, DEFAULT_PLAYER_SCALE, 1.0, 1e3, 1e6, 1e12];
  const metrics = scales.map((s) => computeCharacterScaleMetrics(1.0, s, 1.0, 0.02));
  for (let i = 1; i < metrics.length; i++) {
    const prev = metrics[i - 1];
    const curr = metrics[i];
    assert.ok(prev.charScale < curr.charScale, `charScale monotonic at ${scales[i]}`);
    assert.ok(prev.footRadius < curr.footRadius, `footRadius monotonic at ${scales[i]}`);
    assert.ok(prev.eyeHeight < curr.eyeHeight, `eyeHeight monotonic at ${scales[i]}`);
    assert.ok(
      prev.defaultExplorerCamDist < curr.defaultExplorerCamDist,
      `camDist monotonic at ${scales[i]}`,
    );
    assert.ok(prev.walkSpeed < curr.walkSpeed, `walkSpeed monotonic at ${scales[i]}`);
  }

  // Verify clip planes remain valid & maintain 24-bit depth ratio <= 2.5e5 at 1e-7 & 1e6 scales
  const microM = metrics[1]; // 1e-7
  const microClips = computeSafeClipPlanes(
    microM.eyeHeight,
    microM.defaultExplorerCamDist,
    planetR,
    55,
  );
  assert.ok(microClips.near > 0 && microClips.near < microM.eyeHeight);
  assert.ok(microClips.far > microClips.near * 1e3);
  assert.ok(microClips.far / microClips.near <= 2.5e5);

  const cosmicM = metrics[7]; // 1e6
  const cosmicClips = computeSafeClipPlanes(
    cosmicM.eyeHeight,
    cosmicM.defaultExplorerCamDist,
    planetR,
    55,
  );
  assert.ok(cosmicClips.near > 0 && cosmicClips.near < cosmicM.defaultExplorerCamDist);
  assert.ok(cosmicClips.far > cosmicM.defaultExplorerCamDist);
  assert.ok(cosmicClips.far / cosmicClips.near <= 2.5e5);

  assert.equal(formatPlayerScaleLabel(1e-7), '1.0e-7');
  assert.equal(formatPlayerScaleLabel(1e6), '1.0e6');
  assert.equal(formatPlayerScaleLabel(0.35), '0.35');
});

test('First-person eye pose aligns with local gravity normal and supports upward sky pitch', () => {
  const pose = computeFirstPersonEyePose([0, 13, 0], [0, 1, 0], [0, 0, -1], 0.65, 0.42);
  assert.ok(Math.abs(pose.eyePos[0]) < 1e-9);
  assert.ok(Math.abs(pose.eyePos[1] - 13.42) < 1e-6);
  assert.ok(Math.abs(pose.eyePos[2]) < 1e-9);

  // Looking upward into atmosphere: positive dot with up vector & unit direction
  const mag = Math.hypot(pose.lookDir[0], pose.lookDir[1], pose.lookDir[2]);
  assert.ok(Math.abs(mag - 1.0) < 1e-6);
  assert.ok(pose.lookDir[1] > 0.55, 'Upward first-person pitch should gaze cleanly into sky');
  assert.ok(pose.lookDir[2] < -0.5);

  // Works identically at tilted arbitrary sphere coordinate (non-Y-up)
  const nLen = Math.hypot(1, 1, 1);
  const up: [number, number, number] = [1 / nLen, 1 / nLen, 1 / nLen];
  const tilted = computeFirstPersonEyePose([10, 10, 10], up, [1, 0, -1], 0.0, 0.5);
  const dotUp =
    tilted.lookDir[0] * up[0] + tilted.lookDir[1] * up[1] + tilted.lookDir[2] * up[2];
  assert.ok(Math.abs(dotUp) < 1e-5, 'Horizon first-person look should remain perpendicular to radial up');
});

test('All 7 Planetary Coordinate Systems convert forward & inverse accurately including UTM zones and ENU frames', () => {
  const datum: CoordDatum = {
    planetRadius: 13.0,
    nativeVoxelSize: 13.0 / 18,
    enuOrigin: lonLatRadiusToWorld(35, 110, 13.0),
  };

  const samples: Array<[number, number, number]> = [
    lonLatRadiusToWorld(35.6895, 139.6917, 13.42), // Northern East
    lonLatRadiusToWorld(-33.8688, -70.6693, 12.65), // Southern West
    lonLatRadiusToWorld(0.0, 0.0, 13.0), // Prime meridian equator
    lonLatRadiusToWorld(78.2, -175.4, 14.1), // High latitude antimeridian
  ];

  for (const wp of samples) {
    const all = worldToAllCoords(wp, datum);

    for (const sys of ['geo_dd', 'ecef_xyz', 'spherical_rtp', 'local_enu'] as const) {
      const r = all[sys];
      const back = coordToWorld(
        sys,
        r.components[0].numericValue,
        r.components[1].numericValue,
        r.components[2].numericValue,
        datum,
      );
      const err = Math.hypot(back[0] - wp[0], back[1] - wp[1], back[2] - wp[2]);
      assert.ok(err < 1e-3, `CRS ${sys} round-trip error too large: ${err}`);
    }

    // Planetary UTM exact spherical TM forward/inverse round-trip
    const utm = worldToPlanetaryUtm(wp[0], wp[1], wp[2], datum.planetRadius);
    const utmBack = planetaryUtmToWorld(
      utm.zoneNumber,
      utm.hemisphere,
      utm.eastingM,
      utm.northingM,
      utm.elevationM,
      datum.planetRadius,
    );
    const utmErr = Math.hypot(utmBack[0] - wp[0], utmBack[1] - wp[1], utmBack[2] - wp[2]);
    assert.ok(utmErr < 1e-3, `Planetary UTM round-trip error ${utmErr}`);
    assert.ok(utm.scaleFactor >= 0.9996 && utm.scaleFactor < 1.05);

    // Voxel IJK lattice within +/- 0.51 voxel radius
    const vox = worldToCoord(wp, 'voxel_ijk', datum);
    const voxBack = coordToWorld(
      'voxel_ijk',
      vox.components[0].numericValue,
      vox.components[1].numericValue,
      vox.components[2].numericValue,
      datum,
    );
    const voxErr = Math.hypot(voxBack[0] - wp[0], voxBack[1] - wp[1], voxBack[2] - wp[2]);
    assert.ok(voxErr <= datum.nativeVoxelSize * 0.9);
  }

  // DMS format & parse check
  const dmsStr = formatDms(31.2304, 'N', 'S');
  assert.ok(dmsStr.startsWith('31°13\'') && dmsStr.endsWith('N'));
  assert.ok(Math.abs(dmsToDecimal(31, 13, 49.4, 1) - 31.2303889) < 1e-4);

  // Geodesic quarter-globe arc = (pi / 2) * R0
  const eq0: [number, number, number] = [13.0, 0, 0];
  const eq90: [number, number, number] = [0, 0, 13.0];
  const metrics = computeSphericalSurveyMetrics(eq0, eq90, 13.0);
  assert.ok(Math.abs(metrics.geodesicArcM - (Math.PI / 2) * 13.0) < 1e-5);
  assert.ok(Math.abs(metrics.centralAngleDeg - 90) < 1e-5);
  assert.ok(Math.abs(metrics.forwardAzimuthDeg - 90) < 1e-3);
});

test('Geological attitude, geodesic transect, radial borehole column, spherical polygon area, and CSV/GeoJSON exports work coherently', () => {
  const planet = new VoxelPlanet(202611);
  const fluid = new FluidSim();
  fluid.seedInitialLakes(planet);
  const gravParams = { referenceRadius: planet.baseRadius, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const sunDir: [number, number, number] = [0.6, 0.7, 0.4];

  const [sx, sy, sz] = planet.spawnPosition;
  const sLen = Math.hypot(sx, sy, sz);
  const surfR = planet.findSurfaceRadiusAlongRay(sx / sLen, sy / sLen, sz / sLen);
  const pA: [number, number, number] = [(sx / sLen) * surfR, (sy / sLen) * surfR, (sz / sLen) * surfR];

  // Clinometer attitude
  const att = measureGeologicalAttitude(
    planet,
    fluid,
    gravParams,
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
    sunDir,
    0,
    pA[0],
    pA[1],
    pA[2],
  );
  assert.ok(att.slopeDeg >= 0 && att.slopeDeg <= 90);
  assert.ok(att.strikeDeg >= 0 && att.strikeDeg < 360);
  assert.ok(att.dipDirectionDeg >= 0 && att.dipDirectionDeg < 360);
  assert.ok(att.gravityMs2 > 5);

  // Transect profile
  const pBDir = lonLatRadiusToWorld(25, 45, planet.baseRadius);
  const transect = sampleGeologicalTransect(
    planet,
    fluid,
    pA,
    pBDir,
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
    sunDir,
    0,
    40,
  );
  assert.equal(transect.samples.length, 40);
  assert.ok(transect.surfacePathLengthM >= transect.spherical.geodesicArcM * 0.99);
  assert.ok(transect.maxElevM >= transect.minElevM);

  // Borehole column
  const borehole = sampleBoreholeColumn(
    planet,
    pA[0],
    pA[1],
    pA[2],
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
    sunDir,
    0,
    planet.baseRadius * 0.55,
  );
  assert.ok(borehole.strata.length >= 1);
  assert.ok(borehole.coreRecoveryPct >= 0 && borehole.coreRecoveryPct <= 100);
  assert.ok(borehole.bottomTempC >= borehole.surfaceTempC);

  // Girard spherical excess area: octant triangle on sphere R0 has area = (4*pi*R0^2)/8 = 0.5*pi*R0^2
  const R = planet.baseRadius;
  const poly = measureSurveyPolygonArea(R, [
    [R, 0, 0],
    [0, 0, R],
    [0, R, 0],
  ]);
  assert.ok(poly !== null);
  assert.ok(
    Math.abs(poly.sphericalAreaM2 - 0.5 * Math.PI * R * R) < 1e-3,
    `Expected octant spherical area ${(0.5 * Math.PI * R * R).toFixed(4)}, got ${poly.sphericalAreaM2.toFixed(4)}`,
  );

  // Export serializers
  const datum: CoordDatum = {
    planetRadius: R,
    nativeVoxelSize: planet.nativeVoxelSize,
    enuOrigin: pA,
  };
  const bm = {
    id: 'bm_1',
    code: 'BM-01',
    name: '控制点 BM-01',
    createdAt: 0,
    worldPos: pA,
    normal: att.normal,
    elevationM: att.elevationM,
    material: att.material,
    slopeDeg: att.slopeDeg,
    dipDirectionDeg: att.dipDirectionDeg,
    strikeDeg: att.strikeDeg,
    gravityMs2: att.gravityMs2,
    tempC: att.tempC,
    hasWater: false,
  };
  const csvBm = exportBenchmarksToCsv([bm], datum);
  assert.ok(csvBm.includes('BM-01') && csvBm.includes('UTM_Zone'));
  const csvTr = exportTransectToCsv(transect);
  assert.ok(csvTr.split('\n').length === 41);
  const csvBh = exportBoreholeToCsv(borehole);
  assert.ok(csvBh.includes('Stratum_No'));
  const geoJson = JSON.parse(exportSurveyGeoJson([bm], transect, datum)) as {
    type: string;
    features: unknown[];
  };
  assert.equal(geoJson.type, 'FeatureCollection');
  assert.equal(geoJson.features.length, 2);
});

test('Director NLE Multi-Track Engine: Cubic-Bezier easing, Camera/Env/PostFX tracks, shot baking, JSON round-trip, RGB histogram & checkpoint resume', () => {
  // 1. Cubic-Bezier easing (linear identity, ease-in-out monotonic, overshoot > 1)
  assert.equal(evaluateCubicBezierEasing([0, 0, 1, 1], 0), 0);
  assert.equal(evaluateCubicBezierEasing([0, 0, 1, 1], 1), 1);
  assert.ok(Math.abs(evaluateCubicBezierEasing([0, 0, 1, 1], 0.37) - 0.37) < 1e-4);

  const overshootMid = evaluateCubicBezierEasing([0.34, 1.38, 0.64, 1.0], 0.55);
  assert.ok(overshootMid > 1.0, `Expected overshoot bezier > 1.0 near t=0.55, got ${overshootMid}`);

  // 2. Default project & frame range + SMPTE timecodes
  const anchor: DirectorSceneAnchor = {
    baseRadius: 13,
    nativeVoxelSize: 13 / 128,
    targetPoint: [0, 13, 0],
    targetNormal: [0, 1, 0],
    currentPos: [0, 26, 20],
    currentLookAt: [0, 0, 0],
    currentUp: [0, 1, 0],
    currentFovDeg: 50,
  };
  const proj = createDefaultDirectorProject(anchor, 2026);
  proj.fps = 60;
  proj.durationSec = 4;
  proj.inTimeSec = 1;
  proj.outTimeSec = 3;
  const range = computeProjectFrameRange(proj);
  assert.equal(range.totalFrames, 240);
  assert.equal(range.startFrame, 60);
  assert.equal(range.endFrame, 179);
  assert.equal(formatSmpteTimecode(1.5, 60), '00:00:01:30');
  assert.equal(formatSmpteTimecode(1.0, 165), '00:00:01:000');

  // 3. Camera track: linear, catmull_rom, hold, and roll rotation
  const camTrack = [
    {
      ...proj.cameraTrack[0],
      timeSec: 0,
      position: [0, 20, 0] as [number, number, number],
      lookAt: [0, 0, 0] as [number, number, number],
      up: [0, 0, -1] as [number, number, number],
      fovDeg: 40,
      rollDeg: 0,
      shakeAmp: 0,
      interpMode: 'hold' as const,
      easing: [0, 0, 1, 1] as [number, number, number, number],
    },
    {
      ...proj.cameraTrack[1],
      timeSec: 2,
      position: [20, 20, 0] as [number, number, number],
      lookAt: [0, 0, 0] as [number, number, number],
      up: [0, 0, -1] as [number, number, number],
      fovDeg: 60,
      rollDeg: 30,
      shakeAmp: 0,
      interpMode: 'linear' as const,
      easing: [0, 0, 1, 1] as [number, number, number, number],
    },
  ];
  const heldPose = evaluateCameraTrackPose(camTrack, 1.5, anchor);
  assert.ok(Math.hypot(heldPose.position[0] - 0, heldPose.position[1] - 20) < 1e-4);
  assert.equal(heldPose.fovDeg, 40);

  // Switch first keyframe to linear and evaluate midpoint
  camTrack[0] = { ...camTrack[0], interpMode: 'linear' as const };
  const linPose = evaluateCameraTrackPose(camTrack, 1.0, anchor);
  assert.ok(Math.abs(linPose.position[0] - 10) < 1e-4);
  assert.ok(Math.abs(linPose.fovDeg - 50) < 1e-4);
  assert.ok(Math.abs((linPose.rollDeg ?? 0) - 15) < 1e-4);

  // 4. Environment & Post-FX keyframe interpolation + LUT matrix
  const envState = evaluateEnvironmentTrack(
    [
      {
        id: 'e0',
        timeSec: 0,
        sunElevationDeg: 10,
        sunAzimuthDeg: 0,
        atmoDensity: 0.8,
        scatterStrength: 1.0,
        cloudCoverage: 0.2,
        cloudAltitudeRatio: 0.14,
        windSpeed: 1.0,
        tempOffsetC: -5,
        easing: [0, 0, 1, 1],
      },
      {
        id: 'e1',
        timeSec: 4,
        sunElevationDeg: 50,
        sunAzimuthDeg: 120,
        atmoDensity: 1.6,
        scatterStrength: 1.4,
        cloudCoverage: 0.8,
        cloudAltitudeRatio: 0.22,
        windSpeed: 2.0,
        tempOffsetC: 15,
        easing: [0, 0, 1, 1],
      },
    ],
    2.0,
  );
  assert.ok(Math.abs(envState.sunElevationDeg - 30) < 1e-3);
  assert.ok(Math.abs(envState.sunAzimuthDeg - 60) < 1e-3);
  assert.ok(Math.abs(envState.cloudCoverage - 0.5) < 1e-3);
  assert.ok(Math.abs(envState.tempOffsetC - 5) < 1e-3);

  const pfxState = evaluatePostFxTrack(
    [
      {
        id: 'p0',
        timeSec: 0,
        lutPreset: 'natural',
        lutIntensity: 0.2,
        exposure: 1.0,
        contrast: 1.0,
        saturation: 1.0,
        bloomStrength: 0.2,
        vignette: 0.1,
        filmGrain: 0.0,
        chromaticAberration: 0,
        aspectMask: 'none',
        easing: [0, 0, 1, 1],
      },
      {
        id: 'p1',
        timeSec: 2,
        lutPreset: 'cinema_teal_orange',
        lutIntensity: 1.0,
        exposure: 1.4,
        contrast: 1.2,
        saturation: 1.2,
        bloomStrength: 0.6,
        vignette: 0.5,
        filmGrain: 0.1,
        chromaticAberration: 0,
        aspectMask: '2.39:1',
        easing: [0, 0, 1, 1],
      },
    ],
    1.5,
  );
  assert.equal(pfxState.lutPreset, 'cinema_teal_orange');
  assert.equal(pfxState.aspectMask, '2.39:1');
  assert.ok(Math.abs(pfxState.exposure - 1.3) < 1e-3);

  const lutMat = getLutColorMatrixParams('cinema_teal_orange');
  assert.ok(lutMat.shadowTint[2] > lutMat.shadowTint[0], 'Teal shadows have stronger B than R');
  assert.ok(lutMat.highlightTint[0] > lutMat.highlightTint[2], 'Orange highlights have stronger R than B');

  // 5. Bake procedural action into NLE keyframes + serialize/parse round-trip
  const plan = createDefaultDirectorPlan();
  plan.durationSec = 5;
  plan.fps = 30;
  const baked = bakeShotActionIntoProject(proj, 'orbit_360', plan, anchor, envState, 7);
  assert.equal(baked.cameraTrack.length, 7);
  assert.equal(baked.envTrack.length, 2);
  const serialized = serializeDirectorProjectJson(baked);
  const restored = parseDirectorProjectJson(serialized);
  assert.ok(restored !== null);
  assert.equal(restored!.cameraTrack.length, 7);
  assert.equal(restored!.fps, 30);

  // 6. RGB Histogram & Checkpoint Resume Alignment
  const rgba = new Uint8ClampedArray(64 * 4);
  for (let i = 0; i < 64; i++) {
    rgba[i * 4] = i % 2 === 0 ? 250 : 20;
    rgba[i * 4 + 1] = 120;
    rgba[i * 4 + 2] = 60;
    rgba[i * 4 + 3] = 255;
  }
  const hist = computeRgbHistogram(rgba, 32, 1);
  assert.equal(hist.bins, 32);
  assert.equal(hist.alphaMin, 255);
  assert.ok(hist.meanLuma > 80 && hist.meanLuma < 200);

  assert.equal(
    computeCheckpointResumeStartFrame({ startFrame: 0, endFrame: 120, latestCheckpointFrame: 48 }),
    48,
  );
  assert.equal(
    computeCheckpointResumeStartFrame({ startFrame: 20, endFrame: 120, latestCheckpointFrame: 5 }),
    20,
  );
});

test('Per-parameter keyframing (cloudCoverage, solarIntensity, waterVolume, visualFilter) and FluidSim.setTargetParticleCount work reversibly', () => {
  const anchor: DirectorSceneAnchor = {
    baseRadius: 13,
    nativeVoxelSize: 13 / 64,
    targetPoint: [0, 13, 0],
    targetNormal: [0, 1, 0],
    currentPos: [0, 26, 20],
    currentLookAt: [0, 0, 0],
    currentUp: [0, 1, 0],
    currentFovDeg: 50,
  };
  const proj = createDefaultDirectorProject(anchor, 2026);
  proj.durationSec = 4;
  proj.fps = 30;
  proj.postFxTrack[0].visualFilter = 'compound_eye';
  proj.postFxTrack.push({
    ...proj.postFxTrack[0],
    id: 'pfx_1',
    timeSec: 4,
    visualFilter: 'constructivism',
  });

  // Upsert individual parameter keyframes on cloudCoverage, solarIntensity, waterVolume, filterScale
  let cloudKfs = upsertParamKeyframe(undefined, 0, 0.2, [0, 0, 1, 1]);
  cloudKfs = upsertParamKeyframe(cloudKfs, 4, 1.8, [0, 0, 1, 1]);
  // Updating an existing timestamp within 0.04s replaces rather than duplicating
  cloudKfs = upsertParamKeyframe(cloudKfs, 3.98, 1.9, [0, 0, 1, 1]);
  assert.equal(cloudKfs.length, 2);

  let sunKfs = upsertParamKeyframe(undefined, 0, 0.5, [0, 0, 1, 1]);
  sunKfs = upsertParamKeyframe(sunKfs, 4, 3.5, [0, 0, 1, 1]);

  let waterKfs = upsertParamKeyframe(undefined, 0, 0.4, [0, 0, 1, 1]);
  waterKfs = upsertParamKeyframe(waterKfs, 4, 2.2, [0, 0, 1, 1]);

  proj.paramTracks = {
    cloudCoverage: cloudKfs,
    solarIntensity: sunKfs,
    waterVolume: waterKfs,
    filterScale: upsertParamKeyframe(undefined, 2, 2.25, [0, 0, 1, 1]),
  };

  assert.ok(Math.abs(evaluateParameterTrack(cloudKfs, 2.0, 0.5, 0, 2.0) - 1.05) < 1e-4);

  const mid = evaluateFullTimelineAtTime(proj, anchor, 2.0);
  assert.ok(Math.abs(mid.env.cloudCoverage - 1.05) < 1e-4);
  assert.ok(Math.abs((mid.env.solarIntensity ?? 0) - 2.0) < 1e-4);
  assert.ok(Math.abs((mid.env.waterVolume ?? 0) - 1.3) < 1e-4);
  assert.ok(Math.abs((mid.pfx.filterScale ?? 0) - 2.25) < 1e-4);
  assert.equal(mid.pfx.visualFilter, 'compound_eye');

  const late = evaluateFullTimelineAtTime(proj, anchor, 3.8);
  assert.equal(late.pfx.visualFilter, 'constructivism');

  // Verify JSON serialization preserves paramTracks & visualFilter
  const json = serializeDirectorProjectJson(proj);
  const parsed = parseDirectorProjectJson(json);
  assert.ok(parsed !== null);
  assert.equal(parsed!.paramTracks?.cloudCoverage?.length, 2);
  assert.equal(parsed!.postFxTrack[1].visualFilter, 'constructivism');
  assert.equal(VISUAL_FILTER_META.length, 6);

  // Verify FluidSim.setTargetParticleCount precipitates and drains reversibly & clamps safely
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 4242, radius: 11 });
  const fluid = new FluidSim();
  fluid.seedInitialLakes(planet);
  const baseCount = fluid.activeCount;
  assert.ok(baseCount > 200);

  const grew = fluid.setTargetParticleCount(planet, baseCount + 120, 7);
  assert.equal(grew, true);
  assert.equal(fluid.activeCount, Math.min(MAX_FLUID_PARTICLES, baseCount + 120));

  const shrank = fluid.setTargetParticleCount(planet, 80, 7);
  assert.equal(shrank, true);
  assert.equal(fluid.activeCount, 80);

  const clamped = fluid.setTargetParticleCount(planet, MAX_FLUID_PARTICLES + 500, 9);
  assert.equal(clamped, true);
  assert.equal(fluid.activeCount, MAX_FLUID_PARTICLES);
});

test('Metabolism Task 1 & 2: VoxelPlanet Chunk/Vox upgrades to Eulerian FVM control volumes and Reaction Hypergraph enforces numeric stoichiometry + T/P windows', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 202611, radius: 13 });
  const beforeStats = planet.getVoxelStats();
  const grid = planet.upgradeChunksToEulerianFvm({ boundaryMode: 'open' });

  // Upgrading Vox control volumes must preserve existing graphical density/material layout
  const afterStats = planet.getVoxelStats();
  assert.equal(afterStats.densityBytes, beforeStats.densityBytes);
  assert.equal(afterStats.materialBytes, beforeStats.materialBytes);
  assert.ok(planet.fvmGrid === grid);

  // Vox control volume at planet surface exposes speciesConc, internalEnergy, flux, phase
  const surfIy = Math.floor(planet.worldToGrid(13.0));
  const midAxis = Math.floor(planet.cellsPerAxis / 2);
  const vox = planet.getVoxControlVolume(midAxis, surfIy, midAxis);
  assert.ok(vox !== null);
  assert.equal(vox!.active, true);
  assert.ok(vox!.speciesConc instanceof Float32Array);
  assert.equal(vox!.speciesConc.length, grid.hypergraph.numSpecies);
  assert.equal(vox!.flux.length, 3);
  assert.ok(vox!.internalEnergy > 0);
  assert.ok(Object.values(MatterPhase).includes(vox!.phase));

  // probeVoxelCell carries live fvmControlVolume telemetry
  const probe = planet.probeVoxelCell(0, 13.0, 0);
  assert.ok(probe.fvmControlVolume !== undefined);
  assert.equal(probe.fvmControlVolume!.active, true);
  assert.ok(probe.fvmControlVolume!.internalEnergy > 0);
  assert.equal(probe.fvmControlVolume!.speciesConc.length, grid.hypergraph.numSpecies);

  // Reaction Hypergraph: strictly numeric indices, stoichiometric mass balance, and T/P window gating
  const openHyper = createOpenAutocatalyticHypergraph();
  assert.equal(openHyper.isStoichMassConserved, true);
  for (let r = 0; r < openHyper.numReactions; r++) {
    assert.ok(
      Math.abs(openHyper.stoichMassResiduals[r]) < 1e-6,
      `Expected exact molar mass conservation for reaction ${r}`,
    );
  }

  // Kernel never parses chemical formula strings: changing formulaTag to arbitrary strings produces identical compilation
  const patchedSpecies = openHyper.species.map((s, idx) => ({
    ...s,
    formulaTag: `ARBITRARY_UI_TAG_${idx}`,
  }));
  const patchedRxns = openHyper.reactions.map((rx, idx) => ({
    ...rx,
    uiEquationLabel: `DO_NOT_PARSE_${idx}`,
  }));
  const recompiled = compileReactionHypergraph('recompiled', 'UI Label Only', patchedSpecies, patchedRxns);
  assert.deepEqual(Array.from(recompiled.stoichMatrix), Array.from(openHyper.stoichMatrix));

  // T/P validity window gating zeroes reactions outside [minTempK, maxTempK] x [minPressureAtm, maxPressureAtm]
  const rxn0 = openHyper.reactions[0];
  assert.equal(evaluateTpWindowGate(rxn0, 325, 1.2), 1);
  assert.equal(evaluateTpWindowGate(rxn0, rxn0.minTempK - 40, 1.2), 0);
  assert.equal(evaluateTpWindowGate(rxn0, 325, rxn0.maxPressureAtm + 50), 0);
});

test('Metabolism Task 3 & 4a: Fixed operator sequence (Flux -> Reaction) and Closed System relaxes to chemical equilibrium with strict mass conservation', () => {
  const runner = new MetabolismSimRunner('closed_equilibrium', 1, 4.0, 3.0);
  assert.equal(runner.grid.boundaryMode, 'closed');

  const initTel = runner.grid.lastTelemetry;
  const initMolesA = initTel.meanConcentrations[0];
  const initStdA = initTel.speciesSpatialStdDev[0];
  const initSigma = initTel.totalEntropyProdRate;
  assert.ok(initStdA > 0.2, `Expected non-uniform initial spatial gradient, got std=${initStdA}`);
  assert.ok(initSigma > 5.0, `Expected high initial non-equilibrium entropy production, got ${initSigma}`);

  let maxRelErr = 0;
  for (let i = 0; i < 420; i++) {
    const tel = runner.stepOnce(0.08);
    assert.equal(tel.conservation.conserved, true);
    if (tel.conservation.relativeError > maxRelErr) {
      maxRelErr = tel.conservation.relativeError;
    }
    assert.equal(tel.conservation.boundaryFeedMassKg, 0);
    assert.equal(tel.conservation.boundaryExhaustMassKg, 0);
  }
  assert.ok(maxRelErr < 1e-5, `Expected strict closed-system mass conservation < 1e-5, got ${maxRelErr}`);

  const endTel = runner.grid.lastTelemetry;
  const endStdA = endTel.speciesSpatialStdDev[0];
  assert.ok(endStdA < initStdA * 0.25, `Expected diffusion to smooth spatial gradient: ${endStdA} vs ${initStdA}`);
  assert.ok(endTel.meanConcentrations[0] < initMolesA, 'Expected A to convert into B and C');
  assert.ok(endTel.meanConcentrations[1] > 0.05 && endTel.meanConcentrations[2] > 0.05);
  assert.ok(
    endTel.totalEntropyProdRate < Math.min(0.5, initSigma * 0.01),
    `Expected closed system entropy production to decay >99% toward equilibrium: ${initSigma} -> ${endTel.totalEntropyProdRate}`,
  );
});

test('Metabolism Task 4b: Open dissipative autocatalytic system verifies mass balance and positive-feedback bifurcation', () => {
  const runner = new MetabolismSimRunner('open_autocatalytic', 1, 4.0, 3.0);
  assert.equal(runner.grid.boundaryMode, 'open');

  // Verify per-step open-boundary mass accounting: M_postReact - M_pre == Feed - Exhaust
  for (let i = 0; i < 40; i++) {
    const tel = runner.stepOnce(0.05);
    const c = tel.conservation;
    assert.equal(c.conserved, true);
    assert.ok(
      c.relativeError < 1e-5,
      `Expected open-system mass balance residual < 1e-5, got ${c.relativeError}`,
    );
  }

  // Run bifurcation sweep across feed rate F in [0.04, 0.85]
  const report = runner.runAutocatalyticBifurcationSweep();
  assert.ok(report.points.length >= 10);
  const lowPt = report.points[0];
  const highPt = report.points[report.points.length - 1];

  assert.equal(lowPt.regime, 'extinction', `Expected low-feed extinction branch at F=${lowPt.feedRatePerSec}`);
  assert.equal(highPt.regime, 'dissipative_branch', `Expected active dissipative branch at F=${highPt.feedRatePerSec}`);
  assert.ok(report.criticalFeedRate !== null, 'Expected a critical feed-rate bifurcation threshold');
  assert.ok(
    highPt.steadyAutocatalystX > lowPt.steadyAutocatalystX * 3.0,
    `Expected positive-feedback amplification of X: ${lowPt.steadyAutocatalystX} -> ${highPt.steadyAutocatalystX}`,
  );
  assert.ok(
    highPt.entropyProdRate > lowPt.entropyProdRate * 2.0,
    `Expected sustained entropy production on dissipative branch: ${highPt.entropyProdRate}`,
  );
});

test('Metabolism Task 5 & 6: PIC AABB Coupling Hooks calibrate macro kinetics without MD, and Read-Only Field Renderer decouples cleanly', () => {
  const registry = new PicCouplingRegistry();
  const zone = registry.registerZone({
    id: 'hydrothermal_aabb',
    label: '热泉耦合区',
    scaleKind: 'molecular_md_calibration',
    aabbMin: [-1.5, 2.0, -1.5],
    aabbMax: [1.5, 3.8, 1.5],
    active: true,
    description: 'AABB test marker',
  });

  const grid = new EulerianFvmGrid({
    chunksPerAxis: 1,
    worldHalf: 4.0,
    baseRadius: 3.0,
    hypergraph: createOpenAutocatalyticHypergraph(),
    boundaryMode: 'open',
  });
  grid.step(0.05);

  const boundary = registry.fineGrainToLagrangian(zone, grid, grid.hypergraph);
  assert.ok(boundary.sampledVoxCount > 0);
  assert.equal(boundary.speciesConcentrationsMolM3.length, grid.hypergraph.numSpecies);
  assert.equal(boundary.speciesGradientsMolM4.length, grid.hypergraph.numSpecies);

  const diffScale = new Float64Array(grid.hypergraph.numSpecies).fill(1.0);
  diffScale[1] = 1.35;
  const patch = registry.coarseGrainToEulerian(
    zone,
    {
      zoneId: zone.id,
      microSampleSteps: 0,
      effectiveDiffusivityScale: diffScale,
      calibratedArrhenius: [{ reactionIndex: 0, effectiveForwardA: 1.45, effectiveForwardEaJ: 2450 }],
    },
    grid.hypergraph,
  );
  assert.equal(patch.diffusivityScaleApplied[1], 1.35);
  assert.equal(grid.hypergraph.calibratedDiffusivityScale[1], 1.35);
  assert.equal(grid.hypergraph.calibratedForwardA[0], 1.45);

  // Read-only render field sampling must never mutate simulation revision or concentration arrays
  const revBefore = grid.revision;
  const view = grid.getReadOnlyRenderView();
  const concCopyBefore = Float32Array.from(grid.speciesConc);
  const rgb: [number, number, number] = [0, 0, 0];
  for (const ch of ['species', 'energy', 'phase', 'flux'] as const) {
    const ok = sampleFvmRenderColor(view, 0, 2.5, 0, ch, rgb);
    assert.equal(ok, true);
    assert.ok(rgb[0] >= 0 && rgb[1] >= 0 && rgb[2] >= 0);
  }
  assert.equal(grid.revision, revBefore);
  assert.deepEqual(Array.from(grid.speciesConc), Array.from(concCopyBefore));
});

test('Metabolism Stage 2 Pillar 1: Million-voxel GPU presets, numeric kinetics packing & symmetric Ping-Pong stencil parity', () => {
  // 1. Verify resolution presets up to 128^3 = 2,097,152 voxels
  assert.equal(FVM_RESOLUTION_PRESETS[24].totalVoxels, 13_824);
  assert.equal(FVM_RESOLUTION_PRESETS[64].totalVoxels, 262_144);
  assert.equal(FVM_RESOLUTION_PRESETS[96].totalVoxels, 884_736);
  assert.equal(FVM_RESOLUTION_PRESETS[128].totalVoxels, 2_097_152);
  assert.equal(FVM_RESOLUTION_PRESETS[128].recommendedBackend, 'webgpu');

  // 2. Verify numeric kinetics packing contains zero formula string dependency
  const openHyper = createOpenAutocatalyticHypergraph();
  const packedA = packHypergraphKineticsVec4(openHyper);
  assert.equal(packedA.length, PACKED_KINETICS_VEC4_COUNT * 4);
  const retagged = compileReactionHypergraph(
    'retagged',
    'Retagged',
    openHyper.species.map((sp, i) => ({ ...sp, formulaTag: `X_TAG_${i}` })),
    openHyper.reactions.map((rx, i) => ({ ...rx, uiEquationLabel: `NO_PARSE_${i}` })),
  );
  const packedB = packHypergraphKineticsVec4(retagged);
  assert.deepEqual(Array.from(packedA), Array.from(packedB));

  // 3. Exact symmetric 2-pass Ping-Pong stencil parity test (Closed Equilibrium)
  const closedGrid = new EulerianFvmGrid({
    chunksPerAxis: 1,
    worldHalf: 4.0,
    baseRadius: 3.0,
    hypergraph: createClosedEquilibriumHypergraph(),
    boundaryMode: 'closed',
    ambientTempK: 325,
    ambientPressureAtm: 1.0,
  });
  const n = closedGrid.cellsPerAxis;
  const N = closedGrid.totalCells;
  const statePing = new Float32Array(N * 4);
  const statePong = new Float32Array(N * 4);
  const auxPing = new Float32Array(N * 4);
  const auxPong = new Float32Array(N * 4);
  const velPor = new Float32Array(N * 4);
  const meta = new Float32Array(N * 4);
  const diag = new Float32Array(N * 4);

  for (let iz = 0; iz < n; iz++) {
    for (let iy = 0; iy < n; iy++) {
      for (let ix = 0; ix < n; ix++) {
        const idx = closedGrid.cellIndex(ix, iy, iz);
        const [wx] = closedGrid.cellCenterWorld(ix, iy, iz);
        const cA = wx >= 0 ? 1.85 : 0.35;
        statePing[idx * 4 + 0] = cA;
        statePing[idx * 4 + 1] = 0.05;
        statePing[idx * 4 + 2] = 0.0;
        const cpVol = 1800 + cA * 40 + 0.05 * 40;
        statePing[idx * 4 + 3] = cpVol * 325;
        auxPing[idx * 4 + 3] = 325;
        velPor[idx * 4 + 3] = 0.72;
        meta[idx * 4 + 0] = 1.0; // active
        meta[idx * 4 + 3] = 1.0; // pressure atm
      }
    }
  }

  const desc = buildFvmGridDescriptor(closedGrid);
  let maxErr = 0;
  let firstEntropy = 0;
  let lastEntropy = 0;
  let firstMeanA = 0;
  let lastMeanA = 0;

  for (let s = 0; s < 120; s++) {
    const res = evaluateSymmetricFluxReactionStepCpuReference(
      desc,
      closedGrid.hypergraph,
      statePing,
      statePong,
      auxPing,
      auxPong,
      velPor,
      meta,
      diag,
      {
        dtSec: 0.06,
        boundaryMode: 'closed',
        feedRatePerSec: 0,
        exhaustRatePerSec: 0,
        feedConcentrationMolM3: 0,
        ambientTempK: 325,
      },
    );
    if (res.relativeError > maxErr) maxErr = res.relativeError;
    if (s === 0) {
      firstEntropy = res.totalEntropyProdRate;
      firstMeanA = res.meanConcentrations[0];
    }
    lastEntropy = res.totalEntropyProdRate;
    lastMeanA = res.meanConcentrations[0];
    assert.ok(res.meanConcentrations.every((v) => Number.isFinite(v) && v >= 0));
  }
  assert.ok(maxErr < 1e-5, `Expected symmetric GPU-stencil parity mass conservation < 1e-5, got ${maxErr}`);
  assert.ok(lastMeanA < firstMeanA, 'Closed stencil should convert species A toward B+C');
  assert.ok(lastEntropy < firstEntropy * 0.15, `Closed entropy should decay toward equilibrium: ${firstEntropy} -> ${lastEntropy}`);
});

test('Metabolism Stage 2 Pillar 2: PIC AABB Local Micro-Calibrator updates macro diffusivity & Arrhenius kinetics without global MD', () => {
  const runner = new MetabolismSimRunner('open_autocatalytic', 2, 10.0, 7.0);
  runner.registerDefaultCouplingZones(7.0);
  runner.stepOnce(0.05);

  const zones = runner.couplingRegistry.listZones();
  assert.ok(zones.length >= 1);
  const zone = zones[0];

  const baseA0 = runner.grid.hypergraph.calibratedForwardA[0];
  const baseEa0 = runner.grid.hypergraph.calibratedForwardEaJ[0];

  const { boundary, patch, record } = runLocalMicroCalibration(
    zone,
    runner.couplingRegistry,
    runner.grid,
    runner.grid.hypergraph,
    { particleCount: 512, microSteps: 36, microDtSec: 0.0025, seed: 4242 },
  );

  assert.ok(boundary.sampledVoxCount > 0, 'Calibration must sample voxels strictly inside registered AABB');
  assert.ok(record.msdHinderedOverFree > 0.15 && record.msdHinderedOverFree <= 1.45);
  assert.ok(record.collisionEvents >= 0);
  assert.equal(patch.diffusivityScaleApplied.length, runner.grid.hypergraph.numSpecies);
  assert.ok(
    runner.grid.hypergraph.calibratedForwardA[0] !== baseA0 ||
      runner.grid.hypergraph.calibratedForwardEaJ[0] !== baseEa0,
    'Calibrated macroscopic Arrhenius parameters must update on hypergraph',
  );

  // Runner integration entrypoint records calibration history cleanly
  const rec2 = runner.runMicroCalibration(zone.id, {
    particleCount: 256,
    microSteps: 24,
    microDtSec: 0.0025,
    seed: 9999,
  });
  assert.ok(rec2 !== null);
  assert.equal(runner.calibrationHistoryCount, 1);
  assert.ok(runner.lastCalibrationRecord !== null);
});

test('Metabolism Stage 2 Pillar 3: Bidirectional Planetary Feedback (Exothermic Hotspots + Mineralization + Brush Porosity Sync)', () => {
  const R = 13.0;
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  const runner = new MetabolismSimRunner('open_autocatalytic', 3, planet.worldHalf, R);
  runner.bindToPlanet(planet, [0.7, 0.5, 0.5], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);

  // Locate a crustal surface voxel and boost local exothermic temperature & autocatalyst concentration
  const hit = planet.raycastTerrain(0, R + 8, 0, 0, -1, 0, 24);
  assert.ok(hit.hit, 'Should locate north pole terrain surface');

  const n = runner.grid.cellsPerAxis;
  let hotspotIx = Math.floor((hit.x + runner.grid.worldHalf) / runner.grid.voxelSize);
  let hotspotIy = Math.floor((hit.y + runner.grid.worldHalf) / runner.grid.voxelSize);
  let hotspotIz = Math.floor((hit.z + runner.grid.worldHalf) / runner.grid.voxelSize);
  hotspotIx = Math.max(0, Math.min(n - 1, hotspotIx));
  hotspotIy = Math.max(0, Math.min(n - 1, hotspotIy));
  hotspotIz = Math.max(0, Math.min(n - 1, hotspotIz));
  const cIdx = runner.grid.cellIndex(hotspotIx, hotspotIy, hotspotIz);
  runner.grid.activeMask[cIdx] = 1;
  runner.grid.temperatureK[cIdx] = runner.grid.ambientTempK + 180;
  const S = runner.grid.hypergraph.numSpecies;
  runner.grid.speciesConc[cIdx * S + 1] = 2.4; // High autocatalyst X

  const accum = new Float32Array(runner.grid.totalCells);
  const evalRes = evaluateFeedbackCandidatesFromCpuGrid(
    runner.grid,
    planet,
    { ...DEFAULT_PLANETARY_FEEDBACK_CONFIG, thermalGain: 1.5, mineralizationRate: 2.0 },
    accum,
    0.8,
  );

  // 1. Exothermic hotspot emitted and heats thermal field
  assert.ok(evalRes.hotspots.length >= 1, 'High metabolic temperature should emit persistent ThermalHotspots');
  assert.equal(evalRes.hotspots[0].source, 'metabolism');
  assert.ok(evalRes.peakDeltaC > 50);

  const deltaC = computeHotspotDeltaC(evalRes.hotspots[0].x, evalRes.hotspots[0].y, evalRes.hotspots[0].z, evalRes.hotspots);
  const coolTherm = sampleThermalField(
    hit.x, hit.y, hit.z, R, [0.7, 0.5, 0.5], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG, 0, MaterialId.Basalt, 0, 0,
  );
  const hotTherm = sampleThermalField(
    hit.x, hit.y, hit.z, R, [0.7, 0.5, 0.5], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG, 0, MaterialId.Basalt, 0, deltaC,
  );
  assert.ok(hotTherm.tempC > coolTherm.tempC + 20, 'Metabolic hotspot should measurably raise planetary surface temperature');

  // 2. Mineralization operation emitted and writes back to VoxelPlanet material
  assert.ok(evalRes.mineralOps.length >= 1, 'Supersaturated autocatalyst near surface should emit mineralization op');
  const op = evalRes.mineralOps[0];
  planet.applyBrush(op.wx, op.wy, op.wz, op.mode, op.radius, op.strength, op.material);
  const sampledAfter = planet.sampleNearestMaterial(op.wx, op.wy, op.wz);
  assert.ok(
    sampledAfter === MaterialId.Crystal || sampledAfter === MaterialId.Basalt,
    `Expected mineralized voxel at (${op.wx.toFixed(1)}, ${op.wy.toFixed(1)}, ${op.wz.toFixed(1)}) to become Crystal or Basalt, got ${sampledAfter}`,
  );

  // 3. Terrain sculpting brush excavates rock -> porosity refreshes upward cleanly
  const southHit = planet.raycastTerrain(0, -R - 8, 0, 0, 1, 0, 24);
  assert.ok(southHit.hit);
  planet.applyBrush(southHit.x, southHit.y - 0.6, southHit.z, 'carve', 2.4, 2.2, MaterialId.Air);
  const revBeforeSync = runner.grid.revision;
  const syncedVoxels = syncLocalBrushToCpuFvmGrid(runner.grid, planet, southHit.x, southHit.y - 0.6, southHit.z, 2.4);
  assert.ok(syncedVoxels > 0, 'Brush porosity sync should refresh affected FVM control volumes');
  assert.ok(runner.grid.revision > revBeforeSync);
});

test('Metabolism Stage 3: Full 118 Periodic Elements, Compound Molar Masses, and Voxel Mineralogy Composition', () => {
  // 1. All 118 IUPAC elements present in strict order 1..118 with valid atomic masses
  assert.equal(PERIODIC_ELEMENTS.length, 118);
  for (let i = 0; i < PERIODIC_ELEMENTS.length; i++) {
    const el = PERIODIC_ELEMENTS[i];
    assert.equal(el.atomicNumber, i + 1);
    assert.ok(el.atomicMassGPerMol > 0);
    assert.ok(el.symbol.length >= 1 && el.symbol.length <= 3);
  }

  // 2. Compound molar mass strictly equals sum of constituent element masses (no string parsing in solver)
  const glucose = COMPOUND_CATALOG.find((c) => c.id === 'C6H12O6');
  assert.ok(glucose);
  const expectedGlucoseKgMol = computeCompoundMolarMassKgPerMol({ C: 6, H: 12, O: 6 });
  assert.ok(Math.abs(glucose.molarMassKgPerMol - expectedGlucoseKgMol) < 1e-6);
  assert.ok(Math.abs(glucose.molarMassKgPerMol - 0.180156) < 0.001);

  // 3. Every Voxel MaterialId mineral composition weights sum to 1.0 & elemental mass breakdown sums to 100%
  for (const matId of [
    MaterialId.Air,
    MaterialId.Soil,
    MaterialId.Stone,
    MaterialId.Basalt,
    MaterialId.Crystal,
    MaterialId.Ice,
    MaterialId.Sandstone,
  ]) {
    const comp = VOXEL_MATERIAL_COMPOSITIONS[matId];
    assert.ok(comp && comp.components.length >= 1);
    const weightSum = comp.components.reduce((acc, m) => acc + m.weightFraction, 0);
    assert.ok(Math.abs(weightSum - 1.0) < 1e-5, `Material ${matId} mineral sum ${weightSum} != 1`);

    const breakdown = computeMaterialElementalBreakdown(matId);
    const pctSum = breakdown.reduce((acc, item) => acc + item.weightPercent, 0);
    assert.ok(Math.abs(pctSum - 100) < 1e-3, `Material ${matId} elemental pct sum ${pctSum} != 100`);
  }
});

test('Metabolism Stage 3: Planetary Carbon-Water, Cellular Metabolism & Hydrology Hypergraphs conserve atoms, mass & drive bioenergetics', () => {
  // 1. Atomic element conservation + molar mass conservation across all 3 real biogeochemical/cellular hypergraphs
  for (const hg of [
    createPlanetaryCarbonWaterHypergraph(),
    createCellularMetabolismHypergraph(),
    createPlanetaryHydrologyHypergraph(),
  ]) {
    const elemCheck = verifyHypergraphElementBalance(hg);
    assert.equal(elemCheck.isElementBalanced, true, `Element balance failed for ${hg.uiTitle}`);
    assert.equal(hg.isStoichMassConserved, true, `Hypergraph mass balance failed for ${hg.uiTitle}`);
    for (let r = 0; r < hg.numReactions; r++) {
      assert.ok(
        Math.abs(hg.stoichMassResiduals[r]) < 1e-6,
        `Mass residual too large for ${hg.reactions[r].uiName}: ${hg.stoichMassResiduals[r]}`,
      );
    }
  }

  // 2. Planetary Carbon-Water Cycle run: mass conserved, reaction rates populated, Vox chemical probe works
  const cwRunner = new MetabolismSimRunner('planetary_carbon_water', 2, 10.0, 7.0);
  for (let i = 0; i < 12; i++) {
    const tel = cwRunner.stepOnce(0.05);
    assert.equal(tel.conservation.conserved, true);
    assert.ok(tel.conservation.relativeError < 1e-5);
  }
  const cwSnap = cwRunner.getSummarySnapshot();
  assert.equal(cwSnap.telemetry.meanReactionRates.length, cwSnap.hypergraph.reactions.length);
  const voxProf = cwRunner.getVoxChemicalProfile(0, 7.0, 0);
  assert.equal(voxProf.speciesConcentrations.length, 6);
  assert.ok(voxProf.elementalBreakdown.length >= 2);

  // 3. Cellular Metabolism run: aerobic dominance when O2 rich; anaerobic fermentation share rises when O2 depleted
  const cellRunner = new MetabolismSimRunner('cellular_metabolism', 2, 10.0, 7.0);
  for (let i = 0; i < 8; i++) {
    cellRunner.stepOnce(0.05);
  }
  const aeroBio = computeCellularBioTelemetry(cellRunner.grid.hypergraph, cellRunner.grid.lastTelemetry);
  assert.ok(aeroBio.atpSynthesisRateMmolLs > 0);
  assert.ok(aeroBio.aerobicSharePct > 50, `Expected aerobic share > 50% with O2 present, got ${aeroBio.aerobicSharePct}`);

  // Deplete O2 across grid -> anaerobic glycolysis / lactate share increases substantially
  const S = cellRunner.grid.hypergraph.numSpecies;
  for (let c = 0; c < cellRunner.grid.totalCells; c++) {
    cellRunner.grid.speciesConc[c * S + 0] = 2.4; // rich glucose
    cellRunner.grid.speciesConc[c * S + 1] = 0.0; // anoxic O2
  }
  cellRunner.stepOnce(0.05);
  const anoxBio = computeCellularBioTelemetry(cellRunner.grid.hypergraph, cellRunner.grid.lastTelemetry);
  assert.ok(
    anoxBio.anaerobicSharePct > aeroBio.anaerobicSharePct,
    `Expected anaerobic share under hypoxia (${anoxBio.anaerobicSharePct}%) > normoxia (${aeroBio.anaerobicSharePct}%)`,
  );
});

test('Metabolism Stage 3: 6-Species GPU Ping-Pong Stencil Parity (Planetary Carbon-Water Cycle)', () => {
  const hg = createPlanetaryCarbonWaterHypergraph();
  const packed = packHypergraphKineticsVec4(hg);
  assert.equal(packed.length, PACKED_KINETICS_VEC4_COUNT * 4);

  const grid = new EulerianFvmGrid({
    chunksPerAxis: 1,
    worldHalf: 10.0,
    baseRadius: 7.0,
    hypergraph: hg,
    boundaryMode: 'closed',
  });
  const n = grid.cellsPerAxis;
  const desc = buildFvmGridDescriptor(grid);
  const total = desc.totalCells;
  const s012Ping = new Float32Array(total * 4);
  const s012Pong = new Float32Array(total * 4);
  const s345Ping = new Float32Array(total * 4);
  const s345Pong = new Float32Array(total * 4);
  const auxPing = new Float32Array(total * 4);
  const auxPong = new Float32Array(total * 4);
  const velPor = new Float32Array(total * 4);
  const meta = new Float32Array(total * 4);
  const diag = new Float32Array(total * 4);

  for (let iz = 0; iz < n; iz++) {
    for (let iy = 0; iy < n; iy++) {
      for (let ix = 0; ix < n; ix++) {
        const idx = ix + iy * n + iz * n * n;
        s012Ping[idx * 4 + 0] = 1.2; // CO2
        s012Ping[idx * 4 + 1] = 0.6; // H2O(g)
        s012Ping[idx * 4 + 2] = ix < 4 ? 2.0 : 0.8; // H2O(l)
        s012Ping[idx * 4 + 3] = 296 * 2200; // internal energy
        s345Ping[idx * 4 + 0] = ix < 4 ? 1.1 : 0.2; // CH2O
        s345Ping[idx * 4 + 1] = 0.9; // O2
        s345Ping[idx * 4 + 2] = 0.1; // CH4
        auxPing[idx * 4 + 3] = 296;
        velPor[idx * 4 + 3] = 0.7;
        meta[idx * 4 + 0] = 1.0;
        meta[idx * 4 + 1] = 1.0;
        meta[idx * 4 + 2] = 1.0;
      }
    }
  }

  let maxErr = 0;
  for (let s = 0; s < 10; s++) {
    const even = s % 2 === 0;
    const res = evaluateSymmetricFluxReactionStepCpuReference(
      desc,
      hg,
      even ? s012Ping : s012Pong,
      even ? s012Pong : s012Ping,
      even ? auxPing : auxPong,
      even ? auxPong : auxPing,
      velPor,
      meta,
      diag,
      {
        dtSec: 0.04,
        boundaryMode: 'closed',
        feedRatePerSec: 0,
        exhaustRatePerSec: 0,
        feedConcentrationMolM3: 0,
        ambientTempK: 296,
      },
      even ? s345Ping : s345Pong,
      even ? s345Pong : s345Ping,
    );
    if (res.relativeError > maxErr) maxErr = res.relativeError;
    assert.equal(res.meanConcentrations.length, 6);
    assert.ok(res.meanConcentrations.every((v) => Number.isFinite(v) && v >= 0));
  }
  assert.ok(maxErr < 1e-5, `Expected 6-species GPU stencil mass conservation < 1e-5, got ${maxErr}`);
});

test('Metabolism Stage 4: Mineral/Rate 6-channel FVM render view & VoxChemicalProfile live formula evaluations', () => {
  const runner = new MetabolismSimRunner('planetary_carbon_water', 2, 10.0, 7.0);
  for (let i = 0; i < 6; i++) {
    runner.stepOnce(0.05);
  }

  // 1. FvmRenderFieldView exposes porosity and entropyProdRate read-only buffers
  const view = runner.getReadOnlyRenderView();
  assert.equal(view.porosity.length, runner.grid.totalCells);
  assert.equal(view.entropyProdRate.length, runner.grid.totalCells);

  // 2. sampleFvmRenderColor supports 'mineral' (with MaterialId) & 'rate' channels cleanly
  const rgbMineral: [number, number, number] = [0, 0, 0];
  const rgbRate: [number, number, number] = [0, 0, 0];
  const hitMineral = sampleFvmRenderColor(view, 0, 7.0, 0, 'mineral', rgbMineral, MaterialId.Crystal);
  const hitRate = sampleFvmRenderColor(view, 0, 7.0, 0, 'rate', rgbRate);
  assert.equal(hitMineral, true);
  assert.equal(hitRate, true);
  assert.ok(rgbMineral.every((c) => Number.isFinite(c) && c >= 0 && c <= 1));
  assert.ok(rgbRate.every((c) => Number.isFinite(c) && c >= 0 && c <= 1));

  // 3. VoxChemicalProfile carries full thermodynamic & kinetic substitution fields matching core math
  const prof = runner.getVoxChemicalProfile(0, 7.0, 0);
  assert.ok(prof.cellVolumeM3 > 0);
  assert.ok(prof.heatCapacityJm3K >= 1800);
  assert.ok(prof.internalEnergyJm3 > 0);
  assert.ok(prof.voxelMassKg > 0);
  assert.equal(prof.reactionEvaluations.length, runner.grid.hypergraph.reactions.length);

  const rxn0 = runner.grid.hypergraph.reactions[0];
  const eval0 = prof.reactionEvaluations[0];
  const expectedTpGate = evaluateTpWindowGate(rxn0, prof.temperatureK, prof.pressureAtm);
  const expectedKf =
    evaluateArrheniusRateConstant(
      runner.grid.hypergraph.calibratedForwardA[0],
      runner.grid.hypergraph.calibratedForwardEaJ[0],
      rxn0.tempExponentBeta ?? 0,
      prof.temperatureK,
    ) * expectedTpGate;
  assert.ok(Math.abs(eval0.tpGate - expectedTpGate) < 1e-6);
  assert.ok(Math.abs(eval0.kf - expectedKf) < 1e-6);
  assert.ok(Number.isFinite(eval0.enthalpyRateWm3));
});

test('Metabolism Stage 5: Core-Mantle-Crust Stratification, Reversible Cutaway, Epic Landforms & pangaea_epic Preset', () => {
  const epicPreset = PLANET_PRESETS.find((p) => p.id === 'pangaea_epic');
  assert.ok(epicPreset, 'Expected pangaea_epic preset in PLANET_PRESETS');

  const planet = new VoxelPlanet({ ...epicPreset.config, voxelRadius: 18 });
  const R = planet.baseRadius;

  // 1. Stratified Core-Mantle-Crust materials
  const coreMat = planet.sampleNearestMaterial(0, 0, 0);
  const outerCoreMat = planet.sampleNearestMaterial(R * 0.23, 0, 0);
  const mantleSamples = [
    planet.sampleNearestMaterial(R * 0.72, 0, 0),
    planet.sampleNearestMaterial(-R * 0.72, 0, 0),
    planet.sampleNearestMaterial(0, R * 0.72, 0),
    planet.sampleNearestMaterial(0, 0, R * 0.72),
  ];
  assert.equal(coreMat, MaterialId.Crystal, 'Inner Core (r < 0.17 R0) should be crystalline Fe-Ni');
  assert.ok(
    outerCoreMat === MaterialId.Basalt || outerCoreMat === MaterialId.Crystal,
    'Outer Core / Deep Mantle should be molten Basalt or Crystal vein',
  );
  assert.ok(
    mantleSamples.every((m) => m === MaterialId.Stone || m === MaterialId.Crystal),
    'Upper Mantle / Lower Crust should consist of silicate Stone and rising Crystal plume conduits',
  );
  assert.ok(
    mantleSamples.includes(MaterialId.Stone),
    'Expected silicate Stone across Upper Mantle shell',
  );

  // 2. Epic basins & craters seeded cleanly with water
  assert.ok(
    planet.lakeBasinCenters.length >= 4,
    `Expected >= 4 crater+tectonic basin centers, got ${planet.lakeBasinCenters.length}`,
  );
  const fluid = new FluidSim();
  fluid.seedInitialLakes(planet);
  assert.ok(fluid.activeCount >= 200, `Expected water particles across lakes/basins, got ${fluid.activeCount}`);

  // 3. Reversible 90-deg spherical cutaway exposes core while preserving exact pre-cutaway restore
  const preDens = planet.sampleDensity(R * 0.45, R * 0.45, R * 0.45);
  assert.ok(preDens > 0, 'Crust/mantle quadrant should initially be solid');

  const toggledOn = planet.setInteriorCutaway(true);
  assert.equal(toggledOn, true);
  assert.equal(planet.isInteriorCutawayEnabled(), true);
  assert.ok(planet.sampleDensity(0, 0, 0) > 0, 'Inner core sphere must remain solid inside cutaway');
  assert.ok(
    planet.sampleDensity(R * 0.45, R * 0.45, R * 0.45) <= 0,
    'Exposed (+X,+Y,+Z) octant outside core must be carved open',
  );

  const toggledOff = planet.setInteriorCutaway(false);
  assert.equal(toggledOff, true);
  assert.equal(planet.isInteriorCutawayEnabled(), false);
  const postRestoreDens = planet.sampleDensity(R * 0.45, R * 0.45, R * 0.45);
  assert.ok(
    Math.abs(postRestoreDens - preDens) < 1e-5,
    `Expected exact restoration after disabling cutaway (${preDens} vs ${postRestoreDens})`,
  );
});

test('Metabolism Stage 5: FVM-Driven Volcanism, Tectonic Quakes, Plateau Uplift, Fluvial Erosion & Deep-Time Epochs', () => {
  const R = 13.0;
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  const runner = new MetabolismSimRunner('planetary_carbon_water', 3, planet.worldHalf, R);
  runner.bindToPlanet(planet, [0.7, 0.5, 0.5], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);

  // 1. Trigger volcano: builds volcanic basalt cone, degasses heat & CO2 into FVM grid
  const rev0 = planet.voxelRevision;
  const gridRev0 = runner.grid.revision;
  const vRes = runner.triggerGeologicalEvent('volcano', planet, [R, 0, 0]);
  assert.ok(vRes.terrainOps.some((o) => o.mode === 'volcano'));
  assert.ok(vRes.hotspots.length >= 1 && vRes.hotspots[0].deltaC >= 400);
  assert.ok(planet.voxelRevision > rev0);
  assert.ok(runner.grid.revision > gridRev0);

  // 2. Trigger earthquake: records Mw >= 6.0 and fractures fault porosity
  const qRes = runner.triggerGeologicalEvent('quake', planet, [0, R, 0]);
  assert.ok(qRes.quakes.length === 1 && qRes.quakes[0].magnitudeMw >= 6.0);
  assert.ok(qRes.terrainOps.some((o) => o.mode === 'quake' && o.shape === 'cylinder'));

  // 3. Trigger uplift & fluvial erosion: spawns rain particles & modifies sandstone/stone
  const eRes = runner.triggerGeologicalEvent('erosion', planet, [0, 0, R]);
  assert.ok(eRes.fluidOps.some((f) => f.kind === 'spawn_rain'));

  // 4. Autonomous CPU FVM tectonic/fluvial evaluation responds cleanly to thermal & flux anomalies
  const idx = runner.grid.cellIndex(
    Math.floor(runner.grid.cellsPerAxis / 2),
    Math.min(runner.grid.cellsPerAxis - 1, Math.floor(runner.grid.cellsPerAxis * 0.78)),
    Math.floor(runner.grid.cellsPerAxis / 2),
  );
  runner.grid.activeMask[idx] = 1;
  runner.grid.temperatureK[idx] = runner.grid.ambientTempK + 210;
  runner.grid.pressureAtm[idx] = 6.5;
  runner.grid.fluxX[idx] = 0.25;
  const accum = new Float32Array(runner.grid.totalCells).fill(2.0);
  const autoGeo = evaluateTectonicAndFluvialCandidatesFromCpuGrid(
    runner.grid,
    planet,
    DEFAULT_PLANETARY_FEEDBACK_CONFIG,
    { ...DEFAULT_GEOLOGICAL_EVOLUTION_CONFIG, epochAcceleration: 25 },
    accum,
    1.0,
    5,
  );
  assert.ok(autoGeo.terrainOps.length >= 1, 'High FVM thermal/flux gradients should trigger autonomous geological ops');

  // 5. Deep-Time Epoch ("沧海桑田"): steps coupled solver and executes multi-process morphogenesis
  const epochRes = runner.runDeepTimeEpoch(10, planet);
  assert.ok(epochRes.stepsExecuted >= 3);
  assert.ok(epochRes.terrainOpsApplied >= 4);
  const snap = runner.getSummarySnapshot();
  assert.ok(snap.geologicalStats.geologicalAgeMyr >= 10);
  assert.ok(snap.geologicalStats.activeVolcanoCount >= 1);
  assert.ok(snap.geologicalStats.quakeCount >= 2);
  assert.ok(snap.geologicalStats.recentGeoEvents.length >= 3);
  assert.equal(snap.telemetry.conservation.conserved, true);
});

test('Distant Horizons LOD: surface horizon pyramid, strict timeBudgetMs cap, non-overlapping partition, and extended clip far', () => {
  // 1. Extended horizon clip plane reaches planetary limb while keeping 24-bit depth ratio healthy
  const dhClips = computeSafeClipPlanes(1.5, 1.6, 26.0, 62);
  assert.ok(
    dhClips.far >= 26.0 * 4.4,
    `Expected horizon far clip >= 4.4*R (114.4m), got ${dhClips.far}`,
  );
  assert.ok(
    dhClips.far / dhClips.near <= 2.5e5,
    `Expected depth ratio <= 2.5e5, got ${dhClips.far / dhClips.near}`,
  );

  // 2. Time-budgeted streaming caps work per pass cleanly and converges incrementally
  const epicPreset = PLANET_PRESETS.find((p) => p.id === 'pangaea_epic');
  assert.ok(epicPreset, 'Expected pangaea_epic preset');
  const epicCfg = {
    ...epicPreset!.config,
    seed: 661122,
  };
  const planet = new VoxelPlanet(epicCfg);
  assert.equal(planet.isHighResStreaming, true);

  const sy = planet.findSurfaceRadiusAlongRay(0, 1, 0);
  const camPos: [number, number, number] = [0, sy + 1.4, 0];
  const camFwd: [number, number, number] = [0, 0, -1];
  const focusPos: [number, number, number] = [0, sy, -2.5];

  const firstBudgeted = planet.streamHighResAround(
    focusPos[0],
    focusPos[1],
    focusPos[2],
    'blocky',
    40,
    2.8,
    camPos,
    camFwd,
    { lodMode: 'auto', lod0Dist: 38, timeBudgetMs: 0.01, distantHorizon: true },
  );
  assert.equal(firstBudgeted.active, true);
  assert.ok(firstBudgeted.pendingTotal > 0, 'Tiny timeBudgetMs should defer remaining builds to subsequent frames');
  assert.ok(
    firstBudgeted.rebuiltMeshes.length <= 12,
    `Expected timeBudgetMs=0.01 to yield quickly with <=12 built meshes, got ${firstBudgeted.rebuiltMeshes.length}`,
  );

  // 3. Converge Distant Horizons surface pyramid across horizon
  let lastBatch = firstBudgeted;
  for (let pass = 0; pass < 60 && lastBatch.pendingTotal > 0; pass++) {
    lastBatch = planet.streamHighResAround(
      focusPos[0],
      focusPos[1],
      focusPos[2],
      'blocky',
      48,
      2.8,
      camPos,
      camFwd,
      { lodMode: 'auto', lod0Dist: 38, distantHorizon: true },
    );
  }
  assert.equal(lastBatch.pendingTotal, 0, 'Distant Horizons pyramid should converge completely');
  assert.equal(lastBatch.hideMacro, true);

  // Verify non-overlapping dyadic partition invariant
  for (const kStr of lastBatch.desiredKeys) {
    const [smStr, coords] = kStr.split(':');
    const sm = Number(smStr);
    const [cx, cy, cz] = coords.split(',').map(Number);
    let ax = cx;
    let ay = cy;
    let az = cz;
    for (let asm = sm * 2; asm <= 1024; asm *= 2) {
      ax = Math.floor(ax / 2);
      ay = Math.floor(ay / 2);
      az = Math.floor(az / 2);
      assert.equal(
        lastBatch.desiredKeys.has(`${asm}:${ax},${ay},${az}`),
        false,
        `Overlapping Distant Horizons leaf ${kStr} and ancestor ${asm}:${ax},${ay},${az}`,
      );
    }
  }

  // Verify multi-tier LOD cascade covers foreground 1:1 blocks and wide horizon shells
  const scaleCounts = new Map<number, number>();
  let maxDistInForwardCone = 0;
  let forwardHighResCount = 0;
  for (const kStr of lastBatch.desiredKeys) {
    const ch = planet.sparseChunks.get(kStr);
    if (!ch || ch.isEmpty) continue;
    scaleCounts.set(ch.scaleMult, (scaleCounts.get(ch.scaleMult) ?? 0) + 1);
    const span = 8 * ch.stepSize;
    const dx = ch.originX + span * 0.5 - camPos[0];
    const dy = ch.originY + span * 0.5 - camPos[1];
    const dz = ch.originZ + span * 0.5 - camPos[2];
    const dist = Math.hypot(dx, dy, dz);
    const fwdDot = dist > 1e-4 ? (dx * camFwd[0] + dy * camFwd[1] + dz * camFwd[2]) / dist : 1;
    if (fwdDot > 0.25 && ch.scaleMult <= 4) {
      forwardHighResCount++;
      if (dist > maxDistInForwardCone) maxDistInForwardCone = dist;
    }
  }
  assert.ok((scaleCounts.get(1) ?? 0) >= 4, `Expected native 1:1 foreground chunks, got ${scaleCounts.get(1) ?? 0}`);
  assert.ok(scaleCounts.size >= 3, `Expected >=3 active LOD scales in Distant Horizons pyramid, got ${scaleCounts.size}`);
  assert.ok(forwardHighResCount >= 30, `Expected broad horizon dome in forward cone, got ${forwardHighResCount}`);
  assert.ok(maxDistInForwardCone >= 12.0, `Expected sweeping horizon reach >= 12m, got ${maxDistInForwardCone.toFixed(2)}m`);
});

function makeDummyHistoryEntry(id: number, label: string): VoxelHistoryEntry {
  return {
    id,
    label,
    timestamp: 1000 + id,
    center: [0, 13, 0],
    radius: 1.5,
    macro: {
      indices: new Uint32Array([id]),
      prevDensity: new Float32Array([0]),
      nextDensity: new Float32Array([id]),
      prevMaterial: new Uint8Array([MaterialId.Stone]),
      nextMaterial: new Uint8Array([MaterialId.Soil]),
      dirtyChunkIndices: new Uint32Array([0]),
    },
    sparseChunks: [],
    brushOpsChanged: false,
  };
}

test('CircularVoxelHistoryBuffer enforces fixed capacity wrap-around, redo branch truncation, and clear', () => {
  const ring = new CircularVoxelHistoryBuffer(3);
  assert.equal(ring.capacity, 3);
  assert.equal(ring.canUndo(), false);
  assert.equal(ring.canRedo(), false);
  assert.equal(ring.undo(), null);
  assert.equal(ring.redo(), null);

  // Push 4 entries into capacity-3 circular buffer: entry 1 should be overwritten
  ring.push(makeDummyHistoryEntry(1, 'op-1'));
  ring.push(makeDummyHistoryEntry(2, 'op-2'));
  ring.push(makeDummyHistoryEntry(3, 'op-3'));
  assert.equal(ring.getSize(), 3);
  assert.equal(ring.getHeadIndex(), 0);
  assert.equal(ring.getUndoCount(), 3);
  assert.equal(ring.getRedoCount(), 0);

  ring.push(makeDummyHistoryEntry(4, 'op-4'));
  assert.equal(ring.getSize(), 3);
  assert.equal(ring.getHeadIndex(), 1, 'Head should wrap modulo capacity=3 after oldest overwrite');
  assert.equal(ring.getUndoCount(), 3);
  assert.equal(ring.peekUndoLabel(), 'op-4');
  assert.deepEqual(
    ring.getUndoEntriesOrdered().map((e) => e.id),
    [2, 3, 4],
  );

  // Undo twice (op-4, op-3) and redo once (op-3)
  assert.equal(ring.undo()?.id, 4);
  assert.equal(ring.undo()?.id, 3);
  assert.equal(ring.getUndoCount(), 1);
  assert.equal(ring.getRedoCount(), 2);
  assert.equal(ring.peekUndoLabel(), 'op-2');
  assert.equal(ring.peekRedoLabel(), 'op-3');

  assert.equal(ring.redo()?.id, 3);
  assert.equal(ring.getUndoCount(), 2);
  assert.equal(ring.getRedoCount(), 1);
  assert.equal(ring.peekRedoLabel(), 'op-4');

  // New push truncates invalidated redo tail (op-4)
  ring.push(makeDummyHistoryEntry(5, 'op-5'));
  assert.equal(ring.canRedo(), false);
  assert.equal(ring.getRedoCount(), 0);
  assert.equal(ring.getUndoCount(), 3);
  assert.deepEqual(
    ring.getUndoEntriesOrdered().map((e) => e.id),
    [2, 3, 5],
  );

  // Undo past empty stops at op-2 and never leaks overwritten op-1
  assert.equal(ring.undo()?.id, 5);
  assert.equal(ring.undo()?.id, 3);
  assert.equal(ring.undo()?.id, 2);
  assert.equal(ring.canUndo(), false);
  assert.equal(ring.undo(), null);
  assert.equal(ring.getRedoCount(), 3);

  // Push after undoing everything resets stack to single entry
  ring.push(makeDummyHistoryEntry(6, 'op-6'));
  assert.equal(ring.getSize(), 1);
  assert.equal(ring.getUndoCount(), 1);
  assert.equal(ring.canRedo(), false);
  assert.equal(ring.peekUndoLabel(), 'op-6');

  ring.clear();
  assert.equal(ring.getSize(), 0);
  assert.equal(ring.canUndo(), false);
  assert.equal(ring.canRedo(), false);
});

test('VoxelPlanet sculpting undo/redo reverts and re-applies macro edits, continuous strokes, paint, and SVO sparse chunks', () => {
  // 1. Macro sculpting round-trip + stroke coalescing + redo truncation
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 18, radius: 13 });
  const hit = planet.raycastTerrain(0, 26, 0, 0, -1, 0, 30);
  assert.equal(hit.hit, true);

  const baselineDensity = new Float32Array(planet.density);
  const baselineMaterial = new Uint8Array(planet.material);

  // Step 1: Single carve edit
  planet.applyBrush(hit.x, hit.y, hit.z, 'carve', 2.4, 2.0, MaterialId.Air);
  assert.equal(planet.canUndo(), true);
  assert.equal(planet.getHistorySnapshot().undoCount, 1);
  assert.ok(
    planet.sampleDensity(hit.x - hit.nx * 0.4, hit.y - hit.ny * 0.4, hit.z - hit.nz * 0.4) <
      0.5,
  );
  const afterCarveDensity = new Float32Array(planet.density);
  const afterCarveMaterial = new Uint8Array(planet.material);

  // Step 2: Continuous multi-step drag grouped into ONE stroke entry
  planet.beginHistoryStroke('连续拖拽塑形');
  planet.applyBrush(hit.x + 1.2, hit.y, hit.z, 'build', 1.8, 1.8, MaterialId.Crystal);
  planet.applyBrush(hit.x + 2.4, hit.y, hit.z, 'build', 1.8, 1.8, MaterialId.Crystal);
  planet.applyBrush(hit.x + 2.4, hit.y, hit.z, 'paint', 2.0, 1.0, MaterialId.Ice);
  const committedStroke = planet.commitHistoryStroke();
  assert.ok(committedStroke !== null);
  assert.equal(committedStroke?.label, '连续拖拽塑形');
  assert.equal(planet.getHistorySnapshot().undoCount, 2);

  const afterStrokeDensity = new Float32Array(planet.density);
  const afterStrokeMaterial = new Uint8Array(planet.material);

  // runWithoutHistory ignores background mutations without pushing history
  planet.runWithoutHistory(() => {
    assert.equal(planet.getHistorySnapshot().undoCount, 2);
  });

  // Undo continuous stroke -> exact match with post-carve state
  const undoStroke = planet.undo();
  assert.ok(undoStroke !== null);
  assert.equal(planet.getHistorySnapshot().undoCount, 1);
  assert.equal(planet.getHistorySnapshot().redoCount, 1);
  assert.deepEqual(planet.density, afterCarveDensity);
  assert.deepEqual(planet.material, afterCarveMaterial);

  // Redo continuous stroke -> exact match with post-stroke state
  const redoStroke = planet.redo();
  assert.ok(redoStroke !== null);
  assert.equal(planet.getHistorySnapshot().undoCount, 2);
  assert.equal(planet.getHistorySnapshot().redoCount, 0);
  assert.deepEqual(planet.density, afterStrokeDensity);
  assert.deepEqual(planet.material, afterStrokeMaterial);

  // Undo both operations back to baseline seed terrain
  assert.ok(planet.undo() !== null);
  assert.ok(planet.undo() !== null);
  assert.equal(planet.canUndo(), false);
  assert.equal(planet.getHistorySnapshot().redoCount, 2);
  assert.deepEqual(planet.density, baselineDensity);
  assert.deepEqual(planet.material, baselineMaterial);

  // Perform a new edit after undoing everything: old redo branch must be discarded
  planet.applyBrush(hit.x, hit.y, hit.z, 'crater', 2.6, 2.2, MaterialId.Basalt, {
    rimHeight: 0.75,
    rimMaterial: MaterialId.Sandstone,
  });
  assert.equal(planet.canRedo(), false);
  assert.equal(planet.getHistorySnapshot().undoCount, 1);
  assert.ok(planet.undo() !== null);
  assert.deepEqual(planet.density, baselineDensity);
  assert.deepEqual(planet.material, baselineMaterial);

  // Regenerate clears history
  planet.applyBrush(hit.x, hit.y, hit.z, 'build', 1.5, 1.5, MaterialId.Stone);
  assert.equal(planet.canUndo(), true);
  planet.generatePlanet(planet.seedConfig);
  assert.equal(planet.canUndo(), false);
  assert.equal(planet.canRedo(), false);

  // 2. High-res (>1B^3 SVO) sparse chunk + brushOps undo/redo
  const svo = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 512, radius: 13 });
  const svoHit = svo.raycastTerrain(0, 26, 0, 0, -1, 0, 30);
  assert.equal(svoHit.hit, true);
  const probeY = svoHit.y - svoHit.ny * 0.15;
  const origDens = svo.sampleDensity(svoHit.x, probeY, svoHit.z);
  assert.ok(origDens > 0);

  svo.applyBrush(svoHit.x, svoHit.y, svoHit.z, 'carve', 0.85, 2.4, MaterialId.Air);
  const carvedDens = svo.sampleDensity(svoHit.x, probeY, svoHit.z);
  assert.ok(carvedDens < origDens, 'SVO carve should lower density at probe point');

  const svoUndo = svo.undo();
  assert.ok(svoUndo !== null);
  const undoneDens = svo.sampleDensity(svoHit.x, probeY, svoHit.z);
  assert.ok(
    Math.abs(undoneDens - origDens) < 1e-5,
    `SVO undo should restore exact pre-carve density (${origDens}), got ${undoneDens}`,
  );

  const svoRedo = svo.redo();
  assert.ok(svoRedo !== null);
  const redoneDens = svo.sampleDensity(svoHit.x, probeY, svoHit.z);
  assert.ok(
    Math.abs(redoneDens - carvedDens) < 1e-5,
    `SVO redo should restore exact carved density (${carvedDens}), got ${redoneDens}`,
  );
});

test('GPU Voxel Pipeline physics: lithostatic overburden, magma blackbody emission, pressure stress ramp & MaterialId.Magma geochemistry', () => {
  // 1. Lithostatic overburden increases monotonically from surface to core & responds to gravity/density/heat
  const surfP = computeVoxelLithostaticPressureAtm(13.0, 13.0, 1.0, 1.0, MaterialId.Basalt, 290, 0);
  const midP = computeVoxelLithostaticPressureAtm(7.0, 13.0, 1.0, 1.0, MaterialId.Basalt, 900, 0);
  const coreP = computeVoxelLithostaticPressureAtm(0.5, 13.0, 1.0, 1.0, MaterialId.Basalt, 3200, 150);
  assert.ok(Math.abs(surfP - 1.0) < 1e-4, `Expected surface overburden ~1 atm, got ${surfP}`);
  assert.ok(midP > surfP * 100, `Expected mid-mantle overburden >> surface, got ${midP}`);
  assert.ok(coreP > midP, `Expected deep core overburden > mid-mantle (${coreP} > ${midP})`);

  // Higher gravity scales lithostatic overburden proportionally
  const highGP = computeVoxelLithostaticPressureAtm(7.0, 13.0, 1.0, 2.5, MaterialId.Basalt, 290, 0);
  const lowGP = computeVoxelLithostaticPressureAtm(7.0, 13.0, 1.0, 1.0, MaterialId.Basalt, 290, 0);
  assert.ok(highGP > lowGP * 2.0);

  // 2. Pressure colormap spans cool deep blue (low P) -> amber/rose-crimson (high P)
  const lowColor = pressureAtmToRgb(0.5);
  const highColor = pressureAtmToRgb(12000);
  assert.ok(lowColor[2] > lowColor[0], 'Low pressure color should be cool blue-cyan');
  assert.ok(highColor[0] > highColor[2], 'Extreme overburden pressure color should be warm crimson');

  // 3. Magma blackbody curve cools from bright white-yellow (1900K) to deep ember red (920K)
  const hotBb = evaluateBlackbodyMagmaRgb(1900);
  const coolBb = evaluateBlackbodyMagmaRgb(920);
  assert.ok(hotBb[0] + hotBb[1] + hotBb[2] > coolBb[0] + coolBb[1] + coolBb[2]);
  assert.ok(coolBb[0] > coolBb[2], 'Cooling basaltic lava glows red-orange rather than blue');

  // 4. MaterialId.Magma geochemical profile & VoxelPlanet stats/sculpting integration
  const magmaComp = VOXEL_MATERIAL_COMPOSITIONS[MaterialId.Magma];
  assert.ok(magmaComp, 'Expected MaterialId.Magma geochemical composition entry');
  assert.ok(magmaComp.effectivePorosity > 0.2);
  assert.ok(magmaComp.components.length >= 3);

  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 18, radius: 13 });
  const hit = planet.raycastTerrain(0, 26, 0, 0, -1, 0, 30);
  assert.equal(hit.hit, true);
  planet.applyBrush(hit.x, hit.y, hit.z, 'paint', 2.6, 2.0, MaterialId.Magma);
  assert.equal(planet.sampleNearestMaterial(hit.x, hit.y, hit.z), MaterialId.Magma);
  const stats = planet.getVoxelStats();
  assert.ok(stats.materialCounts[MaterialId.Magma] > 0, 'Painted magma voxels must appear in getVoxelStats()');
});

test('Multiphase geological fluid physics: Arrhenius magma viscosity, Clausius-Clapeyron boiling, magma-water flash & basalt solidification', () => {
  // 1. Arrhenius viscosity rises exponentially as silicate melt cools toward solidus
  const hotVisc = evaluateArrheniusMagmaViscosity(1550);
  const warmVisc = evaluateArrheniusMagmaViscosity(1250);
  const solidusVisc = evaluateArrheniusMagmaViscosity(910);
  assert.ok(warmVisc > hotVisc, `Expected cooling magma viscosity to increase (${warmVisc} > ${hotVisc})`);
  assert.ok(solidusVisc > warmVisc * 2.0, `Expected sharp near-solidus viscosity spike (${solidusVisc} >> ${warmVisc})`);

  // 2. Clausius-Clapeyron boiling point increases with confining pressure
  const boilVac = computeBoilingPointK(0.2);
  const boil1Atm = computeBoilingPointK(1.0);
  const boilDeep = computeBoilingPointK(40.0);
  assert.ok(boilVac < 350 && boil1Atm > 370 && boil1Atm < 376, `1 atm boiling point expected ~373K, got ${boil1Atm}`);
  assert.ok(boilDeep > 500, `High confining pressure boiling point must exceed 500K, got ${boilDeep}`);

  // 3. EOS cell pressure rises with mass density and high temperature
  const pCold = computeMultiphaseCellPressureAtm(1.2, 0.2, 0.0, 0.0, 290, 1.0);
  const pHotMagma = computeMultiphaseCellPressureAtm(2.5, 0.8, 0.4, 0.1, 1480, 1.0);
  assert.ok(pHotMagma > pCold);

  const magmaCol = evaluateMagmaBlackbodyColor(1480);
  assert.ok(magmaCol[0] > 0.7 && magmaCol[0] > magmaCol[2]);

  // 4. CPU FluidSim multiphase simulation: magma + water thermal contact flashes Water -> Steam
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, voxelRadius: 18, radius: 13 });
  const sim = new FluidSim();
  const rSurf = planet.findSurfaceRadiusAlongRay(0, 1, 0);
  const y0 = rSurf + 0.55;

  for (let i = 0; i < 8; i++) {
    const jitter = (i - 3.5) * 0.08;
    sim.spawnMultiphaseParticle(jitter, y0, 0, 0, 0, 0, FluidPhase.Water, 355);
    sim.spawnMultiphaseParticle(jitter, y0 + 0.06, 0.05, 0, 0, 0, FluidPhase.Magma, 1750);
  }
  for (let step = 0; step < 30; step++) {
    sim.step(0.016, planet, GRAVITY_PARAMS, 2);
  }
  assert.ok(sim.steamCount > 0, `Expected hot magma-water contact to flash Steam particles, got ${sim.steamCount}`);
  assert.ok(sim.peakTempK > 900);

  // Snapshot round-trip preserves phases & temperatures
  const snap = sim.exportState();
  const restored = new FluidSim();
  restored.importState(snap);
  assert.equal(restored.activeCount, sim.activeCount);
  assert.ok(snap.phases && snap.phases.length === sim.activeCount);
  assert.ok(snap.temperaturesK && snap.temperaturesK.length === sim.activeCount);
  assert.deepEqual(restored.phase.slice(0, sim.activeCount), sim.phase.slice(0, sim.activeCount));

  // Cooling magma below solidus after ageSec > 1.2 solidifies into basalt accretion records
  const coolSim = new FluidSim();
  coolSim.spawnMultiphaseParticle(0, rSurf + 0.35, 0, 0, 0, 0, FluidPhase.Magma, 880);
  coolSim.ageSec[0] = 1.5;
  coolSim.step(0.016, planet, GRAVITY_PARAMS, 1);
  assert.ok(
    coolSim.solidifiedSites.length >= 1,
    'Sub-solidus aged magma particle should emit solidifiedSites basalt event',
  );
  assert.equal(coolSim.magmaCount, 0);
});

test('GpuVoxelPipeline uploadFromPlanet synchronously populates blocky surface instances and respects interior cutaway', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 202611, voxelRadius: 18, radius: 13 });
  const pipeline = new GpuVoxelPipeline(planet);
  pipeline.uploadFromPlanet(planet);

  assert.ok(
    pipeline.liveVisibleInstances > 1000,
    `Expected > 1000 initial visible surface cubes, got ${pipeline.liveVisibleInstances}`,
  );
  assert.equal(pipeline.instancedMesh.count, pipeline.liveVisibleInstances);
  assert.equal(pipeline.gpuHealthy, true);

  const posScale = pipeline.instPosScaleAttr.array as Float32Array;
  const meta = pipeline.instMetaAttr.array as Float32Array;
  assert.ok(posScale[3] > 0, 'First surface voxel must have positive cube scale');
  assert.ok(meta[1] >= 200 && meta[2] >= 0.02, 'Surface voxel meta must carry valid temperature and pressure');
  assert.equal((pipeline.instPosScaleAttr as unknown as { isStorageInstancedBufferAttribute?: boolean }).isStorageInstancedBufferAttribute, true);
  assert.equal((pipeline.instMetaAttr as unknown as { isStorageInstancedBufferAttribute?: boolean }).isStorageInstancedBufferAttribute, true);
  assert.equal(pipeline.instancedMesh.geometry.getAttribute('aInstPosScale'), pipeline.instPosScaleAttr);
  assert.equal(pipeline.instancedMesh.geometry.getAttribute('aInstMeta'), pipeline.instMetaAttr);
  const im = pipeline.instancedMesh.instanceMatrix.array as Float32Array;
  assert.deepEqual(Array.from(im.slice(0, 16)), [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);

  // Interior cutaway removes (+x, +y, +z) octant and exposes inner cross-section faces
  const cutCount = pipeline.rebuildSurfaceCpu(true);
  assert.ok(cutCount > 1000, `Expected non-empty cutaway surface cubes, got ${cutCount}`);
  assert.equal(pipeline.instancedMesh.count, cutCount);
  let foundInCutOctant = false;
  for (let i = 0; i < cutCount; i++) {
    const x = posScale[i * 4 + 0];
    const y = posScale[i * 4 + 1];
    const z = posScale[i * 4 + 2];
    if (x > 0 && y > 0 && z > 0) {
      foundInCutOctant = true;
      break;
    }
  }
  assert.equal(foundInCutOctant, false, 'Cutaway (+x,+y,+z) octant must have no emitted cubes');
  pipeline.dispose();
});

test('SmartSlider physics: velocity-adaptive acceleration, vertical microscope downshift, and inertia coasting', () => {
  // 1. Slow careful drag (<48 px/s) damps sensitivity (<1.0) for precision without jitter
  const slowStep = computeAdaptiveDragStep({
    currentNorm: 0.5,
    dxPx: 1,
    dyPx: 0,
    trackWidthPx: 200,
    dtSec: 0.05, // 20 px/s
    speedMult: 1.0,
    adaptiveAccel: true,
    accelSensitivity: 1.2,
    verticalFineGear: true,
  });
  assert.ok(slowStep.velocityPxPerSec < 48);
  assert.ok(slowStep.effectiveGain < 0.72, `Expected slow drag micro damping <0.72, got ${slowStep.effectiveGain}`);
  assert.ok(slowStep.gearTag.startsWith('精调'));

  // 2. Rapid flick (>260 px/s) triggers nonlinear ballistic boost (>1.5×, capped <=6.5×)
  const fastStep = computeAdaptiveDragStep({
    currentNorm: 0.2,
    dxPx: 24,
    dyPx: 0,
    trackWidthPx: 200,
    dtSec: 0.02, // 1200 px/s
    speedMult: 1.0,
    adaptiveAccel: true,
    accelSensitivity: 1.4,
    verticalFineGear: true,
  });
  assert.ok(fastStep.velocityPxPerSec > 1000);
  assert.ok(fastStep.effectiveGain > 2.0 && fastStep.effectiveGain <= 6.5, `Expected ballistic boost, got ${fastStep.effectiveGain}`);
  assert.ok(fastStep.gearTag.startsWith('加速'));

  // 3. Pulling cursor/touch vertically off-axis (|dy| = 90px) engages microscope downshift (<< 1.0)
  const microStep = computeAdaptiveDragStep({
    currentNorm: 0.5,
    dxPx: 4,
    dyPx: 90,
    trackWidthPx: 200,
    dtSec: 0.03,
    speedMult: 1.0,
    adaptiveAccel: true,
    accelSensitivity: 1.2,
    verticalFineGear: true,
  });
  assert.ok(microStep.effectiveGain < 0.15, `Expected vertical microscope gear <0.15×, got ${microStep.effectiveGain}`);
  assert.ok(microStep.gearTag.startsWith('显微'));

  // 4. Exponential inertia momentum coasting decays cleanly & stops on wall clamp
  let norm = 0.5;
  let vel = 1.8;
  for (let i = 0; i < 60; i++) {
    const res = stepInertiaMomentum(norm, vel, 0.02, 6.2);
    norm = res.nextNorm;
    vel = res.nextVelocity;
    if (!res.active) break;
  }
  assert.ok(norm > 0.65 && norm <= 1.0);
  const wallHit = stepInertiaMomentum(0.99, 3.0, 0.02, 6.2);
  assert.equal(wallHit.nextNorm, 1);
  assert.equal(wallHit.active, false);
});

test('SmartSlider multi-order number line: linear/log/scurve round-trip, zooming, ruler ticks & 4 snap modes', () => {
  // 1. Scale round-trips across huge log span (1e-7 .. 1e6) and centered S-curve
  const curves: Array<'linear' | 'log' | 'scurve'> = ['linear', 'log', 'scurve'];
  for (const curve of curves) {
    const lo = curve === 'log' ? 1e-7 : -100;
    const hi = curve === 'log' ? 1e6 : 100;
    for (const norm of [0, 0.18, 0.5, 0.77, 1]) {
      const val = sliderNormToValue(norm, lo, hi, curve);
      const back = valueToSliderNorm(val, lo, hi, curve);
      assert.ok(Math.abs(back - norm) < 1e-6, `Curve ${curve} round-trip failed at norm=${norm} -> ${back}`);
    }
  }

  // 2. Zoomable window magnifies around target center & respects bounds
  const zoomed = computeZoomedWindow(100, 1e-7, 1e6, 1e-7, 1e6, 0.2, 'log');
  assert.ok(zoomed.winMin > 1e-5 && zoomed.winMax < 1e6);
  assert.ok(zoomed.winMin < 100 && zoomed.winMax > 100);
  const ticks = generateZoomableRulerTicks(zoomed.winMin, zoomed.winMax, 'log', false);
  assert.ok(ticks.length >= 2);

  // 3. Fixed detents & 4 snap modes (free / integer / detents / 1-2-5 engineering grid)
  const detents = generateSmartFixedDetents(1e-7, 1e6, 'log', false, [
    { value: 0.35, label: '微缩' },
    { value: 1, label: '1×' },
  ]);
  assert.ok(detents.some((d) => Math.abs(d.value - 0.35) < 1e-4));
  assert.ok(detents.some((d) => Math.abs(d.value - 1) < 1e-4));

  const intSnapped = applySliderSnap(14.68, 'integer', {
    winMin: 0,
    winMax: 100,
    curve: 'linear',
  });
  assert.equal(intSnapped, 15);

  const detentSnapped = applySliderSnap(0.92, 'detents', {
    winMin: 1e-7,
    winMax: 1e6,
    curve: 'log',
    detents,
  });
  assert.equal(detentSnapped, 1);

  const eng125 = applySliderSnap(2.14, '125', {
    winMin: 0,
    winMax: 100,
    curve: 'linear',
  });
  assert.equal(eng125, 2);
  const eng125Large = applySliderSnap(4800, '125', {
    winMin: 0,
    winMax: 10000,
    curve: 'linear',
  });
  assert.equal(eng125Large, 5000);
});

test('SmartSlider extended controls: math/SI evaluator, shuttle, rotary vernier, decade stepper, LFO & history trail', () => {
  // 1. Safe recursive math & SI prefix evaluator (no eval)
  assert.equal(evaluateSmartMathInput('2^10', 1), 1024);
  assert.equal(evaluateSmartMathInput('*2.5', 4), 10);
  assert.equal(evaluateSmartMathInput('+25%', 200), 250);
  assert.equal(evaluateSmartMathInput('2.5k + 500', 0), 3000);
  assert.ok(Math.abs((evaluateSmartMathInput('40m', 0) ?? 0) - 0.04) < 1e-9);
  assert.ok(Math.abs((evaluateSmartMathInput('sqrt(144) / 3', 0) ?? 0) - 4) < 1e-9);
  assert.ok(Math.abs((evaluateSmartMathInput('pi * 2', 0) ?? 0) - Math.PI * 2) < 1e-9);
  assert.equal(evaluateSmartMathInput('invalid_token()', 5), null);
  assert.equal(evaluateSmartMathInput('1 / 0', 5), null);

  // 2. Spring-loaded shuttle grows nonlinearly with hold duration
  const shortHold = computeShuttleAccelerationRate(0.8, 0.05, 1.0);
  const longHold = computeShuttleAccelerationRate(0.8, 1.8, 1.0);
  assert.ok(longHold > shortHold * 3);
  assert.equal(computeShuttleAccelerationRate(0.01, 2.0, 1.0), 0);

  // 3. Rotary Vernier micrometer: outer rim (r=0.95) yields finer increment than inner hub (r=0.2)
  const innerDelta = stepRotaryVernierAngle(Math.PI, 0.2, 1.0);
  const outerDelta = stepRotaryVernierAngle(Math.PI, 0.95, 1.0);
  assert.ok(innerDelta > outerDelta * 3.5);

  // 4. Magnitude / decade stepper
  assert.equal(nudgeByMagnitudePlace(10, 1, 'decade', 0.1), 100);
  assert.equal(nudgeByMagnitudePlace(10, -1, 'decade', 0.1), 1);
  assert.equal(nudgeByMagnitudePlace(10, 1, 'half_double', 0.1), 20);
  assert.equal(nudgeByMagnitudePlace(12.34, 1, 'fine_unit', 0.1, { integer: true }), 13);

  // 5. Harmonic LFO generator stays within [minBound, maxBound]
  const sPeak = evaluateLfoWaveform(10, 8, 0.25, 'sine', 0, 20);
  const sTrough = evaluateLfoWaveform(10, 8, 0.75, 'sine', 0, 20);
  assert.equal(sPeak, 14);
  assert.equal(sTrough, 6);
  const triZero = evaluateLfoWaveform(50, 20, 0.5, 'triangle', 0, 100);
  assert.equal(triZero, 50);

  // 6. Deduplicated circular recent history trail
  let trail: number[] = [];
  trail = pushRecentSliderValue(trail, 10, 4);
  trail = pushRecentSliderValue(trail, 20, 4);
  trail = pushRecentSliderValue(trail, 10.0001, 4); // ~duplicate moves 10.0001 to front
  trail = pushRecentSliderValue(trail, 30, 4);
  assert.deepEqual(trail, [30, 10.0001, 20]);

  // 7. Transparent live-preview overlay high-precision readout, delta & panel mode preferences
  assert.equal(formatPrecisionSmartNumber(12.34567, false), '12.34567');
  assert.equal(formatPrecisionSmartNumber(1e-6, false), '1e-6');
  assert.equal(formatPrecisionSmartNumber(42.7, true), '43');
  assert.equal(formatSliderDeltaReadout(125, 100, false), 'Δ +25 (+25.0%)');
  assert.equal(formatSliderDeltaReadout(100, 100, false), 'Δ 0');

  updateGlobalSliderPrefs({ defaultPanelMode: 'transparent' });
  assert.equal(getGlobalSliderPrefs().defaultPanelMode, 'transparent');
  updateGlobalSliderPrefs({ defaultPanelMode: DEFAULT_GLOBAL_SLIDER_PREFS.defaultPanelMode });
  assert.equal(getGlobalSliderPrefs().defaultPanelMode, 'workbench');
});

test('Locomotion physics: vector 6DoF flight, XYZ Cartesian ortho axes, attitude telemetry & pref round-trip', () => {
  // 1. Cycle sequence walk_jetpack -> vector_flight -> xyz_ortho -> walk_jetpack
  assert.equal(NEXT_LOCOMOTION_MODE.walk_jetpack, 'vector_flight');
  assert.equal(NEXT_LOCOMOTION_MODE.vector_flight, 'xyz_ortho');
  assert.equal(NEXT_LOCOMOTION_MODE.xyz_ortho, 'walk_jetpack');

  // 2. Vector flight: projects forward lookDir, strafe rightDir, climb upDir, boosts 2.4x & damps cleanly
  const vecStep = computeVectorFlightVelocityStep({
    prevVel: [0, 0, 0],
    lookDir: [0, 0.6, -0.8],
    rightDir: [1, 0, 0],
    upDir: [0, 0.8, 0.6],
    moveForward: 1,
    moveRight: 0,
    moveUp: 0,
    boost: false,
    baseSpeed: 10,
    dt: 2.0, // near steady-state
  });
  assert.equal(vecStep.thrusting, true);
  assert.ok(Math.abs(vecStep.speedMs - 10) < 0.05);
  assert.ok(vecStep.vel[1] > 5.9 && vecStep.vel[2] < -7.9);

  const vecBoost = computeVectorFlightVelocityStep({
    prevVel: [0, 0, 0],
    lookDir: [0, 0, -1],
    rightDir: [1, 0, 0],
    upDir: [0, 1, 0],
    moveForward: 1,
    moveRight: 0,
    moveUp: 0,
    boost: true,
    baseSpeed: 10,
    dt: 2.0,
  });
  assert.ok(Math.abs(vecBoost.speedMs - 24) < 0.1, `Expected 2.4x boost speed ~24, got ${vecBoost.speedMs}`);

  const vecBrake = computeVectorFlightVelocityStep({
    prevVel: vecBoost.vel,
    lookDir: [0, 0, -1],
    rightDir: [1, 0, 0],
    upDir: [0, 1, 0],
    moveForward: 0,
    moveRight: 0,
    moveUp: 0,
    boost: false,
    baseSpeed: 10,
    dt: 0.5,
  });
  assert.equal(vecBrake.thrusting, false);
  assert.ok(vecBrake.speedMs < 2.0, 'Idle vector flight must exponentially hover-brake');

  // 3. XYZ Orthogonal CAD flight: strict global axis isolation with zero cross-axis bleed
  const orthoX = computeXyzOrthoFlightStep({
    prevVel: [0, 0, 0],
    inputX: 1,
    inputY: 0,
    inputZ: 0,
    boost: false,
    baseSpeed: 15,
    dt: 2.0,
  });
  assert.equal(orthoX.dominantAxis, 'X');
  assert.ok(orthoX.vel[0] > 14.9);
  assert.equal(orthoX.vel[1], 0);
  assert.equal(orthoX.vel[2], 0);

  const orthoY = computeXyzOrthoFlightStep({
    prevVel: [0, 0, 0],
    inputX: 0,
    inputY: -1,
    inputZ: 0,
    boost: true,
    baseSpeed: 10,
    dt: 2.0,
  });
  assert.equal(orthoY.dominantAxis, 'Y');
  assert.ok(orthoY.vel[1] < -23.9);
  assert.equal(orthoY.vel[0], 0);
  assert.equal(orthoY.vel[2], 0);

  const orthoZ = computeXyzOrthoFlightStep({
    prevVel: [0, 0, 0],
    inputX: 0,
    inputY: 0,
    inputZ: 1,
    boost: false,
    baseSpeed: 12,
    dt: 2.0,
  });
  assert.equal(orthoZ.dominantAxis, 'Z');
  assert.ok(orthoZ.vel[2] > 11.9);

  // 4. Flight attitude telemetry: local geographic heading & radial pitch angle
  // At equatorial +X (lat=0, lon=0): up=(1,0,0), East=(0,0,1), North=(0,1,0)
  const northHeading = computeFlightTelemetryAttitude([13, 0, 0], [0, 5, 0], [0, 1, 0]);
  assert.ok(northHeading.headingDeg < 1 || northHeading.headingDeg > 359, `Expected North ~0°, got ${northHeading.headingDeg}`);
  assert.ok(Math.abs(northHeading.pitchDeg) < 0.5);

  const eastClimb = computeFlightTelemetryAttitude([13, 0, 0], [5, 0, 5], [0.7, 0, 0.7]);
  assert.ok(Math.abs(eastClimb.headingDeg - 90) < 1.0, `Expected East ~90°, got ${eastClimb.headingDeg}`);
  assert.ok(Math.abs(eastClimb.pitchDeg - 45) < 1.0, `Expected +45° climb pitch, got ${eastClimb.pitchDeg}`);

  assert.equal(formatSpeedMetric(0.005), '5.0 mm/s');
  assert.equal(formatSpeedMetric(1250), '1.25 km/s');

  // 5. Persistence round-trip for uiLayoutMode & locomotionMode
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const memMap = new Map<string, string>();
  (globalThis as { localStorage?: Storage }).localStorage = {
    get length() {
      return memMap.size;
    },
    clear: () => memMap.clear(),
    getItem: (k: string) => memMap.get(k) ?? null,
    key: (i: number) => Array.from(memMap.keys())[i] ?? null,
    removeItem: (k: string) => {
      memMap.delete(k);
    },
    setItem: (k: string, v: string) => {
      memMap.set(k, v);
    },
  };
  try {
    saveStoredPrefs({ autoSaveEnabled: true, uiLayoutMode: 'spore', locomotionMode: 'xyz_ortho', iconOnlyMode: true });
    const loaded = loadStoredPrefs();
    assert.equal(loaded.uiLayoutMode, 'spore');
    assert.equal(loaded.locomotionMode, 'xyz_ortho');
    assert.equal(loaded.iconOnlyMode, true);
  } finally {
    if (prevStorage) {
      (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
    } else {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    }
  }
});

test('AppVersion comparison & remote version manifest parsing handle semver, buildId, swWaiting and invalid payloads', () => {
  assert.ok(compareSemver('2.13.0', '2.12.0') > 0);
  assert.ok(compareSemver('v2.12.1', '2.12.0') > 0);
  assert.ok(compareSemver('2.11.9', '2.12.0') < 0);
  assert.equal(compareSemver('2.12.0', '2.12.0'), 0);

  assert.equal(parseRemoteVersionInfo(null), null);
  assert.equal(parseRemoteVersionInfo({ version: '2.12.0' }), null);
  const parsed = parseRemoteVersionInfo({
    version: ' 2.13.0 ',
    buildId: ' build-999 ',
    buildTime: '2026-12-01T10:00:00.000Z',
  });
  assert.deepEqual(parsed, {
    version: '2.13.0',
    buildId: 'build-999',
    buildTime: '2026-12-01T10:00:00.000Z',
  });

  const local = {
    version: '2.12.0',
    buildId: '2.12.0-aaa',
    buildTime: '2026-12-01T00:00:00.000Z',
  };

  assert.deepEqual(evaluateVersionComparison(local, parsed, false), {
    hasUpdate: true,
    reason: 'newer-semver',
  });

  assert.deepEqual(
    evaluateVersionComparison(
      local,
      { version: '2.12.0', buildId: '2.12.0-bbb', buildTime: '' },
      false,
    ),
    { hasUpdate: true, reason: 'newer-build' },
  );

  assert.deepEqual(evaluateVersionComparison(local, local, true), {
    hasUpdate: true,
    reason: 'sw-waiting',
  });

  assert.deepEqual(evaluateVersionComparison(local, local, false), {
    hasUpdate: false,
    reason: 'up-to-date',
  });

  // 4. Sequential versioning increments patch step by step
  assert.equal(DEFAULT_APP_VERSION, '0.2.2');
  assert.equal(getNextSequentialVersion('0.2.1'), '0.2.2');
  assert.equal(getNextSequentialVersion('0.1.6'), '0.1.7');
  assert.equal(getNextSequentialVersion('0.1.5'), '0.1.6');
  assert.equal(getNextSequentialVersion('0.1.4'), '0.1.5');
  assert.equal(getNextSequentialVersion('0.1.3'), '0.1.4');
  assert.equal(getNextSequentialVersion('0.1.0'), '0.1.1');
  assert.equal(getNextSequentialVersion('v0.1.1'), '0.1.2');
  assert.ok(compareSemver(getNextSequentialVersion('0.1.0'), '0.1.0') > 0);

  // 5. Built-in release notes cover every release strictly descending and include current version
  assert.ok(APP_RELEASE_NOTES.length >= 7);
  assert.equal(APP_RELEASE_NOTES[0].version, DEFAULT_APP_VERSION);
  assert.equal(getCurrentReleaseNote().version, DEFAULT_APP_VERSION);
  assert.equal(getReleaseNoteForVersion('v0.1.5')?.version, '0.1.5');
  for (let i = 0; i < APP_RELEASE_NOTES.length; i++) {
    const entry = APP_RELEASE_NOTES[i];
    assert.ok(entry.title.trim().length > 0);
    assert.ok(entry.summary.trim().length > 0);
    assert.ok(entry.highlights.length >= 2);
    if (i > 0) {
      assert.ok(
        compareSemver(APP_RELEASE_NOTES[i - 1].version, entry.version) > 0,
        `Expected ${APP_RELEASE_NOTES[i - 1].version} > ${entry.version}`,
      );
    }
  }

  // 6. Beginner tutorial curriculum and step index clamping
  assert.ok(BEGINNER_TUTORIAL_STEPS.length >= 5);
  BEGINNER_TUTORIAL_STEPS.forEach((step, idx) => {
    assert.equal(step.stepNum, String(idx + 1).padStart(2, '0'));
    assert.ok(step.title.trim().length > 0);
    assert.ok(step.summary.trim().length > 0);
    assert.ok(step.bullets.length >= 3);
    assert.ok(step.tip.trim().length > 0);
  });
  assert.equal(clampBeginnerTutorialStepIndex(-2), 0);
  assert.equal(clampBeginnerTutorialStepIndex(Number.NaN), 0);
  assert.equal(clampBeginnerTutorialStepIndex(99), BEGINNER_TUTORIAL_STEPS.length - 1);
  const completedState = markBeginnerTutorialCompleted(4);
  assert.equal(completedState.completed, true);
  assert.equal(completedState.lastStepIndex, 4);
  const resetState = resetBeginnerTutorialState();
  assert.equal(resetState.completed, false);
  assert.equal(resetState.lastStepIndex, 0);
  assert.equal(loadBeginnerTutorialState().completed, false);
});

test('Companion Suite: KidSafeGuard, Parent Math Gate, Spherical Geo-Treasure Radar, Presets, Quiz & Badges', () => {
  // 1. KidSafeGuard blocks destructive cataclysms/lasers while allowing safe tools
  const nukeTool = resolveToolDefinition('nuke');
  const megaLaserTool = resolveToolDefinition('megaLaser');
  const buildTool = resolveToolDefinition('build');
  const waterTool = resolveToolDefinition('water');
  assert.equal(isToolRestrictedForKidSafeGuard(nukeTool), true);
  assert.equal(isToolRestrictedForKidSafeGuard(megaLaserTool), true);
  assert.equal(isToolRestrictedForKidSafeGuard(buildTool), false);
  assert.equal(isToolRestrictedForKidSafeGuard(waterTool), false);

  // 2. Parent Math Gate challenge generation & answer validation
  const gate = generateParentMathChallenge(123456);
  assert.ok(gate.a >= 4 && gate.a <= 9);
  assert.ok(gate.b >= 3 && gate.b <= 9);
  assert.equal(gate.answer, gate.a * gate.b);
  assert.equal(verifyParentGateAnswer(gate, String(gate.answer)), true);
  assert.equal(verifyParentGateAnswer(gate, String(gate.answer + 1)), false);
  assert.equal(verifyParentGateAnswer(gate, 'abc'), false);

  // 3. Spherical great-circle distance & compass bearings
  const R = 13.0;
  const poleDist = computeSphericalGreatCircleDistanceM(90, 0, -90, 0, R);
  assert.ok(Math.abs(poleDist - Math.PI * R) < 1e-6);

  const quarterEqDist = computeSphericalGreatCircleDistanceM(0, 0, 0, 90, R);
  assert.ok(Math.abs(quarterEqDist - 0.5 * Math.PI * R) < 1e-6);

  assert.ok(Math.abs(computeSphericalBearingDeg(0, 0, 45, 0) - 0) < 1e-5);
  assert.ok(Math.abs(computeSphericalBearingDeg(0, 0, 0, 45) - 90) < 1e-5);
  assert.ok(Math.abs(computeSphericalBearingDeg(0, 0, -45, 0) - 180) < 1e-5);
  assert.ok(Math.abs(computeSphericalBearingDeg(0, 0, 0, -45) - 270) < 1e-5);

  assert.equal(bearingToChineseCompass(0), '正北方向');
  assert.equal(bearingToChineseCompass(90), '正东方向');
  assert.equal(bearingToChineseCompass(180), '正南方向');
  assert.equal(bearingToChineseCompass(270), '正西方向');
  assert.equal(formatTimerMmSs(125), '02:05');

  // 4. At least 5 companion interactive modules & rich catalogs
  assert.ok(COMPANION_STORIES.length >= 6);
  assert.ok(SCIENCE_QUIZ_QUESTIONS.length >= 8);
  assert.ok(KID_FUN_PRESETS.length >= 5);
  assert.equal(COOP_ROLE_PROFILES.length, 2);
  assert.ok(COMPANION_BADGES.length >= 8);

  // 5. Badges unlock cleanly from CompanionProgress flags
  const unlockedProgress = {
    ...DEFAULT_COMPANION_PROGRESS,
    builtOcean: true,
    visitedNorth: true,
    visitedSouth: true,
    usedFlightMode: true,
    usedMicroScale: true,
    witnessedMagmaOrTemp: true,
    storiesReadIds: ['s1', 's2'],
    treasuresFoundIds: ['t1'],
    quizCorrectCount: 3,
  };
  for (const badge of COMPANION_BADGES) {
    assert.equal(
      badge.evaluateUnlocked(unlockedProgress),
      true,
      `Expected badge ${badge.id} to unlock`,
    );
  }
});

test('WebGPU fluid adaptive dispatch scaling, Director offline capture fast-path & VoxelPlanet fastMacro sampling', () => {
  // 1. Adaptive GPU compute workgroup dispatch ceiling
  assert.equal(computeAdaptiveFluidDispatchCount(0), 0);
  assert.equal(computeAdaptiveFluidDispatchCount(-5), 0);
  assert.equal(computeAdaptiveFluidDispatchCount(1), 64);
  assert.equal(computeAdaptiveFluidDispatchCount(981), 1024);
  assert.equal(computeAdaptiveFluidDispatchCount(4096), 4096);
  assert.equal(computeAdaptiveFluidDispatchCount(999_999, 65536), 65536);

  // 2. Offline time-sliced yield & preview throttling gates
  assert.equal(shouldYieldOfflineFrame(100, 118, 24), false);
  assert.equal(shouldYieldOfflineFrame(100, 124, 24), true);
  assert.equal(shouldYieldOfflineFrame(100, 150, 24), true);

  assert.equal(shouldEmitOfflineScopePreview(0, 0, 119, 30, false), true);
  assert.equal(shouldEmitOfflineScopePreview(119, 0, 119, 30, false), true);
  assert.equal(shouldEmitOfflineScopePreview(25, 0, 119, 30, true), true);
  assert.equal(shouldEmitOfflineScopePreview(1, 0, 119, 30, false), false);
  assert.equal(shouldEmitOfflineScopePreview(8, 0, 119, 30, false), true);
  assert.equal(shouldEmitOfflineScopePreview(16, 0, 119, 30, false), true);

  // 3. Fast Uint32 RGBA top-down normalizer preserves pixel layout for both flipY=false and flipY=true
  const w = 5;
  const h = 3;
  const src = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      src[idx] = (x * 40 + y * 10) & 255;
      src[idx + 1] = (y * 60 + x * 5) & 255;
      src[idx + 2] = (x + y * 30) & 255;
      src[idx + 3] = 17; // Must force opaque 255
    }
  }
  const topDownDirect = normalizeReadbackRgbaToTopDown(src, w, h, false);
  assert.equal(topDownDirect[0], src[0]);
  assert.equal(topDownDirect[3], 255);
  assert.equal(topDownDirect[(2 * w + 4) * 4 + 1], src[(2 * w + 4) * 4 + 1]);
  assert.equal(topDownDirect[(2 * w + 4) * 4 + 3], 255);

  const topDownFlipped = normalizeReadbackRgbaToTopDown(src, w, h, true);
  // Row 0 of flipped output corresponds to Row (h-1) of bottom-up src
  assert.equal(topDownFlipped[0], src[((h - 1) * w) * 4]);
  assert.equal(topDownFlipped[1], src[((h - 1) * w) * 4 + 1]);
  assert.equal(topDownFlipped[3], 255);
  assert.equal(topDownFlipped[((h - 1) * w + 3) * 4], src[3 * 4]);

  // 4. VoxelPlanet fastMacro skips sparse reads cleanly when unedited, and honors edits once dirty
  const hiPlanet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 731742, radius: 26, voxelRadius: 512 });
  const [sx, sy, sz] = hiPlanet.spawnPosition;
  const sLen = Math.hypot(sx, sy, sz);
  const hit = hiPlanet.raycastTerrain(sx, sy, sz, -sx / sLen, -sy / sLen, -sz / sLen, 12);
  assert.equal(hit.hit, true);
  hiPlanet.streamHighResAround(hit.x, hit.y, hit.z, 'blocky', 8, 12);
  assert.ok(hiPlanet.sparseChunks.size > 0);
  const dMacro = hiPlanet.sampleDensity(hit.x, hit.y, hit.z, true);
  const dFull = hiPlanet.sampleDensity(hit.x, hit.y, hit.z, false);
  assert.ok(Math.abs(dMacro - dFull) < 0.25);

  const bx = hit.x + hit.nx * hiPlanet.nativeVoxelSize * 2.0;
  const by = hit.y + hit.ny * hiPlanet.nativeVoxelSize * 2.0;
  const bz = hit.z + hit.nz * hiPlanet.nativeVoxelSize * 2.0;
  hiPlanet.applyBrush(bx, by, bz, 'build', hiPlanet.nativeVoxelSize * 6, 3.0, MaterialId.Crystal);
  assert.ok(hiPlanet.sampleDensity(bx, by, bz, true) > 0);
});

test('Responsive viewport layout prioritizes 1:1 square stage and auto-enters mobile mode when space is constrained', () => {
  // 1. Strict 1:1 square computation across landscape, portrait, and degenerate inputs
  assert.equal(computeSquareStageSize(1280, 720), 720);
  assert.equal(computeSquareStageSize(390, 764), 390);
  assert.equal(computeSquareStageSize(412.9, 640.7), 412);
  assert.equal(computeSquareStageSize(0, 500), 0);
  assert.equal(computeSquareStageSize(-10, 500), 0);
  assert.equal(computeSquareStageSize(Number.NaN, 500), 0);

  // 2. Wide desktop (1440x900): stays in workstation mode with docked inspector
  const desktopWide = computeResponsiveWorkspaceLayout({
    viewportWidth: 1440,
    viewportHeight: 900,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: true,
    wantBottomDock: true,
  });
  assert.equal(desktopWide.isMobileMode, false);
  assert.equal(desktopWide.mobileReason, 'desktop-ok');
  assert.equal(desktopWide.overlayInspector, false);
  assert.equal(desktopWide.collapseLeftDockToCompact, false);
  assert.ok(desktopWide.estimatedSquareStagePx >= 650);

  // 3. Medium desktop (980x760, or 1080x760 when left toolbar is dragged wider) with right inspector open: floats inspector to protect 1:1 square viewport size; with compact 104px default left toolbar, 1080x760 fits docked inspector cleanly!
  const desktopMedCompact = computeResponsiveWorkspaceLayout({
    viewportWidth: 1080,
    viewportHeight: 760,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: true,
    wantBottomDock: true,
  });
  assert.equal(desktopMedCompact.isMobileMode, false);
  assert.equal(desktopMedCompact.overlayInspector, false);
  assert.ok(desktopMedCompact.estimatedSquareStagePx >= 520);

  const desktopMedTight = computeResponsiveWorkspaceLayout({
    viewportWidth: 980,
    viewportHeight: 760,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: true,
    wantBottomDock: true,
  });
  assert.equal(desktopMedTight.isMobileMode, false);
  assert.equal(desktopMedTight.overlayInspector, true);
  assert.ok(desktopMedTight.estimatedSquareStagePx >= 520);

  // 4. Narrow split-screen / tablet (860x900): automatically enters mobile mode
  const narrowSplit = computeResponsiveWorkspaceLayout({
    viewportWidth: 860,
    viewportHeight: 900,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: false,
    wantBottomDock: true,
  });
  assert.equal(narrowSplit.isMobileMode, true);
  assert.equal(narrowSplit.mobileReason, 'narrow-width');
  assert.ok(narrowSplit.estimatedSquareStagePx >= 800);

  // 5. Short landscape window (1100x520): enters mobile landscape with COMPACT left control deck (not stretched to 560px) and full-height 520px right square viewport
  const shortLandscape = computeResponsiveWorkspaceLayout({
    viewportWidth: 1100,
    viewportHeight: 520,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: false,
    wantBottomDock: true,
  });
  assert.equal(shortLandscape.isMobileMode, true);
  assert.equal(shortLandscape.isMobileLandscape, true);
  assert.equal(shortLandscape.mobileReason, 'short-height');
  assert.equal(shortLandscape.estimatedSquareStagePx, 520);
  assert.ok(
    shortLandscape.mobileLeftPaneWidthPx >= 176 &&
      shortLandscape.mobileLeftPaneWidthPx <= MOBILE_LEFT_PANE_DEFAULT_MAX_W,
  );

  // 5b. Phone landscape (844x390 & 667x375): prioritizes full-height right 3D viewport and keeps left controls compact
  const phoneLandscape = computeResponsiveWorkspaceLayout({
    viewportWidth: 844,
    viewportHeight: 390,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: true,
    wantBottomDock: true,
  });
  assert.equal(phoneLandscape.isMobileMode, true);
  assert.equal(phoneLandscape.isMobileLandscape, true);
  assert.equal(phoneLandscape.estimatedSquareStagePx, 390);
  assert.ok(
    phoneLandscape.mobileLeftPaneWidthPx >= 176 &&
      phoneLandscape.mobileLeftPaneWidthPx <= MOBILE_LEFT_PANE_DEFAULT_MAX_W,
  );

  const smallPhoneLandscape = computeResponsiveWorkspaceLayout({
    viewportWidth: 667,
    viewportHeight: 375,
    uiLayoutMode: 'spore',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: false,
    wantBottomDock: true,
  });
  assert.equal(smallPhoneLandscape.isMobileMode, true);
  assert.equal(smallPhoneLandscape.isMobileLandscape, true);
  assert.equal(smallPhoneLandscape.estimatedSquareStagePx, 375);
  assert.ok(
    smallPhoneLandscape.mobileLeftPaneWidthPx >= 168 &&
      smallPhoneLandscape.mobileLeftPaneWidthPx <= MOBILE_LEFT_PANE_DEFAULT_MAX_W,
  );

  // 6. Phone portrait (390x844): auto mobile mode yields crisp 390x390 square stage without landscape left pane
  const phonePortrait = computeResponsiveWorkspaceLayout({
    viewportWidth: 390,
    viewportHeight: 844,
    uiLayoutMode: 'workstation',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: false,
    wantBottomDock: true,
  });
  assert.equal(phonePortrait.isMobileMode, true);
  assert.equal(phonePortrait.isMobileLandscape, false);
  assert.equal(phonePortrait.mobileLeftPaneWidthPx, 0);
  assert.equal(phonePortrait.estimatedSquareStagePx, 390);

  // 7. Spore HUD below comfortable corner-pod span (1000x720) folds corner pods into secondary drawers
  const sporeTight = computeResponsiveWorkspaceLayout({
    viewportWidth: 1000,
    viewportHeight: 720,
    uiLayoutMode: 'spore',
    wantLeftDock: true,
    leftExpanded: true,
    rightTabOpen: false,
    wantBottomDock: true,
  });
  assert.equal(sporeTight.isMobileMode, true);
  assert.equal(sporeTight.isMobileLandscape, true);
  assert.ok(sporeTight.estimatedSquareStagePx >= 550);
});

test('Windows Metro desktop tile grid bounds widths in landscape and supports drag reorder & resize', () => {
  // 1. Wide landscape board: unit width stays bounded so multiple columns sit side-by-side (never 1 giant full-width tile)
  const landscape = computeTileBoardColumns(960, 88, 8);
  assert.equal(landscape.unitPx, 88);
  assert.ok(landscape.cols >= 9);

  // 2. Narrow mobile board: scales unit width slightly so at least 4 base columns fit (2x2 tiles sit 2-up)
  const mobile = computeTileBoardColumns(320, 88, 8);
  assert.equal(mobile.cols, 4);
  assert.ok(mobile.unitPx <= 74 && mobile.unitPx >= 58);

  // 3. Span clamping & preset cycling respect maxCols and 1..4 x 1..3 limits
  assert.deepEqual(clampTileSpan(10, 0, 4), { colSpan: 4, rowSpan: 1 });
  assert.deepEqual(clampTileSpan(4, 2, 2), { colSpan: 2, rowSpan: 2 });
  const cycled = cycleTileSizeSpan(2, 2, 4);
  assert.deepEqual(cycled, { colSpan: 3, rowSpan: 2 });
  const wrapped = cycleTileSizeSpan(4, 2, 4);
  assert.deepEqual(wrapped, { colSpan: 1, rowSpan: 1 });

  // 4. Drag-and-drop reordering returns a new reordered array without mutating source
  const source = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const reordered = reorderDesktopTiles(source, 'a', 'c');
  assert.deepEqual(
    reordered.map((x) => x.id),
    ['b', 'c', 'a', 'd'],
  );
  assert.deepEqual(
    source.map((x) => x.id),
    ['a', 'b', 'c', 'd'],
  );

  // 5. Starter tiles pack compact 2x2 planets + rich functional live tiles
  const starters = createStarterTiles();
  const planets = starters.filter((t) => (t.kind ?? 'planet') === 'planet');
  const features = starters.filter((t) => (t.kind ?? 'planet') !== 'planet');
  assert.ok(planets.length >= 4);
  assert.ok(planets.every((p) => p.colSpan === 2 && p.rowSpan === 2));
  assert.ok(features.length >= 8);
  assert.ok(features.some((f) => f.kind === 'dice'));
  assert.ok(features.some((f) => f.kind === 'scale_gravity'));
  assert.ok(features.some((f) => f.kind === 'theme_loco'));

  const extraDice = createFeatureTile('dice');
  assert.equal(extraDice.kind, 'dice');
  assert.ok(extraDice.id.startsWith('feature_dice_'));
});

test('Mobile mode defaults to icon-only HUD and locks slider numeric IME until explicit unlock', () => {
  // 1. Mobile UI defaults to icon-only even when desktop preference is false
  assert.equal(resolveEffectiveIconOnlyMode(true, false, null), true);
  assert.equal(resolveEffectiveIconOnlyMode(true, true, null), true);
  // Explicit user toggle in mobile overrides cleanly without disturbing desktop preference
  assert.equal(resolveEffectiveIconOnlyMode(true, false, false), false);
  assert.equal(resolveEffectiveIconOnlyMode(true, false, true), true);
  assert.equal(resolveEffectiveIconOnlyMode(false, false, false), false);
  assert.equal(resolveEffectiveIconOnlyMode(false, true, false), true);

  // 2. Numeric keyboard / IME lock gating
  assert.equal(shouldLockNumericKeyboard(true, undefined, false), true);
  assert.equal(shouldLockNumericKeyboard(true, undefined, true), false);
  assert.equal(shouldLockNumericKeyboard(false, undefined, false), false);
  assert.equal(shouldLockNumericKeyboard(false, true, false), true);
  assert.equal(shouldLockNumericKeyboard(false, true, true), false);
  assert.equal(shouldLockNumericKeyboard(true, false, false), false);

  // 3. Global mobile active state synchronization
  const prevState = isMobileUiActive();
  try {
    setMobileUiActive(true);
    assert.equal(isMobileUiActive(), true);
    setMobileUiActive(false);
    assert.equal(isMobileUiActive(), false);
  } finally {
    setMobileUiActive(prevState);
  }
});

test('WebGPU Performance Optimization: GpuVoxelPipeline uses MeshStandardNodeMaterial and skips idle thermo/extract dispatches', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 13, voxelRadius: 18 });
  const pipeline = new GpuVoxelPipeline(planet);
  try {
    pipeline.uploadFromPlanet(planet);
    assert.equal(pipeline.instancedMaterial.type, 'MeshStandardNodeMaterial');

    const dispatched: string[] = [];
    let readbacks = 0;
    const mockRenderer = {
      compute(nodes: unknown) {
        const list = Array.isArray(nodes) ? nodes : [nodes];
        for (const n of list) {
          const nm = (n as { name?: string })?.name ?? '';
          if (nm) dispatched.push(nm);
        }
      },
      async getArrayBufferAsync(attr: { array: ArrayBufferView }) {
        readbacks++;
        return attr.array.buffer;
      },
    } as unknown as Parameters<GpuVoxelPipeline['dispatchStep']>[0];

    pipeline.syncUniforms({
      planetRadius: planet.baseRadius,
      surfaceAtm: 1.0,
      gravityScale: 1.0,
      coreTempC: 1150,
      sunDir: [0.65, 0.68, 0.34],
      cutawayActive: false,
      overlayMode: 'material',
      voxelEdges: true,
      bloomEnabled: true,
    });

    // First frame runs extract + thermo; subsequent 10 immediate static frames skip both cleanly
    pipeline.dispatchStep(mockRenderer, 0.016, true);
    for (let i = 0; i < 10; i++) {
      pipeline.dispatchStep(mockRenderer, 0.016, false);
    }

    const counters = pipeline.getPerformanceCounters();
    assert.equal(counters.surfaceExtractDispatchCount, 1);
    assert.equal(counters.thermoDispatchCount, 1);
    assert.equal(counters.skippedIdleFrames, 10);
    assert.equal(counters.readbackCount, 1);
    assert.equal(readbacks, 1);
    assert.ok(dispatched.includes('GpuVoxelSurfaceCullPass'));
  } finally {
    pipeline.dispose();
  }
});

test('WebGPU Performance Optimization: GpuMultiphaseFluid defaults to smooth droplet mesh, supports 20-tri polyhedra, disables shadow receiving, and cadence-gates fluidToVoxel coupling', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 13, voxelRadius: 18 });
  const voxel = new GpuVoxelPipeline(planet);
  const fluid = new GpuMultiphaseFluidSolver(planet, voxel);
  try {
    fluid.seedLakesFromPlanet(planet);
    assert.equal(fluid.getFluidRenderStyle(), DEFAULT_FLUID_RENDER_STYLE);
    const defaultGeo = fluid.particleMesh.geometry;
    const defaultIndexCount = defaultGeo.index
      ? defaultGeo.index.count
      : defaultGeo.attributes.position.count;
    assert.equal(
      defaultIndexCount / 3,
      168,
      'Default fluid particle geometry should use smooth 12x8 sphere droplets (168 tris)',
    );

    fluid.setFluidRenderStyle('polyhedra', 1.0);
    const polyGeo = fluid.particleMesh.geometry;
    const polyIndexCount = polyGeo.index
      ? polyGeo.index.count
      : polyGeo.attributes.position.count;
    assert.equal(polyIndexCount / 3, 20, 'Polyhedra fluid mode should swap to 20-triangle octasphere');

    fluid.setFluidRenderStyle('hybrid_surface', 1.0);
    assert.equal(fluid.particleMesh.geometry, defaultGeo);
    assert.equal(fluid.particleMaterial.type, 'MeshStandardNodeMaterial');
    assert.equal(fluid.particleMesh.receiveShadow, false);

    const mockRenderer = {
      compute() {},
      async getArrayBufferAsync(attr: { array: ArrayBufferView }) {
        return attr.array.buffer;
      },
    } as unknown as Parameters<GpuMultiphaseFluidSolver['dispatchStep']>[0];

    fluid.syncUniforms({
      planetRadius: planet.baseRadius,
      surfaceAtm: 1.0,
      gravityScale: 1.0,
      pressureScale: 1.0,
      ambientTempK: 300,
      fluidGeoCoupling: true,
      cutawayActive: false,
    });

    for (let i = 0; i < 8; i++) {
      fluid.dispatchStep(mockRenderer, 0.016, true);
    }

    const counters = fluid.getPerformanceCounters();
    assert.equal(counters.fluidStepDispatchCount, 8);
    assert.equal(counters.couplingDispatchCount, 1, 'Coupling should run once within the 64ms cooldown window');
    assert.equal(counters.skippedCouplingCount, 7);
    assert.equal(counters.readbackCount, 1);
  } finally {
    fluid.dispose();
    voxel.dispose();
  }
});

test('MetabolismSimRunner fast getters & cached summary snapshot reuse references until state advances', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 13, voxelRadius: 18 });
  const runner = new MetabolismSimRunner('planetary_carbon_water');
  runner.bindToPlanet(planet, [0.65, 0.68, 0.34], DEFAULT_ATMOS_CONFIG, DEFAULT_THERMAL_CONFIG);

  const s1 = runner.getSummarySnapshot();
  const s2 = runner.getSummarySnapshot();
  assert.strictEqual(s1, s2, 'Unchanged simulation step should return cached summary snapshot');
  assert.equal(runner.getRenderRevisionFast(), s1.renderRevision);
  assert.equal(runner.getSeaLevelOffsetFast(), s1.geologicalStats.seaLevelOffsetM);
  assert.deepEqual(runner.getCellularBioFast(), s1.cellularBio);

  runner.stepOnce(0.05);
  const s3 = runner.getSummarySnapshot();
  assert.notStrictEqual(s3, s1, 'Advancing simulation must invalidate summary snapshot cache');
  assert.ok(s3.simRevision > s1.simRevision);
});

test('renderQuality resolves balanced mobile defaults and adaptive DPR caps cleanly', () => {
  const desktopQ = resolveDefaultLiveQualityConfig({ isMobile: false, isSoftware: false });
  assert.equal(desktopQ.preset, 'high');
  assert.equal(desktopQ.rayTracingMode, 'ssr');

  const mobileQ = resolveDefaultLiveQualityConfig({ isMobile: true, isSoftware: false });
  assert.equal(mobileQ.preset, 'balanced');
  assert.equal(mobileQ.rayTracingMode, 'off');
  assert.equal(mobileQ.aoEnabled, false);
  assert.equal(mobileQ.volumetricFog, false);
  assert.equal(mobileQ.atmoScattering, true);

  const swQ = resolveDefaultLiveQualityConfig({ isMobile: true, isSoftware: true });
  assert.equal(swQ.preset, 'performance');

  assert.equal(resolveAdaptiveDprCap(2.5, true, false, 1.0), 1.5);
  assert.equal(resolveAdaptiveDprCap(2.5, false, false, 1.0), 2.0);
  assert.equal(resolveAdaptiveDprCap(2.5, true, true, 0.72), 1.0);
  assert.ok(Math.abs(resolveAdaptiveDprCap(2.0, true, false, 0.72) - 1.08) < 1e-6);
});

test('Lightweight save metadata & autosave dirty-checking exclude blobs and skip redundant snapshots', () => {
  const dummyPlanetSnap = {
    version: 1,
    seedConfig: { ...DEFAULT_SEED_CONFIG, seed: 777123, radius: 13.0 },
    gridN: 2,
    cellsPerAxis: 1,
    worldHalf: 15,
    voxelSize: 15,
    density: new Float32Array(8),
    material: new Uint8Array(8),
  } as unknown as PlanetSavePayload['planet'];

  const dummyFluidSnap = {
    activeCount: 412,
    positions: new Float32Array(0),
    velocities: new Float32Array(0),
  } as unknown as PlanetSavePayload['fluid'];

  const autosavePayload: PlanetSavePayload = {
    id: AUTOSAVE_SLOT_ID,
    name: '自动存档',
    updatedAt: 2000,
    planet: dummyPlanetSnap,
    fluid: dummyFluidSnap,
    playerPos: [0, 13.2, 0],
    playerFwd: [0, 0, -1],
    gravityScale: 1.0,
    sunElevationDeg: 35,
    sunAzimuthDeg: 110,
  };

  const summary = extractSaveSummary(autosavePayload);
  assert.equal(summary.id, AUTOSAVE_SLOT_ID);
  assert.equal(summary.isAutosave, true);
  assert.equal(summary.seed, 777123);
  assert.equal(summary.waterParticles, 412);
  assert.equal('planet' in (summary as unknown as Record<string, unknown>), false);
  assert.equal('fluid' in (summary as unknown as Record<string, unknown>), false);

  const manualOld = { ...summary, id: 'slot_1', name: '手动存档', updatedAt: 1000, isAutosave: false };
  const handoff = { ...summary, id: `${HANDOFF_SLOT_PREFIX}abc`, updatedAt: 9999, isAutosave: false };

  let list = upsertSaveSummaryInList([manualOld], handoff);
  assert.equal(list.length, 1, 'Tab handoff slots must never pollute user save list');

  list = upsertSaveSummaryInList(list, summary);
  assert.equal(list.length, 2);
  assert.equal(list[0].id, AUTOSAVE_SLOT_ID, 'Newest save must sort to top');

  const updatedManual = { ...manualOld, updatedAt: 5000 };
  list = upsertSaveSummaryInList(list, updatedManual);
  assert.equal(list[0].id, 'slot_1');
  assert.equal(list.length, 2);

  const baseParams = {
    seed: 777123,
    voxelRevision: 4,
    waterCount: 412,
    gravityScale: 1.0,
    sunElevationDeg: 35,
    sunAzimuthDeg: 110,
    playerPos: [0.01, 13.22, -0.02] as const,
  };
  const keyA = computeAutosaveStateKey(baseParams);
  const keyTinyDrift = computeAutosaveStateKey({
    ...baseParams,
    playerPos: [0.014, 13.224, -0.021] as const,
  });
  const keyEdited = computeAutosaveStateKey({
    ...baseParams,
    voxelRevision: 5,
  });
  assert.equal(keyA, keyTinyDrift, 'Sub-decimeter micro jitter should keep autosave key stable');
  assert.notEqual(keyA, keyEdited, 'Terrain edit must dirty the autosave state key');
});

test('Tiny character (1e-4, 1e-6, 1e-9) stands without clipping/bouncing and jumps/jetpacks cleanly across macro and high-res planets', () => {
  const macroPlanet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 303030, radius: 13.0, voxelRadius: 18 });
  const hiPlanet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 303030, radius: 13.0, voxelRadius: 512 });

  const simulateStandingAndWalking = (planet: VoxelPlanet, playerScale: number) => {
    const planetScale = planet.baseRadius / 13.0;
    const metrics = computeCharacterScaleMetrics(planetScale, playerScale, 1.0, planet.nativeVoxelSize);
    const startDir: [number, number, number] = [0.28, 0.91, 0.30];
    const dLen = Math.hypot(startDir[0], startDir[1], startDir[2]);
    const ux = startDir[0] / dLen;
    const uy = startDir[1] / dLen;
    const uz = startDir[2] / dLen;

    const surfR = planet.findSurfaceRadiusAlongRay(ux, uy, uz);
    const pos: [number, number, number] = [
      ux * (surfR + metrics.footRadius),
      uy * (surfR + metrics.footRadius),
      uz * (surfR + metrics.footRadius),
    ];
    const vel: [number, number, number] = [0, 0, 0];
    let grounded = true;
    const dt = 1 / 60;

    // Settle initial contact
    resolveScaledSurfaceContact({
      pos,
      vel,
      up: [ux, uy, uz],
      footRadius: metrics.footRadius,
      wasGrounded: true,
      allowGroundSnap: true,
      sampleDensityAndNormal: (x, y, z, outN) => planet.sampleDensityAndNormal(x, y, z, outN),
      sampleDensity: (x, y, z) => planet.sampleDensity(x, y, z),
      findSurfaceRadiusAlongRay: (dx, dy, dz) => planet.findSurfaceRadiusAlongRay(dx, dy, dz),
    });

    const heights: number[] = [];
    const tangentDir: [number, number, number] = [-uz, 0, ux];
    const tLen = Math.hypot(tangentDir[0], tangentDir[1], tangentDir[2]) || 1;
    const tx = tangentDir[0] / tLen;
    const ty = tangentDir[1] / tLen;
    const tz = tangentDir[2] / tLen;

    for (let frame = 0; frame < 120; frame++) {
      const rNow = Math.hypot(pos[0], pos[1], pos[2]) || 1;
      const upNow: [number, number, number] = [pos[0] / rNow, pos[1] / rNow, pos[2] / rNow];
      // Walk along sloped terrain for frames 30..90, stand still otherwise
      if (frame >= 30 && frame < 90) {
        vel[0] = tx * metrics.walkSpeed;
        vel[1] = ty * metrics.walkSpeed;
        vel[2] = tz * metrics.walkSpeed;
      } else if (grounded) {
        const damp = Math.exp(-16 * dt);
        vel[0] *= damp;
        vel[1] *= damp;
        vel[2] *= damp;
      }

      // Scaled planetary gravity (matches updateExplorerPhysics: skip when stably grounded)
      if (!grounded) {
        const gAccel = 9.81 * metrics.gravityAccelScale;
        vel[0] -= upNow[0] * gAccel * dt;
        vel[1] -= upNow[1] * gAccel * dt;
        vel[2] -= upNow[2] * gAccel * dt;
      }

      pos[0] += vel[0] * dt;
      pos[1] += vel[1] * dt;
      pos[2] += vel[2] * dt;

      const res = resolveScaledSurfaceContact({
        pos,
        vel,
        up: upNow,
        footRadius: metrics.footRadius,
        wasGrounded: grounded,
        allowGroundSnap: true,
        sampleDensityAndNormal: (x, y, z, outN) => planet.sampleDensityAndNormal(x, y, z, outN),
        sampleDensity: (x, y, z) => planet.sampleDensity(x, y, z),
        findSurfaceRadiusAlongRay: (dx, dy, dz) => planet.findSurfaceRadiusAlongRay(dx, dy, dz),
      });
      grounded = res.grounded;

      const densityAtCenter = planet.sampleDensity(pos[0], pos[1], pos[2]);
      assert.ok(
        densityAtCenter < 0,
        `scale=${playerScale} frame=${frame}: character center clipped solid (density=${densityAtCenter})`,
      );
      assert.equal(grounded, true, `scale=${playerScale} frame=${frame}: character lost ground contact / bounced`);
      if (frame < 30 || frame >= 95) {
        heights.push(Math.hypot(pos[0], pos[1], pos[2]));
      }
    }

    // Idle frames 0..29 must stay rock steady (zero vertical oscillation or downhill creep)
    const idleSlice = heights.slice(0, 30);
    const maxIdle = Math.max(...idleSlice);
    const minIdle = Math.min(...idleSlice);
    assert.ok(
      maxIdle - minIdle < metrics.footRadius * 0.04,
      `scale=${playerScale}: idle height jitter ${maxIdle - minIdle} exceeded 4% of footRadius (${metrics.footRadius})`,
    );
  };

  for (const sc of [1e-4, 1e-6, 1e-9]) {
    simulateStandingAndWalking(macroPlanet, sc);
  }
  simulateStandingAndWalking(hiPlanet, 1e-4);

  // Verify scaled jump & jetpack thrust overcome scaled gravity cleanly at 1e-4
  const mTiny = computeCharacterScaleMetrics(1.0, 1e-4, 1.0, 0.001);
  const effectiveG = 9.81 * mTiny.gravityAccelScale;
  assert.ok(mTiny.jetpackThrust > effectiveG * 1.2, 'Tiny character jetpack must overcome scaled gravity');
  const expectedApex = (mTiny.jumpSpeed * mTiny.jumpSpeed) / (2 * effectiveG);
  assert.ok(
    expectedApex > mTiny.charScale * 0.8 && expectedApex < mTiny.charScale * 12.0,
    `Expected proportional jump apex at 1e-4 relative to charScale (${mTiny.charScale}), got ${expectedApex}`,
  );
});

test('TSL sub-voxel normal and water wave bundles construct precision-safe nodes without cameraPosition cancellation', () => {
  const subVoxelBundle = buildTerrainSubVoxelPbrBundle({
    isBlockyNode: uniform(1.0),
    voxelEdgesNode: uniform(1.0),
    pbrEnhancedNode: uniform(1.0),
    pbrReliefDepthNode: uniform(0.65),
    nativeVoxelSizeNode: uniform(0.0001),
    sunDirNode: uniform(vec3(0.65, 0.68, 0.34)),
    matPropsNode: vec3(0.62, 0.08, 0.0),
  });
  assert.ok(subVoxelBundle.reliefNode);
  assert.ok(subVoxelBundle.normalNode);
  assert.ok(subVoxelBundle.aoNode);
  assert.ok(subVoxelBundle.roughnessNode);
  assert.ok(subVoxelBundle.clearcoatNode);
  assert.ok(subVoxelBundle.emissiveBoostNode);

  const waveNormalNode = buildWaterWaveNormalNode({
    simTimeNode: uniform(1.25),
    windSpeedNode: uniform(1.0),
    pbrEnhancedNode: uniform(1.0),
  });
  assert.ok(waveNormalNode);
});

test('stepSphericalTrackballBasis and stepFreeFlightBasis complete continuous 360deg polar loops without gimbal lock', () => {
  let radial: [number, number, number] = [0, 0, 1];
  let up: [number, number, number] = [0, 1, 0];
  const stepAngle = (Math.PI * 2) / 72; // 5 deg per step

  let sawNorthPole = false;
  let sawInvertedEquatorialSide = false;
  let sawSouthPole = false;

  for (let i = 0; i < 72; i++) {
    const next = stepSphericalTrackballBasis(radial, up, 0, stepAngle);
    radial = next.radial;
    up = next.up;

    const rLen = Math.hypot(radial[0], radial[1], radial[2]);
    const uLen = Math.hypot(up[0], up[1], up[2]);
    const dot = radial[0] * up[0] + radial[1] * up[1] + radial[2] * up[2];
    assert.ok(Math.abs(rLen - 1) < 1e-6, `radial length drifted at step ${i}: ${rLen}`);
    assert.ok(Math.abs(uLen - 1) < 1e-6, `up length drifted at step ${i}: ${uLen}`);
    assert.ok(Math.abs(dot) < 1e-6, `orthonormality broken at step ${i}: dot=${dot}`);

    if (radial[1] > 0.99) sawNorthPole = true;
    if (radial[2] < -0.99 && up[1] < -0.99) sawInvertedEquatorialSide = true;
    if (radial[1] < -0.99) sawSouthPole = true;
  }

  assert.equal(sawNorthPole, true, 'Trackball did not pass directly over North Pole (+Y)');
  assert.equal(sawInvertedEquatorialSide, true, 'Trackball did not loop inverted onto far side (-Z)');
  assert.equal(sawSouthPole, true, 'Trackball did not pass directly over South Pole (-Y)');
  // Full 360deg return to [0, 0, 1]
  assert.ok(radial[2] > 0.999 && Math.abs(radial[1]) < 1e-3);
  assert.ok(up[1] > 0.999 && Math.abs(up[2]) < 1e-3);

  // Free-flight 6DoF full vertical loop
  let fwd: [number, number, number] = [0, 0, -1];
  let fUp: [number, number, number] = [0, 1, 0];
  for (let i = 0; i < 72; i++) {
    const next = stepFreeFlightBasis(fwd, fUp, 0, stepAngle);
    fwd = next.forward;
    fUp = next.up;
    const dot = fwd[0] * fUp[0] + fwd[1] * fUp[1] + fwd[2] * fUp[2];
    assert.ok(Math.abs(dot) < 1e-6, `free-flight basis dot drifted: ${dot}`);
  }
  assert.ok(fwd[2] < -0.999 && fUp[1] > 0.999);
});

test('computeCameraGyroscopeAttitude classifies pitch up, level, pitch down, roll, heading, and inversion', () => {
  const pos: [number, number, number] = [0, 12, 0]; // North pole: local up = +Y, local North = +Z? ENU East=(0,0,0)->fallback (1,0,0), North=(0,1,0)x(1,0,0)=(0,0,-1)

  const level = computeCameraGyroscopeAttitude(pos, [0, 0, -1], [0, 1, 0]);
  assert.equal(level.pitchState, 'level');
  assert.equal(level.pitchLabel, '平视地平');
  assert.ok(Math.abs(level.pitchDeg) < 0.5);
  assert.equal(level.isInverted, false);

  const sq2 = Math.SQRT1_2;
  const lookUp = computeCameraGyroscopeAttitude(pos, [0, sq2, -sq2], [0, sq2, sq2]);
  assert.equal(lookUp.pitchState, 'pitch_up');
  assert.equal(lookUp.pitchLabel, '抬头仰视');
  assert.ok(lookUp.pitchDeg > 40 && lookUp.pitchDeg < 50);
  assert.equal(lookUp.isInverted, false);

  const lookZenith = computeCameraGyroscopeAttitude(pos, [0, 0.98, -0.19], [0, 0.19, 0.98]);
  assert.equal(lookZenith.pitchState, 'zenith');
  assert.equal(lookZenith.pitchLabel, '仰视天顶');

  const lookDown = computeCameraGyroscopeAttitude(pos, [0, -sq2, -sq2], [0, sq2, -sq2]);
  assert.equal(lookDown.pitchState, 'pitch_down');
  assert.equal(lookDown.pitchLabel, '低头俯视');
  assert.ok(lookDown.pitchDeg < -40 && lookDown.pitchDeg > -50);

  const inverted = computeCameraGyroscopeAttitude(pos, [0, 0, 1], [0, -1, 0]);
  assert.equal(inverted.isInverted, true);
  assert.ok(Math.abs(Math.abs(inverted.rollDeg) - 180) < 1.0);
});

test('computeSmartCameraSpringDistance pulls in aggressively on terrain occlusion and extends back smoothly', () => {
  const desired = 6.0;
  const minSafe = 0.5;
  // Immediate obstruction at 2.1m: pull-in responsiveness over 1 frame (16.6ms) must be much faster than extend-back
  const pulled = computeSmartCameraSpringDistance(6.0, desired, 2.1, minSafe, 0.0167);
  const pullDelta = 6.0 - pulled;
  assert.ok(pullDelta > 1.0, `Expected rapid occlusion pull-in (>1.0m in 16ms), got ${pullDelta}`);

  // Once obstacle clears, extending back from 2.1m toward 6.0m should be smooth and gentle
  const extended = computeSmartCameraSpringDistance(2.1, desired, null, minSafe, 0.0167);
  const extendDelta = extended - 2.1;
  assert.ok(
    extendDelta > 0.1 && extendDelta < pullDelta * 0.5,
    `Expected gentle extend-back (< half pullDelta), got ${extendDelta}`,
  );
});

test('VoxelPlanet.raycastTerrain rejects sky rays in O(1) zero steps and updates bounds on brush build', () => {
  const planet = new VoxelPlanet(DEFAULT_SEED_CONFIG);
  planet.generatePlanet();

  // Sky ray completely missing the bounding sphere must skip marching in 0 steps
  const skyHit = planet.raycastTerrain(0, 32, 0, 1, 0, 0, 100);
  assert.equal(skyHit.hit, false);
  assert.equal(planet.lastRaycastSteps, 0, 'Sky ray should exit in O(1) without stepping grid');

  // Nadir ray straight toward center must hit terrain cleanly
  const surfaceHit = planet.raycastTerrain(0, 32, 0, 0, -1, 0, 45);
  assert.equal(surfaceHit.hit, true, 'Expected ray toward planet center to hit surface');
  assert.ok(planet.lastRaycastSteps > 0);
  assert.ok(Math.hypot(surfaceHit.x, surfaceHit.y, surfaceHit.z) > 5);

  // Building a spire outward expands bounding sphere so ray at new spire height finds it
  const spireBase = surfaceHit.y;
  planet.applyBrush(0, spireBase + 2.0, 0, 'build', 2.2, 1.0, MaterialId.Stone);
  const spireHit = planet.raycastTerrain(0, spireBase + 6.0, 0, 0, -1, 0, 15);
  assert.equal(spireHit.hit, true, 'Expected raycast to hit newly sculpted outward terrain');
  assert.ok(spireHit.y >= spireBase, 'Spire hit height should be >= original surface height');
});

test('FluidSim per-phase pause masks isolate water, magma, and steam independently', () => {
  const R = DEFAULT_PLANET_RADIUS;
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 16 });
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const fluid = new FluidSim();

  // Spawn 3 separated phase particles high above terrain (Y = R + 4)
  fluid.spawnMultiphaseParticle(-3, R + 4, 0, 0, 0, 0, FluidPhase.Water, 290);
  fluid.spawnMultiphaseParticle(0, R + 4, 0, 0, 0, 0, FluidPhase.Magma, 1450);
  fluid.spawnMultiphaseParticle(3, R + 4, 0, 0, 0, 0, FluidPhase.Steam, 420);
  assert.equal(fluid.activeCount, 3);

  const wPos0 = [fluid.px[0], fluid.py[0], fluid.pz[0]];
  const mPos0 = [fluid.px[1], fluid.py[1], fluid.pz[1]];
  const sPos0 = [fluid.px[2], fluid.py[2], fluid.pz[2]];

  // 1. Only Magma enabled -> Water & Steam stay strictly frozen; Magma falls under gravity
  for (let i = 0; i < 6; i++) {
    fluid.step(0.02, planet, gParams, 2, null, {
      runWater: false,
      runMagma: true,
      runSteam: false,
    });
  }
  assert.equal(fluid.px[0], wPos0[0]);
  assert.equal(fluid.py[0], wPos0[1]);
  assert.equal(fluid.pz[0], wPos0[2]);
  assert.equal(fluid.vx[0], 0);
  assert.equal(fluid.py[2], sPos0[1]);
  assert.equal(fluid.vy[2], 0);
  assert.ok(fluid.py[1] < mPos0[1] - 0.01, 'Enabled magma should fall under gravity');
  assert.ok(fluid.vy[1] < -0.1, 'Enabled magma should accelerate downward');

  const mPosFrozen = [fluid.px[1], fluid.py[1], fluid.pz[1]];
  const mVyFrozen = fluid.vy[1];

  // 2. Only Steam enabled -> Water & Magma stay frozen; Steam rises via thermal buoyancy
  for (let i = 0; i < 6; i++) {
    fluid.step(0.02, planet, gParams, 2, null, {
      runWater: false,
      runMagma: false,
      runSteam: true,
    });
  }
  assert.equal(fluid.py[0], wPos0[1]);
  assert.equal(fluid.py[1], mPosFrozen[1]);
  assert.equal(fluid.vy[1], mVyFrozen);
  assert.ok(fluid.py[2] > sPos0[1] + 0.01, 'Enabled steam should rise via buoyancy');
  assert.ok(fluid.vy[2] > 0.1, 'Enabled steam should accelerate upward');

  const sPosFrozen = [fluid.px[2], fluid.py[2], fluid.pz[2]];

  // 3. All phases disabled -> early out keeps all positions frozen
  fluid.step(0.02, planet, gParams, 2, null, {
    runWater: false,
    runMagma: false,
    runSteam: false,
  });
  assert.equal(fluid.py[0], wPos0[1]);
  assert.equal(fluid.py[1], mPosFrozen[1]);
  assert.equal(fluid.py[2], sPosFrozen[1]);
});

test('EulerianFvmGrid isolates fvmFlux vs metabolismReaction while preserving mass conservation', () => {
  const hypergraph = createClosedEquilibriumHypergraph();
  const setupGrid = () => {
    const g = new EulerianFvmGrid({
      chunksPerAxis: 1, // 8^3 control volumes
      worldHalf: 8,
      baseRadius: 6,
      hypergraph,
      boundaryMode: 'closed',
      ambientTempK: 340,
    });
    g.activeMask.fill(1);
    g.porosity.fill(1.0);
    g.speciesConc.fill(0);
    g.temperatureK.fill(340);
    const cp0 = 1800;
    for (let i = 0; i < g.totalCells; i++) {
      g.internalEnergy[i] = cp0 * 340;
    }
    const center = g.cellIndex(4, 4, 4);
    g.speciesConc[center * hypergraph.numSpecies + 0] = 4.0;
    g.speciesConc[center * hypergraph.numSpecies + 1] = 0.0;
    g.rebuildActiveCellList();
    return g;
  };

  // Case A: runFlux=false, runReaction=true -> local reaction produces B in center, ZERO transport to neighbor (5,4,4)
  const gReactOnly = setupGrid();
  const cIdxA = gReactOnly.cellIndex(4, 4, 4);
  const nIdxA = gReactOnly.cellIndex(5, 4, 4);
  const telA = gReactOnly.step(0.05, { runFlux: false, runReaction: true });
  assert.equal(telA.conservation.conserved, true, 'Reaction-only step must conserve mass');
  assert.equal(gReactOnly.lastStepBreakdownMs.fluxMs, 0);
  assert.ok(
    gReactOnly.speciesConc[cIdxA * hypergraph.numSpecies + 1] > 0.05,
    'Reaction should convert A -> B locally when runReaction=true',
  );
  assert.equal(
    gReactOnly.speciesConc[nIdxA * hypergraph.numSpecies + 0],
    0,
    'Neighbor cell must receive zero A when runFlux=false',
  );
  assert.equal(gReactOnly.fluxX[cIdxA], 0, 'Face fluxX must remain zero when runFlux=false');

  // Case B: runFlux=true, runReaction=false -> Fickian flux spreads A to neighbor (5,4,4), ZERO conversion to B
  const gFluxOnly = setupGrid();
  const cIdxB = gFluxOnly.cellIndex(4, 4, 4);
  const nIdxB = gFluxOnly.cellIndex(5, 4, 4);
  const telB = gFluxOnly.step(0.05, { runFlux: true, runReaction: false });
  assert.equal(telB.conservation.conserved, true, 'Flux-only step must conserve mass');
  assert.equal(gFluxOnly.lastStepBreakdownMs.reactionMs, 0);
  assert.ok(
    gFluxOnly.speciesConc[nIdxB * hypergraph.numSpecies + 0] > 0.001,
    'Neighbor cell must receive diffused species A when runFlux=true',
  );
  assert.equal(
    gFluxOnly.speciesConc[cIdxB * hypergraph.numSpecies + 1],
    0,
    'Center cell must produce zero reaction product B when runReaction=false',
  );
  assert.equal(
    gFluxOnly.speciesConc[nIdxB * hypergraph.numSpecies + 1],
    0,
    'Neighbor cell must have zero reaction product B when runReaction=false',
  );
});

test('RollingPerfTracker tracks all 10 independent simulation costs and accumulated savings when paused', () => {
  assert.equal(SIM_SUBSYSTEM_IDS.length, 10);
  assert.deepEqual(countEnabledSubsystems(DEFAULT_SIM_SUBSYSTEMS), { enabled: 10, total: 10 });

  const tracker = new RollingPerfTracker(30);
  const allActive = Object.fromEntries(SIM_SUBSYSTEM_IDS.map((id) => [id, true])) as Record<
    (typeof SIM_SUBSYSTEM_IDS)[number],
    boolean
  >;

  for (let f = 0; f < 25; f++) {
    tracker.recordSubsystemFrame({
      enabled: DEFAULT_SIM_SUBSYSTEMS,
      active: allActive,
      timingsMs: {
        waterFluid: 2.4,
        magmaFluid: 1.6,
        steamFluid: 0.6,
        fvmFlux: 1.5,
        metabolismReaction: 1.9,
        gpuVoxel: 0.8,
        terrainStreaming: 1.1,
        playerPhysics: 0.2,
        debrisEntities: 0.3,
        atmosphereClouds: 0.25,
      },
    });
  }

  const nextCfg = {
    ...DEFAULT_SIM_SUBSYSTEMS,
    waterFluid: false,
    fvmFlux: false,
  };
  assert.deepEqual(countEnabledSubsystems(nextCfg), { enabled: 8, total: 10 });

  const nextActive = {
    ...allActive,
    waterFluid: false,
    fvmFlux: false,
  };
  for (let f = 0; f < 40; f++) {
    tracker.recordSubsystemFrame({
      enabled: nextCfg,
      active: nextActive,
      timingsMs: {
        magmaFluid: 1.6,
        steamFluid: 0.6,
        metabolismReaction: 1.9,
        gpuVoxel: 0.8,
        terrainStreaming: 1.1,
        playerPhysics: 0.2,
        debrisEntities: 0.3,
        atmosphereClouds: 0.25,
      },
    });
  }

  const snap = tracker.buildSnapshot({
    backendInfo: classifyBackendDiagnostic({
      isWebGPUBackend: true,
      navigatorGpuAvailable: true,
      adapterLabel: 'Test GPU',
    }),
    drawCalls: 12,
    renderPasses: 2,
    triangles: 4000,
    points: 0,
    lines: 0,
    geometriesCount: 8,
    texturesCount: 2,
    renderTargetsCount: 1,
    gpuMemoryBytes: 0,
    jsHeapUsedMb: null,
    jsHeapLimitMb: null,
    pixelRatio: 1,
    canvasWidth: 1280,
    canvasHeight: 720,
  });

  const waterEntry = snap.subsystems.find((s) => s.id === 'waterFluid');
  const magmaEntry = snap.subsystems.find((s) => s.id === 'magmaFluid');
  const fluxEntry = snap.subsystems.find((s) => s.id === 'fvmFlux');
  assert.ok(waterEntry && magmaEntry && fluxEntry);
  assert.equal(waterEntry.enabled, false);
  assert.equal(waterEntry.currentMs, 0);
  assert.ok(waterEntry.avgActiveMs > 2.0, 'Disabled waterFluid must retain baseline avgActiveMs for savings display');
  assert.equal(fluxEntry.enabled, false);
  assert.equal(fluxEntry.currentMs, 0);
  assert.ok(fluxEntry.avgActiveMs > 1.2);
  assert.equal(magmaEntry.enabled, true);
  assert.equal(magmaEntry.active, true);
  assert.ok(magmaEntry.currentMs > 1.2);
  assert.ok(snap.estimatedSavedMs >= 3.2, `Expected >= 3.2 ms saved, got ${snap.estimatedSavedMs}`);
});

test('classifyAdapterGpuTier & classifyBackendDiagnostic detect discrete vs integrated vs software GPUs', () => {
  assert.equal(classifyAdapterGpuTier('NVIDIA GeForce RTX 4080', 'nvidia', false), 'discrete');
  assert.equal(classifyAdapterGpuTier('AMD Radeon RX 7900 XTX', 'amd', false), 'discrete');
  assert.equal(classifyAdapterGpuTier('Intel Arc A770 Graphics', 'intel', false), 'discrete');
  assert.equal(classifyAdapterGpuTier('Apple M3 Max GPU', 'apple', false), 'discrete');
  assert.equal(classifyAdapterGpuTier('Intel UHD Graphics 770', 'intel', false), 'integrated');
  assert.equal(classifyAdapterGpuTier('Google SwiftShader', 'google', false), 'software');

  const dgpuDiag = classifyBackendDiagnostic({
    isWebGPUBackend: true,
    navigatorGpuAvailable: true,
    adapterLabel: 'ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 Direct3D11 vs_5_0 ps_5_0)',
    adapterVendor: 'nvidia',
  });
  assert.equal(dgpuDiag.gpuTier, 'discrete');
  assert.equal(dgpuDiag.backend, 'WebGPU');

  const igpuDiag = classifyBackendDiagnostic({
    isWebGPUBackend: true,
    navigatorGpuAvailable: true,
    adapterLabel: 'Intel Iris Xe Graphics',
    adapterVendor: 'intel',
  });
  assert.equal(igpuDiag.gpuTier, 'integrated');
});

test('discrete_gpu_fast offline quality preset caps SSAA <= 2 and scales SSR/AO to 0.5x', () => {
  const dgpuDefault = createDefaultDirectorQuality('discrete');
  assert.equal(dgpuDefault.overrideMode, 'discrete_gpu_fast');
  assert.equal(dgpuDefault.accumSamples, 1);
  assert.equal(dgpuDefault.gpuZeroReadbackDirect, true);
  assert.equal(dgpuDefault.encoderLatencyMode, 'realtime');

  const resolved = resolveDirectorOfflineQuality(buildRenderQualityConfig('high'), {
    ...dgpuDefault,
    accumSamples: 8,
  });
  assert.equal(resolved.offlineAccumSamples, 2);
  assert.equal(resolved.rayTracingMode, 'ssr');
  assert.equal(resolved.aoEnabled, true);
  assert.equal(resolved.shadowQuality, 'high');

  assert.equal(resolveOfflinePostScaleCap('discrete_gpu_fast', 1920), 0.5);
  assert.equal(resolveOfflinePostScaleCap('cinematic', 1920), 1.0);
  assert.equal(resolveOfflinePostScaleCap('cinematic', 5760), 0.5);
});

test('WebmMuxer encodes V_AV1 CodecID cleanly into EBML header', () => {
  const muxer = new WebmMuxer({
    width: 1920,
    height: 1080,
    fps: 60,
    codec: 'V_AV1',
  });
  muxer.addVideoChunk(new Uint8Array([0x12, 0x00, 0x0a, 0x07]), 0, true);
  muxer.addVideoChunk(new Uint8Array([0x32, 0x10]), 16_667, false);
  const bytes = muxer.finalize();
  const ascii = Array.from(bytes)
    .map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : '.'))
    .join('');
  assert.ok(ascii.includes('V_AV1'), 'Expected finalized WebM EBML header to contain CodecID V_AV1');
});

test('buildWebCodecsCandidateConfigs prioritizes hardware AV1 -> VP9 -> VP8 and throttler enforces 2s cadence', () => {
  const autoCands = buildWebCodecsCandidateConfigs({
    format: 'webm-auto',
    targetW: 3840,
    targetH: 2160,
    fps: 60,
    preferHardware: true,
    latencyMode: 'realtime',
  });
  assert.ok(autoCands.length >= 6);
  assert.equal(autoCands[0].webmCodec, 'V_AV1');
  assert.equal(autoCands[0].hardwareAcceleration, 'prefer-hardware');
  assert.equal(autoCands[0].latencyMode, 'realtime');

  const firstVp9Idx = autoCands.findIndex((c) => c.webmCodec === 'V_VP9');
  const firstVp8Idx = autoCands.findIndex((c) => c.webmCodec === 'V_VP8');
  assert.ok(firstVp9Idx > 0 && firstVp8Idx > firstVp9Idx);

  // Throttler emits on start, end, pause, and >= 2000ms cadence; skips intermediate fast frames
  assert.deepEqual(
    shouldEmitThrottledScopeAndCheckpoint({
      elapsedSinceLastMs: 120,
      intervalMs: 2000,
      frameIdx: 0,
      startFrame: 0,
      endFrame: 299,
    }),
    { emitScope: true, saveCheckpoint: true },
  );
  assert.deepEqual(
    shouldEmitThrottledScopeAndCheckpoint({
      elapsedSinceLastMs: 400,
      intervalMs: 2000,
      frameIdx: 15,
      startFrame: 0,
      endFrame: 299,
    }),
    { emitScope: false, saveCheckpoint: false },
  );
  assert.deepEqual(
    shouldEmitThrottledScopeAndCheckpoint({
      elapsedSinceLastMs: 2050,
      intervalMs: 2000,
      frameIdx: 95,
      startFrame: 0,
      endFrame: 299,
    }),
    { emitScope: true, saveCheckpoint: true },
  );
  assert.deepEqual(
    shouldEmitThrottledScopeAndCheckpoint({
      elapsedSinceLastMs: 25,
      intervalMs: 2000,
      frameIdx: 44,
      startFrame: 0,
      endFrame: 299,
      isForcedPause: true,
    }),
    { emitScope: true, saveCheckpoint: true },
  );
});

test('GpuMultiphaseFluid compute passes stay within WebGPU 8-storage-buffer baseline and support snapshot/clear/fault fallback', () => {
  for (const [passName, count] of Object.entries(GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS)) {
    assert.ok(
      count <= 8,
      `Compute pass ${passName} binds ${count} storage buffers, exceeding WebGPU default limit of 8`,
    );
  }

  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 13, voxelRadius: 18, waterFill: 0.8 });
  const voxel = new GpuVoxelPipeline(planet);
  const fluid = new GpuMultiphaseFluidSolver(planet, voxel);
  try {
    const counts = fluid.getComputePassStorageBufferCounts();
    assert.deepEqual(counts, GPU_FLUID_COMPUTE_PASS_STORAGE_COUNTS);
    for (const [passName, count] of Object.entries(counts)) {
      assert.ok(count <= 8, `Instance pass ${passName} exceeds 8 storage bindings (${count})`);
    }

    fluid.seedLakesFromPlanet(planet);
    const seededCount = fluid.getActiveSlotCeiling();
    assert.ok(seededCount > 0, 'seedLakesFromPlanet should populate water particles');

    const snap = fluid.exportCpuSnapshot();
    assert.equal(snap.activeCount, seededCount);
    assert.equal(snap.phases?.[0], FluidPhase.Water);

    // Emit extra magma particle, then import snapshot should zero tail slots cleanly
    fluid.emitBurst(0, planet.baseRadius + 0.4, 0, 0, 1, 0, FluidPhase.Magma, 12, 0.3, 1.0, 1450);
    assert.ok(fluid.getActiveSlotCeiling() > seededCount);

    const restoredCount = fluid.importFromCpuSnapshot(snap);
    assert.equal(restoredCount, seededCount);
    assert.equal(fluid.getActiveSlotCeiling(), seededCount);

    // Dispatch failure must mark gpuHealthy=false and prevent further dispatches
    let computeCalls = 0;
    const throwingRenderer = {
      compute() {
        computeCalls++;
        throw new Error('Simulated WebGPU validation failure');
      },
      async getArrayBufferAsync(attr: { array: ArrayBufferView }) {
        return attr.array.buffer;
      },
    } as unknown as Parameters<GpuMultiphaseFluidSolver['dispatchStep']>[0];

    fluid.particleMesh.visible = true;
    fluid.syncUniforms({
      planetRadius: planet.baseRadius,
      surfaceAtm: 1.0,
      gravityScale: 1.0,
      pressureScale: 1.0,
      ambientTempK: 290,
      fluidGeoCoupling: false,
      cutawayActive: false,
    });
    for (let i = 0; i < fluid.errorFaultThreshold - 1; i++) {
      fluid.dispatchStep(throwingRenderer, 0.016, true);
      assert.equal(fluid.gpuHealthy, true, 'Transient dispatch errors (< threshold) should preserve gpuHealthy');
    }
    fluid.dispatchStep(throwingRenderer, 0.016, true);
    assert.equal(fluid.gpuHealthy, false, 'Repeated compute dispatch faults must set gpuHealthy = false');
    assert.equal(fluid.getTelemetry(true).active, false, 'Telemetry should report inactive once faulted');

    // Subsequent dispatches & preSettle must safely no-op without invoking compute again
    const callsAtFault = computeCalls;
    fluid.dispatchStep(throwingRenderer, 0.016, true);
    fluid.preSettle(throwingRenderer, 4);
    assert.equal(computeCalls, callsAtFault);
    assert.equal(fluid.particleMesh.visible, false);
  } finally {
    fluid.dispose();
    voxel.dispose();
  }
});

test('Liquid water simulation regression: GPU clear->emit zeroes workgroup tail slots, paused drain flushes, and CPU small streams remain visible within full planet worldHalf', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 13, voxelRadius: 18, waterFill: 1.0 });
  const voxel = new GpuVoxelPipeline(planet);
  const gpuFluid = new GpuMultiphaseFluidSolver(planet, voxel);
  const cpuFluid = new FluidSim();
  try {
    // 1. Depression-only lake seeding avoids seeding lakes atop high mountain peaks
    gpuFluid.seedLakesFromPlanet(planet);
    const seededGpu = gpuFluid.getActiveSlotCeiling();
    assert.ok(seededGpu >= 1200, `Expected rich crater lake particles, got ${seededGpu}`);
    const gpuPos = gpuFluid.posPhaseAttr.array as Float32Array;
    for (let i = 0; i < seededGpu; i++) {
      const r = Math.hypot(gpuPos[i * 4], gpuPos[i * 4 + 1], gpuPos[i * 4 + 2]);
      assert.ok(
        r <= planet.baseRadius + 0.55,
        `Seeded GPU lake particle #${i} should lie inside crater/lowland basin, got r=${r.toFixed(2)}`,
      );
    }

    // 2. clear() followed by small emitBurst() must queue zeroing across old workgroup tail slots
    gpuFluid.clear();
    assert.equal(gpuFluid.getActiveSlotCeiling(), 0);
    assert.equal(gpuFluid.liveWaterCount, 0);

    const emitted = gpuFluid.emitBurst(0, planet.baseRadius + 0.3, 0, 0, 1, 0, FluidPhase.Water, 16, 0.4, 1.5, 289);
    assert.equal(emitted, 16);
    assert.equal(gpuFluid.liveWaterCount, 16);
    assert.equal(gpuFluid.particleMesh.count, 16);
    const ranges = gpuFluid.posPhaseAttr.updateRanges;
    const totalUploadVerts = ranges.reduce((acc, seg) => acc + seg.count, 0);
    assert.ok(
      totalUploadVerts >= seededGpu * 4,
      `Expected updateRanges after clear()->emitBurst() to zero prior ${seededGpu} slots (${seededGpu * 4} floats), got ${totalUploadVerts}`,
    );

    // 3. Paused drain mutation flushes via flushPendingToolMutations even without stepping physics
    let computeDispatches = 0;
    const mockRenderer = {
      compute() {
        computeDispatches++;
      },
      async getArrayBufferAsync(attr: { array: ArrayBufferView }) {
        return attr.array.buffer;
      },
    } as unknown as Parameters<GpuMultiphaseFluidSolver['dispatchStep']>[0];
    gpuFluid.drainWithinRadius(0, planet.baseRadius + 0.3, 0, 2.0);
    gpuFluid.flushPendingToolMutations(mockRenderer);
    assert.equal(computeDispatches, 1, 'Paused drain must dispatch one-shot GPU drain pass');

    // 4. CPU FluidSim small poured stream near outer highland (>18m or sparse puddle) produces visible water triangles
    cpuFluid.clear();
    const [sx, sy, sz] = planet.spawnPosition;
    const sLen = Math.hypot(sx, sy, sz) || 1;
    const surfR = planet.findSurfaceRadiusAlongRay(sx / sLen, sy / sLen, sz / sLen);
    const nx = sx / sLen;
    const ny = sy / sLen;
    const nz = sz / sLen;
    cpuFluid.emitStream(nx * surfR, ny * surfR, nz * surfR, nx, ny, nz, 8, 0.35, 1.0);
    const smallStreamMesh = cpuFluid.extractWaterSurface(planet, false);
    assert.ok(
      smallStreamMesh.vertexCount > 0,
      `Small poured water stream (8 particles) must generate visible Marching Cubes surface triangles, got ${smallStreamMesh.vertexCount}`,
    );
  } finally {
    gpuFluid.dispose();
    voxel.dispose();
  }
});

test('Browser precision adaptation: Edge/iOS/PWA capability probing, forced fullscreen fallback, edge swipe & selection guards, context menu clamping, and smart share payloads', () => {
  // 1. Default & partial BrowserAdaptConfig resolution
  const def = resolveBrowserAdaptConfig();
  assert.deepEqual(def, DEFAULT_BROWSER_ADAPT_CONFIG);
  assert.equal(def.disableBrowserZoom, false);
  assert.equal(def.smoothUiZoom, true);
  assert.equal(def.disableTextSelection, true);
  assert.equal(def.customContextMenu, true);
  assert.equal(def.disableBrowserGestures, true);
  assert.equal(def.forceFullscreenFallback, true);
  assert.equal(def.visualViewportLock, true);

  assert.equal(resolveUiZoomMode({ disableBrowserZoom: false, smoothUiZoom: true }), 'smooth');
  assert.equal(resolveUiZoomMode({ disableBrowserZoom: true, smoothUiZoom: true }), 'smooth');
  assert.equal(resolveUiZoomMode({ disableBrowserZoom: true, smoothUiZoom: false }), 'locked');
  assert.equal(resolveUiZoomMode({ disableBrowserZoom: false, smoothUiZoom: false }), 'native');

  const partial = resolveBrowserAdaptConfig({
    disableBrowserZoom: true,
    smoothUiZoom: false,
    customContextMenu: false,
  });
  assert.equal(partial.disableBrowserZoom, true);
  assert.equal(partial.smoothUiZoom, false);
  assert.equal(partial.customContextMenu, false);
  assert.equal(partial.forceFullscreenFallback, true);

  // 2. Capability probing for Android Mobile Edge, iOS Safari/Edge, Standalone PWA, and Desktop Web
  const androidEdgeCaps = detectBrowserCapabilities({
    userAgent:
      'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36 EdgA/126.0.2592.87',
    inIframe: false,
    fullscreenEnabled: false,
    hasRequestFullscreen: true,
    viewportWidth: 412,
    viewportHeight: 915,
  });
  assert.equal(androidEdgeCaps.isAndroid, true);
  assert.equal(androidEdgeCaps.isMobileEdge, true);
  assert.equal(androidEdgeCaps.nativeFullscreenSupported, false);
  assert.equal(resolveFullscreenStrategy(androidEdgeCaps, true), 'software_forced');
  assert.equal(resolveFullscreenStrategy(androidEdgeCaps, false), 'none');

  const iosSafariCaps = detectBrowserCapabilities({
    userAgent:
      'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1',
    standalone: true,
    inIframe: false,
    fullscreenEnabled: true,
    hasRequestFullscreen: true,
  });
  assert.equal(iosSafariCaps.isIOS, true);
  assert.equal(iosSafariCaps.isStandalonePwa, true);
  assert.equal(iosSafariCaps.nativeFullscreenSupported, false);
  assert.equal(resolveFullscreenStrategy(iosSafariCaps, true), 'software_forced');

  const desktopCaps = detectBrowserCapabilities({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/128.0.0.0',
    inIframe: false,
    fullscreenEnabled: true,
    hasRequestFullscreen: true,
  });
  assert.equal(desktopCaps.nativeFullscreenSupported, true);
  assert.equal(resolveFullscreenStrategy(desktopCaps, true), 'native');

  // 3. Viewport meta content & gesture edge-swipe boundary detection
  const lockedMeta = buildViewportMetaContent(true);
  assert.ok(lockedMeta.includes('user-scalable=no'));
  assert.ok(lockedMeta.includes('maximum-scale=1.0'));
  assert.ok(lockedMeta.includes('viewport-fit=cover'));
  const smoothOverrideMeta = buildViewportMetaContent(true, true);
  assert.ok(!smoothOverrideMeta.includes('user-scalable=no'));
  assert.ok(smoothOverrideMeta.includes('viewport-fit=cover'));
  const unlockedMeta = buildViewportMetaContent(false);
  assert.equal(unlockedMeta.includes('user-scalable=no'), false);

  assert.equal(shouldBlockEdgeSwipeStart(12, 390, 22), true);
  assert.equal(shouldBlockEdgeSwipeStart(380, 390, 22), true);
  assert.equal(shouldBlockEdgeSwipeStart(180, 390, 22), false);

  // 4. Editable / selectable target exemptions vs normal game surfaces
  assert.equal(
    isEditableOrSelectableTarget({
      tagName: 'INPUT',
      isContentEditable: false,
      closest: () => null,
    } as unknown as EventTarget),
    true,
  );
  assert.equal(
    isEditableOrSelectableTarget({
      tagName: 'DIV',
      isContentEditable: false,
      closest: (sel: string) => (sel.includes('data-allow-select') ? {} : null),
    } as unknown as EventTarget),
    true,
  );
  assert.equal(
    isEditableOrSelectableTarget({
      tagName: 'CANVAS',
      isContentEditable: false,
      closest: () => null,
    } as unknown as EventTarget),
    false,
  );

  // 5. Context menu viewport clamping prevents off-screen overflow near bottom-right corner
  const clamped = clampContextMenuPosition(1240, 760, 272, 336, 1280, 800, 8);
  assert.ok(clamped.x <= 1280 - 272 - 8);
  assert.ok(clamped.y <= 800 - 336 - 8);
  assert.ok(clamped.x >= 8 && clamped.y >= 8);

  // 6. Smart share payload strips transient query/hash for homeUrl while encoding seed for directUrl
  assert.equal(
    buildHomeAppUrl('https://terrasphere.app/play?seed=777&autostart=1#panel'),
    'https://terrasphere.app/play',
  );
  const share = buildSmartSharePayload(
    { ...DEFAULT_SEED_CONFIG, seed: 424242, radius: 13, waterFill: 0.65 },
    { waterParticles: 880, baseHref: 'https://terrasphere.app/?foo=bar' },
  );
  assert.ok(share.directUrl.includes('autostart=1'));
  assert.ok(share.directUrl.includes('seed=424242'));
  assert.equal(share.homeUrl, 'https://terrasphere.app/');
  assert.ok(share.copyBundleText.includes('#424242'));
  assert.ok(share.copyBundleText.includes(share.directUrl));

  // 7. BrowserAdapt preferences persist cleanly through saveStoredPrefs/loadStoredPrefs
  const g = globalThis as { localStorage?: Storage };
  const hadStorage = Boolean(g.localStorage);
  const store = new Map<string, string>();
  if (!hadStorage) {
    g.localStorage = {
      get length() {
        return store.size;
      },
      clear() {
        store.clear();
      },
      getItem(k: string) {
        return store.get(k) ?? null;
      },
      key(i: number) {
        return Array.from(store.keys())[i] ?? null;
      },
      removeItem(k: string) {
        store.delete(k);
      },
      setItem(k: string, v: string) {
        store.set(k, v);
      },
    };
  }
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      browserAdapt: {
        disableBrowserZoom: true,
        smoothUiZoom: false,
        disableTextSelection: false,
        customContextMenu: true,
        disableBrowserGestures: true,
        forceFullscreenFallback: true,
        visualViewportLock: false,
        fluidRadialDrag: false,
      },
    });
    const reloaded = loadStoredPrefs();
    assert.equal(reloaded.browserAdapt?.disableTextSelection, false);
    assert.equal(reloaded.browserAdapt?.visualViewportLock, false);
    assert.equal(reloaded.browserAdapt?.disableBrowserZoom, true);
    assert.equal(reloaded.browserAdapt?.smoothUiZoom, false);
    assert.equal(reloaded.browserAdapt?.fluidRadialDrag, false);
    assert.equal(DEFAULT_BROWSER_ADAPT_CONFIG.fluidRadialDrag, true);
    assert.equal(resolveBrowserAdaptConfig(undefined).fluidRadialDrag, true);

    // Smooth UI zoom browser sync & critically damped integrator tests
    assert.equal(clampUiZoomScale(0.1), 0.5);
    assert.equal(clampUiZoomScale(5), 2.5);
    assert.equal(detectBrowserZoomScale({ visualViewportScale: 1.25, devicePixelRatio: 2, baselineDpr: 2 }), 1.25);
    assert.equal(detectBrowserZoomScale({ visualViewportScale: 1, devicePixelRatio: 2.5, baselineDpr: 2 }), 1.25);
    assert.ok(Math.abs(computeUiZoomCompensationScale(1, 1.25) - 0.8) < 1e-4);
    assert.ok(Math.abs(computeUiZoomCompensationScale(1.25, 1.25) - 1) < 1e-4);

    let zoomState = createSmoothZoomIntegratorState(1.0);
    zoomState = setSmoothZoomTarget(zoomState, 1.5);
    assert.equal(zoomState.active, true);
    let prev = zoomState.position;
    for (let i = 0; i < 72; i++) {
      zoomState = stepSmoothZoomIntegrator(zoomState, 1 / 60);
      assert.ok(zoomState.position >= prev - 1e-3, 'smooth zoom should glide monotonically without big snap back');
      prev = zoomState.position;
    }
    assert.ok(Math.abs(zoomState.position - 1.5) < 0.005, 'smooth zoom should settle cleanly at target');
    assert.equal(zoomState.active, false);
  } finally {
    if (!hadStorage) {
      delete g.localStorage;
    }
  }
});

test('radialMenu clamps hub center, resolves directional gestures, and routes DOM targets cleanly', () => {
  // 1. Clamping keeps full ring within viewport bounds even near corners
  const topLeft = clampRadialHubCenter(4, 10, 148, 1280, 800, 12);
  assert.equal(topLeft.x, 160);
  assert.equal(topLeft.y, 160);

  const bottomRight = clampRadialHubCenter(1275, 795, 148, 1280, 800, 12);
  assert.equal(bottomRight.x, 1120);
  assert.equal(bottomRight.y, 640);

  // 2. Deadzone check cancels / pins when within 26px of hub center
  const centerResult = resolveRadialSelection(510, 410, 500, 400, 7, 26);
  assert.equal(centerResult.inDeadzone, true);
  assert.equal(centerResult.index, -1);

  // 3. Directional angle mapping across 12 / 3 / 6 / 9 o'clock for 8 sectors
  assert.equal(resolveRadialSelection(500, 310, 500, 400, 8, 26).index, 0); // 12 o'clock
  assert.equal(resolveRadialSelection(590, 400, 500, 400, 8, 26).index, 2); // 3 o'clock
  assert.equal(resolveRadialSelection(500, 490, 500, 400, 8, 26).index, 4); // 6 o'clock
  assert.equal(resolveRadialSelection(410, 400, 500, 400, 8, 26).index, 6); // 9 o'clock

  // 4. SVG wedge path generation produces valid path commands
  const wedge = buildRadialWedgePath(160, 160, 40, 134, 0, 7);
  assert.ok(wedge.startsWith('M ') && wedge.endsWith(' Z'));

  // 5. Sector builders cover all camera modes, locomotion options, overlays, tools, and UI hub
  const camSectors = buildCameraRadialSectors('detail');
  assert.equal(camSectors.length, 8);
  assert.equal(camSectors.find((s) => s.active)?.id, 'cam:detail');

  const locoSectors = buildLocomotionRadialSectors('vector_flight');
  assert.equal(locoSectors.length, 5);
  assert.equal(locoSectors.find((s) => s.active)?.id, 'loco:vector_flight');

  const overlaySectors = buildOverlayRadialSectors('temperature');
  assert.equal(overlaySectors.length, 6);
  assert.equal(overlaySectors.find((s) => s.active)?.id, 'overlay:temperature');

  const toolSectors = buildToolsRadialSectors('magma');
  assert.equal(toolSectors.length, 8);
  assert.equal(toolSectors.find((s) => s.active)?.id, 'tool:magma');

  const hubSectors = buildUiHubRadialSectors({
    simPaused: false,
    isFullscreen: true,
    iconOnlyMode: false,
  });
  assert.equal(hubSectors.length, 9);
  assert.ok(hubSectors.some((s) => s.id === 'sub:render_style'));
  assert.ok(hubSectors.some((s) => s.id === 'action:native_context_once'));

  const renderStyleSectors = buildRenderStyleRadialSectors({
    terrainRenderMode: 'smooth',
    smoothMeshAlgorithm: 'surface_nets',
    blockyRenderAlgorithm: 'gpu_dda',
    fluidRenderStyle: 'ssfr',
  });
  assert.equal(renderStyleSectors.length, 8);
  assert.equal(
    renderStyleSectors.find((s) => s.id === 'terrain_algo:smooth_cycle')?.active,
    true,
  );
  assert.equal(renderStyleSectors.find((s) => s.id === 'fluid:ssfr')?.active, true);

  // 6. DOM target routing respects data-radial-group and exempts inputs/canvas
  const makeMockEl = (opts: {
    tagName?: string;
    group?: string | null;
    exemptSelectorMatch?: boolean;
  }) =>
    ({
      nodeType: 1,
      tagName: opts.tagName ?? 'BUTTON',
      isContentEditable: false,
      closest(selector: string) {
        if (selector === '[data-radial-group]' && opts.group) {
          return {
            getAttribute: (attr: string) => (attr === 'data-radial-group' ? opts.group : null),
          };
        }
        if (selector !== '[data-radial-group]' && opts.exemptSelectorMatch) {
          return {};
        }
        return null;
      },
    }) as unknown as EventTarget;

  assert.equal(resolveRadialGroupFromTarget(makeMockEl({ group: 'camera' })), 'camera');
  assert.equal(resolveRadialGroupFromTarget(makeMockEl({ group: 'render_style' })), 'render_style');
  assert.equal(resolveRadialGroupFromTarget(makeMockEl({ group: 'unknown' })), null);

  // Test data-testid prefix inference when data-radial-group is absent
  const makeTestIdEl = (testId: string) =>
    ({
      nodeType: 1,
      tagName: 'BUTTON',
      isContentEditable: false,
      parentElement: null,
      parentNode: null,
      getAttribute: (attr: string) => (attr === 'data-testid' ? testId : null),
      closest: () => null,
    }) as unknown as EventTarget;

  assert.equal(resolveRadialGroupFromTarget(makeTestIdEl('camera-mode-btn')), 'camera');
  assert.equal(resolveRadialGroupFromTarget(makeTestIdEl('spore-tool-water')), 'tools');
  assert.equal(resolveRadialGroupFromTarget(makeTestIdEl('mobile-overlay-cycle-btn')), 'overlay');
  assert.equal(resolveRadialGroupFromTarget(makeTestIdEl('mobile-locomotion-cycle-btn')), 'locomotion');
  assert.equal(resolveRadialGroupFromTarget(makeTestIdEl('hud-render-style-btn')), 'render_style');
  assert.equal(
    resolveRadialGroupFromTarget(makeTestIdEl('left-action-render-style-terrain')),
    'render_style',
  );

  assert.equal(isRadialLongPressExemptTarget(makeMockEl({ tagName: 'INPUT' })), true);
  assert.equal(
    isRadialLongPressExemptTarget(makeMockEl({ tagName: 'CANVAS', exemptSelectorMatch: true })),
    true,
  );
  assert.equal(
    isRadialLongPressExemptTarget(makeMockEl({ tagName: 'DIV', exemptSelectorMatch: true })),
    true,
  );
  assert.equal(
    isRadialLongPressExemptTarget(makeMockEl({ tagName: 'BUTTON', group: 'camera' })),
    false,
  );

  // 7. Viewport input blocking guards completely isolate UI/radial menus from 3D viewport
  assert.equal(shouldBlockViewportStartOrWheel(true, true), true);
  assert.equal(shouldBlockViewportStartOrWheel(false, false), true);
  assert.equal(shouldBlockViewportStartOrWheel(true, false), false);
  assert.equal(shouldBlockViewportMove(true, true, true), true);
  assert.equal(shouldBlockViewportMove(false, false, false), true);
  assert.equal(shouldBlockViewportMove(false, false, true), false);
  assert.equal(shouldBlockViewportMove(true, false, false), false);

  // 8. Fluid pull-out radial target eligibility (buttons allowed, sliders/inputs/canvas exempt, touch scroll safe)
  const makePullMock = (opts: {
    isButton?: boolean;
    disabled?: boolean;
    exempt?: boolean;
    inScrollHost?: boolean;
    inDragScrollHost?: boolean;
    explicitPull?: boolean;
  }) => {
    const btnObj = {
      hasAttribute: (k: string) => (k === 'disabled' ? Boolean(opts.disabled) : false),
      getAttribute: () => null,
      closest: (s: string) => (s === '[data-radial-pull="true"]' && opts.explicitPull ? btnObj : null),
    };
    return {
      nodeType: 1,
      tagName: opts.isButton ? 'BUTTON' : 'DIV',
      isContentEditable: false,
      closest(selector: string) {
        if (selector.includes('[data-radial-ignore="true"]') && opts.exempt) return {};
        if (selector === '[data-radial-pull="true"]' && opts.explicitPull) return {};
        if (selector.includes('[data-drag-scroll="true"]') && opts.inDragScrollHost) return {};
        if (selector.includes('button') && opts.isButton) return btnObj;
        if (selector.includes('.overflow-y-auto') && opts.inScrollHost) return {};
        return null;
      },
    } as unknown as EventTarget;
  };

  assert.equal(canFluidPullRadialFromTarget(makePullMock({ isButton: true }), 'mouse'), true);
  assert.equal(canFluidPullRadialFromTarget(makePullMock({ isButton: true, disabled: true }), 'mouse'), false);
  assert.equal(canFluidPullRadialFromTarget(makePullMock({ isButton: true, exempt: true }), 'mouse'), false);
  assert.equal(canFluidPullRadialFromTarget(makePullMock({ isButton: false }), 'mouse'), false);
  assert.equal(canFluidPullRadialFromTarget(makePullMock({ isButton: true, inScrollHost: true }), 'mouse'), true);
  assert.equal(canFluidPullRadialFromTarget(makePullMock({ isButton: true, inScrollHost: true }), 'touch'), false);
  assert.equal(
    canFluidPullRadialFromTarget(
      makePullMock({ isButton: true, inScrollHost: true, explicitPull: true }),
      'touch',
    ),
    true,
  );
  assert.equal(
    canFluidPullRadialFromTarget(
      makePullMock({ isButton: true, inDragScrollHost: true }),
      'mouse',
    ),
    false,
  );
  assert.equal(
    canFluidPullRadialFromTarget(
      makePullMock({ isButton: true, inDragScrollHost: true }),
      'touch',
    ),
    false,
  );
  assert.equal(
    canFluidPullRadialFromTarget(
      makePullMock({ isButton: true, inDragScrollHost: true, explicitPull: true }),
      'mouse',
    ),
    true,
  );

  // 9. Primary UI pointerdown always arms radial gesture unless canvas tool is actively held
  assert.equal(
    shouldAllowUiRadialGestureStart({
      nativeContextArmed: false,
      activeCanvasToolPointers: 0,
      domToolActive: false,
      button: 0,
      pointerType: 'mouse',
      isPrimary: true,
      insideFloatingMenu: false,
      exemptTarget: false,
      onCanvas: false,
    }),
    true,
  );
  assert.equal(
    shouldAllowUiRadialGestureStart({
      nativeContextArmed: false,
      activeCanvasToolPointers: 1,
      domToolActive: false,
      button: 0,
      pointerType: 'touch',
      isPrimary: true,
      insideFloatingMenu: false,
      exemptTarget: false,
      onCanvas: false,
    }),
    false,
  );
  assert.equal(
    shouldAllowUiRadialGestureStart({
      nativeContextArmed: false,
      activeCanvasToolPointers: 0,
      domToolActive: false,
      button: 0,
      pointerType: 'mouse',
      isPrimary: true,
      insideFloatingMenu: false,
      exemptTarget: false,
      onCanvas: true,
    }),
    false,
  );
});

test('Touch widgets adapt joystick style per camera mode, compute tap+drag slider deltas, and block context menus', () => {
  // 1. Every camera mode yields a distinct joystick style profile & guide pattern
  const camModes = [
    'explorer',
    'firstPerson',
    'orbit',
    'detail',
    'fps',
    'landing',
    'perspective',
  ] as const;
  const variants = new Set(
    camModes.map((m) => resolveJoystickStyleProfile(m, 'walk_jetpack').variant),
  );
  assert.equal(variants.size, camModes.length);
  assert.equal(resolveJoystickStyleProfile('orbit', 'walk_jetpack').guidePattern, 'meridian');
  assert.equal(resolveJoystickStyleProfile('detail', 'walk_jetpack').guidePattern, 'micro_grid');
  assert.equal(resolveJoystickStyleProfile('fps', 'vector_flight').guidePattern, 'thruster');
  assert.equal(resolveJoystickStyleProfile('explorer', 'xyz_ortho').shortTag, '正交探索');

  // 2. Hybrid tap+drag axis slider mapping respects deadzone and [-1, 1] clamp
  assert.equal(computeTapDragAxisValue(1.5, 40, 3), 0);
  assert.equal(computeTapDragAxisValue(0, 40, 3), 0);
  assert.ok(computeTapDragAxisValue(21.5, 40, 3) > 0.45 && computeTapDragAxisValue(21.5, 40, 3) < 0.55);
  assert.equal(computeTapDragAxisValue(80, 40, 3), 1);
  assert.equal(computeTapDragAxisValue(-80, 40, 3), -1);

  // 3. Zoom slider drag maps right -> zoom in (negative) and left -> zoom out (positive)
  assert.ok(computeZoomSliderDelta(20, 0.14) < 0);
  assert.ok(computeZoomSliderDelta(-20, 0.14) > 0);
  assert.equal(computeZoomSliderDelta(0, 0.14), 0);

  // 4. Touch widget context menu guard blocks any element marked data-no-context-menu or inside touch overlay
  const blockedBtn = {
    nodeType: 1,
    closest: (s: string) => (s.includes('[data-no-context-menu="true"]') ? {} : null),
  } as unknown as EventTarget;
  const normalBtn = {
    nodeType: 1,
    closest: () => null,
  } as unknown as EventTarget;

  assert.equal(isNoContextMenuTarget(blockedBtn), true);
  assert.equal(isNoContextMenuTarget(normalBtn), false);
});

test('Detail camera zoom stays strictly locked on target without drift, and joystick sensitivity scales pan speed & prefs', () => {
  // 1. Zooming in reduces scalar view distance strictly monotonically without mutating any target position
  const d0 = 4.0;
  const d1 = computeDetailZoomViewDist(d0, -2.2, 13.0, 0.02);
  const d2 = computeDetailZoomViewDist(d1, -2.2, 13.0, 0.02);
  const dOut = computeDetailZoomViewDist(d2, 2.2, 13.0, 0.02);
  assert.ok(d1 < d0 && d2 < d1, 'Negative zoom delta must strictly zoom in');
  assert.ok(Math.abs(dOut - d1) < 1e-6, 'Symmetric zoom-out returns cleanly to prior distance');

  // Clamps cleanly at micro voxel floor and macro ceiling
  const dFloor = computeDetailZoomViewDist(0.001, -200, 13.0, 0.02);
  assert.equal(dFloor, 0.02 * 0.45);
  const dCeil = computeDetailZoomViewDist(20, 200, 13.0, 0.02);
  assert.equal(dCeil, 13.0 * 6.0);

  // 2. Detail joystick sensitivity clamping & pan speed scaling
  assert.equal(clampDetailJoystickSensitivity(undefined), 1.0);
  assert.equal(clampDetailJoystickSensitivity(Number.NaN), 1.0);
  assert.equal(clampDetailJoystickSensitivity(0.001), 0.05);
  assert.equal(clampDetailJoystickSensitivity(9.5), 3.0);

  const slowPan = computeDetailPanSpeed(2.0, 0.02, 0.1);
  const stdPan = computeDetailPanSpeed(2.0, 0.02, 1.0);
  const fastPan = computeDetailPanSpeed(2.0, 0.02, 2.5);
  assert.ok(Math.abs(stdPan / slowPan - 10) < 1e-6);
  assert.ok(Math.abs(fastPan / stdPan - 2.5) < 1e-6);

  // 3. Sensitivity slider logarithmic track mapping & fine step increments
  assert.equal(normToSensitivity(0), 0.05);
  assert.equal(normToSensitivity(1), 3.0);
  const roundTrip = normToSensitivity(sensitivityToNorm(0.25));
  assert.ok(Math.abs(roundTrip - 0.25) <= 0.01);

  assert.equal(stepDetailSensitivity(0.25, -1), 0.2);
  assert.equal(stepDetailSensitivity(0.25, 1), 0.3);
  assert.equal(stepDetailSensitivity(1.0, -1), 0.9);
  assert.equal(stepDetailSensitivity(1.0, 1), 1.1);
  assert.equal(stepDetailSensitivity(0.05, -1), 0.05);
  assert.equal(stepDetailSensitivity(3.0, 1), 3.0);

  // 4. Persists detailJoystickSensitivity cleanly via saveStoredPrefs/loadStoredPrefs
  const g = globalThis as { localStorage?: Storage };
  const hadStorage = Boolean(g.localStorage);
  const store = new Map<string, string>();
  if (!hadStorage) {
    g.localStorage = {
      get length() {
        return store.size;
      },
      clear() {
        store.clear();
      },
      getItem(k: string) {
        return store.get(k) ?? null;
      },
      key(i: number) {
        return Array.from(store.keys())[i] ?? null;
      },
      removeItem(k: string) {
        store.delete(k);
      },
      setItem(k: string, v: string) {
        store.set(k, v);
      },
    };
  }
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      detailJoystickSensitivity: 0.35,
    });
    const loaded = loadStoredPrefs();
    assert.equal(loaded.detailJoystickSensitivity, 0.35);
  } finally {
    if (!hadStorage) {
      delete g.localStorage;
    }
  }
});

test('Resizable left toolbar uses compact defaults, packs more fixed-size buttons on widen instead of stretching, and persists width', () => {
  // 1. Default desktop palette width is ultra-compact (104px -> 3 columns of 28px buttons)
  assert.equal(LEFT_PALETTE_DEFAULT_W, 104);
  assert.equal(clampLeftPaletteWidth(undefined, 1920), 104);
  assert.equal(clampLeftPaletteWidth(12, 1920), LEFT_PALETTE_MIN_W);
  assert.equal(clampLeftPaletteWidth(999, 1920), 360);

  // 2. Fixed-cell column solver increases button count per row monotonically without stretching buttons
  assert.equal(computeCompactAutoCols(LEFT_PALETTE_MIN_W, 28, 3, 6), 1);
  assert.equal(computeCompactAutoCols(LEFT_PALETTE_DEFAULT_W, 28, 3, 6), 3);
  assert.equal(computeCompactAutoCols(140, 28, 3, 6), 4);
  assert.equal(computeCompactAutoCols(206, 28, 3, 6), 6);
  assert.equal(computeCompactAutoCols(300, 28, 3, 6), 9);

  // 3. Mobile landscape deck defaults compact even on ultra-wide screens, while user drag can expand/shrink safely
  assert.ok(clampMobileLeftPaneWidth(undefined, 1440) <= MOBILE_LEFT_PANE_DEFAULT_MAX_W);
  assert.equal(clampMobileLeftPaneWidth(80, 1024), 148);
  assert.equal(clampMobileLeftPaneWidth(460, 1024), 460);
  assert.equal(clampMobileLeftPaneWidth(800, 1024), 520);

  // 4. Persists dragged left toolbar widths cleanly in StoredUserPrefs
  const g = globalThis as { localStorage?: Storage };
  const hadStorage = Boolean(g.localStorage);
  const store = new Map<string, string>();
  if (!hadStorage) {
    g.localStorage = {
      get length() {
        return store.size;
      },
      clear() {
        store.clear();
      },
      getItem(k: string) {
        return store.get(k) ?? null;
      },
      key(i: number) {
        return Array.from(store.keys())[i] ?? null;
      },
      removeItem(k: string) {
        store.delete(k);
      },
      setItem(k: string, v: string) {
        store.set(k, v);
      },
    };
  }
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      leftPaletteWidthPx: 168,
      mobileLeftPaneWidthPx: 292,
    });
    const loaded = loadStoredPrefs();
    assert.equal(loaded.leftPaletteWidthPx, 168);
    assert.equal(loaded.mobileLeftPaneWidthPx, 292);
  } finally {
    if (!hadStorage) {
      delete g.localStorage;
    }
  }
});

test('Main title launcher defers 3D initialization cleanly and exposes focused primary tiles with secondary navigation', () => {
  // 1. Zero 3D rendering when arriving at title screen without explicit launch or autostart
  assert.equal(shouldBootTitle3DEngine('title', false, false), false);

  // 2. Boots 3D only when launching a planet/save, returning to play, or via direct URL autostart/slot launch
  assert.equal(shouldBootTitle3DEngine('title', true, false), true);
  assert.equal(shouldBootTitle3DEngine('title', false, true), true);
  assert.equal(shouldBootTitle3DEngine('playing', false, false), true);
  assert.equal(shouldBootTitle3DEngine('paused', false, false), true);

  // 3. Curated main-screen tiles avoid widget clutter and route Worlds/Saves, Settings, Browser Adapt, Help, and Fullscreen
  assert.equal(MAIN_LAUNCHER_TILE_SPECS.length, 5);
  assert.deepEqual(
    MAIN_LAUNCHER_TILE_SPECS.map((t) => t.id),
    ['worlds', 'settings', 'browser', 'help', 'fullscreen'],
  );
  assert.equal(MAIN_LAUNCHER_TILE_SPECS[0].submenu, 'worlds');
  assert.equal(MAIN_LAUNCHER_TILE_SPECS[1].submenu, 'settings');
  assert.equal(MAIN_LAUNCHER_TILE_SPECS[2].submenu, 'browser');
  assert.equal(MAIN_LAUNCHER_TILE_SPECS[3].submenu, 'help');
  assert.equal(MAIN_LAUNCHER_TILE_SPECS[4].submenu, undefined);

  // 4. Start menu color-block tiles give each module a distinct color identity
  assert.equal(START_COLOR_BLOCK_THEMES.length, 10);
  const accentSet = new Set(START_COLOR_BLOCK_THEMES.map((t) => t.accentHex));
  const surfaceSet = new Set(START_COLOR_BLOCK_THEMES.map((t) => t.surfaceClass));
  assert.equal(accentSet.size, START_COLOR_BLOCK_THEMES.length);
  assert.equal(surfaceSet.size, START_COLOR_BLOCK_THEMES.length);

  // 5. Start menu minimalist vs dense mode defaults cleanly and persists across reloads
  const g = globalThis as { localStorage?: Storage };
  const prevStorage = g.localStorage;
  const mem = new Map<string, string>();
  g.localStorage = {
    get length() {
      return mem.size;
    },
    clear: () => mem.clear(),
    getItem: (k: string) => mem.get(k) ?? null,
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    removeItem: (k: string) => {
      mem.delete(k);
    },
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };
  try {
    assert.equal(DEFAULT_TITLE_DENSITY_MODE, 'chronometer_wide');
    assert.equal(loadTitleDensityMode(), 'chronometer_wide');
    saveTitleDensityMode('dense');
    assert.equal(loadTitleDensityMode(), 'dense');
    saveTitleDensityMode('minimal');
    assert.equal(loadTitleDensityMode(), 'minimal');
  } finally {
    if (prevStorage) {
      g.localStorage = prevStorage;
    } else {
      delete g.localStorage;
    }
  }
});

test('Context menu swipe blocking, special vs general button/blank trigger thresholds, and settings persistence work coherently', () => {
  const makeTarget = (opts: { group?: string | null; testId?: string | null }) =>
    ({
      nodeType: 1,
      tagName: 'BUTTON',
      isContentEditable: false,
      parentElement: null,
      parentNode: null,
      getAttribute: (k: string) =>
        k === 'data-testid' ? (opts.testId ?? null) : k === 'data-radial-group' ? (opts.group ?? null) : null,
      closest: (selector: string) =>
        selector === '[data-radial-group]' && opts.group
          ? { getAttribute: (k: string) => (k === 'data-radial-group' ? opts.group : null) }
          : null,
    }) as unknown as EventTarget;

  // 1. Special multi-function module buttons are separated cleanly from ordinary buttons & blank surfaces
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ group: 'camera' })), true);
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ testId: 'camera-mode-btn' })), true);
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ group: 'locomotion' })), true);
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ group: 'overlay' })), true);
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ group: 'tools' })), true);
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ group: 'ui_hub' })), false);
  assert.equal(isSpecialContextTriggerTarget(makeTarget({ testId: 'title-settings-btn' })), false);
  assert.equal(isSpecialContextTriggerTarget(null), false);

  // 2. Non-special buttons and blank interfaces use strictly lengthened long-press & right-click thresholds
  const cfg = resolveBrowserAdaptConfig(undefined);
  const specialTiming = resolveContextMenuTriggerTiming({
    isSpecialTarget: true,
    adaptConfig: cfg,
  });
  const generalTiming = resolveContextMenuTriggerTiming({
    isSpecialTarget: false,
    adaptConfig: cfg,
  });
  assert.equal(specialTiming.rightClickHoldMs, 0);
  assert.ok(generalTiming.rightClickHoldMs > 0);
  assert.ok(
    generalTiming.longPressMs >= specialTiming.longPressMs * 2,
    `Expected lengthened non-special long-press (${generalTiming.longPressMs}ms) vs special (${specialTiming.longPressMs}ms)`,
  );

  // 3. Suspected swipe / drag / post-scroll cooldown directly blocks context menu triggers
  assert.equal(
    shouldSuppressContextMenuForSwipe({
      blockOnSwipe: true,
      movedDistancePx: 14,
      swipeGuardDistancePx: cfg.swipeGuardDistancePx,
      onCanvas: false,
      nowMs: 2000,
      lastSwipeOrScrollAtMs: 0,
    }),
    true,
  );
  assert.equal(
    shouldSuppressContextMenuForSwipe({
      blockOnSwipe: true,
      movedDistancePx: 2,
      swipeGuardDistancePx: cfg.swipeGuardDistancePx,
      onCanvas: false,
      nowMs: 2200,
      lastSwipeOrScrollAtMs: 1950,
    }),
    true,
  );
  assert.equal(
    shouldSuppressContextMenuForSwipe({
      blockOnSwipe: true,
      movedDistancePx: 2,
      swipeGuardDistancePx: cfg.swipeGuardDistancePx,
      onCanvas: false,
      nowMs: 3000,
      lastSwipeOrScrollAtMs: 1950,
    }),
    false,
  );
  // Even when UI swipe blocking is disabled, canvas orbit drag stays protected
  assert.equal(
    shouldSuppressContextMenuForSwipe({
      blockOnSwipe: false,
      movedDistancePx: 8,
      swipeGuardDistancePx: 10,
      onCanvas: true,
      nowMs: 3000,
      lastSwipeOrScrollAtMs: 0,
    }),
    true,
  );

  // 4. Right-click gating: special buttons open immediately; general/blank surfaces require full hold threshold
  assert.equal(
    shouldAllowRightClickContextTrigger({
      isSpecialTarget: true,
      requiredHoldMs: specialTiming.rightClickHoldMs,
      heldDurationMs: 40,
      buttonStillDown: false,
      holdConfirmed: true,
    }),
    'open_now',
  );
  assert.equal(
    shouldAllowRightClickContextTrigger({
      isSpecialTarget: false,
      requiredHoldMs: generalTiming.rightClickHoldMs,
      heldDurationMs: 120,
      buttonStillDown: false,
      holdConfirmed: false,
    }),
    'suppress',
  );
  assert.equal(
    shouldAllowRightClickContextTrigger({
      isSpecialTarget: false,
      requiredHoldMs: generalTiming.rightClickHoldMs,
      heldDurationMs: generalTiming.rightClickHoldMs + 25,
      buttonStillDown: false,
      holdConfirmed: true,
    }),
    'open_now',
  );
  // macOS-style mousedown contextmenu defers cleanly until hold threshold expires while held
  assert.equal(
    shouldAllowRightClickContextTrigger({
      isSpecialTarget: false,
      requiredHoldMs: generalTiming.rightClickHoldMs,
      heldDurationMs: 5,
      buttonStillDown: true,
      holdConfirmed: false,
    }),
    'defer_until_hold',
  );
  // Explicit keyboard context menu shortcut remains immediately available
  assert.equal(
    shouldAllowRightClickContextTrigger({
      isSpecialTarget: false,
      requiredHoldMs: generalTiming.rightClickHoldMs,
      heldDurationMs: 0,
      buttonStillDown: false,
      holdConfirmed: false,
      fromKeyboardShortcut: true,
    }),
    'open_now',
  );

  // 5. Bounds clamping & localStorage persistence preserve user-tuned trigger settings
  const resolvedCustom = resolveBrowserAdaptConfig({
    blockContextMenuOnSwipe: false,
    swipeGuardDistancePx: 18,
    specialButtonTriggerMs: 400,
    generalContextTriggerMs: 410,
    generalRightClickHoldMs: 520,
  });
  assert.equal(resolvedCustom.blockContextMenuOnSwipe, false);
  assert.equal(resolvedCustom.swipeGuardDistancePx, 18);
  assert.equal(resolvedCustom.specialButtonTriggerMs, 400);
  assert.ok(resolvedCustom.generalContextTriggerMs >= 480);
  assert.equal(resolvedCustom.generalRightClickHoldMs, 520);
});

test('WebGpuFvmComputeSolver compute passes stay within 8-storage-buffer baseline and fall back to CPU on dispatch fault', () => {
  for (const [passName, count] of Object.entries(FVM_COMPUTE_PASS_STORAGE_COUNTS)) {
    assert.ok(
      count <= 8,
      `FVM compute pass ${passName} binds ${count} storage buffers, exceeding WebGPU baseline limit of 8`,
    );
  }
  assert.ok(
    FVM_FRAGMENT_STORAGE_BUFFER_COUNT <= 8,
    `FVM fragment sampler binds ${FVM_FRAGMENT_STORAGE_BUFFER_COUNT} storage buffers (> 8)`,
  );

  const hyper = createOpenAutocatalyticHypergraph();
  const solver = new WebGpuFvmComputeSolver(FVM_RESOLUTION_PRESETS[24], 8, 6, hyper, 24);
  const instanceCounts = solver.getComputePassStorageBufferCounts();
  assert.deepEqual(instanceCounts, FVM_COMPUTE_PASS_STORAGE_COUNTS);
  for (const [passName, count] of Object.entries(instanceCounts)) {
    assert.ok(count <= 8, `Instance pass ${passName} exceeds 8 storage bindings (${count})`);
  }
  assert.equal(solver.gpuHealthy, true);

  let computeCalls = 0;
  const throwingRenderer = {
    compute() {
      computeCalls++;
      throw new Error('Simulated WebGPU ComputePipeline validation error');
    },
    async getArrayBufferAsync(attr: { array: ArrayBufferView }) {
      return attr.array.buffer;
    },
  } as unknown as Parameters<WebGpuFvmComputeSolver['dispatchStep']>[0];

  const stepParams = {
    dtSec: 0.02,
    boundaryMode: 'open' as const,
    feedRatePerSec: 0.3,
    exhaustRatePerSec: 0.2,
    feedConcentrationMolM3: 2.0,
    ambientTempK: 300,
  };
  for (let i = 0; i < solver.errorFaultThreshold - 1; i++) {
    solver.dispatchStep(throwingRenderer, stepParams);
    assert.equal(solver.gpuHealthy, true, 'Transient FVM errors (< threshold) must preserve gpuHealthy');
  }
  solver.dispatchStep(throwingRenderer, stepParams);
  assert.equal(solver.gpuHealthy, false, 'Repeated FVM compute dispatch faults must mark gpuHealthy = false');
  const prevCalls = computeCalls;
  solver.dispatchStep(throwingRenderer, stepParams);
  assert.equal(computeCalls, prevCalls, 'Faulted FVM solver must not dispatch again');
  solver.resetFault();
  assert.equal(solver.gpuHealthy, true, 'resetFault() must restore FVM gpuHealthy');

  // Verify MetabolismSimRunner tolerates transient faults and automatically falls back to CPU after errorFaultThreshold
  const runner = new MetabolismSimRunner('open_autocatalytic');
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 8, voxelRadius: 12 });
  runner.bindToPlanet(planet);
  runner.configureComputeBackend(true, 24, 'webgpu', throwingRenderer);
  // seed + 1 immediate step = 2 errors (< 5 threshold), stays on webgpu until threshold reached
  let tel = runner.stepOnce(0.02);
  for (let i = 0; i < 4 && runner.computeBackend === 'webgpu'; i++) {
    tel = runner.stepOnce(0.02);
  }
  assert.equal(runner.computeBackend, 'cpu', 'Repeated compute failures must revert runner backend to CPU');
  assert.equal(runner.gpuSolver, null);
  assert.ok(tel.activeCellCount > 0, 'CPU fallback stepOnce must continue advancing simulation');
});

test('RenderStyle controls: terrain isosurface algorithms, fluid surface modes, and preference persistence round-trip', () => {
  // 1. Defaults, cyclers & clamping
  assert.equal(DEFAULT_SMOOTH_MESH_ALGORITHM, 'marching_cubes');
  assert.equal(DEFAULT_BLOCKY_RENDER_ALGORITHM, 'triangles');
  assert.equal(DEFAULT_FLUID_RENDER_STYLE, 'hybrid_surface');

  assert.equal(resolveSmoothMeshAlgorithm('unknown'), 'marching_cubes');
  assert.equal(resolveSmoothMeshAlgorithm('surface_nets'), 'surface_nets');
  assert.equal(resolveBlockyRenderAlgorithm('gpu_dda'), 'gpu_dda');
  assert.equal(resolveFluidRenderStyle('metaball'), 'metaball');
  assert.equal(resolveFluidRenderStyle('invalid'), 'hybrid_surface');

  assert.equal(clampFluidSmoothScale(0.1), 0.5);
  assert.equal(clampFluidSmoothScale(3.5), 2.0);
  assert.equal(clampFluidSmoothScale(1.35), 1.35);

  assert.equal(getNextSmoothMeshAlgorithm('marching_cubes'), 'surface_nets');
  assert.equal(getNextSmoothMeshAlgorithm('surface_nets'), 'marching_tetrahedra');
  assert.equal(getNextSmoothMeshAlgorithm('marching_tetrahedra'), 'marching_cubes');

  assert.equal(getNextBlockyRenderAlgorithm('triangles'), 'gpu_instanced');
  assert.equal(getNextBlockyRenderAlgorithm('gpu_instanced'), 'gpu_dda');
  assert.equal(getNextBlockyRenderAlgorithm('gpu_dda'), 'triangles');

  assert.equal(getNextFluidRenderStyle('hybrid_surface'), 'eulerian_mesh');
  assert.equal(getNextFluidRenderStyle('polyhedra'), 'hybrid_surface');

  const summary = formatRenderStyleSummary({
    terrainRenderMode: 'blocky',
    blockyRenderAlgorithm: 'gpu_dda',
    fluidRenderStyle: 'ssfr',
  });
  assert.ok(summary.includes('DDA') && summary.includes('SSFR'));

  // 2. Smooth terrain chunk extraction works for Marching Cubes, Surface Nets, and Marching Tetrahedra
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: 13, voxelRadius: 18 });
  const surfaceChunkCount = planet.chunksPerAxis;
  let surfaceChunk: [number, number, number] | null = null;
  for (let cz = 0; cz < surfaceChunkCount && !surfaceChunk; cz++) {
    for (let cy = 0; cy < surfaceChunkCount && !surfaceChunk; cy++) {
      for (let cx = 0; cx < surfaceChunkCount && !surfaceChunk; cx++) {
        const probe = planet.extractChunkMesh(cx, cy, cz, 0, 'marching_cubes');
        if (probe.vertexCount > 60) {
          surfaceChunk = [cx, cy, cz];
        }
      }
    }
  }
  assert.ok(surfaceChunk, 'Must locate at least one non-empty surface chunk');
  const [scx, scy, scz] = surfaceChunk!;
  const mcMesh = planet.extractChunkMesh(scx, scy, scz, 0, 'marching_cubes');
  const snMesh = planet.extractChunkMesh(scx, scy, scz, 0, 'surface_nets');
  const mtMesh = planet.extractChunkMesh(scx, scy, scz, 0, 'marching_tetrahedra');

  assert.ok(mcMesh.vertexCount > 0 && mcMesh.vertexCount % 3 === 0);
  assert.ok(snMesh.vertexCount > 0 && snMesh.vertexCount % 3 === 0);
  assert.ok(mtMesh.vertexCount > 0 && mtMesh.vertexCount % 3 === 0);
  assert.ok(
    snMesh.vertexCount <= mcMesh.vertexCount,
    `Surface Nets (${snMesh.vertexCount}) should stay compact relative to MC (${mcMesh.vertexCount})`,
  );

  // 3. Fluid surface extraction supports hybrid_surface, eulerian_mesh, and metaball vertex coloring
  const fluid = new FluidSim();
  const northSurfY = planet.findSurfaceRadiusAlongRay(0, 1, 0);
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    const x = Math.cos(a) * 1.4;
    const z = Math.sin(a) * 1.4;
    const y = Math.max(planet.baseRadius + 0.6, northSurfY + 0.22);
    fluid.spawnMultiphaseParticle(x, y, z, 0, 0, 0, FluidPhase.Water, 290);
    if (i % 3 === 0) {
      fluid.spawnMultiphaseParticle(x + 0.2, y + 0.1, z, 0, 0, 0, FluidPhase.Magma, 1450);
    }
  }

  const hybridSurface = fluid.extractWaterSurface(planet, false, {
    mode: 'hybrid_surface',
    smoothAlgo: 'marching_cubes',
    smoothScale: 1.0,
  });
  const eulerianSurface = fluid.extractWaterSurface(planet, false, {
    mode: 'eulerian_mesh',
    smoothAlgo: 'surface_nets',
    smoothScale: 1.25,
  });
  const metaballSurface = fluid.extractWaterSurface(planet, false, {
    mode: 'metaball',
    smoothAlgo: 'marching_tetrahedra',
    smoothScale: 1.4,
  });

  assert.ok(hybridSurface.vertexCount > 0 && hybridSurface.vertexCount % 3 === 0);
  assert.ok(eulerianSurface.vertexCount > 0 && eulerianSurface.vertexCount % 3 === 0);
  assert.ok(metaballSurface.vertexCount > 0 && metaballSurface.vertexCount % 3 === 0);
  assert.ok(
    metaballSurface.colors && metaballSurface.colors.length === metaballSurface.vertexCount * 3,
    'Metaball liquid mesh must output per-vertex thermal phase colors',
  );

  // 4. Stored preferences preserve explicit terrain/fluid render style settings
  const mockStore = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      terrainRenderMode: 'blocky',
      smoothMeshAlgorithm: 'surface_nets',
      blockyRenderAlgorithm: 'gpu_dda',
      fluidRenderStyle: 'metaball',
      fluidSmoothScale: 1.45,
    });
    const loaded = loadStoredPrefs();
    assert.equal(loaded.terrainRenderMode, 'blocky');
    assert.equal(loaded.smoothMeshAlgorithm, 'surface_nets');
    assert.equal(loaded.blockyRenderAlgorithm, 'gpu_dda');
    assert.equal(loaded.fluidRenderStyle, 'metaball');
    assert.equal(loaded.fluidSmoothScale, 1.45);
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
});

test('StudioPro Hybrid Office+CAD Workspace: 3-mode layout transitions, 6 multi-discipline presets, manual quick favorites & persistence', () => {
  // 1. All 4 UI layout modes preserve cycle & labels cleanly
  assert.equal(UI_LAYOUT_MODE_META.length, 4);
  assert.equal(NEXT_UI_LAYOUT_MODE.observatory, 'workstation');
  assert.equal(NEXT_UI_LAYOUT_MODE.workstation, 'spore');
  assert.equal(NEXT_UI_LAYOUT_MODE.spore, 'studio_pro');
  assert.equal(NEXT_UI_LAYOUT_MODE.studio_pro, 'observatory');
  assert.ok(getUiLayoutLabel('studio_pro').includes('融合工坊'));

  // 2. All 7 workspace discipline presets (游戏, 建模, 渲染, 视频, 地质, 代谢, 宇宙) resolve cleanly
  const expectedPresets = ['game', 'modeling', 'rendering', 'video', 'geology', 'metabolism', 'cosmos'] as const;
  assert.deepEqual(
    STUDIO_WORKSPACE_PRESETS.map((p) => p.id),
    [...expectedPresets],
  );
  assert.equal(resolveStudioWorkspacePreset('rendering').defaultPropertyTab, 'render_style');
  assert.equal(resolveStudioWorkspacePreset('geology').defaultPropertyTab, 'survey');
  assert.equal(resolveStudioWorkspacePreset('cosmos').defaultPropertyTab, 'gravity');
  assert.equal(resolveStudioWorkspacePreset('cosmos').recommendedToolId, 'manipulateBody');
  assert.equal(resolveStudioWorkspacePreset('cosmos').recommendedCamera, 'orbit');
  assert.equal(resolveStudioWorkspacePreset('unknown').id, 'modeling');

  // 3. Search catalog across categories & user custom tools
  assert.ok(STUDIO_COMMAND_CATALOG.length >= 35);
  const fluidHits = searchStudioCommands('SSFR', 'render');
  assert.ok(fluidHits.some((c) => c.id === 'render:fluid_ssfr'));
  const customHits = searchStudioCommands('冰霜', 'all', [{ id: 'frost_ray', name: '冰霜射线' }]);
  assert.equal(customHits.length, 1);
  assert.equal(customHits[0].id, 'custom_tool:frost_ray');
  assert.equal(getStudioCommandMeta('custom_tool:frost_ray', { frost_ray: '冰霜射线' })?.shortLabel, '冰霜射线');

  // 4. Manual add / remove / toggle / reorder Quick Favorites & QAT
  let favs = [...DEFAULT_QUICK_FAVORITE_IDS];
  favs = addQuickFavoriteId(favs, 'geo:drill_borehole');
  assert.ok(favs.includes('geo:drill_borehole'));
  assert.equal(addQuickFavoriteId(favs, 'geo:drill_borehole').length, favs.length);
  favs = moveQuickFavoriteId(favs, 'geo:drill_borehole', -1);
  assert.equal(favs[favs.length - 2], 'geo:drill_borehole');
  favs = toggleQuickFavoriteId(favs, 'geo:drill_borehole');
  assert.ok(!favs.includes('geo:drill_borehole'));
  favs = removeQuickFavoriteId(favs, 'tool:carve');
  assert.ok(!favs.includes('tool:carve'));

  // 5. Persistence round-trip for studio_pro + StudioPro prefs + custom layouts
  const mockStore = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    saveStoredPrefs({ autoSaveEnabled: true, uiLayoutMode: 'studio_pro' });
    assert.equal(loadStoredPrefs().uiLayoutMode, 'studio_pro');

    const prefs = createDefaultStudioProPrefs();
    prefs.workspacePreset = 'geology';
    prefs.ribbonOpen = false;
    prefs.quickFavoriteIds = [...DEFAULT_QUICK_FAVORITE_IDS, 'geo:drill_borehole'];
    prefs.qatIds = [...DEFAULT_QAT_IDS, 'render:fluid_ssfr'];
    prefs.customWorkspaces = [
      {
        id: 'ws_1',
        name: '野外钻探',
        basePreset: 'geology',
        propertyTab: 'survey',
        ribbonOpen: false,
        leftRailOpen: true,
        outlinerOpen: true,
        propertiesOpen: true,
        timelineOpen: true,
        quickBarOpen: true,
      },
    ];
    saveStudioProPrefs(prefs);
    const loadedStudio = loadStudioProPrefs();
    assert.equal(loadedStudio.workspacePreset, 'geology');
    assert.equal(loadedStudio.ribbonOpen, false);
    assert.ok(loadedStudio.quickFavoriteIds.includes('geo:drill_borehole'));
    assert.ok(loadedStudio.qatIds.includes('render:fluid_ssfr'));
    assert.equal(loadedStudio.customWorkspaces.length, 1);
    assert.equal(loadedStudio.customWorkspaces[0].name, '野外钻探');
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
});

test('Viewport frame sizing, render resolution DPR scaling, and algorithm tuning parameters (DDA/SN/SSFR)', () => {
  // 1. Resolution & algorithm parameter clamping + DPR calculation
  assert.equal(clampRenderResolutionScale(0.1), 0.1);
  assert.equal(clampRenderResolutionScale(1e-5), 1e-5);
  assert.equal(clampRenderResolutionScale(1e-9), MIN_RENDER_RESOLUTION_SCALE);
  assert.equal(clampRenderResolutionScale(3.2), 2.0);
  assert.equal(clampDdaMaxSteps(4), 16);
  assert.equal(clampDdaMaxSteps(512), 256);
  assert.equal(clampDdaDensityThreshold(-0.9), -0.25);
  assert.equal(clampDdaDensityThreshold(0.125), 0.125);
  assert.equal(clampVoxelEdgeWidth(0.5), 0.18);
  assert.equal(clampSurfaceNetsRelaxation(0.9), 0.5);
  assert.equal(clampIsoSurfaceLevel(0.1), 0.1);
  assert.equal(clampSsfrBlurRadius(12), 8);
  assert.equal(clampMetaballIsoLevel(-0.5), -0.18);

  const dpr2x = computeEffectiveDprWithScale({
    rawDevicePixelRatio: 2,
    isMobile: false,
    isSoftware: false,
    adaptiveScale: 1,
    adaptiveEnabled: true,
    resolutionScale: 0.5,
  });
  assert.equal(dpr2x, 1.0);

  const dprSuper = computeEffectiveDprWithScale({
    rawDevicePixelRatio: 1,
    isMobile: false,
    isSoftware: false,
    adaptiveScale: 0.7,
    adaptiveEnabled: false,
    resolutionScale: 1.5,
  });
  assert.equal(dprSuper, 1.5);

  // 2. 3D DDA respects maxSteps & densityThreshold
  const axisSize = 8;
  const voxelSize = 1;
  const worldHalf = 4;
  const density = new Float32Array(axisSize * axisSize * axisSize);
  // Fill only far slice ix=6 with marginal density 0.12
  for (let iz = 0; iz < axisSize; iz++) {
    for (let iy = 0; iy < axisSize; iy++) {
      density[iz * axisSize * axisSize + iy * axisSize + 6] = 0.12;
    }
  }
  const hitDefault = raymarchVoxelGridDda({
    axisSize,
    worldHalf,
    voxelSize,
    density,
    origin: [-8, 0, 0],
    dir: [1, 0, 0],
    maxSteps: 64,
    densityThreshold: 0.0,
  });
  assert.equal(hitDefault.hit, true);
  assert.equal(hitDefault.ix, 6);

  const missStrictThreshold = raymarchVoxelGridDda({
    axisSize,
    worldHalf,
    voxelSize,
    density,
    origin: [-8, 0, 0],
    dir: [1, 0, 0],
    maxSteps: 64,
    densityThreshold: 0.2,
  });
  assert.equal(missStrictThreshold.hit, false);

  const missShortSteps = raymarchVoxelGridDda({
    axisSize,
    worldHalf,
    voxelSize,
    density,
    origin: [-8, 0, 0],
    dir: [1, 0, 0],
    maxSteps: 3,
    densityThreshold: 0.0,
  });
  assert.equal(missShortSteps.hit, false);

  // 3. Surface Nets respects custom isoLevel & relaxation
  const emitWithOpts = (isoLevel: number, relaxation: number) => {
    const ys: number[] = [];
    const verts = extractSurfaceNetsRegion({
      cellsX: 4,
      cellsY: 4,
      cellsZ: 4,
      originX: 0,
      originY: 0,
      originZ: 0,
      stepSize: 1,
      isoLevel,
      relaxation,
      sampleCornerDensity: (_cx, cy) => 1.5 - cy,
      sampleWorldNormal: (_x, _y, _z, out) => {
        out[0] = 0;
        out[1] = 1;
        out[2] = 0;
      },
      emitVertex: (_wx, wy) => {
        ys.push(wy);
      },
    });
    assert.ok(verts > 0);
    return ys.reduce((a, b) => a + b, 0) / ys.length;
  };
  const avgYLowIso = emitWithOpts(-0.2, 0.0);
  const avgYHighIso = emitWithOpts(0.2, 0.0);
  assert.ok(avgYLowIso > avgYHighIso, 'Negative isoLevel expands surface outward (+Y) relative to positive isoLevel');

  // 4. StudioPro viewport frame sizing modes & dock width clamp
  assert.equal(resolveViewportFrameMode('bad'), 'fill');
  assert.equal(clampRightDockWidth(120), 280);
  assert.equal(clampRightDockWidth(900, 620), 620);

  const fillRect = computeStudioViewportFrameRect({ stageWidth: 1200, stageHeight: 700, mode: 'fill' });
  assert.deepEqual(fillRect, { width: 1200, height: 700, isFill: true });

  const sqRect = computeStudioViewportFrameRect({ stageWidth: 1200, stageHeight: 700, mode: 'square' });
  assert.deepEqual(sqRect, { width: 700, height: 700, isFill: false });

  const wideRect = computeStudioViewportFrameRect({ stageWidth: 1200, stageHeight: 800, mode: 'wide_16_9' });
  assert.equal(wideRect.width, 1200);
  assert.equal(wideRect.height, 675);

  const freeRect = computeStudioViewportFrameRect({
    stageWidth: 1200,
    stageHeight: 700,
    mode: 'free',
    customWidthPx: 840,
    customHeightPx: 520,
  });
  assert.deepEqual(freeRect, { width: 840, height: 520, isFill: false });

  // Switching away from a square custom size must not lock fill or 16:9 to a square
  assert.deepEqual(
    computeStudioViewportFrameRect({
      stageWidth: 1280,
      stageHeight: 720,
      mode: 'fill',
      customWidthPx: 600,
      customHeightPx: 600,
    }),
    { width: 1280, height: 720, isFill: true },
  );
  const wideIgnoringStale = computeStudioViewportFrameRect({
    stageWidth: 1280,
    stageHeight: 800,
    mode: 'wide_16_9',
    customWidthPx: 600,
    customHeightPx: 600,
  });
  assert.ok(wideIgnoringStale.width > wideIgnoringStale.height);
  assert.deepEqual(wideIgnoringStale, { width: 1280, height: 720, isFill: false });
  assert.deepEqual(
    computeStudioViewportFrameRect({
      stageWidth: 1280,
      stageHeight: 720,
      mode: 'free',
      customWidthPx: 420,
      customHeightPx: 9999,
    }),
    { width: 420, height: 720, isFill: false },
  );

  // 5. Persistence round-trip for viewport frame & resolution/algorithm tuning
  const mockStore = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      renderResolutionScale: 1.5,
      adaptiveResolutionEnabled: false,
      ddaMaxSteps: 220,
      ddaDensityThreshold: 0.08,
      voxelEdgeWidth: 0.12,
      surfaceNetsRelaxation: 0.28,
      isoSurfaceLevel: -0.05,
      ssfrBlurRadius: 6,
      metaballIsoLevel: 0.11,
    });
    const p = loadStoredPrefs();
    assert.equal(p.renderResolutionScale, 1.5);
    assert.equal(p.adaptiveResolutionEnabled, false);
    assert.equal(p.ddaMaxSteps, 220);
    assert.equal(p.ddaDensityThreshold, 0.08);
    assert.equal(p.voxelEdgeWidth, 0.12);
    assert.equal(p.surfaceNetsRelaxation, 0.28);
    assert.equal(p.isoSurfaceLevel, -0.05);
    assert.equal(p.ssfrBlurRadius, 6);
    assert.equal(p.metaballIsoLevel, 0.11);

    const sp = createDefaultStudioProPrefs();
    sp.viewportFrameMode = 'free';
    sp.viewportCustomWidthPx = 920;
    sp.viewportCustomHeightPx = 560;
    sp.rightDockWidthPx = 460;
    sp.viewportHudCompact = true;
    saveStudioProPrefs(sp);
    const loadedSp = loadStudioProPrefs();
    assert.equal(loadedSp.viewportFrameMode, 'free');
    assert.equal(loadedSp.viewportCustomWidthPx, 920);
    assert.equal(loadedSp.viewportCustomHeightPx, 560);
    assert.equal(loadedSp.rightDockWidthPx, 460);
    assert.equal(loadedSp.viewportHudCompact, true);
    assert.equal(loadedSp.menuDropdownLayout, 'grid');

    sp.menuDropdownLayout = 'list';
    saveStudioProPrefs(sp);
    assert.equal(loadStudioProPrefs().menuDropdownLayout, 'list');
    sp.menuDropdownLayout = 'icons';
    saveStudioProPrefs(sp);
    assert.equal(loadStudioProPrefs().menuDropdownLayout, 'icons');
    assert.equal(resolveMenuDropdownLayout('unknown'), 'grid');
    assert.equal(resolveMenuDropdownLayout('list'), 'list');
    assert.equal(resolveMenuDropdownLayout('grid'), 'grid');
    assert.equal(resolveMenuDropdownLayout('icons'), 'icons');

    // Verify expanded Studio menu command catalog has unique IDs and key new entries
    const cmdIds = STUDIO_COMMAND_CATALOG.map((c) => c.id);
    assert.equal(new Set(cmdIds).size, cmdIds.length, 'STUDIO_COMMAND_CATALOG IDs must be unique');
    assert.ok(STUDIO_COMMAND_CATALOG.length >= 100, `Expected rich expanded catalog, got ${STUDIO_COMMAND_CATALOG.length}`);
    for (const requiredId of [
      'file:toggle_touch',
      'edit:open_pointer_picker',
      'edit:cycle_button_display',
      'edit:cycle_icon_style',
      'view:camera_explorer',
      'view:frame_fill',
      'view:frame_wide',
      'tool:volcano',
      'tool:blackHole',
      'tool:launchStar',
      'tool:surveyPin',
      'render:quality_cinematic',
      'geo:overlay_temperature',
      'ws:modeling',
      'win:layout_observatory',
      'help:open_quick_manager',
    ]) {
      assert.ok(cmdIds.includes(requiredId), `Missing expected menu command: ${requiredId}`);
    }

    // Verify Office Ribbon chunk partitioning (1-2 hero buttons + 3-row stacked columns)
    assert.deepEqual(partitionRibbonCommandGroup([]), { primaryCmds: [], stackedColumns: [] });
    assert.deepEqual(partitionRibbonCommandGroup(['cmd1', 'cmd2']), {
      primaryCmds: ['cmd1', 'cmd2'],
      stackedColumns: [],
    });
    assert.deepEqual(partitionRibbonCommandGroup(['cmd1', 'cmd2', 'cmd3', 'cmd4']), {
      primaryCmds: ['cmd1'],
      stackedColumns: [['cmd2', 'cmd3', 'cmd4']],
    });
    assert.deepEqual(partitionRibbonCommandGroup(['c1', 'c2', 'c3', 'c4', 'c5']), {
      primaryCmds: ['c1'],
      stackedColumns: [['c2', 'c3', 'c4'], ['c5']],
    });
    const chunk8 = partitionRibbonCommandGroup(['c1', 'c2', 'c3', 'c4', 'c5', 'c6', 'c7', 'c8']);
    assert.deepEqual(chunk8, {
      primaryCmds: ['c1', 'c2'],
      stackedColumns: [['c3', 'c4', 'c5'], ['c6', 'c7', 'c8']],
    });
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
});

test('Unbounded ultra-low render resolution (down to 0.001% / 0.0001%) and safe GPU buffer guards', () => {
  assert.equal(RENDER_RESOLUTION_PRESETS[0].label, '0.001%');
  assert.equal(RENDER_RESOLUTION_PRESETS[0].scale, 1e-5);

  assert.equal(formatResolutionScalePct(1e-5), '0.001%');
  assert.equal(formatResolutionScalePct(1e-4), '0.01%');
  assert.equal(formatResolutionScalePct(1e-3), '0.1%');
  assert.equal(formatResolutionScalePct(0.01), '1%');
  assert.equal(formatResolutionScalePct(0.5), '50%');
  assert.equal(formatResolutionScalePct(1.0), '100%');
  assert.equal(formatResolutionScalePct(2.0), '200%');

  assert.equal(formatPixelRatioLabel(1.5), '1.50×');
  assert.equal(formatPixelRatioLabel(0.0025), '0.0025×');
  assert.equal(formatPixelRatioLabel(2e-5), '2.0e-5×');

  const ultraLowDpr = computeEffectiveDprWithScale({
    rawDevicePixelRatio: 2,
    isMobile: false,
    isSoftware: false,
    adaptiveScale: 1,
    adaptiveEnabled: true,
    resolutionScale: 1e-5, // 0.001%
  });
  assert.ok(ultraLowDpr > 0 && ultraLowDpr < 1e-4);

  const safeSingle = computeSafeDrawingBufferDpr({
    containerWidth: 1280,
    containerHeight: 720,
    desiredDpr: ultraLowDpr,
    minPixelsPerAxis: 1,
  });
  assert.ok(safeSingle.bufferWidth >= 1 && safeSingle.bufferHeight >= 1);

  const safeMulti = computeSafeDrawingBufferDpr({
    containerWidth: 1280,
    containerHeight: 720,
    desiredDpr: ultraLowDpr,
    minPixelsPerAxis: 3,
  });
  assert.ok(safeMulti.bufferWidth >= 3 && safeMulti.bufferHeight >= 3);
});

test('Multi-viewport pane builder, one-click tri-view quad layout, and pixel-aligned rectangles', () => {
  const single = createSingleViewportPanes();
  assert.equal(single.length, 1);
  assert.equal(isTriViewQuadActive(single), false);

  const quad = createTriViewQuadPanes();
  assert.equal(quad.length, 4);
  assert.equal(isTriViewQuadActive(quad), true);
  assert.deepEqual(
    quad.map((p) => p.viewPreset),
    ['active', 'top', 'front', 'right'],
  );

  // Adding and removing panes up to MAX_VIEWPORT_PANES
  let panes = createSingleViewportPanes();
  for (let i = 0; i < MAX_VIEWPORT_PANES + 2; i++) {
    panes = addViewportPane(panes);
  }
  assert.equal(panes.length, MAX_VIEWPORT_PANES);
  const removed = removeViewportPane(panes, panes[2].id);
  assert.equal(removed.length, MAX_VIEWPORT_PANES - 1);

  // Gap-free area coverage for 1, 2, 3, 4, 6, 9 panes
  for (const count of [1, 2, 3, 4, 6, 9]) {
    let subset = createSingleViewportPanes();
    while (subset.length < count) {
      subset = addViewportPane(subset);
    }
    const rects = computeMultiViewportPaneRects(subset, 1001, 617);
    assert.equal(rects.length, count);
    let totalArea = 0;
    for (const r of rects) {
      assert.ok(r.width > 0 && r.height > 0);
      assert.ok(r.x >= 0 && r.y >= 0);
      assert.ok(r.x + r.width <= 1001 && r.y + r.height <= 617);
      totalArea += r.width * r.height;
    }
    assert.equal(totalArea, 1001 * 617);
  }
});

test('Multiple XYZ gyroscope styles, 3D basis vector projection, and cardinal axis snapping', () => {
  assert.equal(GYROSCOPE_STYLE_OPTIONS.length, 6);
  assert.equal(resolveGyroscopeStyle('unknown'), DEFAULT_GYROSCOPE_STYLE);
  assert.equal(resolveGyroscopeStyle('triaxis_cube'), 'triaxis_cube');

  // Cycling covers all 6 styles and wraps cleanly
  let cur = DEFAULT_GYROSCOPE_STYLE;
  const visited = new Set<string>();
  for (let i = 0; i < GYROSCOPE_STYLE_OPTIONS.length; i++) {
    visited.add(cur);
    cur = getNextGyroscopeStyle(cur);
  }
  assert.equal(visited.size, 6);
  assert.equal(cur, DEFAULT_GYROSCOPE_STYLE);

  // Basis projection checks: camera looking down -Z with +Y up -> +X points right (+1), +Y points up (+1), +Z points towards camera (depth +1)
  const basisDefault = computeCameraBasisAxes([0, 0, -1], [0, 1, 0]);
  const posX = basisDefault.axes.find((a) => a.id === '+x')!;
  const posY = basisDefault.axes.find((a) => a.id === '+y')!;
  const posZ = basisDefault.axes.find((a) => a.id === '+z')!;
  assert.ok(Math.abs(posX.sx - 1) < 1e-5);
  assert.ok(Math.abs(posY.sy - 1) < 1e-5);
  assert.ok(Math.abs(posZ.depth - 1) < 1e-5);

  const topView = getCardinalAxisViewBasis('+y');
  assert.deepEqual(topView.radialDir, [0, 1, 0]);
  assert.equal(topView.label, '顶视 +Y');
});

test('Movable/compact gyroscope HUD offset clamping and preference persistence', () => {
  assert.equal(clampGyroHudOffset(null, 800, 600, 120, 90), null);
  assert.equal(clampGyroHudOffset(undefined, 800, 600, 120, 90), null);
  assert.equal(clampGyroHudOffset({ x: Number.NaN, y: 20 }, 800, 600, 120, 90), null);

  assert.deepEqual(clampGyroHudOffset({ x: 140, y: 80 }, 800, 600, 120, 90, 4), {
    x: 140,
    y: 80,
  });
  // Clamps negative and overflowing coordinates inside container bounds
  assert.deepEqual(clampGyroHudOffset({ x: -50, y: -12 }, 800, 600, 120, 90, 4), {
    x: 4,
    y: 4,
  });
  assert.deepEqual(clampGyroHudOffset({ x: 999, y: 999 }, 800, 600, 120, 90, 4), {
    x: 676,
    y: 506,
  });

  const mockStore = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      showGyroscopeHud: true,
      gyroMinimalMode: true,
      gyroHudOffset: { x: 42, y: 68 },
    });
    const loaded = loadStoredPrefs();
    assert.equal(loaded.showGyroscopeHud, true);
    assert.equal(loaded.gyroMinimalMode, true);
    assert.deepEqual(loaded.gyroHudOffset, { x: 42, y: 68 });
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
});

test('Per-viewport independent camera angle orbit math, render/overlay/fluid resolvers, and legacy pane sanitization', () => {
  // 1. Yaw/pitch clamping & direction vectors
  assert.equal(clampPaneYawDeg(270), -90);
  assert.equal(clampPaneYawDeg(-180), 180);
  assert.equal(clampPaneYawDeg(undefined), 0);
  assert.deepEqual(clampPanePanOffset(undefined), [0, 0, 0]);
  assert.deepEqual(clampPanePanOffset([Number.NaN, 0.5, -1.25]), [0, 0.5, -1.25]);
  const clampedBig = clampPanePanOffset([6, 0, 8]);
  assert.ok(Math.abs(Math.hypot(clampedBig[0], clampedBig[1], clampedBig[2]) - 4.0) < 1e-2);
  assert.equal(clampPanePitchDeg(120), 89);
  assert.equal(clampPanePitchDeg(-120), -89);
  assert.equal(clampPanePitchDeg(Number.NaN), 0);

  const identity = computeSubPaneDirectionVectors([0, 0, 1], [0, 1, 0], 0, 0);
  assert.ok(Math.hypot(identity.dir[0] - 0, identity.dir[1] - 0, identity.dir[2] - 1) < 1e-6);
  assert.ok(Math.hypot(identity.up[0] - 0, identity.up[1] - 1, identity.up[2] - 0) < 1e-6);

  const yaw90 = computeSubPaneDirectionVectors([0, 0, 1], [0, 1, 0], 90, 0);
  const dotIdentity = Math.abs(yaw90.dir[0] * 0 + yaw90.dir[1] * 0 + yaw90.dir[2] * 1);
  assert.ok(dotIdentity < 1e-4, `Expected 90° yaw orbit orthogonal to original dir, dot=${dotIdentity}`);
  assert.ok(Math.abs(Math.hypot(...yaw90.dir) - 1) < 1e-5);
  assert.ok(Math.abs(Math.hypot(...yaw90.up) - 1) < 1e-5);
  assert.ok(
    Math.abs(yaw90.dir[0] * yaw90.up[0] + yaw90.dir[1] * yaw90.up[1] + yaw90.dir[2] * yaw90.up[2]) < 1e-5,
  );

  // 2. Default pane builders populate independent render/angle fields cleanly
  const single = createSingleViewportPanes();
  assert.equal(single[0].yawOffsetDeg, 0);
  assert.equal(single[0].pitchOffsetDeg, 0);
  assert.equal(single[0].terrainMode, 'inherit');
  assert.equal(single[0].overlayMode, 'inherit');
  assert.equal(single[0].fluidStyle, 'inherit');
  assert.equal(single[0].resolutionScale, null);

  const quad = createTriViewQuadPanes();
  assert.equal(quad.length, 4);
  for (const pane of quad) {
    assert.equal(pane.terrainMode, 'inherit');
    assert.equal(pane.overlayMode, 'inherit');
    assert.equal(pane.fluidStyle, 'inherit');
    assert.equal(pane.resolutionScale, null);
  }

  const extended = addViewportPane(single);
  assert.equal(extended.length, 2);
  assert.equal(extended[1].terrainMode, 'inherit');

  // 3. Resolvers validate all modes safely
  assert.equal(resolveViewportPaneTerrainMode('blocky_dda'), 'blocky_dda');
  assert.equal(resolveViewportPaneTerrainMode('wireframe'), 'wireframe');
  assert.equal(resolveViewportPaneTerrainMode('bogus'), 'inherit');
  assert.equal(resolveViewportPaneOverlayMode('temperature'), 'temperature');
  assert.equal(resolveViewportPaneOverlayMode('bad'), 'inherit');
  assert.equal(resolveViewportPaneFluidStyle('inherit'), 'inherit');
  assert.equal(resolveViewportPaneFluidStyle('metaball'), 'metaball');
  assert.equal(resolveViewportPaneFluidStyle('unknown_fluid'), 'hybrid_surface');

  // 4. StudioPro persistence: sanitizes legacy panes missing new keys & preserves ultra-low custom resolution per pane
  const mockStore = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    // Legacy saved JSON missing new fields
    mockStore.set(
      'terrasphere_studio_pro_v1',
      JSON.stringify({
        viewportPanes: [
          { id: 'vp_main', label: '主', viewPreset: 'active', projection: 'perspective', orthoZoom: 1 },
          { id: 'vp_top', label: '顶', viewPreset: 'top', projection: 'orthographic', orthoZoom: 1.5 },
        ],
        activeViewportPaneId: 'vp_top',
      }),
    );
    const migrated = loadStudioProPrefs();
    assert.equal(migrated.viewportPanes.length, 2);
    assert.equal(migrated.viewportPanes[1].terrainMode, 'inherit');
    assert.equal(migrated.viewportPanes[1].overlayMode, 'inherit');
    assert.equal(migrated.viewportPanes[1].fluidStyle, 'inherit');
    assert.equal(migrated.viewportPanes[1].resolutionScale, null);
    assert.equal(migrated.viewportPanes[1].yawOffsetDeg, 0);
    assert.deepEqual(migrated.viewportPanes[1].panOffset, [0, 0, 0]);

    // Custom per-pane configuration round-trip
    migrated.viewportPanes[0].terrainMode = 'wireframe';
    migrated.viewportPanes[0].overlayMode = 'temperature';
    migrated.viewportPanes[0].fluidStyle = 'metaball';
    migrated.viewportPanes[0].resolutionScale = 1e-5; // 0.001%
    migrated.viewportPanes[1].yawOffsetDeg = 42.5;
    migrated.viewportPanes[1].pitchOffsetDeg = -18.2;
    migrated.viewportPanes[1].panOffset = [0.65, -0.25, 0.1];
    migrated.viewportPanes[1].terrainMode = 'blocky_dda';
    migrated.viewportPanes[1].resolutionScale = 0.25;
    saveStudioProPrefs(migrated);

    const reloaded = loadStudioProPrefs();
    assert.equal(reloaded.viewportPanes[0].terrainMode, 'wireframe');
    assert.equal(reloaded.viewportPanes[0].overlayMode, 'temperature');
    assert.equal(reloaded.viewportPanes[0].fluidStyle, 'metaball');
    assert.equal(reloaded.viewportPanes[0].resolutionScale, 1e-5);
    assert.equal(reloaded.viewportPanes[1].yawOffsetDeg, 42.5);
    assert.equal(reloaded.viewportPanes[1].pitchOffsetDeg, -18.2);
    assert.deepEqual(reloaded.viewportPanes[1].panOffset, [0.65, -0.25, 0.1]);
    assert.equal(reloaded.viewportPanes[1].terrainMode, 'blocky_dda');
    assert.equal(reloaded.viewportPanes[1].resolutionScale, 0.25);
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
});

test('Custom paged scrollbar stays <=1% of content width at rest, expands outward only on drag, and binds 1:1 with page stops', () => {
  // 1. Strict <= 1% content dimension cap across narrow icon rails (36px, 44px) and wide panels (240px, 400px, 900px)
  for (const contentSpan of [36, 44, 120, 240, 396, 900]) {
    const rest = computeRestingScrollbarThicknessPx(contentSpan);
    assert.ok(
      rest <= contentSpan * MAX_SCROLLBAR_CONTENT_RATIO + 1e-6,
      `Expected resting thickness ${rest}px <= 1% of ${contentSpan}px (${contentSpan * 0.01}px)`,
    );
    assert.ok(rest > 0);
    const expanded = computeExpandedScrollbarThicknessPx(rest);
    assert.ok(expanded >= 8 && expanded <= 11);
    assert.ok(expanded > rest);
  }

  // 2. Non-overflow container reports 1 page & hasOverflow = false (even with 1-2px subpixel noise)
  const noOv = computePagedScrollMetrics({ scrollPos: 0, clientSize: 400, scrollSize: 401 });
  assert.equal(noOv.hasOverflow, false);
  assert.equal(noOv.totalPages, 1);
  assert.equal(noOv.currentPage, 1);

  // 3. Multi-page calculation, stepped flipping, track click jumps, and drag mapping
  const m1 = computePagedScrollMetrics({
    scrollPos: 0,
    clientSize: 200,
    scrollSize: 560,
    pageOverlapPx: 20,
  });
  assert.equal(m1.hasOverflow, true);
  assert.equal(m1.maxScroll, 360);
  assert.equal(m1.pageStride, 180);
  assert.deepEqual(m1.pageStops, [0, 180, 360]);
  assert.equal(m1.totalPages, 3);
  assert.equal(m1.currentPage, 1);

  // Step forward -> page 2 (180px), page 3 (360px), clamped cleanly
  const p2Offset = computeSteppedPageOffset(m1, 1);
  assert.equal(p2Offset, 180);
  const m2 = computePagedScrollMetrics({
    scrollPos: p2Offset,
    clientSize: 200,
    scrollSize: 560,
    pageOverlapPx: 20,
  });
  assert.equal(m2.currentPage, 2);

  assert.equal(resolvePageTargetOffset(m2, 2), 360);
  assert.equal(resolvePageTargetOffset(m2, -3), 0);
  assert.equal(resolvePageTargetOffset(m2, 99), 360);

  // Clicking below/above thumb flips 1 page in that direction
  assert.equal(computeTrackClickPageJump({ clickFraction: 0.92, metrics: m2 }), 360);
  assert.equal(computeTrackClickPageJump({ clickFraction: 0.05, metrics: m2 }), 0);

  // Dragging across full usable track maps linearly from 0 -> maxScroll
  const draggedEnd = computeDragScrollFromDelta({
    startScrollPos: 0,
    pointerDeltaPx: 200,
    trackLengthPx: 200,
    thumbFraction: m1.thumbFraction,
    maxScroll: m1.maxScroll,
  });
  assert.equal(draggedEnd, 360);

  // 4. Continuous floating mini scrubber mapping: clamping, no-overflow, exact stops & intermediates
  const scrubNoOv = computeScrubTargetFromFraction(noOv, 0.75);
  assert.deepEqual(scrubNoOv, {
    fraction: 0,
    targetScrollOffset: 0,
    targetPageIndex: 0,
    targetPage: 1,
    progressPercent: 0,
  });

  const scrubLow = computeScrubTargetFromFraction(m1, -0.4);
  assert.equal(scrubLow.fraction, 0);
  assert.equal(scrubLow.targetScrollOffset, 0);
  assert.equal(scrubLow.targetPage, 1);
  assert.equal(scrubLow.progressPercent, 0);

  const scrubMid = computeScrubTargetFromFraction(m1, 0.5);
  assert.equal(scrubMid.fraction, 0.5);
  assert.equal(scrubMid.targetScrollOffset, 180);
  assert.equal(scrubMid.targetPageIndex, 1);
  assert.equal(scrubMid.targetPage, 2);
  assert.equal(scrubMid.progressPercent, 50);

  const scrubInter = computeScrubTargetFromFraction(m1, 0.85);
  assert.equal(Math.round(scrubInter.targetScrollOffset), 306);
  assert.equal(scrubInter.targetPage, 3);
  assert.equal(scrubInter.progressPercent, 85);

  const scrubHigh = computeScrubTargetFromFraction(m1, 1.8);
  assert.equal(scrubHigh.fraction, 1);
  assert.equal(scrubHigh.targetScrollOffset, 360);
  assert.equal(scrubHigh.targetPage, 3);
  assert.equal(scrubHigh.progressPercent, 100);

  // 5. Content-block section stops: clamping, sorting, <=2px deduplication, active resolution & scrubbing
  const stops = buildSectionStops(
    [
      { id: 'c', label: '轴位预设', offsetPx: 420 },
      { id: 'a', label: '摇杆图示', offsetPx: -12 },
      { id: 'a-dup', label: '重复忽略', offsetPx: 1.5 },
      { id: 'b', label: '10套方案', offsetPx: 180 },
      { id: 'd', label: '按键映射', offsetPx: 900 },
    ],
    360,
  );
  assert.deepEqual(
    stops.map((s) => ({ id: s.id, offsetPx: s.offsetPx })),
    [
      { id: 'a', offsetPx: 0 },
      { id: 'b', offsetPx: 180 },
      { id: 'c', offsetPx: 360 },
    ],
  );
  assert.equal(stops[1].fraction, 0.5);
  assert.equal(stops[2].fraction, 1);

  assert.equal(resolveActiveSectionIndex(stops, 0, 360), 0);
  assert.equal(resolveActiveSectionIndex(stops, 175, 360), 1);
  assert.equal(resolveActiveSectionIndex(stops, 358, 360), 2);

  const secScrub = computeSectionScrubTarget(m1, stops, 0.5);
  assert.equal(secScrub.targetScrollOffset, 180);
  assert.equal(secScrub.sectionIndex, 1);
  assert.equal(secScrub.sectionLabel, '10套方案');
  assert.equal(secScrub.targetPage, 2);
  assert.equal(secScrub.sectionCount, 3);
  assert.equal(secScrub.progressPercent, 50);

  const secScrubBottom = computeSectionScrubTarget(m1, stops, 1.2);
  assert.equal(secScrubBottom.sectionIndex, 2);
  assert.equal(secScrubBottom.sectionLabel, '轴位预设');
  assert.equal(secScrubBottom.targetScrollOffset, 360);

  // 6. Start-screen tile index positioning helpers (01..05)
  assert.equal(clampTileIndex(-2, 5), 0);
  assert.equal(clampTileIndex(7, 5), 4);
  assert.equal(clampTileIndex(2.4, 5), 2);
  assert.equal(resolveTileIndexFromFraction(-0.5, 5), 0);
  assert.equal(resolveTileIndexFromFraction(0.5, 5), 2);
  assert.equal(resolveTileIndexFromFraction(1.5, 5), 4);
  assert.equal(computeTileIndexProgress(0, 5), 0);
  assert.equal(computeTileIndexProgress(2, 5), 0.5);
  assert.equal(computeTileIndexProgress(4, 5), 1);
  assert.equal(resolveActiveTileIndexFromOffsets([0, 120, 240, 360, 480], 0, 480), 0);
  assert.equal(resolveActiveTileIndexFromOffsets([0, 120, 240, 360, 480], 118, 480), 1);
  assert.equal(resolveActiveTileIndexFromOffsets([0, 120, 240, 360, 480], 479, 480), 4);
  assert.equal(resolveActiveTileIndexFromOffsets([0, 120, 240, 360, 480], 0, 0), 0);

  // 7. Low-GPU directional jump continuity cue & instant-by-default scroll behavior
  const fwdCue = computeScrollJumpCue({
    fromIndex: 0,
    toIndex: 3,
    fromFraction: 0,
    toFraction: 0.75,
    totalCount: 5,
    timestamp: 1000,
  });
  assert.ok(fwdCue);
  assert.equal(fwdCue.direction, 'forward');
  assert.equal(fwdCue.arrow, '↓');
  assert.equal(fwdCue.label, '01→04↓');
  assert.equal(fwdCue.spanStartFraction, 0);
  assert.equal(fwdCue.spanEndFraction, 0.75);

  const bwdCue = computeScrollJumpCue({
    fromIndex: 4,
    toIndex: 1,
    fromFraction: 1,
    toFraction: 0.25,
    totalCount: 5,
    timestamp: 2000,
  });
  assert.ok(bwdCue);
  assert.equal(bwdCue.direction, 'backward');
  assert.equal(bwdCue.arrow, '↑');
  assert.equal(bwdCue.label, '05→02↑');
  assert.equal(bwdCue.spanStartFraction, 0.25);
  assert.equal(bwdCue.spanEndFraction, 1);

  assert.equal(
    computeScrollJumpCue({
      fromIndex: 2,
      toIndex: 2,
      fromFraction: 0.5,
      toFraction: 0.502,
      totalCount: 5,
    }),
    null,
  );

  assert.equal(resolveEffectiveScrollBehavior('instant', false), 'auto');
  assert.equal(resolveEffectiveScrollBehavior('instant', true), 'auto');
  assert.equal(resolveEffectiveScrollBehavior('smooth', false), 'smooth');
  assert.equal(resolveEffectiveScrollBehavior('smooth', true), 'auto');

  // 8. Multi-dock scrubber rail prefs, continuous fixed-pixel scrolling, and fused quarter/tile ruler
  assert.equal(clampScrubberStepPx(2), 8);
  assert.equal(clampScrubberStepPx(1200), 640);
  assert.equal(clampScrubberStepPx(96.4), 96);

  const normalizedPrefs = normalizeScrubberRailPrefs({
    dockSide: 'right',
    scrollStrategy: 'continuous_px',
    jumpTrackingMode: 'left_anchor_slide',
    stepPx: 120,
    showPercentTicks: true,
    showTileTicks: true,
    showQuarterLabels: false,
  });
  assert.equal(normalizedPrefs.dockSide, 'right');
  assert.equal(normalizedPrefs.scrollStrategy, 'continuous_px');
  assert.equal(normalizedPrefs.jumpTrackingMode, 'left_anchor_slide');
  assert.equal(normalizedPrefs.stepPx, 120);
  assert.equal(normalizedPrefs.showQuarterLabels, false);

  const fallbackJumpPrefs = normalizeScrubberRailPrefs({
    jumpTrackingMode: 'invalid' as any,
  });
  assert.equal(fallbackJumpPrefs.jumpTrackingMode, 'left_anchor_slide');

  const seamRule = resolveJumpTrackingRule('seam_banner');
  assert.equal(seamRule.showSeamAndBannerCues, true);
  assert.equal(seamRule.animateLeftAnchorOnly, false);

  const leftSlideRule = resolveJumpTrackingRule('left_anchor_slide');
  assert.equal(leftSlideRule.showSeamAndBannerCues, false);
  assert.equal(leftSlideRule.animateLeftAnchorOnly, true);

  const offRule = resolveJumpTrackingRule('off');
  assert.equal(offRule.showSeamAndBannerCues, false);
  assert.equal(offRule.animateLeftAnchorOnly, false);

  assert.equal(computeFixedPixelStepOffset(100, 500, 1, 96), 196);
  assert.equal(computeFixedPixelStepOffset(460, 500, 1, 96), 500);
  assert.equal(computeFixedPixelStepOffset(40, 500, -1, 96), 0);

  const quarters = resolveScrubberQuarterTicks();
  assert.deepEqual(
    quarters.filter((q) => q.isMajor).map((q) => q.percent),
    [0, 25, 50, 75, 100],
  );

  const composite = computeCompositeRulerTicks({
    progress: 0.505,
    viewportSpanFraction: 0.25,
    tileStops: [
      { id: 'worlds', label: '01·星球', fraction: 0 },
      { id: 'settings', label: '02·设置', fraction: 0.25 },
      { id: 'browser', label: '03·适配', fraction: 0.5 },
      { id: 'help', label: '04·帮助', fraction: 0.75 },
      { id: 'fullscreen', label: '05·全屏', fraction: 1 },
    ],
    activeIndex: 2,
    jumpCue: fwdCue,
  });
  assert.equal(composite.nearestQuarterPercent, 50);
  assert.ok(Math.abs(composite.viewportStartFraction - 0.505 * 0.75) < 0.001);
  assert.ok(Math.abs(composite.viewportEndFraction - (0.505 * 0.75 + 0.25)) < 0.001);
  assert.equal(composite.tileMarkers.length, 5);
  assert.equal(composite.tileMarkers[0].isOrigin, true);
  assert.equal(composite.tileMarkers[2].active, true);
  assert.equal(composite.tileMarkers[3].isTarget, true);
  assert.equal(composite.tileMarkers[2].overlapsViewport, true);
  assert.ok(composite.tileMarkers[2].overlapRatio > 0);
  assert.equal(composite.tileMarkers[0].overlapsViewport, false);

  // 9. Proportional section range bands + continuous_px track-click fixed-pixel resolution
  const proportionalStops = buildSectionStops(
    [
      { id: 'hero', label: '01·主舱', offsetPx: 0, spanPx: 500 },
      { id: 'cfg', label: '02·配置', offsetPx: 500, spanPx: 250 },
      { id: 'foot', label: '03·启程', offsetPx: 750, spanPx: 250 },
    ],
    750,
    1000,
  );
  assert.equal(proportionalStops.length, 3);
  assert.equal(proportionalStops[0].startFraction, 0);
  assert.equal(proportionalStops[0].endFraction, 0.5);
  assert.equal(proportionalStops[1].startFraction, 0.5);
  assert.equal(proportionalStops[1].endFraction, 0.75);
  assert.equal(proportionalStops[2].startFraction, 0.75);
  assert.equal(proportionalStops[2].endFraction, 1);

  const clickFwdPx = resolveScrubberTrackClickAction({
    clickFraction: 0.9,
    currentProgress: 0.25,
    strategy: 'continuous_px',
    currentScrollPos: 200,
    maxScroll: 1000,
    stepPx: 96,
  });
  assert.equal(clickFwdPx.action, 'step_px');
  assert.equal(clickFwdPx.delta, 1);
  assert.equal(clickFwdPx.targetOffsetPx, 296);

  const clickBackPx = resolveScrubberTrackClickAction({
    clickFraction: 0.1,
    currentProgress: 0.5,
    strategy: 'continuous_px',
    currentScrollPos: 500,
    maxScroll: 1000,
    stepPx: 96,
  });
  assert.equal(clickBackPx.action, 'step_px');
  assert.equal(clickBackPx.delta, -1);
  assert.equal(clickBackPx.targetOffsetPx, 404);

  const clickSnapJump = resolveScrubberTrackClickAction({
    clickFraction: 0.8,
    currentProgress: 0.2,
    strategy: 'snap_tile',
    currentScrollPos: 200,
    maxScroll: 1000,
    stepPx: 96,
  });
  assert.equal(clickSnapJump.action, 'scrub_fraction');
  assert.equal(clickSnapJump.targetFraction, 0.8);
  assert.equal(clickSnapJump.targetOffsetPx, 800);

  // 10. Four visual variants, 3-tier precision ticks (25%/10%/2.5%), non-adjacent hue separation, and multi-axis gestures
  for (const variant of ['standard', 'compact', 'fullwidth', 'ruler'] as const) {
    const vp = normalizeScrubberRailPrefs({ variant, gestureModeSwitch: false });
    assert.equal(vp.variant, variant);
    assert.equal(vp.gestureModeSwitch, false);
  }

  const threeTier = resolveThreeTierPrecisionTicks();
  assert.equal(threeTier.length, 41); // 0%..100% every 2.5%
  assert.deepEqual(
    threeTier.filter((t) => t.tier === 'major').map((t) => t.percent),
    [0, 25, 50, 75, 100],
  );
  assert.deepEqual(
    threeTier.filter((t) => t.tier === 'medium').map((t) => t.percent),
    [10, 20, 30, 40, 60, 70, 80, 90],
  );
  assert.equal(threeTier.filter((t) => t.tier === 'minor').length, 28);

  // Adjacent band hue separation across 5 slots (including wrap-around 4 -> 0) must stay >= 72 deg
  for (let i = 0; i < 6; i++) {
    const cur = resolveNonAdjacentHueSlot(i);
    const nxt = resolveNonAdjacentHueSlot(i + 1);
    assert.notEqual(cur.slotId, nxt.slotId);
    const rawDiff = Math.abs(cur.hueDeg - nxt.hueDeg);
    const circDiff = Math.min(rawDiff, 360 - rawDiff);
    assert.ok(circDiff >= 72, `Expected circular hue separation >=72 deg between ${cur.slotId} and ${nxt.slotId}, got ${circDiff}`);
  }
  assert.equal(composite.precisionTicks.length, 41);
  assert.notEqual(composite.tileMarkers[0].bandColorSlot, composite.tileMarkers[1].bandColorSlot);
  assert.notEqual(composite.tileMarkers[1].bandColorSlot, composite.tileMarkers[2].bandColorSlot);

  const nonPrefixedComposite = computeCompositeRulerTicks({
    progress: 0.4,
    viewportSpanFraction: 0.25,
    tileStops: [
      { id: 's1', label: '摇杆图示', fraction: 0 },
      { id: 's2', label: '10套方案', fraction: 0.35 },
      { id: 's3', label: '直推诊断', fraction: 0.7 },
    ],
    activeIndex: 1,
  });
  assert.deepEqual(
    nonPrefixedComposite.tileMarkers.map((m) => m.indexNum),
    ['01', '02', '03'],
  );
  assert.deepEqual(
    nonPrefixedComposite.tileMarkers.map((m) => m.shortLabel),
    ['摇杆图示', '10套方案', '直推诊断'],
  );

  // Multi-axis gesture arbiter: longitudinal scrubbing locks primary axis; orthogonal swipe cycles strategy
  const deadzone = evaluateScrubberDragGesture({
    dx: 2,
    dy: 3,
    isVerticalRail: true,
    gestureModeSwitchEnabled: true,
    currentMode: 'undecided',
    currentStrategy: 'snap_tile',
  });
  assert.equal(deadzone.nextMode, 'undecided');

  const verticalScrub = evaluateScrubberDragGesture({
    dx: 3,
    dy: 14,
    isVerticalRail: true,
    gestureModeSwitchEnabled: true,
    currentMode: 'undecided',
    currentStrategy: 'snap_tile',
  });
  assert.equal(verticalScrub.nextMode, 'scrubbing');
  assert.equal(verticalScrub.previewStrategy, null);

  // Non-orb-side perpendicular movement ALWAYS stays scrubbing (even far past the rail)
  const nonOrbSideTopPullUp = evaluateScrubberDragGesture({
    dx: 4,
    dy: -260,
    isVerticalRail: false,
    gestureModeSwitchEnabled: true,
    currentMode: 'scrubbing',
    currentStrategy: 'snap_tile',
    dockSide: 'top',
    orbDistancePx: 720,
  });
  assert.equal(nonOrbSideTopPullUp.nextMode, 'scrubbing');
  assert.equal(nonOrbSideTopPullUp.previewStrategy, null);

  const nonOrbSideRightPullRight = evaluateScrubberDragGesture({
    dx: 320,
    dy: 12,
    isVerticalRail: true,
    gestureModeSwitchEnabled: true,
    currentMode: 'undecided',
    currentStrategy: 'snap_tile',
    dockSide: 'right',
    orbDistancePx: 900,
  });
  assert.equal(nonOrbSideRightPullRight.nextMode, 'scrubbing');
  assert.equal(nonOrbSideRightPullRight.previewStrategy, null);

  // Mid-distance orb-side drag keeps scrubbing until close to the opposite-edge orbs
  const orbSideTooFar = evaluateScrubberDragGesture({
    dx: 10,
    dy: 320,
    isVerticalRail: false,
    gestureModeSwitchEnabled: true,
    currentMode: 'scrubbing',
    currentStrategy: 'snap_tile',
    dockSide: 'top',
    orbDistancePx: 720,
  });
  assert.equal(orbSideTooFar.nextMode, 'scrubbing');
  assert.equal(orbSideTooFar.previewStrategy, null);

  // Approaching close to the opposite-edge orbs switches to gesture_mode_switch
  const verticalCrossSwipeLeftNearOrbs = evaluateScrubberDragGesture({
    dx: -640,
    dy: 4,
    isVerticalRail: true,
    gestureModeSwitchEnabled: true,
    currentMode: 'scrubbing',
    currentStrategy: 'snap_tile',
    dockSide: 'right',
    orbDistancePx: 760,
  });
  assert.equal(verticalCrossSwipeLeftNearOrbs.nextMode, 'gesture_mode_switch');
  assert.equal(verticalCrossSwipeLeftNearOrbs.switchDirection, -1);
  assert.equal(verticalCrossSwipeLeftNearOrbs.previewStrategy, 'page');

  const horizontalCrossSwipeDownNearOrbs = evaluateScrubberDragGesture({
    dx: 2,
    dy: 600,
    isVerticalRail: false,
    gestureModeSwitchEnabled: true,
    currentMode: 'scrubbing',
    currentStrategy: 'snap_tile',
    dockSide: 'top',
    orbDistancePx: 720,
  });
  assert.equal(horizontalCrossSwipeDownNearOrbs.nextMode, 'gesture_mode_switch');
  assert.equal(horizontalCrossSwipeDownNearOrbs.switchDirection, 1);
  assert.equal(horizontalCrossSwipeDownNearOrbs.previewStrategy, 'continuous_px');

  const cancelledPullBack = evaluateScrubberDragGesture({
    dx: 6,
    dy: 4,
    isVerticalRail: true,
    gestureModeSwitchEnabled: true,
    currentMode: 'gesture_mode_switch',
    currentStrategy: 'continuous_px',
    dockSide: 'right',
    orbDistancePx: 760,
  });
  assert.equal(cancelledPullBack.nextMode, 'gesture_mode_switch');
  assert.equal(cancelledPullBack.switchDirection, 0);
  assert.equal(cancelledPullBack.previewStrategy, null);

  assert.equal(cycleScrubberStrategy('snap_tile', 1), 'continuous_px');
  assert.equal(cycleScrubberStrategy('continuous_px', 1), 'page');
  assert.equal(cycleScrubberStrategy('page', 1), 'snap_tile');

  // Bottom rail dragging upward close to top-edge orbs transitions from scrubbing -> gesture_mode_switch
  const bottomNearTopOrbs = evaluateScrubberDragGesture({
    dx: 12,
    dy: -590,
    isVerticalRail: false,
    gestureModeSwitchEnabled: true,
    currentMode: 'scrubbing',
    currentStrategy: 'snap_tile',
    dockSide: 'bottom',
    orbDistancePx: 720,
  });
  assert.equal(bottomNearTopOrbs.nextMode, 'gesture_mode_switch');

  // 11. Magnetic 3-orb hemisphere field: edge-flush lines/hemispheres on opposite border expand & reveal text on pointer approach
  const topOrbPull = computeScrubberMagneticOrbs({
    anchorX: 400,
    anchorY: 50,
    pointerX: 400,
    pointerY: 794,
    dockSide: 'top',
    viewportWidth: 1280,
    viewportHeight: 800,
    currentStrategy: 'snap_tile',
    crossDeltaPx: 744,
  });
  assert.equal(topOrbPull.pullDir, 'down');
  assert.equal(topOrbPull.highlightedStrategy, 'continuous_px');
  const pxOrb = topOrbPull.orbs.find((o) => o.strategy === 'continuous_px')!;
  const tileOrb = topOrbPull.orbs.find((o) => o.strategy === 'snap_tile')!;
  assert.equal(pxOrb.highlighted, true);
  assert.equal(pxOrb.y, 800);
  assert.ok(pxOrb.scale > tileOrb.scale && pxOrb.scale >= 1.24);
  assert.equal(pxOrb.contentOpacity, 1);
  assert.equal(pxOrb.labelOpacity, 1);

  // Moving diagonally toward the opposite-edge right hemisphere highlights 'page'
  const topOrbRight = computeScrubberMagneticOrbs({
    anchorX: 400,
    anchorY: 50,
    pointerX: 484,
    pointerY: 794,
    dockSide: 'top',
    viewportWidth: 1280,
    viewportHeight: 800,
    currentStrategy: 'snap_tile',
    crossDeltaPx: 744,
  });
  assert.equal(topOrbRight.highlightedStrategy, 'page');

  // Resting at anchor leaves orbs as flush edge lines (scale <= 0.35) with hidden text & labels
  const cancelAtAnchor = computeScrubberMagneticOrbs({
    anchorX: 400,
    anchorY: 50,
    pointerX: 400,
    pointerY: 50,
    dockSide: 'top',
    viewportWidth: 1280,
    viewportHeight: 800,
    currentStrategy: 'snap_tile',
    crossDeltaPx: 0,
  });
  assert.equal(cancelAtAnchor.highlightedStrategy, null);
  assert.ok(cancelAtAnchor.orbs.every((o) => o.scale <= 0.35));
  assert.ok(cancelAtAnchor.orbs.every((o) => o.contentOpacity === 0 && o.labelOpacity === 0));

  // Right-docked rail places hemispheres flush on the absolute left edge (x === 0)
  const rightRailOrbs = computeScrubberMagneticOrbs({
    anchorX: 1265,
    anchorY: 400,
    pointerX: 6,
    pointerY: 484,
    dockSide: 'right',
    viewportWidth: 1280,
    viewportHeight: 800,
    currentStrategy: 'snap_tile',
    crossDeltaPx: -1259,
  });
  assert.equal(rightRailOrbs.pullDir, 'left');
  assert.equal(rightRailOrbs.highlightedStrategy, 'page');
  assert.ok(rightRailOrbs.orbs.every((o) => o.x === 0));

  // 12. Simulated smooth scroll physics mode (discrete wheel impulse -> acceleration -> velocity/position integration)
  assert.equal(parseUiScrollMode('simulated'), 'simulated');
  assert.equal(parseUiScrollMode('unknown'), 'instant');
  assert.equal(cycleUiScrollMode('instant'), 'simulated');
  assert.equal(cycleUiScrollMode('simulated'), 'smooth');
  assert.equal(cycleUiScrollMode('smooth'), 'instant');
  assert.equal(resolveEffectiveScrollBehavior('simulated', false), 'auto');
  assert.equal(resolveEffectiveScrollBehavior('simulated', true), 'auto');

  const clampedPhysics = normalizeSmoothScrollPhysics({
    acceleration: 9999,
    damping: 1,
    impulseGain: 10,
  });
  assert.equal(clampedPhysics.acceleration, 480);
  assert.equal(clampedPhysics.damping, 5);
  assert.equal(clampedPhysics.impulseGain, 2.5);

  // Single discrete 100px mouse wheel tick integrates smoothly without jumping straight to 100px on frame 1
  let physState = createSmoothScrollIntegratorState(0, 800);
  physState = applySmoothScrollImpulse(physState, 100, DEFAULT_SMOOTH_SCROLL_PHYSICS);
  assert.equal(physState.targetPosition, 100);
  assert.ok(physState.velocity > 0);
  assert.ok(physState.isMoving);

  const afterFrame1 = stepSmoothScrollIntegrator(physState, 1 / 60, DEFAULT_SMOOTH_SCROLL_PHYSICS);
  assert.ok(afterFrame1.position > 0 && afterFrame1.position < 100);
  assert.ok(afterFrame1.isMoving);

  // Rapid second discrete tick stacks momentum cleanly onto both targetPosition and velocity
  const afterSecondTick = applySmoothScrollImpulse(afterFrame1, 100, DEFAULT_SMOOTH_SCROLL_PHYSICS);
  assert.equal(afterSecondTick.targetPosition, 200);
  assert.ok(afterSecondTick.velocity > afterFrame1.velocity);

  // Integrating forward settles precisely at targetPosition with zero residual velocity
  let settled = afterSecondTick;
  for (let i = 0; i < 120; i++) {
    settled = stepSmoothScrollIntegrator(settled, 1 / 60, DEFAULT_SMOOTH_SCROLL_PHYSICS);
    if (!settled.isMoving) break;
  }
  assert.equal(settled.isMoving, false);
  assert.equal(settled.position, 200);
  assert.equal(settled.velocity, 0);

  // Boundary clamp prevents overshoot below 0 or beyond maxScroll
  let overEnd = setSmoothScrollTarget(createSmoothScrollIntegratorState(750, 800), 1200);
  assert.equal(overEnd.targetPosition, 800);
  overEnd = applySmoothScrollImpulse(overEnd, 500, DEFAULT_SMOOTH_SCROLL_PHYSICS);
  for (let i = 0; i < 120; i++) {
    overEnd = stepSmoothScrollIntegrator(overEnd, 1 / 60, DEFAULT_SMOOTH_SCROLL_PHYSICS);
    assert.ok(overEnd.position >= 0 && overEnd.position <= 800);
    if (!overEnd.isMoving) break;
  }
  assert.equal(overEnd.position, 800);

  // 13. Trackpad detection & bypass flag + tile/page edge snapping helpers
  assert.equal(DEFAULT_SMOOTH_SCROLL_PHYSICS.disableTrackpadPhysics, true);
  assert.equal(normalizeSmoothScrollPhysics({ disableTrackpadPhysics: false }).disableTrackpadPhysics, false);

  assert.equal(detectTrackpadWheelEvent({ deltaMode: 1, deltaX: 0, deltaY: 3 }), false);
  assert.equal(
    detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 100, wheelDeltaY: -120 }),
    false,
  );
  assert.equal(
    detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 120, wheelDeltaY: -120 }),
    false,
  );
  // Windows 125%/150% DPI scaling & browser zoom produce fractional deltaY on physical mice
  assert.equal(
    detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 66.66667, wheelDeltaY: -120 }),
    false,
  );
  assert.equal(
    detectTrackpadWheelEvent({
      deltaMode: 0,
      deltaX: 0,
      deltaY: 80.00001,
      wheelDeltaY: -120,
      msSinceLastTrackpad: 40,
    }),
    false,
  );
  assert.equal(
    detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 133.3333, wheelDeltaY: -240 }),
    false,
  );
  // Genuine trackpad events
  assert.equal(detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 12.5 }), true);
  assert.equal(detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 18 }), true);
  assert.equal(detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 4, deltaY: 50 }), true);
  assert.equal(
    detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 60, wheelDeltaY: -36 }),
    true,
  );
  assert.equal(
    detectTrackpadWheelEvent({ deltaMode: 0, deltaX: 0, deltaY: 62, msSinceLastTrackpad: 90 }),
    true,
  );

  // Tile edge snap stops strictly at tile edges without passing across them
  const tileEdges = normalizeSnapEdgeStops([220, 460, 740, 221], 680);
  assert.deepEqual(tileEdges, [0, 220, 460, 680]);
  assert.equal(resolveDirectionalSnapOffset(tileEdges, 0, 680, 1), 220);
  assert.equal(resolveDirectionalSnapOffset(tileEdges, 150, 680, 1), 220);
  assert.equal(resolveDirectionalSnapOffset(tileEdges, 220, 680, 1), 460);
  assert.equal(resolveDirectionalSnapOffset(tileEdges, 460, 680, -1), 220);
  assert.equal(resolveDirectionalSnapOffset(tileEdges, 150, 680, -1), 0);
  assert.equal(resolveNearestSnapOffset(tileEdges, 180, 680), 220);
  assert.equal(resolveNearestSnapOffset(tileEdges, 70, 680), 0);

  // Fixed page stops honor tall viewports without 640px stepPx clamping
  const tallPageStops = computeFixedPageStops(900, 2000, 16);
  assert.deepEqual(tallPageStops, [0, 884, 1768, 2000]);
  assert.equal(resolveDirectionalSnapOffset(tallPageStops, 0, 2000, 1), 884);
  assert.equal(resolveDirectionalSnapOffset(tallPageStops, 884, 2000, 1), 1768);

  // When extra bottom overscroll space exists (e.g. lastTileStop=520, maxScroll=1200),
  // snap_tile snaps up to the last tile edge and then transitions to normal pixel scrolling
  // instead of flinging the entire last tile off-screen in one jump.
  assert.deepEqual(normalizeTileEdgeStops([0, 260, 520], 1200), [0, 260, 520]);

  const snapStep1 = resolveSnapTileWheelStep({
    rawSectionStops: [0, 260, 520],
    anchorPos: 260,
    maxScroll: 1200,
    clientSize: 700,
    direction: 1,
    normalDeltaPx: 96,
  });
  assert.equal(snapStep1.mode, 'snap');
  assert.equal(snapStep1.targetOffset, 520);
  assert.equal(snapStep1.lastTileStop, 520);

  // Once last tile is at viewport top (520), scrolling down switches to normal step (616, NOT 1200!)
  const afterLastDown = resolveSnapTileWheelStep({
    rawSectionStops: [0, 260, 520],
    anchorPos: 520,
    maxScroll: 1200,
    clientSize: 700,
    direction: 1,
    normalDeltaPx: 96,
  });
  assert.equal(afterLastDown.mode, 'normal');
  assert.equal(afterLastDown.targetOffset, 616);

  // Scrolling back up from deep tail (680) scrolls normally and docks squarely onto lastTileStop (520)
  const tailUpMid = resolveSnapTileWheelStep({
    rawSectionStops: [0, 260, 520],
    anchorPos: 680,
    maxScroll: 1200,
    clientSize: 700,
    direction: -1,
    normalDeltaPx: 96,
  });
  assert.equal(tailUpMid.mode, 'normal');
  assert.equal(tailUpMid.targetOffset, 584);

  const tailUpDock = resolveSnapTileWheelStep({
    rawSectionStops: [0, 260, 520],
    anchorPos: 560,
    maxScroll: 1200,
    clientSize: 700,
    direction: -1,
    normalDeltaPx: 96,
  });
  assert.equal(tailUpDock.mode, 'normal');
  assert.equal(tailUpDock.targetOffset, 520);

  // Once docked back at lastTileStop (520), scrolling up resumes snapping to previous tile (260)
  const snapUpPrev = resolveSnapTileWheelStep({
    rawSectionStops: [0, 260, 520],
    anchorPos: 520,
    maxScroll: 1200,
    clientSize: 700,
    direction: -1,
    normalDeltaPx: 96,
  });
  assert.equal(snapUpPrev.mode, 'snap');
  assert.equal(snapUpPrev.targetOffset, 260);
});

test('Genuine multi-viewpoint compound eye lattice, parallax poses, atlas packing, and persistence', () => {
  // 1. Clamping & presets
  const clampedLow = clampCompoundEyeConfig({
    ommatidiaCount: 1,
    cellResolution: 1,
    interOmmatidialAngleDeg: 0.01,
    perEyeFovDeg: 2,
    parallaxBaseline: -2,
    coveragePct: 5,
    lensDistortion: -1,
    brightnessVariance: -0.5,
    septumWidth: 0,
  });
  assert.deepEqual(clampedLow, {
    ommatidiaCount: 7,
    cellResolution: 4,
    interOmmatidialAngleDeg: 0.2,
    perEyeFovDeg: 12,
    parallaxBaseline: 0,
    coveragePct: 25,
    lensDistortion: 0,
    brightnessVariance: 0,
    septumWidth: 0.02,
  });

  const clampedHigh = clampCompoundEyeConfig({
    ommatidiaCount: 999,
    cellResolution: 256,
    interOmmatidialAngleDeg: 90,
    perEyeFovDeg: 170,
    parallaxBaseline: 99,
    coveragePct: 200,
    lensDistortion: 5,
    brightnessVariance: 5,
    septumWidth: 2,
  });
  assert.deepEqual(clampedHigh, {
    ommatidiaCount: 217,
    cellResolution: 64,
    interOmmatidialAngleDeg: 14,
    perEyeFovDeg: 88,
    parallaxBaseline: 4,
    coveragePct: 100,
    lensDistortion: 0.75,
    brightnessVariance: 0.45,
    septumWidth: 0.28,
  });

  for (const preset of COMPOUND_EYE_PRESETS) {
    assert.deepEqual(clampCompoundEyeConfig(preset.config), preset.config);
  }

  // 2. Hexagonal lattice & atlas tile packing
  const layout = buildCompoundEyeLayout(DEFAULT_COMPOUND_EYE_CONFIG, 16 / 9, 2048);
  assert.ok(layout.cells.length >= 25 && layout.cells.length <= 120);
  assert.equal(layout.atlasWidth, layout.atlasCols * layout.effectiveCellRes);
  assert.equal(layout.atlasHeight, layout.atlasRows * layout.effectiveCellRes);
  assert.ok(layout.atlasWidth <= 2048 && layout.atlasHeight <= 2048);

  const seenTiles = new Set<string>();
  let hasCenter = false;
  const gains = new Set<number>();
  for (const cell of layout.cells) {
    assert.ok(cell.tileCol >= 0 && cell.tileCol < layout.atlasCols);
    assert.ok(cell.tileRow >= 0 && cell.tileRow < layout.atlasRows);
    const tileKey = `${cell.tileCol},${cell.tileRow}`;
    assert.equal(seenTiles.has(tileKey), false, `Duplicate atlas tile ${tileKey}`);
    seenTiles.add(tileKey);
    if (cell.ix === 0 && cell.iy === 0) hasCenter = true;
    gains.add(Number(cell.brightnessGain.toFixed(4)));
  }
  assert.equal(hasCenter, true, 'Center optical ommatidium (0,0) must exist');
  assert.ok(gains.size > 10, 'Per-ommatidium brightness variance should produce distinct gains');
  assert.ok(ommatidiumHash01(1, 2) >= 0 && ommatidiumHash01(1, 2) < 1);

  // Max texture dimension cap cleanly downscales cell resolution when tight
  const capped = buildCompoundEyeLayout({ ommatidiaCount: 169, cellResolution: 64, coveragePct: 100 }, 16 / 9, 512);
  assert.ok(capped.atlasWidth <= 512 && capped.atlasHeight <= 512);
  assert.ok(capped.effectiveCellRes < 64);

  // Coverage radius shrinks spatial extent smoothly
  const narrow = buildCompoundEyeLayout({ ommatidiaCount: 49, coveragePct: 45 }, 16 / 9, 2048);
  const full = buildCompoundEyeLayout({ ommatidiaCount: 49, coveragePct: 100 }, 16 / 9, 2048);
  const maxR = (l: typeof narrow) =>
    Math.max(...l.cells.map((c) => Math.hypot(c.centerX / l.aspect, c.centerY)));
  assert.ok(maxR(narrow) < maxR(full), 'Lower coveragePct must restrict dome radius');

  // 3. Genuine multi-viewpoint 3D world pose divergence + parallax
  const centerCell = layout.cells.find((c) => c.ix === 0 && c.iy === 0)!;
  const edgeCell = layout.cells.find((c) => c.ix !== 0 && c.iy !== 0)!;
  assert.ok(centerCell && edgeCell);
  assert.notEqual(centerCell.yawOffsetRad, edgeCell.yawOffsetRad);
  assert.notEqual(centerCell.pitchOffsetRad, edgeCell.pitchOffsetRad);

  const poseCenter = computeOmmatidiumWorldPose(
    [0, 20, 0],
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
    centerCell,
    0.8,
    34,
    25,
  );
  const poseEdge = computeOmmatidiumWorldPose(
    [0, 20, 0],
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
    edgeCell,
    0.8,
    34,
    25,
  );
  const eyeSeparation = Math.hypot(
    poseEdge.position[0] - poseCenter.position[0],
    poseEdge.position[1] - poseCenter.position[1],
    poseEdge.position[2] - poseCenter.position[2],
  );
  assert.ok(eyeSeparation > 0.05, 'Edge ommatidium pupil must displace in 3D space for parallax');

  const dirC = [
    poseCenter.lookAt[0] - poseCenter.position[0],
    poseCenter.lookAt[1] - poseCenter.position[1],
    poseCenter.lookAt[2] - poseCenter.position[2],
  ];
  const dirE = [
    poseEdge.lookAt[0] - poseEdge.position[0],
    poseEdge.lookAt[1] - poseEdge.position[1],
    poseEdge.lookAt[2] - poseEdge.position[2],
  ];
  const dot =
    (dirC[0] * dirE[0] + dirC[1] * dirE[1] + dirC[2] * dirE[2]) /
    (Math.hypot(...dirC) * Math.hypot(...dirE));
  assert.ok(dot < 0.999, 'Edge ommatidium optical axis must tilt away from central axis');
  assert.ok(Math.abs(Math.hypot(...poseEdge.up) - 1) < 1e-5);
  assert.equal(poseEdge.fovDeg, 34);

  // 4. UI descriptors & persistence integration
  const sectors = buildCameraRadialSectors('compoundEye');
  const compoundSector = sectors.find((s) => s.id === 'cam:compoundEye');
  assert.ok(compoundSector && compoundSector.active);

  const joyProfile = resolveJoystickStyleProfile('compoundEye', 'walk_jetpack');
  assert.equal(joyProfile.variant, 'compound_ommatidia');

  const mockStore = new Map<string, string>();
  const origLs = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    saveStoredPrefs({
      autoSaveEnabled: true,
      compoundEye: {
        ...DEFAULT_COMPOUND_EYE_CONFIG,
        ommatidiaCount: 127,
        cellResolution: 12,
        parallaxBaseline: 2.4,
      },
    });
    const prefs = loadStoredPrefs();
    assert.equal(prefs?.compoundEye?.ommatidiaCount, 127);
    assert.equal(prefs?.compoundEye?.cellResolution, 12);
    assert.equal(prefs?.compoundEye?.parallaxBaseline, 2.4);
  } finally {
    if (origLs === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLs;
    }
  }
});

test('Start screen 12 UI design styles & unified independent Light/Dark appearance persistence', () => {
  assert.equal(TITLE_UI_STYLE_SPECS.length, 13);
  assert.equal(NEW_FIVE_UI_STYLE_IDS.length, 5);
  assert.equal(COSMIC_FIVE_UI_STYLE_IDS.length, 5);
  assert.equal(DEFAULT_TITLE_APPEARANCE_MODE, 'dark');

  const ids = new Set(TITLE_UI_STYLE_SPECS.map((s) => s.id));
  const shortLabels = new Set(TITLE_UI_STYLE_SPECS.map((s) => s.shortLabel));
  assert.equal(ids.size, 13);
  assert.equal(shortLabels.size, 13);

  for (const styleId of [...NEW_FIVE_UI_STYLE_IDS, ...COSMIC_FIVE_UI_STYLE_IDS]) {
    assert.ok(ids.has(styleId), `Missing style id ${styleId}`);
  }

  // Every color-block theme must expose both dark and light tokens
  for (const theme of START_COLOR_BLOCK_THEMES) {
    assert.ok(theme.surfaceClass.length > 0 && theme.lightSurfaceClass.length > 0);
    assert.ok(theme.titleClass.length > 0 && theme.lightTitleClass.length > 0);
    assert.ok(theme.indexClass.length > 0 && theme.lightIndexClass.length > 0);
  }

  const mockStore = new Map<string, string>();
  const origLs = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => mockStore.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mockStore.set(k, v);
    },
    removeItem: (k: string) => {
      mockStore.delete(k);
    },
  };
  try {
    // Decoupled: Light/Dark mode persists independently across all 12 styles
    saveTitleAppearanceMode('light');
    assert.equal(loadTitleAppearanceMode(), 'light');

    for (const spec of TITLE_UI_STYLE_SPECS) {
      saveTitleDensityMode(spec.id);
      assert.equal(loadTitleDensityMode(), spec.id);
      assert.equal(loadTitleAppearanceMode(), 'light');
      assert.equal(shouldBootTitle3DEngine('title', false, false), false);
    }

    saveTitleAppearanceMode('dark');
    assert.equal(loadTitleAppearanceMode(), 'dark');
    assert.equal(loadTitleDensityMode(), TITLE_UI_STYLE_SPECS[TITLE_UI_STYLE_SPECS.length - 1].id);

    mockStore.set('metabolism_title_density_mode_v1', 'unknown_legacy_theme');
    assert.equal(loadTitleDensityMode(), DEFAULT_TITLE_DENSITY_MODE);

    mockStore.set('metabolism_title_appearance_mode_v1', 'invalid_mode');
    assert.equal(loadTitleAppearanceMode(), 'dark');
  } finally {
    if (origLs === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLs;
    }
  }
});

test('Procedural galaxy wide-range zoom, 3D perspective projection, and spatial attitude clamps work coherently', () => {
  // 1. Wide-range zoom clamping (0.1x to 20.0x)
  assert.equal(clampGalaxyZoom(0.01), GALAXY_ZOOM_MIN);
  assert.equal(clampGalaxyZoom(0.1), 0.1);
  assert.equal(clampGalaxyZoom(10.0), 10.0);
  assert.equal(clampGalaxyZoom(50.0), GALAXY_ZOOM_MAX);
  assert.equal(clampGalaxyZoom(1.456), 1.46);
  assert.equal(clampGalaxyZoom(GALAXY_ZOOM_DEFAULT), 1.0);

  // 2. Cursor pan projection preserves focal point under cursor
  const viewport = { width: 800, height: 400 };
  const prevPan = { x: 0, y: 0 };
  const cursor = { x: 600, y: 300 }; // offset from center (400, 200)
  const zoomedPan = computeZoomToCursorPan(1.0, 2.0, prevPan, cursor, viewport);
  assert.equal(zoomedPan.x, -200, 'Pan must shift left when zooming into right side');
  assert.equal(zoomedPan.y, -100, 'Pan must shift up when zooming into bottom side');

  // Zooming back out to 1.0x with cursor at center returns pan toward zero
  const resetPan = computeZoomToCursorPan(2.0, 1.0, zoomedPan, { x: 400, y: 200 }, viewport);
  assert.equal(resetPan.x, -100);

  // 3. Focus active system pan centers the targeted planet
  const targetSysPos = { x: 550, y: 280 };
  const currentPan = { x: 20, y: -10 };
  const centeredPan = computeFocusSystemPan(targetSysPos, currentPan, viewport);
  assert.equal(centeredPan.x, 20 - (550 - 400));
  assert.equal(centeredPan.y, -10 - (280 - 200));

  // 4. 3D Perspective Projection tests
  const cx = 400;
  const cy = 200;
  const scale = 300;

  // 4a. Point at origin (0, 0, 0) projects directly to center (cx, cy)
  const centerProj = project3DPointToScreen(0, 0, 0, 0, 0, 0, 0.85, cx, cy, scale);
  assert.equal(centerProj.visible, true);
  assert.equal(Math.round(centerProj.screenX), cx);
  assert.equal(Math.round(centerProj.screenY), cy);

  // 4b. Pure face-on (Pitch 0, Yaw 0): in-plane points (1, 0, 0) and (0, 1, 0)
  const faceOnX = project3DPointToScreen(1, 0, 0, 0, 0, 0, 0.85, cx, cy, scale);
  assert.equal(Math.round(faceOnX.screenX), cx + scale);
  assert.equal(Math.round(faceOnX.screenY), cy);

  // 4c. Edge-on pitch (Pitch -90° / -PI/2): vertical Z axis becomes vertical on screen
  const pitchRad = -Math.PI / 2;
  const edgeOnPoint = project3DPointToScreen(0, 1, 0.5, pitchRad, 0, 0, 0.85, cx, cy, scale);
  assert.equal(edgeOnPoint.visible, true);
  // With pitch -90°, y (in-plane) rotates into depth Z, and z (thickness) rotates towards screen Y
  assert.ok(Math.abs(edgeOnPoint.depth) > 0, 'In-plane point should rotate into depth axis in edge-on view');

  // 4d. Depth perspective scaling: points closer (depth < 0) have higher persp factor than points farther (depth > 0)
  const nearPoint = project3DPointToScreen(0.5, 0, -0.5, 0, 0, 0, 1.0, cx, cy, scale);
  const farPoint = project3DPointToScreen(0.5, 0, 0.5, 0, 0, 0, 1.0, cx, cy, scale);
  assert.ok(nearPoint.persp > farPoint.persp, 'Near points must have higher perspective magnification factor');

  // 5. 3D Attitude clamping & view presets
  assert.ok(GALAXY_3D_VIEW_PRESETS.length >= 5);
  for (const preset of GALAXY_3D_VIEW_PRESETS) {
    assert.ok(preset.pitchDeg >= -90 && preset.pitchDeg <= 90);
    assert.ok(preset.yawDeg >= 0 && preset.yawDeg < 360);
  }

  const clamped3D = clamp3DOrientation({
    pitchDeg: -120, // should clamp to -90
    yawDeg: 400,    // should modulo to 40
    rollDeg: 250,   // should clamp to 180
    diskThickness: 0.99, // should clamp to 0.40
    coreHeight: 1.5,    // should clamp to 0.60
    fov: 5.0,           // should clamp to 1.80
  });
  assert.equal(clamped3D.pitchDeg, -90);
  assert.equal(clamped3D.yawDeg, 40);
  assert.equal(clamped3D.rollDeg, 180);
  assert.equal(clamped3D.diskThickness, 0.40);
  assert.equal(clamped3D.coreHeight, 0.60);
  assert.equal(clamped3D.fov, 1.80);

  // 6. Spiral arm parameter clamping & presets
  assert.equal(GALAXY_PRESETS.length, 6);
  const barred = GALAXY_PRESETS.find((p) => p.id === 'barred_double')!;
  assert.ok(barred, 'Must include reference image double barred spiral');
  assert.equal(barred.armCount, 2);
  assert.equal(barred.armTwist, 3.2);

  const spore = GALAXY_PRESETS.find((p) => p.id === 'spore_five')!;
  assert.ok(spore, 'Must include Spore five-arm preset');
  assert.equal(spore.armCount, 5);

  for (const preset of GALAXY_PRESETS) {
    const clamped = clampArmParameters(preset);
    assert.ok(clamped.armCount >= 1 && clamped.armCount <= 6);
    assert.ok(clamped.armTwist >= 1.0 && clamped.armTwist <= 5.5);
    assert.ok(clamped.armSpread >= 0.04 && clamped.armSpread <= 0.22);
    assert.ok(clamped.coreRadius >= 0.18 && clamped.coreRadius <= 0.50);
  }
});

test('Procedural galaxy morphology modes (Sc, Barred NGC 1300, Elliptical E0-E7, Ring Cartwheel, Irregular Starburst) are fully defined and clampable', () => {
  assert.equal(GALAXY_MORPHOLOGY_SPECS.length, 5);

  const expectedIds = ['spiral_sc', 'barred_ngc1300', 'elliptical_giant', 'ring_collisional', 'irregular_starburst'];
  for (const id of expectedIds) {
    const spec = GALAXY_MORPHOLOGY_SPECS.find((s) => s.id === id);
    assert.ok(spec, `Missing morphology spec for ${id}`);
    assert.ok(spec.name.length > 0);
    assert.ok(spec.astrophysicalCode.length > 0);
  }

  assert.equal(clampMorphologyMode('spiral_sc'), 'spiral_sc');
  assert.equal(clampMorphologyMode('barred_ngc1300'), 'barred_ngc1300');
  assert.equal(clampMorphologyMode('elliptical_giant'), 'elliptical_giant');
  assert.equal(clampMorphologyMode('ring_collisional'), 'ring_collisional');
  assert.equal(clampMorphologyMode('irregular_starburst'), 'irregular_starburst');
  assert.equal(clampMorphologyMode('unknown_mode'), 'spiral_sc', 'Invalid mode should fall back gracefully');
});

test('Self-bootstrapping architecture model computes complete module graph, memory slabs, boolean registers, mechanical RPM, and bottleneck advisories', () => {
  const titleSnap = buildSelfArchitectureSnapshot({
    runtimePhase: 'title',
    seedConfig: { ...DEFAULT_SEED_CONFIG, voxelRadius: 64, waterFill: 0.7 },
  });

  assert.equal(titleSnap.nodes.length, ARCH_MODULE_DEFS.length);
  assert.equal(titleSnap.edges.length, ARCH_EDGE_DEFS.length);
  assert.ok(titleSnap.flywheelRpm > 0, 'Flywheel RPM should be positive on title preview');
  assert.ok(titleSnap.totalEstimatedMemoryBytes > 0);
  const slabSum = titleSnap.memorySlabs.reduce((acc, s) => acc + s.bytes, 0);
  assert.equal(slabSum, titleSnap.totalEstimatedMemoryBytes);
  assert.ok(formatBytesCompact(slabSum).includes('MB') || formatBytesCompact(slabSum).includes('KB'));

  // WebGL2 downgrade flips IS_WEBGPU register to 0 and triggers bottleneck advisory
  const downgradedSnap = buildSelfArchitectureSnapshot({
    runtimePhase: 'playing',
    seedConfig: DEFAULT_SEED_CONFIG,
    backendInfo: {
      backend: 'WebGL2',
      gpuTier: 'integrated',
      navigatorGpuAvailable: false,
      webgpuAttempted: true,
      isDowngraded: true,
      downgradeSeverity: 'warn',
      downgradeReason: 'WebGPU unavailable',
      adapterLabel: 'Mesa WebGL2',
      adapterVendor: 'Mesa',
      adapterArchitecture: '-',
      isCompatibilityMode: false,
      isSoftwareRenderer: false,
      gpuTimestampSupported: false,
      gpuTimestampSource: '不可用 (仅CPU提交计时)',
      maxTextureDim: 4096,
    },
  });

  const webgpuReg = downgradedSnap.booleanRegisters.find((r) => r.id === 'reg_webgpu')!;
  assert.equal(webgpuReg.bit, 0);
  const backendGate = downgradedSnap.logicGates.find((g) => g.id === 'gate_backend_mux')!;
  assert.equal(backendGate.evaluatesTrue, false);
  assert.ok(
    downgradedSnap.advisories.some((a) => a.id === 'adv_backend_fallback'),
    'WebGL2 fallback must emit backend advisory',
  );

  // Mechanical clutch decoupling when all SPH fluid subsystems are switched off
  const decoupledSnap = buildSelfArchitectureSnapshot({
    runtimePhase: 'playing',
    sandboxConfig: {
      simPaused: false,
      simSubsystems: {
        waterFluid: false,
        magmaFluid: false,
        steamFluid: false,
      },
    },
  });
  const fluidNode = decoupledSnap.nodes.find((n) => n.id === 'sph_multiphase_fluid')!;
  assert.equal(fluidNode.mechanical.engaged, false);
  assert.equal(fluidNode.mechanical.rpm, 0);
  assert.equal(decoupledSnap.enabledSubsystems, decoupledSnap.totalSubsystems - 3);

  // Pausing simulation halts main flywheel RPM while leaving UI bootstrap active
  const pausedSnap = buildSelfArchitectureSnapshot({
    runtimePhase: 'playing',
    sandboxConfig: { simPaused: true },
  });
  assert.equal(pausedSnap.flywheelRpm, 0);
  const pauseReg = pausedSnap.booleanRegisters.find((r) => r.id === 'reg_paused')!;
  assert.equal(pauseReg.bit, 1);

  // Hot subsystem profiling triggers critical severity & actionable advisory
  const perfHot = createDefaultPerfSnapshot();
  perfHot.frameTimeMs = 24.0;
  perfHot.fps = 41;
  perfHot.subsystems = perfHot.subsystems.map((s) =>
    s.id === 'fvmFlux'
      ? { ...s, avgActiveMs: 9.2, currentMs: 9.4, sharePct: 38.3, active: true, workloadLabel: '4096 cells' }
      : s,
  );
  const hotSnap = buildSelfArchitectureSnapshot({
    runtimePhase: 'playing',
    perfSnapshot: perfHot,
    telemetry: { fps: 41, frameTimeMs: 24.0 },
  });
  assert.equal(hotSnap.hottestNodeId, 'eulerian_fvm_hypergraph');
  const fvmNode = hotSnap.nodes.find((n) => n.id === 'eulerian_fvm_hypergraph')!;
  assert.equal(fvmNode.severity, 'critical');
  assert.ok(hotSnap.advisories.some((a) => a.toggleSubsystemId === 'fvmFlux'));
});

test('Planet preview algorithms catalog and expanded seed parameter limits are valid and distinct', () => {
  assert.equal(PLANET_PREVIEW_ALGORITHMS.length, 6);
  const ids = new Set(PLANET_PREVIEW_ALGORITHMS.map((a) => a.id));
  assert.equal(ids.size, 6, 'All 6 preview algorithm IDs must be unique');

  for (const alg of PLANET_PREVIEW_ALGORITHMS) {
    assert.ok(alg.label.length >= 2);
    assert.ok(alg.shortLabel.length >= 2);
    assert.ok(alg.desc.length >= 6);
    assert.ok(/^#[0-9a-f]{6}$/i.test(alg.accentHex), `Invalid accent color ${alg.accentHex}`);
  }

  // Verify enlarged parameter limits cover all exposed seed fields and stay well-ordered
  const requiredFields = [
    'radius',
    'voxelRadius',
    'continentAmp',
    'ridgeAmp',
    'ridgeFreq',
    'waterFill',
    'craterCount',
    'craterDepth',
    'caveDensity',
    'crystalRichness',
  ] as const;

  for (const key of requiredFields) {
    const bounds = PLANET_SEED_PARAM_LIMITS[key];
    assert.ok(bounds.max > bounds.min, `${key} max must exceed min`);
    assert.ok(
      DEFAULT_SEED_CONFIG[key] >= bounds.min && DEFAULT_SEED_CONFIG[key] <= bounds.max,
      `Default ${key} (${DEFAULT_SEED_CONFIG[key]}) must fit inside [${bounds.min}, ${bounds.max}]`,
    );
  }

  assert.ok(PLANET_SEED_PARAM_LIMITS.radius.max >= 100000);
  assert.ok(PLANET_SEED_PARAM_LIMITS.voxelRadius.max >= 500000000);
  assert.ok(PLANET_SEED_PARAM_LIMITS.ridgeAmp.max >= 24);
  assert.ok(PLANET_SEED_PARAM_LIMITS.waterFill.max >= 5.0);
  assert.ok(PLANET_SEED_PARAM_LIMITS.craterCount.max >= 120);
});

test('Sci-fi command toys cover all 5 render techniques, octree spatial culling, SDF evaluation, starship game step, and terminal commands', () => {
  // 1. All 5 speed-selection render technologies exist with distinct IDs
  assert.equal(SCIFI_RENDER_TECHS.length, 5);
  const techIds = new Set(SCIFI_RENDER_TECHS.map((t) => t.id));
  assert.deepEqual(
    [...techIds].sort(),
    ['heightfield_vct', 'impostor_octree', 'point_splat', 'sdf_raymarch', 'sprite_stack'],
  );

  // 2. Octree frustum culling discards out-of-frustum items accurately
  const game = createInitialSpaceGameState('SCI-TEST', 460, 216, 'playing');
  const tightFrustum = { minX: -25, maxX: 25, minY: -25, maxY: 25, minZ: -45, maxZ: 45 };
  const cullRes = cullOctreeAsteroids(game.octreeItems, tightFrustum);
  assert.ok(cullRes.culledCount > 0, 'Octree culling should discard distant out-of-frustum impostors');
  assert.equal(cullRes.visible.length + cullRes.culledCount, game.octreeItems.length);
  assert.ok(cullRes.testedNodes > 1);

  // 3. Analytical SDF returns negative inside ship/asteroid and positive far outside
  const insideShip = evalMiniSpaceSdf(0, 0, 0, 0, 0, 0, 0);
  assert.equal(insideShip.material, 'ship');
  assert.ok(insideShip.dist < 0, `Expected negative SDF inside ship fuselage, got ${insideShip.dist}`);
  const farSpace = evalMiniSpaceSdf(10, 10, 10, 0, 0, 0, 0);
  assert.equal(farSpace.material, 'none');
  assert.ok(farSpace.dist > 5);

  // 4. Heightfield raymarch elevation responds to ridgeAmp parameter
  const flatH = evalMiniTerrainRaymarchHeight(1.2, 0.5, { ...DEFAULT_SEED_CONFIG, ridgeAmp: 0.2, continentAmp: 0.5 });
  const spikyH = evalMiniTerrainRaymarchHeight(1.2, 0.5, { ...DEFAULT_SEED_CONFIG, ridgeAmp: 14.0, continentAmp: 4.0 });
  assert.notEqual(flatH, spikyH);

  // 5. Starship mini-game physics advances ship, spawns bullets, and updates telemetry
  const startShipX = game.ship.x;
  stepSpaceGame(
    game,
    { turnLeft: false, turnRight: false, thrust: true, brake: false, fire: true, boost: false },
    0.04,
    460,
    216,
  );
  assert.equal(game.bullets.length, 1, 'Firing input must emit a plasma bolt');
  assert.ok(game.ship.vx !== 0 || game.ship.vy !== 0 || game.ship.x !== startShipX);

  const metrics = computeScifiTelemetryMetrics(DEFAULT_SEED_CONFIG, 1.0, 1.0, 1.0, 1.8, 0.2);
  assert.ok(metrics.reactorLoadPct >= 12 && metrics.reactorLoadPct <= 99);
  assert.equal(metrics.waveformSamples.length, 36);

  // 6. Mini-computer command execution
  const techCmd = runScifiTerminalCommand('tech 2', {
    config: DEFAULT_SEED_CONFIG,
    gravityScale: 1.0,
    gpuBackendName: 'WebGPU',
    activeTech: 'sprite_stack',
    gameScore: 0,
  });
  assert.equal(techCmd.switchTech, 'sdf_raymarch');

  const gravCmd = runScifiTerminalCommand('grav 0.38', {
    config: DEFAULT_SEED_CONFIG,
    gravityScale: 1.0,
    gpuBackendName: 'WebGPU',
    activeTech: 'sdf_raymarch',
    gameScore: 120,
  });
  assert.equal(gravCmd.setGravity, 0.38);

  // 7. Long-term hangar upgrades, multi-barrel weapon firing, overdrive nova & fused command routing
  assert.equal(HANGAR_UPGRADES.length, 5);
  let career = getDefaultScifiCareerSave();
  career = { ...career, credits: 500 };
  const weaponCost = getUpgradeCost('weapon', career.upgrades.weapon);
  assert.ok(weaponCost > 0);
  const bought = buyHangarUpgrade(career, 'weapon');
  assert.equal(bought.purchased, true);
  assert.equal(bought.next.upgrades.weapon, 2);
  assert.equal(bought.next.credits, 500 - weaponCost);

  // Level-3 weapon + wingman spawns 3-way volley + wingman bolt
  const armed = createInitialSpaceGameState(
    'ARMED-01',
    480,
    228,
    'playing',
    { ...bought.next.upgrades, weapon: 3, wingman: 1 },
  );
  assert.equal(armed.maxShield, 100);
  stepSpaceGame(
    armed,
    { turnLeft: false, turnRight: false, thrust: false, brake: false, fire: true, boost: false },
    0.04,
    480,
    228,
    { upgrades: { ...bought.next.upgrades, weapon: 3, wingman: 1 } },
  );
  assert.ok(armed.bullets.length >= 3, `Expected 3-way spread volley, got ${armed.bullets.length}`);

  // Overdrive Nova clears enemy bullets when charged to 100
  armed.overdriveCharge = 100;
  armed.enemyBullets.push({ x: 100, y: 100, vx: 10, vy: 10, life: 2, radius: 3 });
  const firedNova = triggerOverdriveNova(armed);
  assert.equal(firedNova, true);
  assert.equal(armed.enemyBullets.length, 0);
  assert.equal(armed.overdriveCharge, 0);

  // Terminal supports fused mode & hangar/nova commands
  const fusedCmd = runScifiTerminalCommand('tech 0', {
    config: DEFAULT_SEED_CONFIG,
    gravityScale: 1.0,
    gpuBackendName: 'WebGPU',
    activeTech: 'sprite_stack',
    gameScore: 0,
    careerCredits: 500,
  });
  assert.equal(fusedCmd.switchTech, 'fused');
  assert.equal(
    runScifiTerminalCommand('hangar', {
      config: DEFAULT_SEED_CONFIG,
      gravityScale: 1.0,
      gpuBackendName: 'WebGPU',
      activeTech: 'fused',
      gameScore: 0,
    }).openHangar,
    true,
  );
  assert.equal(
    runScifiTerminalCommand('wgsl', {
      config: DEFAULT_SEED_CONFIG,
      gravityScale: 1.0,
      gpuBackendName: 'WebGPU',
      activeTech: 'fused',
      gameScore: 0,
    }).switchGame,
    'wgsl_wire3d',
  );
});

test('WGSL 3D wireframe space exploration supports warp travel, planet landing, 3D combat, and Orbital Defense grid progression', () => {
  // 1. WGSL shader syntax contract
  assert.ok(WIREFRAME_SPACE_WGSL.includes('@vertex'));
  assert.ok(WIREFRAME_SPACE_WGSL.includes('@fragment'));
  assert.ok(WIREFRAME_SPACE_WGSL.includes('vsMain'));
  assert.ok(WIREFRAME_SPACE_WGSL.includes('fsMain'));

  // 2. 3D Wireframe Cruise, Firing & Vertex Buffer generation
  const w3 = createInitialWire3dState(DEFAULT_SEED_CONFIG.seed);
  assert.equal(w3.mode, 'cruise');
  assert.ok(w3.enemies.length >= 2);
  const idleInput = {
    yawLeft: false,
    yawRight: false,
    pitchUp: false,
    pitchDown: false,
    thrustForward: false,
    brake: false,
    fire: false,
  };
  stepWire3dSpaceGame(w3, { ...idleInput, fire: true, thrustForward: true }, 0.04, DEFAULT_SEED_CONFIG.seed);
  assert.ok(w3.bolts.length >= 1, 'Firing in 3D cruise spawns wireframe laser bolt');
  const cruiseVerts = buildWire3dFrameVertices(w3, DEFAULT_SEED_CONFIG, 2.0);
  assert.ok(cruiseVerts.vertexCount > 100, '3D scene must emit non-empty wireframe line vertices');

  // 3. Planetary Surface Descent & Safe Landing Survey Reward
  assert.equal(startWire3dLanding(w3), true);
  assert.equal(w3.mode, 'landing');
  const landVerts = buildWire3dFrameVertices(w3, DEFAULT_SEED_CONFIG, 2.0);
  assert.ok(landVerts.vertexCount > 80, 'Landing mode must build procedural wireframe terrain grid');
  // Position right above pad with gentle descent speed and step onto touchdown
  w3.lander.x = 0;
  w3.lander.z = 0;
  w3.lander.altitude = 0.1;
  w3.lander.vy = -3.0;
  stepWire3dSpaceGame(w3, { ...idleInput, thrustForward: true }, 0.05, DEFAULT_SEED_CONFIG.seed);
  assert.equal(w3.mode, 'landed');
  assert.ok(w3.unbankedCredits >= 55, 'Safe surface touchdown must award planetary survey bounty');
  assert.equal(liftoffWire3dFromPlanet(w3), true);
  assert.equal(w3.mode, 'cruise');

  // 4. Interstellar Warp Travel advances to new Star System
  const prevIdx = w3.systemIndex;
  assert.equal(engageWire3dWarp(w3), true);
  assert.equal(w3.mode, 'warp');
  for (let i = 0; i < 40; i++) {
    stepWire3dSpaceGame(w3, idleInput, 0.05, DEFAULT_SEED_CONFIG.seed);
    if (w3.mode === 'cruise') break;
  }
  assert.equal(w3.mode, 'cruise');
  assert.ok(w3.systemIndex > prevIdx, 'Completing hyperjump arrives at destination star system');

  // 5. Wire3d upgrades
  const c3 = { ...getDefaultWire3dCareer(), credits: 200 };
  const up3 = buyWire3dUpgrade(c3, 'laser');
  assert.equal(up3.purchased, true);
  assert.equal(up3.next.upgrades.laser, 2);

  // 6. Orbital Defense Matrix placement, upgrade, and combat resolution
  const grid = createInitialOrbitalDefenseState(DEFAULT_SEED_CONFIG.seed);
  grid.selectedTool = 'laser';
  const startUnits = grid.units.length;
  assert.equal(interactOrbitalGridCell(grid, 2, 2), true);
  assert.equal(grid.units.length, startUnits + 1);
  // Clicking same cell upgrades unit to Lv 2
  assert.equal(interactOrbitalGridCell(grid, 2, 2), true);
  assert.equal(grid.units.find((u) => u.col === 2 && u.row === 2)?.level, 2);
  // Spawn hostile in row 2 and step until shot fires
  grid.hostiles.push({ id: 999, row: 2, x: 5.5, speed: 0.3, hp: 3, maxHp: 3, kind: 'raider', hitFlash: 0 });
  for (let i = 0; i < 20; i++) {
    stepOrbitalDefense(grid, 0.05);
  }
  assert.ok(grid.shots.length > 0 || grid.killsRun > 0, 'Laser turret in row 2 must engage incoming hostile');
});

test('WebGPU infinite fractal planet raymarcher handles multi-scale units (万公里->厘米), 6DoF dive, biota sampling, and WGSL/SW shaders', () => {
  // 1. WGSL shader syntax & procedural SDF contract
  assert.ok(FRACTAL_PLANET_WGSL.includes('@vertex'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('@fragment'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('fbmSphere'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('sampleMicroBiotaSdf'));

  // 2. Dynamic Scale Bar transitions cleanly across 万公里 -> 公里 -> 米 -> 厘米 + all 5 LOD tiers
  const sSpace = computeDynamicScaleBar(35_000_000);
  assert.equal(sSpace.unitLabel, '万公里');
  assert.equal(sSpace.tierId, 'deep_space_halo');
  assert.equal(sSpace.octaves, 3);

  const sOrbit = computeDynamicScaleBar(450_000);
  assert.equal(sOrbit.unitLabel, '公里');
  assert.equal(sOrbit.tierId, 'orbital_continents');
  assert.equal(sOrbit.octaves, 7);

  const sCanyon = computeDynamicScaleBar(2_500);
  assert.equal(sCanyon.unitLabel, '公里');
  assert.equal(sCanyon.tierId, 'low_canyons');
  assert.equal(sCanyon.octaves, 11);

  const sRock = computeDynamicScaleBar(48);
  assert.equal(sRock.unitLabel, '米');
  assert.equal(sRock.tierId, 'surface_rocks_fissures');
  assert.equal(sRock.octaves, 14);

  const sMicro = computeDynamicScaleBar(0.18);
  assert.equal(sMicro.unitLabel, '厘米');
  assert.equal(sMicro.tierId, 'micro_biota');
  assert.equal(sMicro.octaves, 18);
  assert.ok(sMicro.scaleBarWidthPct >= 28 && sMicro.scaleBarWidthPct <= 80);

  // 3. 6DoF camera dive, infinite shrink/expand, look rotation & optical laser
  const st = createInitialFractalFlightState();
  const startAlt = st.altitudeMeters;
  shrinkObserverStep(st, 0.01);
  assert.ok(st.altitudeMeters < startAlt * 0.02);
  shrinkObserverStep(st, 0.0001);
  assert.ok(st.altitudeMeters < 10 && st.altitudeMeters >= 0.006, 'Observer shrink should reach centimeter micro scale smoothly');

  expandObserverStep(st, 1_000_000);
  assert.ok(st.altitudeMeters > 100_000, 'Expand step pulls observer cleanly back to space');

  triggerFractalLaser(st);
  assert.ok(st.laserTimer > 0.3);

  const fwdBefore = [...st.forward];
  applyCameraLookDelta6DoF(st, 0.15, -0.08);
  assert.notDeepEqual(st.forward, fwdBefore);

  stepFractalFlight6DoF(
    st,
    {
      yawLeft: true,
      yawRight: false,
      pitchUp: false,
      pitchDown: false,
      rollLeft: false,
      rollRight: false,
      throttleForward: true,
      throttleReverse: false,
      boost: false,
      fireLaser: false,
    },
    0.04,
    false,
  );
  assert.ok(st.timeSec > 0);

  // 4. Procedural terrain & micro biota sampler activates fissures/flora at high octave depth
  const farSample = sampleSphericalFbmTerrain(0.3, 0.7, 0.6, 2, 123);
  assert.equal(farSample.fissure, 0);
  assert.equal(farSample.floraDensity, 0);
  const closeSample = sampleSphericalFbmTerrain(0.3, 0.7, 0.6, 14, 123);
  assert.ok(Number.isFinite(closeSample.elevation) && Number.isFinite(closeSample.ridge));

  // 5. Software raymarch fallback renders varied fractal relief across orbital, canyon, and centimeter views
  const swBuf = { width: 48, height: 27, data: new Uint8ClampedArray(48 * 27 * 4) } as unknown as ImageData;
  st.altitudeMeters = 4_200_000;
  renderFractalPlanetSoftware(swBuf, st, DEFAULT_SEED_CONFIG);
  assert.equal(swBuf.data[3], 255);

  const countColorVariance = (arr: Uint8ClampedArray) => {
    let minLuma = 999;
    let maxLuma = -1;
    for (let i = 0; i < arr.length; i += 4) {
      const l = arr[i] * 0.3 + arr[i + 1] * 0.59 + arr[i + 2] * 0.11;
      if (l < minLuma) minLuma = l;
      if (l > maxLuma) maxLuma = l;
    }
    return maxLuma - minLuma;
  };

  // Zoom to canyon scale (500 m) and centimeter scale (0.12 m) looking downward -> rich terrain relief contrast!
  const downDir: [number, number, number] = [0, -1, 0];
  st.dir = [0, 1, 0];
  st.forward = downDir;
  st.right = [1, 0, 0];
  st.up = [0, 0, -1];
  st.altitudeMeters = 500;
  renderFractalPlanetSoftware(swBuf, st, DEFAULT_SEED_CONFIG);
  assert.ok(countColorVariance(swBuf.data) > 25, 'Low-altitude canyon zoom must render multi-octave fractal contrast');

  st.altitudeMeters = 0.12;
  renderFractalPlanetSoftware(swBuf, st, DEFAULT_SEED_CONFIG);
  assert.ok(countColorVariance(swBuf.data) > 20, 'Centimeter zoom must render crisp cascade fractal micro-relief contrast');

  // Verify ENU local projection keeps downward gaze negative-Y even at south hemisphere dir = [0, -1, 0]
  const southEnu = computePlanetLocalEnuBasis([0, -1, 0]);
  const southLookLocal = projectVectorToLocalEnu([0, 1, 0], southEnu);
  assert.ok(southLookLocal[1] < -0.99, 'Inward gaze at south pole must map to downward -Y in ENU tangent space');

  // Verify cascade uniform parameters keep finite sub-mm phase values across extreme zoom
  const cascadeMeta = computeCascadeUniformParams(st);
  assert.ok(Number.isFinite(cascadeMeta.relXHi) && Number.isFinite(cascadeMeta.baseToLocal));

  // 6. Terminal command routing to cartridge 04
  const termCmd = runScifiTerminalCommand('fractal', {
    config: DEFAULT_SEED_CONFIG,
    gravityScale: 1.0,
    gpuBackendName: 'WebGPU',
    activeTech: 'fused',
    gameScore: 0,
  });
  assert.equal(termCmd.switchGame, 'fractal_planet');
});

test('Fractal starship cockpit telemetry spawns stationary, renders stars/galaxies/multi-planets, warps/slews cleanly, and fires 3D perspective wing lasers', () => {
  assert.ok(FRACTAL_PLANET_WGSL.includes('evalSpiralGalaxy'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('evalFractalStar'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('traceFractalPlanetBody'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('evalPerspectiveDualLasers'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('evalOrbitalWorldCosmos'));

  assert.equal(FRACTAL_CELESTIAL_BODIES.length, 6);

  const st = createInitialFractalFlightState();
  const idleInput = {
    yawLeft: false,
    yawRight: false,
    pitchUp: false,
    pitchDown: false,
    rollLeft: false,
    rollRight: false,
    throttleForward: false,
    throttleReverse: false,
    boost: false,
    fireLaser: false,
  };

  // Stationary spawn: speed must be 0 on boot
  const initTel = computeFractalFlightTelemetry(st, idleInput, 'kronos');
  assert.equal(initTel.speedMps, 0);
  assert.equal(initTel.formattedSpeed, '0.0 m/s');
  assert.equal(initTel.radarBlips.length, 6);
  assert.ok(Number.isFinite(initTel.pitchDeg) && Number.isFinite(initTel.rollDeg));

  // Slew toward ringed giant Kronos-IX -> angular offset must collapse near 0 deg
  slewShipTowardCelestialBody(st, 'kronos', 1.0);
  const slewedTel = computeFractalFlightTelemetry(st, idleInput, 'kronos');
  const kronosBlip = slewedTel.radarBlips.find((b) => b.id === 'kronos');
  assert.ok(kronosBlip && kronosBlip.angularOffDeg < 2.0, 'Slew must center target body in boresight');

  // Warp to ringed giant Kronos-IX and verify world orbital pos + rendered contrast
  warpShipToCelestialBody(st, 'kronos');
  assert.equal(st.focusedBodyId, 'kronos');
  const kronosWorldPos = computeOrbitalWorldPos(st);
  assert.ok(Math.hypot(kronosWorldPos[0], kronosWorldPos[1], kronosWorldPos[2]) > 5);

  const swBuf = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  renderFractalPlanetSoftware(swBuf, st, DEFAULT_SEED_CONFIG);
  let maxPix = 0;
  for (let i = 0; i < swBuf.data.length; i += 4) {
    maxPix = Math.max(maxPix, swBuf.data[i], swBuf.data[i + 1], swBuf.data[i + 2]);
  }
  assert.ok(maxPix > 120, 'Warping to Kronos-IX must render bright ringed gas giant & cosmos');

  // Verify deep-space view looking at spiral galaxy Andromeda-F renders non-black fractal structure
  warpShipToCelestialBody(st, 'andromeda');
  renderFractalPlanetSoftware(swBuf, st, DEFAULT_SEED_CONFIG);
  let galLumaSum = 0;
  for (let i = 0; i < swBuf.data.length; i += 4) {
    galLumaSum += swBuf.data[i] + swBuf.data[i + 1] + swBuf.data[i + 2];
  }
  assert.ok(galLumaSum > 8000, 'Andromeda-F fractal spiral galaxy must render luminous arms & bulge');

  // Verify 3D perspective dual wing lasers add bright left/right beams converging at center
  const baseBuf = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  const laserBuf = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  st.laserTimer = 0;
  renderFractalPlanetSoftware(baseBuf, st, DEFAULT_SEED_CONFIG);
  triggerFractalLaser(st);
  renderFractalPlanetSoftware(laserBuf, st, DEFAULT_SEED_CONFIG);

  // Bottom-left and bottom-right quadrants near laser convergence must gain intensity when firing
  let bottomLeftDelta = 0;
  let bottomRightDelta = 0;
  for (let py = 22; py < 36; py++) {
    for (let px = 0; px < 64; px++) {
      const idx = (py * 64 + px) * 4;
      const d = (laserBuf.data[idx + 2] - baseBuf.data[idx + 2]) + (laserBuf.data[idx + 1] - baseBuf.data[idx + 1]);
      if (px < 30) bottomLeftDelta += d;
      if (px > 34) bottomRightDelta += d;
    }
  }
  assert.ok(bottomLeftDelta > 400 && bottomRightDelta > 400, 'Perspective lasers must emit from both left and right cockpit wings');

  // P0 #1-#3 WGSL spec & shader feature invariants: zero raw normalize(), valid smoothstep, shadow/prominence helpers
  assert.ok(!/\bnormalize\s*\(/.test(FRACTAL_PLANET_WGSL), 'WGSL must route all vectors through safeNorm');
  assert.ok(FRACTAL_PLANET_WGSL.includes('tracePlanetSoftShadow'));
  assert.ok(FRACTAL_PLANET_WGSL.includes('traceCascadeSoftShadow'));

  // P0 #3: Speed normalization + dynamic FOV widening & telemetry propagation
  assert.equal(computeShipSpeedNorm(0), 0);
  const subNorm = computeShipSpeedNorm(25_000);
  const relNorm = computeShipSpeedNorm(25_000_000);
  assert.ok(subNorm > 0.3 && relNorm > subNorm && relNorm <= 1.0);

  const fovSt = createInitialFractalFlightState();
  const baseFov = computeDynamicFovScale(fovSt);
  assert.ok(Math.abs(baseFov - 0.72) < 1e-6);
  fovSt.shipSpeedMps = 40_000_000;
  const speedFov = computeDynamicFovScale(fovSt);
  assert.ok(speedFov > baseFov + 0.05, 'High velocity must widen dynamic FOV');
  triggerFractalLaser(fovSt);
  const recoilFov = computeDynamicFovScale(fovSt);
  assert.ok(recoilFov > speedFov, 'Laser firing pulse must briefly widen recoil FOV');
  const warpTel = computeFractalFlightTelemetry(fovSt, idleInput, 'kronos');
  assert.ok(warpTel.speedNorm > 0.8 && warpTel.fovDeg > 75);

  // P0 #1-#3 software fallback renders atmospheric glow, star prominences, and relativistic streaks cleanly
  const streakBase = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  const streakFast = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  const deepSt = createInitialFractalFlightState();
  warpShipToCelestialBody(deepSt, 'andromeda');
  deepSt.warpTimer = 0;
  deepSt.shipSpeedMps = 0;
  renderFractalPlanetSoftware(streakBase, deepSt, DEFAULT_SEED_CONFIG);
  deepSt.shipSpeedMps = 60_000_000;
  renderFractalPlanetSoftware(streakFast, deepSt, DEFAULT_SEED_CONFIG);
  let streakDiff = 0;
  for (let i = 0; i < streakFast.data.length; i += 4) {
    streakDiff += Math.abs(streakFast.data[i + 2] - streakBase.data[i + 2]);
  }
  assert.ok(streakDiff > 500, 'High velocity warp must produce peripheral starlight speed streaks');

  const starBuf = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  warpShipToCelestialBody(deepSt, 'helios');
  deepSt.warpTimer = 0;
  deepSt.shipSpeedMps = 0;
  renderFractalPlanetSoftware(starBuf, deepSt, DEFAULT_SEED_CONFIG);
  let starWarm = 0;
  for (let i = 0; i < starBuf.data.length; i += 4) {
    if (starBuf.data[i] > 200 && starBuf.data[i + 1] > 110) starWarm += 1;
  }
  assert.ok(starWarm > 15, 'Helios-Prime must render solar plasma & coronal prominence glow');

  // Gravitational-lensing FTL warp streaks halo & FOV distortion post-processing pipeline
  assert.ok(FRACTAL_WARP_POST_WGSL.includes('fsPostMain'));
  assert.ok(FRACTAL_WARP_POST_WGSL.includes('textureSampleLevel'));
  assert.ok(!/\bnormalize\s*\(/.test(FRACTAL_WARP_POST_WGSL), 'Post WGSL must stay normalize-free');

  const warpSt = createInitialFractalFlightState();
  assert.equal(computeWarpFieldStrength(warpSt), 0);
  triggerFractalWarpPulse(warpSt);
  const peakWarp = computeWarpFieldStrength(warpSt);
  assert.ok(peakWarp > 0.7, `Triggered warp pulse should engage lensing post-process (got ${peakWarp})`);
  const warpTelemetry = computeFractalFlightTelemetry(warpSt, idleInput, 'kronos');
  assert.equal(warpTelemetry.isWarping, true);
  assert.ok(warpTelemetry.fovDeg >= 82, `Warp lensing must dynamically widen FOV (got ${warpTelemetry.fovDeg})`);

  const calmFrame = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  const lensFrame = { width: 64, height: 36, data: new Uint8ClampedArray(64 * 36 * 4) } as unknown as ImageData;
  warpShipToCelestialBody(warpSt, 'kronos');
  warpSt.warpTimer = 0;
  renderFractalPlanetSoftware(calmFrame, warpSt, DEFAULT_SEED_CONFIG);
  warpSt.warpTimer = 1.05;
  renderFractalPlanetSoftware(lensFrame, warpSt, DEFAULT_SEED_CONFIG);
  let ringEnergyDelta = 0;
  for (let i = 0; i < lensFrame.data.length; i += 4) {
    ringEnergyDelta +=
      Math.abs(lensFrame.data[i] - calmFrame.data[i]) +
      Math.abs(lensFrame.data[i + 2] - calmFrame.data[i + 2]);
  }
  assert.ok(ringEnergyDelta > 4000, 'Gravitational lensing post-process must distort FOV and add Einstein halo & FTL streaks');

  for (let step = 0; step < 35; step++) {
    stepFractalFlight6DoF(warpSt, idleInput, 0.05, false);
  }
  assert.equal(computeWarpFieldStrength(warpSt), 0, 'Warp lensing pulse must decay cleanly back to 0');
});

test('Geodynamic planetogenesis synthesizes non-Perlin spherical plates, drainage basins, and preserves optional classic_noise mode', () => {
  const geoPlanet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    voxelRadius: 18,
    radius: 13,
    generatorMode: 'geodynamic',
    plateCount: 10,
    mantleConvection: 1.25,
    bombardmentIntensity: 1.1,
  });

  const summary = geoPlanet.getGeodynamicSummary();
  assert.ok(summary !== null, 'Geodynamic planet must expose geodynamic summary');
  assert.equal(summary.plateCount, 10);
  assert.ok(summary.nodeCount >= 2000, `Expected high-density spherical lattice, got ${summary.nodeCount}`);
  assert.ok(summary.continentalFraction > 0.15 && summary.continentalFraction < 0.85, 'Expected balanced continental/oceanic plates');
  assert.ok(summary.peakElevationM > 0.2, 'Subduction/isostasy must form positive mountain relief');
  assert.ok(summary.trenchDepthM > 0.1, 'Divergent/subduction trenches must carve negative basins');
  assert.ok(summary.maxDrainageArea > 20, 'Steepest-descent hydrology must accumulate multi-node river basins');
  assert.ok(summary.faultCorridorCount > 0, 'Shear boundaries must spawn hydrothermal fault dissolution corridors');

  const field = new GeodynamicPlanetaryField({
    seed: 202611,
    radius: 13,
    voxelRadius: 18,
    continentAmp: 2.15,
    ridgeAmp: 2.25,
    ridgeFreq: 2.6,
    craterCount: 4,
    craterDepth: 3.9,
    caveDensity: 1.0,
    crystalRichness: 0.35,
    waterFill: 1.0,
    hasArch: true,
    plateCount: 10,
    mantleConvection: 1.25,
    bombardmentIntensity: 1.1,
    initialEpoch: 'epoch3_tectonic_metabolism',
  });
  const sA = field.evalAt(0, 13.4, 0, 20, 13 / 18, true);
  const sB = field.evalAt(0, 13.4, 0, 20, 13 / 18, true);
  assert.equal(sA.density, sB.density, 'Geodynamic field lookup must be deterministic');
  assert.equal(sA.material, sB.material, 'Geodynamic material classification must be deterministic');
  const sphNorth = field.sampleSphericalFields(0, 1, 0);
  assert.ok(Number.isFinite(sphNorth.elevM), 'Geodynamic spherical LUT elevation must be finite');

  // Optional classic_noise generator stays functional and preserves legacy seed pipeline
  const classicPlanet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    voxelRadius: 18,
    radius: 13,
    generatorMode: 'classic_noise',
  });
  assert.equal(classicPlanet.getGeodynamicSummary(), null, 'Classic FBM mode should not report geodynamic field');
  const rSample = classicPlanet.findSurfaceRadiusAlongRay(0, 1, 0);
  assert.ok(rSample > 7 && rSample < 22, 'Classic noise planet surface radius must stay valid');

  // TS4 seed code round-trips extended generatorMode, epoch, plateCount, convection & bombardment
  const customCfg = {
    ...DEFAULT_SEED_CONFIG,
    generatorMode: 'classic_noise' as const,
    initialEpoch: 'epoch1_magma_ocean' as const,
    plateCount: 14,
    mantleConvection: 1.85,
    bombardmentIntensity: 2.2,
  };
  const encoded4 = encodeSeedCode(customCfg);
  assert.ok(encoded4.startsWith('TS4|'), `Expected TS4| for customized lifecycle/generator seed, got ${encoded4}`);
  const decoded4 = decodeSeedCode(encoded4);
  assert.ok(decoded4 !== null);
  assert.equal(decoded4.generatorMode, 'classic_noise');
  assert.equal(decoded4.initialEpoch, 'epoch1_magma_ocean');
  assert.equal(decoded4.plateCount, 14);
  assert.ok(Math.abs((decoded4.mantleConvection ?? 0) - 1.85) < 0.02);
  assert.ok(Math.abs((decoded4.bombardmentIntensity ?? 0) - 2.2) < 0.02);
});

test('Full planetary lifecycle advances Epoch 0..5, couples FVM/Atmosphere/Thermal state, and classifies explorer env hazards', () => {
  assert.equal(PLANETARY_EPOCHS.length, 6);

  // 1. Stepping from Accretion (Epoch 0) across billions of years cools the core and progresses epochs
  let lc = createInitialLifecycleState('epoch0_accretion', 1.0, 1.0);
  lc.timeScaleGaPerSec = 1.0;
  const initialCoreTw = lc.coreHeatTw;
  const seenEpochs = new Set([lc.epoch]);

  let lastTick = stepPlanetaryLifecycle(
    lc,
    0.05,
    null,
    { waterCount: 0, magmaCount: 180, steamCount: 240, activeVolcanoCount: 4 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  lc = lastTick.state;
  assert.ok(lc.ageGa > 0.06);
  assert.ok(lc.surfaceMeanTempC > 140, 'Accretion/Magma epoch should sustain extreme geothermal heat');

  const runner = new MetabolismSimRunner('planetary_carbon_water');
  const baseSnap = runner.getSummarySnapshot();

  for (let i = 0; i < 65; i++) {
    const fvmMock = {
      ...baseSnap,
      telemetry: {
        ...baseSnap.telemetry,
        meanTempK: 292,
        meanPressureAtm: 1.1,
        totalEntropyProdRate: lc.ageGa > 2.0 ? 0.85 : 0.2,
        meanConcentrations: new Float64Array(
          lc.ageGa > 1.8 ? [0.22, 0.18, 1.2, 0.7, 0.9, 0.05] : [1.8, 0.9, 0.3, 0.02, 0.05, 0.2],
        ),
      },
    };
    lastTick = stepPlanetaryLifecycle(
      lc,
      0.12,
      fvmMock,
      {
        waterCount: lc.ageGa > 1.2 ? 950 : 120,
        magmaCount: lc.ageGa < 0.8 ? 140 : 10,
        steamCount: lc.ageGa < 1.2 ? 220 : 20,
        activeVolcanoCount: lc.ageGa < 2.0 ? 3 : 0,
      },
      DEFAULT_ATMOS_CONFIG,
      DEFAULT_THERMAL_CONFIG,
    );
    lc = lastTick.state;
    seenEpochs.add(lc.epoch);
  }

  assert.ok(lc.coreHeatTw < initialCoreTw * 0.45, 'Core radiogenic heat must decay over deep geological time');
  assert.ok(seenEpochs.has('epoch2_condensation') || seenEpochs.has('epoch3_tectonic_metabolism') || seenEpochs.has('epoch5_senescence'));
  assert.equal(lc.epoch, 'epoch5_senescence', `Expected senescence after >7 Ga evolution, got ${lc.epoch}`);
  assert.ok(lc.chronicle.length >= 2, 'Lifecycle chronicle must record geological epoch transitions');

  // 2. Coupling modulates effective atmosphere & thermal configs when active
  const magmaState = createInitialLifecycleState('epoch1_magma_ocean', 1.6, 1.0);
  const magmaTick = stepPlanetaryLifecycle(
    magmaState,
    0.05,
    null,
    { waterCount: 0, magmaCount: 260, steamCount: 300, activeVolcanoCount: 5 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  assert.ok(magmaTick.effectiveAtmosphere.surfacePressureAtm > DEFAULT_ATMOS_CONFIG.surfacePressureAtm);
  assert.ok(magmaTick.effectiveThermal.coreTempC > DEFAULT_THERMAL_CONFIG.coreTempC);
  assert.ok(magmaTick.volcanismMult > 1.1);

  // 3. Pure physical Explorer Environment evaluation (no quest/RPG logic)
  assert.equal(evaluateExplorerEnvironment(18, 1.0, 21, null).status, 'optimal');
  assert.equal(evaluateExplorerEnvironment(185, 1.4, 10, null).status, 'thermal_hazard');
  assert.equal(evaluateExplorerEnvironment(15, 0.08, 21, null).status, 'hypoxia_low_p');
  assert.equal(evaluateExplorerEnvironment(-48, 1.0, 20, null).status, 'cold_stress');
  const baseProfile = runner.getVoxChemicalProfile(0, 13, 0);
  assert.equal(
    evaluateExplorerEnvironment(34, 1.1, 18, {
      ...baseProfile,
      entropyProdRate: 1.35,
    }).status,
    'acidic_vent',
  );
});

test('Observability Telemetry Bridge: Geodynamic LUT snapshot, tectonic regime classifier, fate descriptors & geodynamics cartography layer', () => {
  const planet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 202607,
    generatorMode: 'geodynamic',
    plateCount: 8,
    mantleConvection: 1.25,
    bombardmentIntensity: 1.0,
    initialEpoch: 'epoch3_tectonic_metabolism',
  });
  const field = planet.getGeodynamicField();
  assert.ok(field !== null, 'Geodynamic field must be present in geodynamic mode');

  const lut = field!.getLutSnapshot();
  assert.equal(lut.width, 128);
  assert.equal(lut.height, 64);
  assert.equal(lut.elevM.length, 128 * 64);
  assert.equal(lut.convergence.length, 128 * 64);
  assert.equal(lut.plumeHeat.length, 128 * 64);
  assert.equal(lut.drainage.length, 128 * 64);
  assert.ok(lut.plates.length === 8);

  // Regime classification across physical extremes
  assert.equal(
    classifyTectonicRegime({
      continental: 0.72,
      convergence: 0.45,
      plumeHeat: 0.1,
      drainage: 2,
      faultShear: 0.05,
    }).regimeLabel,
    '俯冲造山挤压带',
  );
  assert.equal(
    classifyTectonicRegime({
      continental: 0.22,
      convergence: -0.4,
      plumeHeat: 0.1,
      drainage: 1,
      faultShear: 0.05,
    }).regimeLabel,
    '洋脊/裂谷拉张带',
  );
  assert.equal(
    classifyTectonicRegime({
      continental: 0.6,
      convergence: 0.05,
      plumeHeat: 0.75,
      drainage: 3,
      faultShear: 0.1,
    }).regimeLabel,
    '地幔柱热斑羽流',
  );

  // Fate descriptors exist for all outcomes
  assert.ok(PLANETARY_FATE_META.biosphere_equilibrium.label.length > 0);
  assert.ok(PLANETARY_FATE_META.runaway_greenhouse.glyph.length > 0);

  // Geodynamics cartography mode produces non-uniform RGBA projection
  const fluid = new FluidSim();
  const atlas = buildPlanetarySurfaceAtlas(planet, fluid, 64, 32);
  const rgba = renderPlanarMapImageData(120, 60, {
    mode: 'geodynamics',
    projection: 'robinson',
    atlas,
    geodynamicField: field,
    sunDir: [0.6, 0.5, 0.6],
    atmosCfg: DEFAULT_ATMOS_CONFIG,
    thermalCfg: DEFAULT_THERMAL_CONFIG,
    simTimeSec: 1.0,
    centerLonDeg: 0,
    centerLatDeg: 0,
  });
  assert.equal(rgba.length, 120 * 60 * 4);
  let colorSum = 0;
  for (let i = 0; i < rgba.length; i += 4) {
    colorSum += rgba[i] + rgba[i + 1] + rgba[i + 2];
  }
  assert.ok(colorSum > 100000, 'Geodynamics map raster must contain rendered tectonic/plume pixels');

  // Lifecycle degasRate returned in coupling tick
  const lc = createInitialLifecycleState('epoch3_tectonic_metabolism', 1.1, 1.0);
  const tick = stepPlanetaryLifecycle(
    lc,
    0.1,
    null,
    { waterCount: 500, magmaCount: 40, steamCount: 20, activeVolcanoCount: 2 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  assert.ok(Number.isFinite(tick.degasRate) && tick.degasRate > 0);
});

test('Stage P1 Geodynamics & Rheology: post-glacial isostatic rebound, localized unloading, isostasy map mode & subsurface hydrothermal veining', () => {
  // 1. Isostatic rebound & basin subsidence viscoelastic relaxation
  const planet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 90125,
    generatorMode: 'geodynamic',
    plateCount: 8,
    mantleConvection: 1.3,
    initialEpoch: 'epoch3_tectonic_metabolism',
  });
  const field = planet.getGeodynamicField();
  assert.ok(field !== null);

  // First cool the planet so polar ice loads build up, then warm rapidly to trigger post-glacial uplift
  for (let i = 0; i < 6; i++) {
    field!.stepIsostaticRebound({
      dGa: 0.05,
      surfaceMeanTempC: -32,
      oceanLiquidFraction: 0.25,
      tectonicVigor: 1.1,
      erosionMult: 0.6,
    });
  }
  const warmIso = field!.stepIsostaticRebound({
    dGa: 0.08,
    surfaceMeanTempC: 24,
    oceanLiquidFraction: 0.92,
    tectonicVigor: 1.2,
    erosionMult: 1.5,
  });
  assert.ok(warmIso.peakUpliftM > 0.05, 'Warming & unroofing must generate measurable crustal uplift');
  assert.ok(warmIso.peakSubsidenceM > 0.04, 'Ocean/sediment basin loading must generate flexural subsidence');
  assert.ok(warmIso.glacierReboundRateCmYr > 0, 'De-glaciation must produce positive rebound rate (cm/yr)');
  assert.ok(warmIso.basinSubsidenceRateCmYr > 0, 'Loaded basins must report positive subsidence rate (cm/yr)');

  // Localized mass removal rebounds uplift in LUT
  const beforePole = field!.sampleSphericalFields(0, 1, 0).isostasyM;
  field!.applyLocalizedIsostaticUnloading(0, planet.baseRadius, 0, 2.8, -0.5);
  const afterPole = field!.sampleSphericalFields(0, 1, 0).isostasyM;
  assert.ok(afterPole > beforePole, 'Localized unloading must produce positive Airy rebound uplift');

  // Isostasy regime classifications
  assert.equal(
    classifyTectonicRegime({
      continental: 0.72,
      convergence: 0.05,
      plumeHeat: 0.1,
      drainage: 2,
      faultShear: 0.05,
      isostasyM: 0.22,
    }).regimeLabel,
    '冰后/剥蚀均衡回弹带',
  );
  assert.equal(
    classifyTectonicRegime({
      continental: 0.3,
      convergence: 0.02,
      plumeHeat: 0.1,
      drainage: 2,
      faultShear: 0.05,
      isostasyM: -0.22,
    }).regimeLabel,
    '沉积载荷挠曲沉降盆地',
  );

  // Isostasy cartography mode renders RGBA pixels cleanly
  const fluid = new FluidSim();
  const atlas = buildPlanetarySurfaceAtlas(planet, fluid, 64, 32);
  const isoRgba = renderPlanarMapImageData(100, 50, {
    mode: 'isostasy',
    projection: 'robinson',
    atlas,
    geodynamicField: field,
    sunDir: [0.6, 0.5, 0.6],
    atmosCfg: DEFAULT_ATMOS_CONFIG,
    thermalCfg: DEFAULT_THERMAL_CONFIG,
    simTimeSec: 1.0,
    centerLonDeg: 0,
    centerLatDeg: 0,
  });
  assert.equal(isoRgba.length, 100 * 50 * 4);
  let nonZeroRgb = 0;
  for (let i = 0; i < isoRgba.length; i += 4) {
    nonZeroRgb += isoRgba[i] + isoRgba[i + 1] + isoRgba[i + 2];
  }
  assert.ok(nonZeroRgb > 50000);

  // 2. Subsurface magma chamber + aquifer karst + hydrothermal vein remodeling
  const runner = new MetabolismSimRunner('planetary_carbon_water', 24, planet.baseRadius, 1.0);
  const hydroApplied: string[] = [];
  const hydroEv = runner.triggerGeologicalEvent(
    'hydrothermal',
    planet,
    [planet.baseRadius, 0, 0],
    (op) => {
      hydroApplied.push(op.reason);
      planet.applyBrush(op.wx, op.wy, op.wz, op.mode, op.radius, op.strength, op.material, {
        ex: op.ex,
        ey: op.ey,
        ez: op.ez,
        shape: op.shape,
      });
    },
  );
  assert.ok(hydroEv.terrainOps.length >= 3);
  assert.ok(hydroApplied.includes('magma_chamber'));
  assert.ok(hydroApplied.includes('aquifer_karst'));
  assert.ok(hydroApplied.includes('hydrothermal_vein'));

  const geoStats = runner.getGeologicalStatsFast();
  assert.ok(geoStats.magmaChamberVoxels > 0);
  assert.ok(geoStats.aquiferCavernVoxels > 0);
  assert.ok(geoStats.hydrothermalVeinVoxels > 0);

  // Autonomous subsurface scan evaluates pressurized deep FVM zones without throwing
  const deepCell = runner.grid.worldToCell(planet.baseRadius * 0.8, 0, 0);
  const deepIdx = runner.grid.cellIndex(deepCell[0], deepCell[1], deepCell[2]);
  runner.grid.temperatureK[deepIdx] = 640;
  runner.grid.pressureAtm[deepIdx] = 4.2;
  runner.grid.speciesConc[deepIdx * runner.grid.hypergraph.numSpecies + 2] = 1.6;
  const subOps = evaluateSubsurfaceHydrothermalAndRheology(
    runner.grid,
    planet,
    DEFAULT_GEOLOGICAL_EVOLUTION_CONFIG,
    undefined,
    42,
  );
  assert.ok(subOps.terrainOps.length > 0 && (subOps.hydrothermalFluxRate ?? 0) > 0);

  // 3. Biogeochemical feedback: Chapman ozone, coupled Bond albedo & biotic weathering
  const bioState = createInitialLifecycleState('epoch4_biosphere_homeostasis', 1.0, 1.0);
  const coldState = createInitialLifecycleState('epoch5_senescence', 0.6, 1.0);
  const bioTick = stepPlanetaryLifecycle(
    bioState,
    0.12,
    runner.getSummarySnapshot(),
    {
      waterCount: 950,
      magmaCount: 10,
      steamCount: 25,
      activeVolcanoCount: 1,
      isostasyStats: warmIso,
      hydrothermalFluxRate: subOps.hydrothermalFluxRate,
    },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  const coldTick = stepPlanetaryLifecycle(
    coldState,
    0.12,
    null,
    { waterCount: 10, magmaCount: 0, steamCount: 0, activeVolcanoCount: 0 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  assert.ok(bioTick.state.ozoneColumnDu > 200, 'Oxygenated biosphere must maintain >200 DU ozone column');
  assert.ok(bioTick.state.ozoneColumnDu > coldTick.state.ozoneColumnDu);
  assert.ok(bioTick.state.bioticWeatheringMult > 1.35, 'Biotic activity must amplify silicate weathering');
  assert.ok(coldTick.state.planetaryAlbedo > bioTick.state.planetaryAlbedo + 0.12, 'Icehouse albedo must exceed temperate biosphere albedo');
  assert.ok(bioTick.effectiveAtmosphere.rayleighStrength > DEFAULT_ATMOS_CONFIG.rayleighStrength);
});

test('Stage P2 Stellar Astrophysics, Galaxy Lineage, Binary/Giant Resonance Slingshot & Cross-Epoch Profiles', () => {
  // 1. Main-sequence brightening & red-giant expansion shift Kopparapu habitable zone outward
  const sunYoung = evaluateStellarAstrophysics({ starMassSolar: 1.0, orbitAu: 1.0, eccentricity: 0.017 }, 0.2);
  const sunMature = evaluateStellarAstrophysics({ starMassSolar: 1.0, orbitAu: 1.0, eccentricity: 0.017 }, 7.5);
  const sunRgb = evaluateStellarAstrophysics({ starMassSolar: 1.0, orbitAu: 1.0, eccentricity: 0.017 }, 12.2);

  assert.equal(sunYoung.stage, 'main_sequence');
  assert.ok(sunMature.stellarLuminositySolar > sunYoung.stellarLuminositySolar);
  assert.ok(sunMature.conservativeInnerAu > sunYoung.conservativeInnerAu);
  assert.equal(sunRgb.stage, 'red_giant_branch');
  assert.ok(sunRgb.conservativeInnerAu > 1.0);
  assert.ok(
    sunRgb.hzStatus === 'too_hot_inner' || sunRgb.hzStatus === 'red_giant_engulfed',
    `Expected Earth at 1 AU to overheat in red giant phase, got ${sunRgb.hzStatus}`,
  );

  // 2. M-dwarf synchronous tidal locking, tidal dissipation heating & binary perturbation
  const closeSingle = evaluateStellarAstrophysics(
    {
      starMassSolar: 0.4,
      orbitAu: 0.16,
      eccentricity: 0.14,
      binaryEnabled: false,
      giantResonanceStrength: 1.0,
    },
    2.5,
    0.8,
  );
  assert.ok(closeSingle.tidalLockTimescaleGa < 0.25);
  assert.ok(closeSingle.tidalLockFraction > 0.9, `Expected >0.9 tidal lock, got ${closeSingle.tidalLockFraction}`);
  assert.ok(closeSingle.tidalHeatTw > 15, `Expected strong tidal heating, got ${closeSingle.tidalHeatTw}`);
  assert.ok(closeSingle.substellarTempDeltaC > 0 && closeSingle.antistellarTempDeltaC < 0);

  const closeBinary = evaluateStellarAstrophysics(
    {
      starMassSolar: 0.4,
      orbitAu: 0.16,
      eccentricity: 0.14,
      binaryEnabled: true,
      binaryMassRatio: 0.65,
      binarySepAu: 2.2,
      giantResonanceStrength: 1.0,
    },
    2.5,
    0.8,
  );
  assert.ok(closeBinary.effectiveEccentricity > closeSingle.effectiveEccentricity);
  assert.ok(closeBinary.binaryFluxBoostRel > 0);
  assert.ok(closeBinary.tidalHeatTw > closeSingle.tidalHeatTw);

  // 3. Galaxy spectral slot & fractal celestial body mapping + TS3/TS4 seed round-trip
  const mStarCfg = deriveSeedConfigFromGalaxyBody(DEFAULT_SEED_CONFIG, {
    spectralClass: 'M2V 红矮星',
    armLabel: 'Perseus',
    radialNorm: 0.42,
    seed: 424242,
  });
  assert.equal(mStarCfg.generatorMode, 'geodynamic');
  assert.ok((mStarCfg.starMassSolar ?? 1.0) < 0.6);
  assert.ok((mStarCfg.orbitAu ?? 1.0) > 0.08 && (mStarCfg.orbitAu ?? 1.0) < 1.2);

  for (const key of Object.keys(FRACTAL_BODY_ASTROPHYSICS) as Array<keyof typeof FRACTAL_BODY_ASTROPHYSICS>) {
    const body = FRACTAL_BODY_ASTROPHYSICS[key];
    const snap = evaluateStellarAstrophysics(body, 2.5);
    assert.ok(Number.isFinite(snap.stellarLuminositySolar) && snap.conservativeOuterAu > snap.conservativeInnerAu);
  }

  // Backward-compatible legacy TS3 seed decode
  const legacyTs3 = decodeSeedCode('TS3|12345|13.00|1.40|1.60|1.20|6|2.20|1.00|18|0|1');
  assert.ok(legacyTs3 !== null && legacyTs3.seed === 12345);

  // Full 25-field TS4 astrophysical round-trip
  const astroCfg = {
    ...DEFAULT_SEED_CONFIG,
    seed: 778899,
    generatorMode: 'geodynamic' as const,
    starMassSolar: 0.45,
    orbitAu: 0.19,
    eccentricity: 0.125,
    binaryEnabled: true,
    binaryMassRatio: 0.55,
    binarySepAu: 4.8,
    giantResonanceStrength: 1.6,
  };
  const encodedAstro = encodeSeedCode(astroCfg);
  assert.ok(encodedAstro.startsWith('TS4|'));
  const decodedAstro = decodeSeedCode(encodedAstro);
  assert.ok(decodedAstro !== null);
  assert.ok(Math.abs((decodedAstro!.starMassSolar ?? 0) - 0.45) < 0.02);
  assert.ok(Math.abs((decodedAstro!.orbitAu ?? 0) - 0.19) < 0.02);
  assert.equal(decodedAstro!.binaryEnabled, true);
  assert.ok(Math.abs((decodedAstro!.giantResonanceStrength ?? 0) - 1.6) < 0.05);

  // 4. Lifecycle integration: tidal heat sustains coreHeatTw & giant slingshot bombardment triggers cleanly
  const nonTidalInit = createInitialLifecycleState('epoch4_biosphere_homeostasis', 0.9, 1.0, {
    starMassSolar: 1.0,
    orbitAu: 1.0,
    eccentricity: 0.017,
    giantResonanceStrength: 0.0,
  });
  const tidalInit = createInitialLifecycleState('epoch4_biosphere_homeostasis', 0.9, 1.0, {
    starMassSolar: 0.42,
    orbitAu: 0.15,
    eccentricity: 0.18,
    giantResonanceStrength: 1.9,
  });

  const baseTick = stepPlanetaryLifecycle(
    nonTidalInit,
    0.05,
    null,
    { waterCount: 600, magmaCount: 10, steamCount: 20, activeVolcanoCount: 1 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );

  let slingshotState: typeof tidalInit = { ...tidalInit, timeScaleGaPerSec: 0.5 };
  let triggeredCount = 0;
  for (let i = 0; i < 20; i++) {
    const res = stepPlanetaryLifecycle(
      slingshotState,
      0.2,
      null,
      { waterCount: 600, magmaCount: 25, steamCount: 30, activeVolcanoCount: 2 },
      DEFAULT_ATMOS_CONFIG,
      DEFAULT_THERMAL_CONFIG,
    );
    slingshotState = res.state;
    if (res.slingshotTriggered) triggeredCount++;
  }
  assert.ok(
    slingshotState.tidalHeatTw > 15 && slingshotState.coreHeatTw > baseTick.state.coreHeatTw,
    `Expected tidal heating (${slingshotState.tidalHeatTw} TW) to raise coreHeatTw (${slingshotState.coreHeatTw} > ${baseTick.state.coreHeatTw})`,
  );
  assert.ok(triggeredCount >= 1 && slingshotState.slingshotPulseCount >= 1, 'Expected giant-resonance slingshot bombardment trigger');
  assert.ok(slingshotState.chronicle.some((c) => c.event.includes('引力弹弓轰击')));

  // 5. Cross-Epoch Comparison profiles across E0..E5 using real GeodynamicPlanetaryField hypsometry
  const planet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 551199,
    generatorMode: 'geodynamic',
    plateCount: 8,
    mantleConvection: 1.15,
    initialEpoch: 'epoch3_tectonic_metabolism',
  });
  const profiles = computeCrossEpochComparison(
    planet.getGeodynamicField(),
    planet.seedConfig,
    { starMassSolar: 1.0, orbitAu: 1.0, eccentricity: 0.017 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  assert.equal(profiles.length, 6);
  assert.equal(profiles[0].epoch, 'epoch0_accretion');
  assert.equal(profiles[5].epoch, 'epoch5_senescence');
  assert.ok(
    profiles[0].surfaceMeanTempC > profiles[4].surfaceMeanTempC,
    `Expected accretion epoch (${profiles[0].surfaceMeanTempC}°C) hotter than biosphere (${profiles[4].surfaceMeanTempC}°C)`,
  );
  for (const p of profiles) {
    const pctSum =
      p.hypsometry.deepOceanPct + p.hypsometry.shelfPct + p.hypsometry.plainPct + p.hypsometry.mountainPct;
    assert.ok(Math.abs(pctSum - 100) < 0.8, `Expected hypsometry sum ~100%, got ${pctSum}`);
  }

  // 6. Tidally locked M-dwarf eyeball asymmetry propagates from lifecycle to 3D sampleThermalField
  const lockedTick = stepPlanetaryLifecycle(
    slingshotState,
    0.02,
    null,
    { waterCount: 600, magmaCount: 10, steamCount: 20, activeVolcanoCount: 1 },
    DEFAULT_ATMOS_CONFIG,
    DEFAULT_THERMAL_CONFIG,
  );
  assert.ok((lockedTick.effectiveThermal.substellarWarmC ?? 0) > 10);
  assert.ok((lockedTick.effectiveThermal.antistellarCoolC ?? 0) < -10);
  const subDay = sampleThermalField(
    13,
    0,
    0,
    13,
    [1, 0, 0],
    lockedTick.effectiveAtmosphere,
    lockedTick.effectiveThermal,
  );
  const subNight = sampleThermalField(
    -13,
    0,
    0,
    13,
    [1, 0, 0],
    lockedTick.effectiveAtmosphere,
    lockedTick.effectiveThermal,
  );
  assert.ok(
    subDay.tempC - subNight.tempC > 45,
    `Expected strong tidally-locked substellar/antistellar 3D thermal gradient, got day=${subDay.tempC}°C vs night=${subNight.tempC}°C`,
  );
});

test('GravitySandbox Eulerian-Lagrangian Coupling: mass anomaly, L1-L5, Roche breakup, accretion birth, and L->E conservation', () => {
  const R = 13.0;
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  const eng = new GravitySandboxEngine(gParams);
  eng.rebuildVoxelMassGrid(planet);

  // 1. Excavating an asymmetric tunnel shifts the Eulerian voxel CoM & gravity vector
  const baseLedger = eng.getLedger();
  const baseFieldPosX = eng.evaluateEulerianField(R * 1.4, 0, 0);
  const excavatedPlanet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  excavatedPlanet.applyBrush(R * 0.65, 0, 0, 'tunnel', R * 0.45, 4.5, MaterialId.Air);
  eng.rebuildVoxelMassGrid(excavatedPlanet);
  const modLedger = eng.getLedger();
  const modFieldPosX = eng.evaluateEulerianField(R * 1.4, 0, 0);
  assert.ok(
    modLedger.eulerianComShiftM[0] < baseLedger.eulerianComShiftM[0] - 0.15,
    `Expected +X excavation to shift CoM negative along X (${modLedger.eulerianComShiftM[0]} < ${baseLedger.eulerianComShiftM[0]})`,
  );
  assert.ok(
    modFieldPosX.gMag < baseFieldPosX.gMag,
    `Expected +X mass deficit to reduce gravity above +X (${modFieldPosX.gMag} < ${baseFieldPosX.gMag})`,
  );

  // 2. Symplectic N-body energy conservation & Lagrange points L1..L5
  const freshEng = new GravitySandboxEngine(gParams);
  freshEng.loadScenario('l4_trojan');
  const syn = freshEng.getSynodicAnalysis();
  assert.equal(syn.valid, true);
  assert.equal(syn.lagrangePoints.length, 5);
  assert.ok(syn.contourSegments.length > 20, 'Expected Marching Squares equipotential contour segments');
  assert.ok(syn.lagrangePoints.some((lp) => lp.id === 'L1' && !lp.stable));
  assert.ok(syn.lagrangePoints.some((lp) => lp.id === 'L4' && lp.stable));

  const e0 = freshEng.getLedger().totalOrbitalEnergy;
  for (let i = 0; i < 60; i++) {
    freshEng.step(0.05, planet, 0, R * 0.16); // vacuum orbital energy test
  }
  const e1 = freshEng.getLedger().totalOrbitalEnergy;
  const energyDrift = Math.abs(e1 - e0) / Math.max(1, Math.abs(e0));
  assert.ok(energyDrift < 0.01, `Symplectic Velocity-Verlet energy drift (${energyDrift}) should stay < 1%`);

  // 3. Fluid & Rigid Roche tidal disruption inside Roche limit creates mass-conserving fragments
  const rocheEng = new GravitySandboxEngine(gParams);
  const rocheIcy = computeRocheLimits(R, 5515, 940);
  assert.ok(rocheIcy.fluidRocheR > rocheIcy.rigidRocheR);
  const testR = rocheIcy.rigidRocheR * 0.86;
  const vCirc = computeCircularSpeed(rocheEng.getPlanetMu(), testR);
  rocheEng.launchBody({
    kind: 'comet',
    composition: 'icy',
    x: testR,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: -vCirc,
    radius: R * 0.15,
  });
  for (let i = 0; i < 40; i++) {
    rocheEng.step(0.05, planet, 0.2, R * 0.16);
  }
  const rocheLedger = rocheEng.getLedger();
  assert.ok(
    rocheLedger.cumulativeTidalDisruptions >= 1 || rocheEng.fragments.length >= 6,
    `Expected Roche disruption to shed ring fragments (disruptions=${rocheLedger.cumulativeTidalDisruptions}, frags=${rocheEng.fragments.length})`,
  );
  assert.ok(
    rocheLedger.massConservationErrorRel < 0.02,
    `Expected conservative mass accounting across Roche disruption, got relErr=${rocheLedger.massConservationErrorRel}`,
  );

  // 4. Fragment self-gravity accretion nucleates a newly born planetesimal/moon
  const accEng = new GravitySandboxEngine(gParams);
  const orbitR = R * 3.4;
  accEng.spawnAccretionSwarm(orbitR, 0, 0, 36, R * 0.16, 'silicate', 1.0);
  assert.equal(accEng.bodies.length, 0);
  assert.equal(accEng.fragments.length, 36);
  for (let i = 0; i < 80; i++) {
    accEng.step(0.06, planet, 0, R * 0.16);
    if (accEng.bodies.length > 0) break;
  }
  assert.ok(
    accEng.bodies.length >= 1 && accEng.getLedger().cumulativeAccretionBirths >= 1,
    `Expected dense swarm to nucleate a new body (bodies=${accEng.bodies.length}, births=${accEng.getLedger().cumulativeAccretionBirths})`,
  );

  // 5. Direct radial plunging comet crosses atmosphere -> ablationOps + impactOps return mass to Eulerian ledger
  const impEng = new GravitySandboxEngine(gParams);
  impEng.launchBody({
    kind: 'comet',
    composition: 'icy',
    x: R * 1.45,
    y: 0,
    z: 0,
    vx: -14,
    vy: 0,
    vz: 0,
    radius: R * 0.12,
  });
  let totalImpacts = 0;
  let totalAblations = 0;
  for (let i = 0; i < 60; i++) {
    const res = impEng.step(0.04, planet, 1.5, R * 0.2);
    totalImpacts += res.impactOps.length;
    totalAblations += res.ablationOps.length;
  }
  assert.ok(totalAblations > 0, 'Expected aerothermal ablation ops during atmospheric entry');
  assert.ok(totalImpacts > 0, 'Expected impact ops returning mass to Eulerian VoxelPlanet');
  assert.ok(
    impEng.getLedger().massConservationErrorRel < 0.02,
    `Expected conservative E<->L ledger after atmospheric ablation + voxel impact, got ${impEng.getLedger().massConservationErrorRel}`,
  );

  // 6. Tool registry exposes gravity sandbox tools
  for (const id of ['launchMoon', 'launchComet', 'launchPlanet', 'launchStar', 'accretionSwarm', 'repulsorWell']) {
    assert.ok(
      BUILTIN_TOOLS.some((t) => t.id === id),
      `Expected gravity sandbox tool '${id}' in BUILTIN_TOOLS`,
    );
  }
});

test('GravitySandbox Celestial Star System, Indirect Orbits, Giant Collisions, and Stellar Evolution', () => {
  const R = 13.0;
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });

  // 1. Full solar_system scenario maintains heliocentric planet orbits & Hill-sphere moon
  const solEng = new GravitySandboxEngine(gParams);
  solEng.loadScenario('solar_system');
  const star = solEng.getDominantStar();
  assert.ok(star && star.kind === 'star', 'Expected primary G-star in solar_system');
  const ringedGiant = solEng.bodies.find((b) => b.kind === 'planet' && b.hasRing);
  assert.ok(ringedGiant, 'Expected at least one ringed gas/ice giant in solar_system');
  const moon = solEng.bodies.find((b) => b.kind === 'moon');
  assert.ok(moon && moon.orbitalParentId === null, 'Expected moon bound to TerraSphere Hill sphere');

  const orbitBuf = new Float32Array(48 * 56 * 6);
  const segCount = solEng.computeProjectedOrbitSegments(orbitBuf, 56);
  assert.ok(segCount > 100, `Expected Kepler projected orbit segments > 100, got ${segCount}`);

  const initialHelioDist = Math.hypot(
    ringedGiant.x - star.x,
    ringedGiant.y - star.y,
    ringedGiant.z - star.z,
  );
  for (let i = 0; i < 120; i++) {
    solEng.step(0.05, planet, 0, R * 0.16);
  }
  const starAfter = solEng.getDominantStar();
  const giantAfter = solEng.bodies.find((b) => b.id === ringedGiant.id);
  const moonAfter = solEng.bodies.find((b) => b.id === moon.id);
  assert.ok(starAfter && giantAfter && moonAfter, 'Expected star, giant planet, and moon to remain intact');
  const postHelioDist = Math.hypot(
    giantAfter.x - starAfter.x,
    giantAfter.y - starAfter.y,
    giantAfter.z - starAfter.z,
  );
  const helioDriftRatio = Math.abs(postHelioDist - initialHelioDist) / initialHelioDist;
  assert.ok(
    helioDriftRatio < 0.35,
    `Expected indirect-frame heliocentric planet orbit to stay bound (drift=${helioDriftRatio})`,
  );
  assert.ok(
    Math.hypot(moonAfter.x, moonAfter.y, moonAfter.z) < R * 10,
    'Expected TerraSphere moon to remain inside TerraSphere Hill sphere',
  );

  // 2. Hypervelocity planetary collision sheds molten ejecta fragments & heats planet to magma_ocean
  const colEng = new GravitySandboxEngine(gParams);
  colEng.loadScenario('planetary_collision');
  for (let i = 0; i < 100; i++) {
    colEng.step(0.04, planet, 0, R * 0.16);
    if (colEng.recentEvents.some((e) => e.kind === 'giant_collision')) break;
  }
  assert.ok(
    colEng.recentEvents.some((e) => e.kind === 'giant_collision') || colEng.fragments.length >= 12,
    `Expected planetary_collision scenario to trigger giant_collision ejecta (frags=${colEng.fragments.length})`,
  );

  // 3. Stellar lifecycle evolution: O-type main_sequence -> red_giant -> compact remnant + nebula ejecta
  const evoEng = new GravitySandboxEngine(gParams);
  const starO = evoEng.launchBody({
    name: 'HyperGiant-O',
    kind: 'star',
    spectralClass: 'O',
    x: R * 38,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: -computeCircularSpeed(evoEng.getPlanetMu() + 64 * evoEng.getPlanetMu(), R * 38),
  });
  assert.equal(starO.evolutionStage, 'main_sequence');
  assert.equal(evoEng.evolveBodyById(starO.id), true);
  assert.equal(starO.evolutionStage, 'red_giant');
  assert.ok(starO.radius > R * 0.8, 'Red giant phase should inflate stellar radius');
  assert.equal(evoEng.evolveBodyById(starO.id), true);
  assert.ok(
    starO.evolutionStage === 'neutron_star' ||
      starO.evolutionStage === 'black_hole' ||
      starO.evolutionStage === 'white_dwarf',
    `Expected compact remnant after red giant collapse, got ${starO.evolutionStage}`,
  );
  assert.ok(
    evoEng.recentEvents.some((e) => e.kind === 'stellar_evolution'),
    'Expected stellar_evolution logged in recentEvents',
  );
  assert.ok(evoEng.fragments.length >= 10, 'Expected planetary nebula / supernova ejecta shell');
});

test('GravitySandbox Direct Kinematics/Momentum Control, Voxel Versioning, Raycast, and One-Click Galaxy Generator', () => {
  const R = 13.0;
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const eng = new GravitySandboxEngine(gParams);

  // 1. Direct manipulation of position, momentum, velocity, mass & voxelVersion invalidation
  const p = eng.launchBody({
    name: 'TestPlanet',
    kind: 'planet',
    planetType: 'rocky',
    x: R * 14,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: -10,
  });
  const initVer = p.voxelVersion;
  const targetPx = p.massKg * 12.5;
  const targetPy = -p.massKg * 3.0;
  const targetPz = p.massKg * 4.5;
  assert.equal(
    eng.updateBodyState(p.id, {
      x: R * 18,
      y: R * 1.5,
      momentumKgMs: [targetPx, targetPy, targetPz],
      hasRing: true,
      massMultRelative: 2.0,
    }),
    true,
  );
  assert.equal(p.x, R * 18);
  assert.equal(p.y, R * 1.5);
  assert.equal(p.hasRing, true);
  assert.ok(p.voxelVersion > initVer, 'Changing ring/mass should bump voxelVersion for mesh rebuild');
  // Since mass changed right before momentum was applied in updateBodyState (mass applied before momentum), p/m matches velocity
  const curPx = p.vx * p.massKg;
  const curPy = p.vy * p.massKg;
  const curPz = p.vz * p.massKg;
  assert.ok(
    Math.abs(curPx - targetPx) / Math.abs(targetPx) < 1e-6 &&
      Math.abs(curPy - targetPy) / Math.abs(targetPy) < 1e-6 &&
      Math.abs(curPz - targetPz) / Math.abs(targetPz) < 1e-6,
    `Expected exact momentum p=m*v match`,
  );

  // Impulse delta-p & zeroVelocity & reverseOrbit
  eng.updateBodyState(p.id, { zeroVelocity: true });
  assert.equal(p.vx, 0);
  assert.equal(p.vy, 0);
  assert.equal(p.vz, 0);
  eng.updateBodyState(p.id, { impulseDeltaMomentumKgMs: [p.massKg * 4, 0, -p.massKg * 2] });
  assert.ok(Math.abs(p.vx - 4) < 1e-6 && Math.abs(p.vz + 2) < 1e-6);
  eng.updateBodyState(p.id, { reverseOrbit: true });
  assert.ok(Math.abs(p.vx + 4) < 1e-6 && Math.abs(p.vz - 2) < 1e-6);

  // 2. RaycastBodies hits moved body accurately
  const hit = eng.raycastBodies(p.x, p.y + 40, p.z, 0, -1, 0);
  assert.ok(hit && hit.id === p.id, 'Expected 3D raycast to pick manipulated planet');

  // 3. One-click procedural Galaxy Generator across multiple architectures
  for (const style of [
    'single_star_system',
    'binary_resonant',
    'ringed_giants',
    'mini_galaxy_cluster',
  ] as const) {
    const res = eng.generateGalaxySystem({ style, seed: 42, includeBelt: true });
    const snap = eng.getSnapshot();
    const stars = snap.bodies.filter((b) => b.kind === 'star');
    const planets = snap.bodies.filter((b) => b.kind === 'planet');
    assert.ok(res.systemName.length > 0, `Expected non-empty galaxy system name for ${style}`);
    assert.ok(stars.length >= 1, `Expected >= 1 star in ${style}`);
    assert.ok(planets.length >= 2, `Expected >= 2 planets in ${style}`);
    assert.ok(snap.fragmentCount >= 20, `Expected asteroid belt fragments in ${style}`);
    if (style === 'binary_resonant') {
      assert.equal(stars.length, 2, 'Expected binary star pair in binary_resonant');
    }
    if (style === 'ringed_giants') {
      assert.ok(planets.some((pl) => pl.hasRing), 'Expected ringed giants in ringed_giants');
    }
  }

  // 4. BUILTIN_TOOLS contains manipulateBody preset
  assert.ok(
    BUILTIN_TOOLS.some((t) => t.id === 'manipulateBody' && t.attributes.behavior === 'manipulateBody'),
    'Expected manipulateBody tool preset in BUILTIN_TOOLS',
  );
});

test('GravitySandbox Manual Coordinate Frame Locking, Translational/Co-rotating Basis, Transform Round-trip, and Synodic Recentering', () => {
  const R = 13.0;
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const eng = new GravitySandboxEngine(gParams);

  // 1. Initial basis defaults to TerraSphere origin
  const defaultBasis = eng.getLockedFrameBasis();
  assert.equal(defaultBasis.bodyId, null);
  assert.equal(defaultBasis.bodyName, 'TerraSphere 原点坐标系');
  assert.equal(defaultBasis.corotating, false);
  assert.deepEqual(defaultBasis.origin, [0, 0, 0]);
  assert.deepEqual(defaultBasis.velocity, [0, 0, 0]);
  assert.equal(defaultBasis.omegaRadS, 0);

  // 2. Launch a star and a planet
  const star = eng.launchBody({
    name: 'Helios',
    kind: 'star',
    spectralClass: 'G',
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
  });

  const planet = eng.launchBody({
    name: 'Aegis',
    kind: 'planet',
    planetType: 'rocky',
    x: R * 15,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 8.5,
    orbitalParentId: star.id,
  });

  // 3. Lock frame to planet in translational mode
  const transBasis = eng.setCoordinateFrameLock(planet.id, false);
  assert.equal(transBasis.bodyId, planet.id);
  assert.equal(transBasis.bodyName, 'Aegis');
  assert.equal(transBasis.corotating, false);
  assert.deepEqual(transBasis.origin, [planet.x, planet.y, planet.z]);
  assert.deepEqual(transBasis.velocity, [planet.vx, planet.vy, planet.vz]);
  assert.equal(transBasis.omegaRadS, 0);

  // World <-> LockedFrame round-trip test (translational)
  const testWorldPos: [number, number, number] = [R * 22, -R * 3, R * 7];
  const testWorldVel: [number, number, number] = [1.2, -4.5, 3.8];
  const localTrans = transformWorldToLockedFrame(
    testWorldPos[0],
    testWorldPos[1],
    testWorldPos[2],
    testWorldVel[0],
    testWorldVel[1],
    testWorldVel[2],
    transBasis,
  );
  const backTrans = transformLockedFrameToWorld(
    localTrans.x,
    localTrans.y,
    localTrans.z,
    localTrans.vx,
    localTrans.vy,
    localTrans.vz,
    transBasis,
  );
  assert.ok(Math.hypot(backTrans.x - testWorldPos[0], backTrans.y - testWorldPos[1], backTrans.z - testWorldPos[2]) < 1e-5);
  assert.ok(Math.hypot(backTrans.vx - testWorldVel[0], backTrans.vy - testWorldVel[1], backTrans.vz - testWorldVel[2]) < 1e-5);

  // 4. Lock frame to planet in co-rotating mode
  const corotBasis = eng.setCoordinateFrameLock(planet.id, true);
  assert.equal(corotBasis.corotating, true);
  assert.ok(corotBasis.omegaRadS > 0, 'Co-rotating frame should compute positive orbital angular rate');
  assert.ok(Math.abs(Math.hypot(...corotBasis.axisU) - 1.0) < 1e-5, 'AxisU should be unit length');
  assert.ok(Math.abs(Math.hypot(...corotBasis.axisV) - 1.0) < 1e-5, 'AxisV should be unit length');
  assert.ok(Math.abs(Math.hypot(...corotBasis.axisN) - 1.0) < 1e-5, 'AxisN should be unit length');

  // World <-> LockedFrame round-trip test (co-rotating including Coriolis & centrifugal effects)
  const localCorot = transformWorldToLockedFrame(
    testWorldPos[0],
    testWorldPos[1],
    testWorldPos[2],
    testWorldVel[0],
    testWorldVel[1],
    testWorldVel[2],
    corotBasis,
  );
  const backCorot = transformLockedFrameToWorld(
    localCorot.x,
    localCorot.y,
    localCorot.z,
    localCorot.vx,
    localCorot.vy,
    localCorot.vz,
    corotBasis,
  );
  assert.ok(
    Math.hypot(backCorot.x - testWorldPos[0], backCorot.y - testWorldPos[1], backCorot.z - testWorldPos[2]) < 1e-5,
    'Co-rotating position round-trip should be exact',
  );
  assert.ok(
    Math.hypot(backCorot.vx - testWorldVel[0], backCorot.vy - testWorldVel[1], backCorot.vz - testWorldVel[2]) < 1e-5,
    'Co-rotating velocity round-trip should be exact',
  );

  // 5. Synodic analysis recenters origin onto locked planet
  const syn = eng.getSynodicAnalysis();
  assert.equal(syn.valid, true);
  assert.equal(syn.origin[0], planet.x);
  assert.equal(syn.origin[1], planet.y);
  assert.equal(syn.origin[2], planet.z);

  // 6. Snapshot reflects active frame basis
  const snapshot = eng.getSnapshot();
  assert.equal(snapshot.frame.bodyId, planet.id);
  assert.equal(snapshot.frame.bodyName, 'Aegis');
  assert.equal(snapshot.frame.corotating, true);

  // 7. Removing the locked body safely cleans up and resets frame lock
  eng.removeBody(planet.id);
  assert.equal(eng.lockedFrameBodyId, null);
  const resetBasis = eng.getLockedFrameBasis();
  assert.equal(resetBasis.bodyId, null);
  assert.equal(resetBasis.bodyName, 'TerraSphere 原点坐标系');
});

test('GravitySandbox Keplerian Elements, Hohmann Transfer, RTN Impulse, Virtual Barycenter/Lagrange Locks, and Shatter History', () => {
  const R = 13.0;
  const gParams = { referenceRadius: R, surfaceGravity: EARTH_SURFACE_GRAVITY };
  const eng = new GravitySandboxEngine(gParams);

  const star = eng.launchBody({
    name: 'Vega',
    kind: 'star',
    spectralClass: 'G',
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
  });

  const planet = eng.launchBody({
    name: 'KeplerPrime',
    kind: 'planet',
    planetType: 'rocky',
    x: R * 14,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 7.5,
    orbitalParentId: star.id,
  });
  eng.circularizeBody(planet.id);

  // 1. Keplerian 6-element compute -> apply -> compute round-trip
  const applied = eng.applyKeplerianElements(planet.id, {
    a: R * 18,
    e: 0.22,
    incDeg: 18,
    omegaBigDeg: 35,
    omegaSmallDeg: 40,
    nuDeg: 60,
  });
  assert.equal(applied, true);
  const kep = eng.computeKeplerianElements(planet.id);
  assert.ok(kep !== null, 'Expected Keplerian elements');
  assert.ok(Math.abs(kep.a - R * 18) < 1e-2, `Expected semi-major axis ~${R * 18}, got ${kep.a}`);
  assert.ok(Math.abs(kep.e - 0.22) < 1e-3, `Expected eccentricity ~0.22, got ${kep.e}`);
  assert.ok(Math.abs(kep.incDeg - 18) < 1e-2, `Expected inclination ~18 deg, got ${kep.incDeg}`);
  assert.ok(Math.abs(kep.nuDeg - 60) < 0.2, `Expected true anomaly ~60 deg, got ${kep.nuDeg}`);
  assert.ok(kep.hillSphereRadius > 0, 'Expected positive Hill sphere radius');

  // 2. RTN Impulse increases orbital kinetic speed along prograde tangential direction
  eng.circularizeBody(planet.id);
  const speedBefore = Math.hypot(planet.vx, planet.vy, planet.vz);
  assert.equal(eng.applyRTNImpulse(planet.id, 1.25, 0.3, 0), true);
  const speedAfter = Math.hypot(planet.vx, planet.vy, planet.vz);
  assert.ok(speedAfter > speedBefore + 1.0, 'Prograde + normal RTN burn should raise speed');

  // 3. Hohmann transfer delta-V planning and burn execution
  const plan = eng.computeHohmannTransfer(planet.id, R * 30);
  assert.equal(plan.valid, true);
  assert.ok(plan.dv1 > 0 && plan.dv2 > 0, 'Outward Hohmann transfer needs positive dv1 and dv2');
  assert.ok(plan.transferTimeSec > 0, 'Expected positive Hohmann transfer duration');
  assert.equal(eng.executeHohmannBurn(planet.id, R * 30), true);

  // 4. Virtual frame locks: 'barycenter' and 'lagrange:L4'
  const baryBasis = eng.setCoordinateFrameLock('barycenter', true);
  assert.equal(baryBasis.bodyId, 'barycenter');
  assert.equal(baryBasis.bodyKind, 'barycenter');
  assert.equal(baryBasis.corotating, true);

  const l4Basis = eng.setCoordinateFrameLock('lagrange:L4', true);
  assert.equal(l4Basis.bodyId, 'lagrange:L4');
  assert.equal(l4Basis.bodyKind, 'lagrange');
  assert.ok(
    l4Basis.origin.every((val) => Number.isFinite(val)),
    'Lagrange L4 basis origin should be finite',
  );

  // 5. Rolling telemetry history ring buffer records samples across steps
  const voxelPlanet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, radius: R, voxelRadius: 18 });
  for (let s = 0; s < 6; s++) {
    eng.step(0.05, voxelPlanet, 0, R * 0.16);
  }
  const snapAfterStep = eng.getSnapshot();
  assert.ok(
    snapAfterStep.history.length >= 1,
    `Expected telemetry history samples after step(), got ${snapAfterStep.history.length}`,
  );

  // 6. Active Giant Impact Shatter creates fragments and boundary event
  const fragsBefore = eng.fragments.length;
  assert.equal(eng.triggerBodyShatterImpact(planet.id, 1.8, 20), true);
  assert.ok(
    eng.fragments.length >= fragsBefore + 20,
    'Shatter impact should yield requested fragments',
  );
  assert.ok(
    !eng.bodies.some((b) => b.id === planet.id),
    'Shattered body should be removed from intact bodies list',
  );
  const finalSnap = eng.getSnapshot();
  assert.ok(
    finalSnap.recentEvents.some((ev) => ev.kind === 'giant_collision'),
    'Shatter impact should log a giant_collision boundary event',
  );
});

test('ToolCategoryTags: overlapping 6-tag classification, colors, and intersection/union filtering work across all tools', () => {
  assert.equal(TOOL_CATEGORY_TAGS.length, 6);
  const tagIds = TOOL_CATEGORY_TAGS.map((t) => t.id);
  assert.deepEqual(tagIds, [
    'destroy',
    'create',
    'play',
    'cosmos_scale',
    'planet_scale',
    'probe',
  ]);
  // Distinct non-empty hex colors for each category tag
  const uniqueColors = new Set(TOOL_CATEGORY_TAGS.map((t) => t.colorHex));
  assert.equal(uniqueColors.size, 6);

  // Every builtin tool resolves at least one tag, and every tag has tools assigned
  for (const tool of BUILTIN_TOOLS) {
    const tags = getToolCategoryTags(tool);
    assert.ok(tags.length >= 1, `Expected at least 1 category tag for ${tool.id}`);
    for (const tag of tags) {
      assert.ok(TOOL_CATEGORY_TAG_MAP[tag], `Missing tag metadata for ${tag}`);
    }
  }
  for (const tag of TOOL_CATEGORY_TAGS) {
    const matching = filterToolsByCategoryTags(BUILTIN_TOOLS, [tag.id], 'all');
    assert.ok(matching.length >= 4, `Expected >=4 tools for tag ${tag.id}, got ${matching.length}`);
  }

  // Empty tags returns all tools unmodified
  assert.equal(filterToolsByCategoryTags(BUILTIN_TOOLS, [], 'all').length, BUILTIN_TOOLS.length);

  // Overlapping intersection ('all') combinable checks
  const destroyCosmos = filterToolsByCategoryTags(
    BUILTIN_TOOLS,
    ['destroy', 'cosmos_scale'],
    'all',
  ).map((t) => t.id);
  assert.ok(destroyCosmos.includes('blackHole'));
  assert.ok(destroyCosmos.includes('meteor'));
  assert.ok(destroyCosmos.includes('megaLaser'));
  assert.ok(!destroyCosmos.includes('build'));

  const createPlay = filterToolsByCategoryTags(
    BUILTIN_TOOLS,
    ['create', 'play'],
    'all',
  ).map((t) => t.id);
  assert.ok(createPlay.includes('launchPlanet'));
  assert.ok(createPlay.includes('water'));

  // Union ('any') returns superset >= max individual tag count
  const probeOrCosmos = filterToolsByCategoryTags(
    BUILTIN_TOOLS,
    ['probe', 'cosmos_scale'],
    'any',
  );
  const probeOnly = filterToolsByCategoryTags(BUILTIN_TOOLS, ['probe'], 'all');
  const cosmosOnly = filterToolsByCategoryTags(BUILTIN_TOOLS, ['cosmos_scale'], 'all');
  assert.ok(probeOrCosmos.length > probeOnly.length);
  assert.ok(probeOrCosmos.length > cosmosOnly.length);
});

test('OverflowSplit: computeOverflowSplitIndex and partitionOverflowWithActive handle tight horizontal space while preserving active item', () => {
  const widths = [44, 44, 44, 62, 62, 62, 62, 62];
  // Spacious width fits everything with zero overflow
  assert.equal(computeOverflowSplitIndex(widths, 500, 32, 2), widths.length);
  const full = partitionOverflowWithActive(
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    widths,
    500,
    32,
    6,
    2,
  );
  assert.equal(full.visible.length, 8);
  assert.equal(full.overflow.length, 0);

  // Tight width keeps leading items + squeezed active item ('g' at index 6) reachable without overflow loss
  const tight = partitionOverflowWithActive(
    ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'],
    widths,
    240,
    32,
    6,
    2,
  );
  assert.ok(tight.visible.includes('g'), 'Active squeezed item must remain visible in bar');
  assert.ok(tight.overflow.length >= 2, 'Overflow items must be partitioned into collapse menu');
  assert.equal(
    tight.visible.length + tight.overflow.length,
    8,
    'Partition must preserve every item with no loss or duplication',
  );

  // Header workspace budget allocates genuinely available space instead of collapsing all 7 tabs
  const wsWidths = [68, 68, 68, 68, 68, 68, 68]; // sum + gaps = 488px
  const wideBudget = computeWorkspaceSwitcherBudgetPx({
    headerWidth: 1600,
    leftFixedWidth: 260,
    rightFixedWidth: 385,
    menuNaturalWidth: 334,
    workspaceNaturalWidth: 488,
    saveBtnWidth: 26,
  });
  assert.ok(wideBudget >= 514, `Expected full budget on 1600px header, got ${wideBudget}`);
  const fullWs = partitionOverflowWithActive(
    STUDIO_WORKSPACE_PRESETS,
    wsWidths,
    wideBudget - 26,
    46,
    0,
    2,
  );
  assert.equal(fullWs.visible.length, 7);
  assert.equal(fullWs.overflow.length, 0);

  const widescreen1360Budget = computeWorkspaceSwitcherBudgetPx({
    headerWidth: 1360,
    leftFixedWidth: 260,
    rightFixedWidth: 385,
    menuNaturalWidth: 334,
    workspaceNaturalWidth: 488,
    saveBtnWidth: 26,
  });
  const partialWs = partitionOverflowWithActive(
    STUDIO_WORKSPACE_PRESETS,
    wsWidths,
    widescreen1360Budget - 26,
    46,
    0,
    2,
  );
  assert.ok(
    partialWs.visible.length >= 3 && partialWs.overflow.length < STUDIO_WORKSPACE_PRESETS.length,
    `Expected multiple visible workspace tabs on 1360px header, got visible=${partialWs.visible.length}, overflow=${partialWs.overflow.length}`,
  );

  // Top menus (8 x 38px + 14px gaps = 318px) must stay fully expanded at >= 320px and collapse minimally at 300px
  const menuWidths = [38, 38, 38, 38, 38, 38, 38, 38];
  assert.equal(computeOverflowSplitIndex(menuWidths, 320, 28, 2), 8);
  assert.equal(computeOverflowSplitIndex(menuWidths, 300, 28, 2), 6);

  // Zero-gap workspace switcher fits all 7 icon-only tabs (7 x 26px = 182px) with zero overflow
  const iconWsWidths = [26, 26, 26, 26, 26, 26, 26];
  const iconWsSplit = partitionOverflowWithActive(
    STUDIO_WORKSPACE_PRESETS,
    iconWsWidths,
    182,
    46,
    0,
    0,
  );
  assert.equal(iconWsSplit.visible.length, 7);
  assert.equal(iconWsSplit.overflow.length, 0);
});

test('PointerSystem: distinct overlapping color tags, toolbar probe overlap, and pointer visual/role resolution', () => {
  // 1. All 8 category tags have unique non-empty hex colors & labels
  assert.equal(POINTER_CATEGORY_TAGS.length, 8);
  const tagColors = new Set(POINTER_CATEGORY_TAGS.map((t) => t.colorHex.toUpperCase()));
  assert.equal(tagColors.size, 8);
  for (const tag of POINTER_CATEGORY_TAGS) {
    assert.ok(POINTER_CATEGORY_TAG_MAP[tag.id]);
    assert.ok(tag.colorHex.startsWith('#'));
  }

  // 2. Camera and Debug roles do not trigger sculpting tools; tool-linked pointers do
  assert.equal(resolvePointerInteractionRole('camera_orbit'), 'camera');
  assert.equal(resolvePointerInteractionRole('camera_focus'), 'camera');
  assert.equal(resolvePointerInteractionRole('debug_inspector'), 'debug');
  assert.equal(resolvePointerInteractionRole('destroy_blast'), 'tool');
  assert.equal(resolvePointerInteractionRole('survey_probe'), 'tool');
  assert.equal(resolvePointerInteractionRole('auto_tool'), 'tool');

  // 3. Combinable overlapping tag filters ('probe' overlaps toolbar tools & survey_probe + debug_inspector)
  const probeTool = BUILTIN_TOOLS.find((t) => t.id === 'probe')!;
  const carveTool = BUILTIN_TOOLS.find((t) => t.id === 'carve')!;
  const meteorTool = BUILTIN_TOOLS.find((t) => t.id === 'meteor')!;
  const launchStarTool = BUILTIN_TOOLS.find((t) => t.id === 'launchStar')!;

  const probeMatches = filterPointerPresetsByCategoryTags(
    POINTER_PRESETS,
    ['probe'],
    'all',
    probeTool,
  ).map((p) => p.id);
  assert.ok(probeMatches.includes('survey_probe'));
  assert.ok(probeMatches.includes('debug_inspector'));
  assert.ok(probeMatches.includes('camera_focus'));
  assert.ok(probeMatches.includes('auto_tool'));

  // Intersection ('all') narrows cleanly: destroy + cosmos_scale -> destroy_cosmic (+ auto_tool when cosmos destroy tool active)
  const destroyCosmos = filterPointerPresetsByCategoryTags(
    POINTER_PRESETS,
    ['destroy', 'cosmos_scale'],
    'all',
    meteorTool,
  ).map((p) => p.id);
  assert.ok(destroyCosmos.includes('destroy_cosmic'));
  assert.ok(destroyCosmos.includes('auto_tool'));
  assert.ok(!destroyCosmos.includes('survey_probe'));

  // Union ('any') returns superset covering camera + debug presets
  const cameraOrDebug = filterPointerPresetsByCategoryTags(
    POINTER_PRESETS,
    ['camera', 'debug'],
    'any',
    carveTool,
  ).map((p) => p.id);
  assert.ok(cameraOrDebug.includes('camera_orbit'));
  assert.ok(cameraOrDebug.includes('camera_focus'));
  assert.ok(cameraOrDebug.includes('debug_inspector'));

  // 4. resolveEffectivePointerVisual tracks shape & colors dynamically for auto_tool and explicit presets
  const autoCarve = resolveEffectivePointerVisual('auto_tool', carveTool);
  assert.equal(autoCarve.shape, 'destroy');
  assert.equal(autoCarve.interactionRole, 'tool');
  assert.ok(autoCarve.tagColors.includes(POINTER_CATEGORY_TAG_MAP.destroy.colorHex));

  const autoProbe = resolveEffectivePointerVisual('auto_tool', probeTool);
  assert.equal(autoProbe.shape, 'survey');
  assert.ok(autoProbe.tagColors.includes(POINTER_CATEGORY_TAG_MAP.probe.colorHex));

  const autoMeteor = resolveEffectivePointerVisual('auto_tool', meteorTool);
  assert.equal(autoMeteor.shape, 'destroy');

  const autoLaunchStar = resolveEffectivePointerVisual('auto_tool', launchStarTool);
  assert.equal(autoLaunchStar.shape, 'cosmos');

  const debugVis = resolveEffectivePointerVisual(POINTER_PRESET_MAP.debug_inspector.id, carveTool);
  assert.equal(debugVis.shape, 'debug');
  assert.equal(debugVis.interactionRole, 'debug');
  assert.equal(debugVis.primaryColor, POINTER_PRESET_MAP.debug_inspector.primaryColor);

  assert.equal(resolvePointerInteractionRole('ui_cursor'), 'ui');
  const uiVis = resolveEffectivePointerVisual(POINTER_PRESET_MAP.ui_cursor.id, carveTool);
  assert.equal(uiVis.shape, 'ui');
  assert.equal(uiVis.interactionRole, 'ui');
  assert.equal(uiVis.tagColors.length, 0);

  assert.equal(resolvePointerInteractionRole('browser_native'), 'native');
  const nativeVis = resolveEffectivePointerVisual(POINTER_PRESET_MAP.browser_native.id, carveTool);
  assert.equal(nativeVis.shape, 'native');
  assert.equal(nativeVis.interactionRole, 'native');
  assert.equal(nativeVis.tagColors.length, 0);
});

test('ButtonColorMarkers: normalizes multi-color palettes, resolves multi-segment contours, and classifies button semantics', () => {
  // 1. Normalization deduplicates case-insensitively, trims blanks, caps at 6, and falls back when empty
  assert.deepEqual(normalizeButtonMarkerColors([]), ['#475569']);
  assert.deepEqual(normalizeButtonMarkerColors(['  ', '']), ['#475569']);
  assert.deepEqual(
    normalizeButtonMarkerColors(['#f43f5e', ' #F43F5E ', '#10b981', '#38bdf8', '#a855f7', '#fb923c', '#eab308', '#ec4899']),
    ['#f43f5e', '#10b981', '#38bdf8', '#a855f7', '#fb923c', '#eab308'],
  );

  // 2. Contour gradient supports 1 color solid, 2-color diagonal split, and 3+ color crisp conic segments
  const singleGrad = resolveButtonContourGradient(['#38BDF8']);
  assert.equal(singleGrad, 'linear-gradient(0deg, #38BDF8, #38BDF8)');

  const dualGrad = resolveButtonContourGradient(['#F43F5E', '#A855F7']);
  assert.equal(
    dualGrad,
    'linear-gradient(135deg, #F43F5E 0%, #F43F5E 50%, #A855F7 50%, #A855F7 100%)',
  );

  const quadGrad = resolveButtonContourGradient(['#F43F5E', '#10B981', '#38BDF8', '#A855F7']);
  assert.ok(quadGrad.startsWith('conic-gradient(from -45deg, '));
  assert.ok(quadGrad.includes('#F43F5E 0deg 90deg'));
  assert.ok(quadGrad.includes('#10B981 90deg 180deg'));
  assert.ok(quadGrad.includes('#38BDF8 180deg 270deg'));
  assert.ok(quadGrad.includes('#A855F7 270deg 360deg'));

  // 3. Tool and pointer button helpers yield rich multi-color arrays pairing tool/pointer accent + category tags
  const meteorTool = BUILTIN_TOOLS.find((t) => t.id === 'meteor')!;
  const meteorColors = getToolButtonMarkerColors(meteorTool);
  assert.ok(meteorColors.length >= 2, `Expected >=2 markers for meteor tool, got ${meteorColors.length}`);
  assert.equal(meteorColors[0].toUpperCase(), meteorTool.attributes.colorHex.toUpperCase());

  const surveyPointer = POINTER_PRESET_MAP.survey_probe;
  const surveyPointerColors = getPointerButtonMarkerColors(surveyPointer);
  assert.ok(surveyPointerColors.length >= 2, 'Expected >=2 markers for tagged pointer preset');
  assert.equal(surveyPointerColors[0].toUpperCase(), surveyPointer.primaryColor.toUpperCase());

  // 4. Explicit button marker props encode count, colors attribute, and CSS custom property
  const explicitProps = buildExplicitButtonMarkerProps(typesToMarkerColors(['destroy', 'cosmos_scale', 'sim']));
  assert.equal(explicitProps['data-btn-explicit'], 'true');
  assert.equal(explicitProps['data-btn-marker-count'], '3');
  assert.equal(
    explicitProps['data-btn-colors'],
    `${BUTTON_TYPE_COLORS.destroy.colorHex},${BUTTON_TYPE_COLORS.cosmos_scale.colorHex},${BUTTON_TYPE_COLORS.sim.colorHex}`,
  );
  assert.ok(
    String((explicitProps.style as Record<string, string>)['--btn-contour-bg']).startsWith('conic-gradient('),
  );

  // 5. Heuristic classifier assigns distinct semantic colors for multi-role UI controls
  const camRenderColors = classifyButtonMarkerColors({
    testId: 'hud-render-camera-btn',
    radialGroup: 'render_style',
    ariaLabel: '视角与渲染样式',
  });
  assert.ok(camRenderColors.includes(BUTTON_TYPE_COLORS.render.colorHex));
  assert.ok(camRenderColors.includes(BUTTON_TYPE_COLORS.camera.colorHex));

  const dangerCosmosColors = classifyButtonMarkerColors({
    testId: 'reset-cosmos-btn',
    title: '重置星球轨道',
  });
  assert.ok(dangerCosmosColors.includes(BUTTON_TYPE_COLORS.danger.colorHex));
  assert.ok(dangerCosmosColors.includes(BUTTON_TYPE_COLORS.cosmos_scale.colorHex));

  const companionColors = classifyButtonMarkerColors({
    testId: 'spore-companion-btn',
    title: '亲子陪娃探索舱',
  });
  assert.ok(companionColors.includes(BUTTON_TYPE_COLORS.companion.colorHex));
  assert.equal(
    (explicitProps.style as Record<string, string>)['--btn-primary-color'],
    BUTTON_TYPE_COLORS.destroy.colorHex,
  );
});

test('CAD Eng default, CAD Eng Light, Geo square, Stained glass, Full-art tile, Gouache print, Constructivist, square solid & adaptive_hud icon style metadata, resolver, store sync, and preference persistence', () => {
  assert.deepEqual(
    UI_ICON_STYLES.map((s) => s.id),
    [
      'cad_eng',
      'cad_eng_light',
      'geo_square',
      'stained_glass',
      'full_art_tile',
      'gouache_print',
      'constructivist',
      'outline',
      'square_solid',
      'adaptive_hud',
    ],
  );
  assert.equal(resolveUiIconStyle(undefined), 'cad_eng');
  assert.equal(resolveUiIconStyle('invalid'), 'cad_eng');
  assert.equal(resolveUiIconStyle('cad_eng'), 'cad_eng');
  assert.equal(resolveUiIconStyle('cad_eng_light'), 'cad_eng_light');
  assert.equal(resolveUiIconStyle('geo_square'), 'geo_square');
  assert.equal(resolveUiIconStyle('stained_glass'), 'stained_glass');
  assert.equal(resolveUiIconStyle('full_art_tile'), 'full_art_tile');
  assert.equal(resolveUiIconStyle('gouache_print'), 'gouache_print');
  assert.equal(resolveUiIconStyle('constructivist'), 'constructivist');
  assert.equal(resolveUiIconStyle('outline'), 'outline');
  assert.equal(resolveUiIconStyle('square_solid'), 'square_solid');
  assert.equal(resolveUiIconStyle('adaptive_hud'), 'adaptive_hud');
  assert.equal(nextUiIconStyle('cad_eng'), 'cad_eng_light');
  assert.equal(nextUiIconStyle('cad_eng_light'), 'geo_square');
  assert.equal(nextUiIconStyle('geo_square'), 'stained_glass');
  assert.equal(nextUiIconStyle('stained_glass'), 'full_art_tile');
  assert.equal(nextUiIconStyle('full_art_tile'), 'gouache_print');
  assert.equal(nextUiIconStyle('gouache_print'), 'constructivist');
  assert.equal(nextUiIconStyle('constructivist'), 'outline');
  assert.equal(nextUiIconStyle('outline'), 'square_solid');
  assert.equal(nextUiIconStyle('square_solid'), 'adaptive_hud');
  assert.equal(nextUiIconStyle('adaptive_hud'), 'cad_eng');

  const prevStyle = getCurrentUiIconStyle();
  setCurrentUiIconStyle('cad_eng');
  assert.equal(getCurrentUiIconStyle(), 'cad_eng');
  setCurrentUiIconStyle('cad_eng_light');
  assert.equal(getCurrentUiIconStyle(), 'cad_eng_light');
  setCurrentUiIconStyle('geo_square');
  assert.equal(getCurrentUiIconStyle(), 'geo_square');
  setCurrentUiIconStyle('stained_glass');
  assert.equal(getCurrentUiIconStyle(), 'stained_glass');
  setCurrentUiIconStyle('full_art_tile');
  assert.equal(getCurrentUiIconStyle(), 'full_art_tile');
  setCurrentUiIconStyle('gouache_print');
  assert.equal(getCurrentUiIconStyle(), 'gouache_print');
  setCurrentUiIconStyle('constructivist');
  assert.equal(getCurrentUiIconStyle(), 'constructivist');
  setCurrentUiIconStyle('adaptive_hud');
  assert.equal(getCurrentUiIconStyle(), 'adaptive_hud');
  setCurrentUiIconStyle('square_solid');
  assert.equal(getCurrentUiIconStyle(), 'square_solid');
  setCurrentUiIconStyle(prevStyle);
  assert.equal(getCurrentUiIconStyle(), prevStyle);

  // Verify dark vs light engineering drafting palettes are strictly distinct
  for (const leg of CONSTRUCTIVIST_LEGENDS) {
    assert.notEqual(CAD_ENG_LIGHT_PALETTE[leg.id].bg, CAD_ENG_PALETTE[leg.id].bg);
    assert.notEqual(CAD_ENG_LIGHT_PALETTE[leg.id].primary, CAD_ENG_PALETTE[leg.id].primary);
    assert.equal(CAD_ENG_LIGHT_PALETTE[leg.id].bg, '#F3F6FA');
    assert.equal(CAD_ENG_LIGHT_PALETTE[leg.id].primary, '#0F172A');
  }

  // Verify all 6 Morandi gouache silhouettes are unique and backed by non-empty SVG paths
  const shapes = CONSTRUCTIVIST_LEGENDS.map((l) => GOUACHE_MORANDI_PALETTE[l.id].shape);
  assert.equal(new Set(shapes).size, 6);
  for (const shape of shapes) {
    assert.ok(GOUACHE_SHAPE_PATHS[shape].startsWith('M'));
  }
  assert.equal(Object.keys(CAD_ENG_PRIMS).length, 67);
  for (const [glyphKey, prims] of Object.entries(CAD_ENG_PRIMS)) {
    assert.ok(prims.length >= 3, `${glyphKey} should define multiple CAD primitives`);
    for (const prim of prims) {
      if (prim[0] === 'l' || prim[0] === 'f') {
        assert.match(prim[1], /^M/, `${glyphKey} SVG path must start with M command: ${prim[1]}`);
      }
    }
  }
  assert.equal(classifyToolIconToLegend('flame'), 'destroy');
  assert.equal(classifyToolIconToLegend('trees'), 'create');
  assert.equal(classifyToolIconToLegend('sun'), 'sim');
  assert.equal(classifyToolIconToLegend('orbit'), 'nav');
  assert.equal(classifyToolIconToLegend('compass'), 'nav');
  assert.equal(classifyToolIconToLegend('radar'), 'probe');
  assert.equal(classifyToolIconToLegend('wand'), 'system');

  assert.deepEqual(
    ADAPTIVE_ICON_SHAPE_PREFS.map((p) => p.id),
    ['auto', 'square', 'rect', 'circle', 'wheel'],
  );
  assert.deepEqual(
    ADAPTIVE_ICON_DENSITIES.map((d) => d.id),
    ['compact', 'standard', 'detailed'],
  );
  assert.equal(resolveAdaptiveIconShapePref('unknown'), 'auto');
  assert.equal(resolveAdaptiveIconShapePref('wheel'), 'wheel');
  assert.equal(resolveAdaptiveIconDensity('unknown'), 'standard');
  assert.equal(resolveAdaptiveIconDensity('detailed'), 'detailed');

  // Constructivist legends & semantic mesh graph verification
  assert.equal(CONSTRUCTIVIST_LEGENDS.length, 6);
  assert.ok(classifyConstructivistGroups({ text: '核爆破坏' }).includes('destroy'));
  assert.ok(classifyConstructivistGroups({ text: '视频导演' }).includes('sim'));
  assert.ok(mapColorsToConstructGroups([BUTTON_TYPE_COLORS.destroy.colorHex]).includes('destroy'));
  const prevLegends = [...getActiveLegendIds()];
  clearLegendHighlight();
  assert.deepEqual(getActiveLegendIds(), []);
  toggleActiveLegendId('destroy', false);
  assert.deepEqual(getActiveLegendIds(), ['destroy']);
  toggleActiveLegendId('sim', true);
  assert.deepEqual(getActiveLegendIds(), ['destroy', 'sim']);
  toggleActiveLegendId('sim', false);
  assert.deepEqual(getActiveLegendIds(), ['sim']);
  toggleActiveLegendId('sim', false);
  assert.deepEqual(getActiveLegendIds(), []);
  if (prevLegends.length > 0) prevLegends.forEach((id) => toggleActiveLegendId(id, true));

  const meshGraph = buildSemanticMeshGraph(BUILTIN_TOOLS);
  assert.ok(meshGraph.nodes.length > BUILTIN_TOOLS.length + 12);
  assert.ok(meshGraph.edges.length > BUILTIN_TOOLS.length);
  const searchHits = searchSemanticMesh(meshGraph, '导演', []);
  assert.ok(searchHits.rankedNodes.length >= 1);
  const hood = getSemanticNeighborhood(meshGraph, 'legend:destroy');
  assert.ok(hood.directIds.size >= 1);
  const related = getRelatedTagsForSelection(BUILTIN_TOOLS, ['destroy'], 4);
  assert.ok(related.length >= 1);
  const layout = computeConstructivistMeshLayout(meshGraph, 1280, 820);
  assert.equal(layout.size, meshGraph.nodes.length);

  const prevShape = getCurrentAdaptiveIconShapePref();
  const prevDensity = getCurrentAdaptiveIconDensity();
  setCurrentAdaptiveIconShapePref('wheel');
  setCurrentAdaptiveIconDensity('detailed');
  assert.equal(getCurrentAdaptiveIconShapePref(), 'wheel');
  assert.equal(getCurrentAdaptiveIconDensity(), 'detailed');
  setCurrentAdaptiveIconShapePref(prevShape);
  setCurrentAdaptiveIconDensity(prevDensity);

  // Geometric shape classification (square / rect / circle / wheel)
  assert.equal(classifyButtonShape({ explicitShape: 'wheel', hasText: true }), 'wheel');
  assert.equal(classifyButtonShape({ hasText: false, inRadialMenu: true }), 'wheel');
  assert.equal(classifyButtonShape({ hasText: false, className: 'w-8 h-8 rounded-full' }), 'circle');
  assert.equal(classifyButtonShape({ hasText: true, className: 'h-7 px-2 flex items-center' }), 'rect');
  assert.equal(classifyButtonShape({ hasText: true, className: 'flex flex-col items-center' }), 'square');
  assert.equal(classifyButtonShape({ hasText: false, className: 'w-7 h-7' }), 'square');
  assert.equal(classifyButtonShape({ hasText: false, width: 44, height: 24 }), 'rect');
  assert.equal(classifyButtonShape({ hasText: false, width: 44, height: 28 }), 'rect');
  assert.equal(classifyButtonShape({ hasText: false, width: 28, height: 56 }), 'rect');
  assert.equal(classifyButtonShape({ hasText: false, width: 28, height: 28 }), 'square');
  assert.equal(classifyButtonAspect(44, 24), 'wide');
  assert.equal(classifyButtonAspect(28, 56), 'tall');
  assert.equal(classifyButtonAspect(28, 28), 'square');

  // Semantic instrument code classification
  assert.equal(classifyButtonInstrumentCode({ text: '电弧激光' }), 'LAS');
  assert.equal(classifyButtonInstrumentCode({ text: '火山熔岩' }), 'THR');
  assert.equal(classifyButtonInstrumentCode({ text: '生态绿化' }), 'BIO');
  assert.equal(classifyButtonInstrumentCode({ radialGroup: 'camera', text: '聚焦' }), 'CAM');
  assert.equal(classifyButtonInstrumentCode({ text: '系统设置' }), 'SYS');

  const mem = new Map<string, string>();
  const origLocalStorage = (globalThis as unknown as { localStorage?: Storage }).localStorage;
  try {
    (globalThis as unknown as { localStorage: Storage }).localStorage = {
      getItem: (k: string) => mem.get(k) ?? null,
      setItem: (k: string, v: string) => {
        mem.set(k, v);
      },
      removeItem: (k: string) => {
        mem.delete(k);
      },
      clear: () => mem.clear(),
      key: (i: number) => Array.from(mem.keys())[i] ?? null,
      get length() {
        return mem.size;
      },
    } as Storage;

    saveStoredPrefs({
      autoSaveEnabled: true,
      iconStyle: 'adaptive_hud',
      adaptiveIconShape: 'circle',
      adaptiveIconDensity: 'detailed',
      buttonDisplayMode: 'both',
    });
    const loaded = loadStoredPrefs();
    assert.equal(loaded.iconStyle, 'adaptive_hud');
    assert.equal(loaded.adaptiveIconShape, 'circle');
    assert.equal(loaded.adaptiveIconDensity, 'detailed');
    assert.equal(loaded.buttonDisplayMode, 'both');

    // Start screen buttons must remain untouched by global icon-style / button markers
    const makeMockButton = (inTitleScreen: boolean) => {
      const styleMap = new Map<string, string>();
      const btn = {
        dataset: {} as DOMStringMap,
        className: 'px-4 py-2 rounded-xs',
        textContent: '进入世界',
        offsetWidth: 120,
        offsetHeight: 36,
        style: {
          getPropertyValue: (k: string) => styleMap.get(k) ?? '',
          setProperty: (k: string, v: string) => {
            styleMap.set(k, v);
          },
        },
        getAttribute: () => null,
        querySelector: () => null,
        closest: (sel: string) =>
          inTitleScreen && sel.includes('data-title-screen') ? ({} as Element) : null,
      } as unknown as HTMLButtonElement;
      return { btn, styleMap };
    };
    const titleBtn = makeMockButton(true);
    applyButtonColorMarkersToElement(titleBtn.btn, { width: 120, height: 36 });
    assert.equal(titleBtn.btn.dataset.btnHasText, undefined);
    assert.equal(titleBtn.styleMap.get('--btn-contour-bg'), undefined);

    const worldBtn = makeMockButton(false);
    applyButtonColorMarkersToElement(worldBtn.btn, { width: 120, height: 36 });
    assert.equal(worldBtn.btn.dataset.btnHasText, 'true');
    assert.ok(worldBtn.styleMap.get('--btn-contour-bg'));
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as unknown as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as unknown as { localStorage: Storage }).localStorage = origLocalStorage;
    }
  }
});

test('Input devices suite: keybinding swap, presets, mouse/wheel/deadzone adaptation, remote & touch helpers', () => {
  // 1. Keybinding conflict auto-swap & presets
  const base = resolveKeyBindings(DEFAULT_KEY_BINDINGS);
  assert.equal(base.forward, 'KeyW');
  const swapped = assignKeyBinding(base, 'forward', 'KeyS');
  assert.equal(swapped.swappedActionId, 'backward');
  assert.equal(swapped.bindings.forward, 'KeyS');
  assert.equal(swapped.bindings.backward, 'KeyW');

  const esdf = KEYBOARD_BINDING_PRESETS.find((p) => p.id === 'esdf_pro');
  assert.ok(esdf);
  assert.equal(esdf!.bindings.forward, 'KeyE');
  assert.equal(matchesSingleKeyEvent('KeyE', esdf!.bindings, 'forward'), true);

  const held = new Set<string>(['KeyE']);
  assert.equal(matchesActionKey(held, esdf!.bindings, 'forward'), true);
  assert.equal(matchesActionKey(held, esdf!.bindings, 'backward'), false);

  // 1b. Expanded default keybinding matrix: 65+ unique conflict-free defaults including all workspace switches
  assert.ok(
    KEY_BINDING_ACTIONS.length >= 65,
    `Expected >= 65 keybindings, got ${KEY_BINDING_ACTIONS.length}`,
  );
  const seenDefaults = new Map<string, string>();
  for (const act of KEY_BINDING_ACTIONS) {
    const norm = normalizeKeyCombo(act.defaultCode);
    assert.ok(
      !seenDefaults.has(norm),
      `Default keybinding conflict: ${norm} used by both ${seenDefaults.get(norm)} and ${act.id}`,
    );
    seenDefaults.set(norm, act.id);
  }
  for (const wsAction of [
    'layoutCycle',
    'layoutObservatory',
    'layoutWorkstation',
    'layoutSpore',
    'layoutStudioPro',
    'wsGame',
    'wsModeling',
    'wsRendering',
    'wsVideo',
    'wsGeology',
    'wsMetabolism',
    'wsCosmos',
    'maximizeArea',
    'toggleIconOnly',
    'undo',
    'redo',
  ]) {
    assert.ok(wsAction in DEFAULT_KEY_BINDINGS, `Missing default binding ${wsAction}`);
  }
  for (const preset of KEYBOARD_BINDING_PRESETS) {
    assert.equal(
      Object.keys(preset.bindings).length,
      KEY_BINDING_ACTIONS.length,
      `Preset ${preset.id} must cover all actions`,
    );
    const used = new Map<string, string>();
    for (const [id, code] of Object.entries(preset.bindings)) {
      const norm = normalizeKeyCombo(code);
      assert.ok(
        !used.has(norm),
        `Preset ${preset.id} conflict: ${norm} on ${used.get(norm)} and ${id}`,
      );
      used.set(norm, id);
    }
  }

  // 1c. Combo formatting, matching & swap
  assert.equal(normalizeKeyCombo('shift+ctrl+Digit1'), 'Ctrl+Shift+Digit1');
  assert.equal(
    formatKeyBindingFromEvent({ code: 'Digit2', altKey: true }),
    'Alt+Digit2',
  );
  assert.equal(formatKeyBindingFromEvent({ code: 'ControlLeft', ctrlKey: true }), 'ControlLeft');
  assert.equal(formatKeyCodeShort('Alt+Digit3'), 'ALT+3');
  assert.equal(formatKeyCodeShort('Ctrl+Space'), 'CTRL+SPACE');
  assert.equal(
    matchesKeyBindingEvent({ code: 'Digit2', altKey: true }, DEFAULT_KEY_BINDINGS, 'wsModeling'),
    true,
  );
  assert.equal(
    matchesKeyBindingEvent({ code: 'Digit2', altKey: false }, DEFAULT_KEY_BINDINGS, 'wsModeling'),
    false,
  );
  assert.equal(
    matchesKeyBindingEvent({ code: 'Digit2', altKey: true }, DEFAULT_KEY_BINDINGS, 'toolTunnel'),
    false,
  );
  assert.equal(
    matchesKeyBindingEvent({ code: 'Space', ctrlKey: true }, DEFAULT_KEY_BINDINGS, 'maximizeArea'),
    true,
  );
  const comboSwapped = assignKeyBinding(base, 'wsGame', 'Alt+Digit2');
  assert.equal(comboSwapped.swappedActionId, 'wsModeling');
  assert.equal(comboSwapped.bindings.wsGame, 'Alt+Digit2');
  assert.equal(comboSwapped.bindings.wsModeling, 'Alt+Digit1');

  // 2. Mouse look & wheel adaptation
  const look = applyMouseLookAdaptation(10, 20, { sensitivity: 1.5, invertY: true, smoothScroll: true });
  assert.equal(look.dx, 15);
  assert.equal(look.dy, -30);

  const wheel = applyMouseWheelAdaptation(100, {
    sensitivity: 1,
    invertY: false,
    smoothScroll: true,
    wheelZoomSpeed: 2,
    invertScroll: true,
  });
  assert.equal(wheel, -200);

  // 3. Gamepad radial deadzone rescaling
  const dzInner = applyRadialDeadzone(0.05, 0.05, 0.15);
  assert.equal(dzInner.x, 0);
  assert.equal(dzInner.y, 0);
  assert.equal(dzInner.normMag, 0);
  assert.equal(dzInner.inDeadzone, true);
  const dzEdge = applyRadialDeadzone(1, 0, 0.2);
  assert.ok(Math.abs(dzEdge.x - 1) < 1e-6);
  assert.ok(Math.abs(dzEdge.normMag - 1) < 1e-6);
  assert.equal(dzEdge.inDeadzone, false);

  // 4. Touch layout & Remote helpers
  const touchLeft = resolveTouchConfig({ layout: 'left_handed', padScale: 1.8, hapticFeedback: false });
  assert.equal(touchLeft.layout, 'left_handed');
  assert.equal(touchLeft.padScale, 1.35);
  assert.equal(touchLeft.hapticFeedback, false);
  assert.match(
    classifyTouchTestGesture({ pointerCount: 2, movedPx: 120, durationMs: 120, pinchDeltaPx: 20 }),
    /双指/,
  );

  const remoteCfg = resolveRemoteConfig({ dpadSensitivity: 2.2, okLongPressAction: 'radial', focusRing: false });
  assert.equal(remoteCfg.dpadSensitivity, 2.2);
  assert.equal(remoteCfg.okLongPressAction, 'radial');
  assert.equal(remoteCfg.focusRing, false);
  assert.equal(matchRemoteButtonFromCode('Enter'), 'ok');
  assert.equal(matchRemoteButtonFromCode('ArrowUp'), 'up');
});

test('Gamepad HAT D-pad decoding, active pad selection, radial default binding, legacy migration, linear velocity joystick, and spatial UI navigation', async () => {
  const {
    applyRadialDeadzone,
    computeJoystickVelocity,
    decodeGamepadHatAxis,
    DEFAULT_GAMEPAD_BUTTON_MAP,
    findGamepadButtonIdsForRole,
    pickActiveGamepadCandidate,
    pickNextSpatialFocusIndex,
    resolveGamepadConfig,
  } = await import('./inputDevices');

  // HAT neutral & cardinal directions
  assert.deepEqual(decodeGamepadHatAxis(3.2857), { up: false, down: false, left: false, right: false });
  assert.deepEqual(decodeGamepadHatAxis(-1.0), { up: true, down: false, left: false, right: false });
  assert.deepEqual(decodeGamepadHatAxis(0.143), { up: false, down: true, left: false, right: false });
  assert.deepEqual(decodeGamepadHatAxis(0.714), { up: false, down: false, left: true, right: false });
  assert.deepEqual(decodeGamepadHatAxis(-0.429), { up: false, down: false, left: false, right: true });

  // Active pad selection skips phantom idle slot 0 when slot 1 reports input
  const phantom = { connected: true, index: 0, axes: [0, 0, 0, 0], buttons: [{ pressed: false, value: 0 }] };
  const active = { connected: true, index: 1, axes: [0, -0.8, 0, 0], buttons: [{ pressed: false, value: 0 }] };
  assert.equal(pickActiveGamepadCandidate([phantom, active], 0.15, 0)?.index, 1);
  // Keeps previously active slot 1 when both are idle
  const activeIdle = { connected: true, index: 1, axes: [0, 0, 0, 0], buttons: [{ pressed: false, value: 0 }] };
  assert.equal(pickActiveGamepadCandidate([phantom, activeIdle], 0.15, 1)?.index, 1);

  // Default button map includes radial menu on both LT & Select and UI focus toggle on RS
  assert.deepEqual(findGamepadButtonIdsForRole(DEFAULT_GAMEPAD_BUTTON_MAP, '呼出环形轮盘'), ['LT', 'Select']);
  assert.deepEqual(findGamepadButtonIdsForRole(DEFAULT_GAMEPAD_BUTTON_MAP, '切换 UI 焦点'), ['RS']);

  // Legacy saved buttonMap without any radial binding auto-migrates Select & LT to open radial wheel
  const migrated = resolveGamepadConfig({
    buttonMap: { Select: '平视归正地平线', LT: '精细瞄准 / 悬停' },
  });
  assert.equal(migrated.buttonMap.Select, '呼出环形轮盘');
  assert.equal(migrated.buttonMap.LT, '呼出环形轮盘');

  // Diagonal deadzone normalization never exceeds unit length
  const diag = applyRadialDeadzone(0.85, 0.85, 0.12);
  assert.equal(diag.inDeadzone, false);
  assert.ok(Math.hypot(diag.x, diag.y) <= 1.0001);
  assert.ok(Math.abs(diag.normMag - 1.0) < 1e-6);

  // Stick power maps strictly linearly to continuous velocity (constant across repeated holds)
  const idleVel = computeJoystickVelocity(0.05, 0.05, 0.12, 10);
  assert.equal(idleVel.active, false);
  assert.equal(idleVel.vx, 0);
  assert.equal(idleVel.vy, 0);
  assert.equal(idleVel.power, 0);

  const halfDefl = 0.12 + 0.5 * (1 - 0.12);
  const halfVel = computeJoystickVelocity(0, -halfDefl, 0.12, 10);
  assert.equal(halfVel.active, true);
  assert.ok(Math.abs(halfVel.power - 0.5) < 1e-6);
  assert.ok(Math.abs(halfVel.vy - -5.0) < 1e-5);
  assert.ok(Math.abs(halfVel.vx) < 1e-6);

  // 2D spatial navigation over a 2x2 button grid
  const grid = [
    { left: 0, top: 0, width: 40, height: 30 }, // 0: top-left
    { left: 60, top: 0, width: 40, height: 30 }, // 1: top-right
    { left: 0, top: 50, width: 40, height: 30 }, // 2: bottom-left
    { left: 60, top: 50, width: 40, height: 30 }, // 3: bottom-right
  ];
  assert.equal(pickNextSpatialFocusIndex(grid, 0, 'right'), 1);
  assert.equal(pickNextSpatialFocusIndex(grid, 0, 'down'), 2);
  assert.equal(pickNextSpatialFocusIndex(grid, 3, 'left'), 2);
  assert.equal(pickNextSpatialFocusIndex(grid, 3, 'up'), 1);
  assert.equal(pickNextSpatialFocusIndex(grid, 0, 'left'), 0);
});

test('Unified stickCameraControl kernel: axis detection, velocity-bound movement, FPS-independent smoothing, and consistent locked/unlocked camera rotation signs', async () => {
  const {
    applyFreeFlightLookRotation,
    applySurfaceLookRotation,
    applyTurntableOrbitRotation,
    combineMoveInputs,
    computeCameraRelativeMoveVelocity,
    computePointerLookAngularStep,
    computeStickLookAngularStep,
    detectHardwareStickAxes,
    normalizeStickVector,
    stepVelocityTowards,
  } = await import('./stickCameraControl');

  // 1. Non-standard DirectInput/Android Bluetooth trigger-axis detection
  assert.deepEqual(detectHardwareStickAxes('standard', [0, 0, 0, 0]), {
    leftX: 0, leftY: 1, rightX: 2, rightY: 3, nonStandardFallback: false,
  });
  assert.deepEqual(detectHardwareStickAxes('', [0, 0, -1.0, 0.05, -0.02, -1.0]), {
    leftX: 0, leftY: 1, rightX: 3, rightY: 4, nonStandardFallback: true,
  });
  assert.deepEqual(detectHardwareStickAxes('', [0, 0, 0.1, -1.0, -1.0, 0.05]), {
    leftX: 0, leftY: 1, rightX: 2, rightY: 5, nonStandardFallback: true,
  });

  // 2. Circular clamp & linear power -> velocity invariant across diagonals & held ticks
  const diagStick = normalizeStickVector(0.9, 0.9, 0.12, 1.0);
  assert.equal(diagStick.active, true);
  assert.ok(Math.abs(diagStick.power - 1.0) < 1e-6);
  const velDiag = computeCameraRelativeMoveVelocity(diagStick, [0, 0, -1], [0, 1, 0], 10);
  assert.ok(Math.abs(velDiag.speed - 10) < 1e-5);
  assert.ok(velDiag.vx > 0 && velDiag.vz < 0 && Math.abs(velDiag.vy) < 1e-6);

  const half = normalizeStickVector(0, 0.12 + 0.5 * (1 - 0.12), 0.12, 1.0);
  const velHalf = computeCameraRelativeMoveVelocity(half, [0, 0, -1], [0, 1, 0], 12);
  assert.ok(Math.abs(velHalf.speed - 6) < 1e-5);
  assert.ok(Math.abs(velHalf.vz + 6) < 1e-5);

  const merged = combineMoveInputs(0.8, 0.8, 1, 0);
  assert.ok(merged.power <= 1.0001);

  // 3. Frame-rate independent exponential smoothing (two 1/60 steps === one 1/30 step)
  const oneBig = stepVelocityTowards([0, 0, 0], [10, 0, 0], true, 12, 16, 1 / 30);
  const stepA = stepVelocityTowards([0, 0, 0], [10, 0, 0], true, 12, 16, 1 / 60);
  const stepB = stepVelocityTowards(stepA, [10, 0, 0], true, 12, 16, 1 / 60);
  assert.ok(Math.abs(oneBig[0] - stepB[0]) < 1e-6);

  // 4. Stick look angular velocity (pure gamepad sens & invertY, independent of mouse)
  const lookUpRight = normalizeStickVector(0.8, 0.6, 0.05, 1.0);
  const angNorm = computeStickLookAngularStep(lookUpRight, 1.0, false, 0.016);
  const angInv = computeStickLookAngularStep(lookUpRight, 1.0, true, 0.016);
  assert.ok(angNorm.yawRightRad > 0 && angNorm.pitchUpRad > 0);
  assert.ok(Math.abs(angNorm.pitchUpRad + angInv.pitchUpRad) < 1e-9);
  const ptrUpRight = computePointerLookAngularStep(20, -15, 1.0, false);
  assert.ok(ptrUpRight.yawRightRad > 0 && ptrUpRight.pitchUpRad > 0);

  // 5. Locked === Unlocked exact sign agreement for turntable orbit (right turns radial toward camRight -Z)
  const orbLocked = applyTurntableOrbitRotation(false, [1, 0, 0], [0, 1, 0], 0, 0, 0.2, 0.15);
  const orbUnlocked = applyTurntableOrbitRotation(true, [1, 0, 0], [0, 1, 0], 0, 0, 0.2, 0.15);
  assert.ok(orbLocked.radial[2] < 0 && orbUnlocked.radial[2] < 0);
  assert.ok(orbLocked.radial[1] < 0 && orbUnlocked.radial[1] < 0);
  assert.ok(Math.hypot(
    orbLocked.radial[0] - orbUnlocked.radial[0],
    orbLocked.radial[1] - orbUnlocked.radial[1],
    orbLocked.radial[2] - orbUnlocked.radial[2],
  ) < 0.05);

  // 6. Locked === Unlocked exact sign agreement for free-flight FPS (right turns toward +X, up tilts toward +Y)
  const fpsLocked = applyFreeFlightLookRotation(false, [0, 0, -1], [0, 1, 0], 0, 0, 0.2, 0.15);
  const fpsUnlocked = applyFreeFlightLookRotation(true, [0, 0, -1], [0, 1, 0], 0, 0, 0.2, 0.15);
  assert.ok(fpsLocked.forward[0] > 0 && fpsUnlocked.forward[0] > 0);
  assert.ok(fpsLocked.forward[1] > 0 && fpsUnlocked.forward[1] > 0);

  // 7. Surface look: right turns fwd toward +X; chase cam decreases camPitch when looking UP while FP increases pitch
  const surfFp = applySurfaceLookRotation([0, 1, 0], [0, 0, -1], 0, 0.2, 0.15, -1.4, 1.4, false);
  const surfChase = applySurfaceLookRotation([0, 1, 0], [0, 0, -1], 0.2, 0.2, 0.15, -1.4, 1.4, true);
  assert.ok(surfFp.forward[0] > 0 && surfChase.forward[0] > 0);
  assert.ok(surfFp.pitchRad > 0);
  assert.ok(surfChase.pitchRad < 0.2);

  // 8. Latched axis detection must NOT switch axes mid-motion when a stick is slammed to ±1.0
  const {
    detectHardwareStickAxesLatched,
    resetHardwareStickAxisCache,
    resolveStickAxesForPreset,
  } = await import('./stickCameraControl');
  resetHardwareStickAxisCache();
  const btKey = '1|BT-Pad|6';
  const idleBt = detectHardwareStickAxesLatched(btKey, '', [0, 0, -1.0, 0.02, -0.01, -1.0]);
  assert.deepEqual(idleBt, { leftX: 0, leftY: 1, rightX: 3, rightY: 4, nonStandardFallback: true });
  // Slamming right stick to full tilt (1.0, -1.0) must keep [3, 4] latched
  const tiltedBt = detectHardwareStickAxesLatched(btKey, '', [0, 0, -1.0, 1.0, -1.0, -1.0]);
  assert.deepEqual(tiltedBt, { leftX: 0, leftY: 1, rightX: 3, rightY: 4, nonStandardFallback: true });
  // Manual preset overrides immediately
  assert.deepEqual(resolveStickAxesForPreset('dual_45', 6), {
    leftX: 0, leftY: 1, rightX: 4, rightY: 5, nonStandardFallback: true,
  });
  assert.deepEqual(resolveStickAxesForPreset('ds_25', 6), {
    leftX: 0, leftY: 1, rightX: 2, rightY: 5, nonStandardFallback: true,
  });
  assert.deepEqual(resolveStickAxesForPreset('standard', 6), {
    leftX: 0, leftY: 1, rightX: 2, rightY: 3, nonStandardFallback: false,
  });
  // Phantom resting trigger on slot 0 must NOT hijack active slot 1 gamepad
  const { pickActiveGamepadCandidate } = await import('./inputDevices');
  const chosen = pickActiveGamepadCandidate(
    [
      { connected: true, index: 0, id: 'Phantom', mapping: '', axes: [0, 0, -1.0, 0, 0, -1.0], buttons: [] },
      { connected: true, index: 1, id: 'Real', mapping: 'standard', axes: [0.6, 0, 0, 0], buttons: [] },
    ],
    0.12,
    0,
  );
  assert.equal(chosen?.index, 1);
  // Once slot 1 is preferred and actively held steady, a noisy earlier slot 0 must NOT steal focus
  const locked = pickActiveGamepadCandidate(
    [
      { connected: true, index: 0, id: 'Noisy', mapping: 'standard', axes: [0.5, 0, 0, 0], buttons: [] },
      { connected: true, index: 1, id: 'Real', mapping: 'standard', axes: [0, -1.0, 0, 0], buttons: [] },
    ],
    0.12,
    1,
  );
  assert.equal(locked?.index, 1);
  resetHardwareStickAxisCache();
});

test('GamepadMovementControl builds and validates all 10 physical gamepad movement schemes (S01-S10)', async () => {
  const {
    GAMEPAD_MOVEMENT_SCHEMES,
    computePhysicalGamepadMovementStep,
    resolveGamepadMovementScheme,
    stepGamepadMovementScheme,
  } = await import('./gamepadMovementControl');
  const { resolveGamepadConfig } = await import('./inputDevices');
  const { stepVelocityTowards } = await import('./stickCameraControl');

  assert.equal(GAMEPAD_MOVEMENT_SCHEMES.length, 10);
  const ids = GAMEPAD_MOVEMENT_SCHEMES.map((s) => s.id);
  assert.deepEqual(ids, ['S01', 'S02', 'S03', 'S04', 'S05', 'S06', 'S07', 'S08', 'S09', 'S10']);
  assert.equal(resolveGamepadMovementScheme('S05'), 'S05');
  assert.equal(resolveGamepadMovementScheme('unknown'), 'S01');
  assert.equal(stepGamepadMovementScheme('S01', -1), 'S10');
  assert.equal(stepGamepadMovementScheme('S10', 1), 'S01');

  const cfg = resolveGamepadConfig({ movementScheme: 'S04' });
  assert.equal(cfg.movementScheme, 'S04');

  // Every scheme (S01-S10) must maintain steady forward velocity without stalling over 120 frames
  const slopedNormal: [number, number, number] = [0, Math.cos(0.42), Math.sin(0.42)];
  for (const scheme of ids) {
    let vel: [number, number, number] = [0, 0, 0];
    let posZ = 0;
    let bodyFwd: [number, number, number] = [0, 0, -1];
    let minSpeedAfterWarmup = Infinity;

    for (let f = 0; f < 120; f++) {
      const res = computePhysicalGamepadMovementStep({
        scheme,
        inputX: 0,
        inputY: 1,
        rawX: 0,
        rawY: 1,
        deadzone: 0.12,
        maxWalkSpeed: 6.0,
        dt: 1 / 60,
        grounded: true,
        walkPhase: f * 0.15,
        camPitchRad: 0.35,
        up: [0, 1, 0],
        surfaceNormal: slopedNormal,
        explorerCamFwd: [0, 0, -1],
        liveCameraForward: [0, -0.3, -0.95],
        playerFwd: bodyFwd,
      });
      assert.equal(res.active, true, `${scheme} should stay active during steady push`);
      if (res.desiredBodyFwd) {
        bodyFwd = res.desiredBodyFwd;
      }
      const dMag = Math.hypot(
        res.directDisplacement[0],
        res.directDisplacement[1],
        res.directDisplacement[2],
      );
      if (dMag > 0) {
        posZ += res.directDisplacement[2];
        vel = res.targetVel;
      } else {
        vel = stepVelocityTowards(vel, res.targetVel, res.active, res.accelRate, res.brakeRate, 1 / 60);
        posZ += vel[2] * (1 / 60);
      }
      if (f >= 25) {
        const sp = Math.hypot(vel[0], vel[1], vel[2]);
        if (sp < minSpeedAfterWarmup) minSpeedAfterWarmup = sp;
      }
    }

    assert.ok(
      minSpeedAfterWarmup > 4.5,
      `${scheme} stalled during 120-frame steady forward hold (minSpeed=${minSpeedAfterWarmup.toFixed(3)})`,
    );
    assert.ok(posZ < -2.0, `${scheme} did not displace continuously forward (posZ=${posZ.toFixed(3)})`);
  }

  // Verify mathematical specialization of distinct schemes:
  // S01 follows liveCameraForward (+X) even when explorerCamFwd points (-Z)
  const s01 = computePhysicalGamepadMovementStep({
    scheme: 'S01',
    inputX: 0,
    inputY: 1,
    rawX: 0,
    rawY: 1,
    deadzone: 0.12,
    maxWalkSpeed: 6.0,
    dt: 1 / 60,
    grounded: true,
    walkPhase: 0,
    camPitchRad: 0.2,
    up: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    explorerCamFwd: [0, 0, -1],
    liveCameraForward: [0.95, -0.3, 0],
    playerFwd: [0, 0, -1],
  });
  assert.ok(s01.targetVel[0] > 5.5 && Math.abs(s01.targetVel[2]) < 0.01);

  // S03 stays strictly orthogonal to tilted surfaceNormal (slope tangent projection)
  const s03 = computePhysicalGamepadMovementStep({
    scheme: 'S03',
    inputX: 0,
    inputY: 1,
    rawX: 0,
    rawY: 1,
    deadzone: 0.12,
    maxWalkSpeed: 6.0,
    dt: 1 / 60,
    grounded: true,
    walkPhase: 0,
    camPitchRad: 0.2,
    up: [0, 1, 0],
    surfaceNormal: slopedNormal,
    explorerCamFwd: [0, 0, -1],
    liveCameraForward: [0, 0, -1],
    playerFwd: [0, 0, -1],
  });
  const s03DotN =
    s03.targetVel[0] * slopedNormal[0] +
    s03.targetVel[1] * slopedNormal[1] +
    s03.targetVel[2] * slopedNormal[2];
  assert.ok(Math.abs(s03DotN) < 1e-6 && s03.useSurfaceTangent === true);

  // S05 turns body forward when pushing right even if throttle Y is 0
  const s05 = computePhysicalGamepadMovementStep({
    scheme: 'S05',
    inputX: 1,
    inputY: 0,
    rawX: 1,
    rawY: 0,
    deadzone: 0.12,
    maxWalkSpeed: 6.0,
    dt: 0.1,
    grounded: true,
    walkPhase: 0,
    camPitchRad: 0.2,
    up: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    explorerCamFwd: [0, 0, -1],
    liveCameraForward: [0, 0, -1],
    playerFwd: [0, 0, -1],
  });
  assert.ok(s05.desiredBodyFwd && s05.desiredBodyFwd[0] > 0.2);

  // S06 produces camera yaw carve when pushing right diagonally
  const s06 = computePhysicalGamepadMovementStep({
    scheme: 'S06',
    inputX: 0.8,
    inputY: 0.6,
    rawX: 0.8,
    rawY: 0.6,
    deadzone: 0.12,
    maxWalkSpeed: 6.0,
    dt: 1 / 60,
    grounded: true,
    walkPhase: 0,
    camPitchRad: 0.2,
    up: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    explorerCamFwd: [0, 0, -1],
    liveCameraForward: [0, 0, -1],
    playerFwd: [0, 0, -1],
  });
  assert.ok(s06.camYawDeltaRad < 0);

  // S07 ignores rotated camera (+X) and still walks fixed compass North (-Z)
  const s07 = computePhysicalGamepadMovementStep({
    scheme: 'S07',
    inputX: 0,
    inputY: 1,
    rawX: 0,
    rawY: 1,
    deadzone: 0.12,
    maxWalkSpeed: 6.0,
    dt: 1 / 60,
    grounded: true,
    walkPhase: 0,
    camPitchRad: 0.2,
    up: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    explorerCamFwd: [1, 0, 0],
    liveCameraForward: [1, 0, 0],
    playerFwd: [1, 0, 0],
  });
  assert.ok(s07.targetVel[2] < -5.8 && Math.abs(s07.targetVel[0]) < 1e-6);

  // S08 diagonal corner compensation reaches high target speed even for 0.68 diagonal raw stick
  const s08 = computePhysicalGamepadMovementStep({
    scheme: 'S08',
    inputX: 0.6,
    inputY: 0.6,
    rawX: 0.68,
    rawY: 0.68,
    deadzone: 0.12,
    maxWalkSpeed: 6.0,
    dt: 1 / 60,
    grounded: true,
    walkPhase: 0,
    camPitchRad: 0.2,
    up: [0, 1, 0],
    surfaceNormal: [0, 1, 0],
    explorerCamFwd: [0, 0, -1],
    liveCameraForward: [0, 0, -1],
    playerFwd: [0, 0, -1],
  });
  assert.ok(s08.speed > 5.0);
});

test('Viewport tile fit simplifies and keeps primary tile at zoom=1 under high zoom instead of shrinking text', () => {
  assert.equal(resolveViewportFitTier(840), 'normal');
  assert.equal(resolveViewportFitTier(580), 'compact');
  assert.equal(resolveViewportFitTier(400), 'ultra');

  assert.equal(computeTileViewportMaxHeight(800, 12), 788);
  assert.equal(computeTileViewportMaxHeight(200, 6), 194);
  assert.equal(computeTileViewportMaxHeight(80, 12), 84);
  assert.equal(computeTileViewportMaxHeight(0, 12), 0);

  // Tile already fits -> zoom stays 1, not simplified
  assert.equal(computeTileFitZoom(320, 788), 1);
  const normalFit = resolveTileViewportFit(800, 460, 12, 0.72, { isPrimaryTile: true, uiZoomScale: 1 });
  assert.equal(normalFit.tier, 'normal');
  assert.equal(normalFit.zoom, 1);
  assert.equal(normalFit.fitted, false);
  assert.equal(normalFit.simplifyPrimary, false);

  // Short / zoomed viewport on PRIMARY tile -> simplify & keep zoom = 1 (enlarged readable fonts, never crushed)
  const shortPrimary = resolveTileViewportFit(220, 460, 6, 0.72, { isPrimaryTile: true, uiZoomScale: 1 });
  assert.equal(shortPrimary.tier, 'ultra');
  assert.equal(shortPrimary.simplifyPrimary, true);
  assert.equal(shortPrimary.zoom, 1);
  assert.equal(shortPrimary.fitted, false);

  // In-app smooth UI zoom (1.8x) on tall window -> triggers simplified primary tile too
  const zoomedPrimary = resolveTileViewportFit(720, 460, 12, 0.72, { isPrimaryTile: true, uiZoomScale: 1.8 });
  assert.equal(zoomedPrimary.simplifyPrimary, true);
  assert.equal(zoomedPrimary.zoom, 1);
  assert.equal(zoomedPrimary.effectiveHeightPx, 400);

  // Secondary tiles clamp gently to minZoom floor (never crushed to microscopic text)
  assert.equal(computeTileFitZoom(2000, 100, 0.72), 0.72);
});

test('Custom paged scrollbar: computeContentProgressMaxScroll excludes bottom overscroll sanctuary and reaches 100% at last tile', () => {
  // 1. Stacked tiles with an 84% bottom overscroll sanctuary:
  // clientSize=500, content ends at 990 (preOverscrollMax=490), sanctuary=420 -> DOM scrollSize=1410 (physicalMax=910)
  // Last tile starts at 800 (within physicalMax=910 so it can reach the top of the viewport)
  const stackedMax = computeContentProgressMaxScroll({
    clientSize: 500,
    scrollSize: 1410,
    overscrollTailSpanPx: 420,
    sectionOffsets: [0, 260, 440, 620, 800],
  });
  assert.equal(stackedMax, 800);
  assert.equal(computeContentProgress(0, stackedMax), 0);
  assert.equal(computeContentProgress(400, stackedMax), 0.5);
  assert.equal(computeContentProgress(800, stackedMax), 1); // Last tile at top = 100%
  assert.equal(computeContentProgress(910, stackedMax), 1); // Scrolling inside blank/art overscroll stays 100%

  const stackedStops = buildSectionStops(
    [
      { id: 't1', label: '01', offsetPx: 0, spanPx: 240 },
      { id: 't2', label: '02', offsetPx: 260, spanPx: 160 },
      { id: 't3', label: '03', offsetPx: 440, spanPx: 160 },
      { id: 't4', label: '04', offsetPx: 620, spanPx: 160 },
      { id: 't5', label: '05', offsetPx: 800, spanPx: 160 },
    ],
    stackedMax,
    500 + stackedMax,
  );
  assert.equal(stackedStops[stackedStops.length - 1].fraction, 1);

  // 2. Desktop minimal layout where all tiles fit on row 1 (offset=0) and ONLY overscroll sanctuary causes DOM overflow
  const singleRowMax = computeContentProgressMaxScroll({
    clientSize: 700,
    scrollSize: 1288,
    overscrollTailSpanPx: 588,
    sectionOffsets: [0, 0, 0, 0, 0],
  });
  assert.equal(singleRowMax, 0);
  assert.equal(computeContentProgress(300, singleRowMax), 0);

  // 3. Tall final section extending beyond 1 viewport (preOverscrollMax=820 > lastSectionOffset=600) still excludes 500px overscroll tail
  const tallLastMax = computeContentProgressMaxScroll({
    clientSize: 700,
    scrollSize: 2020,
    overscrollTailSpanPx: 500,
    sectionOffsets: [0, 300, 600],
  });
  assert.equal(tallLastMax, 820);
  assert.equal(computeContentProgress(820, tallLastMax), 1);
  assert.equal(computeContentProgress(1320, tallLastMax), 1);

  // 4. Unsectioned scroll container with bottomOverscroll excludes sanctuary completely
  const plainOverscrollMax = computeContentProgressMaxScroll({
    clientSize: 500,
    scrollSize: 1320,
    overscrollTailSpanPx: 410,
  });
  assert.equal(plainOverscrollMax, 410);
  assert.equal(computeContentProgress(410, plainOverscrollMax), 1);
});

test('Multi-layer radial menu: configurable layers (1-8), slot distribution, concentric hit-testing, and complete menu backups', () => {
  // 1. BrowserAdaptConfig defaults & clamping for multi-layer radial menu
  assert.equal(DEFAULT_BROWSER_ADAPT_CONFIG.radialLayerCount, 4);
  assert.deepEqual(DEFAULT_BROWSER_ADAPT_CONFIG.radialLayerSlotCounts, [8, 12, 16, 18]);
  assert.equal(DEFAULT_RADIAL_LAYER_COUNT, 4);
  assert.deepEqual(DEFAULT_RADIAL_LAYER_SLOT_COUNTS, [8, 12, 16, 18]);

  const resolvedAdapt = resolveBrowserAdaptConfig({
    radialLayerCount: 99,
    radialLayerSlotCounts: [2, 10, 30, 14],
  });
  assert.equal(resolvedAdapt.radialLayerCount, 8);
  assert.deepEqual(resolvedAdapt.radialLayerSlotCounts, [4, 10, 24, 14]);
  assert.equal(normalizeRadialLayerCount(0), 1);
  assert.equal(normalizeRadialLayerCount(12), 8);
  assert.deepEqual(normalizeRadialLayerSlotCounts([1, 25]), [4, 24, 16, 18]);

  // 2. Concentric geometry scaling across desktop & compact mobile viewports
  const geom3 = computeMultiRingRadialGeometry({
    layerCount: 3,
    layerSlotCounts: [8, 12, 16, 18],
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  assert.equal(geom3.layerCount, 3);
  assert.equal(geom3.rings.length, 3);
  assert.equal(geom3.rings[0].slotCount, 8);
  assert.equal(geom3.rings[1].slotCount, 12);
  assert.equal(geom3.rings[2].slotCount, 16);
  assert.ok(geom3.rings[0].outerR < geom3.rings[1].innerR);
  assert.ok(geom3.rings[1].outerR < geom3.rings[2].innerR);

  const compactGeom4 = computeMultiRingRadialGeometry({
    layerCount: 4,
    layerSlotCounts: [6, 10, 14, 18],
    viewportWidth: 390,
    viewportHeight: 740,
  });
  assert.equal(compactGeom4.rings.length, 4);
  assert.ok(compactGeom4.outerR <= 170);
  assert.ok(compactGeom4.deadzoneR < compactGeom4.innerHubR);

  // 3. Concentric radial selection resolves deadzone + each ring layer accurately
  const hubX = 500;
  const hubY = 450;
  const deadHit = resolveMultiRingRadialSelection(505, 455, hubX, hubY, geom3.rings, geom3.deadzoneR);
  assert.equal(deadHit.inDeadzone, true);
  assert.equal(deadHit.layerIndex, -1);

  const ring0R = (geom3.rings[0].innerR + geom3.rings[0].outerR) * 0.5;
  const ring1R = (geom3.rings[1].innerR + geom3.rings[1].outerR) * 0.5;
  const ring2R = (geom3.rings[2].innerR + geom3.rings[2].outerR) * 0.5;

  // Ring 0 (8 slots): 12 o'clock => slot 0, 3 o'clock => slot 2
  const hitR0Top = resolveMultiRingRadialSelection(hubX, hubY - ring0R, hubX, hubY, geom3.rings, geom3.deadzoneR);
  assert.equal(hitR0Top.layerIndex, 0);
  assert.equal(hitR0Top.slotIndex, 0);
  const hitR0Right = resolveMultiRingRadialSelection(hubX + ring0R, hubY, hubX, hubY, geom3.rings, geom3.deadzoneR);
  assert.equal(hitR0Right.layerIndex, 0);
  assert.equal(hitR0Right.slotIndex, 2);

  // Ring 1 (12 slots): 6 o'clock => slot 6
  const hitR1Bottom = resolveMultiRingRadialSelection(hubX, hubY + ring1R, hubX, hubY, geom3.rings, geom3.deadzoneR);
  assert.equal(hitR1Bottom.layerIndex, 1);
  assert.equal(hitR1Bottom.slotIndex, 6);

  // Ring 2 (16 slots): 9 o'clock => slot 12, and far outer flick clamps to outer layer
  const hitR2Left = resolveMultiRingRadialSelection(hubX - ring2R, hubY, hubX, hubY, geom3.rings, geom3.deadzoneR);
  assert.equal(hitR2Left.layerIndex, 2);
  assert.equal(hitR2Left.slotIndex, 12);
  assert.equal(hitR2Left.hoveredOutside, false);

  const flickFar = resolveMultiRingRadialSelection(hubX, hubY - (geom3.outerR + 80), hubX, hubY, geom3.rings, geom3.deadzoneR);
  assert.equal(flickFar.layerIndex, 2);
  assert.equal(flickFar.slotIndex, 0);
  assert.equal(flickFar.hoveredOutside, true);

  // 4. Ring distribution honors preferredRing when fitting & paginates when capacity shrinks
  const sampleItems = Array.from({ length: 45 }, (_, i) => ({
    id: `item:${i}`,
    label: `项目 ${i}`,
    shortLabel: `项${i}`,
    accentHex: '#38bdf8',
  }));
  const pagedSmall = distributeSectorsIntoRings(sampleItems, 2, [6, 8, 12, 16], 0);
  assert.equal(pagedSmall.totalCapacity, 14);
  assert.equal(pagedSmall.pageCount, 4);
  assert.equal(pagedSmall.rings[0].length, 6);
  assert.equal(pagedSmall.rings[1].length, 8);
  const pagedLast = distributeSectorsIntoRings(sampleItems, 2, [6, 8, 12, 16], 3);
  assert.equal(pagedLast.pageIndex, 3);
  assert.equal(pagedLast.visibleCount, 3);

  // 5. Complete application menu backups in buildMultiLayerRadialSectors
  const ctx: MultiLayerRadialContext = {
    cameraMode: 'explorer',
    locomotionMode: 'walk_jetpack',
    terrainOverlay: 'material',
    activeToolId: 'carve',
    simPaused: false,
    isFullscreen: false,
    zenViewport: false,
    iconOnlyMode: false,
    buttonDisplayMode: 'both',
    uiLayoutMode: 'workstation',
    iconStyle: 'cad_eng',
    terrainRenderMode: 'smooth',
    smoothMeshAlgorithm: 'surface_nets',
    blockyRenderAlgorithm: 'gpu_dda',
    fluidRenderStyle: 'ssfr',
    qualityPreset: 'high',
    touchEnabled: false,
    muted: false,
    fluidRadialDrag: true,
    leftDockOpen: true,
    bottomDockOpen: true,
    activeRightTab: 'observatory',
    showCoordGrid: true,
    showGravityVectors: false,
    wireframe: false,
    cutawayActive: false,
    orbitUnlocked: false,
    pointerLocked: false,
    mapsOpen: false,
    directorOpen: false,
    seedModalOpen: false,
    architectureOpen: false,
    debugInspectorOpen: false,
    customTools: [
      createCustomToolTemplate('probe', {
        id: 'custom_probe_1',
        name: '自定义声波钻探',
        desc: '测试自定义工具进圆盘',
      }),
    ],
  };

  // ui_hub aggregates quick sub-menus, inspector panels, modals, tools, actions & workspace switchers
  const hubItems = buildMultiLayerRadialSectors('ui_hub', ctx);
  assert.ok(hubItems.length >= 30);
  assert.ok(hubItems.some((i) => i.id === 'sub:panels'));
  assert.ok(hubItems.some((i) => i.id === 'sub:modals'));
  assert.ok(hubItems.some((i) => i.id === 'sub:workspace'));
  assert.ok(hubItems.some((i) => i.id === 'panel:system'));
  assert.ok(hubItems.some((i) => i.id === 'modal:semantic_mesh'));

  // panels group backs up all 9 RightInspectorTabs + dock toggles + sub-menu links
  const panelItems = buildMultiLayerRadialSectors('panels', ctx);
  for (const tabId of ['observatory', 'gravity', 'atmos', 'metabolism', 'survey', 'studio', 'system', 'debug', 'companion']) {
    assert.ok(panelItems.some((i) => i.id === `panel:${tabId}`), `Missing panel:${tabId}`);
  }

  // modals group backs up seed/maps/director/semantic_mesh/architecture/pause/share/debug_inspector + save/undo/redo/reset
  const modalItems = buildMultiLayerRadialSectors('modals', ctx);
  for (const modalId of ['seed', 'maps', 'director', 'semantic_mesh', 'architecture', 'pause', 'share', 'debug_inspector']) {
    assert.ok(modalItems.some((i) => i.id === `modal:${modalId}`), `Missing modal:${modalId}`);
  }
  assert.ok(modalItems.some((i) => i.id === 'action:return_title'));

  // workspace group backs up all 4 UI layouts, 3 button display modes, and all 10 icon styles
  const workspaceItems = buildMultiLayerRadialSectors('workspace', ctx);
  assert.ok(workspaceItems.some((i) => i.id === 'layout:workstation'));
  assert.ok(workspaceItems.some((i) => i.id === 'layout:studio_pro'));
  assert.ok(workspaceItems.some((i) => i.id === 'icon_style:cad_eng'));
  assert.ok(workspaceItems.some((i) => i.id === 'icon_style:cad_eng_light'));
  assert.ok(workspaceItems.some((i) => i.id === 'display:both'));

  // tools group backs up every BUILTIN_TOOLS + customTools cleanly across 3+ layers
  const toolItems = buildMultiLayerRadialSectors('tools', ctx);
  for (const t of BUILTIN_TOOLS) {
    assert.ok(toolItems.some((i) => i.id === `tool:${t.id}`), `Missing tool:${t.id}`);
  }
  assert.ok(toolItems.some((i) => i.id === 'tool:custom_probe_1'));
});

test('Fisheye radial menu Mode 2: dense micro-button layout, proximity-based magnification, and stable hit-testing', () => {
  // 1. radialMenuMode defaults to hexagonal honeycomb pure-icon fisheye mode
  assert.equal(DEFAULT_BROWSER_ADAPT_CONFIG.radialMenuMode, 'fisheye_cluster');
  assert.equal(resolveBrowserAdaptConfig(undefined).radialMenuMode, 'fisheye_cluster');
  assert.equal(
    resolveBrowserAdaptConfig({ radialMenuMode: 'concentric_rings' }).radialMenuMode,
    'concentric_rings',
  );

  // Multi-level detection, reserved menu navigation helpers, & opposite-color contrast adjustment helpers
  assert.equal(isMultiLevelRadialItem({ id: 'sub:tools' }), true);
  assert.equal(isMultiLevelRadialItem({ id: 'cam:explorer' }), false);
  assert.equal(isMenuNavRadialItem({ id: 'nav:back' }), true);
  assert.equal(isMenuNavRadialItem({ id: 'nav:pin_lock' }), true);
  assert.equal(isMenuNavRadialItem({ id: 'cam:explorer' }), false);
  const navSample = buildRadialMenuNavItems({ locked: true, canGoBack: true, isAtHub: false });
  assert.equal(navSample.length, 6);
  assert.equal(navSample.find((n) => n.id === 'nav:pin_lock')?.active, true);
  const darkenedCyan = resolveContrastIconColor('#38bdf8', true);
  const liftedNavy = resolveContrastIconColor('#0f172a', false);
  assert.notEqual(darkenedCyan.toLowerCase(), '#38bdf8');
  assert.notEqual(liftedNavy.toLowerCase(), '#0f172a');

  const ctx: MultiLayerRadialContext = {
    cameraMode: 'explorer',
    locomotionMode: 'walk_jetpack',
    terrainOverlay: 'material',
    activeToolId: 'carve',
    simPaused: false,
    isFullscreen: false,
    zenViewport: false,
    iconOnlyMode: false,
    buttonDisplayMode: 'both',
    uiLayoutMode: 'workstation',
    iconStyle: 'cad_eng',
    terrainRenderMode: 'smooth',
    smoothMeshAlgorithm: 'surface_nets',
    blockyRenderAlgorithm: 'gpu_dda',
    fluidRenderStyle: 'ssfr',
    qualityPreset: 'high',
    touchEnabled: false,
    muted: false,
    fluidRadialDrag: true,
    leftDockOpen: true,
    bottomDockOpen: true,
    activeRightTab: null,
    showCoordGrid: false,
    showGravityVectors: false,
    wireframe: false,
    cutawayActive: false,
    orbitUnlocked: false,
    pointerLocked: false,
    mapsOpen: false,
    directorOpen: false,
    seedModalOpen: false,
    architectureOpen: false,
    debugInspectorOpen: false,
    customTools: [],
  };

  // 2. Dense Mode 2 catalog aggregates 85+ unique icons (sub:* portals, panels, modals, cameras, render algos, tools, workspace)
  const denseHubItems = buildFisheyeDenseItems('ui_hub', ctx);
  assert.ok(denseHubItems.length >= 85, `Expected >= 85 dense items, got ${denseHubItems.length}`);
  const idSet = new Set(denseHubItems.map((it) => it.id));
  assert.equal(idSet.size, denseHubItems.length, 'Dense fisheye items must be deduplicated');
  assert.ok(idSet.has('sub:panels'));
  assert.ok(idSet.has('sub:render_style'));
  assert.ok(idSet.has('panel:observatory'));
  assert.ok(idSet.has('cam:explorer'));
  assert.ok(idSet.has('tool:carve'));
  assert.ok(idSet.has('icon_style:cad_eng'));

  // 8-level honeycomb supports 9 concentric hex rings (270 cells) cleanly
  const layout8 = computeFisheyeConstellationLayout({
    items: denseHubItems,
    layerCount: 8,
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  assert.equal(layout8.geometry.hexRingCount, 9);
  assert.equal(layout8.totalCapacity, 270);

  // 3. Layout packs higher capacity across hexagonal honeycomb rings approximating a circle
  const layout = computeFisheyeConstellationLayout({
    items: denseHubItems,
    layerCount: 3,
    layerSlotCounts: [8, 12, 16, 18],
    pageIndex: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  assert.equal(layout.geometry.layerCount, 3);
  assert.equal(layout.geometry.hexRingCount, 4);
  assert.deepEqual(layout.geometry.ringCapacities, [6, 12, 18, 24]);
  assert.ok(layout.totalCapacity >= 55);
  assert.ok(layout.nodes.length >= 55);

  // Verify unique axial hex coordinates & ring 1 forms a regular hexagon equidistant at hexPitch
  const hexKeySet = new Set(layout.nodes.map((n) => `${n.hexQ},${n.hexR}`));
  assert.equal(hexKeySet.size, layout.nodes.length, 'Hex coordinates must be unique');
  const ring1 = layout.nodes.filter((n) => n.layerIndex === 0);
  assert.equal(ring1.length, 6);
  for (const n of ring1) {
    assert.ok(
      Math.abs(n.radius - layout.geometry.hexPitch) < 0.1,
      `Ring 1 hex node should sit at hexPitch (${layout.geometry.hexPitch}), got ${n.radius}`,
    );
    assert.equal(
      isMenuNavRadialItem(n.item),
      true,
      `Ring 0 cell must be reserved for menu navigation, got ${n.item.id}`,
    );
  }
  const ring1Ids = new Set(ring1.map((n) => n.item.id));
  for (const navId of ['nav:back', 'nav:pin_lock', 'nav:hub', 'nav:prev_page', 'nav:next_page', 'nav:close']) {
    assert.ok(ring1Ids.has(navId), `Ring 0 missing reserved nav button ${navId}`);
  }

  // Sub-menu layouts also reserve all 6 Ring-0 slots strictly for menu navigation
  const subMenuItems = buildFisheyeDenseItems('tools', ctx);
  const subMenuLayout = computeFisheyeConstellationLayout({
    items: subMenuItems,
    layerCount: 3,
    pageIndex: 0,
    viewportWidth: 1440,
    viewportHeight: 900,
  });
  const subRing0 = subMenuLayout.nodes.filter((n) => n.layerIndex === 0);
  assert.equal(subRing0.length, 6);
  assert.ok(subRing0.every((n) => isMenuNavRadialItem(n.item)));

  // 4. Proximity fisheye scaling: node directly under pointer hits maxScale with zero drift; far nodes shrink
  const targetNode = layout.nodes[Math.floor(layout.nodes.length / 2)];
  const oppositeNode = layout.nodes.reduce((farthest, cur) => {
    const curD = Math.hypot(cur.baseX - targetNode.baseX, cur.baseY - targetNode.baseY);
    const farD = Math.hypot(farthest.baseX - targetNode.baseX, farthest.baseY - targetNode.baseY);
    return curD > farD ? cur : farthest;
  }, layout.nodes[0]);

  const transforms = computeFisheyeNodeTransforms({
    nodes: layout.nodes,
    pointerRelX: targetNode.baseX,
    pointerRelY: targetNode.baseY,
    lensRadius: layout.geometry.lensRadius,
    minScale: layout.geometry.minScale,
    maxScale: layout.geometry.maxScale,
    inDeadzone: false,
    baseButtonRadius: layout.geometry.baseButtonRadius,
    minGapPx: layout.geometry.minGapPx,
    innerHubR: layout.geometry.innerHubR,
  });

  const targetTf = transforms[targetNode.index];
  const oppositeTf = transforms[oppositeNode.index];
  assert.ok(Math.abs(targetTf.scale - layout.geometry.maxScale) < 1e-3);
  assert.ok(targetTf.x - targetNode.baseX === 0 && targetTf.y - targetNode.baseY === 0);
  assert.ok(oppositeTf.scale < targetTf.scale);
  assert.ok(oppositeTf.scale <= layout.geometry.minScale + 0.05);
  assert.ok(targetTf.zIndex > oppositeTf.zIndex);

  // Strict zero-overlap invariant across ALL pairs of icons under maximum zoom
  for (let i = 0; i < transforms.length; i++) {
    for (let j = i + 1; j < transforms.length; j++) {
      const rI = layout.geometry.baseButtonRadius * transforms[i].scale;
      const rJ = layout.geometry.baseButtonRadius * transforms[j].scale;
      const reqDist = rI + rJ + layout.geometry.minGapPx;
      const actualDist = Math.hypot(
        transforms[j].x - transforms[i].x,
        transforms[j].y - transforms[i].y,
      );
      assert.ok(
        actualDist >= reqDist - 0.5,
        `Hex icons ${i} and ${j} overlap: dist=${actualDist.toFixed(2)} < req=${reqDist.toFixed(2)}`,
      );
    }
  }

  // Deadzone keeps calm uniform scale
  const deadTransforms = computeFisheyeNodeTransforms({
    nodes: layout.nodes,
    pointerRelX: 2,
    pointerRelY: 2,
    lensRadius: layout.geometry.lensRadius,
    minScale: layout.geometry.minScale,
    maxScale: layout.geometry.maxScale,
    inDeadzone: true,
    baseButtonRadius: layout.geometry.baseButtonRadius,
    minGapPx: layout.geometry.minGapPx,
    innerHubR: layout.geometry.innerHubR,
  });
  assert.ok(deadTransforms.every((tf) => tf.scale === 0.94 && tf.focusWeight === 0));

  // 5. Hit-testing respects deadzone & picks the node nearest the resting coordinate without cursor drift
  const centerX = 640;
  const centerY = 420;
  const deadSel = resolveFisheyeRadialSelection(centerX + 4, centerY - 3, centerX, centerY, layout);
  assert.equal(deadSel.inDeadzone, true);
  assert.equal(deadSel.nodeIndex, -1);

  const nodeSel = resolveFisheyeRadialSelection(
    centerX + targetNode.baseX + 2,
    centerY + targetNode.baseY - 2,
    centerX,
    centerY,
    layout,
  );
  assert.equal(nodeSel.inDeadzone, false);
  assert.equal(nodeSel.nodeIndex, targetNode.index);

  // 6. Detached hexagonal magnifier loupe extracts exact 1-ring neighbors & NEVER overlaps main honeycomb
  const innerTarget = layout.nodes.find((n) => n.layerIndex === 1) ?? layout.nodes[10];
  const hood = extractHexNeighborhood(layout.nodes, innerTarget.index);
  assert.ok(hood);
  assert.equal(hood.center.index, innerTarget.index);
  assert.equal(hood.neighbors.length, 6);
  for (const slot of hood.neighbors) {
    assert.ok(Math.abs(Math.hypot(slot.unitX, slot.unitY) - 1) < 1e-6);
  }
  assert.ok(hood.filledCount >= 4 && hood.filledCount <= 7);

  // Right-side placement when menu is centered/left
  const loupeRight = computeHexLoupePlacement({
    menuCenterX: 480,
    menuCenterY: 450,
    mainOuterR: layout.geometry.outerR,
    mainHexPitch: layout.geometry.hexPitch,
    viewportWidth: 1440,
    viewportHeight: 900,
    pointerRelX: 20,
    pointerRelY: 0,
    gapPx: 20,
  });
  assert.equal(loupeRight.side, 'right');
  const distRight = Math.hypot(loupeRight.centerX - 480, loupeRight.centerY - 450);
  assert.ok(
    distRight >= layout.geometry.outerR + loupeRight.loupeOuterR + 19,
    `Loupe overlaps main honeycomb: dist=${distRight} < required=${layout.geometry.outerR + loupeRight.loupeOuterR + 20}`,
  );

  // Flips to left when menu sits close to right viewport edge
  const loupeLeft = computeHexLoupePlacement({
    menuCenterX: 1120,
    menuCenterY: 450,
    mainOuterR: layout.geometry.outerR,
    mainHexPitch: layout.geometry.hexPitch,
    viewportWidth: 1440,
    viewportHeight: 900,
    gapPx: 20,
  });
  assert.equal(loupeLeft.side, 'left');
  const distLeft = Math.hypot(loupeLeft.centerX - 1120, loupeLeft.centerY - 450);
  assert.ok(distLeft >= layout.geometry.outerR + loupeLeft.loupeOuterR + 19);
});

test('Blender-style Ctrl+Space single-module maximize matches shortcut and covers all bars and docks', () => {
  // Exact Ctrl+Space match (both code and key)
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'Space', ctrlKey: true }), true);
  assert.equal(isCtrlSpaceAreaShortcut({ key: ' ', ctrlKey: true }), true);

  // Rejects modified combos, non-Ctrl Space, and IME composing
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'Space', ctrlKey: false }), false);
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'Space', ctrlKey: true, shiftKey: true }), false);
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'Space', ctrlKey: true, altKey: true }), false);
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'Space', ctrlKey: true, metaKey: true }), false);
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'Space', ctrlKey: true, isComposing: true }), false);
  assert.equal(isCtrlSpaceAreaShortcut({ code: 'KeyK', ctrlKey: true }), false);

  // Covers menu bars, context bars, left/right rails, bottom docks, inspectors, and 3D viewport
  const ids = new Set(MAXIMIZABLE_AREA_RULES.map((r) => r.id));
  for (const requiredId of [
    'cad-top-bar',
    'studio-top-menubar',
    'cosmos-command-header',
    'observatory-top-bar',
    'mobile-compact-top-bar',
    'viewport-context-header',
    'studio-viewport-subheader',
    'left-tool-palette',
    'studio-left-tool-rail',
    'observatory-left-rail',
    'cosmos-left-toolbar',
    'right-activity-rail',
    'right-legend-dock',
    'right-inspector-pane',
    'right-inspector-dock',
    'studio-right-dock',
    'observatory-right-drawer',
    'bottom-parameter-bench',
    'cad-bottom-dock',
    'studio-bottom-timeline',
    'observatory-bottom-vernier',
    'mobile-compact-bottom-dock',
    'planet-stage-wrapper',
  ]) {
    assert.ok(ids.has(requiredId), `Missing maximizable area rule for ${requiredId}`);
  }

  // Ensures inner sub-bars (activity rail, legend dock, inspector pane) precede outer container
  const idxRail = MAXIMIZABLE_AREA_RULES.findIndex((r) => r.id === 'right-activity-rail');
  const idxPane = MAXIMIZABLE_AREA_RULES.findIndex((r) => r.id === 'right-inspector-pane');
  const idxDock = MAXIMIZABLE_AREA_RULES.findIndex((r) => r.id === 'right-inspector-dock');
  assert.ok(idxRail >= 0 && idxRail < idxDock);
  assert.ok(idxPane >= 0 && idxPane < idxDock);

  // Ensures full bottom bench precedes inner cad-bottom-dock so slim header bar stays included
  const idxBench = MAXIMIZABLE_AREA_RULES.findIndex((r) => r.id === 'bottom-parameter-bench');
  const idxCadBottom = MAXIMIZABLE_AREA_RULES.findIndex((r) => r.id === 'cad-bottom-dock');
  assert.ok(idxBench >= 0 && idxBench < idxCadBottom);
});

test('Batch 1 SystemScienceHub: ConservationKernel, dual-tier EventLedger, strict Causal DAG, peak-preserving EntropyTimeline, and JSONL/CSV exports', () => {
  // 1. Conservation status classifier thresholds
  assert.equal(classifyConservationStatus(0, false), 'conserved');
  assert.equal(classifyConservationStatus(5e-6, false), 'conserved');
  assert.equal(classifyConservationStatus(5e-6, true), 'open_boundary');
  assert.equal(classifyConservationStatus(2e-4, false), 'warning');
  assert.equal(classifyConservationStatus(2e-4, true), 'warning');
  assert.equal(classifyConservationStatus(5e-3, false), 'violated');
  assert.equal(classifyConservationStatus(Number.NaN, false), 'violated');

  // 2. Dual-tier EventLedger overflow retains phase/critical milestones and drops dangling edges
  const hub = new SystemScienceHub({
    branchId: 'test-b1',
    ringCapacity: 8,
    milestoneCapacity: 4,
    timelineCapacity: 8,
  });

  const mCritical = hub.recordEvent({
    simTimeSec: 0.1,
    domain: 'cosmos',
    severity: 'critical',
    code: ScienceEventCode.BODY_COLLISION,
    label: 'critical impact',
  });
  const mPhase = hub.recordEvent({
    simTimeSec: 0.2,
    domain: 'geology',
    severity: 'phase',
    code: ScienceEventCode.EPOCH_TRANSITION,
    label: 'phase epoch',
    causeIds: [mCritical.id],
  });

  let prevInfoId = mPhase.id;
  for (let i = 0; i < 12; i++) {
    const rec = hub.recordEvent({
      simTimeSec: 1 + i * 0.5,
      domain: 'terrain',
      severity: 'info',
      code: ScienceEventCode.TERRAIN_SCULPT,
      label: `edit-${i}`,
      causeIds: [prevInfoId],
    });
    prevInfoId = rec.id;
  }

  const snapOverflow = hub.getSnapshot();
  assert.ok(
    snapOverflow.events.some((e) => e.id === mCritical.id),
    'critical milestone must survive ring overflow',
  );
  assert.ok(
    snapOverflow.events.some((e) => e.id === mPhase.id),
    'phase milestone must survive ring overflow',
  );
  const infoEvents = snapOverflow.events.filter((e) => e.severity === 'info');
  assert.equal(infoEvents.length, 8, 'ordinary ring buffer must stay capped at ringCapacity');
  const retainedIds = new Set(snapOverflow.events.map((e) => e.id));
  for (const edge of snapOverflow.edges) {
    assert.ok(retainedIds.has(edge.causeId) && retainedIds.has(edge.effectId), 'no dangling causal edges allowed');
    assert.ok(edge.causeId < edge.effectId, 'causal edges must be strictly acyclic (causeId < effectId)');
  }

  // 3. Strict DAG validation & multi-domain ancestor/descendant traversal
  const dagHub = new SystemScienceHub({
    branchId: 'test-dag',
    ringCapacity: 64,
    milestoneCapacity: 16,
    timelineCapacity: 12,
  });
  const eCosmos = dagHub.recordEvent({
    simTimeSec: 1.0,
    domain: 'cosmos',
    severity: 'phase',
    code: ScienceEventCode.BODY_LAUNCH,
    label: 'launch',
    causeIds: [99999, 0, -5], // non-existent / future IDs must be rejected
  });
  assert.equal(eCosmos.causeIds.length, 0);

  const eImpact = dagHub.recordEvent({
    simTimeSec: 2.0,
    domain: 'cosmos',
    severity: 'critical',
    code: ScienceEventCode.BODY_COLLISION,
    label: 'impact',
    causeIds: [eCosmos.id, eCosmos.id, eCosmos.id + 10], // self/future & duplicate rejected
  });
  assert.deepEqual(eImpact.causeIds, [eCosmos.id]);

  const eGeo = dagHub.recordEvent({
    simTimeSec: 2.8,
    domain: 'geology',
    severity: 'phase',
    code: ScienceEventCode.VOLCANO_ERUPTION,
    label: 'magma pulse',
    causeIds: [eImpact.id],
  });
  const eFvm = dagHub.recordEvent({
    simTimeSec: 3.1,
    domain: 'fvm',
    severity: 'info',
    code: ScienceEventCode.FVM_REACTION_MODE,
    label: 'reaction ignite',
    causeIds: [eGeo.id],
  });

  const ancestors = dagHub.getAncestors(eFvm.id);
  assert.ok(ancestors.includes(eGeo.id) && ancestors.includes(eImpact.id) && ancestors.includes(eCosmos.id));
  const descendants = dagHub.getDescendants(eCosmos.id);
  assert.ok(descendants.includes(eImpact.id) && descendants.includes(eGeo.id) && descendants.includes(eFvm.id));

  // 4. Welford rolling spike detection + peak-preserving downsampling
  for (let i = 0; i < 10; i++) {
    dagHub.updateConservationAndSample(
      {
        simTimeSec: 4.0 + i * 0.5,
        fvm: {
          totalMassKg: 1000,
          totalEnergyJ: 5000,
          boundaryFeedMassKg: 0,
          boundaryExhaustMassKg: 0,
          absMassErrKg: 0,
          relMassErr: 0,
          openBoundary: false,
          entropyProdRate: 1.0 + (i % 2) * 0.02,
        },
        cosmos: {
          bodyCount: 3,
          totalMassKg: 1e6,
          kineticEnergyJ: 1e4,
          potentialEnergyJ: -2e4,
          energyDriftRel: 1e-6,
        },
      },
      { forceSample: true },
    );
  }
  // Inject a clear entropy spike after baseline
  dagHub.updateConservationAndSample(
    {
      simTimeSec: 10.0,
      fvm: {
        totalMassKg: 1000,
        totalEnergyJ: 5000,
        boundaryFeedMassKg: 0,
        boundaryExhaustMassKg: 0,
        absMassErrKg: 0,
        relMassErr: 0,
        openBoundary: false,
        entropyProdRate: 12.5,
      },
      astrophysics: {
        stellarFluxRate: 1.5,
        volcanicHeatRate: 2.0,
      },
    },
    { forceSample: true },
  );
  // Push additional samples to trigger pairwise peak-preserving downsampling (cap = 12)
  for (let i = 0; i < 10; i++) {
    dagHub.updateConservationAndSample(
      {
        simTimeSec: 11.0 + i * 0.5,
        fvm: {
          totalMassKg: 1000,
          totalEnergyJ: 5000,
          boundaryFeedMassKg: 0,
          boundaryExhaustMassKg: 0,
          absMassErrKg: 0,
          relMassErr: 0,
          openBoundary: false,
          entropyProdRate: 1.0,
        },
      },
      { forceSample: true },
    );
  }

  const finalSnap = dagHub.getSnapshot();
  assert.ok(finalSnap.timeline.length <= 12, 'timeline must respect timelineCapacity via downsampling');
  const maxEntropySample = Math.max(...finalSnap.timeline.map((s) => s.totalEntropyProdRate));
  assert.ok(maxEntropySample >= 15.0, `peak-preserving downsampling must retain spike peak (got ${maxEntropySample})`);
  assert.ok(
    finalSnap.events.some((e) => e.code === ScienceEventCode.ENTROPY_SPIKE),
    'Welford rolling baseline detector must fire ENTROPY_SPIKE',
  );
  assert.ok(
    finalSnap.timeline.some((s) => s.markerEventIds.length > 0),
    'downsampling must merge markerEventIds',
  );

  // 5. JSONL & CSV exports
  const jsonl = exportLedgerAsJsonl(finalSnap);
  const jsonLines = jsonl.trim().split('\n');
  assert.ok(jsonLines.length >= 1 + finalSnap.events.length);
  const parsedLines = jsonLines.map((line) => JSON.parse(line) as { type: string });
  assert.equal(parsedLines[0]?.type, 'header');
  assert.ok(parsedLines.some((l) => l.type === 'event'));
  assert.ok(parsedLines.some((l) => l.type === 'causal_edge'));

  const csv = exportEntropyTimelineAsCsv(finalSnap);
  const csvLines = csv.trim().split('\n');
  assert.equal(csvLines.length, 1 + finalSnap.timeline.length);
  assert.ok(csvLines[0]?.includes('totalEntropyProdRate'));

  // 6. Reset clears ledger & switches branchId
  dagHub.reset('branch-reset');
  const resetSnap = dagHub.getSnapshot();
  assert.equal(resetSnap.branchId, 'branch-reset');
  assert.equal(resetSnap.events.length, 0);
  assert.equal(resetSnap.edges.length, 0);
  assert.equal(resetSnap.timeline.length, 0);
});

test('Batch 2 CrossScaleCoupler: strict mass/energy TransferPacket closure, latent heat, volatile clamping, comet->rain emergence, and exports', () => {
  const coupler = new CrossScaleCoupler();
  const initRes = coupler.getAuditSnapshot().reservoir;

  // 1. Impact partitioning conservation (solid + vapor + liquid === bodyMassKg)
  const bodyMass = 2.0e17;
  const speed = 2500;
  const impact = coupler.transferImpactAndAblation({
    simTimeSec: 1.0,
    bodyMassKg: bodyMass,
    volatileFraction: 0.6,
    impactSpeedMs: speed,
    causeEventId: 1,
  });
  const sumMass = impact.solidMassKg + impact.vaporMassKg + impact.liquidMassKg;
  assert.ok(Math.abs(sumMass - bodyMass) / bodyMass < 1e-12, 'impact mass must partition strictly');
  const expectedKE = 0.5 * bodyMass * speed * speed;
  assert.ok(Math.abs(impact.thermalEnergyJ - expectedKE) / expectedKE < 1e-12, 'impact KE must transfer strictly');

  // 2. Tidal dissipation triggers volcano threshold cleanly
  const t1 = coupler.transferTidalDissipation({
    simTimeSec: 2.0,
    dtSec: 1.0,
    tidalPowerW: 9.0e20,
    causeEventId: 2,
  });
  assert.equal(t1.depositedJ, 9.0e20);
  assert.equal(t1.shouldTriggerVolcano, true, 'crossing threshold must signal volcano trigger');

  // 3. Volcanic degassing clamps strictly to available mantle volatiles (never negative)
  const deg = coupler.transferVolcanicDegassing({
    simTimeSec: 3.0,
    requestedH2oKg: 1e30, // exceed reserve intentionally
    requestedCo2Kg: 1e30,
    requestedAerosolKg: 5e14,
    requestedHeatJ: 1e40,
    causeEventId: 3,
  });
  assert.equal(deg.h2oMassKg, initRes.mantleVolatileH2oKg);
  assert.equal(deg.co2MassKg, initRes.mantleVolatileCo2Kg);
  assert.equal(coupler.reservoir.mantleVolatileH2oKg, 0);
  assert.equal(coupler.reservoir.mantleVolatileCo2Kg, 0);
  assert.equal(coupler.reservoir.mantleHeatEnergyJ, 0);

  // 4. Evaporation & precipitation latent heat closure (fluid <-> atmosphere)
  const waterBefore = coupler.reservoir.surfaceLiquidWaterKg;
  const vaporBefore = coupler.reservoir.waterVaporKg;
  const reqEvap = 1.0e15;
  const evap = coupler.transferEvaporation({ simTimeSec: 4.0, requestedMassKg: reqEvap });
  assert.equal(evap.transferredMassKg, reqEvap);
  assert.ok(Math.abs(evap.latentHeatJ - reqEvap * WATER_LATENT_HEAT_J_PER_KG) < 1e-6 * evap.latentHeatJ);
  assert.ok(Math.abs(coupler.reservoir.surfaceLiquidWaterKg - (waterBefore - reqEvap)) < 1);
  assert.ok(Math.abs(coupler.reservoir.waterVaporKg - (vaporBefore + reqEvap)) < 1);

  // 5. Comet-like vapor excess triggers automatic Clausius-Clapeyron precipitation
  coupler.reservoir.waterVaporKg += REF_ATMOS_MASS_KG * 0.25;
  const climateStep = coupler.stepClimateFeedback({
    simTimeSec: 8.0,
    dtSec: 0.5,
    solarIrradianceWm2: 1361,
    causeEventId: 4,
  });
  assert.ok(climateStep.rainTriggeredMassKg > 0, 'supersaturated vapor must trigger condensation rain');
  assert.ok(climateStep.rainParticles > 0, 'condensation rain must compute SPH particle equivalents');

  // 6. External user forcing is isolated as open_boundary and does NOT break internal closure
  const forcing = coupler.applyExternalForcing({
    simTimeSec: 9.0,
    targetPressureAtm: 1.5,
    note: 'unit test manual forcing',
  });
  assert.ok(forcing?.openBoundary === true, 'manual forcing must be tagged open_boundary');

  const audit = coupler.getAuditSnapshot();
  assert.equal(audit.isStrictlyClosed, true, 'all internal transfers must stay strictly closed (<1e-6)');
  assert.ok(audit.closureMatrix.length >= 6, 'closure matrix must track distinct From->To pathways');
  assert.ok(audit.totalInternalMassTransferredKg > 0);
  assert.ok(audit.totalExternalMassFluxKg > 0);

  // 7. SystemScienceHub + exports include atmosphere domain, latent heat column, and closure summary
  const hub = new SystemScienceHub({ branchId: 'test-b2' });
  const cEv = hub.recordEvent({
    simTimeSec: 1.0,
    domain: 'cosmos',
    severity: 'phase',
    code: ScienceEventCode.BODY_COLLISION,
    label: 'comet impact',
  });
  const aEv = hub.recordEvent({
    simTimeSec: 1.2,
    domain: 'atmosphere',
    severity: 'phase',
    code: ScienceEventCode.ATMOS_INJECTION,
    label: 'vapor injected',
    causeIds: [cEv.id],
  });
  assert.deepEqual(hub.getAncestors(aEv.id), [cEv.id]);

  hub.updateConservationAndSample(
    {
      simTimeSec: 2.0,
      atmosphere: {
        massKg: coupler.getTotalAtmosMassKg(),
        thermalEnergyJ: coupler.reservoir.atmosThermalEnergyJ,
        latentHeatEntropyRate: 0.42,
        relErr: audit.globalClosedMassRelErr,
      },
    },
    { forceSample: true },
  );
  const fullSnap = { ...hub.getSnapshot(), crossScaleAudit: audit };
  const csv = exportEntropyTimelineAsCsv(fullSnap);
  assert.ok(csv.split('\n')[0]?.includes(',atmosphere,'), 'CSV export must include atmosphere entropy channel');
  const jsonl = exportLedgerAsJsonl(fullSnap);
  const parsed = jsonl.trim().split('\n').map((l) => JSON.parse(l) as { type: string });
  assert.ok(parsed.some((p) => p.type === 'cross_scale_closure'), 'JSONL export must include cross_scale_closure record');
});

test('Epic Terrain: asyncChunkMesher LOD hysteresis, shadow gating, macro shell cross-fade, priority & adaptive budget', () => {
  const holdLod0 = computeSmartLodWithHysteresis({
    dist: 39.2,
    prevLod: 0,
    lod0Dist: 38,
    lod1Dist: 56,
    planetScale: 1.0,
  });
  assert.equal(holdLod0, 0);

  const stayLod1 = computeSmartLodWithHysteresis({
    dist: 37.8,
    prevLod: 1,
    lod0Dist: 38,
    lod1Dist: 56,
    planetScale: 1.0,
  });
  assert.equal(stayLod1, 1);

  const enterLod2 = computeSmartLodWithHysteresis({
    dist: 58.0,
    prevLod: 1,
    lod0Dist: 38,
    lod1Dist: 56,
    planetScale: 1.0,
  });
  assert.equal(enterLod2, 2);

  assert.equal(shouldChunkCastShadow(0, 12, 13, false), true);
  assert.equal(shouldChunkCastShadow(0, 12, 13, true), false);
  assert.equal(shouldChunkCastShadow(1, 12, 13, false), false);
  assert.equal(shouldChunkCastShadow(2, 12, 13, false), false);
  assert.equal(shouldChunkCastShadow(0, 60, 13, false), false);

  const near = computeMacroShellBlend(20, 13, true, true, false);
  assert.equal(near.showMacroShell, false);
  assert.equal(near.showVoxelChunks, true);

  const mid = computeMacroShellBlend(39, 13, true, true, false);
  assert.equal(mid.showMacroShell, true);
  assert.equal(mid.showVoxelChunks, true);
  assert.ok(mid.macroOpacity > 0.1 && mid.macroOpacity < 0.9);

  const far = computeMacroShellBlend(55, 13, true, true, false);
  assert.equal(far.showMacroShell, true);
  assert.equal(far.showVoxelChunks, false);
  assert.equal(far.macroOpacity, 1);

  const cut = computeMacroShellBlend(60, 13, true, true, true);
  assert.equal(cut.showMacroShell, false);
  assert.equal(cut.showVoxelChunks, true);

  const dirtyPrio = scoreChunkWorkPriority({ dirty: true, distSq: 200, dotForward: -0.5 });
  const fwdPrio = scoreChunkWorkPriority({ dirty: false, distSq: 100, dotForward: 0.9 });
  const rearPrio = scoreChunkWorkPriority({ dirty: false, distSq: 100, dotForward: -0.8 });
  assert.ok(dirtyPrio < fwdPrio);
  assert.ok(fwdPrio < rearPrio);

  const tracker = new FrameBudgetMeshingTracker();
  tracker.recordFrame(2, 6.0, 20);
  const heavyBudget = tracker.computeEffectiveBudget(12, 2.8, true);
  assert.ok(heavyBudget <= 4);
  tracker.recordFrame(8, 1.0, 0);
  tracker.recordFrame(8, 1.0, 0);
  tracker.recordFrame(8, 1.0, 0);
  const lightBudget = tracker.computeEffectiveBudget(12, 2.8, false);
  assert.ok(lightBudget > heavyBudget);
});

test('Epic Terrain: Uniform SSE LOD (115° wide FOV), heatmap RGB, and lossless 2D greedy meshing', () => {
  // Preset targets ordered ultra < uniform < eco
  assert.ok(resolveSseTargetPx('ultra') < resolveSseTargetPx('uniform'));
  assert.ok(resolveSseTargetPx('uniform') < resolveSseTargetPx('eco'));

  // Exact perspective projection is monotonic in distance and wider FOV reduces pixel span uniformly
  const pxNear = computeUniformSsePixelSize(1.0, 20, 900, 115);
  const pxFar = computeUniformSsePixelSize(1.0, 60, 900, 115);
  assert.ok(pxNear > pxFar * 2.9 && pxNear < pxFar * 3.1);

  const pxNarrow = computeUniformSsePixelSize(1.0, 30, 900, 55);
  const pxWide = computeUniformSsePixelSize(1.0, 30, 900, 115);
  assert.ok(pxNarrow > pxWide);

  // Distinct heatmap colors per octave scaleMult (1, 2, 4, 8, 16)
  const heatmapKeys = [1, 2, 4, 8, 16].map((s) =>
    getLodHeatmapRgb(s).map((c) => c.toFixed(2)).join(','),
  );
  assert.equal(new Set(heatmapKeys).size, 5, 'Expected distinct LOD heatmap RGB per octave');

  // Verify lossless 2D greedy meshing merges flat plateaus drastically while preserving unit normals & valid AO
  const planet = new VoxelPlanet({ seed: 42 });
  const pad = 1;
  const cells = 8;
  const n = cells + 1 + pad * 2; // 11
  const ny = n;
  const nz = n * n;
  const density = new Float32Array(n * n * n);
  const material = new Uint8Array(n * n * n);
  density.fill(-1);
  // Build a flat 8x8x2 horizontal Stone slab far out so depthShade is uniform (1.0)
  for (let z = 0; z < n; z++) {
    for (let x = 0; x < n; x++) {
      for (let y = pad; y <= pad + 2; y++) {
        const idx = x + y * ny + z * nz;
        density[idx] = 1.0;
        material[idx] = MaterialId.Stone;
      }
    }
  }
  const slabChunk = {
    key: '1:0,0,0',
    cx: 0,
    cy: 0,
    cz: 0,
    scaleMult: 1,
    originX: 0,
    originY: 14.0,
    originZ: 0,
    stepSize: 0.25,
    density,
    material,
    isEmpty: false,
    dirty: true,
    built: false,
    edited: false,
    lastUsedFrame: 0,
    lastSeamMask: 0,
  };
  const mesh = planet.extractSparseChunkMesh(slabChunk, true, 0);
  // Naive unmerged slab (8x8x2 = 128 solid cells exposed on top+bottom, plus 4*8*2=64 side faces = 192 faces * 6 = 1152 verts)
  const naiveVerts = (cells * cells * 2 + cells * 4 * 2) * 6;
  assert.ok(mesh.vertexCount > 0, 'Expected non-empty greedy mesh');
  assert.ok(
    mesh.vertexCount < naiveVerts * 0.25,
    `Expected massive greedy mesh reduction (${mesh.vertexCount} << ${naiveVerts})`,
  );
  // Every emitted normal must be a valid unit vector
  for (let i = 0; i < mesh.normals.length; i += 3) {
    const len = Math.hypot(mesh.normals[i], mesh.normals[i + 1], mesh.normals[i + 2]);
    assert.ok(Math.abs(len - 1) < 1e-4, `Expected unit normal, got ${len}`);
  }
  // Every vertex color channel must be finite and within [0, 1]
  for (let i = 0; i < mesh.colors.length; i++) {
    assert.ok(Number.isFinite(mesh.colors[i]) && mesh.colors[i] >= 0 && mesh.colors[i] <= 1);
  }

  // Consecutive extraction using hoisted scratch buffers must be bit-for-bit identical
  const mesh2 = planet.extractSparseChunkMesh(slabChunk, true, 0);
  assert.equal(mesh2.vertexCount, mesh.vertexCount);
  assert.deepEqual(mesh2.positions, mesh.positions);
  assert.deepEqual(mesh2.normals, mesh.normals);
});

test('Epic Terrain: persistent surfaceBoundsCache and multi-seam mesh cache eliminate view-change rebuilds', () => {
  const planet = new VoxelPlanet({ seed: 202611, voxelRadius: 128 });
  const r = planet.baseRadius;
  const mockGpuCache = new Set<string>();
  const hasCached = (key: string, seamMask: number) => mockGpuCache.has(`${key}|${seamMask}`);

  const loadViewToComplete = (
    fx: number, fy: number, fz: number,
    cx: number, cy: number, cz: number,
    dx: number, dy: number, dz: number,
  ) => {
    for (let i = 0; i < 60; i++) {
      const b = planet.streamHighResAround(fx, fy, fz, 'blocky', 64, r * 0.85, [cx, cy, cz], [dx, dy, dz], {
        distantHorizon: true,
        fovDeg: 115,
        viewportHeightPx: 900,
        sseTargetPx: 9.0,
        hasCachedMesh: hasCached,
      });
      for (const item of b.rebuiltMeshes) {
        const sm = item.seamMask ?? b.desiredSeamMasks?.get(item.key) ?? 0;
        mockGpuCache.add(`${item.key}|${sm}`);
      }
      if (b.pendingTotal === 0) return b;
    }
    throw new Error('View failed to finish streaming within 60 passes');
  };

  // 1. Fully load view A (+Y)
  loadViewToComplete(0, r, 0, 0, r * 1.85, 0, 0, -1, 0);
  assert.ok(mockGpuCache.size > 0, 'Expected cached GPU chunk geometries after loading view A');

  // 2. Rotate away and fully load view B (+X)
  loadViewToComplete(r, 0, 0, r * 1.85, 0, 0, -1, 0, 0);
  assert.ok(planet.lastSurfaceCacheHits > 0, 'Expected surfaceBoundsCache hits on rotated camera traversal');

  // 3. Rotate back to view A — ZERO CPU re-meshes! Everything comes straight from cache.
  const bBack = planet.streamHighResAround(0, r, 0, 'blocky', 64, r * 0.85, [0, r * 1.85, 0], [0, -1, 0], {
    distantHorizon: true,
    fovDeg: 115,
    viewportHeightPx: 900,
    sseTargetPx: 9.0,
    hasCachedMesh: hasCached,
  });
  assert.equal(bBack.pendingTotal, 0, 'Expected zero pending builds when returning to cached view A');
  assert.equal(
    bBack.rebuiltMeshes.length,
    0,
    `Expected ZERO CPU re-meshes when rotating back to cached view A, got ${bBack.rebuiltMeshes.length}`,
  );
  assert.ok(planet.lastSurfaceCacheHits > 0, 'Expected surfaceBoundsCache hits when returning to view A');
});

test('classifyWebGpuUncapturedFaultScope ignores generic warnings and isolates subsystem faults', () => {
  assert.equal(classifyWebGpuUncapturedFaultScope('StorageBuffer validation warning'), 'ignore');
  assert.equal(classifyWebGpuUncapturedFaultScope('pipeline compile notice: unused binding'), 'ignore');
  assert.equal(classifyWebGpuUncapturedFaultScope('wgsl hint: implicit derivative'), 'ignore');

  assert.equal(classifyWebGpuUncapturedFaultScope('Compute pipeline error in GpuVoxelExtractSurface'), 'voxel');
  assert.equal(classifyWebGpuUncapturedFaultScope('Texture error in GpuMacroShellSurfaceBake'), 'voxel');
  assert.equal(classifyWebGpuUncapturedFaultScope('Validation error in GpuFluidG2PAdvect'), 'fluid');
  assert.equal(classifyWebGpuUncapturedFaultScope('BindGroup error in MetabolismFluxCorePass'), 'metabolism');
});

test('GpuVoxelPipeline enforces GPU offload budgets, zero thermo throttling, and consecutive error tolerance', async () => {
  assert.ok(MAX_GPU_VOXEL_AXIS >= 96, `Expected MAX_GPU_VOXEL_AXIS >= 96, got ${MAX_GPU_VOXEL_AXIS}`);
  assert.ok(
    MAX_GPU_SURFACE_INSTANCES >= 196608,
    `Expected MAX_GPU_SURFACE_INSTANCES >= 196608, got ${MAX_GPU_SURFACE_INSTANCES}`,
  );

  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 4242, voxelRadius: 12, radius: 13 });
  const pipeline = new GpuVoxelPipeline(planet, 8192);
  try {
    assert.equal(pipeline.thermoMinIntervalMs, 0);
    assert.ok(pipeline.readbackCooldownMs <= 45);
    assert.equal(pipeline.errorFaultThreshold, 5);

    let computeCalls = 0;
    let shouldThrow = false;
    const mockRenderer = {
      compute: () => {
        computeCalls++;
        if (shouldThrow) throw new Error('Transient GPU compute error');
      },
      getArrayBufferAsync: async () => new Uint32Array([12, 2, 1000, 12]).buffer,
    } as unknown as THREE.WebGPURenderer;

    // uploadFromPlanet with renderer dispatches directly on GPU instead of running CPU surface rebuild
    pipeline.uploadFromPlanet(planet, mockRenderer);
    assert.equal(computeCalls, 1);

    // Transient dispatch errors (< threshold) keep gpuHealthy = true
    shouldThrow = true;
    for (let i = 0; i < pipeline.errorFaultThreshold - 1; i++) {
      pipeline.dispatchStep(mockRenderer, 0.016, true);
      assert.equal(pipeline.gpuHealthy, true);
    }

    // Reaching threshold trips gpuHealthy = false, and resetFault() restores it
    pipeline.dispatchStep(mockRenderer, 0.016, true);
    assert.equal(pipeline.gpuHealthy, false);
    pipeline.resetFault();
    assert.equal(pipeline.gpuHealthy, true);
  } finally {
    pipeline.dispose();
  }
});

test('GpuMultiphaseFluidSolver uses low-latency intervals and recovers from transient dispatch failures', () => {
  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 5150, voxelRadius: 12, radius: 13 });
  const voxelPipeline = new GpuVoxelPipeline(planet, 4096);
  const solver = new GpuMultiphaseFluidSolver(planet, voxelPipeline, 256);
  try {
    assert.ok(solver.couplingIntervalMs <= 16);
    assert.ok(solver.surfaceReadbackCooldownMs <= 32);
    assert.ok(solver.readbackCooldownMs <= 45);
    assert.equal(solver.errorFaultThreshold, 5);

    solver.importFromCpuSnapshot({
      activeCount: 4,
      positions: new Float32Array([0, 13.5, 0, 0.2, 13.5, 0, 0, 13.5, 0.2, -0.2, 13.5, 0]),
      velocities: new Float32Array(12),
    });

    const mockFailingRenderer = {
      compute: () => {
        throw new Error('Transient fluid compute fault');
      },
      getArrayBufferAsync: async () => new Uint32Array(FLUID_COUNTERS_FEEDBACK_TOTAL).buffer,
    } as unknown as THREE.WebGPURenderer;

    for (let i = 0; i < solver.errorFaultThreshold - 1; i++) {
      solver.dispatchStep(mockFailingRenderer, 0.016, false);
      assert.equal(solver.gpuHealthy, true);
    }
    solver.dispatchStep(mockFailingRenderer, 0.016, false);
    assert.equal(solver.gpuHealthy, false);

    solver.resetFault();
    assert.equal(solver.gpuHealthy, true);
  } finally {
    solver.dispose();
    voxelPipeline.dispose();
  }
});

test('GpuMacroShellBaker allocates 384x192 NoColorSpace StorageTextures and bakes via compute', async () => {
  assert.equal(GPU_MACRO_SHELL_WIDTH, 384);
  assert.equal(GPU_MACRO_SHELL_HEIGHT, 192);

  const planet = new VoxelPlanet({ ...DEFAULT_SEED_CONFIG, seed: 7777, voxelRadius: 12, radius: 13 });
  const voxelPipeline = new GpuVoxelPipeline(planet, 4096);
  const baker = new GpuMacroShellBaker(voxelPipeline);
  try {
    assert.equal(baker.width, GPU_MACRO_SHELL_WIDTH);
    assert.equal(baker.height, GPU_MACRO_SHELL_HEIGHT);
    assert.ok(baker.albedoTex instanceof THREE.StorageTexture);
    assert.ok(baker.normalTex instanceof THREE.StorageTexture);
    assert.ok(baker.heightTex instanceof THREE.StorageTexture);
    assert.ok(baker.emissiveTex instanceof THREE.StorageTexture);
    assert.equal(baker.albedoTex.colorSpace, THREE.NoColorSpace);
    assert.equal(baker.normalTex.colorSpace, THREE.NoColorSpace);
    assert.equal(baker.heightTex.colorSpace, THREE.NoColorSpace);
    assert.equal(baker.emissiveTex.colorSpace, THREE.NoColorSpace);

    let computePasses = 0;
    let resolvedBounds: [number, number] | null = null;
    const mockRenderer = {
      compute: (nodes: unknown) => {
        computePasses += Array.isArray(nodes) ? nodes.length : 1;
      },
      getArrayBufferAsync: async () => new Uint32Array([12200, 14500]).buffer,
    } as unknown as THREE.WebGPURenderer;

    const ok = baker.bake(mockRenderer, 1, 12.9, (minR, maxR) => {
      resolvedBounds = [minR, maxR];
    });
    assert.equal(ok, true);
    assert.equal(computePasses, 3);
    assert.equal(baker.lastBakedRevision, 1);

    await new Promise((r) => setTimeout(r, 10));
    assert.ok(resolvedBounds !== null);
    assert.ok(Math.abs(resolvedBounds[0] - 12.2) < 1e-4);
    assert.ok(Math.abs(resolvedBounds[1] - 14.5) < 1e-4);
  } finally {
    baker.dispose();
    voxelPipeline.dispose();
  }
});

test('Precision LOD: resolveSseTargetPx & sanitizePrecisionLodSettings support continuous bounds', () => {
  assert.equal(resolveSseTargetPx(0.5), 0.5);
  assert.equal(resolveSseTargetPx(0.1), 0.5);
  assert.equal(resolveSseTargetPx(32.0), 32.0);
  assert.equal(resolveSseTargetPx(48.0), 32.0);
  assert.equal(resolveSseTargetPx(13.75), 13.75);

  const sanitized = sanitizePrecisionLodSettings({
    sseTargetPx: 0.25,
    macroFadeStartRatio: 4.5,
    macroFadeEndRatio: 4.0, // smaller than start -> clamped to start + 0.05
    macroBlendCurvePower: 9.0,
    sseHysteresisRatio: 0.2,
    lodHysteresisMeters: 50,
    frustumFovPadScale: 4.0,
    frustumNearExemptSpans: 0.1,
    minLodDepth: 99,
    maxLodDepth: 42,
    streamMaxBuildPerFrame: 999,
    streamTimeBudgetMs: 100,
    geoCacheMaxEntries: 100,
    shadowCastMaxDistRatio: 0.1,
    shadowMaxLodLevel: 2,
  });

  assert.equal(sanitized.sseTargetPx, 0.5);
  assert.equal(sanitized.macroFadeStartRatio, 4.5);
  assert.ok(Math.abs(sanitized.macroFadeEndRatio - 4.55) < 1e-6);
  assert.equal(sanitized.macroBlendCurvePower, 4.0);
  assert.equal(sanitized.sseHysteresisRatio, 0.5);
  assert.equal(sanitized.lodHysteresisMeters, 20.0);
  assert.equal(sanitized.frustumFovPadScale, 2.5);
  assert.equal(sanitized.frustumNearExemptSpans, 0.5);
  assert.equal(sanitized.minLodDepth, 8);
  assert.equal(sanitized.maxLodDepth, 20);
  assert.equal(sanitized.streamMaxBuildPerFrame, 256);
  assert.equal(sanitized.streamTimeBudgetMs, 33.3);
  assert.equal(sanitized.geoCacheMaxEntries, 256);
  assert.equal(sanitized.shadowCastMaxDistRatio, 0.5);
  assert.equal(sanitized.shadowMaxLodLevel, 2);

  const def = sanitizePrecisionLodSettings();
  assert.deepEqual(def, DEFAULT_PRECISION_LOD_SETTINGS);
});

test('Precision LOD: computeMacroShellBlend, hysteresisMeters, and shouldChunkCastShadow honor precision options', () => {
  const linearMid = computeMacroShellBlend(45, 18, true, true, false, {
    fadeStartRatio: 2.0,
    fadeEndRatio: 3.0,
    blendCurvePower: 1.0,
  });
  const steepCurveMid = computeMacroShellBlend(45, 18, true, true, false, {
    fadeStartRatio: 2.0,
    fadeEndRatio: 3.0,
    blendCurvePower: 2.5,
  });
  assert.ok(Math.abs(linearMid.macroOpacity - 0.5) < 1e-6);
  assert.ok(steepCurveMid.macroOpacity < linearMid.macroOpacity);

  // Explicit 0m hysteresis eliminates stickiness across lod0Dist
  assert.equal(
    computeSmartLodWithHysteresis({
      dist: 38.5,
      prevLod: 0,
      lod0Dist: 38,
      lod1Dist: 56,
      planetScale: 1,
      hysteresisMeters: 0,
    }),
    1,
  );
  assert.equal(
    computeSmartLodWithHysteresis({
      dist: 38.5,
      prevLod: 0,
      lod0Dist: 38,
      lod1Dist: 56,
      planetScale: 1,
      hysteresisMeters: 4.0,
    }),
    0,
  );

  // Shadow culling honors custom maxLodLevel and maxDistRatio
  assert.equal(
    shouldChunkCastShadow(1, 30, 18, false, { maxLodLevel: 0, maxDistRatio: 3.0 }),
    false,
  );
  assert.equal(
    shouldChunkCastShadow(1, 30, 18, false, { maxLodLevel: 1, maxDistRatio: 3.0 }),
    true,
  );
  assert.equal(
    shouldChunkCastShadow(1, 60, 18, false, { maxLodLevel: 1, maxDistRatio: 2.5 }),
    false,
  );
});

test('Precision LOD: VoxelPlanet.streamHighResAround honors minLodDepth, maxLodDepth, and frustum options', () => {
  const planet = new VoxelPlanet({
    ...DEFAULT_SEED_CONFIG,
    seed: 9102,
    radius: 18,
    voxelRadius: 512,
  });
  assert.equal(planet.isHighResStreaming, true);
  const surfR = planet.findSurfaceRadiusAlongRay(0, 1, 0);

  // kRoot = log2(512/32) = 4. maxLodDepth = 2 -> effectiveMinK >= 4 - 2 = 2 (scaleMult >= 4)
  const depthLimited = planet.streamHighResAround(
    0,
    surfR,
    0,
    'smooth',
    16,
    10,
    [0, surfR + 8, 0],
    [0, -1, 0],
    {
      lodMode: 'auto',
      sseTargetPx: 0.5,
      sseHysteresisRatio: 0.9,
      frustumFovPadScale: 1.15,
      frustumNearExemptSpans: 1.2,
      minLodDepth: 1,
      maxLodDepth: 2,
      timeBudgetMs: 12,
    },
  );
  assert.equal(depthLimited.active, true);
  assert.ok(depthLimited.retainKeys.size > 0);
  for (const key of depthLimited.retainKeys) {
    const scaleMult = Number(key.split(':')[0]);
    const kVal = Math.round(Math.log2(scaleMult));
    assert.ok(kVal >= 2 && kVal <= 4, `Expected octree k in [2,4] when maxLodDepth=2, got k=${kVal} (${key})`);
  }

  // minLodDepth = 3 -> effectiveMinK >= 3 (scaleMult >= 8)
  const minDepthLimited = planet.streamHighResAround(
    0,
    surfR,
    0,
    'smooth',
    16,
    10,
    [0, surfR + 8, 0],
    [0, -1, 0],
    {
      lodMode: 'auto',
      sseTargetPx: 0.5,
      minLodDepth: 3,
      maxLodDepth: 0,
      timeBudgetMs: 12,
    },
  );
  assert.equal(minDepthLimited.active, true);
  assert.ok(minDepthLimited.retainKeys.size > 0);
  for (const key of minDepthLimited.retainKeys) {
    const scaleMult = Number(key.split(':')[0]);
    const kVal = Math.round(Math.log2(scaleMult));
    assert.ok(kVal >= 3 && kVal <= 4, `Expected octree k in [3,4] when minLodDepth=3, got k=${kVal} (${key})`);
  }
});
























