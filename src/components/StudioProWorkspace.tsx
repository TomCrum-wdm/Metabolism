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
  Keyboard,
  Layers,
  LayoutGrid,
  Lock,
  Magnet,
  Maximize2,
  Monitor,
  MoreHorizontal,
  Mountain,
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
import { TerrainOverlayMode } from '../engine/voxelPlanet';
import {
  CameraMode,
  SandboxConfig,
  SandboxTelemetry,
} from '../engine/webgpuScene';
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
import { CosmosFrameOutliner, CosmosLeftToolbar } from './CosmosStudioRail';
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
import { UiButtonDisplayMode } from '../engine/persistence';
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
  onFocusCamera: () => void;
  onLevelHorizon: () => void;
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
  pointerPrefs?: PointerPrefs;
  onUpdatePointerPrefs?: (partial: Partial<PointerPrefs>) => void;
  onSelectPointerPreset?: (preset: PointerPresetDef) => void;
  onOpenDebugInspector?: () => void;
  buttonDisplayMode?: UiButtonDisplayMode;
  onChangeButtonDisplayMode?: (mode: UiButtonDisplayMode) => void;
  iconStyle?: import('../engine/persistence').UiIconStyle;
  onChangeIconStyle?: (style: import('../engine/persistence').UiIconStyle) => void;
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
        title: '文件与星球存档',
        commandIds: ['file:quick_save', 'file:seed_modal', 'file:reset_planet', 'file:share_modal'],
      },
      {
        title: '会话控制',
        commandIds: ['file:return_title'],
      },
    ],
  },
  {
    id: 'edit',
    label: '编辑',
    groups: [
      {
        title: '编辑历史',
        commandIds: ['edit:undo', 'edit:redo'],
      },
      {
        title: '环境清理与参数',
        commandIds: ['edit:clear_water', 'edit:open_tool_studio', 'edit:open_settings'],
      },
    ],
  },
  {
    id: 'view',
    label: '视图',
    groups: [
      {
        title: '摄像机与姿态',
        commandIds: [
          'view:next_camera',
          'view:camera_orbit',
          'view:camera_first_person',
          'view:camera_compound_eye',
          'view:focus_cursor',
          'view:level_horizon',
          'view:toggle_orbit_unlock',
        ],
      },
      {
        title: '辅助网格与指示器',
        commandIds: [
          'view:toggle_wireframe',
          'view:toggle_voxel_edges',
          'view:toggle_coord_grid',
          'view:toggle_gravity_vectors',
          'view:toggle_gyro',
          'view:cycle_gyro_style',
        ],
      },
      {
        title: '多视口与三视图分屏',
        commandIds: ['view:toggle_triview_quad', 'view:add_viewport_pane'],
      },
    ],
  },
  {
    id: 'modeling',
    label: '建模',
    groups: [
      {
        title: '体素雕刻与流体喷涂',
        commandIds: [
          'tool:carve',
          'tool:build',
          'tool:smooth',
          'tool:water',
          'tool:magma',
          'tool:megaLaser',
          'tool:tractorBeam',
        ],
      },
    ],
  },
  {
    id: 'render',
    label: '渲染',
    groups: [
      {
        title: '地形几何与流体算法',
        commandIds: [
          'render:cycle_terrain_mode',
          'render:cycle_smooth_algo',
          'render:cycle_blocky_algo',
          'render:cycle_fluid_style',
          'render:fluid_hybrid',
          'render:fluid_ssfr',
          'render:fluid_metaball',
        ],
      },
      {
        title: '摄影棚与输出',
        commandIds: ['render:screenshot', 'render:open_director', 'render:open_atmos'],
      },
    ],
  },
  {
    id: 'geology',
    label: '地质',
    groups: [
      {
        title: '勘探、测量与热力学',
        commandIds: [
          'geo:cycle_overlay',
          'geo:open_maps',
          'geo:open_survey',
          'geo:drop_benchmark',
          'geo:drill_borehole',
        ],
      },
      {
        title: '演化、代谢与时间控制',
        commandIds: [
          'geo:open_metabolism',
          'geo:toggle_cutaway',
          'sim:toggle_pause',
          'sim:step_once',
          'geo:deep_time_step',
        ],
      },
    ],
  },
  {
    id: 'window',
    label: '窗口',
    groups: [
      {
        title: '工作区子面板与快速操作',
        commandIds: [
          'win:open_quick_popup',
          'win:toggle_ribbon',
          'win:toggle_quick_bar',
          'win:toggle_outliner',
          'win:toggle_timeline',
        ],
      },
      {
        title: '三大 UI 形态与全屏',
        commandIds: [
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
        title: '指南、诊断与协同',
        commandIds: ['help:shortcuts', 'help:open_debug', 'help:open_companion'],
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
  game: <Gamepad2 className="w-3.5 h-3.5 shrink-0" />,
  modeling: <Box className="w-3.5 h-3.5 shrink-0" />,
  rendering: <Layers className="w-3.5 h-3.5 shrink-0" />,
  video: <Film className="w-3.5 h-3.5 shrink-0" />,
  geology: <Mountain className="w-3.5 h-3.5 shrink-0" />,
  metabolism: <FlaskConical className="w-3.5 h-3.5 shrink-0" />,
  cosmos: <Orbit className="w-3.5 h-3.5 shrink-0" />,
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
      onNotify(`已切换工作区布局：${preset.label}`);
    },
    [onNotify, onSelectRightTab, onSelectToolById, onUpdateConfig],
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
        default:
          break;
      }
    },
    [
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
    onNotify,
  } = input;

  const menuHostRef = useRef<HTMLDivElement | null>(null);
  const menuSlotRef = useRef<HTMLDivElement | null>(null);
  const wsSlotRef = useRef<HTMLDivElement | null>(null);
  const cosmosScenarioSlotRef = useRef<HTMLDivElement | null>(null);
  const menuMeasureRef = useRef<HTMLDivElement | null>(null);
  const wsMeasureRef = useRef<HTMLDivElement | null>(null);

  const [menuOverflowOpen, setMenuOverflowOpen] = useState(false);
  const [expandedOverflowMenuId, setExpandedOverflowMenuId] = useState<MenuId | null>(null);
  const [wsOverflowOpen, setWsOverflowOpen] = useState(false);
  const [cosmosScenarioOverflowOpen, setCosmosScenarioOverflowOpen] = useState(false);
  const [headerWidth, setHeaderWidth] = useState<number>(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const [menuSlotWidth, setMenuSlotWidth] = useState<number>(420);
  const [wsSlotWidth, setWsSlotWidth] = useState<number>(540);
  const [cosmosScenarioWidth, setCosmosScenarioWidth] = useState<number>(380);
  const [menuItemWidths, setMenuItemWidths] = useState<number[]>(() => MENU_DEFS.map(() => 42));
  const [wsItemWidths, setWsItemWidths] = useState<number[]>(() =>
    STUDIO_WORKSPACE_PRESETS.map(() => 58),
  );

  useEffect(() => {
    if (!openMenu && !customLayoutDraftOpen && !menuOverflowOpen && !wsOverflowOpen && !cosmosScenarioOverflowOpen) {
      return;
    }
    const onPointerDown = (e: PointerEvent) => {
      if (menuHostRef.current && !menuHostRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setCustomLayoutDraftOpen(false);
        setMenuOverflowOpen(false);
        setWsOverflowOpen(false);
        setCosmosScenarioOverflowOpen(false);
      }
    };
    window.addEventListener('pointerdown', onPointerDown, true);
    return () => window.removeEventListener('pointerdown', onPointerDown, true);
  }, [
    cosmosScenarioOverflowOpen,
    customLayoutDraftOpen,
    menuOverflowOpen,
    openMenu,
    setCustomLayoutDraftOpen,
    setOpenMenu,
    wsOverflowOpen,
  ]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.round(entry.contentRect.width);
        if (entry.target === menuHostRef.current && w > 0) {
          setHeaderWidth(w);
        } else if (entry.target === menuSlotRef.current && w > 0) {
          setMenuSlotWidth(w);
        } else if (entry.target === wsSlotRef.current && w > 0) {
          setWsSlotWidth(w);
        } else if (entry.target === cosmosScenarioSlotRef.current && w > 0) {
          setCosmosScenarioWidth(w);
        }
      }
    });
    if (menuHostRef.current) ro.observe(menuHostRef.current);
    if (menuSlotRef.current) ro.observe(menuSlotRef.current);
    if (wsSlotRef.current) ro.observe(wsSlotRef.current);
    if (cosmosScenarioSlotRef.current) ro.observe(cosmosScenarioSlotRef.current);
    return () => ro.disconnect();
  }, [studioPrefs.workspacePreset, studioPrefs.customWorkspaces.length]);

  const displayMode: UiButtonDisplayMode = input.buttonDisplayMode ?? 'both';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const isIconOnly = displayMode === 'icon_only';

  useEffect(() => {
    if (menuMeasureRef.current) {
      const children = Array.from(menuMeasureRef.current.children) as HTMLElement[];
      if (children.length === MENU_DEFS.length) {
        const nextW = children.map((el) => Math.ceil(el.getBoundingClientRect().width) || 42);
        setMenuItemWidths(nextW);
      }
    }
    if (wsMeasureRef.current) {
      const children = Array.from(wsMeasureRef.current.children) as HTMLElement[];
      if (children.length > 0) {
        const nextW = children.map((el) => Math.ceil(el.getBoundingClientRect().width) || 58);
        setWsItemWidths(nextW);
      }
    }
  }, [studioPrefs.customWorkspaces.length, displayMode]);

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
    () => allWsEntries.map((_, i) => wsItemWidths[i] ?? 64),
    [allWsEntries, wsItemWidths],
  );

  const wsMaxBudgetPx = useMemo(() => {
    const btnModeW =
      input.onChangeButtonDisplayMode && headerWidth >= 768
        ? displayMode === 'icon_only'
          ? 92
          : displayMode === 'text_only'
            ? 128
            : 162
        : 0;
    if (studioPrefs.workspacePreset === 'cosmos') {
      return Math.max(96, Math.floor((headerWidth - btnModeW) * 0.34));
    }
    const qatW = headerWidth >= 640 ? (displayMode === 'both' ? 250 : 210) : 42;
    const uiModeW = headerWidth >= 768 ? 168 : 0;
    const freeW = Math.max(180, headerWidth - qatW - uiModeW - btnModeW - 36);
    return Math.max(96, Math.floor(freeW * 0.56));
  }, [displayMode, headerWidth, input.onChangeButtonDisplayMode, studioPrefs.workspacePreset]);

  const wsSplit = useMemo(
    () =>
      partitionOverflowWithActive(
        allWsEntries,
        wsNormalizedWidths,
        Math.min(wsSlotWidth, wsMaxBudgetPx) - (studioPrefs.workspacePreset === 'cosmos' ? 6 : 30),
        52,
        activeWsIndex,
        2,
      ),
    [activeWsIndex, allWsEntries, studioPrefs.workspacePreset, wsMaxBudgetPx, wsNormalizedWidths, wsSlotWidth],
  );

  const visibleMenuCount = useMemo(
    () => computeOverflowSplitIndex(menuItemWidths, menuSlotWidth, 62, 2),
    [menuItemWidths, menuSlotWidth],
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
      { id: 'solar_system', label: '完整行星系' },
      { id: 'binary_stars', label: '双星系统' },
      { id: 'planetary_collision', label: '行星巨撞' },
      { id: 'stellar_endgame', label: '恒星演灭' },
      { id: 'roche_ring', label: '洛希撕裂' },
    ] as const;
    const visibleScenarioCount = computeOverflowSplitIndex(
      [68, 56, 56, 56, 56],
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

            {/* Workspace Presets Switcher with Responsive Overflow Collapse */}
            <div
              ref={wsSlotRef}
              style={{ maxWidth: `${wsMaxBudgetPx}px` }}
              className="flex items-center gap-0.5 bg-[#0B0E17] border border-[#1E293B] p-0.5 relative"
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

              {(wsSplit.overflow.length > 0 || (input.onChangeButtonDisplayMode && headerWidth < 768)) && (
                <div className="relative shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="cosmos-workspace-overflow-btn"
                    title="展开被折叠的工作区选项"
                    onClick={() => {
                      setWsOverflowOpen((v) => !v);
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

  const renderMenuDropdownItems = (menu: (typeof MENU_DEFS)[number], closeAfter = false) => (
    <>
      {menu.groups.map((grp, gIdx) => (
        <div
          key={grp.title}
          className={gIdx > 0 ? 'border-t border-slate-800 mt-1 pt-1' : ''}
        >
          <div className="px-3 py-1 text-[10px] font-medium text-slate-500">
            {grp.title}
          </div>
          {grp.commandIds.map((cmdId) => {
            const cmd = getStudioCommandMeta(cmdId, customToolNames);
            if (!cmd) return null;
            const isFav = studioPrefs.quickFavoriteIds.includes(cmd.id);
            return (
              <div
                key={cmd.id}
                className="flex items-center justify-between gap-1 px-1.5 hover:bg-sky-950/60"
              >
                <button
                  type="button"
                  data-testid={`studio-menu-item-${cmd.id}`}
                  onClick={() => {
                    executeCommand(cmd.id);
                    if (closeAfter) setMenuOverflowOpen(false);
                  }}
                  className="flex-1 min-w-0 px-1.5 py-1.5 text-left flex items-center justify-between gap-2 cursor-pointer"
                >
                  <span className="text-[11px] text-slate-100 truncate">
                    {cmd.label}
                  </span>
                  {cmd.shortcut && (
                    <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                      {cmd.shortcut}
                    </span>
                  )}
                </button>
                <button
                  type="button"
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
                  className={`w-6 h-6 rounded-xs flex items-center justify-center cursor-pointer shrink-0 ${
                    isFav
                      ? 'text-amber-400'
                      : 'text-slate-600 hover:text-amber-300'
                  }`}
                >
                  <Star
                    className={`w-3 h-3 ${isFav ? 'fill-amber-400' : ''}`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      ))}

      <div className="border-t border-slate-800 mt-1 pt-1 px-2 pb-0.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            setOpenMenu(null);
            setMenuOverflowOpen(false);
            setQuickManagerOpen(true);
          }}
          className="w-full h-6 px-2 rounded-xs bg-[#080c15] hover:bg-amber-950/60 border border-slate-800 hover:border-amber-500/50 text-[10.5px] text-amber-200 flex items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-3 h-3" />
          <span>手动添加功能到快速操作</span>
        </button>
      </div>
    </>
  );

  const renderQatIcon = (cmdId: string) => {
    switch (cmdId) {
      case 'file:quick_save':
        return <Save className="w-3.5 h-3.5 text-emerald-300" />;
      case 'edit:undo':
        return <Undo2 className="w-3.5 h-3.5 text-sky-300" />;
      case 'edit:redo':
        return <Redo2 className="w-3.5 h-3.5 text-sky-300" />;
      case 'sim:toggle_pause':
        return config.simPaused ? (
          <Play className="w-3.5 h-3.5 text-amber-300" />
        ) : (
          <Pause className="w-3.5 h-3.5 text-emerald-300" />
        );
      case 'render:screenshot':
        return <Aperture className="w-3.5 h-3.5 text-cyan-300" />;
      default:
        return <Sparkles className="w-3.5 h-3.5 text-amber-300" />;
    }
  };

  return (
    <div data-testid="studio-pro-top-chrome" className="shrink-0 flex flex-col z-40">
      {/* Offscreen Measurement Mirror for Menu & Workspace Responsive Collapse */}
      <div
        aria-hidden="true"
        className="fixed -top-[9999px] left-0 pointer-events-none invisible flex gap-4"
      >
        <div ref={menuMeasureRef} className="flex items-center gap-0.5">
          {MENU_DEFS.map((m) => (
            <span key={m.id} className="h-6 px-2 text-[11px] font-medium whitespace-nowrap">
              {m.label}
            </span>
          ))}
        </div>
        <div ref={wsMeasureRef} className="flex items-center gap-0.5">
          {allWsEntries.map((entry) => (
            <span key={entry.key} className="h-6 px-2 text-[11px] flex items-center gap-1 whitespace-nowrap">
              <span className="w-3.5 h-3.5 shrink-0" />
              <span>{entry.kind === 'preset' ? entry.preset.shortLabel : entry.slot.name}</span>
            </span>
          ))}
        </div>
      </div>

      {/* 1. TOP OFFICE + BLENDER INTEGRATED MENU BAR & WORKSPACE LAYOUT SWITCHER */}
      <header
        ref={menuHostRef}
        data-testid="studio-top-menubar"
        className="shrink-0 h-8 border-b border-slate-800 bg-[#0a0f1b] px-2 flex items-center justify-between gap-2 z-40 relative"
      >
        {/* Left: Brand + Office Quick Access Toolbar (QAT) + Pulldown Menus with Overflow Collapse */}
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <div className="flex items-center gap-1.5 pr-1.5 border-r border-slate-800 shrink-0">
            <Globe2 className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="hidden xl:inline font-display text-xs font-semibold tracking-tight text-white whitespace-nowrap">
              Metabolism
            </span>
          </div>

          {/* Office Quick Access Toolbar (QAT) */}
          <div
            data-testid="studio-qat-bar"
            className="hidden sm:flex items-center gap-0.5 pr-1.5 mr-1 border-r border-slate-800 shrink-0"
          >
            {qatItems.map((cmd) => (
              <button
                key={cmd.id}
                type="button"
                tabIndex={-1}
                data-testid={`studio-qat-${cmd.id}`}
                aria-label={cmd.label}
                title={`${cmd.label}${cmd.shortcut ? ` [${cmd.shortcut}]` : ''}`}
                onClick={() => executeCommand(cmd.id)}
                className={`h-6 rounded-xs hover:bg-slate-800 flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                  displayMode === 'text_only' ? 'px-1.5 text-[9.5px] text-slate-200 whitespace-nowrap' : 'w-6'
                }`}
              >
                {showBtnIcon && renderQatIcon(cmd.id)}
                {displayMode === 'text_only' && <span>{cmd.shortLabel}</span>}
              </button>
            ))}
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-qf-open-btn"
              aria-label="快速操作"
              title="打开可自定义快速操作菜单 [Q]"
              onClick={() => setQuickPopupOpen(true)}
              className={`h-6 rounded-xs border border-amber-500/40 bg-amber-950/35 hover:bg-amber-900/50 text-[10px] font-medium text-amber-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ml-0.5 shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-1.5'
              }`}
            >
              {showBtnIcon && <Star className="w-3 h-3 text-amber-400 fill-amber-400/30 shrink-0" />}
              {showBtnText && (
                <>
                  <span className={displayMode === 'text_only' ? 'inline' : 'hidden lg:inline'}>快速操作</span>
                  <span className="font-mono-tabular text-[9.5px] text-amber-300/90">[Q]</span>
                </>
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-qf-manage-btn"
              aria-label="管理快速操作"
              title="手动添加或管理快速操作功能"
              onClick={() => setQuickManagerOpen(true)}
              className={`h-6 rounded-xs hover:bg-slate-800 text-slate-400 hover:text-amber-300 flex items-center justify-center cursor-pointer shrink-0 ${
                displayMode === 'text_only' ? 'px-1.5 text-[9.5px] whitespace-nowrap' : 'w-6'
              }`}
            >
              {showBtnIcon && <Plus className="w-3.5 h-3.5" />}
              {displayMode === 'text_only' && <span>管理</span>}
            </button>
          </div>

          {/* Top Menu Bar (开始, 编辑, 视图, 建模, 渲染, 地质, 窗口, 帮助) + Responsive Collapse Button */}
          <nav
            ref={menuSlotRef}
            aria-label="融合工坊主菜单"
            className="flex-1 min-w-0 flex items-center gap-0.5 relative"
          >
            {visibleMenus.map((menu) => {
              const isOpen = openMenu === menu.id;
              return (
                <div key={menu.id} className="relative shrink-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid={`studio-menu-${menu.id}`}
                    aria-expanded={isOpen}
                    onMouseEnter={() => {
                      if (openMenu && openMenu !== menu.id) {
                        setOpenMenu(menu.id);
                      }
                    }}
                    onClick={() => {
                      setMenuOverflowOpen(false);
                      setWsOverflowOpen(false);
                      setOpenMenu((prev) => (prev === menu.id ? null : menu.id));
                    }}
                    className={`h-6 px-2 rounded-xs text-[11px] font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      isOpen
                        ? 'bg-sky-600 text-white'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
                    }`}
                  >
                    {menu.label}
                  </button>

                  {isOpen && (() => {
                    const anchorRect = menuHostRef.current
                      ?.querySelector(`[data-testid="studio-menu-${menu.id}"]`)
                      ?.getBoundingClientRect();
                    return (
                      <div
                        data-testid={`studio-dropdown-${menu.id}`}
                        data-ui-viewport-shield="true"
                        className="fixed w-72 rounded-xs border border-slate-700 bg-[#0b101d] shadow-2xl py-1 z-50 text-slate-200"
                        style={{
                          top: `${Math.round(anchorRect?.bottom ?? 32) + 2}px`,
                          left: `${Math.max(
                            8,
                            Math.min(
                              (typeof window !== 'undefined' ? window.innerWidth : 1280) - 296,
                              anchorRect?.left ?? 16,
                            ),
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
                    tabIndex={-1}
                    data-testid="studio-menu-overflow-btn"
                    aria-expanded={menuOverflowOpen}
                    title={`展开其余 ${overflowMenus.length} 个被折叠的主菜单栏`}
                    onClick={() => {
                      setOpenMenu(null);
                      setWsOverflowOpen(false);
                      setExpandedOverflowMenuId((prev) => prev ?? overflowMenus[0]?.id ?? null);
                      setMenuOverflowOpen((v) => !v);
                    }}
                    className={`h-6 px-1.5 rounded-xs border text-[10.5px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      menuOverflowOpen
                        ? 'border-sky-400 bg-sky-600 text-white'
                        : 'border-slate-700 bg-[#0d1322] text-sky-200 hover:border-sky-400 hover:text-white'
                    }`}
                  >
                    {showBtnIcon && <MoreHorizontal className="w-3.5 h-3.5 shrink-0" />}
                    {showBtnText && <span className="font-mono-tabular">+{overflowMenus.length}</span>}
                  </button>

                {menuOverflowOpen && (() => {
                  const anchorRect = menuHostRef.current
                    ?.querySelector('[data-testid="studio-menu-overflow-btn"]')
                    ?.getBoundingClientRect();
                  return (
                  <div
                    data-testid="studio-menu-overflow-popover"
                    data-ui-viewport-shield="true"
                    className="fixed w-[340px] max-w-[94vw] rounded-xs border border-slate-700 bg-[#0b101d] shadow-2xl z-50 text-slate-200 flex overflow-hidden"
                    style={{
                      top: `${Math.round(anchorRect?.bottom ?? 32) + 2}px`,
                      left: `${Math.max(
                        8,
                        Math.min(
                          (typeof window !== 'undefined' ? window.innerWidth : 1280) - 348,
                          anchorRect?.left ?? 40,
                        ),
                      )}px`,
                    }}
                  >
                    <div className="w-24 shrink-0 border-r border-slate-800 bg-[#070b14] py-1 space-y-0.5">
                      <div className="px-2 py-0.5 text-[9.5px] text-slate-500 border-b border-slate-800">
                        折叠菜单
                      </div>
                      {overflowMenus.map((om) => {
                        const active = (expandedOverflowMenuId ?? overflowMenus[0]?.id) === om.id;
                        return (
                          <button
                            key={om.id}
                            type="button"
                            data-testid={`studio-overflow-menu-tab-${om.id}`}
                            onClick={() => setExpandedOverflowMenuId(om.id)}
                            className={`w-full px-2.5 py-1.5 text-left text-[11px] flex items-center justify-between cursor-pointer ${
                              active
                                ? 'bg-sky-600 text-white font-semibold'
                                : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
                            }`}
                          >
                            <span>{om.label}</span>
                            <ChevronRight className="w-3 h-3 shrink-0" />
                          </button>
                        );
                      })}
                    </div>
                    <div className="flex-1 min-w-0 max-h-[65vh] overflow-y-auto py-1">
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
          </nav>
        </div>

        {/* Right-Top: Blender-style Multi-Discipline Workspace Layout Tabs + Responsive Collapse + UI Mode Switcher */}
        <div className="flex items-center gap-1.5 shrink-0 min-w-0">
          <div
            ref={wsSlotRef}
            data-testid="studio-workspace-switcher"
            style={{ maxWidth: `${wsMaxBudgetPx}px` }}
            className="flex items-center gap-0 bg-[#060911] border border-slate-800 rounded-xs p-0 relative"
          >
            {wsSplit.visible.map((entry) => {
              if (entry.kind === 'custom') {
                const slot = entry.slot;
                const active = studioPrefs.activeCustomSlotId === slot.id;
                return (
                  <div key={entry.key} className="flex items-center shrink-0">
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label={slot.name}
                      title={slot.name}
                      onClick={() => applyCustomWorkspaceSlot(slot)}
                      className={`h-6 pl-2 pr-1 rounded-l-xs text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap border ${
                        active
                          ? 'bg-amber-950/60 text-amber-100 border-amber-400/70 font-semibold'
                          : 'text-slate-300 border-transparent hover:text-white'
                      }`}
                    >
                      {showBtnIcon && <LayoutGrid className="w-3 h-3 text-amber-400 shrink-0" />}
                      {showBtnText && <span>{slot.name}</span>}
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      title="删除此自定义工作区"
                      onClick={() =>
                        setStudioPrefs((prev) => ({
                          ...prev,
                          activeCustomSlotId:
                            prev.activeCustomSlotId === slot.id ? null : prev.activeCustomSlotId,
                          customWorkspaces: prev.customWorkspaces.filter((w) => w.id !== slot.id),
                        }))
                      }
                      className="h-6 px-1 text-slate-500 hover:text-rose-300 cursor-pointer"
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
                  tabIndex={-1}
                  data-testid={`studio-layout-tab-${preset.id}`}
                  aria-pressed={active}
                  aria-label={preset.label}
                  title={preset.desc}
                  onClick={() => applyWorkspacePreset(preset.id)}
                  className={`h-6 rounded-xs text-[11px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors shrink-0 ${
                    isIconOnly ? 'w-6 px-0' : 'px-2'
                  } ${
                    active
                      ? 'bg-[#1a253b] text-white font-semibold border border-sky-400/70'
                      : 'text-slate-400 hover:text-white border border-transparent'
                  }`}
                >
                  {showBtnIcon && WORKSPACE_ICON[preset.id]}
                  {showBtnText && <span>{preset.shortLabel}</span>}
                </button>
              );
            })}

            {(wsSplit.overflow.length > 0 || headerWidth < 768) && (
              <div className="relative shrink-0">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="studio-workspace-overflow-btn"
                  aria-expanded={wsOverflowOpen}
                  title={`展开其余 ${wsSplit.overflow.length} 个被折叠的工作区`}
                  onClick={() => {
                    setOpenMenu(null);
                    setMenuOverflowOpen(false);
                    setWsOverflowOpen((v) => !v);
                  }}
                  className={`h-6 px-1.5 rounded-xs border text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    wsOverflowOpen
                      ? 'border-sky-400 bg-sky-600 text-white font-semibold'
                      : 'border-slate-700 bg-[#0d1322] text-sky-200 hover:border-sky-400 hover:text-white'
                  }`}
                >
                  <span>+{wsSplit.overflow.length}</span>
                  <ChevronDown className="w-3 h-3 shrink-0" />
                </button>

                {wsOverflowOpen && (
                  <div
                    data-testid="studio-workspace-overflow-popover"
                    data-ui-viewport-shield="true"
                    className="absolute top-full right-0 mt-1 w-64 max-w-[calc(100vw-16px)] rounded-xs border border-slate-700 bg-[#0b101d] shadow-2xl p-1.5 z-50 text-slate-200 space-y-1.5"
                  >
                    <div className="px-1.5 py-0.5 text-[10px] font-medium text-slate-400 border-b border-slate-800 flex items-center justify-between">
                      <span>全部折叠工作区</span>
                      <span className="font-mono-tabular text-[9.5px] text-sky-300">
                        {wsSplit.overflow.length} 项
                      </span>
                    </div>

                    <div className="space-y-0.5 max-h-[45vh] overflow-y-auto">
                      {wsSplit.overflow.map((entry) => {
                        if (entry.kind === 'preset') {
                          const active =
                            !studioPrefs.activeCustomSlotId &&
                            studioPrefs.workspacePreset === entry.preset.id;
                          return (
                            <button
                              key={entry.key}
                              type="button"
                              data-testid={`studio-layout-overflow-tab-${entry.preset.id}`}
                              onClick={() => {
                                applyWorkspacePreset(entry.preset.id);
                                setWsOverflowOpen(false);
                              }}
                              className={`w-full px-2 py-1.5 rounded-xs text-left flex items-center justify-between gap-2 cursor-pointer ${
                                active
                                  ? 'bg-[#1a253b] border border-sky-400/70 text-white'
                                  : 'hover:bg-slate-800/80 text-slate-200'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                {WORKSPACE_ICON[entry.preset.id]}
                                <div className="min-w-0">
                                  <div className="text-[11px] font-medium truncate">
                                    {entry.preset.label}
                                  </div>
                                  <div className="text-[9.5px] text-slate-400 truncate">
                                    {entry.preset.desc}
                                  </div>
                                </div>
                              </div>
                              {active && <Check className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
                            </button>
                          );
                        }
                        const slot = entry.slot;
                        const active = studioPrefs.activeCustomSlotId === slot.id;
                        return (
                          <div key={entry.key} className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                applyCustomWorkspaceSlot(slot);
                                setWsOverflowOpen(false);
                              }}
                              className={`flex-1 min-w-0 px-2 py-1.5 rounded-xs text-left text-[11px] flex items-center gap-1.5 cursor-pointer ${
                                active
                                  ? 'bg-amber-950/60 border border-amber-400/70 text-amber-100'
                                  : 'hover:bg-slate-800/80 text-slate-200'
                              }`}
                            >
                              <LayoutGrid className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                              <span className="truncate">{slot.name}</span>
                            </button>
                            <button
                              type="button"
                              title="删除此自定义工作区"
                              onClick={() =>
                                setStudioPrefs((prev) => ({
                                  ...prev,
                                  activeCustomSlotId:
                                    prev.activeCustomSlotId === slot.id ? null : prev.activeCustomSlotId,
                                  customWorkspaces: prev.customWorkspaces.filter((w) => w.id !== slot.id),
                                }))
                              }
                              className="w-6 h-6 text-slate-500 hover:text-rose-300 flex items-center justify-center cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        );
                      })}
                    </div>

                    {headerWidth < 768 && (
                      <div className="pt-1 border-t border-slate-800 space-y-1.5">
                        {input.onChangeButtonDisplayMode && (
                          <div className="space-y-1">
                            <div className="px-1.5 text-[9.5px] text-slate-400">按钮显示模式</div>
                            <ButtonDisplayModeControl
                              mode={displayMode}
                              onChangeMode={input.onChangeButtonDisplayMode}
                              iconStyle={input.iconStyle}
                              onChangeIconStyle={input.onChangeIconStyle}
                              testIdPrefix="studio-button-display-mobile"
                              compact
                              className="w-full justify-between"
                            />
                          </div>
                        )}
                        <div className="space-y-1">
                          <div className="px-1.5 text-[9.5px] text-slate-400">界面形态切换</div>
                          <div className="grid grid-cols-3 gap-1">
                            {UI_LAYOUT_MODE_META.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  onChangeUiLayoutMode(m.id);
                                  setWsOverflowOpen(false);
                                }}
                                className={`h-6 rounded-xs text-[10px] border cursor-pointer ${
                                  m.id === 'studio_pro'
                                    ? 'bg-sky-950/80 text-sky-100 border-sky-400/70 font-semibold'
                                    : 'border-slate-800 bg-[#070b14] text-slate-300 hover:text-white'
                                }`}
                              >
                                {m.shortLabel}
                              </button>
                            ))}
                          </div>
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
                tabIndex={-1}
                data-testid="studio-save-custom-layout-btn"
                aria-label="保存自定义布局"
                title="保存当前面板与布局为自定义工作区页签"
                onClick={() => setCustomLayoutDraftOpen((v) => !v)}
                className={`h-6 rounded-xs text-slate-400 hover:text-white hover:bg-slate-800 flex items-center justify-center cursor-pointer ${
                  displayMode === 'text_only' ? 'px-1.5 text-[10px] whitespace-nowrap' : 'w-6'
                }`}
              >
                {showBtnIcon && <Plus className="w-3.5 h-3.5" />}
                {displayMode === 'text_only' && <span>存</span>}
              </button>
              {customLayoutDraftOpen && (
                <div
                  data-ui-viewport-shield="true"
                  className="absolute top-full right-0 mt-1 z-50 w-64 max-w-[calc(100vw-16px)] rounded-xs border border-slate-700 bg-[#0b101d] p-2.5 shadow-2xl space-y-2"
                >
                  <div className="text-[11px] font-semibold text-white">
                    保存当前工作区为布局标签
                  </div>
                  <input
                    type="text"
                    value={customLayoutName}
                    onChange={(e) => setCustomLayoutName(e.target.value)}
                    placeholder="例如：深海测绘专版"
                    className="w-full h-7 px-2 rounded-xs border border-slate-700 bg-[#060911] text-xs text-white focus:outline-none focus:border-sky-400"
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCustomLayoutDraftOpen(false)}
                      className="h-6 px-2 rounded-xs border border-slate-700 text-[11px] text-slate-300 cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCustomWorkspace}
                      className="h-6 px-2.5 rounded-xs bg-sky-600 hover:bg-sky-500 text-[11px] font-medium text-white cursor-pointer"
                    >
                      保存页签
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {input.onChangeButtonDisplayMode && (
            <ButtonDisplayModeControl
              mode={displayMode}
              onChangeMode={input.onChangeButtonDisplayMode}
              iconStyle={input.iconStyle}
              onChangeIconStyle={input.onChangeIconStyle}
              testIdPrefix="studio-button-display"
              compact
              className="hidden md:inline-flex"
            />
          )}

          {/* 3-UI Appearance Switcher (Always visible >= md; inside overflow on < md) */}
          <div
            data-testid="studio-ui-appearance-switcher"
            className="hidden md:flex items-center gap-0 rounded-xs border border-slate-800 bg-[#060911] p-0 shrink-0"
          >
            {UI_LAYOUT_MODE_META.map((m) => (
              <button
                key={m.id}
                type="button"
                tabIndex={-1}
                data-testid={`studio-switch-ui-${m.id}`}
                title={m.desc}
                onClick={() => onChangeUiLayoutMode(m.id)}
                data-active={m.id === 'studio_pro' || undefined}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'render']))}
                className={`h-6 px-2 rounded-xs text-[10.5px] cursor-pointer whitespace-nowrap transition-colors ${
                  m.id === 'studio_pro'
                    ? 'bg-sky-950/80 text-sky-100 border border-sky-400/70 font-semibold'
                    : 'text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {m.shortLabel}
              </button>
            ))}
          </div>
        </div>
      </header>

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
  const { tools, activeTool, telemetry, isMobileUi, onSelectTool, onToggleCutaway } = input;
  const displayMode: UiButtonDisplayMode = input.buttonDisplayMode ?? 'both';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';

  const [railExpanded, setRailExpanded] = useState<boolean>(() => !isMobileUi);
  const [selectedTags, setSelectedTags] = useState<ToolCategoryTag[]>([]);
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');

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

  const filteredTools = useMemo(
    () => filterToolsByCategoryTags(tools, selectedTags, matchMode),
    [matchMode, selectedTags, tools],
  );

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
      />
    );
  }

  return (
    <aside
      data-testid="studio-left-tool-rail"
      className={`${
        railExpanded ? 'w-[216px]' : 'w-12'
      } shrink-0 h-full border-r border-slate-800 bg-[#090e19] flex flex-col z-10 overflow-visible transition-[width] duration-150 select-none`}
    >
      {/* Top Rail Header: Title, Count, Match Mode (且/或), Collapse Toggle */}
      <div className="h-7 px-1.5 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-1 shrink-0">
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
                className="w-5 h-5 rounded-xs hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
              >
                <PanelLeftClose className="w-3.5 h-3.5" />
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
            className="w-full h-5 rounded-xs hover:bg-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
          >
            <PanelLeftOpen className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Functional Pointer Mode Switcher (Colored + Synced with Toolbar Tags) */}
      {input.pointerPrefs && input.onSelectPointerPreset && (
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
                      : 'w-full h-6'
                  } rounded-xs border flex items-center justify-center gap-0.5 cursor-pointer transition-colors min-w-0 ${
                    active
                      ? 'text-white font-semibold'
                      : 'border-slate-800/90 bg-[#0c1220] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {showBtnIcon && (
                    <span
                      className="flex items-center justify-center shrink-0"
                      style={{ color: active ? preset.primaryColor : tagColor }}
                    >
                      <PointerPresetIcon presetId={pid} className="w-2.5 h-2.5" />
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
      )}

      {/* Overlapping Combinable Tag Filter Matrix (Expanded Mode) */}
      {railExpanded && (
        <div
          data-testid="studio-left-tag-filters"
          className="p-0 border-b border-slate-800/90 bg-[#080c16] space-y-0 shrink-0"
        >
          <div className="flex items-center justify-between gap-0 text-[9px]">
            <button
              type="button"
              tabIndex={-1}
              data-testid="studio-left-tag-all"
              onClick={() => setSelectedTags([])}
              data-active={selectedTags.length === 0 || undefined}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'planet_scale']))}
              className={`h-5 px-1.5 rounded-xs border font-mono-tabular cursor-pointer whitespace-nowrap transition-colors ${
                selectedTags.length === 0
                  ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100 font-semibold'
                  : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
              }`}
            >
              全部 ({tools.length})
            </button>
            {selectedTags.length > 0 ? (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setSelectedTags([])}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger']))}
                className="h-5 px-1.5 rounded-xs border border-slate-800 bg-[#0b101d] text-[9px] text-rose-300 hover:border-rose-400 cursor-pointer whitespace-nowrap"
              >
                清除 ({selectedTags.length})
              </button>
            ) : (
              <span className="text-[8.5px] text-slate-500 whitespace-nowrap pr-1">可多选叠加</span>
            )}
          </div>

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
                  className={`h-6 px-1 rounded-xs border flex items-center justify-between gap-1 cursor-pointer transition-colors min-w-0 ${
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

          {selectedTags.length > 0 && (
            <div className="flex items-center justify-between gap-1 text-[8.5px] text-slate-400 font-mono-tabular truncate px-1 py-0.5">
              <span className="truncate">
                {selectedTags
                  .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].shortLabel)
                  .join(matchMode === 'all' ? ' ∩ ' : ' ∪ ')}
              </span>
              <span className="text-cyan-300 shrink-0">{filteredTools.length} 项</span>
            </div>
          )}
        </div>
      )}

      {/* Scrollable All-Tools Container (Never truncated to slice(0, 12)) */}
      <PagedScrollContainer
        axis="vertical"
        outwardSide="right"
        pagerPlacement={railExpanded ? 'footer' : 'ends'}
        testId="studio-left-tool-rail-scroller"
        className="flex-1 min-h-0 w-full"
        viewportClassName="p-0 space-y-0"
      >
        {filteredTools.length === 0 ? (
          <div className="px-1.5 py-3 border border-slate-800 bg-[#0b101d] text-[9.5px] text-slate-400 space-y-1.5 text-center">
            <div>当前交集组合暂无同时满足的工具</div>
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
                onClick={() => setSelectedTags([])}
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
                  className={`relative w-full h-8 rounded-xs border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors shrink-0 ${
                    selected
                      ? 'text-white shadow-sm'
                      : 'border-slate-800/70 bg-[#0d1322] text-slate-300 hover:border-slate-600 hover:text-white'
                  }`}
                >
                  {showBtnIcon && (
                    <span
                      className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
                      style={{ color: t.attributes.colorHex }}
                    >
                      <ToolIcon iconName={t.iconName} className="w-3.5 h-3.5 shrink-0" />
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
      </PagedScrollContainer>

      {/* Bottom Rail Quick Actions */}
      <div
        className={`border-t border-slate-800 bg-[#0b101d] p-0 shrink-0 flex gap-0 ${
          railExpanded ? 'items-center justify-between' : 'flex-col items-stretch'
        }`}
      >
        <button
          type="button"
          tabIndex={-1}
          title="快速操作菜单 [Q]"
          onClick={() => setQuickPopupOpen(true)}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'layout']))}
          className={`${
            railExpanded ? 'flex-1 h-7 gap-1' : 'w-full h-7'
          } rounded-xs border border-amber-500/40 bg-amber-950/40 text-amber-300 hover:bg-amber-900/60 flex items-center justify-center cursor-pointer text-[10px] whitespace-nowrap`}
        >
          {showBtnIcon && <Star className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && railExpanded && <span>[Q]快捷</span>}
          {displayMode === 'text_only' && !railExpanded && <span>Q</span>}
        </button>
        <button
          type="button"
          tabIndex={-1}
          title="剖面切开行星内部"
          onClick={onToggleCutaway}
          data-active={telemetry.interiorCutawayEnabled || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
          className={`${
            railExpanded ? 'flex-1 h-7 gap-1' : 'w-full h-7'
          } rounded-xs border flex items-center justify-center cursor-pointer text-[10px] whitespace-nowrap ${
            telemetry.interiorCutawayEnabled
              ? 'border-amber-400 bg-amber-950/70 text-amber-200'
              : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
          }`}
        >
          {showBtnIcon && <Scissors className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && railExpanded && <span>剖切</span>}
          {displayMode === 'text_only' && !railExpanded && <span>剖</span>}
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
          className={`${
            railExpanded ? 'h-7 w-7' : 'w-full h-7'
          } rounded-xs border border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0 text-[10px]`}
        >
          {showBtnIcon && <PanelRight className="w-3.5 h-3.5" />}
          {displayMode === 'text_only' && <span>栏</span>}
        </button>
      </div>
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

        {!isMobileUi && (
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
                      ...(m.id === 'free' &&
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
        )}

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
            {showBtnIcon && <LayoutGrid className="w-3 h-3 shrink-0" />}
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
            {showBtnIcon && <Plus className="w-2.5 h-2.5 shrink-0" />}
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
          {showBtnIcon && <Maximize2 className="w-2.5 h-2.5 text-sky-400 shrink-0" />}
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
                        ...(m.id === 'free' &&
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

  if (panes.length <= 1) return null;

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
