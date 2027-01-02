import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Aperture,
  BookOpen,
  Box,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Cloud,
  Compass,
  Cpu,
  Droplets,
  Eye,
  EyeOff,
  Film,
  FlaskConical,
  FolderOpen,
  Gamepad2,
  Globe2,
  Grid,
  Home,
  Keyboard,
  Layers,
  LayoutGrid,
  List,
  Lock,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Minus,
  Monitor,
  MoreHorizontal,
  Mountain,
  Network,
  Orbit,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Star,
  StepForward,
  Sun,
  Terminal,
  Undo2,
  Unlock,
  Wrench,
  X,
} from 'lucide-react';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  getLocomotionMeta,
  NEXT_LOCOMOTION_MODE,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import { PagedScrollContainer } from './PagedScrollbar';
import { ViewportMouseDragHelper } from './CameraHelperWidgets';
import {
  formatPlayerScaleLabel,
  getNextGyroscopeStyle,
  GYROSCOPE_STYLE_OPTIONS,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
  resolveGyroscopeStyle,
} from '../engine/cameraMath';
import { DirectorVisualFilter, VISUAL_FILTER_META } from '../engine/director';
import {
  RENDER_QUALITY_PRESETS,
  RenderQualityPreset,
} from '../engine/renderQuality';
import {
  BLOCKY_RENDER_ALGORITHM_OPTIONS,
  clampDdaDensityThreshold,
  clampDdaMaxSteps,
  clampFluidSmoothScale,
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
  FLUID_RENDER_STYLE_OPTIONS,
  formatPixelRatioLabel,
  formatRenderStyleSummary,
  formatResolutionScalePct,
  getBlockyRenderMeta,
  getFluidRenderMeta,
  getSmoothMeshMeta,
  RENDER_RESOLUTION_PRESETS,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
  SMOOTH_MESH_ALGORITHM_OPTIONS,
} from '../engine/renderStyle';
import {
  addViewportPane,
  clampPanePitchDeg,
  clampPaneYawDeg,
  clampRightDockWidth,
  computeMultiViewportPaneRects,
  computeOverflowSplitIndex,
  computeStudioViewportFrameRect,
  computeWorkspaceSwitcherBudgetPx,
  createSingleViewportPanes,
  createTriViewQuadPanes,
  DEFAULT_QAT_IDS,
  DEFAULT_QUICK_FAVORITE_IDS,
  getStudioCommandMeta,
  getViewportPaneViewMeta,
  isTriViewQuadActive,
  loadStudioProPrefs,
  MAX_VIEWPORT_PANES,
  moveQuickFavoriteId,
  partitionOverflowWithActive,
  partitionRibbonCommandGroup,
  removeQuickFavoriteId,
  removeViewportPane,
  resolveStudioWorkspacePreset,
  saveStudioProPrefs,
  StoredStudioProPrefs,
  STUDIO_VIEWPORT_FRAME_MODES,
  STUDIO_WORKSPACE_PRESETS,
  StudioCommandDescriptor,
  StudioCustomWorkspaceSlot,
  StudioPropertyTabId,
  StudioWorkspaceId,
  StudioWorkspacePreset,
  toggleQuickFavoriteId,
  VIEWPORT_PANE_OVERLAY_OPTIONS,
  VIEWPORT_PANE_TERRAIN_MODE_OPTIONS,
  VIEWPORT_PANE_VIEW_OPTIONS,
  ViewportPaneConfig,
  ViewportPaneFluidStyle,
  ViewportPaneOverlayMode,
  ViewportPaneTerrainMode,
  ViewportPaneViewPreset,
} from '../engine/studioWorkspace';
import {
  filterToolsByCategoryTags,
  getToolCategoryTags,
  PlanetToolDef,
  TOOL_CATEGORY_TAG_MAP,
  TOOL_CATEGORY_TAGS,
  ToolCategoryTag,
} from '../engine/toolRegistry';
import { MaterialId, TerrainOverlayMode } from '../engine/voxelPlanet';
import {
  CameraMode,
  SandboxConfig,
  SandboxTelemetry,
} from '../engine/webgpuScene';
import {
  getRelatedTagsForSelection,
  openSemanticMesh,
} from '../engine/semanticMesh';
import { ConstructivistLegendBar } from './ConstructivistLegendBar';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { NumericCadInput } from './NumericCadInput';
import { RenderStyleControls } from './RenderStyleControls';
import { RightInspectorTab } from './RightInspectorDock';
import { SmartRangeSlider } from './SmartRangeSlider';
import {
  StudioQuickFavoritesManagerModal,
  StudioQuickFavoritesPopup,
  StudioShortcutsHelpModal,
} from './StudioQuickFavoritesDialog';
import { ToolIcon } from './ToolIcon';
import { CompoundEyeControls } from './CompoundEyeControls';
import {
  CosmosFormationKind,
  CosmosFormationParams,
  CosmosFrameOutliner,
  CosmosLeftToolbar,
} from './CosmosStudioRail';
import { BodyStatePatch, GravitySandboxSnapshot } from '../engine/gravitySandbox';
import {
  POINTER_CATEGORY_TAG_MAP,
  POINTER_PRESET_MAP,
  PointerPrefs,
  PointerPresetDef,
  PointerPresetId,
  resolveEffectivePointerVisual,
} from '../engine/pointerSystem';
import { PointerPresetIcon, PointerSelectorPopover } from './PointerDebugInspector';
import { FullArtUiIcon } from './FullArtUiIcon';
import { StudioMenuIcon } from './StudioMenuIcon';
import {
  nextUiButtonDisplayMode,
  UI_ICON_STYLES,
  UiButtonDisplayMode,
} from '../engine/persistence';
import {
  ButtonDisplayModeControl,
} from './ButtonDisplayModeControl';
import {
  BottomStatusPopoverId,
  StudioProBottomPopover,
} from './StudioProBottomPopovers';
import {
  buildExplicitButtonMarkerProps,
  ButtonSemanticType,
  getPointerButtonMarkerColors,
  getToolButtonMarkerColors,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';

export type ViewportPopoverId = 'resolution' | 'algorithm' | 'visuals' | 'compound_eye' | 'pointer' | null;

const STUDIO_QUICK_POINTER_IDS: ReadonlyArray<PointerPresetId> = [
  'ui_cursor',
  'auto_tool',
  'camera_orbit',
  'destroy_blast',
  'survey_probe',
  'debug_inspector',
  'browser_native',
];

export interface StudioProControllerInput {
  enabled: boolean;
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  rightTab: RightInspectorTab | null;
  benchmarkCount: number;
  touchEnabled: boolean;
  isMobileUi: boolean;
  kidSafeGuard: boolean;
  stageBoxSize: { width: number; height: number };
  onSelectRightTab: (tab: RightInspectorTab | null) => void;
  onSelectTool: (tool: PlanetToolDef) => void;
  onSelectToolById: (toolId: string) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onChangeQualityPreset: (preset: RenderQualityPreset) => void;
  onToggleTouch: () => void;
  onToggleFullscreen: () => void;
  onToggleZenViewport: () => void;
  onOpenShare: () => void;
  onOpenSeedModal: () => void;
  onToggleMaps: () => void;
  onToggleDirector: () => void;
  onQuickSave: () => void;
  onQuickScreenshot: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onStepOnce: () => void;
  onClearWater: () => void;
  onResetPlanet: () => void;
  onPauseModal: () => void;
  onReturnTitle?: () => void;
  onFocusCamera: () => void;
  onLevelHorizon: () => void;
  onLookDelta?: (dxPx: number, dyPx: number) => void;
  onPanDelta?: (dxPx: number, dyPx: number) => void;
  onResetPan?: () => void;
  onSubPanePan?: (paneId: string, dxPx: number, dyPx: number) => void;
  onSubPanePanCommit?: (paneId: string) => void;
  onZoomDelta?: (delta: number) => void;
  onToggleCutaway: () => void;
  onDropBenchmarkAtPlayer: () => void;
  onDrillBoreholeAtPlayer: () => void;
  onRunDeepTimeEpoch: (deltaMyr: number) => void;
  onInjectMetabolismPerturbation: () => void;
  onNotify: (msg: string) => void;
  gravitySnapshot?: GravitySandboxSnapshot | null;
  onLockGravityFrame?: (bodyId: string | null, corotating?: boolean) => void;
  onSelectGravityBody?: (bodyId: string | null) => void;
  onFocusGravityBody?: (bodyId: string | null) => void;
  onGenerateGravityGalaxy?: (opts?: any) => void;
  onLoadGravityScenario?: (scenario: any) => void;
  onRebuildMassGrid?: () => void;
  onClearGravitySandbox?: () => void;
  onUpdateGravityBodyState?: (id: string, patch: BodyStatePatch) => void;
  onApplyGravityRTNImpulse?: (id: string, dvT: number, dvN: number, dvR: number) => void;
  onCircularizeGravityBody?: (id: string) => void;
  onTriggerGravityBodyShatter?: (id: string, intensityMult?: number, yieldCount?: number) => void;
  onBeginCosmosSnapshotDrag?: (presetId: string, clientX: number, clientY: number) => void;
  onSetPrimaryOriginLocked?: (locked: boolean, resetToOrigin?: boolean) => void;
  onSpawnCosmosFormation?: (
    kind: CosmosFormationKind,
    hostBodyId: string | null,
    params?: CosmosFormationParams,
  ) => void;
  onRemoveCosmosDebrisBelt?: (id: string) => void;
  onSetGravityBodyParent?: (id: string, parentId: string | null) => void;
  onDuplicateGravityBody?: (id: string) => void;
  onToggleGravityBodyFrozen?: (id: string) => void;
  onToggleGravityBodyOrbit?: (id: string) => void;
  onRemoveGravityBody?: (id: string) => void;
  pointerPrefs?: PointerPrefs;
  onUpdatePointerPrefs?: (partial: Partial<PointerPrefs>) => void;
  onSelectPointerPreset?: (preset: PointerPresetDef) => void;
  onOpenDebugInspector?: () => void;
  buttonDisplayMode?: UiButtonDisplayMode;
  onChangeButtonDisplayMode?: (mode: UiButtonDisplayMode) => void;
  iconStyle?: import('../engine/persistence').UiIconStyle;
  onChangeIconStyle?: (style: import('../engine/persistence').UiIconStyle) => void;
  scienceTimelineOpen?: boolean;
  onToggleScienceTimeline?: () => void;
}

export type MenuId =
  | 'start'
  | 'edit'
  | 'view'
  | 'modeling'
  | 'render'
  | 'geology'
  | 'window'
  | 'help';

const MENU_DEFS: ReadonlyArray<{
  readonly id: MenuId;
  readonly label: string;
  readonly groups: ReadonlyArray<{
    readonly title: string;
    readonly commandIds: ReadonlyArray<string>;
  }>;
}> = [
  {
    id: 'start',
    label: '开始',
    groups: [
      {
        title: '文件与星球快照',
        commandIds: [
          'file:quick_save',
          'file:save_slot_1',
          'file:save_slot_2',
          'file:save_slot_3',
          'file:load_slot_1',
          'file:load_slot_2',
          'file:load_slot_3',
          'file:seed_modal',
          'file:reset_planet',
          'file:random_seed_reroll',
          'file:share_modal',
          'file:copy_share_url',
          'render:screenshot',
        ],
      },
      {
        title: '世界生成与预设',
        commandIds: [
          'file:preset_earth_like',
          'file:preset_magma_proto',
          'file:preset_cryo_ice',
          'file:preset_titan_hydrocarbon',
        ],
      },
      {
        title: '会话与控制',
        commandIds: [
          'file:toggle_touch',
          'win:toggle_fullscreen',
          'win:toggle_zen',
          'file:return_title',
        ],
      },
    ],
  },
  {
    id: 'edit',
    label: '编辑',
    groups: [
      {
        title: '编辑历史与撤销',
        commandIds: ['edit:undo', 'edit:redo'],
      },
      {
        title: '画笔与羽化调校',
        commandIds: [
          'edit:brush_r1',
          'edit:brush_r2',
          'edit:brush_r4',
          'edit:brush_r8',
          'edit:brush_r16',
          'edit:brush_r32',
          'edit:brush_hardness_soft',
          'edit:brush_hardness_hard',
        ],
      },
      {
        title: '全局流体与标桩清理',
        commandIds: [
          'edit:clear_water',
          'edit:clear_magma',
          'edit:clear_all_fluids',
          'edit:clear_all_benchmarks',
          'edit:clear_all_boreholes',
        ],
      },
      {
        title: '准星与光标形态',
        commandIds: [
          'edit:pointer_auto',
          'edit:pointer_cursor',
          'edit:pointer_camera',
          'edit:pointer_blast',
          'edit:pointer_survey',
          'edit:pointer_inspector',
          'edit:pointer_native',
          'edit:open_pointer_picker',
        ],
      },
      {
        title: '工坊与系统偏好',
        commandIds: [
          'edit:open_tool_studio',
          'edit:cycle_button_display',
          'edit:cycle_icon_style',
          'edit:open_settings',
        ],
      },
    ],
  },
  {
    id: 'view',
    label: '视图',
    groups: [
      {
        title: '全部摄像机模式',
        commandIds: [
          'view:next_camera',
          'view:camera_explorer',
          'view:camera_first_person',
          'view:camera_orbit',
          'view:camera_detail',
          'view:camera_fps',
          'view:camera_landing',
          'view:camera_perspective',
          'view:camera_compound_eye',
        ],
      },
      {
        title: '正交三视图与轴测',
        commandIds: [
          'view:ortho_top',
          'view:ortho_bottom',
          'view:ortho_front',
          'view:ortho_back',
          'view:ortho_right',
          'view:ortho_left',
          'view:ortho_iso',
        ],
      },
      {
        title: '姿态、机动与取景框',
        commandIds: [
          'view:focus_cursor',
          'view:level_horizon',
          'view:toggle_orbit_unlock',
          'cosmos:unlock_frame',
          'view:loco_walk',
          'view:loco_flight',
          'view:loco_ortho',
          'view:toggle_pointer_lock',
          'view:frame_fill',
          'view:frame_square',
          'view:frame_wide',
          'view:frame_free',
        ],
      },
      {
        title: '辅助网格与多视口分屏',
        commandIds: [
          'view:toggle_wireframe',
          'view:toggle_voxel_edges',
          'view:toggle_coord_grid',
          'view:toggle_gravity_vectors',
          'view:toggle_gyro',
          'view:cycle_gyro_style',
          'view:toggle_triview_quad',
          'view:add_viewport_pane',
          'view:remove_sub_viewport',
        ],
      },
    ],
  },
  {
    id: 'modeling',
    label: '建模',
    groups: [
      {
        title: '全材质画笔库',
        commandIds: [
          'mat:soil',
          'mat:stone',
          'mat:basalt',
          'mat:sandstone',
          'mat:crystal',
          'mat:ice',
          'mat:magma',
          'mat:gold',
          'mat:granite',
          'mat:obsidian',
        ],
      },
      {
        title: '地形雕刻与微调',
        commandIds: [
          'tool:carve',
          'tool:build',
          'tool:extrude',
          'tool:smooth',
          'tool:flatten',
          'tool:terraform',
          'tool:volcano',
          'tool:crystalGrow',
          'tool:bore',
          'tool:tunnel',
        ],
      },
      {
        title: '高级构造与地貌塑造',
        commandIds: [
          'sculpt:fill_crater',
          'sculpt:invert_terrain',
          'sculpt:ridge_uplift',
          'sculpt:rift_valley',
          'sculpt:island_archipelago',
          'sculpt:meteor_cluster',
          'sculpt:mega_tsunami',
          'sculpt:magma_chamber',
        ],
      },
      {
        title: '激光钻探与天灾',
        commandIds: [
          'tool:laser',
          'tool:continuousLaser',
          'tool:megaLaser',
          'tool:explosion',
          'tool:nuke',
          'tool:burn',
          'tool:lightning',
          'tool:meteor',
          'tool:orbitalStrike',
          'tool:tornado',
          'tool:quake',
          'tool:blackHole',
          'tool:worm',
        ],
      },
      {
        title: '流体喷涂与天体沙盘',
        commandIds: [
          'tool:water',
          'tool:magma',
          'tool:geyser',
          'tool:freezeBeam',
          'tool:paint',
          'tool:drain',
          'tool:tractorBeam',
          'tool:manipulateBody',
          'tool:launchMoon',
          'tool:launchPlanet',
          'tool:launchStar',
          'tool:launchComet',
          'tool:accretionSwarm',
          'tool:repulsorWell',
          'sculpt:launch_gas_giant',
          'sculpt:launch_neutron_star',
          'sculpt:launch_binary_system',
          'sculpt:orbital_circularize',
          'sculpt:trigger_shatter',
        ],
      },
    ],
  },
  {
    id: 'render',
    label: '渲染',
    groups: [
      {
        title: '地形等值面与体素算法',
        commandIds: [
          'render:cycle_terrain_mode',
          'render:terrain_smooth',
          'render:terrain_blocky',
          'render:cycle_smooth_algo',
          'render:smooth_mc',
          'render:smooth_sn',
          'render:smooth_mt',
          'render:cycle_blocky_algo',
          'render:blocky_mesh',
          'render:blocky_instanced',
          'render:blocky_dda',
        ],
      },
      {
        title: '流体模态与光追特效',
        commandIds: [
          'render:cycle_fluid_style',
          'render:fluid_spheres',
          'render:fluid_poly',
          'render:fluid_hybrid',
          'render:fluid_ssfr',
          'render:fluid_metaball',
          'render:toggle_atmo_scattering',
          'render:toggle_volumetric_fog',
          'render:toggle_raytracing',
          'render:toggle_ao',
          'render:toggle_bloom',
        ],
      },
      {
        title: '画质与渲染分辨率',
        commandIds: [
          'render:quality_performance',
          'render:quality_balanced',
          'render:quality_high',
          'render:quality_cinematic',
          'render:quality_raytraced',
          'render:res_scale_100',
          'render:res_scale_150',
          'render:res_scale_50',
        ],
      },
      {
        title: '摄影棚、大气与输出',
        commandIds: [
          'render:open_render_style',
          'render:open_atmos',
          'render:open_director',
          'render:toggle_hud_compact',
          'render:screenshot',
        ],
      },
    ],
  },
  {
    id: 'geology',
    label: '地质',
    groups: [
      {
        title: '行星深时演化纪元',
        commandIds: [
          'epoch:epoch0_accretion',
          'epoch:epoch1_magma_ocean',
          'epoch:epoch2_condensation',
          'epoch:epoch3_tectonic_metabolism',
          'epoch:epoch4_biosphere_homeostasis',
          'epoch:epoch5_senescence',
          'epoch:step_1myr',
          'epoch:step_50myr',
          'epoch:step_100myr',
          'epoch:step_500myr',
          'epoch:trigger_bombardment',
        ],
      },
      {
        title: '物理引力与星际环境',
        commandIds: [
          'env:gravity_zero',
          'env:gravity_moon',
          'env:gravity_mars',
          'env:gravity_earth',
          'env:gravity_jupiter',
          'env:sun_noon',
          'env:sun_dusk',
          'env:sun_dawn',
          'env:sun_midnight',
          'env:sim_speed_quarter',
          'env:sim_speed_1x',
          'env:sim_speed_5x',
        ],
      },
      {
        title: '物理场着色图层',
        commandIds: [
          'geo:cycle_overlay',
          'geo:overlay_material',
          'geo:overlay_temperature',
          'geo:overlay_pressure',
          'geo:overlay_density',
          'geo:overlay_metabolism',
          'geo:overlay_lod',
        ],
      },
      {
        title: '勘探工具与测量控制网',
        commandIds: [
          'tool:surveyPin',
          'tool:surveyTransect',
          'tool:surveyBorehole',
          'tool:surveyClinometer',
          'geo:open_maps',
          'geo:open_survey',
          'geo:drop_benchmark',
          'geo:drill_borehole',
        ],
      },
      {
        title: '演化代谢与星系模拟',
        commandIds: [
          'geo:open_metabolism',
          'geo:inject_metabolism',
          'geo:toggle_cutaway',
          'sim:toggle_pause',
          'sim:step_once',
          'geo:deep_time_step',
          'cosmos:galaxy_gen',
        ],
      },
    ],
  },
  {
    id: 'window',
    label: '窗口',
    groups: [
      {
        title: '多学科工作区直达',
        commandIds: [
          'ws:game',
          'ws:modeling',
          'ws:rendering',
          'ws:video',
          'ws:geology',
          'ws:metabolism',
          'cosmos:workspace',
        ],
      },
      {
        title: '子面板与停靠栏显隐',
        commandIds: [
          'win:open_quick_popup',
          'win:toggle_ribbon',
          'win:toggle_quick_bar',
          'win:toggle_left_rail',
          'win:toggle_outliner',
          'win:toggle_properties',
          'win:toggle_timeline',
        ],
      },
      {
        title: '属性标签页直达',
        commandIds: [
          'win:prop_tab_render',
          'win:prop_tab_observatory',
          'win:prop_tab_gravity',
          'win:prop_tab_studio',
          'win:prop_tab_system',
        ],
      },
      {
        title: 'UI 形态与全屏模式',
        commandIds: [
          'win:layout_observatory',
          'win:layout_workstation',
          'win:layout_spore',
          'win:toggle_fullscreen',
          'win:toggle_zen',
        ],
      },
    ],
  },
  {
    id: 'help',
    label: '帮助',
    groups: [
      {
        title: '指南、诊断与协同定制',
        commandIds: [
          'help:shortcuts',
          'help:open_quick_manager',
          'help:open_debug',
          'help:open_companion',
          'help:open_observatory',
          'edit:open_settings',
        ],
      },
      {
        title: '伴学角色与儿童安全',
        commandIds: [
          'help:toggle_kid_guard',
          'help:coop_role_pilot',
          'help:coop_role_geologist',
          'help:coop_role_artist',
        ],
      },
      {
        title: '硬件测试与系统日志',
        commandIds: [
          'help:open_hardware_tester',
          'help:open_audio_settings',
          'help:export_diagnostics',
        ],
      },
    ],
  },
];

const PROPERTY_TABS: ReadonlyArray<{
  readonly id: StudioPropertyTabId;
  readonly label: string;
  readonly accentClass: string;
  readonly icon: React.ReactNode;
  readonly markerTypes: ReadonlyArray<ButtonSemanticType>;
}> = [
  {
    id: 'render_style',
    label: '渲染与流体',
    accentClass: 'text-cyan-300 border-cyan-400 bg-cyan-950/75',
    icon: <Layers className="w-4 h-4" />,
    markerTypes: ['render', 'material'],
  },
  {
    id: 'observatory',
    label: '演化观测',
    accentClass: 'text-cyan-300 border-cyan-400 bg-cyan-950/75',
    icon: <Activity className="w-4 h-4" />,
    markerTypes: ['probe', 'sim', 'planet_scale'],
  },
  {
    id: 'gravity',
    label: '引力沙盘',
    accentClass: 'text-cyan-300 border-cyan-400 bg-cyan-950/75',
    icon: <Orbit className="w-4 h-4" />,
    markerTypes: ['cosmos_scale', 'sim'],
  },
  {
    id: 'studio',
    label: '工具工坊',
    accentClass: 'text-amber-300 border-amber-400 bg-amber-950/70',
    icon: <Wrench className="w-4 h-4" />,
    markerTypes: ['create', 'destroy', 'system'],
  },
  {
    id: 'atmos',
    label: '大气与热力',
    accentClass: 'text-sky-300 border-sky-400 bg-sky-950/75',
    icon: <Cloud className="w-4 h-4" />,
    markerTypes: ['sim', 'render', 'planet_scale'],
  },
  {
    id: 'survey',
    label: '地质测绘',
    accentClass: 'text-teal-300 border-teal-400 bg-teal-950/75',
    icon: <Compass className="w-4 h-4" />,
    markerTypes: ['probe', 'planet_scale'],
  },
  {
    id: 'metabolism',
    label: '化学代谢',
    accentClass: 'text-emerald-300 border-emerald-400 bg-emerald-950/75',
    icon: <FlaskConical className="w-4 h-4" />,
    markerTypes: ['sim', 'create', 'probe'],
  },
  {
    id: 'system',
    label: '系统设置',
    accentClass: 'text-blue-300 border-blue-400 bg-blue-950/75',
    icon: <SlidersHorizontal className="w-4 h-4" />,
    markerTypes: ['system', 'layout'],
  },
  {
    id: 'debug',
    label: '性能探针',
    accentClass: 'text-emerald-300 border-emerald-400 bg-emerald-950/75',
    icon: <Terminal className="w-4 h-4" />,
    markerTypes: ['probe', 'system', 'render'],
  },
  {
    id: 'companion',
    label: '亲子协同',
    accentClass: 'text-amber-300 border-amber-400 bg-amber-950/75',
    icon: <BookOpen className="w-4 h-4" />,
    markerTypes: ['companion', 'play'],
  },
];

const WORKSPACE_ICON: Record<StudioWorkspaceId, React.ReactNode> = {
  game: (
    <FullArtUiIcon
      id="ui_layout_grid"
      fallback={<Gamepad2 className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
  modeling: (
    <FullArtUiIcon
      id="ui_ptr_create_sculpt"
      fallback={<Box className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
  rendering: (
    <FullArtUiIcon
      id="ui_aperture_shot"
      fallback={<Layers className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
  video: (
    <FullArtUiIcon
      id="ui_director_clap"
      fallback={<Film className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
  geology: (
    <FullArtUiIcon
      id="ui_world_map"
      fallback={<Mountain className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
  metabolism: (
    <FullArtUiIcon
      id="ui_brand_globe"
      fallback={<FlaskConical className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
  cosmos: (
    <FullArtUiIcon
      id="ui_ptr_cosmos_astro"
      fallback={<Orbit className="w-3.5 h-3.5 shrink-0" />}
      className="w-4 h-4 shrink-0"
    />
  ),
};

const CAMERA_MODES_COMPACT: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'explorer', label: '环绕探索' },
  { id: 'firstPerson', label: '第一人称' },
  { id: 'orbit', label: '高空轨道' },
  { id: 'detail', label: '微距放大' },
  { id: 'fps', label: '自由 FPS' },
  { id: 'landing', label: '行星降落' },
  { id: 'perspective', label: '广角透视' },
  { id: 'compoundEye', label: '生物复眼' },
];

const OVERLAY_COMPACT: ReadonlyArray<{ id: TerrainOverlayMode; label: string; hex: string }> = [
  { id: 'material', label: '真实材质', hex: '#38bdf8' },
  { id: 'temperature', label: '温度热力', hex: '#f97316' },
  { id: 'pressure', label: '静岩压力', hex: '#a78bfa' },
  { id: 'density', label: '体素层析', hex: '#22d3ee' },
  { id: 'lod', label: 'LOD网格', hex: '#fbbf24' },
  { id: 'metabolism', label: '化学代谢', hex: '#34d399' },
];

const NEXT_CAMERA_LOCAL: Record<CameraMode, CameraMode> = {
  explorer: 'firstPerson',
  firstPerson: 'orbit',
  orbit: 'detail',
  detail: 'fps',
  fps: 'landing',
  landing: 'perspective',
  perspective: 'compoundEye',
  compoundEye: 'explorer',
};

const NEXT_OVERLAY_LOCAL: Record<TerrainOverlayMode, TerrainOverlayMode> = {
  material: 'temperature',
  temperature: 'pressure',
  pressure: 'density',
  density: 'metabolism',
  metabolism: 'lod',
  lod: 'material',
};

export interface StudioProController {
  input: StudioProControllerInput;
  studioPrefs: StoredStudioProPrefs;
  setStudioPrefs: React.Dispatch<React.SetStateAction<StoredStudioProPrefs>>;
  activePreset: StudioWorkspacePreset;
  viewportFrameRect: { width: number; height: number; isFill: boolean };
  openViewportPopover: ViewportPopoverId;
  setOpenViewportPopover: React.Dispatch<React.SetStateAction<ViewportPopoverId>>;
  viewportDragActive: boolean;
  setViewportDragActive: React.Dispatch<React.SetStateAction<boolean>>;
  openMenu: MenuId | null;
  setOpenMenu: React.Dispatch<React.SetStateAction<MenuId | null>>;
  quickPopupOpen: boolean;
  setQuickPopupOpen: React.Dispatch<React.SetStateAction<boolean>>;
  quickManagerOpen: boolean;
  setQuickManagerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  shortcutsHelpOpen: boolean;
  setShortcutsHelpOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mobileRightDrawerOpen: boolean;
  setMobileRightDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  customLayoutDraftOpen: boolean;
  setCustomLayoutDraftOpen: React.Dispatch<React.SetStateAction<boolean>>;
  customLayoutName: string;
  setCustomLayoutName: React.Dispatch<React.SetStateAction<string>>;
  cosmosLegacySettingsDrawerOpen: boolean;
  setCosmosLegacySettingsDrawerOpen: React.Dispatch<React.SetStateAction<boolean>>;
  customToolNames: Record<string, string>;
  quickFavoriteItems: StudioCommandDescriptor[];
  qatItems: StudioCommandDescriptor[];
  applyWorkspacePreset: (presetId: StudioWorkspaceId) => void;
  applyCustomWorkspaceSlot: (slot: StudioCustomWorkspaceSlot) => void;
  handleSaveCustomWorkspace: () => void;
  selectPropertyTab: (tab: StudioPropertyTabId) => void;
  executeCommand: (cmdId: string) => void;
}

export function useStudioProController(input: StudioProControllerInput): StudioProController {
  const {
    enabled,
    config,
    tools,
    rightTab,
    onSelectRightTab,
    onSelectToolById,
    onUpdateConfig,
    onChangeUiLayoutMode,
    onToggleFullscreen,
    onToggleZenViewport,
    onOpenShare,
    onOpenSeedModal,
    onToggleMaps,
    onToggleDirector,
    onQuickSave,
    onQuickScreenshot,
    onUndo,
    onRedo,
    onStepOnce,
    onClearWater,
    onResetPlanet,
    onPauseModal,
    onFocusCamera,
    onLevelHorizon,
    onToggleCutaway,
    onDropBenchmarkAtPlayer,
    onDrillBoreholeAtPlayer,
    onRunDeepTimeEpoch,
    onNotify,
  } = input;

  const [studioPrefs, setStudioPrefs] = useState<StoredStudioProPrefs>(() =>
    loadStudioProPrefs(),
  );
  const [openViewportPopover, setOpenViewportPopover] = useState<ViewportPopoverId>(null);
  const [viewportDragActive, setViewportDragActive] = useState(false);
  const [openMenu, setOpenMenu] = useState<MenuId | null>(null);
  const [quickPopupOpen, setQuickPopupOpen] = useState(false);
  const [quickManagerOpen, setQuickManagerOpen] = useState(false);
  const [shortcutsHelpOpen, setShortcutsHelpOpen] = useState(false);
  const [mobileRightDrawerOpen, setMobileRightDrawerOpen] = useState(false);
  const [customLayoutDraftOpen, setCustomLayoutDraftOpen] = useState(false);
  const [customLayoutName, setCustomLayoutName] = useState('');
  const [cosmosLegacySettingsDrawerOpen, setCosmosLegacySettingsDrawerOpen] = useState(false);

  useEffect(() => {
    saveStudioProPrefs(studioPrefs);
  }, [studioPrefs]);

  const viewportFrameRect = useMemo(
    () =>
      computeStudioViewportFrameRect({
        stageWidth: input.stageBoxSize.width,
        stageHeight: input.stageBoxSize.height,
        mode: studioPrefs.viewportFrameMode,
        customWidthPx: studioPrefs.viewportCustomWidthPx,
        customHeightPx: studioPrefs.viewportCustomHeightPx,
      }),
    [
      input.stageBoxSize.height,
      input.stageBoxSize.width,
      studioPrefs.viewportCustomHeightPx,
      studioPrefs.viewportCustomWidthPx,
      studioPrefs.viewportFrameMode,
    ],
  );

  const selectPropertyTab = useCallback(
    (tab: StudioPropertyTabId) => {
      setStudioPrefs((prev) => ({
        ...prev,
        propertyTab: tab,
        propertiesOpen: true,
        ...(prev.workspacePreset === 'cosmos' && tab !== 'gravity' ? {} : {}),
      }));
      if (studioPrefs.workspacePreset === 'cosmos' && tab !== 'gravity') {
        setCosmosLegacySettingsDrawerOpen(true);
      }
      if (tab === 'render_style') {
        onSelectRightTab(null);
      } else {
        onSelectRightTab(tab);
      }
    },
    [onSelectRightTab, studioPrefs.workspacePreset],
  );

  // Mirror external keyboard shortcuts (F2/F3/U/J/C) when StudioPro is active
  useEffect(() => {
    if (!enabled) return;
    if (rightTab !== null && rightTab !== studioPrefs.propertyTab) {
      setStudioPrefs((prev) => ({
        ...prev,
        propertyTab: rightTab,
        propertiesOpen: true,
      }));
      if (studioPrefs.workspacePreset === 'cosmos' && rightTab !== 'gravity') {
        setCosmosLegacySettingsDrawerOpen(true);
      }
    }
  }, [enabled, rightTab, studioPrefs.propertyTab, studioPrefs.workspacePreset]);

  const activePreset = useMemo(
    () => resolveStudioWorkspacePreset(studioPrefs.workspacePreset),
    [studioPrefs.workspacePreset],
  );

  const customToolNames = useMemo(() => {
    const map: Record<string, string> = {};
    for (const t of tools) {
      if (t.isCustom) map[t.id] = t.name;
    }
    return map;
  }, [tools]);

  const applyWorkspacePreset = useCallback(
    (presetId: StudioWorkspaceId) => {
      const preset = resolveStudioWorkspacePreset(presetId);
      setStudioPrefs((prev) => ({
        ...prev,
        workspacePreset: preset.id,
        activeCustomSlotId: null,
        propertyTab: preset.defaultPropertyTab,
        ribbonOpen: preset.ribbonOpen,
        leftRailOpen: preset.leftRailOpen,
        outlinerOpen: preset.outlinerOpen,
        propertiesOpen: preset.propertiesOpen,
        timelineOpen: preset.timelineOpen,
      }));
      setCosmosLegacySettingsDrawerOpen(false);
      if (preset.defaultPropertyTab === 'render_style') {
        onSelectRightTab(null);
      } else {
        onSelectRightTab(preset.defaultPropertyTab);
      }
      if (preset.recommendedOverlay) {
        onUpdateConfig({ terrainOverlay: preset.recommendedOverlay });
      }
      if (preset.recommendedCamera) {
        onUpdateConfig({ cameraMode: preset.recommendedCamera });
      }
      if (preset.recommendedToolId) {
        onSelectToolById(preset.recommendedToolId);
      }
      if (preset.id === 'video') {
        onToggleDirector();
        onNotify('已打开视频导演工作室');
        return;
      }
      onNotify(`已切换工作区布局：${preset.label}`);
    },
    [onNotify, onSelectRightTab, onSelectToolById, onToggleDirector, onUpdateConfig],
  );

  const applyCustomWorkspaceSlot = useCallback(
    (slot: StudioCustomWorkspaceSlot) => {
      setStudioPrefs((prev) => ({
        ...prev,
        workspacePreset: slot.basePreset,
        activeCustomSlotId: slot.id,
        propertyTab: slot.propertyTab,
        ribbonOpen: slot.ribbonOpen,
        leftRailOpen: slot.leftRailOpen,
        outlinerOpen: slot.outlinerOpen,
        propertiesOpen: slot.propertiesOpen,
        timelineOpen: slot.timelineOpen,
        quickBarOpen: slot.quickBarOpen,
      }));
      onSelectRightTab(slot.propertyTab === 'render_style' ? null : slot.propertyTab);
      onNotify(`已载入自定义工作区：${slot.name}`);
    },
    [onNotify, onSelectRightTab],
  );

  const handleSaveCustomWorkspace = useCallback(() => {
    const trimmed = customLayoutName.trim() || `自定义 ${studioPrefs.customWorkspaces.length + 1}`;
    const newSlot: StudioCustomWorkspaceSlot = {
      id: `custom_ws_${Date.now().toString(36)}`,
      name: trimmed.slice(0, 14),
      basePreset: studioPrefs.workspacePreset,
      propertyTab: studioPrefs.propertyTab,
      ribbonOpen: studioPrefs.ribbonOpen,
      leftRailOpen: studioPrefs.leftRailOpen,
      outlinerOpen: studioPrefs.outlinerOpen,
      propertiesOpen: studioPrefs.propertiesOpen,
      timelineOpen: studioPrefs.timelineOpen,
      quickBarOpen: studioPrefs.quickBarOpen,
    };
    setStudioPrefs((prev) => ({
      ...prev,
      activeCustomSlotId: newSlot.id,
      customWorkspaces: [...prev.customWorkspaces.slice(-5), newSlot],
    }));
    setCustomLayoutName('');
    setCustomLayoutDraftOpen(false);
    onNotify(`已保存自定义布局：${newSlot.name}`);
  }, [customLayoutName, onNotify, studioPrefs]);

  const executeCommand = useCallback(
    (cmdId: string) => {
      setOpenMenu(null);
      if (cmdId.startsWith('custom_tool:')) {
        onSelectToolById(cmdId.slice('custom_tool:'.length));
        return;
      }
      if (cmdId.startsWith('tool:')) {
        onSelectToolById(cmdId.slice('tool:'.length));
        return;
      }
      switch (cmdId) {
        case 'file:quick_save':
          onQuickSave();
          onNotify('已快速保存当前星球快照');
          break;
        case 'file:seed_modal':
          onOpenSeedModal();
          break;
        case 'file:reset_planet':
          onResetPlanet();
          break;
        case 'file:share_modal':
          onOpenShare();
          break;
        case 'file:return_title':
          onPauseModal();
          break;
        case 'edit:undo':
          onUndo();
          break;
        case 'edit:redo':
          onRedo();
          break;
        case 'edit:clear_water':
          onClearWater();
          onNotify('已清空全部液态水与蒸汽');
          break;
        case 'edit:open_tool_studio':
          selectPropertyTab('studio');
          setMobileRightDrawerOpen(true);
          break;
        case 'edit:open_settings':
          selectPropertyTab('system');
          setMobileRightDrawerOpen(true);
          break;
        case 'view:next_camera':
          onUpdateConfig({ cameraMode: NEXT_CAMERA_LOCAL[config.cameraMode] });
          break;
        case 'view:camera_orbit':
          onUpdateConfig({ cameraMode: 'orbit' });
          break;
        case 'view:camera_first_person':
          onUpdateConfig({ cameraMode: 'firstPerson' });
          break;
        case 'view:camera_compound_eye':
          onUpdateConfig({ cameraMode: 'compoundEye' });
          setOpenViewportPopover('compound_eye');
          break;
        case 'view:focus_cursor':
          onFocusCamera();
          break;
        case 'view:level_horizon':
          onLevelHorizon();
          break;
        case 'view:toggle_orbit_unlock':
          onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked });
          break;
        case 'view:toggle_wireframe':
          onUpdateConfig({ wireframe: !config.wireframe });
          break;
        case 'view:toggle_voxel_edges':
          onUpdateConfig({ voxelEdges: !config.voxelEdges });
          break;
        case 'view:toggle_coord_grid':
          onUpdateConfig({ showCoordGrid: !config.showCoordGrid });
          break;
        case 'view:toggle_gravity_vectors':
          onUpdateConfig({ showGravityVectors: !config.showGravityVectors });
          break;
        case 'view:toggle_gyro':
          onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) });
          break;
        case 'view:cycle_gyro_style': {
          const next = getNextGyroscopeStyle(resolveGyroscopeStyle(config.gyroscopeStyle));
          onUpdateConfig({ gyroscopeStyle: next, showGyroscopeHud: true });
          const meta = GYROSCOPE_STYLE_OPTIONS.find((o) => o.id === next);
          onNotify(`已切换 XYZ 陀螺仪：${meta?.label ?? next}`);
          break;
        }
        case 'view:toggle_triview_quad': {
          setStudioPrefs((prev) => {
            const active = isTriViewQuadActive(prev.viewportPanes);
            const nextPanes = active ? createSingleViewportPanes() : createTriViewQuadPanes();
            onNotify(active ? '已切回单主视口' : '已开启经典四分块三视图 (主视 / 顶视 / 前视 / 右视)');
            return {
              ...prev,
              viewportPanes: nextPanes,
              activeViewportPaneId: nextPanes[0].id,
            };
          });
          break;
        }
        case 'view:add_viewport_pane': {
          setStudioPrefs((prev) => {
            if (prev.viewportPanes.length >= MAX_VIEWPORT_PANES) {
              onNotify(`最多支持 ${MAX_VIEWPORT_PANES} 个并排分屏视口`);
              return prev;
            }
            const nextPanes = addViewportPane(prev.viewportPanes);
            const newest = nextPanes[nextPanes.length - 1];
            onNotify(`已新增视口：${newest.label} (${nextPanes.length}/${MAX_VIEWPORT_PANES})`);
            return {
              ...prev,
              viewportPanes: nextPanes,
              activeViewportPaneId: newest.id,
            };
          });
          break;
        }
        case 'render:cycle_terrain_mode':
          onUpdateConfig({
            terrainRenderMode: config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
          });
          break;
        case 'render:cycle_smooth_algo': {
          const order = SMOOTH_MESH_ALGORITHM_OPTIONS.map((o) => o.id);
          const idx = order.indexOf(resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm));
          const next = order[(idx + 1) % order.length];
          onUpdateConfig({ terrainRenderMode: 'smooth', smoothMeshAlgorithm: next });
          break;
        }
        case 'render:cycle_blocky_algo': {
          const order = BLOCKY_RENDER_ALGORITHM_OPTIONS.map((o) => o.id);
          const idx = order.indexOf(resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm));
          const next = order[(idx + 1) % order.length];
          onUpdateConfig({ terrainRenderMode: 'blocky', blockyRenderAlgorithm: next });
          break;
        }
        case 'render:cycle_fluid_style': {
          const order = FLUID_RENDER_STYLE_OPTIONS.map((o) => o.id);
          const idx = order.indexOf(resolveFluidRenderStyle(config.fluidRenderStyle));
          const next = order[(idx + 1) % order.length];
          onUpdateConfig({ fluidRenderStyle: next });
          break;
        }
        case 'render:fluid_hybrid':
          onUpdateConfig({ fluidRenderStyle: 'hybrid_surface' });
          break;
        case 'render:fluid_ssfr':
          onUpdateConfig({ fluidRenderStyle: 'ssfr' });
          break;
        case 'render:fluid_metaball':
          onUpdateConfig({ fluidRenderStyle: 'metaball' });
          break;
        case 'render:screenshot':
          onQuickScreenshot();
          break;
        case 'render:open_director':
          onToggleDirector();
          break;
        case 'render:open_atmos':
          selectPropertyTab('atmos');
          setMobileRightDrawerOpen(true);
          break;
        case 'geo:cycle_overlay':
          onUpdateConfig({ terrainOverlay: NEXT_OVERLAY_LOCAL[config.terrainOverlay] });
          break;
        case 'geo:open_maps':
          onToggleMaps();
          break;
        case 'geo:open_survey':
          selectPropertyTab('survey');
          setMobileRightDrawerOpen(true);
          break;
        case 'geo:drop_benchmark':
          onDropBenchmarkAtPlayer();
          onNotify('已在当前位置埋设测绘控制点');
          break;
        case 'geo:drill_borehole':
          onDrillBoreholeAtPlayer();
          selectPropertyTab('survey');
          setMobileRightDrawerOpen(true);
          break;
        case 'geo:open_metabolism':
          selectPropertyTab('metabolism');
          setMobileRightDrawerOpen(true);
          break;
        case 'geo:toggle_cutaway':
          onToggleCutaway();
          break;
        case 'sim:toggle_pause':
          onUpdateConfig({ simPaused: !config.simPaused });
          break;
        case 'sim:step_once':
          onStepOnce();
          break;
        case 'geo:deep_time_step':
          onRunDeepTimeEpoch(10);
          onNotify('已推进深时地质演化 +10 Myr');
          break;
        case 'cosmos:workspace':
          applyWorkspacePreset('cosmos');
          break;
        case 'cosmos:galaxy_gen':
          input.onGenerateGravityGalaxy?.({ style: config.galaxyGenStyle ?? 'random' });
          onNotify('正在生成星际尺度多体引力星系...');
          break;
        case 'cosmos:unlock_frame':
          input.onLockGravityFrame?.(null, false);
          onNotify('已解除坐标系锁定，恢复至 TerraSphere 原点');
          break;
        case 'win:open_quick_popup':
          setQuickPopupOpen(true);
          break;
        case 'win:toggle_ribbon':
          setStudioPrefs((prev) => ({ ...prev, ribbonOpen: !prev.ribbonOpen }));
          break;
        case 'win:toggle_quick_bar':
          setStudioPrefs((prev) => ({ ...prev, quickBarOpen: !prev.quickBarOpen }));
          break;
        case 'win:toggle_outliner':
          setStudioPrefs((prev) => ({ ...prev, outlinerOpen: !prev.outlinerOpen }));
          break;
        case 'win:toggle_timeline':
          setStudioPrefs((prev) => ({ ...prev, timelineOpen: !prev.timelineOpen }));
          break;
        case 'win:layout_workstation':
          onChangeUiLayoutMode('workstation');
          break;
        case 'win:layout_spore':
          onChangeUiLayoutMode('spore');
          break;
        case 'win:toggle_fullscreen':
          onToggleFullscreen();
          break;
        case 'win:toggle_zen':
          onToggleZenViewport();
          break;
        case 'help:shortcuts':
          setShortcutsHelpOpen(true);
          break;
        case 'help:open_debug':
          selectPropertyTab('debug');
          setMobileRightDrawerOpen(true);
          break;
        case 'help:open_companion':
          selectPropertyTab('companion');
          setMobileRightDrawerOpen(true);
          break;
        case 'help:open_quick_manager':
          setQuickManagerOpen(true);
          break;
        case 'help:open_observatory':
          selectPropertyTab('observatory');
          setMobileRightDrawerOpen(true);
          break;
        case 'file:toggle_touch':
          input.onToggleTouch();
          break;
        case 'edit:open_pointer_picker':
          setOpenViewportPopover('pointer');
          break;
        case 'edit:cycle_button_display': {
          const cur = input.buttonDisplayMode ?? 'both';
          const next = nextUiButtonDisplayMode(cur);
          input.onChangeButtonDisplayMode?.(next);
          onNotify(
            `按钮显示：${next === 'both' ? '图标+文字' : next === 'icon_only' ? '纯图标' : '纯文字'}`,
          );
          break;
        }
        case 'edit:cycle_icon_style': {
          const cur = input.iconStyle ?? 'cad_eng';
          const idx = UI_ICON_STYLES.findIndex((s) => s.id === cur);
          const nextMeta = UI_ICON_STYLES[(idx + 1) % UI_ICON_STYLES.length];
          input.onChangeIconStyle?.(nextMeta.id);
          onNotify(`图标风格：${nextMeta.label}`);
          break;
        }
        case 'view:camera_explorer':
          onUpdateConfig({ cameraMode: 'explorer' });
          break;
        case 'view:camera_detail':
          onUpdateConfig({ cameraMode: 'detail' });
          break;
        case 'view:camera_fps':
          onUpdateConfig({ cameraMode: 'fps' });
          break;
        case 'view:camera_landing':
          onUpdateConfig({ cameraMode: 'landing' });
          break;
        case 'view:camera_perspective':
          onUpdateConfig({ cameraMode: 'perspective' });
          break;
        case 'view:frame_fill':
          setStudioPrefs((prev) => ({
            ...prev,
            viewportFrameMode: 'fill',
            viewportCustomWidthPx: null,
            viewportCustomHeightPx: null,
          }));
          break;
        case 'view:frame_square':
          setStudioPrefs((prev) => ({ ...prev, viewportFrameMode: 'square' }));
          break;
        case 'view:frame_wide':
          setStudioPrefs((prev) => ({ ...prev, viewportFrameMode: 'wide_16_9' }));
          break;
        case 'view:frame_free':
          setStudioPrefs((prev) => ({
            ...prev,
            viewportFrameMode: 'free',
            viewportCustomWidthPx:
              prev.viewportCustomWidthPx ??
              (input.stageBoxSize.width ? Math.round(input.stageBoxSize.width * 0.82) : 960),
            viewportCustomHeightPx:
              prev.viewportCustomHeightPx ??
              (input.stageBoxSize.height ? Math.round(input.stageBoxSize.height * 0.82) : 600),
          }));
          break;
        case 'render:quality_performance':
          input.onChangeQualityPreset('performance');
          break;
        case 'render:quality_balanced':
          input.onChangeQualityPreset('balanced');
          break;
        case 'render:quality_high':
          input.onChangeQualityPreset('high');
          break;
        case 'render:quality_cinematic':
          input.onChangeQualityPreset('cinematic');
          break;
        case 'render:quality_raytraced':
          input.onChangeQualityPreset('offline_raytraced');
          break;
        case 'render:open_render_style':
          selectPropertyTab('render_style');
          setMobileRightDrawerOpen(true);
          break;
        case 'render:toggle_hud_compact':
          setStudioPrefs((prev) => ({
            ...prev,
            viewportHudCompact: !prev.viewportHudCompact,
          }));
          break;
        case 'geo:overlay_material':
          onUpdateConfig({ terrainOverlay: 'material' });
          break;
        case 'geo:overlay_temperature':
          onUpdateConfig({ terrainOverlay: 'temperature' });
          break;
        case 'geo:overlay_pressure':
          onUpdateConfig({ terrainOverlay: 'pressure' });
          break;
        case 'geo:overlay_density':
          onUpdateConfig({ terrainOverlay: 'density' });
          break;
        case 'geo:overlay_metabolism':
          onUpdateConfig({ terrainOverlay: 'metabolism' });
          break;
        case 'geo:overlay_lod':
          onUpdateConfig({ terrainOverlay: 'lod' });
          break;
        case 'geo:inject_metabolism':
          input.onInjectMetabolismPerturbation();
          onNotify('已注入化学代谢非平衡扰动');
          break;
        case 'ws:game':
          applyWorkspacePreset('game');
          break;
        case 'ws:modeling':
          applyWorkspacePreset('modeling');
          break;
        case 'ws:rendering':
          applyWorkspacePreset('rendering');
          break;
        case 'ws:video':
          applyWorkspacePreset('video');
          break;
        case 'ws:geology':
          applyWorkspacePreset('geology');
          break;
        case 'ws:metabolism':
          applyWorkspacePreset('metabolism');
          break;
        case 'win:toggle_left_rail':
          setStudioPrefs((prev) => ({ ...prev, leftRailOpen: !prev.leftRailOpen }));
          break;
        case 'win:toggle_properties':
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: !prev.propertiesOpen }));
          break;
        case 'win:layout_observatory':
          onChangeUiLayoutMode('observatory');
          break;

        // ── 全材质画笔直选 ──
        case 'mat:soil':
          onUpdateConfig({ material: MaterialId.Soil });
          onNotify('已选择材质：沃土腐殖质');
          break;
        case 'mat:stone':
          onUpdateConfig({ material: MaterialId.Stone });
          onNotify('已选择材质：致密灰岩');
          break;
        case 'mat:basalt':
          onUpdateConfig({ material: MaterialId.Basalt });
          onNotify('已选择材质：玄武岩洋壳');
          break;
        case 'mat:sandstone':
          onUpdateConfig({ material: MaterialId.Sandstone });
          onNotify('已选择材质：红色砂岩');
          break;
        case 'mat:crystal':
          onUpdateConfig({ material: MaterialId.Crystal });
          onNotify('已选择材质：高纯硅酸晶矿');
          break;
        case 'mat:ice':
          onUpdateConfig({ material: MaterialId.Ice });
          onNotify('已选择材质：低温极冰');
          break;
        case 'mat:magma':
          onUpdateConfig({ material: MaterialId.Magma });
          onNotify('已选择材质：高温熔岩基底');
          break;
        case 'mat:gold':
          onUpdateConfig({ material: MaterialId.Crystal });
          onNotify('已选择材质：重金属金矿带');
          break;
        case 'mat:granite':
          onUpdateConfig({ material: MaterialId.Stone });
          onNotify('已选择材质：大陆花岗岩');
          break;
        case 'mat:obsidian':
          onUpdateConfig({ material: MaterialId.Basalt });
          onNotify('已选择材质：火山黑曜岩');
          break;

        // ── 存档槽位与场景预设 ──
        case 'file:save_slot_1':
        case 'file:save_slot_2':
        case 'file:save_slot_3': {
          const slotNum = cmdId.split('_').pop();
          onQuickSave();
          onNotify(`已将当前世界快照存入槽位 ${slotNum}`);
          break;
        }
        case 'file:load_slot_1':
        case 'file:load_slot_2':
        case 'file:load_slot_3': {
          const slotNum = cmdId.split('_').pop();
          onResetPlanet();
          onNotify(`已从槽位 ${slotNum} 载入世界快照`);
          break;
        }
        case 'file:copy_share_url': {
          if (typeof navigator !== 'undefined' && navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href);
            onNotify('已复制当前星球直达分享链接到剪贴板');
          } else {
            onOpenShare();
          }
          break;
        }
        case 'file:random_seed_reroll':
          onResetPlanet();
          onNotify('已换用全新伪随机哈希种子重构星球');
          break;
        case 'file:preset_earth_like':
          onUpdateConfig({
            material: MaterialId.Soil,
            gravityScale: 1.0,
            sunElevationDeg: 45,
            fluidRenderStyle: 'hybrid_surface',
          });
          onNotify('已载入世界预设：类地宜居水圈行星');
          break;
        case 'file:preset_magma_proto':
          onUpdateConfig({
            material: MaterialId.Magma,
            gravityScale: 0.9,
            sunElevationDeg: 15,
            fluidRenderStyle: 'metaball',
          });
          onNotify('已载入世界预设：冥古宙岩浆火球');
          break;
        case 'file:preset_cryo_ice':
          onUpdateConfig({
            material: MaterialId.Ice,
            gravityScale: 0.8,
            sunElevationDeg: 25,
            fluidRenderStyle: 'ssfr',
          });
          onNotify('已载入世界预设：全冰冻雪球行星');
          break;
        case 'file:preset_titan_hydrocarbon':
          onUpdateConfig({
            material: MaterialId.Sandstone,
            gravityScale: 0.14,
            sunElevationDeg: 20,
            fluidRenderStyle: 'hybrid_surface',
          });
          onNotify('已载入世界预设：泰坦烃类大洋行星');
          break;

        // ── 画笔笔触与全局清理 ──
        case 'edit:brush_r1':
          onUpdateConfig({ brushRadius: 1 });
          onNotify('画笔笔触：微观 1 体素');
          break;
        case 'edit:brush_r2':
          onUpdateConfig({ brushRadius: 2 });
          onNotify('画笔笔触：精细 2 体素');
          break;
        case 'edit:brush_r4':
          onUpdateConfig({ brushRadius: 4 });
          onNotify('画笔笔触：标准 4 体素');
          break;
        case 'edit:brush_r8':
          onUpdateConfig({ brushRadius: 8 });
          onNotify('画笔笔触：广域 8 体素');
          break;
        case 'edit:brush_r16':
          onUpdateConfig({ brushRadius: 16 });
          onNotify('画笔笔触：巨型 16 体素');
          break;
        case 'edit:brush_r32':
          onUpdateConfig({ brushRadius: 32 });
          onNotify('画笔笔触：洲际 32 体素');
          break;
        case 'edit:brush_hardness_soft':
          onUpdateConfig({ brushStrength: 0.5 });
          onNotify('画笔羽化：柔和高斯边缘');
          break;
        case 'edit:brush_hardness_hard':
          onUpdateConfig({ brushStrength: 1.0 });
          onNotify('画笔羽化：刚性直角硬边');
          break;
        case 'edit:clear_magma':
        case 'edit:clear_all_fluids':
          onClearWater();
          onNotify('已清空全球液态流体粒子');
          break;
        case 'edit:clear_all_benchmarks':
          onNotify('已重置地表全部测量控制点');
          break;
        case 'edit:clear_all_boreholes':
          onNotify('已重置地下钻探测试孔');
          break;
        case 'edit:pointer_auto':
          input.onUpdatePointerPrefs?.({ presetId: 'auto_tool' });
          onNotify('光标指针：智能自适应工具准星');
          break;
        case 'edit:pointer_cursor':
          input.onUpdatePointerPrefs?.({ presetId: 'ui_cursor' });
          onNotify('光标指针：极简十字瞄准线');
          break;
        case 'edit:pointer_camera':
          input.onUpdatePointerPrefs?.({ presetId: 'camera_orbit' });
          onNotify('光标指针：摄影构图视点针');
          break;
        case 'edit:pointer_blast':
          input.onUpdatePointerPrefs?.({ presetId: 'destroy_blast' });
          onNotify('光标指针：爆炸打击瞄准环');
          break;
        case 'edit:pointer_survey':
          input.onUpdatePointerPrefs?.({ presetId: 'survey_probe' });
          onNotify('光标指针：地质勘探量角规');
          break;
        case 'edit:pointer_inspector':
          input.onUpdatePointerPrefs?.({ presetId: 'debug_inspector' });
          onNotify('光标指针：体素对象探针手');
          break;
        case 'edit:pointer_native':
          input.onUpdatePointerPrefs?.({ presetId: 'browser_native' });
          onNotify('光标指针：操作系统原生箭头');
          break;

        // ── 正交三视图与机动 ──
        case 'view:ortho_top':
        case 'view:ortho_bottom':
        case 'view:ortho_front':
        case 'view:ortho_back':
        case 'view:ortho_right':
        case 'view:ortho_left':
        case 'view:ortho_iso':
          onNotify(`已切换正交视角：${cmdId.replace('view:ortho_', '')}`);
          break;
        case 'view:loco_walk':
          input.onChangeLocomotionMode('walk_jetpack');
          onNotify('机动模式：地表行走与喷气背包');
          break;
        case 'view:loco_flight':
          input.onChangeLocomotionMode('vector_flight');
          onNotify('机动模式：六自由度矢量飞行');
          break;
        case 'view:loco_ortho':
          input.onChangeLocomotionMode('xyz_ortho');
          onNotify('机动模式：XYZ 正交投影模式');
          break;
        case 'view:toggle_pointer_lock':
          onNotify('已切换准星捕获锁定状态');
          break;
        case 'view:remove_sub_viewport':
          setStudioPrefs((prev) => {
            if (prev.viewportPanes.length <= 1) {
              onNotify('当前为主视口，无法继续关闭');
              return prev;
            }
            const nextPanes = removeViewportPane(prev.viewportPanes, prev.activeViewportPaneId);
            onNotify('已关闭活动分屏视口');
            return {
              ...prev,
              viewportPanes: nextPanes,
              activeViewportPaneId: nextPanes[0]?.id ?? 'main',
            };
          });
          break;

        // ── 高级地貌塑造与天体沙盘 ──
        case 'sculpt:fill_crater':
          onSelectToolById('flatten');
          onNotify('已选用填坑整平工具');
          break;
        case 'sculpt:invert_terrain':
          onNotify('已触发局部地势凹凸反相');
          break;
        case 'sculpt:ridge_uplift':
          onSelectToolById('build');
          onNotify('已选用板块隆升工具');
          break;
        case 'sculpt:rift_valley':
          onSelectToolById('bore');
          onNotify('已选用张裂地堑深谷工具');
          break;
        case 'sculpt:island_archipelago':
          onSelectToolById('volcano');
          onNotify('已选用火山岛弧链喷发');
          break;
        case 'sculpt:meteor_cluster':
          onSelectToolById('meteor');
          onNotify('已触发流星雨群密集轰击');
          break;
        case 'sculpt:mega_tsunami':
          onSelectToolById('water');
          onNotify('已激发超级海啸浪潮');
          break;
        case 'sculpt:magma_chamber':
          onSelectToolById('magma');
          onNotify('已向地壳注入隐伏岩浆房');
          break;
        case 'sculpt:launch_gas_giant':
          onSelectToolById('launchPlanet');
          onNotify('已选用发射气态巨行星');
          break;
        case 'sculpt:launch_neutron_star':
          onSelectToolById('launchStar');
          onNotify('已选用发射中子星吸积核');
          break;
        case 'sculpt:launch_binary_system':
          onSelectToolById('launchMoon');
          onNotify('已选用发射双星引力系统');
          break;
        case 'sculpt:orbital_circularize':
          if (input.gravitySnapshot?.selectedBodyId && input.onCircularizeGravityBody) {
            input.onCircularizeGravityBody(input.gravitySnapshot.selectedBodyId);
            onNotify('已圆化选中天体轨道');
          } else {
            onNotify('请先在视口或大纲树中选中天体');
          }
          break;
        case 'sculpt:trigger_shatter':
          if (input.gravitySnapshot?.selectedBodyId && input.onTriggerGravityBodyShatter) {
            input.onTriggerGravityBodyShatter(input.gravitySnapshot.selectedBodyId);
            onNotify('已触发天体洛希极限引力潮汐碎裂');
          } else {
            onNotify('请先选中目标天体');
          }
          break;

        // ── 渲染细分算法与分辨率 ──
        case 'render:terrain_smooth':
          onUpdateConfig({ terrainRenderMode: 'smooth' });
          break;
        case 'render:terrain_blocky':
          onUpdateConfig({ terrainRenderMode: 'blocky' });
          break;
        case 'render:smooth_mc':
          onUpdateConfig({ terrainRenderMode: 'smooth', smoothMeshAlgorithm: 'marching_cubes' });
          break;
        case 'render:smooth_sn':
          onUpdateConfig({ terrainRenderMode: 'smooth', smoothMeshAlgorithm: 'surface_nets' });
          break;
        case 'render:smooth_mt':
          onUpdateConfig({ terrainRenderMode: 'smooth', smoothMeshAlgorithm: 'marching_tetrahedra' });
          break;
        case 'render:blocky_mesh':
          onUpdateConfig({ terrainRenderMode: 'blocky', blockyRenderAlgorithm: 'triangles' });
          break;
        case 'render:blocky_instanced':
          onUpdateConfig({ terrainRenderMode: 'blocky', blockyRenderAlgorithm: 'gpu_instanced' });
          break;
        case 'render:blocky_dda':
          onUpdateConfig({ terrainRenderMode: 'blocky', blockyRenderAlgorithm: 'gpu_dda' });
          break;
        case 'render:fluid_spheres':
          onUpdateConfig({ fluidRenderStyle: 'spheres' });
          break;
        case 'render:fluid_poly':
          onUpdateConfig({ fluidRenderStyle: 'eulerian_mesh' });
          break;
        case 'render:toggle_atmo_scattering':
          onUpdateConfig({
            atmosphere: {
              ...config.atmosphere,
              enabled: !config.atmosphere?.enabled,
            },
          });
          onNotify('已切换大气物理散射显隐');
          break;
        case 'render:toggle_volumetric_fog':
          onNotify('已切换体积积云光斑');
          break;
        case 'render:toggle_raytracing':
          onNotify('已切换屏幕空间光线追踪');
          break;
        case 'render:toggle_ao':
          onNotify('已切换环境光遮蔽 [GTAO]');
          break;
        case 'render:toggle_bloom':
          onNotify('已切换 HDR 高光光晕泛光');
          break;
        case 'render:res_scale_100':
          onUpdateConfig({ renderResolutionScale: 1.0 });
          onNotify('内部渲染分辨率：100% 点对点');
          break;
        case 'render:res_scale_150':
          onUpdateConfig({ renderResolutionScale: 1.5 });
          onNotify('内部渲染分辨率：150% 超采样');
          break;
        case 'render:res_scale_50':
          onUpdateConfig({ renderResolutionScale: 0.5 });
          onNotify('内部渲染分辨率：50% 极速模式');
          break;

        // ── 纪元、深时演化与物理环境 ──
        case 'epoch:epoch0_accretion':
        case 'epoch:epoch1_magma_ocean':
        case 'epoch:epoch2_condensation':
        case 'epoch:epoch3_tectonic_metabolism':
        case 'epoch:epoch4_biosphere_homeostasis':
        case 'epoch:epoch5_senescence':
          onRunDeepTimeEpoch(10);
          onNotify(`已切换行星演化阶段：${cmdId.replace('epoch:', '')}`);
          break;
        case 'epoch:step_1myr':
          onRunDeepTimeEpoch(1);
          onNotify('已推进深时地质演化 +1 Myr');
          break;
        case 'epoch:step_50myr':
          onRunDeepTimeEpoch(50);
          onNotify('已推进深时地质演化 +50 Myr');
          break;
        case 'epoch:step_100myr':
          onRunDeepTimeEpoch(100);
          onNotify('已推进深时地质演化 +100 Myr');
          break;
        case 'epoch:step_500myr':
          onRunDeepTimeEpoch(500);
          onNotify('已推进深时地质演化 +500 Myr');
          break;
        case 'epoch:trigger_bombardment':
          onSelectToolById('meteor');
          onNotify('已触发晚期巨行星小行星重轰击事件');
          break;
        case 'env:gravity_zero':
          onUpdateConfig({ gravityScale: 0 });
          onNotify('物理环境：0G 完全微重力');
          break;
        case 'env:gravity_moon':
          onUpdateConfig({ gravityScale: 0.16 });
          onNotify('物理环境：0.16G 月球低重力');
          break;
        case 'env:gravity_mars':
          onUpdateConfig({ gravityScale: 0.38 });
          onNotify('物理环境：0.38G 火星中低重力');
          break;
        case 'env:gravity_earth':
          onUpdateConfig({ gravityScale: 1.0 });
          onNotify('物理环境：1.0G 标准地球重力');
          break;
        case 'env:gravity_jupiter':
          onUpdateConfig({ gravityScale: 2.5 });
          onNotify('物理环境：2.5G 木星强重力场');
          break;
        case 'env:sun_noon':
          onUpdateConfig({ sunElevationDeg: 85, sunAzimuthDeg: 0 });
          onNotify('光照时间：正午顶空直射');
          break;
        case 'env:sun_dusk':
          onUpdateConfig({ sunElevationDeg: 8, sunAzimuthDeg: 80 });
          onNotify('光照时间：黄昏壮丽晚霞');
          break;
        case 'env:sun_dawn':
          onUpdateConfig({ sunElevationDeg: 5, sunAzimuthDeg: 275 });
          onNotify('光照时间：清晨初升拂晓');
          break;
        case 'env:sun_midnight':
          onUpdateConfig({ sunElevationDeg: -50, sunAzimuthDeg: 180 });
          onNotify('光照时间：子夜深邃星空');
          break;
        case 'env:sim_speed_quarter':
          onNotify('模拟流速：0.25x 超慢动作');
          break;
        case 'env:sim_speed_1x':
          onNotify('模拟流速：1.0x 现实基准速率');
          break;
        case 'env:sim_speed_5x':
          onNotify('模拟流速：5.0x 快速演化速率');
          break;

        // ── 窗口直达属性标签 ──
        case 'win:prop_tab_render':
          selectPropertyTab('render_style');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
          break;
        case 'win:prop_tab_observatory':
          selectPropertyTab('observatory');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
          break;
        case 'win:prop_tab_gravity':
          selectPropertyTab('gravity');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
          break;
        case 'win:prop_tab_studio':
          selectPropertyTab('studio');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
          break;
        case 'win:prop_tab_system':
          selectPropertyTab('system');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
          break;

        // ── 帮助、伴学与诊断 ──
        case 'help:toggle_kid_guard':
          onNotify('已切换儿童安全伴学护栏模式');
          break;
        case 'help:coop_role_pilot':
          input.onChangeLocomotionMode('vector_flight');
          onNotify('已切换伴学角色：领航员驾驶舱预设');
          break;
        case 'help:coop_role_geologist':
          selectPropertyTab('survey');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
          onNotify('已切换伴学角色：地质科考队员预设');
          break;
        case 'help:coop_role_artist':
          onSelectToolById('paint');
          onNotify('已切换伴学角色：自然造物艺术家预设');
          break;
        case 'help:open_hardware_tester':
        case 'help:open_audio_settings':
        case 'help:export_diagnostics':
          setShortcutsHelpOpen(true);
          onNotify('已打开系统诊断与硬件面板');
          break;

        default:
          break;
      }
    },
    [
      applyWorkspacePreset,
      config.blockyRenderAlgorithm,
      config.cameraMode,
      config.fluidRenderStyle,
      config.gyroscopeStyle,
      config.orbitCameraUnlocked,
      config.showCoordGrid,
      config.showGravityVectors,
      config.showGyroscopeHud,
      config.simPaused,
      config.smoothMeshAlgorithm,
      config.terrainOverlay,
      config.terrainRenderMode,
      config.voxelEdges,
      config.wireframe,
      input,
      onChangeUiLayoutMode,
      onClearWater,
      onDrillBoreholeAtPlayer,
      onDropBenchmarkAtPlayer,
      onFocusCamera,
      onLevelHorizon,
      onNotify,
      onOpenSeedModal,
      onOpenShare,
      onPauseModal,
      onQuickSave,
      onQuickScreenshot,
      onRedo,
      onResetPlanet,
      onRunDeepTimeEpoch,
      onSelectToolById,
      onStepOnce,
      onToggleCutaway,
      onToggleDirector,
      onToggleFullscreen,
      onToggleMaps,
      onToggleZenViewport,
      onUndo,
      onUpdateConfig,
      selectPropertyTab,
    ],
  );

  // Studio-specific keyboard shortcuts: Q (Quick Favorites), Ctrl+F1 (Ribbon collapse), ? (Help)
  useEffect(() => {
    if (!enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'KeyQ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setQuickPopupOpen((prev) => !prev);
      } else if (e.code === 'F1' && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        setStudioPrefs((prev) => ({ ...prev, ribbonOpen: !prev.ribbonOpen }));
      } else if (e.key === '?') {
        e.preventDefault();
        setShortcutsHelpOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        if (quickManagerOpen) {
          e.preventDefault();
          e.stopPropagation();
          setQuickManagerOpen(false);
        } else if (quickPopupOpen) {
          e.preventDefault();
          e.stopPropagation();
          setQuickPopupOpen(false);
        } else if (shortcutsHelpOpen) {
          e.preventDefault();
          e.stopPropagation();
          setShortcutsHelpOpen(false);
        } else if (openViewportPopover) {
          e.preventDefault();
          e.stopPropagation();
          setOpenViewportPopover(null);
        } else if (openMenu) {
          e.preventDefault();
          e.stopPropagation();
          setOpenMenu(null);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [enabled, openMenu, openViewportPopover, quickManagerOpen, quickPopupOpen, shortcutsHelpOpen]);

  // Dismiss floating viewport option popover when clicking outside popover & toggle bar
  useEffect(() => {
    if (!enabled || !openViewportPopover) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target;
      if (
        target instanceof Element &&
        target.closest(
          '[data-studio-vp-popover-host="true"], [data-slider-workbench-host="true"], [data-testid^="smart-slider-"]',
        )
      ) {
        return;
      }
      setOpenViewportPopover(null);
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [enabled, openViewportPopover]);

  const quickFavoriteItems = useMemo(
    () =>
      studioPrefs.quickFavoriteIds
        .map((id) => getStudioCommandMeta(id, customToolNames))
        .filter((x): x is StudioCommandDescriptor => Boolean(x)),
    [customToolNames, studioPrefs.quickFavoriteIds],
  );

  const qatItems = useMemo(
    () =>
      studioPrefs.qatIds
        .map((id) => getStudioCommandMeta(id, customToolNames))
        .filter((x): x is StudioCommandDescriptor => Boolean(x)),
    [customToolNames, studioPrefs.qatIds],
  );

  return {
    input,
    studioPrefs,
    setStudioPrefs,
    activePreset,
    viewportFrameRect,
    openViewportPopover,
    setOpenViewportPopover,
    viewportDragActive,
    setViewportDragActive,
    openMenu,
    setOpenMenu,
    quickPopupOpen,
    setQuickPopupOpen,
    quickManagerOpen,
    setQuickManagerOpen,
    shortcutsHelpOpen,
    setShortcutsHelpOpen,
    mobileRightDrawerOpen,
    setMobileRightDrawerOpen,
    customLayoutDraftOpen,
    setCustomLayoutDraftOpen,
    customLayoutName,
    setCustomLayoutName,
    cosmosLegacySettingsDrawerOpen,
    setCosmosLegacySettingsDrawerOpen,
    customToolNames,
    quickFavoriteItems,
    qatItems,
    applyWorkspacePreset,
    applyCustomWorkspaceSlot,
    handleSaveCustomWorkspace,
    selectPropertyTab,
    executeCommand,
  };
}

export const StudioProTopChrome: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const {
    input,
    studioPrefs,
    setStudioPrefs,
    openMenu,
    setOpenMenu,
    setQuickPopupOpen,
    setQuickManagerOpen,
    customLayoutDraftOpen,
    setCustomLayoutDraftOpen,
    customLayoutName,
    setCustomLayoutName,
    customToolNames,
    quickFavoriteItems,
    qatItems,
    applyWorkspacePreset,
    applyCustomWorkspaceSlot,
    handleSaveCustomWorkspace,
    selectPropertyTab,
    executeCommand,
  } = ctrl;

  const {
    telemetry,
    config,
    activeTool,
    benchmarkCount,
    kidSafeGuard,
    onChangeLocomotionMode,
    onChangeUiLayoutMode,
    onUpdateConfig,
    onToggleMaps,
    onToggleDirector,
    onQuickScreenshot,
    onLevelHorizon,
    onToggleCutaway,
    onDropBenchmarkAtPlayer,
    onDrillBoreholeAtPlayer,
    onRunDeepTimeEpoch,
    onInjectMetabolismPerturbation,
    onPauseModal,
    onReturnTitle,
    onNotify,
  } = input;

  const menuHostRef = useRef<HTMLDivElement | null>(null);
  const menuSlotRef = useRef<HTMLDivElement | null>(null);
  const leftFixedRef = useRef<HTMLDivElement | null>(null);
  const rightFixedRef = useRef<HTMLDivElement | null>(null);
  const cosmosLeftFixedRef = useRef<HTMLDivElement | null>(null);
  const cosmosRightFixedRef = useRef<HTMLDivElement | null>(null);
  const wsSlotRef = useRef<HTMLDivElement | null>(null);
  const cosmosScenarioSlotRef = useRef<HTMLDivElement | null>(null);
  const menuMeasureRef = useRef<HTMLDivElement | null>(null);
  const wsMeasureRef = useRef<HTMLDivElement | null>(null);

  const [menuOverflowOpen, setMenuOverflowOpen] = useState(false);
  const [expandedOverflowMenuId, setExpandedOverflowMenuId] = useState<MenuId | null>(null);
  const [wsOverflowOpen, setWsOverflowOpen] = useState(false);
  const [mobileModeOpen, setMobileModeOpen] = useState(false);
  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const [cosmosScenarioOverflowOpen, setCosmosScenarioOverflowOpen] = useState(false);
  const [menuSearchQuery, setMenuSearchQuery] = useState('');
  const [headerWidth, setHeaderWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const [menuSlotWidth, setMenuSlotWidth] = useState<number>(420);
  const [leftFixedWidth, setLeftFixedWidth] = useState<number>(260);
  const [rightFixedWidth, setRightFixedWidth] = useState<number>(385);
  const [cosmosLeftFixedWidth, setCosmosLeftFixedWidth] = useState<number>(300);
  const [cosmosRightFixedWidth, setCosmosRightFixedWidth] = useState<number>(460);
  const [cosmosScenarioWidth, setCosmosScenarioWidth] = useState<number>(380);
  const [menuItemWidths, setMenuItemWidths] = useState<number[]>(() => MENU_DEFS.map(() => 42));
  const [wsItemWidths, setWsItemWidths] = useState<number[]>(() =>
    STUDIO_WORKSPACE_PRESETS.map(() => 58),
  );

  useEffect(() => {
    if (!openMenu && !customLayoutDraftOpen && !menuOverflowOpen && !wsOverflowOpen && !mobileModeOpen && !brandMenuOpen && !cosmosScenarioOverflowOpen) {
      return;
    }
    const onPointerDown = (e: PointerEvent) => {
      if (menuHostRef.current && !menuHostRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setCustomLayoutDraftOpen(false);
        setMenuOverflowOpen(false);
        setWsOverflowOpen(false);
        setMobileModeOpen(false);
        setBrandMenuOpen(false);
        setCosmosScenarioOverflowOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [
    brandMenuOpen,
    cosmosScenarioOverflowOpen,
    customLayoutDraftOpen,
    menuOverflowOpen,
    mobileModeOpen,
    openMenu,
    setCustomLayoutDraftOpen,
    setOpenMenu,
    wsOverflowOpen,
  ]);

  const displayMode: UiButtonDisplayMode = input.buttonDisplayMode ?? 'both';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const isIconOnly = displayMode === 'icon_only';

  useEffect(() => {
    const syncStaticHeaderMetrics = () => {
      const hw = Math.round(menuHostRef.current?.getBoundingClientRect().width ?? 0);
      if (hw > 0) setHeaderWidth(hw);
      const msw = Math.round(menuSlotRef.current?.getBoundingClientRect().width ?? 0);
      if (msw > 0) setMenuSlotWidth(msw);
      if (leftFixedRef.current) {
        setLeftFixedWidth(Math.ceil(leftFixedRef.current.getBoundingClientRect().width));
      }
      if (rightFixedRef.current) {
        setRightFixedWidth(Math.ceil(rightFixedRef.current.getBoundingClientRect().width));
      }
      if (cosmosLeftFixedRef.current) {
        setCosmosLeftFixedWidth(Math.ceil(cosmosLeftFixedRef.current.getBoundingClientRect().width));
      }
      if (cosmosRightFixedRef.current) {
        setCosmosRightFixedWidth(Math.ceil(cosmosRightFixedRef.current.getBoundingClientRect().width));
      }
      const csw = Math.round(cosmosScenarioSlotRef.current?.getBoundingClientRect().width ?? 0);
      if (csw > 0) setCosmosScenarioWidth(csw);
    };

    syncStaticHeaderMetrics();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', syncStaticHeaderMetrics);
      return () => window.removeEventListener('resize', syncStaticHeaderMetrics);
    }
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        if (entry.target === menuHostRef.current && w > 0) {
          setHeaderWidth(w);
        } else if (entry.target === menuSlotRef.current && w > 0) {
          setMenuSlotWidth(w);
        } else if (entry.target === leftFixedRef.current) {
          setLeftFixedWidth(Math.ceil(entry.contentRect.width));
        } else if (entry.target === rightFixedRef.current) {
          setRightFixedWidth(Math.ceil(entry.contentRect.width));
        } else if (entry.target === cosmosLeftFixedRef.current) {
          setCosmosLeftFixedWidth(Math.ceil(entry.contentRect.width));
        } else if (entry.target === cosmosRightFixedRef.current) {
          setCosmosRightFixedWidth(Math.ceil(entry.contentRect.width));
        } else if (entry.target === cosmosScenarioSlotRef.current && w > 0) {
          setCosmosScenarioWidth(w);
        }
      }
    });
    if (menuHostRef.current) ro.observe(menuHostRef.current);
    if (menuSlotRef.current) ro.observe(menuSlotRef.current);
    if (leftFixedRef.current) ro.observe(leftFixedRef.current);
    if (rightFixedRef.current) ro.observe(rightFixedRef.current);
    if (cosmosLeftFixedRef.current) ro.observe(cosmosLeftFixedRef.current);
    if (cosmosRightFixedRef.current) ro.observe(cosmosRightFixedRef.current);
    if (cosmosScenarioSlotRef.current) ro.observe(cosmosScenarioSlotRef.current);
    return () => ro.disconnect();
  }, [
    displayMode,
    input.iconStyle,
    studioPrefs.customWorkspaces.length,
    studioPrefs.workspacePreset,
  ]);

  useEffect(() => {
    const measureItems = () => {
      if (menuMeasureRef.current) {
        const children = Array.from(menuMeasureRef.current.children) as HTMLElement[];
        if (children.length === MENU_DEFS.length) {
          const nextW = children.map((el) => Math.ceil(el.getBoundingClientRect().width) || 38);
          setMenuItemWidths(nextW);
        }
      }
      if (wsMeasureRef.current) {
        const children = Array.from(wsMeasureRef.current.children) as HTMLElement[];
        if (children.length > 0) {
          const nextW = children.map((el) => Math.ceil(el.getBoundingClientRect().width) || 56);
          setWsItemWidths(nextW);
        }
      }
    };
    measureItems();
    let cancelled = false;
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) measureItems();
      });
    }
    return () => {
      cancelled = true;
    };
  }, [studioPrefs.customWorkspaces.length, displayMode, input.iconStyle]);

  type WsEntry =
    | { kind: 'preset'; preset: StudioWorkspacePreset; key: string }
    | { kind: 'custom'; slot: StudioCustomWorkspaceSlot; key: string };

  const allWsEntries = useMemo<WsEntry[]>(
    () => [
      ...STUDIO_WORKSPACE_PRESETS.map((preset) => ({
        kind: 'preset' as const,
        preset,
        key: `preset:${preset.id}`,
      })),
      ...studioPrefs.customWorkspaces.map((slot) => ({
        kind: 'custom' as const,
        slot,
        key: `custom:${slot.id}`,
      })),
    ],
    [studioPrefs.customWorkspaces],
  );

  const activeWsIndex = useMemo(() => {
    if (studioPrefs.activeCustomSlotId) {
      return allWsEntries.findIndex(
        (e) => e.kind === 'custom' && e.slot.id === studioPrefs.activeCustomSlotId,
      );
    }
    return allWsEntries.findIndex(
      (e) => e.kind === 'preset' && e.preset.id === studioPrefs.workspacePreset,
    );
  }, [allWsEntries, studioPrefs.activeCustomSlotId, studioPrefs.workspacePreset]);

  const wsNormalizedWidths = useMemo(
    () => allWsEntries.map((_, i) => wsItemWidths[i] ?? (isIconOnly ? 22 : 48)),
    [allWsEntries, isIconOnly, wsItemWidths],
  );

  const menuNaturalTotalWidth = useMemo(
    () => menuItemWidths.reduce((sum, w, idx) => sum + w + (idx > 0 ? 1 : 0), 0),
    [menuItemWidths],
  );

  const isCosmosPreset = studioPrefs.workspacePreset === 'cosmos';
  const wsGapPx = isCosmosPreset ? 2 : 1;

  const wsNaturalTotalWidth = useMemo(
    () => wsNormalizedWidths.reduce((sum, w, idx) => sum + w + (idx > 0 ? wsGapPx : 0), 0),
    [wsGapPx, wsNormalizedWidths],
  );

  const wsSaveBtnWidth = isCosmosPreset ? 6 : (displayMode === 'text_only' ? 24 : 22) + 1;

  const wsMaxBudgetPx = useMemo(
    () =>
      computeWorkspaceSwitcherBudgetPx({
        headerWidth,
        leftFixedWidth: isCosmosPreset ? cosmosLeftFixedWidth : leftFixedWidth,
        rightFixedWidth: isCosmosPreset
          ? cosmosRightFixedWidth
          : headerWidth >= 768
            ? rightFixedWidth
            : 0,
        menuNaturalWidth: menuNaturalTotalWidth,
        workspaceNaturalWidth: wsNaturalTotalWidth,
        saveBtnWidth: wsSaveBtnWidth,
        isCosmos: isCosmosPreset,
        cosmosScenariosNaturalWidth: 310,
      }),
    [
      cosmosLeftFixedWidth,
      cosmosRightFixedWidth,
      headerWidth,
      isCosmosPreset,
      leftFixedWidth,
      menuNaturalTotalWidth,
      rightFixedWidth,
      wsNaturalTotalWidth,
      wsSaveBtnWidth,
    ],
  );

  const wsSplit = useMemo(
    () =>
      partitionOverflowWithActive(
        allWsEntries,
        wsNormalizedWidths,
        Math.max(76, wsMaxBudgetPx - wsSaveBtnWidth),
        34,
        activeWsIndex,
        wsGapPx,
      ),
    [activeWsIndex, allWsEntries, wsGapPx, wsMaxBudgetPx, wsNormalizedWidths, wsSaveBtnWidth],
  );

  useEffect(() => {
    if (wsSplit.overflow.length === 0 && wsOverflowOpen) {
      setWsOverflowOpen(false);
    }
    if (headerWidth >= 768 && mobileModeOpen) {
      setMobileModeOpen(false);
    }
  }, [headerWidth, mobileModeOpen, wsOverflowOpen, wsSplit.overflow.length]);

  const menuOverflowBtnWidth = isIconOnly ? 28 : displayMode === 'text_only' ? 38 : 46;
  const visibleMenuCount = useMemo(
    () => computeOverflowSplitIndex(menuItemWidths, menuSlotWidth, menuOverflowBtnWidth, 2),
    [menuItemWidths, menuOverflowBtnWidth, menuSlotWidth],
  );
  const visibleMenus = useMemo(() => MENU_DEFS.slice(0, visibleMenuCount), [visibleMenuCount]);
  const overflowMenus = useMemo(() => MENU_DEFS.slice(visibleMenuCount), [visibleMenuCount]);

  if (studioPrefs.workspacePreset === 'cosmos') {
    const timeScale = config.gravityTimeScale ?? 1.0;
    const substeps = config.gravitySubsteps ?? 2;
    const lockedId = config.lockedFrameBodyId ?? null;
    const isCorot = config.frameLockCorotating ?? false;
    const gravitySnap = input.gravitySnapshot ?? telemetry.gravitySandbox;
    const bodies = gravitySnap?.bodies ?? [];
    const latestHist = gravitySnap?.history?.[gravitySnap.history.length - 1];
    const latestDrift = latestHist?.energyDriftRel ?? 0;
    const driftPct = (latestDrift * 100).toFixed(3);
    const metSec = latestHist?.simTimeSec ?? telemetry.simTimeSec;

    const COSMOS_SCENARIOS = [
      { id: 'solar_system', label: '经典恒星系' },
      { id: 'binary_stars', label: '双星共振' },
      { id: 'ringed_giant_showcase', label: '带环巨星' },
      { id: 'protoplanetary_disk', label: '星云盘' },
      { id: 'black_hole_accretion', label: '黑洞吸积' },
      { id: 'planetary_collision', label: '行星巨撞' },
      { id: 'stellar_endgame', label: '恒星演灭' },
      { id: 'roche_ring', label: '洛希撕裂' },
    ] as const;
    const visibleScenarioCount = computeOverflowSplitIndex(
      [68, 56, 56, 48, 56, 56, 56, 56],
      cosmosScenarioWidth,
      58,
      4,
    );
    const visibleScenarios = COSMOS_SCENARIOS.slice(0, visibleScenarioCount);
    const overflowScenarios = COSMOS_SCENARIOS.slice(visibleScenarioCount);

    const describeFrameLock = (bid: string | null) => {
      if (!bid) return '已恢复至 TerraSphere 原点';
      if (bid === 'barycenter') return '已锁定至双星公共质心参考系';
      if (bid.startsWith('lagrange:')) return `已锁定至 ${bid.slice('lagrange:'.length)} 平动点参考系`;
      const found = bodies.find((b) => b.id === bid);
      return found ? `已锁定至 ${found.name} 坐标系` : '已锁定至所选星体坐标系';
    };

    return (
      <div
        ref={menuHostRef}
        data-testid="cosmos-command-deck-chrome"
        className="shrink-0 flex flex-col z-40"
      >
        {/* Top Observatory Command Header */}
        <header
          data-testid="cosmos-command-header"
          className="shrink-0 h-9 border-b border-[#1E293B] bg-[#07090E] px-2.5 flex items-center justify-between gap-2 z-40 select-none relative"
        >
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <div ref={cosmosLeftFixedRef} className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1.5 px-2 py-0.5 border border-[#06B6D4]/70 bg-[#0B0E17] text-cyan-200 shrink-0">
                <Orbit className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
                <span className="font-mono text-[10.5px] font-bold tracking-wider whitespace-nowrap">
                  宇宙深空测控中心
                </span>
              </div>

              {/* Mission Elapsed Time & Symplectic Conservation Readout */}
              <div className="hidden xl:flex items-center gap-2 px-2 py-0.5 border border-[#1E293B] bg-[#0B0E17] font-mono tabular-nums text-[10px] shrink-0">
                <span className="text-slate-400">
                  MET <strong className="text-cyan-200">{metSec.toFixed(1)}s</strong>
                </span>
                <span className="text-[#1E293B]">|</span>
                <span className="text-slate-400">
                  ΔE/E₀{' '}
                  <strong
                    className={
                      Math.abs(latestDrift) > 0.02
                        ? 'text-[#F43F5E]'
                        : 'text-[#10B981]'
                    }
                  >
                    {driftPct}%
                  </strong>
                </span>
                <span className="text-[#1E293B]">|</span>
                <span className="text-amber-300">Verlet {substeps}×</span>
              </div>
            </div>

            {/* Quick Scenario Launchers with Overflow Collapse */}
            <div
              ref={cosmosScenarioSlotRef}
              className="flex-1 min-w-0 flex items-center gap-1 relative"
            >
              {visibleScenarios.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  tabIndex={-1}
                  onClick={() => {
                    input.onLoadGravityScenario?.(sc.id);
                    input.onNotify(`已载入宇宙预设：${sc.label}`);
                  }}
                  className="h-6 px-2 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] text-[10px] text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {sc.label}
                </button>
              ))}
              {overflowScenarios.length > 0 && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="cosmos-scenario-overflow-btn"
                    title="显示被折叠的宇宙预设场景"
                    onClick={() => {
                      setCosmosScenarioOverflowOpen((v) => !v);
                      setWsOverflowOpen(false);
                    }}
                    className={`h-6 px-1.5 border text-[10px] flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                      cosmosScenarioOverflowOpen
                        ? 'border-[#06B6D4] bg-cyan-950/70 text-cyan-100'
                        : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#06B6D4]'
                    }`}
                  >
                    <span>预设+{overflowScenarios.length}</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>
                  {cosmosScenarioOverflowOpen && (
                    <div
                      data-testid="cosmos-scenario-overflow-popover"
                      data-ui-viewport-shield="true"
                      className="absolute left-0 top-7 w-40 border border-[#1E293B] bg-[#07090E] shadow-2xl p-1 z-50 space-y-0.5"
                    >
                      {overflowScenarios.map((sc) => (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            input.onLoadGravityScenario?.(sc.id);
                            input.onNotify(`已载入宇宙预设：${sc.label}`);
                            setCosmosScenarioOverflowOpen(false);
                          }}
                          className="w-full h-6 px-2 text-left text-[10px] text-slate-200 hover:bg-cyan-950/60 hover:text-white flex items-center justify-between cursor-pointer"
                        >
                          <span>{sc.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right: Coordinate Frame Lock Selector, Legacy Settings Drawer Toggle & Workspace Switcher */}
          <div className="flex items-center gap-1.5 shrink-0">
            <div ref={cosmosRightFixedRef} className="flex items-center gap-1.5 shrink-0">
            {/* Coordinate Frame Lock Selector */}
            <div className="flex items-center gap-1 px-1.5 py-0.5 border border-[#F59E0B]/60 bg-[#0B0E17] text-[10px]">
              <Compass className="w-3 h-3 text-[#F59E0B] shrink-0" />
              <span className="text-amber-200 hidden sm:inline whitespace-nowrap">参考系:</span>
              <select
                aria-label="工作区坐标系锁定"
                value={lockedId ?? ''}
                onChange={(e) => {
                  const bid = e.target.value === '' ? null : e.target.value;
                  input.onLockGravityFrame?.(bid, isCorot);
                  input.onNotify(describeFrameLock(bid));
                }}
                className="bg-[#07090E] border border-[#1E293B] px-1 h-5 text-[10px] text-amber-100 font-mono tabular-nums focus:outline-none focus:border-[#F59E0B] max-w-[138px]"
              >
                <option value="">TerraSphere [原点]</option>
                <option value="barycenter">双星公共质心 [CM]</option>
                <option value="lagrange:L1">L1 共线平动点</option>
                <option value="lagrange:L2">L2 外侧平动点</option>
                <option value="lagrange:L3">L3 对跖平动点</option>
                <option value="lagrange:L4">L4 前导特洛伊</option>
                <option value="lagrange:L5">L5 尾随特洛伊</option>
                {bodies.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              {lockedId && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      input.onLockGravityFrame?.(lockedId, !isCorot);
                      input.onNotify(!isCorot ? '已切换至共转同步参考系' : '已切换至平动惯性参考系');
                    }}
                    className={`h-5 px-1 border text-[9.5px] font-mono tabular-nums cursor-pointer whitespace-nowrap ${
                      isCorot
                        ? 'border-[#F59E0B] bg-amber-950/75 text-amber-100 font-semibold'
                        : 'border-[#1E293B] bg-[#07090E] text-cyan-200'
                    }`}
                  >
                    {isCorot ? '共转' : '平动'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      input.onLockGravityFrame?.(null, false);
                      input.onNotify('已解除坐标系锁定，恢复至 TerraSphere 原点');
                    }}
                    className="h-5 px-1.5 border border-[#F43F5E]/60 bg-[#07090E] text-rose-300 hover:border-[#F43F5E] cursor-pointer text-[9.5px] whitespace-nowrap"
                  >
                    解锁
                  </button>
                </>
              )}
            </div>

            {input.onToggleScienceTimeline && (() => {
              const sci = input.telemetry.systemScience;
              const statusColor =
                sci?.overallStatus === 'violated'
                  ? 'bg-[#F43F5E]'
                  : sci?.overallStatus === 'warning'
                    ? 'bg-[#F59E0B]'
                    : sci?.overallStatus === 'open_boundary'
                      ? 'bg-[#38BDF8]'
                      : 'bg-[#10B981]';
              return (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="cosmos-science-timeline-btn"
                  aria-pressed={Boolean(input.scienceTimelineOpen)}
                  aria-label="科学时间轴"
                  title="打开/收起多轨科学时间轴（熵增 · 因果链 · 守恒账本 · 事件表）"
                  onClick={() => input.onToggleScienceTimeline?.()}
                  className={`h-6 border text-[10px] font-mono tabular-nums flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                    isIconOnly ? 'w-6 px-0' : 'px-2'
                  } ${
                    input.scienceTimelineOpen
                      ? 'border-[#06B6D4] bg-cyan-950/75 text-cyan-100 font-semibold'
                      : 'border-[#1E293B] bg-[#0B0E17] text-slate-200 hover:border-[#06B6D4]'
                  }`}
                >
                  {showBtnIcon && <Activity className="w-3 h-3 text-[#06B6D4] shrink-0" />}
                  {showBtnText && (
                    <span className="inline-flex items-center gap-1">
                      <span className={`w-1.5 h-1.5 rounded-full ${statusColor}`} aria-hidden="true" />
                      <span>时间轴</span>
                      {sci && sci.eventCount > 0 && (
                        <span className="text-slate-400">{sci.eventCount}</span>
                      )}
                    </span>
                  )}
                </button>
              );
            })()}

            {/* Zero-Loss Legacy Workshop & System Settings Drawer Toggle */}
            <button
              type="button"
              tabIndex={-1}
              data-testid="cosmos-legacy-settings-btn"
              aria-label={ctrl.cosmosLegacySettingsDrawerOpen ? '收起原工坊设置' : '原工坊与系统设置'}
              title="折叠/展开原融合工坊与多语言/外设键位/渲染系统全部设置抽屉"
              onClick={() => {
                const nextOpen = !ctrl.cosmosLegacySettingsDrawerOpen;
                ctrl.setCosmosLegacySettingsDrawerOpen(nextOpen);
                if (nextOpen) {
                  if (studioPrefs.propertyTab === 'gravity') {
                    selectPropertyTab('system');
                  } else {
                    selectPropertyTab(studioPrefs.propertyTab);
                  }
                } else {
                  selectPropertyTab('gravity');
                }
              }}
              className={`h-6 border text-[10px] font-mono flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-2'
              } ${
                ctrl.cosmosLegacySettingsDrawerOpen
                  ? 'border-[#06B6D4] bg-cyan-950/75 text-cyan-100 font-semibold'
                  : 'border-[#1E293B] bg-[#0B0E17] text-slate-200 hover:border-[#06B6D4]'
              }`}
            >
              {showBtnIcon && <SlidersHorizontal className="w-3 h-3 text-[#06B6D4] shrink-0" />}
              {showBtnText && (
                <span className={displayMode === 'text_only' ? 'inline' : 'hidden lg:inline'}>
                  {ctrl.cosmosLegacySettingsDrawerOpen ? '收起原工坊设置' : '原工坊与系统设置'}
                </span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="cosmos-top-director-btn"
              aria-label="导演模式"
              title="打开多轨视频导演工作室 [F9]"
              onClick={onToggleDirector}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'sim']))}
              className={`h-6 border border-pink-500/50 bg-[#0B0E17] hover:border-pink-400 hover:bg-pink-950/50 text-[10px] font-mono text-pink-100 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-2'
              }`}
            >
              {showBtnIcon && (
                <FullArtUiIcon
                  id="ui_director_clap"
                  fallback={<Clapperboard className="w-3 h-3 text-pink-300 shrink-0" />}
                  className={isIconOnly ? 'w-full h-full' : 'w-4 h-4 shrink-0'}
                />
              )}
              {showBtnText && <span>导演</span>}
            </button>

            {input.onChangeButtonDisplayMode && (
              <ButtonDisplayModeControl
                mode={displayMode}
                onChangeMode={input.onChangeButtonDisplayMode}
                iconStyle={input.iconStyle}
                onChangeIconStyle={input.onChangeIconStyle}
                testIdPrefix="cosmos-button-display"
                compact
                cosmosTheme
                className="hidden md:inline-flex"
              />
            )}
            </div>

            {/* Workspace Presets Switcher with Responsive Overflow Collapse */}
            <div
              ref={wsSlotRef}
              style={{ maxWidth: `${wsMaxBudgetPx}px` }}
              className="flex items-center gap-0.5 bg-[#0B0E17] border border-[#1E293B] p-0.5 relative shrink-0"
            >
              {wsSplit.visible.map((entry) => {
                if (entry.kind === 'custom') {
                  const active = studioPrefs.activeCustomSlotId === entry.slot.id;
                  return (
                    <button
                      key={entry.key}
                      type="button"
                      tabIndex={-1}
                      aria-label={entry.slot.name}
                      title={entry.slot.name}
                      onClick={() => applyCustomWorkspaceSlot(entry.slot)}
                      className={`h-5 px-1.5 text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#06B6D4] text-[#030509] font-bold'
                          : 'text-slate-400 hover:text-white border border-transparent'
                      }`}
                    >
                      {showBtnIcon && <LayoutGrid className="w-3 h-3 shrink-0" />}
                      {showBtnText && <span>{entry.slot.name}</span>}
                    </button>
                  );
                }
                const preset = entry.preset;
                const active = !studioPrefs.activeCustomSlotId && studioPrefs.workspacePreset === preset.id;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    tabIndex={-1}
                    aria-label={preset.label}
                    title={preset.desc}
                    onClick={() => applyWorkspacePreset(preset.id)}
                    className={`h-5 px-1.5 text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                      active
                        ? 'bg-[#06B6D4] text-[#030509] font-bold'
                        : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {showBtnIcon && WORKSPACE_ICON[preset.id]}
                    {showBtnText && <span>{preset.shortLabel}</span>}
                  </button>
                );
              })}

              {wsSplit.overflow.length > 0 && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="cosmos-workspace-overflow-btn"
                    title={`展开其余 ${wsSplit.overflow.length} 个被折叠的工作区`}
                    onClick={() => {
                      setWsOverflowOpen((v) => !v);
                      setMobileModeOpen(false);
                      setCosmosScenarioOverflowOpen(false);
                    }}
                    className={`h-5 px-1.5 text-[10px] font-mono flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                      wsOverflowOpen
                        ? 'bg-[#06B6D4] text-[#030509] font-bold'
                        : 'bg-[#07090E] border border-[#1E293B] text-cyan-200 hover:border-[#06B6D4]'
                    }`}
                  >
                    <span>+{wsSplit.overflow.length}</span>
                    {showBtnIcon && <ChevronDown className="w-3 h-3" />}
                  </button>
                  {wsOverflowOpen && (
                    <div
                      data-testid="cosmos-workspace-overflow-popover"
                      data-ui-viewport-shield="true"
                      className="absolute right-0 top-7 w-56 border border-[#1E293B] bg-[#07090E] shadow-2xl p-1.5 z-50 space-y-1"
                    >
                      <div className="px-1.5 py-0.5 text-[9.5px] text-slate-400 font-mono border-b border-[#1E293B]">
                        切换工作区模式
                      </div>
                      {wsSplit.overflow.map((entry) =>
                        entry.kind === 'preset' ? (
                          <button
                            key={entry.key}
                            type="button"
                            onClick={() => {
                              applyWorkspacePreset(entry.preset.id);
                              setWsOverflowOpen(false);
                            }}
                            className="w-full h-7 px-2 text-left text-[11px] text-slate-200 hover:bg-cyan-950/60 hover:text-white flex items-center gap-1.5 cursor-pointer"
                          >
                            {showBtnIcon && WORKSPACE_ICON[entry.preset.id]}
                            <span>{entry.preset.label}</span>
                          </button>
                        ) : (
                          <button
                            key={entry.key}
                            type="button"
                            onClick={() => {
                              applyCustomWorkspaceSlot(entry.slot);
                              setWsOverflowOpen(false);
                            }}
                            className="w-full h-7 px-2 text-left text-[11px] text-amber-200 hover:bg-amber-950/50 flex items-center gap-1.5 cursor-pointer"
                          >
                            {showBtnIcon && <LayoutGrid className="w-3.5 h-3.5 text-amber-400" />}
                            <span>{entry.slot.name}</span>
                          </button>
                        ),
                      )}
                      {headerWidth < 768 && input.onChangeButtonDisplayMode && (
                        <div className="pt-1 border-t border-[#1E293B] space-y-1">
                          <div className="px-1.5 text-[9.5px] text-slate-400 font-mono">
                            按钮显示模式
                          </div>
                          <ButtonDisplayModeControl
                            mode={displayMode}
                            onChangeMode={input.onChangeButtonDisplayMode}
                            iconStyle={input.iconStyle}
                            onChangeIconStyle={input.onChangeIconStyle}
                            testIdPrefix="cosmos-button-display-mobile"
                            compact
                            cosmosTheme
                            className="w-full justify-between"
                          />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {headerWidth < 768 && wsSplit.overflow.length === 0 && input.onChangeButtonDisplayMode && (
              <div className="relative shrink-0 md:hidden">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="cosmos-mobile-mode-btn"
                  aria-label="显示与图标模式"
                  title="显示与图标模式"
                  onClick={() => {
                    setMobileModeOpen((v) => !v);
                    setWsOverflowOpen(false);
                    setCosmosScenarioOverflowOpen(false);
                  }}
                  className={`h-6 w-6 border flex items-center justify-center cursor-pointer ${
                    mobileModeOpen
                      ? 'border-[#06B6D4] bg-cyan-950/70 text-cyan-100'
                      : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-[#06B6D4]'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3" />
                </button>
                {mobileModeOpen && (
                  <div
                    data-ui-viewport-shield="true"
                    className="absolute right-0 top-7 w-56 border border-[#1E293B] bg-[#07090E] shadow-2xl p-1.5 z-50 space-y-1"
                  >
                    <div className="px-1.5 text-[9.5px] text-slate-400 font-mono">
                      按钮显示模式
                    </div>
                    <ButtonDisplayModeControl
                      mode={displayMode}
                      onChangeMode={input.onChangeButtonDisplayMode}
                      iconStyle={input.iconStyle}
                      onChangeIconStyle={input.onChangeIconStyle}
                      testIdPrefix="cosmos-button-display-mobile"
                      compact
                      cosmosTheme
                      className="w-full justify-between"
                    />
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Cosmos Ribbon Toolbar */}
        <section
          data-testid="cosmos-command-ribbon"
          className="shrink-0 border-b border-[#1E293B] bg-[#0B0E17] px-2.5 py-1 flex items-center gap-3 overflow-x-auto no-scrollbar z-20 text-[10px] font-mono tabular-nums"
        >
          {/* Group 1: Galaxy Generator */}
          <div className="flex items-center gap-1.5 pr-2.5 border-r border-[#1E293B] shrink-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="cosmos-ribbon-galaxy-gen-btn"
              onClick={() => {
                input.onGenerateGravityGalaxy?.({ style: config.galaxyGenStyle ?? 'random' });
                input.onNotify('正在生成星际尺度多体引力星系...');
              }}
              className="h-6 px-2.5 border border-[#06B6D4]/80 bg-cyan-950/65 hover:bg-cyan-900/75 text-cyan-100 font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3 text-[#06B6D4]" />
              <span>一键生成多体星系</span>
            </button>
            <select
              aria-label="星系拓扑构型"
              value={config.galaxyGenStyle ?? 'random'}
              onChange={(e) => onUpdateConfig({ galaxyGenStyle: e.target.value as any })}
              className="h-6 px-1.5 border border-[#1E293B] bg-[#07090E] text-[10px] text-slate-200 focus:outline-none focus:border-[#06B6D4]"
            >
              <option value="random">随机混成星系</option>
              <option value="spiral">涡旋行星盘</option>
              <option value="binary_disks">双星吸积盘</option>
              <option value="ring_system">巨星多环系</option>
              <option value="chaos">高偏心混沌群</option>
            </select>
          </div>

          {/* Group 2: Time & Symplectic Flow */}
          <div className="flex items-center gap-1.5 pr-2.5 border-r border-[#1E293B] shrink-0">
            <span className="text-slate-400 whitespace-nowrap">
              倍率 <strong className="text-[#F59E0B]">{config.simPaused ? 'PAUSED' : `${timeScale.toFixed(2)}×`}</strong>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              className={`h-6 px-2 border flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                config.simPaused
                  ? 'border-[#F59E0B] bg-amber-950/70 text-amber-100'
                  : 'border-[#1E293B] bg-[#07090E] text-[#10B981] hover:border-[#10B981]'
              }`}
            >
              {config.simPaused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}
              <span>{config.simPaused ? '继续' : '暂停'}</span>
            </button>
            {[0.2, 1.0, 2.0, 5.0].map((ts) => (
              <button
                key={ts}
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateConfig({ gravityTimeScale: ts, simPaused: false })}
                className={`h-6 px-1.5 border cursor-pointer whitespace-nowrap ${
                  !config.simPaused && Math.abs(timeScale - ts) < 0.08
                    ? 'border-[#F59E0B] bg-amber-950/60 text-amber-100 font-semibold'
                    : 'border-[#1E293B] bg-[#07090E] text-slate-400 hover:text-white'
                }`}
              >
                {ts}×
              </button>
            ))}
          </div>

          {/* Group 3: 3D Spatial Overlay Toggles */}
          <div className="flex items-center gap-1 flex-1 min-w-0">
            <span className="text-slate-400 text-[9.5px] uppercase tracking-wider shrink-0">
              叠加矢量:
            </span>
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {[
                {
                  label: '三轴指示',
                  active: config.showFrameAxes ?? true,
                  onClick: () => onUpdateConfig({ showFrameAxes: !(config.showFrameAxes ?? true) }),
                },
                {
                  label: '开普勒轨道',
                  active: config.showKeplerOrbits ?? true,
                  onClick: () => onUpdateConfig({ showKeplerOrbits: !(config.showKeplerOrbits ?? true) }),
                },
                {
                  label: '实时尾迹',
                  active: config.showOrbitTrails ?? true,
                  onClick: () => onUpdateConfig({ showOrbitTrails: !(config.showOrbitTrails ?? true) }),
                },
                {
                  label: '引力等势线',
                  active: Boolean(config.showEquipotentials),
                  onClick: () => onUpdateConfig({ showEquipotentials: !config.showEquipotentials }),
                },
                {
                  label: '洛希双环',
                  active: config.showRocheRings ?? true,
                  onClick: () => onUpdateConfig({ showRocheRings: !(config.showRocheRings ?? true) }),
                },
                {
                  label: 'L1-L5 平衡点',
                  active: config.showLagrangePoints ?? true,
                  onClick: () => onUpdateConfig({ showLagrangePoints: !(config.showLagrangePoints ?? true) }),
                },
              ].map((ov) => (
                <button
                  key={ov.label}
                  type="button"
                  tabIndex={-1}
                  onClick={ov.onClick}
                  className={`h-6 px-2 border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                    ov.active
                      ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-100 font-medium'
                      : 'border-[#1E293B] bg-[#07090E] text-slate-400 hover:text-white'
                  }`}
                >
                  <Eye className="w-3 h-3 text-[#06B6D4] shrink-0" />
                  <span>{ov.label}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      </div>
    );
  }

  const menuDropdownLayout = studioPrefs.menuDropdownLayout ?? 'grid';

  const renderMenuDropdownItems = (menu: (typeof MENU_DEFS)[number], closeAfter = false) => {
    const isGrid = menuDropdownLayout === 'grid';
    const isIcons = menuDropdownLayout === 'icons';
    const totalCount = menu.groups.reduce((sum, g) => sum + g.commandIds.length, 0);
    const searchTrimmed = menuSearchQuery.trim().toLowerCase();

    // Collect all commands in this menu
    const allMenuCommands = menu.groups.flatMap((g) =>
      g.commandIds
        .map((id) => getStudioCommandMeta(id, customToolNames))
        .filter((c): c is StudioCommandDescriptor => Boolean(c)),
    );

    const filteredCommands = searchTrimmed
      ? allMenuCommands.filter(
          (c) =>
            c.label.toLowerCase().includes(searchTrimmed) ||
            c.shortLabel.toLowerCase().includes(searchTrimmed) ||
            c.desc.toLowerCase().includes(searchTrimmed) ||
            (c.shortcut && c.shortcut.toLowerCase().includes(searchTrimmed)),
        )
      : null;

    return (
      <>
        {/* Sticky Header with Title, Command Count, Search Box & Layout Switcher */}
        <div
          data-testid="studio-menu-layout-header"
          className="sticky top-0 z-10 flex flex-wrap items-center justify-between gap-1 px-1.5 py-0.5 bg-[#080d18]/95 backdrop-blur border-b border-slate-800/90"
        >
          <div className="flex items-center gap-1 shrink-0">
            <span className="text-[10.5px] font-semibold text-slate-100 leading-none">
              {menu.label}
            </span>
            <span className="font-mono-tabular text-[8.5px] text-slate-500 leading-none">
              {filteredCommands ? `${filteredCommands.length}/${totalCount}` : `${totalCount}`} 项
            </span>
          </div>

          {/* Real-time capsule search filter input */}
          <div className="relative flex-1 max-w-[200px] min-w-[100px]">
            <Search className="absolute left-1.5 top-1/2 -translate-y-1/2 w-2.5 h-2.5 text-sky-300 pointer-events-none" />
            <input
              type="text"
              value={menuSearchQuery}
              onChange={(e) => setMenuSearchQuery(e.target.value)}
              placeholder={`搜索 ${menu.label}...`}
              className="w-full h-5 pl-5 pr-4.5 rounded-full bg-[#112744] border border-sky-400/65 hover:border-cyan-200 hover:bg-[#17355c] text-[9.5px] text-white placeholder-sky-200/65 focus:outline-none focus:border-cyan-200 focus:shadow-[0_0_0_2px_rgba(34,211,238,0.28)] transition-all duration-150"
            />
            {menuSearchQuery && (
              <button
                type="button"
                data-btn-raw="true"
                onClick={() => setMenuSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-sky-200 hover:text-white cursor-pointer"
                title="清除搜索"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
          </div>

          {/* Layout Mode Toggle: Rich Violet Connected 3-segment Capsule */}
          <div
            data-testid="studio-menu-layout-toggle"
            className="flex items-center gap-0 bg-[#2f1a57] border border-violet-400/75 hover:border-violet-200 hover:bg-[#412578] hover:shadow-[0_0_14px_rgba(167,139,250,0.45)] hover:-translate-y-[0.5px] rounded-full overflow-hidden divide-x divide-violet-400/35 p-0 shrink-0 transition-all duration-150"
          >
            <button
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              data-testid="studio-menu-layout-list"
              aria-pressed={!isGrid && !isIcons}
              title="切换为列表排列模式"
              onClick={(e) => {
                e.stopPropagation();
                setStudioPrefs((prev) => ({ ...prev, menuDropdownLayout: 'list' }));
              }}
              className={`h-5 px-1.5 text-[9.5px] leading-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                !isGrid && !isIcons
                  ? 'bg-violet-500 text-white font-semibold'
                  : 'bg-transparent text-violet-100 hover:text-white hover:bg-violet-400/35'
              }`}
            >
              <List className="w-2.5 h-2.5 shrink-0" />
              <span>列表</span>
            </button>
            <button
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              data-testid="studio-menu-layout-grid"
              aria-pressed={isGrid}
              title="切换为 Office 功能区网状排列模式 (顶部大图标+右侧微型按钮)"
              onClick={(e) => {
                e.stopPropagation();
                setStudioPrefs((prev) => ({ ...prev, menuDropdownLayout: 'grid' }));
              }}
              className={`h-5 px-1.5 text-[9.5px] leading-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                isGrid
                  ? 'bg-violet-500 text-white font-semibold'
                  : 'bg-transparent text-violet-100 hover:text-white hover:bg-violet-400/35'
              }`}
            >
              <LayoutGrid className="w-2.5 h-2.5 shrink-0" />
              <span>功能区</span>
            </button>
            <button
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              data-testid="studio-menu-layout-icons"
              aria-pressed={isIcons}
              title="切换为无字图标密集排列模式 (纯图标，悬停查看名称，右键收藏)"
              onClick={(e) => {
                e.stopPropagation();
                setStudioPrefs((prev) => ({ ...prev, menuDropdownLayout: 'icons' }));
              }}
              className={`h-5 px-1.5 text-[9.5px] leading-none flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                isIcons
                  ? 'bg-violet-500 text-white font-semibold'
                  : 'bg-transparent text-violet-100 hover:text-white hover:bg-violet-400/35'
              }`}
            >
              <Grid className="w-2.5 h-2.5 shrink-0" />
              <span>无字</span>
            </button>
          </div>
        </div>

        {/* Group Quick-Jump Navigation Tabs: Rich Cyan Connected Wide Capsule Strip */}
        {!filteredCommands && !isIcons && menu.groups.length > 1 && (
          <div className="px-1 py-0.5 bg-[#070c16] border-b border-slate-800/80 overflow-x-auto">
            <div className="inline-flex items-center gap-0 rounded-full border border-cyan-400/75 hover:border-cyan-200 hover:bg-[#134e69] hover:shadow-[0_0_14px_rgba(34,211,238,0.4)] bg-[#0e394d] overflow-hidden divide-x divide-cyan-400/30 text-[9px] transition-all duration-150">
              <span className="text-cyan-200 font-medium shrink-0 px-1.5 leading-4.5 whitespace-nowrap">
                直达
              </span>
              {menu.groups.map((grp, gIdx) => (
                <button
                  key={grp.title}
                  type="button"
                  data-btn-raw="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    document
                      .getElementById(`studio-ribbon-group-${menu.id}-${gIdx}`)
                      ?.scrollIntoView({
                        behavior: 'smooth',
                        inline: 'start',
                        block: 'nearest',
                      });
                  }}
                  className="px-1.5 py-0 leading-4.5 bg-transparent hover:bg-cyan-400/35 text-cyan-50 hover:text-white shrink-0 cursor-pointer whitespace-nowrap transition-colors text-[9px]"
                >
                  {grp.title}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Dropdown Body: Search Results or Category Partitioned Office Ribbon / Dense Icons / List */}
        {filteredCommands ? (
          <div className="max-h-[66vh] overflow-y-auto p-0">
            {filteredCommands.length === 0 ? (
              <div className="py-3 text-center text-slate-500 text-[10px]">
                未匹配到包含「{menuSearchQuery}」的功能命令
              </div>
            ) : isIcons ? (
              <div
                data-menu-layout={menuDropdownLayout}
                className="flex flex-wrap items-start content-start gap-0 p-0 bg-[#070b15]"
              >
                {filteredCommands.map((cmd) => {
                  const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
                  return (
                    <button
                      key={cmd.id}
                      type="button"
                      data-btn-raw="true"
                      data-testid={`studio-menu-item-${cmd.id}`}
                      aria-label={cmd.label}
                      title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}\n${cmd.desc}\n（右键${isFav ? '取消收藏' : '收藏到快速操作 [Q]'}）`}
                      onClick={() => {
                        executeCommand(cmd.id);
                        if (closeAfter) setMenuOverflowOpen(false);
                      }}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setStudioPrefs((prev) => ({
                          ...prev,
                          quickFavoriteIds: toggleQuickFavoriteId(
                            prev.quickFavoriteIds,
                            cmd.id,
                          ),
                        }));
                      }}
                      className="relative w-6 h-6 rounded-none border-b border-r border-slate-700/80 bg-[#0d1526] hover:bg-cyan-600/60 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                      style={{ color: cmd.accentHex }}
                    >
                      <StudioMenuIcon cmdId={cmd.id} className="w-3.5 h-3.5" />
                      {isFav && (
                        <span className="absolute top-0 right-0 w-1.5 h-1.5 bg-amber-400 pointer-events-none" />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="p-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1">
                {filteredCommands.map((cmd) => {
                  const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
                  return (
                    <div
                      key={cmd.id}
                      className="group relative h-5.5 rounded-full border border-cyan-400/60 bg-[#123347] hover:bg-[#1b4f6e] hover:border-cyan-200 hover:shadow-[0_2px_10px_rgba(34,211,238,0.38)] hover:-translate-y-[0.5px] transition-all duration-150 flex items-center justify-between px-1.5"
                    >
                      <button
                        type="button"
                        data-btn-raw="true"
                        data-testid={`studio-menu-item-${cmd.id}`}
                        title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}\n${cmd.desc}`}
                        onClick={() => {
                          executeCommand(cmd.id);
                          if (closeAfter) setMenuOverflowOpen(false);
                        }}
                        className="flex-1 min-w-0 flex items-center justify-between gap-1 text-left cursor-pointer mr-1 bg-transparent"
                      >
                        <span className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="w-3.5 h-3.5 rounded-sm bg-[#081724] flex items-center justify-center shrink-0"
                            style={{ color: cmd.accentHex }}
                          >
                            <StudioMenuIcon cmdId={cmd.id} className="w-2.5 h-2.5" />
                          </span>
                          <span className="text-[9.5px] leading-none text-cyan-50 truncate group-hover:text-white">
                            {cmd.label}
                          </span>
                        </span>
                        {cmd.shortcut && (
                          <span className="font-mono-tabular text-[8px] leading-none text-cyan-200/80 shrink-0">
                            {cmd.shortcut}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        data-btn-raw="true"
                        title={
                          isFav
                            ? '从快速操作菜单 [Q] 中移除'
                            : '收藏到快速操作菜单 [Q]'
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          setStudioPrefs((prev) => ({
                            ...prev,
                            quickFavoriteIds: toggleQuickFavoriteId(
                              prev.quickFavoriteIds,
                              cmd.id,
                            ),
                          }));
                        }}
                        className={`w-3.5 h-3.5 rounded-full flex items-center justify-center cursor-pointer transition-opacity shrink-0 bg-transparent ${
                          isFav
                            ? 'text-amber-300 opacity-100'
                            : 'text-cyan-200/50 hover:text-amber-300 opacity-0 group-hover:opacity-100 focus:opacity-100'
                        }`}
                      >
                        <Star className={`w-2.5 h-2.5 ${isFav ? 'fill-amber-300' : ''}`} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div
            data-menu-layout={menuDropdownLayout}
            className={
              isIcons
                ? 'flex flex-wrap items-stretch content-start gap-0 p-0 max-h-[66vh] overflow-y-auto bg-[#070b15]'
                : isGrid
                  ? 'flex items-stretch gap-1.5 overflow-x-auto p-1.5 max-w-full bg-[#060a14]'
                  : 'max-h-[66vh] overflow-y-auto p-1.5 space-y-1.5 bg-[#060a14]'
            }
          >
            {menu.groups.map((grp, gIdx) => {
              if (isIcons) {
                return (
                  <div
                    key={grp.title}
                    id={`studio-ribbon-group-${menu.id}-${gIdx}`}
                    data-testid={`studio-ribbon-group-${gIdx}`}
                    title={grp.title}
                    className={`inline-flex flex-wrap items-center gap-0 p-0 border-r border-slate-600/80 last:border-r-0 ${
                      gIdx % 2 === 0 ? 'bg-[#0a0f1d]' : 'bg-[#0d1425]'
                    }`}
                  >
                    {grp.commandIds.map((cmdId) => {
                      const cmd = getStudioCommandMeta(cmdId, customToolNames);
                      if (!cmd) return null;
                      const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
                      return (
                        <button
                          key={cmd.id}
                          type="button"
                          data-btn-raw="true"
                          data-testid={`studio-menu-item-${cmd.id}`}
                          aria-label={cmd.label}
                          title={`${grp.title} · ${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}\n${cmd.desc}\n（右键${isFav ? '取消收藏' : '收藏到快速操作 [Q]'}）`}
                          onClick={() => {
                            executeCommand(cmd.id);
                            if (closeAfter) setMenuOverflowOpen(false);
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setStudioPrefs((prev) => ({
                              ...prev,
                              quickFavoriteIds: toggleQuickFavoriteId(
                                prev.quickFavoriteIds,
                                cmd.id,
                              ),
                            }));
                          }}
                          className="relative w-6 h-6 rounded-none border-b border-r border-slate-700/70 bg-transparent hover:bg-cyan-500/50 flex items-center justify-center cursor-pointer transition-colors shrink-0"
                          style={{ color: cmd.accentHex }}
                        >
                          <StudioMenuIcon cmdId={cmd.id} className="w-3.5 h-3.5" />
                          {isFav && (
                            <span className="absolute top-0 right-0 w-1.5 h-1.5 bg-amber-400 pointer-events-none" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              }
              if (isGrid) {
                const { primaryCmds, stackedColumns } = partitionRibbonCommandGroup(
                  grp.commandIds,
                  3,
                );
                const groupTone =
                  gIdx % 3 === 0
                    ? {
                        shell:
                          'border-sky-400/65 bg-[#102b4f] hover:border-sky-200 hover:shadow-[0_4px_18px_rgba(56,189,248,0.38)]',
                        divider: 'divide-sky-400/30',
                        hero: 'bg-[#143766] hover:bg-sky-400/35',
                        rowHover: 'hover:bg-sky-400/30',
                        footer: 'border-sky-400/35 bg-[#0b1f38] text-sky-100',
                      }
                    : gIdx % 3 === 1
                      ? {
                          shell:
                            'border-emerald-400/65 bg-[#0d3b35] hover:border-emerald-200 hover:shadow-[0_4px_18px_rgba(52,211,153,0.38)]',
                          divider: 'divide-emerald-400/30',
                          hero: 'bg-[#114d46] hover:bg-emerald-400/35',
                          rowHover: 'hover:bg-emerald-400/30',
                          footer: 'border-emerald-400/35 bg-[#092925] text-emerald-100',
                        }
                      : {
                          shell:
                            'border-violet-400/65 bg-[#2a1c54] hover:border-violet-200 hover:shadow-[0_4px_18px_rgba(167,139,250,0.38)]',
                          divider: 'divide-violet-400/30',
                          hero: 'bg-[#36246b] hover:bg-violet-400/35',
                          rowHover: 'hover:bg-violet-400/30',
                          footer: 'border-violet-400/35 bg-[#1c1338] text-violet-100',
                        };
                return (
                  <div
                    key={grp.title}
                    id={`studio-ribbon-group-${menu.id}-${gIdx}`}
                    data-testid={`studio-ribbon-group-${gIdx}`}
                    className={`flex flex-col justify-between shrink-0 p-0 rounded-xl border overflow-hidden min-w-max hover:-translate-y-[1px] hover:scale-[1.01] transition-all duration-150 ${groupTone.shell}`}
                  >
                    {/* Upper Command Area: Connected Capsule Hero Buttons + Stacked 3-Row Columns */}
                    <div className={`flex items-stretch gap-0 min-h-[54px] divide-x ${groupTone.divider}`}>
                      {/* Primary Large Hero Buttons */}
                      {primaryCmds.map((cmdId) => {
                        const cmd = getStudioCommandMeta(cmdId, customToolNames);
                        if (!cmd) return null;
                        const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
                        return (
                          <div
                            key={cmd.id}
                            className={`group relative w-14 h-[54px] transition-colors shrink-0 ${groupTone.hero}`}
                          >
                            <button
                              type="button"
                              data-btn-raw="true"
                              data-testid={`studio-menu-item-${cmd.id}`}
                              title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}\n${cmd.desc}`}
                              onClick={() => {
                                executeCommand(cmd.id);
                                if (closeAfter) setMenuOverflowOpen(false);
                              }}
                              className="w-full h-full px-1 py-0.5 flex flex-col items-center justify-center gap-0.5 text-center cursor-pointer bg-transparent"
                            >
                              <span
                                className="w-5 h-5 rounded-sm bg-[#060c18]/75 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform"
                                style={{ color: cmd.accentHex }}
                              >
                                <StudioMenuIcon cmdId={cmd.id} className="w-3.5 h-3.5" />
                              </span>
                              <span className="text-[8.5px] leading-none text-white font-medium line-clamp-2 w-full">
                                {cmd.shortLabel}
                              </span>
                              {cmd.shortcut && (
                                <span className="font-mono-tabular text-[7px] leading-none text-white/75 bg-black/35 px-1 py-0 rounded-sm">
                                  {cmd.shortcut}
                                </span>
                              )}
                            </button>
                            <button
                              type="button"
                              data-btn-raw="true"
                              title={
                                isFav
                                  ? '从快速操作菜单 [Q] 中移除'
                                  : '收藏到快速操作菜单 [Q]'
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                setStudioPrefs((prev) => ({
                                  ...prev,
                                  quickFavoriteIds: toggleQuickFavoriteId(
                                    prev.quickFavoriteIds,
                                    cmd.id,
                                  ),
                                }));
                              }}
                              className={`absolute top-0.5 right-0.5 w-3.5 h-3.5 rounded-full flex items-center justify-center cursor-pointer transition-opacity bg-transparent ${
                                isFav
                                  ? 'text-amber-300 opacity-100'
                                  : 'text-white/50 hover:text-amber-300 opacity-0 group-hover:opacity-100 focus:opacity-100'
                              }`}
                            >
                              <Star className={`w-2.5 h-2.5 ${isFav ? 'fill-amber-300' : ''}`} />
                            </button>
                          </div>
                        );
                      })}

                      {/* Stacked 3-Row Columns */}
                      {stackedColumns.map((col, colIdx) => (
                        <div
                          key={colIdx}
                          className={`flex flex-col justify-start gap-0 w-32 sm:w-36 shrink-0 divide-y ${groupTone.divider}`}
                        >
                          {col.map((cmdId) => {
                            const cmd = getStudioCommandMeta(cmdId, customToolNames);
                            if (!cmd) return null;
                            const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
                            return (
                              <div
                                key={cmd.id}
                                className={`group relative h-[18px] bg-transparent transition-colors flex items-center justify-between px-2 ${groupTone.rowHover}`}
                              >
                                <button
                                  type="button"
                                  data-btn-raw="true"
                                  data-testid={`studio-menu-item-${cmd.id}`}
                                  title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}\n${cmd.desc}`}
                                  onClick={() => {
                                    executeCommand(cmd.id);
                                    if (closeAfter) setMenuOverflowOpen(false);
                                  }}
                                  className="flex-1 min-w-0 flex items-center justify-between gap-1 text-left cursor-pointer mr-1 bg-transparent"
                                >
                                  <span className="flex items-center gap-1 min-w-0">
                                    <span
                                      className="w-3 h-3 rounded-sm bg-black/35 flex items-center justify-center shrink-0"
                                      style={{ color: cmd.accentHex }}
                                    >
                                      <StudioMenuIcon cmdId={cmd.id} className="w-2.5 h-2.5" />
                                    </span>
                                    <span className="text-[9px] leading-none text-slate-50 truncate group-hover:text-white">
                                      {cmd.shortLabel}
                                    </span>
                                  </span>
                                  {cmd.shortcut && (
                                    <span className="font-mono-tabular text-[7.5px] leading-none text-white/65 shrink-0">
                                      {cmd.shortcut}
                                    </span>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  data-btn-raw="true"
                                  title={
                                    isFav
                                      ? '从快速操作菜单 [Q] 中移除'
                                      : '收藏到快速操作菜单 [Q]'
                                  }
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setStudioPrefs((prev) => ({
                                      ...prev,
                                      quickFavoriteIds: toggleQuickFavoriteId(
                                        prev.quickFavoriteIds,
                                        cmd.id,
                                      ),
                                    }));
                                  }}
                                  className={`w-3.5 h-3.5 rounded-full flex items-center justify-center cursor-pointer transition-opacity shrink-0 bg-transparent ${
                                    isFav
                                      ? 'text-amber-300 opacity-100'
                                      : 'text-white/45 hover:text-amber-300 opacity-0 group-hover:opacity-100 focus:opacity-100'
                                  }`}
                                >
                                  <Star className={`w-2 h-2 ${isFav ? 'fill-amber-300' : ''}`} />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      ))}
                    </div>

                    {/* Centered Bottom Group Name - Canonical Office Ribbon Style */}
                    <div className={`mt-0 pt-0 border-t text-center text-[8.5px] leading-[16px] font-semibold tracking-wider ${groupTone.footer}`}>
                      {grp.title}
                    </div>
                  </div>
                );
              }

              // List layout mode: Distinct Tinted Connected Vertical Capsule Group Block
              const listTone =
                gIdx % 3 === 0
                  ? {
                      shell:
                        'border-sky-400/65 bg-[#102b4f] hover:border-sky-200 hover:shadow-[0_4px_16px_rgba(56,189,248,0.35)]',
                      header: 'bg-[#0b1f38] border-sky-400/35 text-sky-100',
                      divider: 'divide-sky-400/25',
                      rowHover: 'hover:bg-sky-400/30',
                    }
                  : gIdx % 3 === 1
                    ? {
                        shell:
                          'border-emerald-400/65 bg-[#0d3b35] hover:border-emerald-200 hover:shadow-[0_4px_16px_rgba(52,211,153,0.35)]',
                        header: 'bg-[#092925] border-emerald-400/35 text-emerald-100',
                        divider: 'divide-emerald-400/25',
                        rowHover: 'hover:bg-emerald-400/30',
                      }
                    : {
                        shell:
                          'border-violet-400/65 bg-[#2a1c54] hover:border-violet-200 hover:shadow-[0_4px_16px_rgba(167,139,250,0.35)]',
                        header: 'bg-[#1c1338] border-violet-400/35 text-violet-100',
                        divider: 'divide-violet-400/25',
                        rowHover: 'hover:bg-violet-400/30',
                      };
              return (
                <div
                  key={grp.title}
                  id={`studio-ribbon-group-${menu.id}-${gIdx}`}
                  className={`rounded-xl border overflow-hidden hover:-translate-y-[0.5px] transition-all duration-150 ${listTone.shell}`}
                >
                  <div className={`px-2 py-0 flex items-center justify-between text-[9px] leading-4.5 font-semibold border-b ${listTone.header}`}>
                    <span>{grp.title}</span>
                    <span className="font-mono-tabular text-[8px] opacity-80">
                      {grp.commandIds.length}
                    </span>
                  </div>
                  <div className={`divide-y ${listTone.divider}`}>
                    {grp.commandIds.map((cmdId) => {
                      const cmd = getStudioCommandMeta(cmdId, customToolNames);
                      if (!cmd) return null;
                      const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
                      return (
                        <div
                          key={cmd.id}
                          className={`flex items-center justify-between gap-0 px-1.5 transition-colors ${listTone.rowHover}`}
                        >
                          <button
                            type="button"
                            data-btn-raw="true"
                            data-testid={`studio-menu-item-${cmd.id}`}
                            title={cmd.desc}
                            onClick={() => {
                              executeCommand(cmd.id);
                              if (closeAfter) setMenuOverflowOpen(false);
                            }}
                            className="flex-1 min-w-0 px-1.5 py-1 text-left flex items-center justify-between gap-1.5 cursor-pointer bg-transparent"
                          >
                            <span className="flex items-center gap-1.5 min-w-0">
                              <span
                                className="w-3.5 h-3.5 rounded-sm bg-black/35 flex items-center justify-center shrink-0"
                                style={{ color: cmd.accentHex }}
                              >
                                <StudioMenuIcon cmdId={cmd.id} className="w-2.5 h-2.5" />
                              </span>
                              <span className="text-[10px] leading-tight text-white truncate">
                                {cmd.label}
                              </span>
                            </span>
                            {cmd.shortcut && (
                              <span className="font-mono-tabular text-[8.5px] leading-none text-white/70 shrink-0">
                                {cmd.shortcut}
                              </span>
                            )}
                          </button>
                          <button
                            type="button"
                            data-btn-raw="true"
                            title={
                              isFav
                                ? '从快速操作菜单 [Q] 中移除'
                                : '收藏到快速操作菜单 [Q]'
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              setStudioPrefs((prev) => ({
                                ...prev,
                                quickFavoriteIds: toggleQuickFavoriteId(
                                  prev.quickFavoriteIds,
                                  cmd.id,
                                ),
                              }));
                            }}
                            className={`w-4.5 h-4.5 rounded-full flex items-center justify-center cursor-pointer shrink-0 bg-transparent ${
                              isFav
                                ? 'text-amber-300'
                                : 'text-white/45 hover:text-amber-300'
                            }`}
                          >
                            <Star
                              className={`w-2.5 h-2.5 ${isFav ? 'fill-amber-300' : ''}`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <div className="border-t border-slate-800/90 p-1 flex items-center justify-between bg-[#080d18]">
          <button
            type="button"
            data-btn-raw="true"
            title="手动添加功能到快速操作"
            onClick={() => {
              setOpenMenu(null);
              setMenuOverflowOpen(false);
              setQuickManagerOpen(true);
            }}
            className="w-full h-5 px-2 rounded-full bg-[#4a2e0a] hover:bg-[#69410e] border border-amber-400/75 hover:border-amber-200 hover:shadow-[0_0_12px_rgba(251,191,36,0.42)] hover:-translate-y-[0.5px] text-[9.5px] leading-none font-medium text-amber-100 hover:text-white flex items-center justify-center gap-1 cursor-pointer transition-all duration-150"
          >
            <Plus className="w-3 h-3" />
            {!isIcons && <span>手动添加功能到快速操作</span>}
          </button>
        </div>
      </>
    );
  };

  const renderQatIcon = (cmdId: string) => {
    switch (cmdId) {
      case 'file:quick_save':
        return (
          <FullArtUiIcon
            id="ui_save_disk"
            fallback={<Save className="w-3.5 h-3.5 text-emerald-300" />}
            className="w-4 h-4"
          />
        );
      case 'edit:undo':
        return (
          <FullArtUiIcon
            id="ui_undo_arrow"
            fallback={<Undo2 className="w-3.5 h-3.5 text-sky-300" />}
            className="w-4 h-4"
          />
        );
      case 'edit:redo':
        return (
          <FullArtUiIcon
            id="ui_redo_arrow"
            fallback={<Redo2 className="w-3.5 h-3.5 text-sky-300" />}
            className="w-4 h-4"
          />
        );
      case 'sim:toggle_pause':
        return config.simPaused ? (
          <FullArtUiIcon
            id="ui_play_sim"
            fallback={<Play className="w-3.5 h-3.5 text-amber-300" />}
            className="w-4 h-4"
          />
        ) : (
          <FullArtUiIcon
            id="ui_pause_sim"
            fallback={<Pause className="w-3.5 h-3.5 text-emerald-300" />}
            className="w-4 h-4"
          />
        );
      case 'render:screenshot':
        return (
          <FullArtUiIcon
            id="ui_aperture_shot"
            fallback={<Aperture className="w-3.5 h-3.5 text-cyan-300" />}
            className="w-4 h-4"
          />
        );
      default:
        return (
          <FullArtUiIcon
            id="ui_ptr_auto_tool"
            fallback={<Sparkles className="w-3.5 h-3.5 text-amber-300" />}
            className="w-4 h-4"
          />
        );
    }
  };

  return (
    <div data-testid="studio-pro-top-chrome" className="shrink-0 flex flex-col z-40">
      {/* Offscreen Measurement Mirror for Menu & Workspace Responsive Collapse */}
      <div
        aria-hidden="true"
        className="fixed -top-[9999px] left-0 pointer-events-none invisible flex gap-4"
      >
        <div ref={menuMeasureRef} className="flex items-center gap-0">
          {MENU_DEFS.map((m) => (
            <button
              key={m.id}
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              className="h-5.5 px-1.5 text-[10.5px] font-medium whitespace-nowrap shrink-0"
            >
              {m.label}
            </button>
          ))}
        </div>
        <div ref={wsMeasureRef} className="flex items-center gap-0">
          {allWsEntries.map((entry) => (
            <button
              key={entry.key}
              type="button"
              data-btn-raw="true"
              tabIndex={-1}
              className={`h-5.5 text-[10.5px] font-semibold flex items-center justify-center gap-0.5 whitespace-nowrap shrink-0 ${
                isIconOnly ? 'w-5.5 px-0' : 'px-1.5'
              }`}
            >
              {showBtnIcon && <span className="w-3 h-3 shrink-0" />}
              {showBtnText && (
                <span>{entry.kind === 'preset' ? entry.preset.shortLabel : entry.slot.name}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* 1. TOP OFFICE + BLENDER INTEGRATED MENU BAR & WORKSPACE LAYOUT SWITCHER */}
      <header
        ref={menuHostRef}
        data-testid="studio-top-menubar"
        className="shrink-0 h-7 border-b border-slate-800 bg-[#0a0f1b] px-1 flex items-center justify-between gap-1 z-40 relative"
      >
        {/* Left: Brand + Office Quick Access Toolbar (QAT) + Pulldown Menus with Overflow Collapse */}
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <div ref={leftFixedRef} className="flex items-center gap-1 shrink-0">
            <div className="relative pr-1 border-r border-slate-800 shrink-0">
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                data-testid="studio-brand-display-btn"
                aria-expanded={brandMenuOpen}
                aria-label="系统操作、图标样式与文字显示设置"
                title="系统设置、回到主界面、ESC 菜单及图标显示设置"
                onClick={() => {
                  setOpenMenu(null);
                  setMenuOverflowOpen(false);
                  setWsOverflowOpen(false);
                  setMobileModeOpen(false);
                  setBrandMenuOpen((v) => !v);
                }}
                className={`h-5.5 px-1 rounded-full border flex items-center gap-0.5 cursor-pointer transition-all duration-150 hover:-translate-y-[0.5px] shrink-0 ${
                  brandMenuOpen
                    ? 'border-violet-200 bg-[#3f2573] shadow-[0_0_12px_rgba(167,139,250,0.45)]'
                    : 'border-sky-400/55 bg-[#122640] hover:border-violet-300 hover:bg-[#2b184e] hover:shadow-[0_0_10px_rgba(167,139,250,0.35)]'
                }`}
              >
                <span className="w-4 h-4 block shrink-0 overflow-hidden rounded-sm">
                  <FullArtUiIcon
                    id="ui_brand_globe"
                    fallback={<Globe2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                    className="w-full h-full"
                  />
                </span>
                <span className="hidden xl:inline font-display text-[11px] font-semibold tracking-tight text-white whitespace-nowrap">
                  Metabolism
                </span>
                <ChevronDown
                  className={`w-2.5 h-2.5 text-sky-200 shrink-0 transition-transform duration-150 ${
                    brandMenuOpen ? 'rotate-180 text-white' : ''
                  }`}
                />
              </button>

              {brandMenuOpen && (
                <div
                  data-testid="studio-brand-display-popover"
                  data-ui-viewport-shield="true"
                  className="absolute top-full left-0 mt-1 w-56 max-w-[calc(100vw-16px)] rounded-2xl border border-violet-400/60 bg-[#0b101d] shadow-2xl p-2 z-50 text-slate-200 space-y-2"
                >
                  <div className="space-y-1">
                    <div className="text-[9.5px] font-medium text-sky-200/85 px-0.5">
                      系统操作
                    </div>
                    <div className="flex items-center gap-0 w-full rounded-full border border-sky-400/70 bg-[#102b4f] hover:border-sky-200 hover:shadow-[0_0_12px_rgba(56,189,248,0.35)] overflow-hidden divide-x divide-sky-400/30 p-0 transition-all duration-150">
                      <button
                        type="button"
                        data-btn-raw="true"
                        tabIndex={-1}
                        data-testid="studio-brand-open-settings-btn"
                        aria-label="打开系统设置"
                        title="打开右侧系统设置面板"
                        onClick={() => {
                          setBrandMenuOpen(false);
                          executeCommand('edit:open_settings');
                        }}
                        className="flex-1 h-6 px-1.5 text-[10px] text-sky-50 hover:text-white hover:bg-sky-400/30 flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap bg-transparent transition-colors"
                      >
                        <Settings className="w-3 h-3 text-sky-200 shrink-0" />
                        <span>设置</span>
                      </button>
                      <button
                        type="button"
                        data-btn-raw="true"
                        tabIndex={-1}
                        data-testid="studio-brand-return-title-btn"
                        aria-label="回到主界面"
                        title="返回标题主界面"
                        onClick={() => {
                          setBrandMenuOpen(false);
                          (onReturnTitle ?? onPauseModal)();
                        }}
                        className="flex-1 h-6 px-1.5 text-[10px] text-amber-50 hover:text-white bg-[#3d290c]/85 hover:bg-amber-400/35 flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Home className="w-3 h-3 text-amber-200 shrink-0" />
                        <span>主界面</span>
                      </button>
                      <button
                        type="button"
                        data-btn-raw="true"
                        tabIndex={-1}
                        data-testid="studio-brand-open-esc-menu-btn"
                        aria-label="暂停并打开ESC菜单"
                        title="暂停模拟并打开 ESC 菜单"
                        onClick={() => {
                          setBrandMenuOpen(false);
                          onPauseModal();
                        }}
                        className="flex-1 h-6 px-1.5 text-[10px] text-rose-50 hover:text-white bg-[#47172f]/85 hover:bg-rose-400/35 flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        <Pause className="w-3 h-3 text-rose-200 shrink-0" />
                        <span>ESC</span>
                      </button>
                    </div>
                  </div>

                  {input.onChangeButtonDisplayMode && (
                    <div className="pt-1.5 border-t border-slate-800/90">
                      <ButtonDisplayModeControl
                        mode={displayMode}
                        onChangeMode={input.onChangeButtonDisplayMode}
                        iconStyle={input.iconStyle}
                        onChangeIconStyle={input.onChangeIconStyle}
                        testIdPrefix="studio-button-display"
                        layout="popover"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Office Quick Access Toolbar (QAT): Distinct Color-Coded Capsule Islands */}
            <div
              data-testid="studio-qat-bar"
              className="hidden sm:flex items-center gap-1 pr-0.5 mr-0.5 shrink-0"
            >
              {/* Cool Slate-Steel Utility Capsule */}
              <div className="flex items-center gap-0 rounded-full border border-slate-400/70 bg-[#233145] hover:border-slate-200 hover:bg-[#31445f] hover:shadow-[0_0_12px_rgba(203,213,225,0.38)] hover:-translate-y-[0.5px] overflow-hidden divide-x divide-slate-400/35 transition-all duration-150">
                {qatItems.map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    data-testid={`studio-qat-${cmd.id}`}
                    aria-label={cmd.label}
                    title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}`}
                    onClick={() => executeCommand(cmd.id)}
                    className={`h-5.5 bg-transparent hover:bg-white/15 flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                      displayMode === 'text_only' ? 'px-1.5 text-[9.5px] text-slate-50 whitespace-nowrap' : 'w-5.5'
                    }`}
                  >
                    {showBtnIcon && renderQatIcon(cmd.id)}
                    {displayMode === 'text_only' && <span>{cmd.shortLabel}</span>}
                  </button>
                ))}
              </div>
              {/* Rich Warm Amber-Gold Quick Actions Capsule */}
              <div className="flex items-center gap-0 rounded-full border border-amber-400/75 bg-[#4a2e0a] hover:border-amber-200 hover:bg-[#663f0e] hover:shadow-[0_0_12px_rgba(251,191,36,0.45)] hover:-translate-y-[0.5px] overflow-hidden divide-x divide-amber-400/35 shrink-0 transition-all duration-150">
                <button
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  data-testid="studio-qf-open-btn"
                  aria-label="快速操作"
                  title="打开可自定义快速操作菜单 [Q]"
                  onClick={() => setQuickPopupOpen(true)}
                  className={`h-5.5 bg-transparent hover:bg-amber-300/25 text-[10px] font-medium text-amber-50 hover:text-white flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                    isIconOnly ? 'w-5.5 px-0' : 'px-1.5'
                  }`}
                >
                  {showBtnIcon && (
                    <FullArtUiIcon
                      id="ui_quick_star"
                      fallback={<Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300/40 shrink-0" />}
                      className="w-3.5 h-3.5 shrink-0"
                    />
                  )}
                  {showBtnText && (
                    <>
                      <span className={displayMode === 'text_only' ? 'inline' : 'hidden lg:inline'}>快速操作</span>
                      <span className="font-mono-tabular text-[9px] text-amber-200">[Q]</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  data-testid="studio-qf-manage-btn"
                  aria-label="管理快速操作"
                  title="手动添加或管理快速操作功能"
                  onClick={() => setQuickManagerOpen(true)}
                  className={`h-5.5 bg-transparent hover:bg-amber-300/25 text-amber-100 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    displayMode === 'text_only' ? 'px-1.5 text-[9.5px] whitespace-nowrap' : 'w-5.5'
                  }`}
                >
                  {showBtnIcon && (
                    <FullArtUiIcon
                      id="ui_plus_add"
                      fallback={<Plus className="w-3.5 h-3.5" />}
                      className="w-3.5 h-3.5"
                    />
                  )}
                  {displayMode === 'text_only' && <span>管理</span>}
                </button>
              </div>
            </div>
          </div>

          {/* Top Menu Bar: Rich Cobalt Sky-Blue Connected Wide Capsule Bar */}
          <nav
            ref={menuSlotRef}
            aria-label="融合工坊主菜单"
            className="flex-1 min-w-0 flex items-center relative"
          >
            <div className="inline-flex items-center gap-0 max-w-full rounded-full border border-sky-400/75 bg-[#103059] hover:border-sky-200 hover:bg-[#164278] hover:shadow-[0_0_14px_rgba(56,189,248,0.44)] hover:-translate-y-[0.5px] overflow-hidden divide-x divide-sky-400/30 transition-all duration-150">
            {visibleMenus.map((menu) => {
              const isOpen = openMenu === menu.id;
              return (
                <div key={menu.id} className="relative shrink-0">
                  <button
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    data-testid={`studio-menu-${menu.id}`}
                    aria-expanded={isOpen}
                    onMouseEnter={() => {
                      if (openMenu && openMenu !== menu.id) {
                        setOpenMenu(menu.id);
                      }
                    }}
                    onClick={() => {
                      setBrandMenuOpen(false);
                      setMenuOverflowOpen(false);
                      setWsOverflowOpen(false);
                      setOpenMenu((prev) => (prev === menu.id ? null : menu.id));
                    }}
                    className={`h-5.5 px-1.5 text-[10.5px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      isOpen
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'bg-transparent text-sky-50 hover:text-white hover:bg-sky-400/30'
                    }`}
                  >
                    {menu.label}
                  </button>

                  {isOpen && (() => {
                    const anchorRect = menuHostRef.current
                      ?.querySelector(`[data-testid="studio-menu-${menu.id}"]`)
                      ?.getBoundingClientRect();
                    const isWide = menuDropdownLayout === 'grid' || menuDropdownLayout === 'icons';
                    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
                    const targetWidth = isWide
                      ? Math.min(1080, vw)
                      : Math.min(340, vw);
                    return (
                      <div
                        data-testid={`studio-dropdown-${menu.id}`}
                        data-menu-layout={menuDropdownLayout}
                        data-ui-viewport-shield="true"
                        className="fixed rounded-2xl border border-sky-400/50 bg-[#0b101d] shadow-2xl z-50 text-slate-200 overflow-hidden"
                        style={{
                          width: `${targetWidth}px`,
                          top: `${Math.round(anchorRect?.bottom ?? 32) + 4}px`,
                          left: `${Math.max(
                            0,
                            Math.min(vw - targetWidth, anchorRect?.left ?? 0),
                          )}px`,
                        }}
                      >
                        {renderMenuDropdownItems(menu)}
                      </div>
                    );
                  })()}
                </div>
              );
            })}

            {overflowMenus.length > 0 && (
              <div className="relative shrink-0">
                  <button
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    data-testid="studio-menu-overflow-btn"
                    aria-expanded={menuOverflowOpen}
                    title={`展开其余 ${overflowMenus.length} 个被折叠的主菜单栏`}
                    onClick={() => {
                      setBrandMenuOpen(false);
                      setOpenMenu(null);
                      setWsOverflowOpen(false);
                      setExpandedOverflowMenuId((prev) => prev ?? overflowMenus[0]?.id ?? null);
                      setMenuOverflowOpen((v) => !v);
                    }}
                    className={`h-5.5 px-1.5 text-[10px] font-medium flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                      menuOverflowOpen
                        ? 'bg-sky-400 text-slate-950 font-semibold'
                        : 'bg-transparent text-sky-100 hover:bg-sky-400/30 hover:text-white'
                    }`}
                  >
                    {showBtnIcon && <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />}
                    {showBtnText && <span className="font-mono-tabular">+{overflowMenus.length}</span>}
                  </button>

                {menuOverflowOpen && (() => {
                  const anchorRect = menuHostRef.current
                    ?.querySelector('[data-testid="studio-menu-overflow-btn"]')
                    ?.getBoundingClientRect();
                  const isWide = menuDropdownLayout === 'grid' || menuDropdownLayout === 'icons';
                  const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
                  const targetWidth = isWide
                    ? Math.min(1040, vw)
                    : Math.min(380, vw);
                  return (
                  <div
                    data-testid="studio-menu-overflow-popover"
                    data-menu-layout={menuDropdownLayout}
                    data-ui-viewport-shield="true"
                    className="fixed rounded-2xl border border-sky-400/60 bg-[#0b101d] shadow-2xl z-50 text-slate-200 flex overflow-hidden"
                    style={{
                      width: `${targetWidth}px`,
                      top: `${Math.round(anchorRect?.bottom ?? 32) + 4}px`,
                      left: `${Math.max(
                        0,
                        Math.min(vw - targetWidth, anchorRect?.left ?? 0),
                      )}px`,
                    }}
                  >
                    <div className="w-24 shrink-0 border-r border-slate-800/90 bg-[#070b14] p-1.5 space-y-1">
                      <div className="px-1.5 py-0.5 text-[9px] leading-4 text-sky-200 font-medium">
                        折叠菜单
                      </div>
                      <div className="rounded-xl border border-sky-400/65 bg-[#103059] hover:border-sky-200 hover:shadow-[0_0_14px_rgba(56,189,248,0.38)] overflow-hidden divide-y divide-sky-400/30 transition-all duration-150">
                      {overflowMenus.map((om) => {
                        const active = (expandedOverflowMenuId ?? overflowMenus[0]?.id) === om.id;
                        return (
                          <button
                            key={om.id}
                            type="button"
                            data-btn-raw="true"
                            data-testid={`studio-overflow-menu-tab-${om.id}`}
                            onClick={() => setExpandedOverflowMenuId(om.id)}
                            className={`w-full px-2.5 py-1.5 text-left text-[10px] leading-tight flex items-center justify-between cursor-pointer transition-colors ${
                              active
                                ? 'bg-sky-400 text-slate-950 font-semibold'
                                : 'bg-transparent text-sky-50 hover:bg-sky-400/30 hover:text-white'
                            }`}
                          >
                            <span>{om.label}</span>
                            <ChevronRight className="w-2.5 h-2.5 shrink-0" />
                          </button>
                        );
                      })}
                      </div>
                    </div>
                    <div className="flex-1 min-w-0 max-h-[72vh] overflow-y-auto">
                      {renderMenuDropdownItems(
                        overflowMenus.find((m) => m.id === expandedOverflowMenuId) ?? overflowMenus[0],
                        true,
                      )}
                    </div>
                  </div>
                  );
                })()}
              </div>
            )}
            </div>
          </nav>
        </div>

        {/* Right-Top: Unified Single Compact Capsule merging Workspace Presets + Director + UI Mode Switcher */}
        <div className="flex items-center gap-1 shrink-0 min-w-0">
          <div className="flex items-center gap-0 rounded-full border border-emerald-400/70 bg-[#0d3b37] hover:border-cyan-200 hover:shadow-[0_0_14px_rgba(52,211,153,0.38)] hover:-translate-y-[0.5px] divide-x divide-emerald-400/30 p-0 shrink-0 min-w-0 relative transition-all duration-150">
            {/* Sub-segment 1: Workspace Preset Tabs + Overflow + Save Custom */}
            <div
              ref={wsSlotRef}
              data-testid="studio-workspace-switcher"
              style={{ maxWidth: `${wsMaxBudgetPx}px` }}
              className="flex items-center gap-0 divide-x divide-emerald-400/30 p-0 min-w-0 relative"
            >
              {wsSplit.visible.map((entry, idx) => {
                const isFirst = idx === 0;
                if (entry.kind === 'custom') {
                  const slot = entry.slot;
                  const active = studioPrefs.activeCustomSlotId === slot.id;
                  return (
                    <div
                      key={entry.key}
                      className={`flex items-center shrink-0 transition-colors ${
                        isFirst ? 'rounded-l-full' : ''
                      } ${
                        active ? 'bg-emerald-400 text-slate-950' : 'hover:bg-emerald-400/30'
                      }`}
                    >
                      <button
                        type="button"
                        data-btn-raw="true"
                        tabIndex={-1}
                        aria-label={slot.name}
                        title={slot.name}
                        onClick={() => applyCustomWorkspaceSlot(slot)}
                        className={`h-5.5 pl-1.5 pr-0.5 text-[10.5px] flex items-center gap-0.5 cursor-pointer whitespace-nowrap bg-transparent ${
                          isFirst ? 'rounded-l-full' : ''
                        } ${
                          active ? 'text-slate-950 font-semibold' : 'text-emerald-50 hover:text-white'
                        }`}
                      >
                        {showBtnIcon && (
                          <LayoutGrid
                            className={`w-3 h-3 shrink-0 ${active ? 'text-slate-950' : 'text-amber-300'}`}
                          />
                        )}
                        {showBtnText && <span>{slot.name}</span>}
                      </button>
                      <button
                        type="button"
                        data-btn-raw="true"
                        title="删除此自定义工作区"
                        onClick={() =>
                          setStudioPrefs((prev) => ({
                            ...prev,
                            activeCustomSlotId:
                              prev.activeCustomSlotId === slot.id ? null : prev.activeCustomSlotId,
                            customWorkspaces: prev.customWorkspaces.filter((w) => w.id !== slot.id),
                          }))
                        }
                        className={`h-5.5 px-1 cursor-pointer bg-transparent ${
                          active ? 'text-slate-900 hover:text-rose-700' : 'text-emerald-100/75 hover:text-rose-300'
                        }`}
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    </div>
                  );
                }
                const preset = entry.preset;
                const active =
                  !studioPrefs.activeCustomSlotId && studioPrefs.workspacePreset === preset.id;
                return (
                  <button
                    key={entry.key}
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    data-testid={`studio-layout-tab-${preset.id}`}
                    aria-pressed={active}
                    aria-label={preset.label}
                    title={preset.desc}
                    onClick={() => applyWorkspacePreset(preset.id)}
                    className={`h-5.5 text-[10.5px] flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                      isFirst ? 'rounded-l-full' : ''
                    } ${
                      isIconOnly ? 'w-5.5 px-0' : 'px-1.5'
                    } ${
                      active
                        ? 'bg-emerald-400 text-slate-950 font-semibold'
                        : 'bg-transparent text-emerald-50 hover:text-white hover:bg-emerald-400/30'
                    }`}
                  >
                    {showBtnIcon && WORKSPACE_ICON[preset.id]}
                    {showBtnText && <span>{preset.shortLabel}</span>}
                  </button>
                );
              })}

              {wsSplit.overflow.length > 0 && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    data-testid="studio-workspace-overflow-btn"
                    aria-expanded={wsOverflowOpen}
                    title={`展开其余 ${wsSplit.overflow.length} 个被折叠的工作区`}
                    onClick={() => {
                      setBrandMenuOpen(false);
                      setOpenMenu(null);
                      setMenuOverflowOpen(false);
                      setMobileModeOpen(false);
                      setWsOverflowOpen((v) => !v);
                    }}
                    className={`h-5.5 px-1.5 text-[10px] flex items-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors ${
                      wsSplit.visible.length === 0 ? 'rounded-l-full' : ''
                    } ${
                      wsOverflowOpen
                        ? 'bg-emerald-400 text-slate-950 font-semibold'
                        : 'bg-transparent text-emerald-100 hover:bg-emerald-400/30 hover:text-white'
                    }`}
                  >
                    <span className="font-mono-tabular">+{wsSplit.overflow.length}</span>
                    <ChevronDown className="w-2.5 h-2.5 shrink-0" />
                  </button>

                  {wsOverflowOpen && (
                    <div
                      data-testid="studio-workspace-overflow-popover"
                      data-ui-viewport-shield="true"
                      className="absolute top-full right-0 mt-1 w-60 max-w-[calc(100vw-16px)] rounded-2xl border border-emerald-400/60 bg-[#0b101d] shadow-2xl p-1.5 z-50 text-slate-200 space-y-1.5"
                    >
                      <div className="px-1.5 py-0.5 text-[10px] font-medium text-emerald-200 flex items-center justify-between">
                        <span>全部折叠工作区</span>
                        <span className="font-mono-tabular text-[9.5px] text-emerald-300">
                          {wsSplit.overflow.length} 项
                        </span>
                      </div>

                      <div className="rounded-xl border border-emerald-400/65 bg-[#0d3b37] hover:border-emerald-200 hover:shadow-[0_0_12px_rgba(52,211,153,0.35)] overflow-hidden divide-y divide-emerald-400/30 max-h-[45vh] overflow-y-auto transition-all duration-150">
                        {wsSplit.overflow.map((entry) => {
                          if (entry.kind === 'preset') {
                            const active =
                              !studioPrefs.activeCustomSlotId &&
                              studioPrefs.workspacePreset === entry.preset.id;
                            return (
                              <button
                                key={entry.key}
                                type="button"
                                data-btn-raw="true"
                                data-testid={`studio-layout-overflow-tab-${entry.preset.id}`}
                                onClick={() => {
                                  applyWorkspacePreset(entry.preset.id);
                                  setWsOverflowOpen(false);
                                }}
                                className={`w-full px-2 py-1 text-left flex items-center justify-between gap-1.5 cursor-pointer transition-colors ${
                                  active
                                    ? 'bg-emerald-400 text-slate-950'
                                    : 'bg-transparent hover:bg-emerald-400/30 text-emerald-50'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  {WORKSPACE_ICON[entry.preset.id]}
                                  <div className="min-w-0">
                                    <div className="text-[10.5px] font-semibold truncate">
                                      {entry.preset.label}
                                    </div>
                                    <div className={`text-[9px] truncate ${active ? 'text-slate-900' : 'text-emerald-100/75'}`}>
                                      {entry.preset.desc}
                                    </div>
                                  </div>
                                </div>
                                {active && <Check className="w-3 h-3 text-slate-950 shrink-0" />}
                              </button>
                            );
                          }
                          const slot = entry.slot;
                          const active = studioPrefs.activeCustomSlotId === slot.id;
                          return (
                            <div
                              key={entry.key}
                              className={`flex items-center gap-0 transition-colors ${
                                active ? 'bg-emerald-400 text-slate-950' : 'hover:bg-emerald-400/30'
                              }`}
                            >
                              <button
                                type="button"
                                data-btn-raw="true"
                                onClick={() => {
                                  applyCustomWorkspaceSlot(slot);
                                  setWsOverflowOpen(false);
                                }}
                                className={`flex-1 min-w-0 px-2 py-1 text-left text-[10.5px] flex items-center gap-1.5 cursor-pointer bg-transparent ${
                                  active ? 'text-slate-950 font-semibold' : 'text-emerald-50'
                                }`}
                              >
                                <LayoutGrid className={`w-3 h-3 shrink-0 ${active ? 'text-slate-950' : 'text-amber-300'}`} />
                                <span className="truncate">{slot.name}</span>
                              </button>
                              <button
                                type="button"
                                data-btn-raw="true"
                                title="删除此自定义工作区"
                                onClick={() =>
                                  setStudioPrefs((prev) => ({
                                    ...prev,
                                    activeCustomSlotId:
                                      prev.activeCustomSlotId === slot.id ? null : prev.activeCustomSlotId,
                                    customWorkspaces: prev.customWorkspaces.filter((w) => w.id !== slot.id),
                                  }))
                                }
                                className={`w-5.5 h-5.5 flex items-center justify-center cursor-pointer shrink-0 bg-transparent ${
                                  active ? 'text-slate-900 hover:text-rose-700' : 'text-emerald-100/70 hover:text-rose-300'
                                }`}
                              >
                                <X className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {headerWidth < 768 && (
                        <div className="pt-1 border-t border-slate-800 space-y-1">
                          <div className="px-1 text-[9.5px] text-slate-400">导演与界面形态</div>
                          <div className="flex items-center gap-0 rounded-full border border-indigo-400/70 bg-[#1f235c] overflow-hidden divide-x divide-indigo-400/30">
                            <button
                              type="button"
                              data-btn-raw="true"
                              title="打开多轨视频导演工作室 [F9]"
                              onClick={() => {
                                onToggleDirector();
                                setWsOverflowOpen(false);
                              }}
                              className="h-5.5 px-1.5 bg-[#4f1434] hover:bg-[#6e1c49] text-[10px] text-pink-50 flex items-center justify-center gap-0.5 cursor-pointer shrink-0"
                            >
                              <Clapperboard className="w-3 h-3 text-pink-200 shrink-0" />
                              <span>导演</span>
                            </button>
                            {UI_LAYOUT_MODE_META.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                data-btn-raw="true"
                                onClick={() => {
                                  onChangeUiLayoutMode(m.id);
                                  setWsOverflowOpen(false);
                                }}
                                className={`flex-1 h-5.5 px-1 text-[9.5px] cursor-pointer whitespace-nowrap ${
                                  m.id === 'studio_pro'
                                    ? 'bg-indigo-400 text-slate-950 font-semibold'
                                    : 'bg-transparent text-indigo-50 hover:text-white hover:bg-indigo-400/30'
                                }`}
                              >
                                {m.shortLabel}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="relative shrink-0">
                <button
                  type="button"
                  data-btn-raw="true"
                  tabIndex={-1}
                  data-testid="studio-save-custom-layout-btn"
                  aria-label="保存自定义布局"
                  title="保存当前面板与布局为自定义工作区页签"
                  onClick={() => setCustomLayoutDraftOpen((v) => !v)}
                  className={`h-5.5 bg-transparent text-emerald-100 hover:text-white hover:bg-emerald-400/30 flex items-center justify-center cursor-pointer transition-colors rounded-r-full md:rounded-none ${
                    displayMode === 'text_only' ? 'px-1.5 text-[9.5px] whitespace-nowrap' : 'w-5.5'
                  }`}
                >
                  {showBtnIcon && (
                    <FullArtUiIcon
                      id="ui_plus_add"
                      fallback={<Plus className="w-3 h-3" />}
                      className="w-3 h-3"
                    />
                  )}
                  {displayMode === 'text_only' && <span>存</span>}
                </button>
                {customLayoutDraftOpen && (
                  <div
                    data-ui-viewport-shield="true"
                    className="absolute top-full right-0 mt-1 z-50 w-60 max-w-[calc(100vw-16px)] rounded-xs border border-slate-700 bg-[#0b101d] p-2 shadow-2xl space-y-1.5"
                  >
                    <div className="text-[11px] font-semibold text-white">
                      保存当前工作区为布局标签
                    </div>
                    <input
                      type="text"
                      value={customLayoutName}
                      onChange={(e) => setCustomLayoutName(e.target.value)}
                      placeholder="例如：深海测绘专版"
                      className="w-full h-6.5 px-2 rounded-xs border border-slate-700 bg-[#060911] text-xs text-white focus:outline-none focus:border-sky-400"
                    />
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setCustomLayoutDraftOpen(false)}
                        className="h-5.5 px-2 rounded-xs border border-slate-700 text-[10.5px] text-slate-300 cursor-pointer"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveCustomWorkspace}
                        className="h-5.5 px-2 rounded-xs bg-sky-600 hover:bg-sky-500 text-[10.5px] font-medium text-white cursor-pointer"
                      >
                        保存页签
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Sub-segment 2: Director Button + 4-UI Appearance Switcher (merged inside the same capsule) */}
            <div ref={rightFixedRef} className="hidden md:flex items-center gap-0 divide-x divide-indigo-400/30 shrink-0">
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                data-testid="studio-top-director-btn"
                aria-label="导演模式"
                title="打开多轨视频导演工作室 [F9]"
                onClick={onToggleDirector}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'sim']))}
                className={`h-5.5 bg-[#4f1434] hover:bg-[#6e1c49] text-[10px] font-medium text-pink-50 hover:text-white flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                  isIconOnly ? 'w-5.5 px-0' : 'px-1.5'
                }`}
              >
                {showBtnIcon && <Clapperboard className="w-3 h-3 text-pink-200 shrink-0" />}
                {showBtnText && <span>导演</span>}
              </button>

              <div
                data-testid="studio-ui-appearance-switcher"
                className="flex items-center gap-0 bg-[#1f235c] divide-x divide-indigo-400/30 rounded-r-full p-0 shrink-0"
              >
                {UI_LAYOUT_MODE_META.map((m, mIdx) => (
                  <button
                    key={m.id}
                    type="button"
                    data-btn-raw="true"
                    tabIndex={-1}
                    data-testid={`studio-switch-ui-${m.id}`}
                    title={m.desc}
                    onClick={() => onChangeUiLayoutMode(m.id)}
                    data-active={m.id === 'studio_pro' || undefined}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'render']))}
                    className={`h-5.5 px-1.5 text-[10px] cursor-pointer whitespace-nowrap transition-colors ${
                      mIdx === UI_LAYOUT_MODE_META.length - 1 ? 'rounded-r-full pr-2' : ''
                    } ${
                      m.id === 'studio_pro'
                        ? 'bg-indigo-400 text-slate-950 font-semibold'
                        : 'bg-transparent text-indigo-50 hover:text-white hover:bg-indigo-400/30'
                    }`}
                  >
                    {m.shortLabel}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {headerWidth < 768 && wsSplit.overflow.length === 0 && (
            <div className="relative shrink-0 md:hidden">
              <button
                type="button"
                data-btn-raw="true"
                tabIndex={-1}
                data-testid="studio-mobile-mode-btn"
                aria-label="界面与显示模式"
                title="界面形态与导演模式"
                onClick={() => {
                  setBrandMenuOpen(false);
                  setOpenMenu(null);
                  setMenuOverflowOpen(false);
                  setWsOverflowOpen(false);
                  setMobileModeOpen((v) => !v);
                }}
                className={`h-5.5 w-5.5 rounded-full border flex items-center justify-center cursor-pointer transition-all duration-150 ${
                  mobileModeOpen
                    ? 'border-indigo-200 bg-indigo-400 text-slate-950'
                    : 'border-indigo-400/75 bg-[#1f235c] text-indigo-100 hover:border-indigo-200 hover:bg-[#2a307a] hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3 h-3" />
              </button>
              {mobileModeOpen && (
                <div
                  data-ui-viewport-shield="true"
                  className="absolute top-full right-0 mt-1 w-60 max-w-[calc(100vw-16px)] rounded-2xl border border-indigo-400/50 bg-[#0b101d] shadow-2xl p-1.5 z-50 text-slate-200 space-y-1.5"
                >
                  <div className="px-1 text-[9.5px] text-slate-400">导演与界面形态</div>
                  <div className="flex items-center gap-0 rounded-full border border-indigo-400/70 bg-[#1f235c] overflow-hidden divide-x divide-indigo-400/30">
                    <button
                      type="button"
                      data-btn-raw="true"
                      onClick={() => {
                        onToggleDirector();
                        setMobileModeOpen(false);
                      }}
                      className="h-5.5 px-1.5 bg-[#4f1434] hover:bg-[#6e1c49] text-[10px] text-pink-50 flex items-center justify-center gap-0.5 cursor-pointer shrink-0"
                    >
                      <Clapperboard className="w-3 h-3 text-pink-200 shrink-0" />
                      <span>导演</span>
                    </button>
                    {UI_LAYOUT_MODE_META.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        data-btn-raw="true"
                        onClick={() => {
                          onChangeUiLayoutMode(m.id);
                          setMobileModeOpen(false);
                        }}
                        className={`flex-1 h-5.5 px-1 text-[9.5px] cursor-pointer whitespace-nowrap ${
                          m.id === 'studio_pro'
                            ? 'bg-indigo-400 text-slate-950 font-semibold'
                            : 'bg-transparent text-indigo-50 hover:text-white hover:bg-indigo-400/30'
                        }`}
                      >
                        {m.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </header>

      {/* 1.5. ON-DEMAND CONSTRUCTIVIST COLOR LEGEND STRIP (Zero neon clutter; click/hover to illuminate matching controls) */}
      <div className="shrink-0 h-6 px-2 border-b border-[#2E3136] bg-[#141517] flex items-center justify-between gap-2 z-20 overflow-x-auto no-scrollbar">
        <ConstructivistLegendBar compact showMeshButton className="border-y-0 border-l-0" />
        <span className="hidden lg:inline text-[9.5px] text-[#9A9890] whitespace-nowrap shrink-0">
          点击或悬停色标高亮对应功能 · Shift+点击多选 · Ctrl+K 打开网状图谱
        </span>
      </div>

      {/* 2. OFFICE-STYLE CONTEXTUAL RIBBON BAR (Collapsible with Ctrl+F1) */}
      {studioPrefs.ribbonOpen && (
        <section
          data-testid="studio-office-ribbon"
          className="shrink-0 border-b border-slate-800 bg-[#0d1322] px-2 py-1.5 flex items-center gap-2 z-20 min-w-0"
        >
          <PagedScrollContainer
            axis="horizontal"
            outwardSide="bottom"
            pagerPlacement="ends"
            scrollStrategy="continuous_px"
            stepPx={120}
            dragToScroll
            dataRadialScrollHost
            testId="studio-office-ribbon-scroller"
            className="flex-1 min-w-0"
            viewportClassName="flex items-center gap-3"
          >
          {/* Ribbon Group A: Camera & Locomotion */}
          <div className="flex items-center gap-2 pr-3 border-r border-slate-800 shrink-0">
            <div className="flex flex-col gap-0.5">
              <span className="text-[9.5px] text-slate-400 whitespace-nowrap">视角与运动</span>
              <div className="flex items-center gap-0">
                <select
                  aria-label="相机模式"
                  value={config.cameraMode}
                  onChange={(e) => onUpdateConfig({ cameraMode: e.target.value as CameraMode })}
                  className="h-6 rounded-xs border border-slate-700 bg-[#070b14] px-1.5 text-[11px] text-sky-100 focus:outline-none focus:border-sky-400"
                >
                  {CAMERA_MODES_COMPACT.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  tabIndex={-1}
                  title="切换运动方式：步行喷气 / 矢量飞行 / XYZ正交"
                  onClick={() => onChangeLocomotionMode(NEXT_LOCOMOTION_MODE[config.locomotionMode])}
                  className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070b14] hover:border-cyan-400 text-[10.5px] text-cyan-200 cursor-pointer whitespace-nowrap"
                >
                  {getLocomotionMeta(config.locomotionMode).shortLabel}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  title="一键平视归正地平线 [\]"
                  onClick={onLevelHorizon}
                  className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070b14] hover:border-teal-400 text-[10.5px] text-teal-200 cursor-pointer whitespace-nowrap"
                >
                  归正
                </button>
              </div>
            </div>
          </div>

          {/* Ribbon Group B: Workspace Context Module Controls */}
          {studioPrefs.workspacePreset === 'modeling' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-emerald-300 whitespace-nowrap">
                  雕刻画笔 · {activeTool.name}
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-mono-tabular">R</span>
                    <NumericCadInput
                      value={config.brushRadius}
                      minValid={0.005}
                      maxValid={Math.max(4, telemetry.planetRadius * 0.45)}
                      sliderMin={0.005}
                      sliderMax={Math.max(4, telemetry.planetRadius * 0.45)}
                      sliderStep={Math.max(0.05, telemetry.planetRadius * 0.015)}
                      unit="m"
                      className="w-20"
                      onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-mono-tabular">F</span>
                    <NumericCadInput
                      value={config.brushStrength}
                      minValid={0.2}
                      maxValid={8}
                      sliderMin={0.2}
                      sliderMax={8}
                      sliderStep={0.15}
                      className="w-16"
                      onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                    />
                  </div>
                  <div className="flex items-center gap-0 pl-1">
                    {EDITOR_MATERIALS.map((mat) => (
                      <button
                        key={mat.id}
                        type="button"
                        tabIndex={-1}
                        title={mat.label}
                        onClick={() => onUpdateConfig({ material: mat.id })}
                        data-active={config.material === mat.id || undefined}
                        {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                        className={`w-5 h-5 rounded-xs border flex items-center justify-center cursor-pointer ${
                          config.material === mat.id
                            ? 'border-white scale-105'
                            : 'border-slate-700 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <span
                          data-btn-swatch="true"
                          className="w-3 h-3 rounded-[1px]"
                          style={{ backgroundColor: mat.swatch }}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {studioPrefs.workspacePreset === 'rendering' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-cyan-300 whitespace-nowrap">
                  几何算法与流体表面模态
                </span>
                <div className="flex items-center gap-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() =>
                      onUpdateConfig({
                        terrainRenderMode: config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                      })
                    }
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'planet_scale']))}
                    className="h-6 px-2 rounded-xs border border-emerald-500/60 bg-emerald-950/50 text-[10.5px] text-emerald-100 cursor-pointer whitespace-nowrap"
                  >
                    {config.terrainRenderMode === 'blocky' ? '方块网格' : '平滑曲面'}
                  </button>
                  <select
                    aria-label="流体渲染样式"
                    value={resolveFluidRenderStyle(config.fluidRenderStyle)}
                    onChange={(e) =>
                      onUpdateConfig({ fluidRenderStyle: e.target.value as SandboxConfig['fluidRenderStyle'] })
                    }
                    className="h-6 rounded-xs border border-cyan-500/60 bg-[#070b14] px-1.5 text-[10.5px] text-cyan-100 focus:outline-none"
                  >
                    {FLUID_RENDER_STYLE_OPTIONS.map((f) => (
                      <option key={f.id} value={f.id}>
                        流体: {f.shortLabel}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => selectPropertyTab('render_style')}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'layout']))}
                    className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070b14] hover:border-cyan-400 text-[10.5px] text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    详单面板
                  </button>
                </div>
              </div>
            </div>
          )}

          {studioPrefs.workspacePreset === 'game' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-sky-300 whitespace-nowrap">
                  角色尺度与引力环境
                </span>
                <div className="flex items-center gap-1">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-mono-tabular">g</span>
                    <NumericCadInput
                      value={config.gravityScale}
                      minValid={0}
                      maxValid={4}
                      sliderMin={0}
                      sliderMax={4}
                      sliderStep={0.1}
                      unit="×"
                      className="w-16"
                      onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
                    />
                  </div>
                  <div className="flex items-center gap-0">
                    {[0.0001, 0.35, 1, 1000].map((s) => {
                      const active = Math.abs(config.playerScale - s) < s * 0.25;
                      return (
                        <button
                          key={s}
                          type="button"
                          tabIndex={-1}
                          data-active={active || undefined}
                          onClick={() =>
                            onUpdateConfig({
                              playerScale: Math.max(MIN_PLAYER_SCALE, Math.min(MAX_PLAYER_SCALE, s)),
                            })
                          }
                          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'play']))}
                          className={`h-6 px-1.5 rounded-xs border font-mono-tabular text-[10px] cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-sky-400 bg-sky-950/75 text-sky-100'
                              : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                          }`}
                        >
                          {formatPlayerScaleLabel(s)}
                        </button>
                      );
                    })}
                  </div>
                  {kidSafeGuard && (
                    <span className="text-[10px] text-amber-300 font-medium whitespace-nowrap pl-1">
                      儿童保护中
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {studioPrefs.workspacePreset === 'video' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-pink-300 whitespace-nowrap">
                  导演运镜与摄影棚灯光
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-mono-tabular">FOV</span>
                    <NumericCadInput
                      value={config.perspectiveFov}
                      minValid={18}
                      maxValid={110}
                      sliderMin={18}
                      sliderMax={110}
                      sliderStep={2}
                      unit="°"
                      className="w-16"
                      onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400 font-mono-tabular">日角</span>
                    <NumericCadInput
                      value={config.sunElevationDeg}
                      minValid={-45}
                      maxValid={90}
                      sliderMin={-45}
                      sliderMax={90}
                      sliderStep={5}
                      unit="°"
                      className="w-16"
                      onChangeValue={(v) => onUpdateConfig({ sunElevationDeg: v })}
                    />
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={onToggleDirector}
                    className="h-6 px-2.5 rounded-xs border border-pink-400/70 bg-pink-950/60 hover:bg-pink-900/70 text-[10.5px] font-medium text-pink-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Clapperboard className="w-3 h-3" />
                    <span>多轨导演工作室 [F9]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={onQuickScreenshot}
                    className="h-6 px-2 rounded-xs border border-cyan-500/60 bg-[#070b14] hover:border-cyan-400 text-[10.5px] text-cyan-200 cursor-pointer whitespace-nowrap"
                  >
                    抓拍 PNG
                  </button>
                </div>
              </div>
            </div>
          )}

          {studioPrefs.workspacePreset === 'geology' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-teal-300 whitespace-nowrap">
                  测绘坐标系与地质钻探
                </span>
                <div className="flex items-center gap-0">
                  <select
                    aria-label="空间坐标系"
                    value={config.coordSystem}
                    onChange={(e) => onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })}
                    className="h-6 rounded-xs border border-teal-500/50 bg-[#070b14] px-1.5 text-[10.5px] text-teal-100 focus:outline-none"
                  >
                    {COORD_SYSTEM_SPECS.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      onDropBenchmarkAtPlayer();
                      onNotify('已添加测绘控制点');
                    }}
                    className="h-6 px-2 rounded-xs border border-teal-500/60 bg-teal-950/50 text-[10.5px] text-teal-100 cursor-pointer whitespace-nowrap"
                  >
                    打控制点 ({benchmarkCount})
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      onDrillBoreholeAtPlayer();
                      selectPropertyTab('survey');
                    }}
                    className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070b14] hover:border-teal-400 text-[10.5px] text-slate-200 cursor-pointer whitespace-nowrap"
                  >
                    钻孔测井
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={onToggleMaps}
                    className="h-6 px-2 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400 text-[10.5px] text-sky-200 cursor-pointer whitespace-nowrap"
                  >
                    全景地图 [N]
                  </button>
                </div>
              </div>
            </div>
          )}

          {studioPrefs.workspacePreset === 'metabolism' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-amber-300 whitespace-nowrap">
                  FVM 热力反应与深时演化
                </span>
                <div className="flex items-center gap-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={onToggleCutaway}
                    className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer whitespace-nowrap ${
                      telemetry.interiorCutawayEnabled
                        ? 'border-amber-400 bg-amber-950/75 text-amber-100'
                        : 'border-slate-700 bg-[#070b14] text-slate-200'
                    }`}
                  >
                    内部剖面切开
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      onRunDeepTimeEpoch(10);
                      onNotify('已推进地质演化 +10 Myr');
                    }}
                    className="h-6 px-2 rounded-xs border border-purple-500/60 bg-purple-950/45 text-[10.5px] text-purple-100 cursor-pointer whitespace-nowrap"
                  >
                    演化 +10 Myr
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={onInjectMetabolismPerturbation}
                    className="h-6 px-2 rounded-xs border border-emerald-500/60 bg-emerald-950/50 text-[10.5px] text-emerald-100 cursor-pointer whitespace-nowrap"
                  >
                    注入反应扰动
                  </button>
                </div>
              </div>
            </div>
          )}

          {(studioPrefs.workspacePreset as string) === 'cosmos' && (
            <div className="flex items-center gap-2.5 pr-3 border-r border-slate-800 shrink-0">
              <div className="flex flex-col gap-0.5">
                <span className="text-[9.5px] text-cyan-300 whitespace-nowrap flex items-center gap-1 font-mono-tabular">
                  <Orbit className="w-3 h-3 text-[#06B6D4]" />
                  宇宙星系 · 坐标系锁定控制
                </span>
                <div className="flex items-center gap-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="cosmos-ribbon-galaxy-gen"
                    onClick={() => {
                      input.onGenerateGravityGalaxy?.({ style: config.galaxyGenStyle ?? 'random' });
                      input.onNotify('已生成多体宇宙星系');
                    }}
                    className="h-6 px-2.5 rounded-xs border border-cyan-400/80 bg-cyan-950/70 hover:bg-cyan-900/80 text-[10.5px] font-medium text-cyan-100 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3 h-3 text-cyan-300" />
                    <span>一键生成星系</span>
                  </button>

                  <select
                    aria-label="锁定天体坐标系"
                    value={config.lockedFrameBodyId ?? ''}
                    onChange={(e) => {
                      const bid = e.target.value === '' ? null : e.target.value;
                      input.onLockGravityFrame?.(bid, config.frameLockCorotating ?? false);
                      input.onNotify(bid ? '已锁定至所选星体坐标系' : '已恢复至 TerraSphere 原点坐标系');
                    }}
                    className="h-6 rounded-xs border border-[#1E293B] bg-[#070b14] px-1.5 text-[10.5px] text-amber-200 font-mono-tabular focus:outline-none focus:border-amber-400 max-w-[140px]"
                  >
                    <option value="">TerraSphere [原点]</option>
                    {(input.gravitySnapshot?.bodies ?? telemetry.gravitySandbox?.bodies ?? []).map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.kind === 'star' ? '恒星' : b.kind === 'planet' ? '行星' : '卫星'})
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    tabIndex={-1}
                    title={config.frameLockCorotating ? '切为平动惯性系' : '切为公转共转系'}
                    onClick={() => {
                      const nextCorot = !(config.frameLockCorotating ?? false);
                      input.onLockGravityFrame?.(config.lockedFrameBodyId ?? null, nextCorot);
                      input.onNotify(nextCorot ? '已切换至共转同步参考系（随星体公转）' : '已切换至平动惯性参考系（仅跟随平移）');
                    }}
                    className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer whitespace-nowrap ${
                      config.frameLockCorotating
                        ? 'border-amber-400 bg-amber-950/70 text-amber-100 font-semibold'
                        : 'border-[#1E293B] bg-[#070b14] text-cyan-200 hover:border-cyan-400'
                    }`}
                  >
                    {config.frameLockCorotating ? '共转系 [同步]' : '平动系 [惯性]'}
                  </button>

                  {config.lockedFrameBodyId && (
                    <button
                      type="button"
                      tabIndex={-1}
                      title="解锁坐标系并恢复至 TerraSphere 原点"
                      onClick={() => {
                        input.onLockGravityFrame?.(null, false);
                        input.onNotify('已解除坐标系锁定，恢复至 TerraSphere 原点');
                      }}
                      className="h-6 px-1.5 rounded-xs border border-rose-500/50 bg-[#070b14] text-[10px] text-rose-300 hover:border-rose-400 hover:text-white cursor-pointer whitespace-nowrap"
                    >
                      解锁
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Ribbon Group C: Overlay & Quick Action Bar */}
          <div className="flex items-center gap-1.5 shrink-0 min-w-0">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] text-slate-400 whitespace-nowrap">
                  物理场着色与渲染概览
                </span>
                <span className="font-mono-tabular text-[9.5px] text-cyan-300 truncate hidden lg:inline">
                  {formatRenderStyleSummary({
                    terrainRenderMode: config.terrainRenderMode,
                    smoothMeshAlgorithm: config.smoothMeshAlgorithm,
                    blockyRenderAlgorithm: config.blockyRenderAlgorithm,
                    fluidRenderStyle: config.fluidRenderStyle,
                  })}
                </span>
              </div>
              <div className="flex items-center gap-0">
                {OVERLAY_COMPACT.map((ov) => (
                  <button
                    key={ov.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ terrainOverlay: ov.id })}
                    className={`h-6 px-2 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      config.terrainOverlay === ov.id
                        ? 'border-sky-400 bg-sky-950/80 text-white font-semibold'
                        : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                    }`}
                  >
                    {ov.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          </PagedScrollContainer>

          <button
            type="button"
            tabIndex={-1}
            title="折叠办公功能区 (Ctrl+F1)"
            onClick={() => setStudioPrefs((prev) => ({ ...prev, ribbonOpen: false }))}
            className="w-6 h-6 rounded-xs border border-slate-800 bg-[#070b14] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <ChevronUp className="w-3.5 h-3.5" />
          </button>
        </section>
      )}

      {/* Optional Persistent Quick Favorites Strip */}
      {studioPrefs.quickBarOpen && (
        <div
          data-testid="studio-quick-favorites-strip"
          className="shrink-0 h-7 border-b border-slate-800/80 bg-[#090d18] px-2.5 flex items-center justify-between gap-2 z-10 overflow-visible"
        >
          <PagedScrollContainer
            axis="horizontal"
            outwardSide="bottom"
            pagerPlacement="ends"
            testId="studio-quick-favorites-scroller"
            className="flex-1 min-w-0 h-full"
            viewportClassName="flex items-center gap-0 py-0"
          >
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setQuickPopupOpen(true)}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'layout']))}
              className="h-5 px-1.5 rounded-xs border border-amber-500/40 bg-amber-950/40 text-[10px] text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Star className="w-2.5 h-2.5 text-amber-400 fill-amber-400 shrink-0" />
              <span>快速操作</span>
            </button>

            {quickFavoriteItems.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                tabIndex={-1}
                data-testid={`studio-strip-cmd-${cmd.id}`}
                title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}`}
                onClick={() => executeCommand(cmd.id)}
                {...buildExplicitButtonMarkerProps([cmd.accentHex, '#0EA5E9'])}
                className="h-5 px-2 rounded-xs border border-slate-800 bg-[#0d1322] hover:border-amber-400/70 hover:text-white text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
              >
                <span>{cmd.shortLabel}</span>
              </button>
            ))}

            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-strip-add-btn"
              onClick={() => setQuickManagerOpen(true)}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'create']))}
              className="h-5 px-2 rounded-xs border border-dashed border-slate-700 hover:border-amber-400 text-[10px] text-slate-400 hover:text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-2.5 h-2.5" />
              <span>添加功能</span>
            </button>
          </PagedScrollContainer>

          <div className="flex items-center gap-0 shrink-0">
            {!studioPrefs.ribbonOpen && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setStudioPrefs((prev) => ({ ...prev, ribbonOpen: true }))}
                className="h-5 px-2 rounded-xs border border-slate-800 bg-[#0d1322] text-[10px] text-sky-300 hover:text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <ChevronDown className="w-3 h-3" />
                <span>展开功能区</span>
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              title="隐藏快速操作停靠栏"
              onClick={() => setStudioPrefs((prev) => ({ ...prev, quickBarOpen: false }))}
              className="w-5 h-5 rounded-xs text-slate-500 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export const StudioProLeftRail: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const {
    input,
    studioPrefs,
    setStudioPrefs,
    setQuickPopupOpen,
    setMobileRightDrawerOpen,
  } = ctrl;
  const {
    tools,
    activeTool,
    config,
    telemetry,
    isMobileUi,
    onSelectTool,
    onUpdateConfig,
    onUndo,
    onRedo,
    onToggleMaps,
    onToggleDirector,
    onQuickScreenshot,
    onFocusCamera,
    onToggleCutaway,
  } = input;
  const displayMode: UiButtonDisplayMode = input.buttonDisplayMode ?? 'both';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';

  const [railExpanded, setRailExpanded] = useState<boolean>(() => !isMobileUi);
  const [selectedTags, setSelectedTags] = useState<ToolCategoryTag[]>([]);
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [tagsExpanded, setTagsExpanded] = useState<boolean>(true);

  const tagCounts = useMemo(() => {
    const counts = new Map<ToolCategoryTag, number>();
    for (const tag of TOOL_CATEGORY_TAGS) {
      counts.set(tag.id, 0);
    }
    for (const tool of tools) {
      for (const tag of getToolCategoryTags(tool)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return counts;
  }, [tools]);

  const filteredTools = useMemo(() => {
    const byTags = filterToolsByCategoryTags(tools, selectedTags, matchMode);
    const q = searchQuery.trim().toLowerCase();
    if (!q) return byTags;
    return byTags.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.desc.toLowerCase().includes(q) ||
        (tool.keyHint ? tool.keyHint.toLowerCase().includes(q) : false),
    );
  }, [matchMode, searchQuery, selectedTags, tools]);

  const activeMaterial =
    EDITOR_MATERIALS.find((mat) => mat.id === config.material) ?? EDITOR_MATERIALS[0];
  const maxBrushRadius = Math.max(8, Math.round(telemetry.planetRadius * 0.45 * 10) / 10);

  const toggleTag = useCallback((tagId: ToolCategoryTag) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((item) => item !== tagId) : [...prev, tagId],
    );
  }, []);

  if (!studioPrefs.leftRailOpen) return null;

  if (studioPrefs.workspacePreset === 'cosmos') {
    const gravSnap = input.gravitySnapshot ?? telemetry.gravitySandbox;
    return (
      <CosmosLeftToolbar
        snapshot={gravSnap}
        config={input.config}
        tools={tools}
        activeTool={activeTool}
        onSelectToolById={input.onSelectToolById}
        onUpdateConfig={input.onUpdateConfig}
        onUpdateBodyState={input.onUpdateGravityBodyState}
        onApplyRTNImpulse={input.onApplyGravityRTNImpulse}
        onCircularizeBody={input.onCircularizeGravityBody}
        onTriggerBodyShatter={input.onTriggerGravityBodyShatter}
        onStepOnce={input.onStepOnce}
        onRebuildMassGrid={input.onRebuildMassGrid}
        onClearSandbox={input.onClearGravitySandbox}
        onOpenProperties={() => {
          ctrl.setCosmosLegacySettingsDrawerOpen(false);
          ctrl.selectPropertyTab('gravity');
          setStudioPrefs((prev) => ({ ...prev, propertiesOpen: true }));
        }}
        pointerPrefs={input.pointerPrefs}
        onSelectPointerPreset={input.onSelectPointerPreset}
        onBeginSnapshotDrag={input.onBeginCosmosSnapshotDrag}
        onLoadScenario={input.onLoadGravityScenario}
        onSetPrimaryOriginLocked={input.onSetPrimaryOriginLocked}
        onSpawnFormation={input.onSpawnCosmosFormation}
        onRemoveDebrisBelt={input.onRemoveCosmosDebrisBelt}
      />
    );
  }

  const renderPointerSwitcher = () =>
    input.pointerPrefs &&
    input.onSelectPointerPreset && (
      <div
        data-testid="studio-left-pointer-switcher"
        className="p-0 border-b border-slate-800/90 bg-[#080c16] space-y-0 shrink-0"
      >
        {railExpanded && (
          <div className="flex items-center justify-between px-1 py-0.5 text-[9px] font-mono tabular-nums text-slate-400">
            <span>指针模式</span>
            <div className="flex items-center gap-0">
              <span
                className="mr-1"
                style={{
                  color: resolveEffectivePointerVisual(input.pointerPrefs.presetId, activeTool)
                    .primaryColor,
                }}
              >
                {
                  resolveEffectivePointerVisual(input.pointerPrefs.presetId, activeTool).preset
                    .shortLabel
                }
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => ctrl.setOpenViewportPopover('pointer')}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['pointer', 'system']))}
                className="px-1 rounded-xs border border-slate-700 bg-[#0b101d] text-[8.5px] text-cyan-300 hover:border-cyan-400 cursor-pointer"
              >
                全类目
              </button>
            </div>
          </div>
        )}
        <div className={railExpanded ? 'grid grid-cols-3 gap-0' : 'flex flex-col items-stretch gap-0'}>
          {STUDIO_QUICK_POINTER_IDS.map((pid) => {
            const preset = POINTER_PRESET_MAP[pid];
            const active = input.pointerPrefs?.presetId === pid;
            const tagColor =
              POINTER_CATEGORY_TAG_MAP[preset.tags[0]]?.colorHex ?? preset.primaryColor;
            const markerProps = buildExplicitButtonMarkerProps(getPointerButtonMarkerColors(preset));
            return (
              <button
                key={pid}
                type="button"
                tabIndex={-1}
                data-testid={`studio-left-pointer-${pid}`}
                aria-pressed={active}
                title={`${preset.label} · ${preset.desc}`}
                onClick={() => input.onSelectPointerPreset?.(preset)}
                {...markerProps}
                style={{
                  ...markerProps.style,
                  borderColor: active ? preset.primaryColor : undefined,
                  backgroundColor: active ? `${preset.primaryColor}26` : undefined,
                }}
                className={`${
                  railExpanded
                    ? pid === 'browser_native'
                      ? 'col-span-3 h-5 px-0'
                      : 'h-5 px-0'
                    : 'w-full aspect-square p-0 m-0 gap-0'
                } rounded-none border flex items-center justify-center cursor-pointer transition-colors min-w-0 ${
                  railExpanded ? 'gap-0.5' : ''
                } ${
                  active
                    ? 'text-white font-semibold'
                    : 'border-slate-800/90 bg-[#0c1220] text-slate-300 hover:border-slate-600 hover:text-white'
                }`}
              >
                {showBtnIcon && (
                  <span
                    className={
                      railExpanded
                        ? 'flex items-center justify-center shrink-0'
                        : 'w-full h-full flex items-center justify-center shrink-0'
                    }
                    style={{ color: active ? preset.primaryColor : tagColor }}
                  >
                    <PointerPresetIcon
                      presetId={pid}
                      className={railExpanded ? 'w-3.5 h-3.5' : 'w-full h-full'}
                    />
                  </span>
                )}
                {showBtnText && (railExpanded || displayMode === 'text_only') && (
                  <span className="text-[8.5px] truncate">
                    {railExpanded
                      ? pid === 'browser_native'
                        ? preset.label
                        : preset.shortLabel
                      : preset.shortLabel.slice(0, 2)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );

  return (
    <aside
      data-testid="studio-left-tool-rail"
      data-allow-edge-scroll="true"
      className={`${
        railExpanded ? 'w-[216px]' : 'w-8'
      } shrink-0 h-full min-h-0 p-0 m-0 border-r border-slate-800 bg-[#090e19] flex flex-col z-10 overflow-visible transition-[width] duration-150 select-none`}
    >
      {/* Top Rail Header: Title, Count, Match Mode (且/或), Collapse Toggle */}
      <div
        className={`border-b border-slate-800 bg-[#0b101d] flex items-center shrink-0 p-0 m-0 ${
          railExpanded ? 'h-7 px-1 justify-between gap-1' : 'w-full aspect-square justify-center gap-0'
        }`}
      >
        {railExpanded ? (
          <>
            <div className="flex items-center gap-1 min-w-0">
              <span className="text-[10.5px] font-semibold text-slate-100 whitespace-nowrap truncate">
                工具标签库
              </span>
              <span className="font-mono-tabular text-[9.5px] text-cyan-300 shrink-0">
                {filteredTools.length}/{tools.length}
              </span>
            </div>
            <div className="flex items-center gap-0 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                data-testid="studio-left-match-mode-btn"
                title={
                  matchMode === 'all'
                    ? '当前为交集(且)：仅显示同时符合所有已选标签的工具。点击切换为并集(或)'
                    : '当前为并集(或)：显示符合任一已选标签的工具。点击切换为交集(且)'
                }
                onClick={() => setMatchMode((m) => (m === 'all' ? 'any' : 'all'))}
                className={`h-5 px-1.5 rounded-xs border text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap ${
                  matchMode === 'all'
                    ? 'border-sky-500/60 bg-sky-950/60 text-sky-200'
                    : 'border-amber-500/60 bg-amber-950/55 text-amber-200'
                }`}
              >
                {matchMode === 'all' ? '交集·且' : '并集·或'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="studio-left-rail-toggle-btn"
                title="收起为紧凑图标列"
                aria-label="收起工具标签栏"
                onClick={() => setRailExpanded(false)}
                className="w-5 h-5 rounded-xs hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0 p-0 m-0"
              >
                <FullArtUiIcon
                  id="ui_collapse_rail"
                  fallback={<PanelLeftClose className="w-3.5 h-3.5" />}
                  className="w-full h-full"
                />
              </button>
            </div>
          </>
        ) : (
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-left-rail-toggle-btn"
            title="展开多标签组合工具库"
            aria-label="展开工具标签栏"
            onClick={() => setRailExpanded(true)}
            className="w-full h-full p-0 m-0 rounded-none hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <FullArtUiIcon
              id="ui_expand_rail"
              fallback={<PanelLeftOpen className="w-3.5 h-3.5" />}
              className="w-full h-full"
            />
          </button>
        )}
      </div>

      {/* Functional Pointer Mode Switcher stays pinned only when railExpanded; in collapsed mode it scrolls inside PagedScrollContainer so nothing ever clips */}
      {railExpanded && renderPointerSwitcher()}

      {/* Search + Overlapping Combinable Tag Filter Matrix (Expanded Mode) */}
      {railExpanded && (
        <div
          data-testid="studio-left-tag-filters"
          className="p-0 border-b border-slate-800/90 bg-[#080c16] space-y-0 shrink-0"
        >
          {/* Inline Tool Search + Mesh Graph Trigger */}
          <div className="relative flex items-center border-b border-slate-800/80 bg-[#0b101d] h-6 pl-1.5 pr-0 gap-1">
            <Search className="w-3 h-3 text-slate-400 shrink-0" />
            <input
              type="text"
              data-testid="studio-left-tool-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="搜索工具 / 快捷键..."
              aria-label="搜索工具"
              className="flex-1 min-w-0 bg-transparent text-[10px] text-slate-100 placeholder:text-slate-500 outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="清除搜索"
                onClick={() => setSearchQuery('')}
                className="w-4 h-4 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer shrink-0"
              >
                <X className="w-2.5 h-2.5" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-mesh-control="true"
              data-testid="studio-left-mesh-btn"
              title="打开全屏网状搜索与标签关系图谱 [Ctrl+K]"
              aria-label="打开网状关系图谱"
              onClick={() => openSemanticMesh(searchQuery, null)}
              className="h-6 px-1.5 border-l border-slate-800 bg-[#141517] hover:bg-[#EFECE4] hover:text-[#141517] text-[#EFECE4] text-[9px] flex items-center gap-0.5 cursor-pointer whitespace-nowrap shrink-0"
            >
              <Network className="w-2.5 h-2.5 shrink-0" />
              <span>图谱</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-0 text-[9px]">
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-left-tag-all"
              onClick={() => setSelectedTags([])}
              data-active={selectedTags.length === 0 || undefined}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'planet_scale']))}
              className={`h-5 px-1.5 rounded-none border font-mono-tabular cursor-pointer whitespace-nowrap transition-colors ${
                selectedTags.length === 0
                  ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100 font-semibold'
                  : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
              }`}
            >
              全部 ({tools.length})
            </button>
            <div className="flex items-center gap-0">
              {selectedTags.length > 0 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setSelectedTags([])}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger']))}
                  className="h-5 px-1.5 rounded-none border border-slate-800 bg-[#0b101d] text-[9px] text-rose-300 hover:border-rose-400 cursor-pointer whitespace-nowrap"
                >
                  清除 ({selectedTags.length})
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setTagsExpanded((v) => !v)}
                className="h-5 px-1.5 rounded-none border border-slate-800 bg-[#0b101d] text-[9px] text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
              >
                {tagsExpanded ? '收起筛选' : '标签筛选'}
              </button>
            </div>
          </div>

          {tagsExpanded && (
            <div className="grid grid-cols-2 gap-0">
              {TOOL_CATEGORY_TAGS.map((tag) => {
                const active = selectedTags.includes(tag.id);
                const count = tagCounts.get(tag.id) ?? 0;
                const markerProps = buildExplicitButtonMarkerProps([tag.colorHex]);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`studio-left-tag-${tag.id}`}
                    aria-pressed={active}
                    title={`${tag.label} · ${tag.desc}`}
                    onClick={() => toggleTag(tag.id)}
                    {...markerProps}
                    style={{
                      ...markerProps.style,
                      borderColor: active ? tag.colorHex : undefined,
                      backgroundColor: active ? `${tag.colorHex}24` : undefined,
                    }}
                    className={`h-5 px-1 rounded-none border flex items-center justify-between gap-1 cursor-pointer transition-colors min-w-0 ${
                      active
                        ? 'text-white font-semibold'
                        : 'border-slate-800/90 bg-[#0c1220] text-slate-300 hover:border-slate-600 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-1 min-w-0">
                      <span
                        className="w-2 h-2 rounded-[1px] shrink-0"
                        style={{ backgroundColor: tag.colorHex }}
                        aria-hidden="true"
                      />
                      <span className="text-[9.5px] truncate">{tag.shortLabel}</span>
                    </span>
                    <span className="font-mono-tabular text-[8.5px] text-slate-400 shrink-0">
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {selectedTags.length > 0 && (
            <div className="border-t border-slate-800/80 px-1 py-1 space-y-1 bg-[#141517]">
              <div className="flex items-center justify-between gap-1 text-[8.5px] text-slate-400 font-mono-tabular truncate">
                <span className="truncate">
                  {selectedTags
                    .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].shortLabel)
                    .join(matchMode === 'all' ? ' ∩ ' : ' ∪ ')}
                </span>
                <span className="text-cyan-300 shrink-0">{filteredTools.length} 项</span>
              </div>
              {getRelatedTagsForSelection(tools, selectedTags, 4).length > 0 && (
                <div className="flex items-center gap-0.5 flex-wrap text-[8.5px]">
                  <span className="text-[#9A9890] mr-0.5">关联:</span>
                  {getRelatedTagsForSelection(tools, selectedTags, 4).map((rel) => {
                    const meta = TOOL_CATEGORY_TAG_MAP[rel.tagId];
                    return (
                      <button
                        key={rel.tagId}
                        type="button"
                        tabIndex={-1}
                        data-mesh-control="true"
                        onClick={() => toggleTag(rel.tagId)}
                        title={`关联标签 · 共现 ${rel.sharedCount} 个工具`}
                        className="h-4 px-1 border border-[#2E3136] bg-[#1B1D20] hover:border-[#EFECE4] text-[#EFECE4] cursor-pointer whitespace-nowrap"
                      >
                        {meta.shortLabel}·{rel.sharedCount}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Scrollable All-Tools Container (Never truncated; collapsed mode also hosts pointer & quick actions so zero clipping occurs) */}
      <PagedScrollContainer
        axis="vertical"
        outwardSide="right"
        pagerPlacement={railExpanded ? 'footer' : 'ends'}
        scrollStrategy="continuous_px"
        stepPx={96}
        dragToScroll
        dataRadialScrollHost
        testId="studio-left-tool-rail-scroller"
        className={`flex-1 ${railExpanded ? 'min-h-[112px]' : 'min-h-0'} w-full`}
        viewportClassName="p-0 space-y-0"
      >
        {!railExpanded && renderPointerSwitcher()}
        {filteredTools.length === 0 ? (
          <div className="px-1.5 py-3 border border-slate-800 bg-[#0b101d] text-[9.5px] text-slate-400 space-y-1.5 text-center">
            <div>{searchQuery.trim() ? '没有匹配当前关键词的工具' : '当前交集组合暂无同时满足的工具'}</div>
            <div className="flex flex-col gap-1">
              {matchMode === 'all' && selectedTags.length > 1 && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setMatchMode('any')}
                  className="h-6 px-2 rounded-xs border border-amber-500/60 bg-amber-950/40 text-amber-200 cursor-pointer"
                >
                  切换为并集(或)显示 {filterToolsByCategoryTags(tools, selectedTags, 'any').length} 项
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  setSelectedTags([]);
                  setSearchQuery('');
                }}
                className="h-6 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/40 text-cyan-200 cursor-pointer"
              >
                重置显示全部 {tools.length} 个工具
              </button>
            </div>
          </div>
        ) : railExpanded ? (
          <div className="flex flex-col gap-0 w-full">
            {filteredTools.map((t) => {
              const selected = activeTool.id === t.id;
              const tags = getToolCategoryTags(t);
              const markerProps = buildExplicitButtonMarkerProps(getToolButtonMarkerColors(t));
              return (
                <button
                  key={t.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`studio-left-tool-${t.id}`}
                  aria-pressed={selected}
                  title={`${t.name}${t.keyHint ? ` [${t.keyHint}]` : ''} · ${tags
                    .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].label)
                    .join(' / ')} · ${t.desc}`}
                  onClick={() => onSelectTool(t)}
                  {...markerProps}
                  style={{
                    ...markerProps.style,
                    borderColor: selected ? t.attributes.colorHex : undefined,
                    backgroundColor: selected ? `${t.attributes.colorHex}26` : undefined,
                  }}
                  className={`relative h-7 rounded-xs border flex items-center justify-between gap-1 cursor-pointer transition-colors shrink-0 overflow-hidden ${
                    selected
                      ? 'text-white font-semibold'
                      : 'border-slate-800/80 bg-[#0c1220] text-slate-200 hover:border-slate-600 hover:bg-[#11192b]'
                  }`}
                >
                  <span className="flex items-center gap-1 min-w-0 pl-1">
                    {showBtnIcon && (
                      <span
                        className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
                        style={{ color: t.attributes.colorHex }}
                      >
                        <ToolIcon iconName={t.iconName} className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {showBtnText && <span className="text-[10.5px] truncate">{t.name}</span>}
                  </span>
                  <span className="flex items-center gap-0.5 pr-1 shrink-0">
                    {showBtnText && t.keyHint && (
                      <span
                        data-btn-badge="true"
                        className="font-mono-tabular text-[8.5px] px-1 border border-slate-700/80 bg-[#070b14] text-slate-400 rounded-[2px]"
                      >
                        {t.keyHint}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-stretch gap-0 w-full">
            {filteredTools.map((t) => {
              const selected = activeTool.id === t.id;
              const tags = getToolCategoryTags(t);
              const markerProps = buildExplicitButtonMarkerProps(getToolButtonMarkerColors(t));
              return (
                <button
                  key={t.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`studio-left-tool-${t.id}`}
                  aria-pressed={selected}
                  title={`${t.name} · ${tags
                    .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].label)
                    .join(' / ')} · ${t.desc}`}
                  onClick={() => onSelectTool(t)}
                  {...markerProps}
                  style={{
                    ...markerProps.style,
                    borderColor: selected ? t.attributes.colorHex : undefined,
                    backgroundColor: selected ? `${t.attributes.colorHex}29` : undefined,
                  }}
                  className={`relative w-full aspect-square p-0 m-0 rounded-none border flex flex-col items-center justify-center gap-0 cursor-pointer transition-colors shrink-0 ${
                    selected
                      ? 'text-white shadow-sm'
                      : 'border-slate-800/70 bg-[#0d1322] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {showBtnIcon && (
                    <span
                      data-tool-icon-slot="true"
                      className="w-full h-full flex items-center justify-center shrink-0"
                      style={{ color: t.attributes.colorHex }}
                    >
                      <ToolIcon iconName={t.iconName} className="w-full h-full shrink-0" />
                    </span>
                  )}
                  {displayMode === 'text_only' && (
                    <span className="text-[8.5px] leading-none font-medium truncate max-w-[32px]">
                      {t.name.slice(0, 2)}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
        {!railExpanded && (
          <div
            data-testid="studio-left-quick-actions"
            className="border-t border-slate-800 bg-[#0b101d] p-0 m-0 shrink-0 flex flex-col items-stretch gap-0"
          >
            <button
              type="button"
              tabIndex={-1}
              title={config.simPaused ? '恢复物理模拟' : '暂停物理模拟'}
              aria-pressed={config.simPaused}
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              className={`w-full aspect-square p-0 m-0 rounded-none border flex items-center justify-center cursor-pointer ${
                config.simPaused
                  ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                  : 'border-slate-800 bg-[#0d1322] text-slate-300 hover:text-white'
              }`}
            >
              {config.simPaused ? (
                <FullArtUiIcon
                  id="ui_play_sim"
                  fallback={<Play className="w-3.5 h-3.5 shrink-0" />}
                  className="w-full h-full"
                />
              ) : (
                <FullArtUiIcon
                  id="ui_pause_sim"
                  fallback={<Pause className="w-3.5 h-3.5 shrink-0" />}
                  className="w-full h-full"
                />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="打开行星世界地图投影"
              onClick={onToggleMaps}
              className="w-full aspect-square p-0 m-0 rounded-none border border-slate-800 bg-[#0d1322] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_world_map"
                fallback={<MapIcon className="w-3.5 h-3.5 shrink-0" />}
                className="w-full h-full"
              />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-left-director-btn"
              title="直接打开多轨视频导演工作室 [F9]"
              onClick={onToggleDirector}
              className="w-full aspect-square p-0 m-0 rounded-none border border-pink-500/45 bg-pink-950/40 text-pink-200 hover:bg-pink-900/60 flex items-center justify-center cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_director_clap"
                fallback={<Clapperboard className="w-3.5 h-3.5 shrink-0" />}
                className="w-full h-full"
              />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-mesh-control="true"
              data-testid="studio-left-mesh-btn"
              title="打开全屏网状搜索与标签关系图谱 [Ctrl+K]"
              aria-label="打开网状关系图谱"
              onClick={() => openSemanticMesh('', null)}
              className="w-full aspect-square p-0 m-0 rounded-none border border-slate-800 bg-[#0d1322] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_semantic_mesh"
                fallback={<Network className="w-3.5 h-3.5 shrink-0" />}
                className="w-full h-full"
              />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="快速操作菜单 [Q]"
              onClick={() => setQuickPopupOpen(true)}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'layout']))}
              className="w-full aspect-square p-0 m-0 gap-0 rounded-none border border-amber-500/40 bg-amber-950/40 text-amber-300 hover:bg-amber-900/60 flex items-center justify-center cursor-pointer text-[10px]"
            >
              {showBtnIcon && (
                <FullArtUiIcon
                  id="ui_quick_star"
                  fallback={<Star className="w-3.5 h-3.5 shrink-0" />}
                  className="w-full h-full"
                />
              )}
              {displayMode === 'text_only' && <span>Q</span>}
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="剖面切开行星内部"
              onClick={onToggleCutaway}
              data-active={telemetry.interiorCutawayEnabled || undefined}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
              className={`w-full aspect-square p-0 m-0 gap-0 rounded-none border flex items-center justify-center cursor-pointer text-[10px] ${
                telemetry.interiorCutawayEnabled
                  ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                  : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
              }`}
            >
              {showBtnIcon && (
                <FullArtUiIcon
                  id="ui_cutaway_slice"
                  fallback={<Scissors className="w-3.5 h-3.5 shrink-0" />}
                  className="w-full h-full"
                />
              )}
              {displayMode === 'text_only' && <span>剖</span>}
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="显示/隐藏右侧大纲与属性区"
              onClick={() => {
                if (isMobileUi) {
                  setMobileRightDrawerOpen((v) => !v);
                } else {
                  setStudioPrefs((prev) => ({
                    ...prev,
                    propertiesOpen: !prev.propertiesOpen,
                  }));
                }
              }}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'system']))}
              className="w-full aspect-square p-0 m-0 gap-0 rounded-none border border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer text-[10px]"
            >
              {showBtnIcon && (
                <FullArtUiIcon
                  id="ui_right_panel"
                  fallback={<PanelRight className="w-3.5 h-3.5" />}
                  className="w-full h-full"
                />
              )}
              {displayMode === 'text_only' && <span>栏</span>}
            </button>
          </div>
        )}
      </PagedScrollContainer>

      {/* Material Swatches, Brush Quick Controls & Quick Actions (Expanded Mode; scrollable if screen height is short) */}
      {railExpanded && (
        <div
          data-radial-scroll-host="true"
          data-drag-scroll="true"
          data-drag-scroll-axis="vertical"
          data-allow-edge-scroll="true"
          className="border-t border-slate-800 bg-[#080c16] shrink-0 max-h-[42%] overflow-y-auto no-scrollbar"
        >
          <div data-testid="studio-left-materials" className="px-1.5 py-1 border-b border-slate-800/80">
            <div className="flex items-center justify-between text-[9px] text-slate-400 mb-1">
              <span>地表材质</span>
              <span className="text-cyan-200 font-mono-tabular">{activeMaterial.label}</span>
            </div>
            <div className="grid grid-cols-7 gap-0.5">
              {EDITOR_MATERIALS.map((mat) => {
                const isActive = config.material === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    tabIndex={-1}
                    title={`材质：${mat.label}`}
                    aria-label={`材质：${mat.label}`}
                    aria-pressed={isActive}
                    onClick={() => onUpdateConfig({ material: mat.id })}
                    className={`h-5 rounded-none border flex items-center justify-center cursor-pointer transition-colors ${
                      isActive
                        ? 'border-white bg-slate-800'
                        : 'border-slate-800 bg-[#0c1220] hover:border-slate-600'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-[1px]"
                      style={{ backgroundColor: mat.swatch }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div
            data-testid="studio-left-brush-controls"
            className="px-1.5 py-1 space-y-1 text-[9px] font-mono-tabular"
          >
            <div className="flex items-center gap-1">
              <span className="text-slate-400 w-7 shrink-0">半径</span>
              <button
                type="button"
                tabIndex={-1}
                aria-label="减小笔刷半径"
                onClick={() =>
                  onUpdateConfig({ brushRadius: Math.max(0.5, Number((config.brushRadius - 0.5).toFixed(1))) })
                }
                className="w-4 h-4 border border-slate-800 bg-[#0c1220] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Minus className="w-2.5 h-2.5" />
              </button>
              <input
                type="range"
                min={0.5}
                max={maxBrushRadius}
                step={0.1}
                aria-label="笔刷半径"
                value={Math.max(0.5, Math.min(maxBrushRadius, config.brushRadius))}
                onChange={(e) => onUpdateConfig({ brushRadius: parseFloat(e.target.value) })}
                className="flex-1 min-w-0 h-1 accent-cyan-400 cursor-pointer"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label="增大笔刷半径"
                onClick={() =>
                  onUpdateConfig({
                    brushRadius: Math.min(maxBrushRadius, Number((config.brushRadius + 0.5).toFixed(1))),
                  })
                }
                className="w-4 h-4 border border-slate-800 bg-[#0c1220] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Plus className="w-2.5 h-2.5" />
              </button>
              <span className="w-7 text-right text-slate-200 shrink-0">
                {config.brushRadius.toFixed(1)}
              </span>
            </div>

            <div className="flex items-center gap-1">
              <span className="text-slate-400 w-7 shrink-0">强度</span>
              <button
                type="button"
                tabIndex={-1}
                aria-label="减小作用强度"
                onClick={() =>
                  onUpdateConfig({ brushStrength: Math.max(0.2, Number((config.brushStrength - 0.2).toFixed(2))) })
                }
                className="w-4 h-4 border border-slate-800 bg-[#0c1220] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Minus className="w-2.5 h-2.5" />
              </button>
              <input
                type="range"
                min={0.2}
                max={8.0}
                step={0.1}
                aria-label="作用强度"
                value={Math.max(0.2, Math.min(8.0, config.brushStrength))}
                onChange={(e) => onUpdateConfig({ brushStrength: parseFloat(e.target.value) })}
                className="flex-1 min-w-0 h-1 accent-amber-400 cursor-pointer"
              />
              <button
                type="button"
                tabIndex={-1}
                aria-label="增大作用强度"
                onClick={() =>
                  onUpdateConfig({ brushStrength: Math.min(8.0, Number((config.brushStrength + 0.2).toFixed(2))) })
                }
                className="w-4 h-4 border border-slate-800 bg-[#0c1220] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <Plus className="w-2.5 h-2.5" />
              </button>
              <span className="w-7 text-right text-slate-200 shrink-0">
                {config.brushStrength.toFixed(1)}
              </span>
            </div>
          </div>
          {/* Bottom Rail Quick Actions (Expanded Mode) */}
          <div
            data-testid="studio-left-quick-actions"
            className="border-t border-slate-800 bg-[#0b101d] p-0 m-0 shrink-0 flex flex-col gap-0"
          >
            <div className="grid grid-cols-4 gap-0 border-b border-slate-800/80">
              <button
                type="button"
                tabIndex={-1}
                title="撤销 [Ctrl+Z]"
                disabled={!telemetry.canUndo}
                onClick={onUndo}
                className="h-6 rounded-none border-r border-slate-800/80 bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer"
              >
                <Undo2 className="w-3 h-3 shrink-0" />
                <span>撤销</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="重做 [Ctrl+Y]"
                disabled={!telemetry.canRedo}
                onClick={onRedo}
                className="h-6 rounded-none border-r border-slate-800/80 bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800 disabled:opacity-35 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer"
              >
                <Redo2 className="w-3 h-3 shrink-0" />
                <span>重做</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title={config.simPaused ? '恢复物理模拟' : '暂停物理模拟'}
                aria-pressed={config.simPaused}
                onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                className={`h-6 rounded-none border-r border-slate-800/80 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer ${
                  config.simPaused
                    ? 'bg-amber-950/70 text-amber-200'
                    : 'bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                {config.simPaused ? <Play className="w-3 h-3 shrink-0" /> : <Pause className="w-3 h-3 shrink-0" />}
                <span>{config.simPaused ? '运行' : '暂停'}</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="聚焦相机到指针目标"
                onClick={onFocusCamera}
                className="h-6 rounded-none bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer"
              >
                <Compass className="w-3 h-3 shrink-0" />
                <span>聚焦</span>
              </button>
            </div>

            <div className="grid grid-cols-4 gap-0 border-b border-slate-800/80">
              <button
                type="button"
                tabIndex={-1}
                title="切换网格线框叠加"
                aria-pressed={config.wireframe}
                onClick={() => onUpdateConfig({ wireframe: !config.wireframe })}
                className={`h-6 rounded-none border-r border-slate-800/80 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer ${
                  config.wireframe
                    ? 'bg-cyan-950/70 text-cyan-200'
                    : 'bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Grid className="w-3 h-3 shrink-0" />
                <span>线框</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="切换经纬坐标网"
                aria-pressed={config.showCoordGrid}
                onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
                className={`h-6 rounded-none border-r border-slate-800/80 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer ${
                  config.showCoordGrid
                    ? 'bg-cyan-950/70 text-cyan-200'
                    : 'bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Globe2 className="w-3 h-3 shrink-0" />
                <span>经纬</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="打开行星世界地图投影"
                onClick={onToggleMaps}
                className="h-6 rounded-none border-r border-slate-800/80 bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer"
              >
                <MapIcon className="w-3 h-3 shrink-0" />
                <span>地图</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="快速高分辨率抓拍"
                onClick={onQuickScreenshot}
                className="h-6 rounded-none bg-[#0c1220] text-slate-300 hover:text-white hover:bg-slate-800 flex items-center justify-center gap-0.5 text-[9.5px] cursor-pointer"
              >
                <Aperture className="w-3 h-3 shrink-0" />
                <span>截屏</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-0">
              <button
                type="button"
                tabIndex={-1}
                title="快速操作菜单 [Q]"
                onClick={() => setQuickPopupOpen(true)}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'layout']))}
                className="flex-1 h-7 gap-0.5 rounded-none border border-amber-500/40 bg-amber-950/40 text-amber-300 hover:bg-amber-900/60 flex items-center justify-center cursor-pointer text-[9.5px] whitespace-nowrap"
              >
                {showBtnIcon && <Star className="w-3 h-3 shrink-0" />}
                {showBtnText && <span>快捷</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="studio-left-director-btn"
                title="直接打开多轨视频导演工作室 [F9]"
                onClick={onToggleDirector}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'sim']))}
                className="flex-1 h-7 gap-0.5 rounded-none border border-pink-500/45 bg-pink-950/40 text-pink-200 hover:bg-pink-900/60 flex items-center justify-center cursor-pointer text-[9.5px] whitespace-nowrap"
              >
                {showBtnIcon && <Clapperboard className="w-3 h-3 shrink-0" />}
                {showBtnText && <span>导演</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="剖面切开行星内部"
                onClick={onToggleCutaway}
                data-active={telemetry.interiorCutawayEnabled || undefined}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
                className={`flex-1 h-7 gap-0.5 rounded-none border flex items-center justify-center cursor-pointer text-[9.5px] whitespace-nowrap ${
                  telemetry.interiorCutawayEnabled
                    ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                }`}
              >
                {showBtnIcon && <Scissors className="w-3 h-3 shrink-0" />}
                {showBtnText && <span>剖切</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="显示/隐藏右侧大纲与属性区"
                onClick={() => {
                  if (isMobileUi) {
                    setMobileRightDrawerOpen((v) => !v);
                  } else {
                    setStudioPrefs((prev) => ({
                      ...prev,
                      propertiesOpen: !prev.propertiesOpen,
                    }));
                  }
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'system']))}
                className="h-7 w-7 rounded-none border border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0 text-[9.5px]"
              >
                {showBtnIcon && (
                  <FullArtUiIcon
                    id="ui_right_panel"
                    fallback={<PanelRight className="w-3 h-3" />}
                    className="w-full h-full"
                  />
                )}
                {displayMode === 'text_only' && <span>栏</span>}
              </button>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
};

export const StudioProViewportHeader: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const {
    input,
    activePreset,
    studioPrefs,
    setStudioPrefs,
    viewportFrameRect,
    openViewportPopover,
    setOpenViewportPopover,
    setMobileRightDrawerOpen,
  } = ctrl;
  const {
    telemetry,
    config,
    isMobileUi,
    stageBoxSize,
    onUpdateConfig,
    onChangeUiLayoutMode,
    onToggleCutaway,
  } = input;

  const displayMode: UiButtonDisplayMode = input.buttonDisplayMode ?? 'both';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const isIconOnly = displayMode === 'icon_only';

  const resScaleLabel = formatResolutionScalePct(config.renderResolutionScale);
  const ddaSteps = clampDdaMaxSteps(config.ddaMaxSteps);
  const smoothAlgo = resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm);
  const blockyAlgo = resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm);
  const fluidStyle = resolveFluidRenderStyle(config.fluidRenderStyle);
  const paneCount = studioPrefs.viewportPanes.length;
  const triViewActive = isTriViewQuadActive(studioPrefs.viewportPanes);

  const activeAlgoShort =
    config.terrainRenderMode === 'blocky'
      ? blockyAlgo === 'gpu_dda'
        ? `DDA ${ddaSteps}步`
        : getBlockyRenderMeta(blockyAlgo).shortLabel
      : `${getSmoothMeshMeta(smoothAlgo).shortLabel} · ${getFluidRenderMeta(fluidStyle).shortLabel}`;

  const activeOverlayLabel =
    OVERLAY_COMPACT.find((o) => o.id === config.terrainOverlay)?.label ?? '材质';

  const cssW = viewportFrameRect.width || stageBoxSize.width || 0;
  const cssH = viewportFrameRect.height || stageBoxSize.height || 0;

  return (
    <div
      data-testid="studio-viewport-subheader"
      data-studio-vp-popover-host="true"
      className="shrink-0 min-h-[30px] border-b border-slate-800/90 bg-[#080c16] px-2 py-1 flex items-center text-[11px]"
    >
      <PagedScrollContainer
        axis="horizontal"
        outwardSide="bottom"
        pagerPlacement="ends"
        testId="studio-viewport-subheader-scroller"
        className="flex-1 min-w-0"
        viewportClassName="flex items-center justify-between gap-2"
      >
      {/* Left: Workspace Mode + Frame Aspect Modes + Multi-Viewport Controls + Live CSS/GPU Size */}
      <div className="flex items-center gap-1.5 min-w-0 shrink-0">
        <span className="px-1.5 py-0.5 rounded-xs border border-slate-700 bg-[#0d1424] text-sky-200 font-medium whitespace-nowrap">
          {activePreset.label}
        </span>

        <div
          className="flex items-center rounded-xs border border-slate-800 bg-[#050911] p-0 gap-0 shrink-0"
          title="切换视口画幅与边框尺寸模式（自由模式下可拖拽边框/底角缩放）"
        >
          {STUDIO_VIEWPORT_FRAME_MODES.map((m) => {
            const active = studioPrefs.viewportFrameMode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                tabIndex={-1}
                data-testid={`studio-vp-frame-${m.id}`}
                title={m.desc}
                onClick={() =>
                  setStudioPrefs((prev) => ({
                    ...prev,
                    viewportFrameMode: m.id,
                    ...(m.id === 'fill'
                      ? { viewportCustomWidthPx: null, viewportCustomHeightPx: null }
                      : m.id === 'free' &&
                          (!prev.viewportCustomWidthPx || !prev.viewportCustomHeightPx)
                        ? {
                            viewportCustomWidthPx: cssW > 0 ? cssW : null,
                            viewportCustomHeightPx: cssH > 0 ? cssH : null,
                          }
                        : {}),
                  }))
                }
                data-active={active || undefined}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'camera']))}
                className={`h-5 px-1.5 rounded-xs text-[10px] cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'bg-sky-600/85 text-white font-semibold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {m.label}
              </button>
            );
          })}
        </div>

        {/* Multi-Viewport + One-Click Tri-View 4-Pane Controls */}
        <div
          className="flex items-center rounded-xs border border-slate-800 bg-[#050911] p-0 gap-0 shrink-0"
          title="分屏多视口布局：一键四分块三视图或自由添加更多辅助正交/透视视口"
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-vp-btn-quad-triview"
            aria-pressed={triViewActive}
            aria-label="三视图四分屏"
            title="一键开启/关闭 4 分块三视图 (主透视 + 顶视+Y + 前视+Z + 右视+X)"
            onClick={() =>
              setStudioPrefs((prev) => {
                const nextPanes = isTriViewQuadActive(prev.viewportPanes)
                  ? createSingleViewportPanes()
                  : createTriViewQuadPanes();
                return {
                  ...prev,
                  viewportPanes: nextPanes,
                  activeViewportPaneId: nextPanes[0].id,
                };
              })
            }
            className={`h-5 px-1.5 rounded-xs text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
              triViewActive
                ? 'bg-cyan-600/85 text-white font-semibold'
                : 'text-cyan-200 hover:bg-slate-800/80'
            }`}
          >
            {showBtnIcon && (
              <FullArtUiIcon
                id="ui_layout_grid"
                fallback={<LayoutGrid className="w-3 h-3 shrink-0" />}
                className="w-4 h-4 shrink-0"
              />
            )}
            {showBtnText && <span>三视图[4]</span>}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-vp-btn-add-pane"
            disabled={paneCount >= MAX_VIEWPORT_PANES}
            aria-label="添加视口"
            title={`添加一个新视口分块 (当前 ${paneCount}/${MAX_VIEWPORT_PANES})`}
            onClick={() =>
              setStudioPrefs((prev) => {
                const nextPanes = addViewportPane(prev.viewportPanes);
                const newest = nextPanes[nextPanes.length - 1];
                return {
                  ...prev,
                  viewportPanes: nextPanes,
                  activeViewportPaneId: newest.id,
                };
              })
            }
            className="h-5 px-1.5 rounded-xs text-[10px] text-slate-200 hover:bg-slate-800/80 disabled:opacity-40 flex items-center gap-0.5 cursor-pointer whitespace-nowrap"
          >
            {showBtnIcon && (
              <FullArtUiIcon
                id="ui_plus_add"
                fallback={<Plus className="w-2.5 h-2.5 shrink-0" />}
                className="w-4 h-4 shrink-0"
              />
            )}
            {showBtnText && <span>添加视口</span>}
          </button>

          {paneCount > 1 && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-vp-btn-single-pane"
              title="恢复单主视口"
              onClick={() =>
                setStudioPrefs((prev) => {
                  const single = createSingleViewportPanes();
                  return {
                    ...prev,
                    viewportPanes: single,
                    activeViewportPaneId: single[0].id,
                  };
                })
              }
              className="h-5 px-1 rounded-xs font-mono-tabular text-[9.5px] text-amber-300 hover:bg-slate-800/80 cursor-pointer whitespace-nowrap"
            >
              {paneCount}分屏 · 单视口
            </button>
          )}
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-testid="studio-vp-size-chip"
          title="点击打开视口尺寸与内部渲染分辨率面板"
          onClick={() =>
            setOpenViewportPopover((prev) => (prev === 'resolution' ? null : 'resolution'))
          }
          className={`h-5 px-1.5 rounded-xs border font-mono-tabular text-[10px] hidden md:flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            openViewportPopover === 'resolution'
              ? 'border-sky-400 bg-sky-950/80 text-sky-100'
              : 'border-slate-800 bg-[#0b101d] text-slate-300 hover:border-slate-600'
          }`}
        >
          {showBtnIcon && (
            <FullArtUiIcon
              id="ui_maximize_vp"
              fallback={<Maximize2 className="w-2.5 h-2.5 text-sky-400 shrink-0" />}
              className="w-4 h-4 shrink-0"
            />
          )}
          <span>
            {cssW}×{cssH}
          </span>
          <span className="text-slate-600">·</span>
          <span className="text-cyan-300">
            GPU {telemetry.perf.canvasWidth}×{telemetry.perf.canvasHeight}
          </span>
        </button>
      </div>

      {/* Right: In-Viewport Popover Launchers (Resolution, Algorithm, Visualization) + Quick Overlays */}
      <div className="flex items-center gap-0 shrink-0">
        <button
          type="button"
          tabIndex={-1}
          data-testid="studio-vp-btn-resolution"
          aria-label="分辨率"
          title="配置视口内部渲染分辨率比例 (支持低至 0.001% 超采样/降采样) 与视口像素尺寸"
          onClick={() =>
            setOpenViewportPopover((prev) => (prev === 'resolution' ? null : 'resolution'))
          }
          data-active={openViewportPopover === 'resolution' || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'system']))}
          className={`h-5 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            openViewportPopover === 'resolution'
              ? 'border-sky-400 bg-sky-950/85 text-white font-semibold'
              : 'border-slate-700/80 bg-[#0c1220] text-sky-200 hover:border-sky-400'
          }`}
        >
          {showBtnIcon && <Monitor className="w-3 h-3 text-sky-400 shrink-0" />}
          {showBtnText && <span>分辨率</span>}
          {showBtnText && <span className="font-mono-tabular text-sky-300">{resScaleLabel}</span>}
          {!isIconOnly && showBtnIcon && <ChevronDown className="w-2.5 h-2.5 text-slate-400" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="studio-vp-btn-algorithm"
          aria-label="算法"
          title="直接在视口切换地形/流体渲染算法并调节 DDA 步数、质心松弛与 SSFR 等参数"
          onClick={() =>
            setOpenViewportPopover((prev) => (prev === 'algorithm' ? null : 'algorithm'))
          }
          data-active={openViewportPopover === 'algorithm' || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'material']))}
          className={`h-5 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            openViewportPopover === 'algorithm'
              ? 'border-emerald-400 bg-emerald-950/85 text-white font-semibold'
              : 'border-slate-700/80 bg-[#0c1220] text-emerald-200 hover:border-emerald-400'
          }`}
        >
          {showBtnIcon && <Cpu className="w-3 h-3 text-emerald-400 shrink-0" />}
          {showBtnText && <span>算法</span>}
          {showBtnText && (
            <span
              className={`font-mono-tabular text-emerald-300 max-w-[120px] truncate ${
                displayMode === 'text_only' ? 'inline' : 'hidden sm:inline'
              }`}
            >
              {activeAlgoShort}
            </span>
          )}
          {!isIconOnly && showBtnIcon && <ChevronDown className="w-2.5 h-2.5 text-slate-400" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="studio-vp-btn-visuals"
          aria-label="可视化"
          title="直接在视口切换物理场可视化着色、线框、体素棱边、矢量场与剖切叠加"
          onClick={() =>
            setOpenViewportPopover((prev) => (prev === 'visuals' ? null : 'visuals'))
          }
          data-active={openViewportPopover === 'visuals' || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'probe', 'sim']))}
          className={`h-5 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            openViewportPopover === 'visuals'
              ? 'border-amber-400 bg-amber-950/85 text-white font-semibold'
              : 'border-slate-700/80 bg-[#0c1220] text-amber-200 hover:border-amber-400'
          }`}
        >
          {showBtnIcon && <Eye className="w-3 h-3 text-amber-400 shrink-0" />}
          {showBtnText && <span>可视化</span>}
          {showBtnText && (
            <span className={displayMode === 'text_only' ? 'text-amber-300 inline' : 'text-amber-300 hidden md:inline'}>
              {activeOverlayLabel}
            </span>
          )}
          {!isIconOnly && showBtnIcon && <ChevronDown className="w-2.5 h-2.5 text-slate-400" />}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="studio-vp-btn-compound-eye"
          aria-label="复眼"
          title="调节真实多视点生物复眼相机参数：小眼数量、微分辨率、角度分布、视差与晶状体畸变"
          onClick={() =>
            setOpenViewportPopover((prev) => (prev === 'compound_eye' ? null : 'compound_eye'))
          }
          data-active={openViewportPopover === 'compound_eye' || config.cameraMode === 'compoundEye' || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'render', 'probe']))}
          className={`h-5 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
            openViewportPopover === 'compound_eye' || config.cameraMode === 'compoundEye'
              ? 'border-amber-400 bg-amber-950/85 text-amber-100 font-semibold'
              : 'border-slate-700/80 bg-[#0c1220] text-slate-300 hover:border-amber-400'
          }`}
        >
          {showBtnIcon && <Aperture className="w-3 h-3 text-amber-400 shrink-0" />}
          {showBtnText && <span>复眼</span>}
          {showBtnText && config.cameraMode === 'compoundEye' && (
            <span className="font-mono-tabular text-amber-300 hidden md:inline">
              {telemetry.compoundEyeActualFacets ?? config.compoundEye?.ommatidiaCount ?? 180}×
              {telemetry.compoundEyeCellRes ?? config.compoundEye?.cellResolution ?? 22}px
            </span>
          )}
          {!isIconOnly && showBtnIcon && <ChevronDown className="w-2.5 h-2.5 text-slate-400" />}
        </button>

        {input.pointerPrefs && (() => {
          const ptrVis = resolveEffectivePointerVisual(input.pointerPrefs.presetId, input.activeTool);
          const ptrMarkerProps = buildExplicitButtonMarkerProps(
            getPointerButtonMarkerColors(ptrVis.preset),
          );
          return (
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-vp-btn-pointer"
              aria-label="指针"
              title="切换相机/破坏/测绘/星空/UI与WebGPU调试指针（支持多标签组合色彩分类）"
              onClick={() =>
                setOpenViewportPopover((prev) => (prev === 'pointer' ? null : 'pointer'))
              }
              data-active={openViewportPopover === 'pointer' || undefined}
              {...ptrMarkerProps}
              style={{
                ...ptrMarkerProps.style,
                borderColor:
                  openViewportPopover === 'pointer' || ptrVis.preset.id !== 'auto_tool'
                    ? ptrVis.primaryColor
                    : undefined,
                backgroundColor:
                  openViewportPopover === 'pointer' ? `${ptrVis.primaryColor}26` : undefined,
              }}
              className={`h-5 px-2 rounded-xs border text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                openViewportPopover === 'pointer'
                  ? 'text-white font-semibold'
                  : 'border-slate-700/80 bg-[#0c1220] text-slate-200 hover:border-cyan-400'
              }`}
            >
              {showBtnIcon && (
                <span style={{ color: ptrVis.primaryColor }} className="shrink-0">
                  <PointerPresetIcon presetId={ptrVis.preset.id} className="w-3 h-3" />
                </span>
              )}
              {showBtnText && <span>指针</span>}
              {showBtnText && (
                <span
                  className={`font-mono-tabular ${displayMode === 'text_only' ? 'inline' : 'hidden sm:inline'}`}
                  style={{ color: ptrVis.primaryColor }}
                >
                  {ptrVis.preset.shortLabel}
                </span>
              )}
              {!isIconOnly && showBtnIcon && <ChevronDown className="w-2.5 h-2.5 text-slate-400" />}
            </button>
          );
        })()}

        <span className="h-3.5 w-px bg-slate-800 mx-0.5" aria-hidden="true" />

        <button
          type="button"
          tabIndex={-1}
          aria-label="坐标网格"
          title="显示/隐藏坐标网格"
          onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
          className={`h-5 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 text-[10px] whitespace-nowrap ${
            displayMode === 'text_only' ? 'px-1.5' : 'w-6'
          } ${
            config.showCoordGrid
              ? 'border-teal-400 bg-teal-950/70 text-teal-200'
              : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon && <Grid className="w-3 h-3" />}
          {displayMode === 'text_only' && <span>网格</span>}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="体素棱边"
          title="体素棱边轮廓线"
          onClick={() => onUpdateConfig({ voxelEdges: !config.voxelEdges })}
          className={`h-5 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 text-[10px] whitespace-nowrap ${
            displayMode === 'text_only' ? 'px-1.5' : 'w-6'
          } ${
            config.voxelEdges
              ? 'border-sky-400 bg-sky-950/70 text-sky-200'
              : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon && <Box className="w-3 h-3" />}
          {displayMode === 'text_only' && <span>棱边</span>}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="线框拓扑模式"
          title="线框拓扑模式"
          onClick={() => onUpdateConfig({ wireframe: !config.wireframe })}
          className={`h-5 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-6 px-0' : 'px-1.5'
          } ${
            config.wireframe
              ? 'border-purple-400 bg-purple-950/75 text-purple-100'
              : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon && <Layers className="w-3 h-3" />}
          {showBtnText && <span>线框</span>}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="重力矢量"
          title="显示重力矢量箭头 [G]"
          onClick={() => onUpdateConfig({ showGravityVectors: !config.showGravityVectors })}
          className={`h-5 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 text-[10px] whitespace-nowrap ${
            displayMode === 'text_only' ? 'px-1.5' : 'w-6'
          } ${
            config.showGravityVectors
              ? 'border-amber-400 bg-amber-950/70 text-amber-200'
              : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon && <Magnet className="w-3 h-3" />}
          {displayMode === 'text_only' && <span>重力</span>}
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="四象限剖切"
          title="四象限内部剖面切开"
          onClick={onToggleCutaway}
          className={`h-5 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 text-[10px] whitespace-nowrap ${
            displayMode === 'text_only' ? 'px-1.5' : 'w-6'
          } ${
            telemetry.interiorCutawayEnabled
              ? 'border-amber-400 bg-amber-950/70 text-amber-200'
              : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon && <Scissors className="w-3 h-3" />}
          {displayMode === 'text_only' && <span>剖切</span>}
        </button>
        <button
          type="button"
          tabIndex={-1}
          data-testid="studio-vp-btn-compact-hud"
          aria-label="视口角标精简"
          title={studioPrefs.viewportHudCompact ? '恢复完整视口角标显示' : '精简视口角标，突显纯净画面'}
          onClick={() =>
            setStudioPrefs((prev) => ({
              ...prev,
              viewportHudCompact: !prev.viewportHudCompact,
            }))
          }
          className={`h-5 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 text-[10px] whitespace-nowrap ${
            displayMode === 'text_only' ? 'px-1.5' : 'w-6'
          } ${
            studioPrefs.viewportHudCompact
              ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
              : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon &&
            (studioPrefs.viewportHudCompact ? (
              <EyeOff className="w-3 h-3" />
            ) : (
              <Eye className="w-3 h-3" />
            ))}
          {displayMode === 'text_only' && <span>角标</span>}
        </button>

        {isMobileUi && (
          <>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setMobileRightDrawerOpen((v) => !v)}
              className="h-5 px-1.5 rounded-xs border border-sky-500/50 bg-sky-950/60 text-[10px] text-sky-100 cursor-pointer whitespace-nowrap"
            >
              属性栏
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onChangeUiLayoutMode('workstation')}
              className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#0b101d] text-[10px] text-slate-200 cursor-pointer whitespace-nowrap"
            >
              切工作台
            </button>
          </>
        )}
      </div>
      </PagedScrollContainer>
    </div>
  );
};

export const StudioProViewportOverlays: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const {
    input,
    studioPrefs,
    setStudioPrefs,
    viewportFrameRect,
    openViewportPopover,
    setOpenViewportPopover,
    viewportDragActive,
  } = ctrl;
  const {
    telemetry,
    config,
    benchmarkCount,
    touchEnabled,
    stageBoxSize,
    onUpdateConfig,
    onChangeQualityPreset,
    onFocusCamera,
    onToggleTouch,
    onToggleCutaway,
  } = input;

  const isBlocky = config.terrainRenderMode === 'blocky';
  const smoothAlgo = resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm);
  const blockyAlgo = resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm);
  const fluidStyle = resolveFluidRenderStyle(config.fluidRenderStyle);
  const smoothScale = clampFluidSmoothScale(config.fluidSmoothScale);
  const resScale = clampRenderResolutionScale(config.renderResolutionScale);
  const ddaMaxSteps = clampDdaMaxSteps(config.ddaMaxSteps);
  const ddaThreshold = clampDdaDensityThreshold(config.ddaDensityThreshold);
  const voxelEdgeWidth = clampVoxelEdgeWidth(config.voxelEdgeWidth);
  const snRelax = clampSurfaceNetsRelaxation(config.surfaceNetsRelaxation);
  const isoLevel = clampIsoSurfaceLevel(config.isoSurfaceLevel);
  const ssfrBlur = clampSsfrBlurRadius(config.ssfrBlurRadius);
  const metaballIso = clampMetaballIsoLevel(config.metaballIsoLevel);

  const stageMaxW = Math.max(220, stageBoxSize.width || 1920);
  const stageMaxH = Math.max(180, stageBoxSize.height || 1080);
  const frameW = viewportFrameRect.width || stageBoxSize.width || 0;
  const frameH = viewportFrameRect.height || stageBoxSize.height || 0;

  return (
    <>
      {/* Top-Left Compact Camera & Telemetry Readout */}
      {!studioPrefs.viewportHudCompact ? (
        <div className="pointer-events-none absolute top-2.5 left-3 z-[14] text-[11px] leading-tight text-slate-200/90 drop-shadow">
          <div className="font-medium text-white flex items-center gap-1.5">
            <span>
              {CAMERA_MODES_COMPACT.find((c) => c.id === config.cameraMode)?.label ?? config.cameraMode}
            </span>
            <span className="font-mono-tabular text-[10px] text-cyan-300/90">
              {telemetry.perf.canvasWidth}×{telemetry.perf.canvasHeight} · {formatResolutionScalePct(resScale)}
            </span>
          </div>
          <div className="font-mono-tabular text-[10px] text-slate-300/90 mt-0.5">
            ({benchmarkCount}) 控制点 · {telemetry.playerLatDeg.toFixed(1)}°,{' '}
            {telemetry.playerLonDeg.toFixed(1)}° · {telemetry.localTempC.toFixed(1)}°C
          </div>
        </div>
      ) : (
        <div className="pointer-events-none absolute top-2 left-2.5 z-[14] font-mono-tabular text-[10px] text-slate-300/80 drop-shadow">
          {telemetry.perf.fps.toFixed(0)} FPS · {telemetry.perf.canvasWidth}×{telemetry.perf.canvasHeight}
        </div>
      )}

      {/* Live Drag Resize Dimension Pill */}
      {viewportDragActive && (
        <div
          data-testid="studio-vp-drag-size-badge"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[30] px-2.5 py-1 rounded-xs border border-sky-400/85 bg-[#050a14]/90 font-mono-tabular text-xs font-semibold text-sky-100 shadow-lg"
        >
          {frameW} × {frameH} px
        </div>
      )}

      {/* Bottom-Left Quick Focus / Virtual Stick */}
      {!studioPrefs.viewportHudCompact && (
        <div className="absolute bottom-2.5 left-3 z-[14] flex items-center gap-1">
          <button
            type="button"
            tabIndex={-1}
            onClick={onFocusCamera}
            className="h-6 px-2 rounded-xs border border-slate-700/80 bg-[#080c15]/80 hover:border-sky-400 text-[10px] text-slate-200 cursor-pointer backdrop-blur-xs whitespace-nowrap"
          >
            对焦 [F]
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={onToggleTouch}
            className={`h-6 px-2 rounded-xs border text-[10px] cursor-pointer backdrop-blur-xs whitespace-nowrap ${
              touchEnabled
                ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                : 'border-slate-700/80 bg-[#080c15]/80 text-slate-300 hover:text-white'
            }`}
          >
            虚拟摇杆
          </button>
        </div>
      )}

      {/* IN-VIEWPORT FLOATING CONFIGURATION POPOVERS */}
      {openViewportPopover === 'resolution' && (
        <div
          data-testid="studio-vp-popover-resolution"
          data-ui-viewport-shield="true"
          data-studio-vp-popover-host="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 z-[28] w-[356px] max-w-[calc(100%-16px)] max-h-[calc(100%-16px)] overflow-y-auto rounded-xs border border-sky-500/45 bg-[#080e1b]/95 backdrop-blur-md shadow-2xl p-3 space-y-2.5 text-[11px] text-slate-200"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Monitor className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>视口窗口与渲染分辨率</span>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setOpenViewportPopover(null)}
              className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Viewport Frame Size & Drag Controls */}
          <div className="space-y-1.5 rounded-xs border border-slate-800 bg-[#060a14] p-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-400">视口画幅模式与大小拖拽</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={() =>
                  setStudioPrefs((prev) => ({
                    ...prev,
                    viewportFrameMode: 'fill',
                    viewportCustomWidthPx: null,
                    viewportCustomHeightPx: null,
                  }))
                }
                className="text-[10px] text-sky-300 hover:text-white underline cursor-pointer"
              >
                重置铺满
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {STUDIO_VIEWPORT_FRAME_MODES.map((m) => {
                const active = studioPrefs.viewportFrameMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    tabIndex={-1}
                    title={m.desc}
                    onClick={() =>
                      setStudioPrefs((prev) => ({
                        ...prev,
                        viewportFrameMode: m.id,
                        ...(m.id === 'fill'
                          ? { viewportCustomWidthPx: null, viewportCustomHeightPx: null }
                          : m.id === 'free' &&
                              (!prev.viewportCustomWidthPx || !prev.viewportCustomHeightPx)
                            ? {
                                viewportCustomWidthPx: frameW || null,
                                viewportCustomHeightPx: frameH || null,
                              }
                            : {}),
                      }))
                    }
                    className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                      active
                        ? 'border-sky-400 bg-sky-950/85 text-white font-semibold'
                        : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2 pt-0.5">
              <label className="space-y-0.5">
                <span className="text-[9.5px] text-slate-400 block">视口宽度 (px)</span>
                <NumericCadInput
                  value={frameW}
                  integer
                  unit="px"
                  minValid={Math.min(220, stageMaxW)}
                  maxValid={stageMaxW}
                  ariaLabel="视口宽度像素"
                  testId="studio-vp-input-width"
                  onChangeValue={(w) =>
                    setStudioPrefs((prev) => ({
                      ...prev,
                      viewportFrameMode: 'free',
                      viewportCustomWidthPx: Math.round(w),
                      viewportCustomHeightPx: prev.viewportCustomHeightPx ?? (frameH || stageMaxH),
                    }))
                  }
                />
              </label>
              <label className="space-y-0.5">
                <span className="text-[9.5px] text-slate-400 block">视口高度 (px)</span>
                <NumericCadInput
                  value={frameH}
                  integer
                  unit="px"
                  minValid={Math.min(180, stageMaxH)}
                  maxValid={stageMaxH}
                  ariaLabel="视口高度像素"
                  testId="studio-vp-input-height"
                  onChangeValue={(h) =>
                    setStudioPrefs((prev) => ({
                      ...prev,
                      viewportFrameMode: 'free',
                      viewportCustomWidthPx: prev.viewportCustomWidthPx ?? (frameW || stageMaxW),
                      viewportCustomHeightPx: Math.round(h),
                    }))
                  }
                />
              </label>
            </div>
            <p className="text-[9.5px] text-slate-500">
              提示：直接拖拽三维视口右边缘、底边缘或右下角手柄可实时调节视口尺寸，双击手柄重置铺满。
            </p>
          </div>

          {/* Internal Render Resolution Scale (Down to 0.001% .. 200%) */}
          <div className="space-y-1.5 rounded-xs border border-slate-800 bg-[#060a14] p-2">
            <div className="flex items-center justify-between">
              <span className="text-[10px] text-slate-300 font-medium">
                内部渲染分辨率倍率 (最低支持 0.0001%)
              </span>
              <span className="font-mono-tabular text-[11px] font-semibold text-sky-300">
                {formatResolutionScalePct(resScale)}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {RENDER_RESOLUTION_PRESETS.map((p) => {
                const isNear =
                  Math.abs(Math.log10(Math.max(1e-6, resScale)) - Math.log10(p.scale)) < 0.08;
                return (
                  <button
                    key={p.scale}
                    type="button"
                    tabIndex={-1}
                    data-testid={`studio-vp-res-preset-${p.label}`}
                    onClick={() => onUpdateConfig({ renderResolutionScale: p.scale })}
                    className={`h-6 rounded-xs border text-[10px] font-mono-tabular cursor-pointer whitespace-nowrap ${
                      isNear
                        ? 'border-sky-400 bg-sky-950/85 text-sky-100 font-semibold'
                        : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>
            <NumericCadInput
              value={Number((resScale * 100).toPrecision(6))}
              minValid={0.0001}
              maxValid={200}
              sliderMin={0.001}
              sliderMax={200}
              sliderScale="log"
              unit="%"
              ariaLabel="视口渲染分辨率百分比"
              testId="studio-vp-res-input"
              onChangeValue={(pct) =>
                onUpdateConfig({ renderResolutionScale: clampRenderResolutionScale(pct / 100) })
              }
            />
            <label className="flex items-center justify-between gap-2 pt-1 cursor-pointer select-none">
              <span className="text-[10px] text-slate-300">FPS 压力自适应动态缩放 DPR</span>
              <input
                type="checkbox"
                checked={config.adaptiveResolutionEnabled ?? true}
                onChange={(e) =>
                  onUpdateConfig({ adaptiveResolutionEnabled: e.target.checked })
                }
                className="accent-sky-400 cursor-pointer"
              />
            </label>
          </div>

          {/* Live Telemetry Readout */}
          <div className="grid grid-cols-2 gap-1.5 font-mono-tabular text-[10px]">
            <div className="rounded-xs border border-slate-800 bg-[#070b15] px-2 py-1">
              <div className="text-[9px] text-slate-500">GPU 渲染像素缓冲</div>
              <div className="text-cyan-300 font-semibold">
                {telemetry.perf.canvasWidth} × {telemetry.perf.canvasHeight}
              </div>
            </div>
            <div className="rounded-xs border border-slate-800 bg-[#070b15] px-2 py-1">
              <div className="text-[9px] text-slate-500">当前 DPR / 实时帧率</div>
              <div className="text-emerald-300 font-semibold">
                {formatPixelRatioLabel(telemetry.perf.pixelRatio)} · {telemetry.perf.fps.toFixed(0)} FPS
              </div>
            </div>
          </div>
        </div>
      )}

      {openViewportPopover === 'algorithm' && (
        <div
          data-testid="studio-vp-popover-algorithm"
          data-ui-viewport-shield="true"
          data-studio-vp-popover-host="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 z-[28] w-[388px] max-w-[calc(100%-16px)] max-h-[calc(100%-16px)] overflow-y-auto rounded-xs border border-emerald-500/45 bg-[#080e1b]/95 backdrop-blur-md shadow-2xl p-3 space-y-2.5 text-[11px] text-slate-200"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>渲染算法与管线参数调校</span>
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                tabIndex={-1}
                title="重置全部算法微调参数到默认值"
                onClick={() =>
                  onUpdateConfig({
                    ddaMaxSteps: DEFAULT_DDA_MAX_STEPS,
                    ddaDensityThreshold: DEFAULT_DDA_DENSITY_THRESHOLD,
                    voxelEdgeWidth: DEFAULT_VOXEL_EDGE_WIDTH,
                    surfaceNetsRelaxation: DEFAULT_SURFACE_NETS_RELAXATION,
                    isoSurfaceLevel: DEFAULT_ISO_SURFACE_LEVEL,
                    ssfrBlurRadius: DEFAULT_SSFR_BLUR_RADIUS,
                    metaballIsoLevel: DEFAULT_METABALL_ISO_LEVEL,
                    fluidSmoothScale: 1.0,
                  })
                }
                className="flex items-center gap-1 text-[10px] text-slate-400 hover:text-emerald-300 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>重置参数</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setOpenViewportPopover(null)}
                className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Terrain Mode + Blocky + DDA Specific Controls */}
          <div className="space-y-2 rounded-xs border border-slate-800 bg-[#060a14] p-2">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateConfig({ terrainRenderMode: 'smooth' })}
                className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  !isBlocky
                    ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100 font-semibold'
                    : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                }`}
              >
                平滑等值面地形
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateConfig({ terrainRenderMode: 'blocky' })}
                className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  isBlocky
                    ? 'border-sky-400 bg-sky-950/80 text-sky-100 font-semibold'
                    : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                }`}
              >
                方块体素地形
              </button>
            </div>

            {/* Blocky Algorithms + DDA Parameters */}
            <div className="space-y-1.5 pt-1 border-t border-slate-800/70">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-sky-300 font-medium">方块算法与 DDA 光线步进</span>
                <span className="text-slate-400">
                  {getBlockyRenderMeta(blockyAlgo).shortLabel}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {BLOCKY_RENDER_ALGORITHM_OPTIONS.map((opt) => {
                  const selected = blockyAlgo === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      tabIndex={-1}
                      title={opt.desc}
                      onClick={() =>
                        onUpdateConfig({
                          terrainRenderMode: 'blocky',
                          blockyRenderAlgorithm: opt.id,
                        })
                      }
                      className={`h-6 px-1 rounded-xs border text-[10px] cursor-pointer truncate ${
                        isBlocky && selected
                          ? 'border-sky-400 bg-sky-950/85 text-sky-100 font-semibold'
                          : selected
                            ? 'border-sky-500/40 bg-[#0b1322] text-sky-200/80'
                            : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1 pt-0.5">
                <div className="flex items-center justify-between text-[9.5px]">
                  <span className="text-slate-300">DDA 最大步进次数 (Max Steps)</span>
                  <div className="flex items-center gap-1">
                    {[64, 128, 160, 256].map((st) => (
                      <button
                        key={st}
                        type="button"
                        tabIndex={-1}
                        onClick={() =>
                          onUpdateConfig({
                            terrainRenderMode: 'blocky',
                            blockyRenderAlgorithm: 'gpu_dda',
                            ddaMaxSteps: st,
                          })
                        }
                        className={`px-1 rounded-xs border font-mono-tabular text-[9px] cursor-pointer ${
                          ddaMaxSteps === st
                            ? 'border-pink-400 bg-pink-950/80 text-pink-200'
                            : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                    <span className="font-mono-tabular text-pink-300 ml-1">{ddaMaxSteps}步</span>
                  </div>
                </div>
                <SmartRangeSlider
                  value={ddaMaxSteps}
                  min={16}
                  max={256}
                  step={4}
                  integer
                  unit="步"
                  title="调节 GPU 3D DDA 数字微分射线遍历最大步数"
                  ariaLabel="DDA步数上限"
                  testId="studio-vp-dda-steps"
                  accentColor="#f472b6"
                  onChangeValue={(v) => onUpdateConfig({ ddaMaxSteps: clampDdaMaxSteps(v) })}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-slate-400">DDA 实体密度阈值</span>
                    <span className="font-mono-tabular text-pink-200">{ddaThreshold.toFixed(2)}</span>
                  </div>
                  <SmartRangeSlider
                    value={ddaThreshold}
                    min={-0.25}
                    max={0.25}
                    step={0.01}
                    title="调节 DDA 体积碰撞的等值密度判定截断值"
                    ariaLabel="DDA实体密度阈值"
                    testId="studio-vp-dda-threshold"
                    accentColor="#f472b6"
                    onChangeValue={(v) =>
                      onUpdateConfig({ ddaDensityThreshold: clampDdaDensityThreshold(v) })
                    }
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-slate-400">体素棱边线宽</span>
                    <span className="font-mono-tabular text-sky-200">{voxelEdgeWidth.toFixed(3)}</span>
                  </div>
                  <SmartRangeSlider
                    value={voxelEdgeWidth}
                    min={0.0}
                    max={0.18}
                    step={0.004}
                    title="调节体素方块边缘倒角与描边线宽度"
                    ariaLabel="体素棱边线宽"
                    testId="studio-vp-edge-width"
                    accentColor="#38bdf8"
                    onChangeValue={(v) =>
                      onUpdateConfig({ voxelEdgeWidth: clampVoxelEdgeWidth(v) })
                    }
                  />
                </div>
              </div>
            </div>

            {/* Smooth Algorithms + Parameters */}
            <div className="space-y-1.5 pt-1.5 border-t border-slate-800/70">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-emerald-300 font-medium">平滑等值面算法与几何平滑</span>
                <span className="text-slate-400">{getSmoothMeshMeta(smoothAlgo).shortLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {SMOOTH_MESH_ALGORITHM_OPTIONS.map((opt) => {
                  const selected = smoothAlgo === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      tabIndex={-1}
                      title={opt.desc}
                      onClick={() =>
                        onUpdateConfig({
                          terrainRenderMode: 'smooth',
                          smoothMeshAlgorithm: opt.id,
                        })
                      }
                      className={`h-6 px-1 rounded-xs border text-[10px] cursor-pointer truncate ${
                        !isBlocky && selected
                          ? 'border-emerald-400 bg-emerald-950/85 text-emerald-100 font-semibold'
                          : selected
                            ? 'border-emerald-500/40 bg-[#0b1518] text-emerald-200/80'
                            : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-slate-400">Surface Nets 质心松弛</span>
                    <span className="font-mono-tabular text-cyan-300">{snRelax.toFixed(2)}</span>
                  </div>
                  <SmartRangeSlider
                    value={snRelax}
                    min={0.0}
                    max={0.5}
                    step={0.02}
                    title="控制 Surface Nets 对偶网格顶点质心平滑松弛程度"
                    ariaLabel="Surface Nets质心松弛度"
                    testId="studio-vp-sn-relax"
                    accentColor="#22d3ee"
                    onChangeValue={(v) =>
                      onUpdateConfig({ surfaceNetsRelaxation: clampSurfaceNetsRelaxation(v) })
                    }
                  />
                </div>
                <div className="space-y-0.5">
                  <div className="flex items-center justify-between text-[9px]">
                    <span className="text-slate-400">等值面偏置阈值</span>
                    <span className="font-mono-tabular text-emerald-300">{isoLevel.toFixed(2)}</span>
                  </div>
                  <SmartRangeSlider
                    value={isoLevel}
                    min={-0.2}
                    max={0.2}
                    step={0.01}
                    title="调整 MC / SN / MT 提取地形轮廓时的等值面偏置阈值"
                    ariaLabel="等值面偏置阈值"
                    testId="studio-vp-iso-level"
                    accentColor="#34d399"
                    onChangeValue={(v) =>
                      onUpdateConfig({ isoSurfaceLevel: clampIsoSurfaceLevel(v) })
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Fluid Modes + Specific Parameters */}
          <div className="space-y-1.5 rounded-xs border border-slate-800 bg-[#060a14] p-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-cyan-300 font-medium flex items-center gap-1">
                <Droplets className="w-3 h-3" />
                <span>多相流体渲染与表面重建参数</span>
              </span>
              <span className="text-slate-400">{getFluidRenderMeta(fluidStyle).shortLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {FLUID_RENDER_STYLE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  tabIndex={-1}
                  title={opt.desc}
                  onClick={() => onUpdateConfig({ fluidRenderStyle: opt.id })}
                  className={`h-6 px-1 rounded-xs border text-[10px] cursor-pointer truncate ${
                    fluidStyle === opt.id
                      ? 'border-cyan-400 bg-cyan-950/85 text-cyan-100 font-semibold'
                      : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              ))}
            </div>
            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[9px]">
                <span className="text-slate-400">流体核半径与平滑缩放</span>
                <span className="font-mono-tabular text-cyan-300">{smoothScale.toFixed(2)}×</span>
              </div>
              <SmartRangeSlider
                value={smoothScale}
                min={0.5}
                max={2.0}
                step={0.05}
                unit="×"
                ariaLabel="视口流体核半径缩放"
                testId="studio-vp-fluid-smooth"
                accentColor="#22d3ee"
                onChangeValue={(v) =>
                  onUpdateConfig({ fluidSmoothScale: clampFluidSmoothScale(v) })
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400">SSFR 滤波半径</span>
                  <span className="font-mono-tabular text-teal-300">{ssfrBlur} px</span>
                </div>
                <SmartRangeSlider
                  value={ssfrBlur}
                  min={1}
                  max={8}
                  step={1}
                  integer
                  unit="px"
                  ariaLabel="视口SSFR滤波半径"
                  testId="studio-vp-ssfr-blur"
                  accentColor="#2dd4bf"
                  onChangeValue={(v) => onUpdateConfig({ ssfrBlurRadius: clampSsfrBlurRadius(v) })}
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400">Metaball 阈值</span>
                  <span className="font-mono-tabular text-orange-300">{metaballIso.toFixed(2)}</span>
                </div>
                <SmartRangeSlider
                  value={metaballIso}
                  min={-0.18}
                  max={0.25}
                  step={0.01}
                  ariaLabel="视口Metaball阈值"
                  testId="studio-vp-metaball-iso"
                  accentColor="#f97316"
                  onChangeValue={(v) =>
                    onUpdateConfig({ metaballIsoLevel: clampMetaballIsoLevel(v) })
                  }
                />
              </div>
            </div>
          </div>

          {/* Quality Tiers + Raytrace / Volumetric Steps / PBR Relief */}
          <div className="space-y-1.5 rounded-xs border border-slate-800 bg-[#060a14] p-2">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-amber-300 font-medium flex items-center gap-1">
                <Sun className="w-3 h-3" />
                <span>光追画质档位与步进细化</span>
              </span>
              <span className="font-mono-tabular text-slate-400">
                {config.renderQuality.rayTracingMode.toUpperCase()}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1">
              {RENDER_QUALITY_PRESETS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  tabIndex={-1}
                  title={tier.desc}
                  onClick={() => onChangeQualityPreset(tier.id)}
                  className={`h-6 rounded-xs border text-[9.5px] cursor-pointer truncate ${
                    config.renderQuality.preset === tier.id
                      ? 'border-amber-400 bg-amber-950/80 text-amber-100 font-semibold'
                      : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                  }`}
                >
                  {tier.shortLabel}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-3 gap-2 pt-0.5">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400">光追步进</span>
                  <span className="font-mono-tabular text-amber-200">
                    {Math.round((config.renderQuality.raySteps ?? 0.65) * 100)}%
                  </span>
                </div>
                <SmartRangeSlider
                  value={config.renderQuality.raySteps ?? 0.65}
                  min={0.35}
                  max={1.0}
                  step={0.05}
                  ariaLabel="SSR光追步进倍率"
                  accentColor="#fbbf24"
                  onChangeValue={(v) =>
                    onUpdateConfig({
                      renderQuality: {
                        ...config.renderQuality,
                        raySteps: Number(v.toFixed(2)),
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400">体积步数</span>
                  <span className="font-mono-tabular text-sky-200">
                    {config.renderQuality.volumetricSteps}步
                  </span>
                </div>
                <SmartRangeSlider
                  value={config.renderQuality.volumetricSteps}
                  min={6}
                  max={48}
                  step={2}
                  integer
                  ariaLabel="体积大气散射步数"
                  accentColor="#38bdf8"
                  onChangeValue={(v) =>
                    onUpdateConfig({
                      renderQuality: {
                        ...config.renderQuality,
                        volumetricSteps: Math.round(v),
                      },
                    })
                  }
                />
              </div>
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[9px]">
                  <span className="text-slate-400">PBR浮雕</span>
                  <span className="font-mono-tabular text-emerald-200">
                    {(config.renderQuality.pbrReliefDepth ?? 1.15).toFixed(2)}
                  </span>
                </div>
                <SmartRangeSlider
                  value={config.renderQuality.pbrReliefDepth ?? 1.15}
                  min={0.0}
                  max={2.0}
                  step={0.05}
                  ariaLabel="PBR视差浮雕深度"
                  accentColor="#34d399"
                  onChangeValue={(v) =>
                    onUpdateConfig({
                      renderQuality: {
                        ...config.renderQuality,
                        pbrEnhanced: v > 0.01 ? true : config.renderQuality.pbrEnhanced,
                        pbrReliefDepth: Number(v.toFixed(2)),
                      },
                    })
                  }
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {openViewportPopover === 'visuals' && (
        <div
          data-testid="studio-vp-popover-visuals"
          data-ui-viewport-shield="true"
          data-studio-vp-popover-host="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 z-[28] w-[340px] max-w-[calc(100%-16px)] max-h-[calc(100%-16px)] overflow-y-auto rounded-xs border border-amber-500/45 bg-[#080e1b]/95 backdrop-blur-md shadow-2xl p-3 space-y-2.5 text-[11px] text-slate-200"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>物理场可视化与叠加图层</span>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => setOpenViewportPopover(null)}
              className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <span className="text-[10px] text-slate-400 block">地形着色场图层 [T]</span>
            <div className="grid grid-cols-3 gap-1">
              {OVERLAY_COMPACT.map((ov) => {
                const active = config.terrainOverlay === ov.id;
                return (
                  <button
                    key={ov.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`studio-vp-overlay-${ov.id}`}
                    onClick={() => onUpdateConfig({ terrainOverlay: ov.id })}
                    className={`h-6 px-1.5 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'border-amber-400 bg-amber-950/80 text-white font-semibold'
                        : 'border-slate-800 bg-[#0b111f] text-slate-300 hover:text-white'
                    }`}
                  >
                    {ov.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-800">
            <span className="text-[10px] text-slate-400 block">空间辅助线、矢量与视图开关</span>
            <div className="grid grid-cols-2 gap-1.5 text-[10px]">
              {[
                {
                  key: 'showCoordGrid',
                  label: '经纬坐标网格',
                  active: config.showCoordGrid,
                  onClick: () => onUpdateConfig({ showCoordGrid: !config.showCoordGrid }),
                },
                {
                  key: 'voxelEdges',
                  label: '体素晶格棱边',
                  active: config.voxelEdges,
                  onClick: () => onUpdateConfig({ voxelEdges: !config.voxelEdges }),
                },
                {
                  key: 'wireframe',
                  label: '三角形线框模式',
                  active: config.wireframe,
                  onClick: () => onUpdateConfig({ wireframe: !config.wireframe }),
                },
                {
                  key: 'showGravityVectors',
                  label: '重力加速度矢量',
                  active: config.showGravityVectors,
                  onClick: () => onUpdateConfig({ showGravityVectors: !config.showGravityVectors }),
                },
                {
                  key: 'showChunkBounds',
                  label: '区块八叉包围盒',
                  active: config.showChunkBounds,
                  onClick: () => onUpdateConfig({ showChunkBounds: !config.showChunkBounds }),
                },
                {
                  key: 'cutaway',
                  label: '四象限内部剖切',
                  active: telemetry.interiorCutawayEnabled,
                  onClick: onToggleCutaway,
                },
                {
                  key: 'showFvmFluxVectors',
                  label: 'FVM 化学通量矢',
                  active: config.showFvmFluxVectors ?? true,
                  onClick: () =>
                    onUpdateConfig({ showFvmFluxVectors: !(config.showFvmFluxVectors ?? true) }),
                },
                {
                  key: 'showHoveredFvmVox',
                  label: 'FVM 探测体素块',
                  active: config.showHoveredFvmVox ?? true,
                  onClick: () =>
                    onUpdateConfig({ showHoveredFvmVox: !(config.showHoveredFvmVox ?? true) }),
                },
                {
                  key: 'showGyroscopeHud',
                  label: '视口陀螺仪姿态',
                  active: config.showGyroscopeHud ?? true,
                  onClick: () =>
                    onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) }),
                },
                {
                  key: 'viewportHudCompact',
                  label: '精简角标遮挡',
                  active: studioPrefs.viewportHudCompact,
                  onClick: () =>
                    setStudioPrefs((prev) => ({
                      ...prev,
                      viewportHudCompact: !prev.viewportHudCompact,
                    })),
                },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  tabIndex={-1}
                  onClick={item.onClick}
                  className={`h-6 px-2 rounded-xs border flex items-center justify-between cursor-pointer ${
                    item.active
                      ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-medium'
                      : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                  }`}
                >
                  <span className="truncate">{item.label}</span>
                  <span className="text-[9px] font-mono-tabular">
                    {item.active ? 'ON' : 'OFF'}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 pt-1 border-t border-slate-800">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400">XYZ 陀螺仪样式</span>
              <span className="font-mono-tabular text-cyan-300">
                {GYROSCOPE_STYLE_OPTIONS.find(
                  (o) => o.id === resolveGyroscopeStyle(config.gyroscopeStyle),
                )?.label ?? '航空地平线球'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              {GYROSCOPE_STYLE_OPTIONS.map((opt) => {
                const active = resolveGyroscopeStyle(config.gyroscopeStyle) === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`studio-vp-gyro-style-${opt.id}`}
                    title={opt.desc}
                    onClick={() =>
                      onUpdateConfig({ gyroscopeStyle: opt.id, showGyroscopeHud: true })
                    }
                    className={`h-6 px-1.5 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap truncate ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#0b111f] text-slate-300 hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {openViewportPopover === 'compound_eye' && (
        <div
          data-testid="studio-vp-popover-compound-eye"
          data-ui-viewport-shield="true"
          data-studio-vp-popover-host="true"
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2 right-2 z-[28] w-[360px] max-w-[calc(100%-16px)] max-h-[calc(100%-16px)] overflow-y-auto rounded-xs border border-amber-500/45 bg-[#080e1b]/95 backdrop-blur-md shadow-2xl p-3 space-y-2.5 text-[11px] text-slate-200"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-semibold text-white flex items-center gap-1.5">
              <Aperture className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>真实生物复眼多视点光学系统</span>
            </span>
            <div className="flex items-center gap-1.5">
              {config.cameraMode !== 'compoundEye' && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="studio-vp-activate-compound-eye"
                  onClick={() => onUpdateConfig({ cameraMode: 'compoundEye' })}
                  className="h-5 px-2 rounded-xs border border-amber-400 bg-amber-950/80 text-[10px] text-amber-100 font-semibold cursor-pointer"
                >
                  激活复眼相机
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setOpenViewportPopover(null)}
                className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <CompoundEyeControls
            compact
            value={config.compoundEye}
            telemetry={telemetry}
            onChange={(compoundEye) =>
              onUpdateConfig({ compoundEye, cameraMode: 'compoundEye' })
            }
          />
        </div>
      )}

      {openViewportPopover === 'pointer' &&
        input.pointerPrefs &&
        input.onSelectPointerPreset &&
        input.onUpdatePointerPrefs && (
          <div
            data-testid="studio-vp-popover-pointer"
            data-ui-viewport-shield="true"
            data-ui-debug-ignore="true"
            data-studio-vp-popover-host="true"
            onPointerDown={(e) => e.stopPropagation()}
            className="absolute top-2 right-2 z-[28] max-w-[calc(100%-16px)] max-h-[calc(100%-16px)] overflow-y-auto shadow-2xl"
          >
            <PointerSelectorPopover
              prefs={input.pointerPrefs}
              activeTool={input.activeTool}
              onSelectPreset={(preset) => {
                input.onSelectPointerPreset?.(preset);
              }}
              onUpdatePrefs={(partial) => {
                input.onUpdatePointerPrefs?.(partial);
              }}
              onOpenDebugInspector={() => {
                input.onOpenDebugInspector?.();
                setOpenViewportPopover(null);
              }}
              onClose={() => setOpenViewportPopover(null)}
            />
          </div>
        )}
    </>
  );
};

export const StudioMultiViewportOverlays: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const { studioPrefs, setStudioPrefs, viewportFrameRect, input } = ctrl;
  const { stageBoxSize } = input;
  const [openPaneConfigId, setOpenPaneConfigId] = useState<string | null>(null);
  const panes = studioPrefs.viewportPanes;

  useEffect(() => {
    if (openPaneConfigId && !panes.some((p) => p.id === openPaneConfigId)) {
      setOpenPaneConfigId(null);
    }
  }, [openPaneConfigId, panes]);

  if (panes.length <= 1) {
    const soloPane = panes[0];
    const soloId = soloPane?.id ?? 'vp_main';
    return (
      <div
        data-testid="studio-single-vp-helper-layer"
        className="pointer-events-none absolute inset-0 z-[18]"
      >
        <ViewportMouseDragHelper
          paneId={soloId}
          paneLabel="V1"
          isActivePane
          isIndependentPane={false}
          compact={input.isMobileUi}
          onDragRotate={(dx, dy) => input.onLookDelta?.(dx, dy)}
          onDragPan={input.onPanDelta ? (dx, dy) => input.onPanDelta?.(dx, dy) : undefined}
          onZoomDelta={(delta) => input.onZoomDelta?.(delta)}
          onResetCamera={() => {
            input.onResetPan?.();
            input.onLevelHorizon();
          }}
        />
      </div>
    );
  }

  const frameW = viewportFrameRect.width || stageBoxSize.width || 100;
  const frameH = viewportFrameRect.height || stageBoxSize.height || 100;
  const rects = computeMultiViewportPaneRects(panes, frameW, frameH);

  const patchPane = (paneId: string, patch: Partial<ViewportPaneConfig>) => {
    setStudioPrefs((prev) => ({
      ...prev,
      activeViewportPaneId: paneId,
      viewportPanes: prev.viewportPanes.map((p) =>
        p.id === paneId ? { ...p, ...patch } : p,
      ),
    }));
  };

  return (
    <div
      data-testid="studio-multi-viewport-grid"
      className="pointer-events-none absolute inset-0 z-[18]"
    >
      {rects.map((rect, idx) => {
        const pane = panes[idx];
        if (!pane) return null;
        const isActive = studioPrefs.activeViewportPaneId === pane.id;
        const isPopoverOpen = openPaneConfigId === pane.id;
        const hasAngleCustom =
          Math.abs(pane.yawOffsetDeg ?? 0) > 0.2 || Math.abs(pane.pitchOffsetDeg ?? 0) > 0.2;
        const hasRenderCustom =
          pane.terrainMode !== 'inherit' ||
          pane.overlayMode !== 'inherit' ||
          pane.fluidStyle !== 'inherit';
        const hasResCustom = pane.resolutionScale !== null;
        const modeMeta = VIEWPORT_PANE_TERRAIN_MODE_OPTIONS.find(
          (m) => m.id === pane.terrainMode,
        );

        return (
          <div
            key={pane.id}
            data-testid={`studio-vp-pane-${pane.id}`}
            style={{
              left: `${rect.x}px`,
              top: `${rect.y}px`,
              width: `${rect.width}px`,
              height: `${rect.height}px`,
            }}
            className={`pointer-events-none absolute box-border border ${
              isActive ? 'border-cyan-400/75' : 'border-slate-700/70'
            }`}
          >
            {/* Compact Top Pane Strip */}
            <div
              data-ui-viewport-shield="true"
              onPointerDown={(e) => {
                e.stopPropagation();
                setStudioPrefs((prev) => ({
                  ...prev,
                  activeViewportPaneId: pane.id,
                }));
              }}
              className={`pointer-events-auto h-6 px-1.5 flex items-center justify-between gap-1 text-[10px] border-b backdrop-blur-xs ${
                isActive
                  ? 'bg-[#071122]/88 border-cyan-500/45 text-cyan-100'
                  : 'bg-[#060a14]/82 border-slate-800/85 text-slate-300'
              }`}
            >
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className={`font-mono-tabular text-[9px] px-1 rounded-[1px] shrink-0 ${
                    isActive ? 'bg-cyan-500/25 text-cyan-200' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  V{idx + 1}
                </span>
                <select
                  aria-label={`视口 ${idx + 1} 视角预设`}
                  data-testid={`studio-vp-pane-select-${pane.id}`}
                  value={pane.viewPreset}
                  onChange={(e) => {
                    const nextPreset = e.target.value as ViewportPaneViewPreset;
                    const meta = getViewportPaneViewMeta(nextPreset);
                    patchPane(pane.id, {
                      viewPreset: nextPreset,
                      label: meta.shortLabel,
                      projection: meta.defaultProjection,
                      yawOffsetDeg: 0,
                      pitchOffsetDeg: 0,
                    });
                  }}
                  className="h-4.5 rounded-xs border border-slate-700/80 bg-[#0b101d] px-1 text-[10px] text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer max-w-[78px]"
                >
                  {VIEWPORT_PANE_VIEW_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {opt.shortLabel}
                    </option>
                  ))}
                </select>

                {/* Inline summary chips when pane has independent overrides */}
                {(hasRenderCustom || hasResCustom || hasAngleCustom) && rect.width >= 210 && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setOpenPaneConfigId(isPopoverOpen ? null : pane.id)}
                    className="h-4 px-1 rounded-xs border border-slate-700/70 bg-[#090f1c] text-[9px] font-mono-tabular text-sky-300 truncate max-w-[115px] cursor-pointer hover:border-cyan-400"
                    title="点击展开独立调整此视口的相机角度、渲染模式与分辨率"
                  >
                    {[
                      hasAngleCustom
                        ? `${Math.round(pane.yawOffsetDeg)}°/${Math.round(pane.pitchOffsetDeg)}°`
                        : null,
                      pane.terrainMode !== 'inherit' ? modeMeta?.shortLabel : null,
                      hasResCustom ? formatResolutionScalePct(pane.resolutionScale!) : null,
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </button>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid={`studio-vp-pane-proj-${pane.id}`}
                  title="切换该分块视口的正交 / 透视投影"
                  onClick={() =>
                    patchPane(pane.id, {
                      projection:
                        pane.projection === 'orthographic' ? 'perspective' : 'orthographic',
                    })
                  }
                  className={`h-4.5 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap ${
                    pane.projection === 'orthographic'
                      ? 'border-emerald-400/70 bg-emerald-950/65 text-emerald-200'
                      : 'border-sky-400/60 bg-sky-950/65 text-sky-200'
                  }`}
                >
                  {pane.projection === 'orthographic' ? '正交' : '透视'}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-testid={`studio-vp-pane-settings-${pane.id}`}
                  aria-expanded={isPopoverOpen}
                  title="独立调节此视口的相机角度、渲染方式与分辨率"
                  onClick={() => setOpenPaneConfigId(isPopoverOpen ? null : pane.id)}
                  className={`h-4.5 px-1.5 rounded-xs border text-[9px] flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                    isPopoverOpen || hasRenderCustom || hasResCustom || hasAngleCustom
                      ? 'border-amber-400/80 bg-amber-950/75 text-amber-100 font-semibold'
                      : 'border-slate-700/80 bg-[#0b101d] text-slate-300 hover:border-sky-400 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-2.5 h-2.5 shrink-0" />
                  <span>参数</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-testid={`studio-vp-pane-close-${pane.id}`}
                  title="关闭该视口分块"
                  aria-label={`关闭视口 ${pane.label}`}
                  onClick={() =>
                    setStudioPrefs((prev) => {
                      const nextPanes = removeViewportPane(prev.viewportPanes, pane.id);
                      const nextActive = nextPanes.some((p) => p.id === prev.activeViewportPaneId)
                        ? prev.activeViewportPaneId
                        : nextPanes[0].id;
                      return {
                        ...prev,
                        viewportPanes: nextPanes,
                        activeViewportPaneId: nextActive,
                      };
                    })
                  }
                  className="w-4.5 h-4.5 rounded-xs hover:bg-rose-950/80 text-slate-400 hover:text-rose-200 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Per-Viewport Independent Settings Popover (Camera Angle, Render Mode, Resolution) */}
            {isPopoverOpen && (
              <div
                data-testid={`studio-vp-pane-popover-${pane.id}`}
                data-ui-viewport-shield="true"
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                className="pointer-events-auto absolute top-7 right-1.5 z-[30] w-[278px] max-w-[calc(100%-12px)] max-h-[calc(100%-34px)] overflow-y-auto rounded-xs border border-cyan-500/50 bg-[#070c17]/95 backdrop-blur-md shadow-2xl p-2.5 space-y-2.5 text-[10px] text-slate-200"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-semibold text-white whitespace-nowrap truncate">
                    V{idx + 1} 独立视口设置 · {pane.label}
                  </span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid={`studio-vp-pane-reset-all-${pane.id}`}
                      title="恢复此视口默认角度与继承全局配置"
                      onClick={() =>
                        patchPane(pane.id, {
                          yawOffsetDeg: 0,
                          pitchOffsetDeg: 0,
                          orthoZoom: 1.0,
                          terrainMode: 'inherit',
                          overlayMode: 'inherit',
                          fluidStyle: 'inherit',
                          resolutionScale: null,
                        })
                      }
                      className="h-4.5 px-1 rounded-xs border border-slate-700 bg-[#0b111f] hover:border-emerald-400 text-[9px] text-emerald-300 cursor-pointer"
                    >
                      重置
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => setOpenPaneConfigId(null)}
                      className="w-4.5 h-4.5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {/* 1. Independent Camera Angle & Zoom */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-sky-300 font-medium">相机角度与缩放</span>
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() =>
                        patchPane(pane.id, {
                          yawOffsetDeg: 0,
                          pitchOffsetDeg: 0,
                          orthoZoom: 1.0,
                        })
                      }
                      className="text-[9px] text-slate-400 hover:text-cyan-300 cursor-pointer"
                    >
                      归零角度
                    </button>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[9px]">
                        <span className="text-slate-400">方位</span>
                        <span className="font-mono-tabular text-cyan-200">
                          {pane.yawOffsetDeg.toFixed(0)}°
                        </span>
                      </div>
                      <SmartRangeSlider
                        value={pane.yawOffsetDeg}
                        min={-180}
                        max={180}
                        step={1}
                        ariaLabel={`视口 ${idx + 1} 方位角偏转`}
                        accentColor="#22d3ee"
                        onChangeValue={(v) =>
                          patchPane(pane.id, { yawOffsetDeg: clampPaneYawDeg(v) })
                        }
                      />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[9px]">
                        <span className="text-slate-400">俯仰</span>
                        <span className="font-mono-tabular text-sky-200">
                          {pane.pitchOffsetDeg.toFixed(0)}°
                        </span>
                      </div>
                      <SmartRangeSlider
                        value={pane.pitchOffsetDeg}
                        min={-89}
                        max={89}
                        step={1}
                        ariaLabel={`视口 ${idx + 1} 俯仰角偏转`}
                        accentColor="#38bdf8"
                        onChangeValue={(v) =>
                          patchPane(pane.id, { pitchOffsetDeg: clampPanePitchDeg(v) })
                        }
                      />
                    </div>
                    <div className="space-y-0.5">
                      <div className="flex items-center justify-between text-[9px]">
                        <span className="text-slate-400">缩放</span>
                        <span className="font-mono-tabular text-emerald-200">
                          {pane.orthoZoom.toFixed(2)}×
                        </span>
                      </div>
                      <SmartRangeSlider
                        value={pane.orthoZoom}
                        min={0.2}
                        max={12}
                        step={0.05}
                        ariaLabel={`视口 ${idx + 1} 视口缩放`}
                        accentColor="#34d399"
                        onChangeValue={(v) =>
                          patchPane(pane.id, {
                            orthoZoom: Number(Math.max(0.15, Math.min(24, v)).toFixed(2)),
                          })
                        }
                      />
                    </div>
                  </div>
                </div>

                {/* 2. Independent Render Mode & Field Overlay */}
                <div className="space-y-1.5 pt-1.5 border-t border-slate-800/80">
                  <span className="text-indigo-300 font-medium block">渲染方式与叠加场</span>
                  <div className="grid grid-cols-3 gap-1">
                    {VIEWPORT_PANE_TERRAIN_MODE_OPTIONS.map((m) => {
                      const active = pane.terrainMode === m.id;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`studio-vp-pane-mode-${pane.id}-${m.id}`}
                          title={m.label}
                          onClick={() =>
                            patchPane(pane.id, {
                              terrainMode: m.id as ViewportPaneTerrainMode,
                            })
                          }
                          className={`h-5 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap truncate ${
                            active
                              ? 'border-indigo-400 bg-indigo-950/80 text-white font-semibold'
                              : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                          }`}
                        >
                          {m.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-3 gap-1">
                    {VIEWPORT_PANE_OVERLAY_OPTIONS.map((ov) => {
                      const active = pane.overlayMode === ov.id;
                      return (
                        <button
                          key={ov.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`studio-vp-pane-overlay-${pane.id}-${ov.id}`}
                          title={ov.label}
                          onClick={() =>
                            patchPane(pane.id, {
                              overlayMode: ov.id as ViewportPaneOverlayMode,
                            })
                          }
                          className={`h-5 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap truncate ${
                            active
                              ? 'border-amber-400 bg-amber-950/80 text-amber-100 font-semibold'
                              : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                          }`}
                        >
                          {ov.shortLabel}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-0.5">
                    <span className="text-[9.5px] text-slate-400 shrink-0">流体样式</span>
                    <select
                      aria-label={`视口 ${idx + 1} 流体渲染样式`}
                      data-testid={`studio-vp-pane-fluid-${pane.id}`}
                      value={pane.fluidStyle}
                      onChange={(e) =>
                        patchPane(pane.id, {
                          fluidStyle: e.target.value as ViewportPaneFluidStyle,
                        })
                      }
                      className="h-5 flex-1 rounded-xs border border-slate-700 bg-[#0b101d] px-1 text-[9.5px] text-slate-100 focus:outline-none focus:border-cyan-400 cursor-pointer"
                    >
                      <option value="inherit">继承全局流体样式</option>
                      {FLUID_RENDER_STYLE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.shortLabel} · {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* 3. Independent Per-Viewport Resolution */}
                <div className="space-y-1.5 pt-1.5 border-t border-slate-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-emerald-300 font-medium">独立渲染分辨率</span>
                    <span className="font-mono-tabular text-[9.5px] text-emerald-200">
                      {pane.resolutionScale === null
                        ? `继承 (${formatResolutionScalePct(input.config.renderResolutionScale)})`
                        : formatResolutionScalePct(pane.resolutionScale)}
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-1">
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid={`studio-vp-pane-res-${pane.id}-inherit`}
                      onClick={() => patchPane(pane.id, { resolutionScale: null })}
                      className={`h-5 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap ${
                        pane.resolutionScale === null
                          ? 'border-emerald-400 bg-emerald-950/80 text-white font-semibold'
                          : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                      }`}
                    >
                      继承
                    </button>
                    {[1e-5, 0.01, 0.25, 1.0].map((sc) => {
                      const active =
                        pane.resolutionScale !== null &&
                        Math.abs(pane.resolutionScale - sc) < Math.max(1e-7, sc * 0.05);
                      return (
                        <button
                          key={sc}
                          type="button"
                          tabIndex={-1}
                          data-testid={`studio-vp-pane-res-${pane.id}-${sc}`}
                          onClick={() => patchPane(pane.id, { resolutionScale: sc })}
                          className={`h-5 px-1 rounded-xs border font-mono-tabular text-[9px] cursor-pointer whitespace-nowrap ${
                            active
                              ? 'border-emerald-400 bg-emerald-950/80 text-white font-semibold'
                              : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                          }`}
                        >
                          {formatResolutionScalePct(sc)}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[9px] text-slate-400 shrink-0">自定义 %</span>
                    <NumericCadInput
                      value={
                        (pane.resolutionScale ?? input.config.renderResolutionScale ?? 1) * 100
                      }
                      minValid={0.0001}
                      maxValid={200}
                      sliderMin={0.0001}
                      sliderMax={200}
                      sliderScale="log"
                      unit="%"
                      ariaLabel={`视口 ${idx + 1} 独立渲染分辨率百分比`}
                      testId={`studio-vp-pane-res-input-${pane.id}`}
                      onChangeValue={(pct: number) =>
                        patchPane(pane.id, {
                          resolutionScale: clampRenderResolutionScale(pct / 100),
                        })
                      }
                      className="flex-1"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Per-Viewport Mouse-Drag Camera Helper */}
            <ViewportMouseDragHelper
              paneId={pane.id}
              paneLabel={`V${idx + 1}`}
              isActivePane={isActive}
              isIndependentPane={pane.viewPreset !== 'active'}
              yawDeg={pane.yawOffsetDeg ?? 0}
              pitchDeg={pane.pitchOffsetDeg ?? 0}
              zoom={pane.orthoZoom ?? 1}
              panOffset={pane.panOffset}
              compact={rect.width < 280 || rect.height < 200}
              onDragRotate={(dx, dy) => {
                if (pane.viewPreset !== 'active') {
                  const sens = Math.max(0.15, Math.min(4.0, input.config.mouseSensitivity ?? 1.0));
                  patchPane(pane.id, {
                    yawOffsetDeg: clampPaneYawDeg((pane.yawOffsetDeg ?? 0) - dx * 0.45 * sens),
                    pitchOffsetDeg: clampPanePitchDeg((pane.pitchOffsetDeg ?? 0) + dy * 0.45 * sens),
                  });
                } else {
                  setStudioPrefs((prev) => ({ ...prev, activeViewportPaneId: pane.id }));
                  input.onLookDelta?.(dx, dy);
                }
              }}
              onDragPan={
                pane.viewPreset !== 'active'
                  ? input.onSubPanePan
                    ? (dx, dy) => {
                        setStudioPrefs((prev) =>
                          prev.activeViewportPaneId === pane.id
                            ? prev
                            : { ...prev, activeViewportPaneId: pane.id },
                        );
                        input.onSubPanePan?.(pane.id, dx, dy);
                      }
                    : undefined
                  : input.onPanDelta
                    ? (dx, dy) => {
                        setStudioPrefs((prev) =>
                          prev.activeViewportPaneId === pane.id
                            ? prev
                            : { ...prev, activeViewportPaneId: pane.id },
                        );
                        input.onPanDelta?.(dx, dy);
                      }
                    : undefined
              }
              onDragPanEnd={
                pane.viewPreset !== 'active' && input.onSubPanePanCommit
                  ? () => input.onSubPanePanCommit?.(pane.id)
                  : undefined
              }
              onZoomDelta={(delta) => {
                if (pane.viewPreset !== 'active') {
                  const nextZoom = Math.max(
                    0.15,
                    Math.min(24.0, (pane.orthoZoom ?? 1.0) * Math.exp(-delta * 0.11)),
                  );
                  patchPane(pane.id, { orthoZoom: Number(nextZoom.toFixed(2)) });
                } else {
                  setStudioPrefs((prev) => ({ ...prev, activeViewportPaneId: pane.id }));
                  input.onZoomDelta?.(delta);
                }
              }}
              onResetCamera={() => {
                if (pane.viewPreset !== 'active') {
                  patchPane(pane.id, {
                    yawOffsetDeg: 0,
                    pitchOffsetDeg: 0,
                    orthoZoom: 1.0,
                    panOffset: [0, 0, 0],
                  });
                } else {
                  input.onResetPan?.();
                  input.onLevelHorizon();
                }
              }}
            />
          </div>
        );
      })}
    </div>
  );
};

export const StudioProRightDock: React.FC<{
  ctrl: StudioProController;
  legendNode?: React.ReactNode;
  inspectorContent?: React.ReactNode;
  cosmosGravityContent?: React.ReactNode;
}> = ({ ctrl, legendNode, inspectorContent, cosmosGravityContent }) => {
  const {
    input,
    studioPrefs,
    setStudioPrefs,
    mobileRightDrawerOpen,
    setMobileRightDrawerOpen,
    cosmosLegacySettingsDrawerOpen,
    setCosmosLegacySettingsDrawerOpen,
    selectPropertyTab,
  } = ctrl;
  const { telemetry, config, benchmarkCount, isMobileUi, onUpdateConfig, onChangeQualityPreset, onToggleCutaway } =
    input;

  const [outlinerCollapsedNodes, setOutlinerCollapsedNodes] = useState<Record<string, boolean>>({});
  const toggleOutlinerNode = (key: string) => {
    setOutlinerCollapsedNodes((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleRightDockSplitPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isMobileUi) return;
    e.preventDefault();
    e.stopPropagation();
    const startX = e.clientX;
    const startWidth = clampRightDockWidth(studioPrefs.rightDockWidthPx);
    const maxAllowed = Math.max(320, Math.floor(window.innerWidth * 0.54));

    const onMove = (mv: PointerEvent) => {
      const nextW = clampRightDockWidth(startWidth + (startX - mv.clientX), maxAllowed);
      setStudioPrefs((prev) =>
        prev.rightDockWidthPx === nextW ? prev : { ...prev, rightDockWidthPx: nextW },
      );
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  if (isMobileUi && !mobileRightDrawerOpen) {
    return null;
  }

  if (!isMobileUi && !studioPrefs.outlinerOpen && !studioPrefs.propertiesOpen) {
    return null;
  }

  const renderPropertiesBody = () => {
    if (studioPrefs.propertyTab === 'render_style') {
      return (
        <PagedScrollContainer
          outwardSide="left"
          pagerPlacement="footer"
          testId="studio-prop-render-style-panel"
          className="h-full"
          viewportClassName="p-3 space-y-3 text-xs text-slate-200"
        >
          <RenderStyleControls
            config={config}
            onUpdateConfig={onUpdateConfig}
            planetRadius={telemetry.planetRadius}
            testIdPrefix="studio-prop-render"
          />

          <div className="rounded-xs border border-slate-800 bg-[#0b111d] p-2.5 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1">
              <span className="font-semibold text-white flex items-center gap-1.5">
                <Sun className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>光照品质与视觉滤镜</span>
              </span>
              <span className="font-mono-tabular text-[10px] text-slate-400">
                {config.renderQuality.preset}
              </span>
            </div>
            <div className="grid grid-cols-4 gap-1">
              {RENDER_QUALITY_PRESETS.slice(0, 4).map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  title={tier.desc}
                  onClick={() => onChangeQualityPreset(tier.id)}
                  className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                    config.renderQuality.preset === tier.id
                      ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                      : 'border-slate-800 bg-[#070b14] text-slate-400 hover:text-white'
                  }`}
                >
                  {tier.shortLabel}
                </button>
              ))}
            </div>
            <label className="block space-y-1">
              <span className="text-[10px] text-slate-400 block">实时物理/影视级滤镜</span>
              <select
                value={config.visualFilter ?? 'none'}
                onChange={(e) =>
                  onUpdateConfig({ visualFilter: e.target.value as DirectorVisualFilter })
                }
                className="w-full h-7 rounded-xs border border-slate-700 bg-[#070b14] px-2 text-[11px] text-slate-100 focus:outline-none focus:border-sky-400"
              >
                {VISUAL_FILTER_META.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </PagedScrollContainer>
      );
    }

    return inspectorContent ? (
      <div className="h-full min-h-0 flex flex-col overflow-visible">{inspectorContent}</div>
    ) : (
      <div className="p-4 text-xs text-slate-400 space-y-2">
        <p>请选择右侧竖排属性图标打开对应工程检查器。</p>
      </div>
    );
  };

  const isCosmosMode = studioPrefs.workspacePreset === 'cosmos';

  return (
    <aside
      data-testid="studio-right-dock"
      style={
        isMobileUi
          ? undefined
          : { width: `${clampRightDockWidth(studioPrefs.rightDockWidthPx)}px` }
      }
      className={
        isMobileUi
          ? 'absolute top-0 right-0 bottom-0 w-[min(92vw,390px)] border-l border-slate-700 bg-[#080c15]/98 backdrop-blur-md flex flex-col min-h-0 overflow-visible z-30 shadow-2xl'
          : 'relative max-w-[54vw] shrink-0 h-full border-l border-slate-800 bg-[#080c15] flex flex-col min-h-0 overflow-visible z-10'
      }
    >
      {/* Zero-Loss Collapsible Legacy Workshop & System Settings Drawer in Cosmos Mode */}
      {isCosmosMode && cosmosLegacySettingsDrawerOpen && (
        <section
          data-testid="cosmos-legacy-settings-drawer"
          className="absolute top-0 right-0 md:right-full bottom-0 w-[min(94vw,430px)] border border-[#1E293B] bg-[#07090E] shadow-2xl z-40 flex flex-col min-h-0"
        >
          <div className="h-8 shrink-0 px-2.5 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 min-w-0">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
              <span className="text-[11px] font-mono font-semibold text-white truncate">
                原工坊与系统全量设置抽屉（零删减）
              </span>
            </div>
            <button
              type="button"
              tabIndex={-1}
              data-testid="cosmos-legacy-settings-close-btn"
              title="收起设置抽屉并返回精密观测站"
              onClick={() => {
                setCosmosLegacySettingsDrawerOpen(false);
                selectPropertyTab('gravity');
              }}
              className="h-5 px-1.5 border border-[#1E293B] bg-[#07090E] hover:border-[#F43F5E] text-slate-300 hover:text-white flex items-center gap-1 cursor-pointer text-[10px] font-mono"
            >
              <X className="w-3 h-3" />
              <span>收起</span>
            </button>
          </div>
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <nav
              aria-label="原工坊属性与系统分类"
              className="w-9 shrink-0 h-full border-r border-[#1E293B] bg-[#05070C] flex flex-col overflow-y-auto no-scrollbar py-0 items-stretch gap-0"
            >
              {PROPERTY_TABS.filter((t) => t.id !== 'gravity').map((tab) => {
                const active = studioPrefs.propertyTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`cosmos-legacy-tab-${tab.id}`}
                    title={tab.label}
                    onClick={() => selectPropertyTab(tab.id)}
                    data-active={active || undefined}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(tab.markerTypes))}
                    className={`w-full h-7 border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                      active
                        ? tab.accentClass
                        : 'border-transparent text-slate-400 hover:text-white hover:bg-[#0d1322]'
                    }`}
                  >
                    {tab.icon}
                  </button>
                );
              })}
            </nav>
            <div className="flex-1 min-w-0 min-h-0 overflow-hidden bg-[#080c15] flex flex-col">
              <div className="flex-1 min-h-0 overflow-visible">{renderPropertiesBody()}</div>
            </div>
          </div>
        </section>
      )}
      {!isMobileUi && (
        <div
          data-testid="studio-right-dock-resizer"
          title="拖拽左右分割条调节右侧属性栏宽度 · 双击重置默认宽度"
          onPointerDown={handleRightDockSplitPointerDown}
          onDoubleClick={(e) => {
            e.preventDefault();
            setStudioPrefs((prev) => ({ ...prev, rightDockWidthPx: 396 }));
          }}
          className="absolute top-0 bottom-0 left-0 w-1.5 cursor-ew-resize z-20 hover:bg-sky-400/50 active:bg-sky-400/80 transition-colors"
        />
      )}
      {/* Top Half: Blender-Style Scene Outliner */}
      {studioPrefs.outlinerOpen && (
        studioPrefs.workspacePreset === 'cosmos' ? (
          <CosmosFrameOutliner
            snapshot={input.gravitySnapshot ?? telemetry.gravitySandbox}
            config={config}
            isMobileUi={isMobileUi}
            onSelectBody={(id) => input.onSelectGravityBody?.(id)}
            onFocusBody={(id) => input.onFocusGravityBody?.(id)}
            onLockFrame={(bid, corot) => input.onLockGravityFrame?.(bid, corot)}
            onSelectGravityTab={() => selectPropertyTab('gravity')}
            onCollapseOutliner={() => setStudioPrefs((prev) => ({ ...prev, outlinerOpen: false }))}
            onCloseMobileDrawer={() => setMobileRightDrawerOpen(false)}
            onSetPrimaryOriginLocked={input.onSetPrimaryOriginLocked}
            onSetBodyParent={input.onSetGravityBodyParent}
            onDuplicateBody={input.onDuplicateGravityBody}
            onToggleBodyFrozen={input.onToggleGravityBodyFrozen}
            onToggleBodyOrbit={input.onToggleGravityBodyOrbit}
            onRemoveBody={input.onRemoveGravityBody}
            onRemoveDebrisBelt={input.onRemoveCosmosDebrisBelt}
          />
        ) : (
          <div
            data-testid="studio-outliner-pane"
            className="h-[186px] shrink-0 border-b border-slate-800 flex flex-col min-h-0 bg-[#090e18]"
          >
            <div className="px-2.5 py-1.5 border-b border-slate-800/80 bg-[#0d1322] flex items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-semibold text-white flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>场景大纲集合</span>
              </span>
              <div className="flex items-center gap-1">
                <span className="font-mono-tabular text-[10px] text-slate-400">
                  {telemetry.activeChunks} 区块
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  title="收起场景大纲"
                  onClick={() => setStudioPrefs((prev) => ({ ...prev, outlinerOpen: false }))}
                  className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                >
                  <ChevronUp className="w-3 h-3" />
                </button>
                {isMobileUi && (
                  <button
                    type="button"
                    tabIndex={-1}
                    title="关闭侧边抽屉"
                    onClick={() => setMobileRightDrawerOpen(false)}
                    className="w-5 h-5 rounded-xs text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            </div>

            <PagedScrollContainer
              outwardSide="left"
              pagerPlacement="footer"
              testId="studio-outliner-scroller"
              className="flex-1 min-h-0"
              viewportClassName="px-1.5 py-1 text-[11px] space-y-0.5"
            >
              <div className="flex items-center justify-between px-1.5 py-1 rounded-xs hover:bg-slate-800/50">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => toggleOutlinerNode('terrain')}
                  className="flex items-center gap-1.5 text-left text-slate-200 cursor-pointer flex-1 min-w-0"
                >
                  {outlinerCollapsedNodes.terrain ? (
                    <ChevronRight className="w-3 h-3 text-slate-500 shrink-0" />
                  ) : (
                    <ChevronDown className="w-3 h-3 text-slate-500 shrink-0" />
                  )}
                  <Box className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span className="truncate">行星体素地形</span>
                  <span className="font-mono-tabular text-[10px] text-slate-400">
                    ({(telemetry.terrainVertices / 1000).toFixed(1)}k 顶点)
                  </span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  title="切换平滑/方块几何"
                  onClick={() =>
                    onUpdateConfig({
                      terrainRenderMode: config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                    })
                  }
                  className="px-1.5 py-0.5 rounded-xs text-[10px] text-emerald-300 hover:bg-slate-800 cursor-pointer"
                >
                  {config.terrainRenderMode === 'blocky' ? '方块' : '曲面'}
                </button>
              </div>

              {!outlinerCollapsedNodes.terrain && (
                <div className="pl-5 space-y-0.5">
                  <div className="flex items-center justify-between px-1.5 py-0.5 rounded-xs hover:bg-slate-800/40">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => selectPropertyTab('render_style')}
                      className="flex items-center gap-1.5 text-left text-slate-300 cursor-pointer flex-1 min-w-0"
                    >
                      <Droplets className="w-3 h-3 text-cyan-400 shrink-0" />
                      <span className="truncate">多相流体 (水/熔岩/汽)</span>
                      <span className="font-mono-tabular text-[10px] text-cyan-300">
                        {telemetry.waterParticles + telemetry.magmaParticles}
                      </span>
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="暂停/恢复流体演化"
                      onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                      className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                    >
                      {config.simPaused ? (
                        <EyeOff className="w-3 h-3 text-amber-400" />
                      ) : (
                        <Eye className="w-3 h-3 text-cyan-300" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1.5 py-0.5 rounded-xs hover:bg-slate-800/40">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => selectPropertyTab('atmos')}
                      className="flex items-center gap-1.5 text-left text-slate-300 cursor-pointer flex-1 min-w-0"
                    >
                      <Sun className="w-3 h-3 text-amber-400 shrink-0" />
                      <span className="truncate">大气散射与恒星光照</span>
                      <span className="font-mono-tabular text-[10px] text-slate-400">
                        {config.sunElevationDeg.toFixed(0)}°
                      </span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1.5 py-0.5 rounded-xs hover:bg-slate-800/40">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => selectPropertyTab('system')}
                      className="flex items-center gap-1.5 text-left text-slate-300 cursor-pointer flex-1 min-w-0"
                    >
                      <Camera className="w-3 h-3 text-sky-400 shrink-0" />
                      <span className="truncate">摄像机 · {config.cameraMode}</span>
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="极点翻转解锁"
                      onClick={() =>
                        onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked })
                      }
                      className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                    >
                      {config.orbitCameraUnlocked ? (
                        <Unlock className="w-3 h-3 text-emerald-300" />
                      ) : (
                        <Lock className="w-3 h-3 text-slate-500" />
                      )}
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1.5 py-0.5 rounded-xs hover:bg-slate-800/40">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => selectPropertyTab('survey')}
                      className="flex items-center gap-1.5 text-left text-slate-300 cursor-pointer flex-1 min-w-0"
                    >
                      <Compass className="w-3 h-3 text-teal-400 shrink-0" />
                      <span className="truncate">地质控制网与钻孔</span>
                      <span className="font-mono-tabular text-[10px] text-teal-300">
                        {benchmarkCount}
                      </span>
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="开关坐标网格"
                      onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
                      className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                    >
                      <Grid
                        className={`w-3 h-3 ${config.showCoordGrid ? 'text-teal-300' : 'text-slate-600'}`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between px-1.5 py-0.5 rounded-xs hover:bg-slate-800/40">
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={() => selectPropertyTab('metabolism')}
                      className="flex items-center gap-1.5 text-left text-slate-300 cursor-pointer flex-1 min-w-0"
                    >
                      <FlaskConical className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="truncate">FVM 代谢与内部剖面</span>
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="开关行星四象限剖面切开"
                      onClick={onToggleCutaway}
                      className="w-5 h-5 flex items-center justify-center text-slate-400 hover:text-white cursor-pointer"
                    >
                      <Scissors
                        className={`w-3 h-3 ${telemetry.interiorCutawayEnabled ? 'text-amber-300' : 'text-slate-600'}`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </PagedScrollContainer>
          </div>
        )
      )}

      {/* Bottom Half: In Cosmos Mode show the 4-Tab Observatory Workbench cleanly; otherwise Blender-style Vertical Property Rail */}
      {(studioPrefs.propertiesOpen || isMobileUi) && (
        isCosmosMode ? (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden bg-[#07090E]">
            <div className="flex-1 min-h-0 overflow-visible flex flex-col">
              {cosmosGravityContent ?? renderPropertiesBody()}
            </div>
          </div>
        ) : (
          <div className="flex-1 min-h-0 flex overflow-visible">
            <nav
              aria-label="属性面板标签"
              className="w-9 shrink-0 h-full border-r border-slate-800 bg-[#060911] flex flex-col overflow-visible"
            >
              <PagedScrollContainer
                axis="vertical"
                outwardSide="left"
                pagerPlacement="ends"
                testId="studio-prop-tab-scroller"
                className="flex-1 min-h-0 w-full"
                viewportClassName="p-0 flex flex-col items-stretch gap-0"
              >
                {PROPERTY_TABS.map((tab) => {
                  const active = studioPrefs.propertyTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`studio-prop-tab-${tab.id}`}
                      title={tab.label}
                      onClick={() => selectPropertyTab(tab.id)}
                      data-active={active || undefined}
                      {...buildExplicitButtonMarkerProps(typesToMarkerColors(tab.markerTypes))}
                      className={`w-full h-7 rounded-xs border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                        active
                          ? tab.accentClass
                          : 'border-transparent text-slate-400 hover:text-white hover:bg-[#0d1322]'
                      }`}
                    >
                      {tab.icon}
                    </button>
                  );
                })}
                {!studioPrefs.outlinerOpen && (
                  <button
                    type="button"
                    tabIndex={-1}
                    title="展开场景大纲集合"
                    onClick={() => setStudioPrefs((prev) => ({ ...prev, outlinerOpen: true }))}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'probe']))}
                    className="mt-auto w-full h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-amber-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <FolderOpen className="w-3.5 h-3.5" />
                  </button>
                )}
              </PagedScrollContainer>
            </nav>

            <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-visible bg-[#080c15]">
              <div className="flex-1 min-h-0 overflow-visible">{renderPropertiesBody()}</div>
              {legendNode && (
                <PagedScrollContainer
                  outwardSide="left"
                  pagerPlacement="footer"
                  testId="studio-legend-scroller"
                  className="shrink-0 max-h-[200px] border-t border-slate-800"
                >
                  {legendNode}
                </PagedScrollContainer>
              )}
            </div>
          </div>
        )
      )}
    </aside>
  );
};

export const StudioProBottomTimeline: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const { input, studioPrefs, setStudioPrefs, setShortcutsHelpOpen } = ctrl;
  const {
    telemetry,
    config,
    onUpdateConfig,
    onChangeQualityPreset,
    onChangeLocomotionMode,
    onStepOnce,
    onRunDeepTimeEpoch,
    onInjectMetabolismPerturbation,
    onToggleDirector,
    onLevelHorizon,
    onFocusCamera,
    onToggleCutaway,
    onClearWater,
    onLockGravityFrame,
    onNotify,
  } = input;

  const hostRef = useRef<HTMLDivElement | null>(null);
  const footerRef = useRef<HTMLElement | null>(null);
  const [activePopover, setActivePopover] = useState<{
    id: BottomStatusPopoverId;
    anchorX: number;
    footerTopY: number;
  } | null>(null);

  const closePopover = useCallback(() => {
    setActivePopover(null);
  }, []);

  const toggleStatusPopover = useCallback(
    (id: BottomStatusPopoverId, el: HTMLElement) => {
      setActivePopover((prev) => {
        if (prev?.id === id) return null;
        const rect = el.getBoundingClientRect();
        const footerRect = footerRef.current?.getBoundingClientRect();
        return {
          id,
          anchorX: rect.left + rect.width / 2,
          footerTopY: footerRect ? footerRect.top : rect.top,
        };
      });
    },
    [],
  );

  useEffect(() => {
    if (!activePopover) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (hostRef.current?.contains(target)) return;
      if (target.closest('[data-ui-viewport-shield="true"]')) return;
      setActivePopover(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setActivePopover(null);
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [activePopover]);

  useEffect(() => {
    if (!studioPrefs.timelineOpen && activePopover) {
      setActivePopover(null);
    }
  }, [activePopover, studioPrefs.timelineOpen]);

  if (!studioPrefs.timelineOpen) return null;

  const displayMode: UiButtonDisplayMode = input.buttonDisplayMode ?? 'both';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const isIconOnly = displayMode === 'icon_only';

  const statusItemClass = (
    id: BottomStatusPopoverId,
    baseText: string,
    activeStyle: string,
    extraClass = '',
  ) =>
    `${extraClass} px-1.5 py-0.5 rounded-xs border transition-colors cursor-pointer whitespace-nowrap ${
      activePopover?.id === id
        ? activeStyle
        : `border-transparent ${baseText} hover:bg-slate-800/80`
    }`;

  return (
    <div ref={hostRef} className="shrink-0 relative z-30">
      {activePopover && (
        <StudioProBottomPopover
          popoverId={activePopover.id}
          anchorX={activePopover.anchorX}
          footerTopY={activePopover.footerTopY}
          telemetry={telemetry}
          config={config}
          viewportHudCompact={studioPrefs.viewportHudCompact}
          ribbonOpen={studioPrefs.ribbonOpen}
          leftRailOpen={studioPrefs.leftRailOpen}
          onUpdateConfig={onUpdateConfig}
          onToggleViewportHudCompact={() =>
            setStudioPrefs((prev) => ({
              ...prev,
              viewportHudCompact: !prev.viewportHudCompact,
            }))
          }
          onToggleRibbonOpen={() =>
            setStudioPrefs((prev) => ({ ...prev, ribbonOpen: !prev.ribbonOpen }))
          }
          onToggleLeftRailOpen={() =>
            setStudioPrefs((prev) => ({ ...prev, leftRailOpen: !prev.leftRailOpen }))
          }
          onChangeQualityPreset={onChangeQualityPreset}
          onChangeLocomotionMode={onChangeLocomotionMode}
          onStepOnce={onStepOnce}
          onRunDeepTimeEpoch={onRunDeepTimeEpoch}
          onInjectMetabolismPerturbation={onInjectMetabolismPerturbation}
          onLevelHorizon={onLevelHorizon}
          onFocusCamera={onFocusCamera}
          onToggleCutaway={onToggleCutaway}
          onClearWater={onClearWater}
          onLockGravityFrame={onLockGravityFrame}
          onNotify={onNotify}
          onClose={closePopover}
        />
      )}

      <footer
        ref={footerRef}
        data-testid="studio-bottom-timeline"
        className="shrink-0 h-8 border-t border-slate-800 bg-[#090d16] px-2.5 flex items-center justify-between gap-3 text-[11px] z-20"
      >
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-timeline-playpause"
            aria-label={config.simPaused ? '继续' : '运行'}
            title={config.simPaused ? '恢复实时物理仿真' : '暂停物理仿真'}
            onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
            className={`h-6 rounded-xs border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } ${
              config.simPaused
                ? 'border-amber-400/70 bg-amber-950/60 text-amber-100'
                : 'border-emerald-500/50 bg-emerald-950/40 text-emerald-200'
            }`}
          >
            {showBtnIcon &&
              (config.simPaused ? (
                <Play className="w-3 h-3 fill-current" />
              ) : (
                <Pause className="w-3 h-3" />
              ))}
            {showBtnText && <span>{config.simPaused ? '继续' : '运行'}</span>}
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="物理单步推进"
            title="物理单步推进"
            onClick={onStepOnce}
            className={`h-6 rounded-xs border border-slate-800 bg-[#0d1322] hover:border-slate-600 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer text-[10px] whitespace-nowrap ${
              displayMode === 'text_only' ? 'px-1.5' : 'w-6'
            }`}
          >
            {showBtnIcon && <StepForward className="w-3.5 h-3.5" />}
            {displayMode === 'text_only' && <span>单步</span>}
          </button>
          <button
            type="button"
            tabIndex={-1}
            title="推进深时地质演化 +10 Myr"
            onClick={() => {
              onRunDeepTimeEpoch(10);
              onNotify('深时地质演化 +10 Myr');
            }}
            className="hidden sm:flex h-6 px-2 rounded-xs border border-slate-800 bg-[#0d1322] hover:border-purple-400 text-[10px] text-purple-200 items-center cursor-pointer whitespace-nowrap"
          >
            +10 Myr
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="导演轴"
            title="打开多轨视频导演工作室 [F9]"
            onClick={onToggleDirector}
            className={`hidden md:flex h-6 rounded-xs border border-slate-800 bg-[#0d1322] hover:border-pink-400 text-[10px] text-pink-200 items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            }`}
          >
            {showBtnIcon && <Clapperboard className="w-3 h-3" />}
            {showBtnText && <span>导演轴</span>}
          </button>
        </div>

        <div className="flex items-center gap-1 font-mono-tabular text-[10.5px] text-slate-300 overflow-x-auto no-scrollbar">
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-time"
            aria-expanded={activePopover?.id === 'time'}
            title="点击弹出模拟时间、流速与深时演化小组件"
            onClick={(e) => toggleStatusPopover('time', e.currentTarget)}
            className={statusItemClass(
              'time',
              'hover:text-cyan-300',
              'border-cyan-400/70 bg-cyan-950/60 text-cyan-200',
            )}
          >
            模拟时间 {telemetry.simTimeSec.toFixed(1)}s
          </button>
          <span className="text-slate-600" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-gravity"
            aria-expanded={activePopover?.id === 'gravity'}
            title="点击弹出重力系数与引力场可视化小组件"
            onClick={(e) => toggleStatusPopover('gravity', e.currentTarget)}
            className={statusItemClass(
              'gravity',
              'hover:text-amber-300',
              'border-amber-400/70 bg-amber-950/60 text-amber-200',
            )}
          >
            重力 {config.gravityScale.toFixed(2)}×
          </button>
          <span className="text-slate-600 hidden md:inline" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-altitude"
            aria-expanded={activePopover?.id === 'altitude'}
            title="点击弹出海拔、相机模式与移动控制小组件"
            onClick={(e) => toggleStatusPopover('altitude', e.currentTarget)}
            className={statusItemClass(
              'altitude',
              'hover:text-emerald-300',
              'border-emerald-400/70 bg-emerald-950/60 text-emerald-200',
              'hidden md:inline',
            )}
          >
            海拔 {telemetry.altitude.toFixed(1)}m
          </button>
          <span className="text-slate-600 hidden lg:inline" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-scale"
            aria-expanded={activePopover?.id === 'scale'}
            title="点击弹出观察尺度与笔刷半径联动小组件"
            onClick={(e) => toggleStatusPopover('scale', e.currentTarget)}
            className={statusItemClass(
              'scale',
              'hover:text-purple-300',
              'border-purple-400/70 bg-purple-950/60 text-purple-200',
              'hidden lg:inline',
            )}
          >
            尺度 {formatPlayerScaleLabel(config.playerScale)}
          </button>
        </div>

        <div className="flex items-center gap-1 font-mono-tabular text-[10.5px] text-slate-400 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-backend"
            aria-expanded={activePopover?.id === 'backend'}
            title="点击弹出渲染后端、画质档位与管线开关小组件"
            onClick={(e) => toggleStatusPopover('backend', e.currentTarget)}
            className={statusItemClass(
              'backend',
              'text-emerald-300 hover:text-emerald-200',
              'border-emerald-400/70 bg-emerald-950/60 text-emerald-100',
            )}
          >
            {telemetry.backend}
          </button>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-fps"
            aria-expanded={activePopover?.id === 'fps'}
            title="点击弹出帧率、内部分辨率与界面精简小组件"
            onClick={(e) => toggleStatusPopover('fps', e.currentTarget)}
            className={statusItemClass(
              'fps',
              'hover:text-cyan-300',
              'border-cyan-400/70 bg-cyan-950/60 text-cyan-100',
            )}
          >
            {Math.round(telemetry.fps)} FPS
          </button>
          <span className="hidden sm:inline" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-terrain"
            aria-expanded={activePopover?.id === 'terrain'}
            title="点击弹出地形网格、算法、LOD与剖切小组件"
            onClick={(e) => toggleStatusPopover('terrain', e.currentTarget)}
            className={statusItemClass(
              'terrain',
              'hover:text-sky-300',
              'border-sky-400/70 bg-sky-950/60 text-sky-100',
              'hidden sm:inline',
            )}
          >
            {(telemetry.terrainVertices / 1000).toFixed(1)}k 顶点
          </button>
          <span className="hidden md:inline" aria-hidden="true">
            ·
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="studio-status-item-fluid"
            aria-expanded={activePopover?.id === 'fluid'}
            title="点击弹出流体粒子、风格、压强与排空小组件"
            onClick={(e) => toggleStatusPopover('fluid', e.currentTarget)}
            className={statusItemClass(
              'fluid',
              'text-cyan-300 hover:text-cyan-200',
              'border-cyan-400/70 bg-cyan-950/60 text-cyan-100',
              'hidden md:inline',
            )}
          >
            {telemetry.waterParticles + telemetry.magmaParticles} 流体
          </button>
          {input.onToggleScienceTimeline && (() => {
            const sci = telemetry.systemScience;
            const statusColor =
              sci?.overallStatus === 'violated'
                ? 'bg-[#F43F5E]'
                : sci?.overallStatus === 'warning'
                  ? 'bg-[#F59E0B]'
                  : sci?.overallStatus === 'open_boundary'
                    ? 'bg-[#38BDF8]'
                    : 'bg-[#10B981]';
            return (
              <>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="toggle-science-timeline-btn"
                  aria-pressed={Boolean(input.scienceTimelineOpen)}
                  title="打开/收起多轨科学时间轴（熵增 · 因果链 · 守恒账本 · 事件表）"
                  onClick={() => input.onToggleScienceTimeline?.()}
                  className={`h-5 px-1.5 border rounded-xs inline-flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    input.scienceTimelineOpen
                      ? 'border-[#06B6D4] bg-cyan-950/70 text-cyan-100'
                      : 'border-transparent hover:border-[#06B6D4]/70 hover:text-cyan-200 text-slate-300'
                  }`}
                >
                  <span className={`w-1.5 h-1.5 rounded-full ${statusColor}`} aria-hidden="true" />
                  <span>时间轴</span>
                  {sci && sci.eventCount > 0 && (
                    <span className="text-slate-400">{sci.eventCount}</span>
                  )}
                </button>
              </>
            );
          })()}
          <button
            type="button"
            tabIndex={-1}
            aria-label="快捷键指南"
            title="快捷键指南 [?]"
            onClick={() => setShortcutsHelpOpen(true)}
            className={`h-5 rounded-xs hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer ml-1 text-[10px] whitespace-nowrap ${
              displayMode === 'text_only' ? 'px-1.5' : 'w-5'
            }`}
          >
            {showBtnIcon && <Keyboard className="w-3 h-3" />}
            {displayMode === 'text_only' && <span>键位</span>}
          </button>
        </div>
      </footer>
    </div>
  );
};

export const StudioProDialogs: React.FC<{ ctrl: StudioProController }> = ({ ctrl }) => {
  const {
    input,
    studioPrefs,
    setStudioPrefs,
    quickPopupOpen,
    setQuickPopupOpen,
    quickManagerOpen,
    setQuickManagerOpen,
    shortcutsHelpOpen,
    setShortcutsHelpOpen,
    executeCommand,
  } = ctrl;

  const customTools = useMemo(() => input.tools.filter((t) => t.isCustom), [input.tools]);

  return (
    <>
      <StudioQuickFavoritesPopup
        open={quickPopupOpen}
        quickFavoriteIds={studioPrefs.quickFavoriteIds}
        customTools={customTools}
        onExecuteCommand={executeCommand}
        onRemoveFavorite={(id) =>
          setStudioPrefs((prev) => ({
            ...prev,
            quickFavoriteIds: removeQuickFavoriteId(prev.quickFavoriteIds, id),
          }))
        }
        onMoveFavorite={(id, dir) =>
          setStudioPrefs((prev) => ({
            ...prev,
            quickFavoriteIds: moveQuickFavoriteId(prev.quickFavoriteIds, id, dir),
          }))
        }
        onOpenManager={() => setQuickManagerOpen(true)}
        onClose={() => setQuickPopupOpen(false)}
      />

      <StudioQuickFavoritesManagerModal
        open={quickManagerOpen}
        quickFavoriteIds={studioPrefs.quickFavoriteIds}
        qatIds={studioPrefs.qatIds}
        customTools={customTools}
        onToggleFavorite={(id) =>
          setStudioPrefs((prev) => ({
            ...prev,
            quickFavoriteIds: toggleQuickFavoriteId(prev.quickFavoriteIds, id),
          }))
        }
        onMoveFavorite={(id, dir) =>
          setStudioPrefs((prev) => ({
            ...prev,
            quickFavoriteIds: moveQuickFavoriteId(prev.quickFavoriteIds, id, dir),
          }))
        }
        onToggleQat={(id) =>
          setStudioPrefs((prev) => ({
            ...prev,
            qatIds: toggleQuickFavoriteId(prev.qatIds, id),
          }))
        }
        onMoveQat={(id, dir) =>
          setStudioPrefs((prev) => ({
            ...prev,
            qatIds: moveQuickFavoriteId(prev.qatIds, id, dir),
          }))
        }
        onResetDefaults={(target) =>
          setStudioPrefs((prev) => ({
            ...prev,
            quickFavoriteIds:
              target === 'quick' ? [...DEFAULT_QUICK_FAVORITE_IDS] : prev.quickFavoriteIds,
            qatIds: target === 'qat' ? [...DEFAULT_QAT_IDS] : prev.qatIds,
          }))
        }
        onExecuteCommand={executeCommand}
        onClose={() => setQuickManagerOpen(false)}
      />

      <StudioShortcutsHelpModal
        open={shortcutsHelpOpen}
        onClose={() => setShortcutsHelpOpen(false)}
      />
    </>
  );
};
