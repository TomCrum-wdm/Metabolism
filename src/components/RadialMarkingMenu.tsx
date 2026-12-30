import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Aperture,
  ArrowLeft,
  Axis3d,
  BookOpen,
  Box,
  Camera,
  ChevronLeft,
  ChevronRight,
  Cloud,
  Compass,
  Crosshair,
  Droplets,
  Eraser,
  Eye,
  Film,
  Flame,
  FlaskConical,
  Focus,
  Footprints,
  Globe2,
  Grid,
  Hammer,
  Home,
  Layers,
  LayoutGrid,
  Lock,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Navigation,
  Network,
  Orbit,
  Palette,
  Pause,
  Play,
  Plus,
  Minus,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  StepForward,
  Target,
  Terminal,
  Thermometer,
  Undo2,
  Unlock,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
} from 'lucide-react';
import { RightInspectorTab } from './RightInspectorDock';
import { ToolIcon } from './ToolIcon';
import { PlayerLocomotionMode, UiLayoutMode } from '../engine/locomotion';
import { UiButtonDisplayMode, UiIconStyle } from '../engine/persistence';
import { RenderQualityPreset } from '../engine/renderQuality';
import { PlanetToolDef, ToolIconName } from '../engine/toolRegistry';
import { RadialMenuDisplayMode } from '../engine/browserAdapt';
import {
  buildFisheyeDenseItems,
  buildMultiLayerRadialSectors,
  buildRadialWedgePath,
  computeFisheyeConstellationLayout,
  computeHexLoupePlacement,
  computeMultiRingRadialGeometry,
  computeRadialSectorAngle,
  DEFAULT_RADIAL_LAYER_SLOT_COUNTS,
  distributeSectorsIntoRings,
  extractHexNeighborhood,
  isMenuNavRadialItem,
  isMultiLevelRadialItem,
  MAX_RADIAL_LAYERS,
  MAX_RADIAL_SLOTS_PER_LAYER,
  MIN_RADIAL_LAYERS,
  MIN_RADIAL_SLOTS_PER_LAYER,
  MultiLayerRadialContext,
  normalizeRadialLayerCount,
  normalizeRadialLayerSlotCounts,
  RADIAL_LAYOUT_PRESETS,
  RadialMenuGroup,
  RadialSectorItem,
  resolveContrastIconColor,
  resolveFisheyeRadialSelection,
  resolveMultiRingRadialSelection,
} from '../engine/radialMenu';
import { TerrainOverlayMode, TerrainRenderMode } from '../engine/voxelPlanet';
import { CameraMode } from '../engine/webgpuScene';
import {
  BlockyRenderAlgorithm,
  FluidRenderStyle,
  SmoothMeshAlgorithm,
} from '../engine/renderStyle';
import {
  RadialGestureCallbacks,
  RadialMenuState,
} from '../hooks/useBrowserPrecisionAdapt';

interface RadialMarkingMenuProps {
  state: RadialMenuState | null;
  cameraMode: CameraMode;
  locomotionMode: PlayerLocomotionMode;
  terrainOverlay: TerrainOverlayMode;
  activeToolId: string;
  simPaused: boolean;
  isFullscreen: boolean;
  zenViewport: boolean;
  iconOnlyMode: boolean;
  buttonDisplayMode: UiButtonDisplayMode;
  uiLayoutMode: UiLayoutMode;
  iconStyle: UiIconStyle;
  fluidRadialDrag: boolean;
  radialMenuMode: RadialMenuDisplayMode;
  radialLayerCount: number;
  radialLayerSlotCounts: readonly [number, number, number, number];
  touchEnabled: boolean;
  muted: boolean;
  leftDockOpen: boolean;
  bottomDockOpen: boolean;
  activeRightTab: RightInspectorTab | null;
  showCoordGrid: boolean;
  showGravityVectors: boolean;
  wireframe: boolean;
  cutawayActive: boolean;
  orbitUnlocked: boolean;
  pointerLocked: boolean;
  mapsOpen: boolean;
  directorOpen: boolean;
  seedModalOpen: boolean;
  architectureOpen: boolean;
  debugInspectorOpen: boolean;
  qualityPreset: RenderQualityPreset;
  customTools: ReadonlyArray<PlanetToolDef>;
  terrainRenderMode: TerrainRenderMode;
  smoothMeshAlgorithm: SmoothMeshAlgorithm;
  blockyRenderAlgorithm: BlockyRenderAlgorithm;
  fluidRenderStyle: FluidRenderStyle;
  onSelectCameraMode: (mode: CameraMode) => void;
  onSelectLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onSelectTerrainOverlay: (mode: TerrainOverlayMode) => void;
  onSelectToolId: (toolId: string) => void;
  onSelectRightTab: (tab: RightInspectorTab | null) => void;
  onOpenSeedModal: () => void;
  onToggleMaps: () => void;
  onToggleDirector: () => void;
  onOpenSemanticMesh: () => void;
  onToggleArchitecture: () => void;
  onOpenPauseModal: () => void;
  onOpenDebugInspector: () => void;
  onReturnTitle: () => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onCycleUiLayoutMode: () => void;
  onChangeButtonDisplayMode: (mode: UiButtonDisplayMode) => void;
  onCycleButtonDisplayMode: () => void;
  onChangeIconStyle: (style: UiIconStyle) => void;
  onCycleIconStyle: () => void;
  onQuickSave: () => void;
  onQuickScreenshot: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onStepOnce: () => void;
  onClearWater: () => void;
  onResetPlanet: () => void;
  onFocusCamera: () => void;
  onTogglePointerLock: () => void;
  onToggleCutaway: () => void;
  onToggleCoordGrid: () => void;
  onToggleWireframe: () => void;
  onToggleGravityVectors: () => void;
  onToggleMuted: () => void;
  onToggleTouch: () => void;
  onToggleLeftDock: () => void;
  onToggleBottomDock: () => void;
  onToggleZenViewport: () => void;
  onLevelHorizon: () => void;
  onToggleOrbitUnlock: () => void;
  onOpenSmartShare: () => void;
  onToggleFullscreen: () => void;
  onToggleSimPause: () => void;
  onShowNativeBrowserMenu: (x: number, y: number) => void;
  onToggleFluidRadialDrag: () => void;
  onChangeRadialMenuMode: (mode: RadialMenuDisplayMode) => void;
  onUpdateRadialLayoutConfig: (
    layerCount: number,
    slotCounts: [number, number, number, number],
  ) => void;
  onCycleSmoothMeshAlgorithm: () => void;
  onSelectSmoothMeshAlgorithm: (algo: SmoothMeshAlgorithm) => void;
  onCycleBlockyRenderAlgorithm: () => void;
  onSelectBlockyRenderAlgorithm: (algo: BlockyRenderAlgorithm) => void;
  onSelectFluidRenderStyle: (style: FluidRenderStyle) => void;
  onSelectQualityPreset: (preset: RenderQualityPreset) => void;
  onSwitchGroup: (
    group: RadialMenuGroup,
    opts?: { keepGestureActive?: boolean; recenterAtPointer?: boolean },
  ) => void;
  onRegisterGestureCallbacks?: (cbs: RadialGestureCallbacks | null) => void;
  onRegisterGamepadConfirm?: (fn: (() => boolean) | null) => void;
  onReleaseGesturePin: () => void;
  onSetRadialLocked?: (locked: boolean) => void;
  onClose: () => void;
}

const GROUP_TITLE: Record<RadialMenuGroup, string> = {
  ui_hub: '全功能多层总盘',
  panels: '工程检查面板集',
  modals: '弹窗与场景菜单',
  workspace: '布局与图标风格',
  tools: '全套体素工具盘',
  camera: '相机视角圆环',
  locomotion: '运动控制圆环',
  overlay: '物理着色圆环',
  render_style: '渲染与画质圆环',
};

const DEADZONE_R = 22;
const FLUID_DEADZONE_R = 14;

function renderSectorIcon(item: RadialSectorItem, iconSizeCls: string) {
  if (item.toolIconName) {
    return (
      <ToolIcon
        iconName={item.toolIconName as ToolIconName}
        className={iconSizeCls}
      />
    );
  }
  const id = item.id;
  if (id.startsWith('panel:')) {
    const tab = id.slice(6);
    if (tab === 'observatory') return <Activity className={iconSizeCls} />;
    if (tab === 'gravity') return <Orbit className={iconSizeCls} />;
    if (tab === 'atmos') return <Cloud className={iconSizeCls} />;
    if (tab === 'metabolism') return <FlaskConical className={iconSizeCls} />;
    if (tab === 'survey') return <Compass className={iconSizeCls} />;
    if (tab === 'studio') return <Wrench className={iconSizeCls} />;
    if (tab === 'system') return <SlidersHorizontal className={iconSizeCls} />;
    if (tab === 'debug') return <Terminal className={iconSizeCls} />;
    if (tab === 'companion') return <BookOpen className={iconSizeCls} />;
    return <X className={iconSizeCls} />;
  }
  if (id.startsWith('modal:')) {
    const m = id.slice(6);
    if (m === 'seed') return <Globe2 className={iconSizeCls} />;
    if (m === 'maps') return <MapIcon className={iconSizeCls} />;
    if (m === 'director') return <Film className={iconSizeCls} />;
    if (m === 'semantic_mesh') return <Network className={iconSizeCls} />;
    if (m === 'architecture') return <Layers className={iconSizeCls} />;
    if (m === 'pause') return <Pause className={iconSizeCls} />;
    if (m === 'share') return <Share2 className={iconSizeCls} />;
    if (m === 'debug_inspector') return <Crosshair className={iconSizeCls} />;
    return <MousePointerClick className={iconSizeCls} />;
  }
  if (id.startsWith('layout:') || id.startsWith('display:')) {
    return <LayoutGrid className={iconSizeCls} />;
  }
  if (id.startsWith('icon_style:')) {
    return <Palette className={iconSizeCls} />;
  }
  if (id.startsWith('quality:')) {
    return <Sparkles className={iconSizeCls} />;
  }
  if (id === 'nav:back') return <ArrowLeft className={iconSizeCls} />;
  if (id === 'nav:hub') return <Home className={iconSizeCls} />;
  if (id === 'nav:prev_page') return <ChevronLeft className={iconSizeCls} />;
  if (id === 'nav:next_page') return <ChevronRight className={iconSizeCls} />;
  if (id === 'nav:close') return <X className={iconSizeCls} />;
  if (id === 'nav:pin_lock') return <Lock className={iconSizeCls} />;
  switch (id) {
    case 'cam:explorer':
      return <Globe2 className={iconSizeCls} />;
    case 'cam:firstPerson':
      return <Footprints className={iconSizeCls} />;
    case 'cam:orbit':
      return <Orbit className={iconSizeCls} />;
    case 'cam:detail':
      return <Focus className={iconSizeCls} />;
    case 'cam:fps':
      return <Navigation className={iconSizeCls} />;
    case 'cam:landing':
      return <Compass className={iconSizeCls} />;
    case 'cam:perspective':
      return <Camera className={iconSizeCls} />;
    case 'cam:compoundEye':
      return <Eye className={iconSizeCls} />;
    case 'loco:walk_jetpack':
      return <Footprints className={iconSizeCls} />;
    case 'loco:vector_flight':
      return <Wind className={iconSizeCls} />;
    case 'loco:xyz_ortho':
      return <Axis3d className={iconSizeCls} />;
    case 'action:level_horizon':
      return <RotateCcw className={iconSizeCls} />;
    case 'action:toggle_orbit_unlock':
      return <Lock className={iconSizeCls} />;
    case 'action:focus_camera':
      return <Target className={iconSizeCls} />;
    case 'action:pointer_lock':
      return <Crosshair className={iconSizeCls} />;
    case 'overlay:material':
      return <Layers className={iconSizeCls} />;
    case 'overlay:temperature':
      return <Thermometer className={iconSizeCls} />;
    case 'overlay:pressure':
      return <Box className={iconSizeCls} />;
    case 'overlay:density':
      return <Aperture className={iconSizeCls} />;
    case 'overlay:lod':
      return <Sparkles className={iconSizeCls} />;
    case 'overlay:metabolism':
      return <Droplets className={iconSizeCls} />;
    case 'sub:camera':
      return <Camera className={iconSizeCls} />;
    case 'sub:locomotion':
      return <Wind className={iconSizeCls} />;
    case 'sub:overlay':
      return <Thermometer className={iconSizeCls} />;
    case 'sub:tools':
      return <Hammer className={iconSizeCls} />;
    case 'sub:panels':
      return <SlidersHorizontal className={iconSizeCls} />;
    case 'sub:modals':
      return <Network className={iconSizeCls} />;
    case 'sub:workspace':
      return <Palette className={iconSizeCls} />;
    case 'sub:render_style':
      return <Sparkles className={iconSizeCls} />;
    case 'sub:ui_hub':
      return <Compass className={iconSizeCls} />;
    case 'action:undo':
      return <Undo2 className={iconSizeCls} />;
    case 'action:redo':
      return <Redo2 className={iconSizeCls} />;
    case 'action:quick_save':
      return <Save className={iconSizeCls} />;
    case 'action:screenshot':
      return <Aperture className={iconSizeCls} />;
    case 'action:step_once':
      return <StepForward className={iconSizeCls} />;
    case 'action:clear_water':
      return <Eraser className={iconSizeCls} />;
    case 'action:reset_planet':
      return <RotateCcw className={iconSizeCls} />;
    case 'action:cutaway':
      return <Scissors className={iconSizeCls} />;
    case 'action:coord_grid':
      return <Grid className={iconSizeCls} />;
    case 'action:wireframe':
      return <Box className={iconSizeCls} />;
    case 'action:gravity_vectors':
      return <Magnet className={iconSizeCls} />;
    case 'action:zen':
      return <Eye className={iconSizeCls} />;
    case 'action:touch_toggle':
      return <Smartphone className={iconSizeCls} />;
    case 'action:toggle_left_dock':
    case 'action:toggle_bottom_dock':
      return <LayoutGrid className={iconSizeCls} />;
    case 'action:cycle_layout':
    case 'action:cycle_icon_style':
    case 'action:cycle_btn_display':
      return <Palette className={iconSizeCls} />;
    case 'action:fluid_radial':
      return <Compass className={iconSizeCls} />;
    case 'action:return_title':
      return <Home className={iconSizeCls} />;
    case 'action:share':
      return <Share2 className={iconSizeCls} />;
    case 'action:fullscreen':
      return <Maximize2 className={iconSizeCls} />;
    case 'action:sim_pause':
      return <Pause className={iconSizeCls} />;
    case 'action:mute':
      return <Volume2 className={iconSizeCls} />;
    case 'action:native_context_once':
      return <MousePointerClick className={iconSizeCls} />;
    default:
      if (id.startsWith('fluid:')) return <Droplets className={iconSizeCls} />;
      if (id.startsWith('tool:water')) return <Droplets className={iconSizeCls} />;
      if (id.startsWith('tool:magma') || id.startsWith('tool:megaLaser')) {
        return <Flame className={iconSizeCls} />;
      }
      if (id.startsWith('tool:tractorBeam')) return <Magnet className={iconSizeCls} />;
      if (id.startsWith('tool:')) return <Hammer className={iconSizeCls} />;
      return <ShieldCheck className={iconSizeCls} />;
  }
}

export const RadialMarkingMenu: React.FC<RadialMarkingMenuProps> = ({
  state,
  cameraMode,
  locomotionMode,
  terrainOverlay,
  activeToolId,
  simPaused,
  isFullscreen,
  zenViewport,
  iconOnlyMode,
  buttonDisplayMode,
  uiLayoutMode,
  iconStyle,
  fluidRadialDrag,
  radialMenuMode,
  radialLayerCount,
  radialLayerSlotCounts,
  touchEnabled,
  muted,
  leftDockOpen,
  bottomDockOpen,
  activeRightTab,
  showCoordGrid,
  showGravityVectors,
  wireframe,
  cutawayActive,
  orbitUnlocked,
  pointerLocked,
  mapsOpen,
  directorOpen,
  seedModalOpen,
  architectureOpen,
  debugInspectorOpen,
  qualityPreset,
  customTools,
  terrainRenderMode,
  smoothMeshAlgorithm,
  blockyRenderAlgorithm,
  fluidRenderStyle,
  onSelectCameraMode,
  onSelectLocomotionMode,
  onSelectTerrainOverlay,
  onSelectToolId,
  onSelectRightTab,
  onOpenSeedModal,
  onToggleMaps,
  onToggleDirector,
  onOpenSemanticMesh,
  onToggleArchitecture,
  onOpenPauseModal,
  onOpenDebugInspector,
  onReturnTitle,
  onChangeUiLayoutMode,
  onCycleUiLayoutMode,
  onChangeButtonDisplayMode,
  onCycleButtonDisplayMode,
  onChangeIconStyle,
  onCycleIconStyle,
  onQuickSave,
  onQuickScreenshot,
  onUndo,
  onRedo,
  onStepOnce,
  onClearWater,
  onResetPlanet,
  onFocusCamera,
  onTogglePointerLock,
  onToggleCutaway,
  onToggleCoordGrid,
  onToggleWireframe,
  onToggleGravityVectors,
  onToggleMuted,
  onToggleTouch,
  onToggleLeftDock,
  onToggleBottomDock,
  onToggleZenViewport,
  onLevelHorizon,
  onToggleOrbitUnlock,
  onOpenSmartShare,
  onToggleFullscreen,
  onToggleSimPause,
  onShowNativeBrowserMenu,
  onToggleFluidRadialDrag,
  onChangeRadialMenuMode,
  onUpdateRadialLayoutConfig,
  onCycleSmoothMeshAlgorithm,
  onSelectSmoothMeshAlgorithm,
  onCycleBlockyRenderAlgorithm,
  onSelectBlockyRenderAlgorithm,
  onSelectFluidRenderStyle,
  onSelectQualityPreset,
  onSwitchGroup,
  onRegisterGestureCallbacks,
  onRegisterGamepadConfirm,
  onReleaseGesturePin,
  onSetRadialLocked,
  onClose,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const loupeRef = useRef<HTMLDivElement | null>(null);
  const groupKey = state?.group ?? null;

  const [pageIndex, setPageIndex] = useState(0);
  const [configOpen, setConfigOpen] = useState(false);
  const [pinnedLocked, setPinnedLocked] = useState(false);
  const [groupHistory, setGroupHistory] = useState<RadialMenuGroup[]>([]);

  useEffect(() => {
    onSetRadialLocked?.(pinnedLocked);
  }, [onSetRadialLocked, pinnedLocked]);

  // Reset pagination whenever switching group or closing
  useEffect(() => {
    setPageIndex(0);
  }, [groupKey]);

  useEffect(() => {
    if (!state) {
      setConfigOpen(false);
      setPinnedLocked(false);
      setGroupHistory([]);
    } else if (state.gestureActive) {
      setConfigOpen(false);
    }
  }, [state]);

  const normalizedLayers = normalizeRadialLayerCount(radialLayerCount);
  const normalizedSlots = useMemo(
    () => normalizeRadialLayerSlotCounts(radialLayerSlotCounts),
    [radialLayerSlotCounts],
  );

  const viewportW = typeof window !== 'undefined' ? window.innerWidth || 1280 : 1280;
  const viewportH = typeof window !== 'undefined' ? window.innerHeight || 800 : 800;
  const activeDeadzone = state?.trigger === 'fluid_drag' ? FLUID_DEADZONE_R : DEADZONE_R;

  const geometry = useMemo(
    () =>
      computeMultiRingRadialGeometry({
        layerCount: normalizedLayers,
        layerSlotCounts: normalizedSlots,
        viewportWidth: viewportW,
        viewportHeight: viewportH,
        deadzonePx: activeDeadzone,
      }),
    [activeDeadzone, normalizedLayers, normalizedSlots, viewportH, viewportW],
  );

  const radialCtx = useMemo<MultiLayerRadialContext>(
    () => ({
      cameraMode,
      locomotionMode,
      terrainOverlay,
      activeToolId,
      simPaused,
      isFullscreen,
      zenViewport,
      iconOnlyMode,
      buttonDisplayMode,
      uiLayoutMode,
      iconStyle,
      terrainRenderMode,
      smoothMeshAlgorithm,
      blockyRenderAlgorithm,
      fluidRenderStyle,
      qualityPreset,
      touchEnabled,
      muted,
      fluidRadialDrag,
      leftDockOpen,
      bottomDockOpen,
      activeRightTab,
      showCoordGrid,
      showGravityVectors,
      wireframe,
      cutawayActive,
      orbitUnlocked,
      pointerLocked,
      mapsOpen,
      directorOpen,
      seedModalOpen,
      architectureOpen,
      debugInspectorOpen,
      customTools,
    }),
    [
      activeRightTab,
      activeToolId,
      architectureOpen,
      blockyRenderAlgorithm,
      bottomDockOpen,
      buttonDisplayMode,
      cameraMode,
      customTools,
      cutawayActive,
      debugInspectorOpen,
      directorOpen,
      fluidRadialDrag,
      fluidRenderStyle,
      iconOnlyMode,
      iconStyle,
      isFullscreen,
      leftDockOpen,
      locomotionMode,
      mapsOpen,
      muted,
      orbitUnlocked,
      pointerLocked,
      qualityPreset,
      seedModalOpen,
      showCoordGrid,
      showGravityVectors,
      simPaused,
      smoothMeshAlgorithm,
      terrainOverlay,
      terrainRenderMode,
      touchEnabled,
      uiLayoutMode,
      wireframe,
      zenViewport,
    ],
  );

  const isFisheyeMode = radialMenuMode === 'fisheye_cluster';
  // Opposite color to the original theme background so icons never get occluded:
  // dark workspace (default) => crisp light/ivory hex tiles; light drafting workspace => deep dark hex tiles.
  const tileIsLight = iconStyle !== 'cad_eng_light';

  const allItems = useMemo<RadialSectorItem[]>(() => {
    if (!groupKey) return [];
    const raw = isFisheyeMode
      ? buildFisheyeDenseItems(groupKey, radialCtx)
      : buildMultiLayerRadialSectors(groupKey, radialCtx);
    return raw.map((it) => {
      if (it.id === 'nav:pin_lock') {
        return {
          ...it,
          label: pinnedLocked ? '已锁定常驻（点击解锁）' : '锁定常驻（放下鼠标不消失）',
          shortLabel: pinnedLocked ? '已锁' : '锁定',
          desc: pinnedLocked
            ? '当前已锁定：松手、点按钮或操作场景都不会关闭菜单'
            : '点击锁定后放下鼠标菜单依然不消失',
          accentHex: pinnedLocked ? '#06b6d4' : '#64748b',
          active: pinnedLocked,
        };
      }
      if (it.id === 'nav:back') {
        const canBack = groupHistory.length > 0 || groupKey !== 'ui_hub';
        return {
          ...it,
          label: canBack ? '返回上一级菜单' : '返回 / 关闭',
          desc: canBack ? '退回上一级菜单层级' : '当前位于顶层菜单',
        };
      }
      return it;
    });
  }, [groupHistory.length, groupKey, isFisheyeMode, pinnedLocked, radialCtx]);

  const distribution = useMemo(
    () => distributeSectorsIntoRings(allItems, normalizedLayers, normalizedSlots, pageIndex),
    [allItems, normalizedLayers, normalizedSlots, pageIndex],
  );

  const fisheyeLayout = useMemo(
    () =>
      computeFisheyeConstellationLayout({
        items: allItems,
        layerCount: normalizedLayers,
        layerSlotCounts: normalizedSlots,
        pageIndex,
        viewportWidth: viewportW,
        viewportHeight: viewportH,
        deadzonePx: activeDeadzone,
      }),
    [activeDeadzone, allItems, normalizedLayers, normalizedSlots, pageIndex, viewportH, viewportW],
  );

  const selection = useMemo(() => {
    if (!state || isFisheyeMode) {
      return {
        layerIndex: -1,
        slotIndex: -1,
        dist: 0,
        angleRad: 0,
        inDeadzone: true,
        hoveredOutside: false,
      };
    }
    return resolveMultiRingRadialSelection(
      state.pointerX,
      state.pointerY,
      state.centerX,
      state.centerY,
      geometry.rings,
      geometry.deadzoneR,
    );
  }, [geometry.deadzoneR, geometry.rings, isFisheyeMode, state]);

  const fisheyeSelection = useMemo(() => {
    if (!state || !isFisheyeMode) {
      return {
        nodeIndex: -1,
        dist: 0,
        angleRad: 0,
        inDeadzone: true,
        hoveredOutside: false,
      };
    }
    return resolveFisheyeRadialSelection(
      state.pointerX,
      state.pointerY,
      state.centerX,
      state.centerY,
      fisheyeLayout,
    );
  }, [fisheyeLayout, isFisheyeMode, state]);

  const activeNeighborhood = useMemo(() => {
    if (!isFisheyeMode || !state || fisheyeSelection.inDeadzone || fisheyeSelection.nodeIndex < 0) {
      return null;
    }
    return extractHexNeighborhood(fisheyeLayout.nodes, fisheyeSelection.nodeIndex);
  }, [fisheyeLayout.nodes, fisheyeSelection.inDeadzone, fisheyeSelection.nodeIndex, isFisheyeMode, state]);

  const neighborIndexSet = useMemo(() => {
    const s = new Set<number>();
    if (!activeNeighborhood) return s;
    for (const slot of activeNeighborhood.neighbors) {
      if (slot.node) s.add(slot.node.index);
    }
    return s;
  }, [activeNeighborhood]);

  const loupePlacement = useMemo(() => {
    if (!isFisheyeMode || !state || !activeNeighborhood) return null;
    return computeHexLoupePlacement({
      menuCenterX: state.centerX,
      menuCenterY: state.centerY,
      mainOuterR: fisheyeLayout.geometry.outerR,
      mainHexPitch: fisheyeLayout.geometry.hexPitch,
      viewportWidth: viewportW,
      viewportHeight: viewportH,
      pointerRelX: state.pointerX - state.centerX,
      pointerRelY: state.pointerY - state.centerY,
      gapPx: 20,
      marginPx: 14,
    });
  }, [
    activeNeighborhood,
    fisheyeLayout.geometry.hexPitch,
    fisheyeLayout.geometry.outerR,
    isFisheyeMode,
    state,
    viewportH,
    viewportW,
  ]);

  const activeSector: RadialSectorItem | null = isFisheyeMode
    ? fisheyeSelection.nodeIndex >= 0
      ? fisheyeLayout.nodes[fisheyeSelection.nodeIndex]?.item ?? null
      : null
    : selection.layerIndex >= 0 && selection.slotIndex >= 0
      ? distribution.rings[selection.layerIndex]?.[selection.slotIndex] ?? null
      : null;

  const finishCommand = () => {
    if (pinnedLocked) {
      if (state?.gestureActive) {
        onReleaseGesturePin();
      }
      return;
    }
    onClose();
  };

  const handleNavBack = () => {
    if (groupHistory.length > 0) {
      const prev = groupHistory[groupHistory.length - 1];
      setGroupHistory((h) => h.slice(0, -1));
      onSwitchGroup(prev);
      return;
    }
    if (state && state.group !== 'ui_hub') {
      onSwitchGroup('ui_hub');
      return;
    }
    if (!pinnedLocked) {
      onClose();
    } else if (state?.gestureActive) {
      onReleaseGesturePin();
    }
  };

  const togglePinLock = () => {
    const next = !pinnedLocked;
    setPinnedLocked(next);
    onSetRadialLocked?.(next);
    if (state?.gestureActive) {
      onReleaseGesturePin();
    }
  };

  const executeSectorRef = useRef<(item: RadialSectorItem) => void>(() => {});
  executeSectorRef.current = (item: RadialSectorItem) => {
    const colonIdx = item.id.indexOf(':');
    const kind = colonIdx >= 0 ? item.id.slice(0, colonIdx) : item.id;
    const value = colonIdx >= 0 ? item.id.slice(colonIdx + 1) : '';

    if (kind === 'nav') {
      if (value === 'back') {
        handleNavBack();
      } else if (value === 'pin_lock') {
        togglePinLock();
      } else if (value === 'hub') {
        setGroupHistory([]);
        onSwitchGroup('ui_hub');
        if (state?.gestureActive) onReleaseGesturePin();
      } else if (value === 'prev_page') {
        const pc = isFisheyeMode ? fisheyeLayout.pageCount : distribution.pageCount;
        if (pc > 1) setPageIndex((p) => (p - 1 + pc) % pc);
        if (state?.gestureActive) onReleaseGesturePin();
      } else if (value === 'next_page') {
        const pc = isFisheyeMode ? fisheyeLayout.pageCount : distribution.pageCount;
        if (pc > 1) setPageIndex((p) => (p + 1) % pc);
        if (state?.gestureActive) onReleaseGesturePin();
      } else if (value === 'close') {
        setPinnedLocked(false);
        onSetRadialLocked?.(false);
        onClose();
      }
      return;
    }
    if (kind === 'sub') {
      if (state) {
        setGroupHistory((h) => [...h.slice(-11), state.group]);
      }
      onSwitchGroup(value as RadialMenuGroup);
      return;
    }
    if (kind === 'cam') {
      onSelectCameraMode(value as CameraMode);
      finishCommand();
      return;
    }
    if (kind === 'loco') {
      onSelectLocomotionMode(value as PlayerLocomotionMode);
      finishCommand();
      return;
    }
    if (kind === 'overlay') {
      onSelectTerrainOverlay(value as TerrainOverlayMode);
      finishCommand();
      return;
    }
    if (kind === 'tool') {
      onSelectToolId(value);
      finishCommand();
      return;
    }
    if (kind === 'panel') {
      if (value === 'close') {
        onSelectRightTab(null);
      } else {
        onSelectRightTab(value as RightInspectorTab);
      }
      finishCommand();
      return;
    }
    if (kind === 'modal') {
      if (value === 'seed') onOpenSeedModal();
      else if (value === 'maps') onToggleMaps();
      else if (value === 'director') onToggleDirector();
      else if (value === 'semantic_mesh') onOpenSemanticMesh();
      else if (value === 'architecture') onToggleArchitecture();
      else if (value === 'pause') onOpenPauseModal();
      else if (value === 'share') onOpenSmartShare();
      else if (value === 'debug_inspector') onOpenDebugInspector();
      else if (value === 'native_menu') {
        onShowNativeBrowserMenu(
          state ? state.centerX - 138 : 120,
          state ? state.centerY - 120 : 120,
        );
      }
      finishCommand();
      return;
    }
    if (kind === 'layout') {
      onChangeUiLayoutMode(value as UiLayoutMode);
      finishCommand();
      return;
    }
    if (kind === 'display') {
      onChangeButtonDisplayMode(value as UiButtonDisplayMode);
      finishCommand();
      return;
    }
    if (kind === 'icon_style') {
      onChangeIconStyle(value as UiIconStyle);
      finishCommand();
      return;
    }
    if (kind === 'terrain_algo') {
      if (value === 'smooth_cycle') onCycleSmoothMeshAlgorithm();
      else if (value === 'blocky_cycle') onCycleBlockyRenderAlgorithm();
      finishCommand();
      return;
    }
    if (kind === 'smooth_algo') {
      onSelectSmoothMeshAlgorithm(value as SmoothMeshAlgorithm);
      finishCommand();
      return;
    }
    if (kind === 'blocky_algo') {
      onSelectBlockyRenderAlgorithm(value as BlockyRenderAlgorithm);
      finishCommand();
      return;
    }
    if (kind === 'fluid') {
      onSelectFluidRenderStyle(value as FluidRenderStyle);
      finishCommand();
      return;
    }
    if (kind === 'quality') {
      onSelectQualityPreset(value as RenderQualityPreset);
      finishCommand();
      return;
    }
    if (kind === 'action') {
      if (value === 'level_horizon') onLevelHorizon();
      else if (value === 'toggle_orbit_unlock') onToggleOrbitUnlock();
      else if (value === 'focus_camera') onFocusCamera();
      else if (value === 'pointer_lock') onTogglePointerLock();
      else if (value === 'share') onOpenSmartShare();
      else if (value === 'fullscreen') onToggleFullscreen();
      else if (value === 'zen') onToggleZenViewport();
      else if (value === 'sim_pause') onToggleSimPause();
      else if (value === 'step_once') onStepOnce();
      else if (value === 'quick_save') onQuickSave();
      else if (value === 'screenshot') onQuickScreenshot();
      else if (value === 'undo') onUndo();
      else if (value === 'redo') onRedo();
      else if (value === 'clear_water') onClearWater();
      else if (value === 'reset_planet') onResetPlanet();
      else if (value === 'cutaway') onToggleCutaway();
      else if (value === 'coord_grid') onToggleCoordGrid();
      else if (value === 'wireframe') onToggleWireframe();
      else if (value === 'gravity_vectors') onToggleGravityVectors();
      else if (value === 'mute') onToggleMuted();
      else if (value === 'touch_toggle') onToggleTouch();
      else if (value === 'toggle_left_dock') onToggleLeftDock();
      else if (value === 'toggle_bottom_dock') onToggleBottomDock();
      else if (value === 'cycle_layout') onCycleUiLayoutMode();
      else if (value === 'cycle_icon_style') onCycleIconStyle();
      else if (value === 'cycle_btn_display') onCycleButtonDisplayMode();
      else if (value === 'fluid_radial') onToggleFluidRadialDrag();
      else if (value === 'return_title') onReturnTitle();
      else if (value === 'native_context_once') {
        onShowNativeBrowserMenu(
          state ? state.centerX - 138 : 120,
          state ? state.centerY - 120 : 120,
        );
      }
      finishCommand();
    }
  };

  const latestRef = useRef({
    state,
    radialMenuMode,
    distribution,
    geometry,
    fisheyeLayout,
    onReleaseGesturePin,
  });
  latestRef.current = {
    state,
    radialMenuMode,
    distribution,
    geometry,
    fisheyeLayout,
    onReleaseGesturePin,
  };

  // Synchronous window-capture release callback: ONLY commits on pointer release (never auto-jumps while held!)
  useEffect(() => {
    if (!onRegisterGestureCallbacks) return;
    onRegisterGestureCallbacks({
      onRelease: (clientX, clientY, pointerId) => {
        const {
          state: s,
          radialMenuMode: mode,
          distribution: dist,
          geometry: geom,
          fisheyeLayout: fLayout,
          onReleaseGesturePin: pin,
        } = latestRef.current;
        if (!s || !s.gestureActive) return;
        if (s.activePointerId !== null && pointerId !== s.activePointerId) return;
        if (mode === 'fisheye_cluster') {
          const res = resolveFisheyeRadialSelection(
            clientX,
            clientY,
            s.centerX,
            s.centerY,
            fLayout,
          );
          const hit = res.nodeIndex >= 0 ? fLayout.nodes[res.nodeIndex]?.item : undefined;
          if (hit) {
            executeSectorRef.current(hit);
          } else {
            pin();
          }
          return;
        }
        const res = resolveMultiRingRadialSelection(
          clientX,
          clientY,
          s.centerX,
          s.centerY,
          geom.rings,
          geom.deadzoneR,
        );
        const hit =
          res.layerIndex >= 0 && res.slotIndex >= 0
            ? dist.rings[res.layerIndex]?.[res.slotIndex]
            : undefined;
        if (hit) {
          executeSectorRef.current(hit);
        } else {
          pin();
        }
      },
      onCancel: (pointerId) => {
        const { state: s, onReleaseGesturePin: pin } = latestRef.current;
        if (!s || !s.gestureActive) return;
        if (s.activePointerId !== null && pointerId !== s.activePointerId) return;
        pin();
      },
    });
    return () => onRegisterGestureCallbacks(null);
  }, [onRegisterGestureCallbacks]);

  useEffect(() => {
    if (!onRegisterGamepadConfirm) return;
    onRegisterGamepadConfirm(() => {
      const {
        state: s,
        radialMenuMode: mode,
        distribution: dist,
        geometry: geom,
        fisheyeLayout: fLayout,
      } = latestRef.current;
      if (!s) return false;
      if (mode === 'fisheye_cluster') {
        const res = resolveFisheyeRadialSelection(
          s.pointerX,
          s.pointerY,
          s.centerX,
          s.centerY,
          fLayout,
        );
        const hit = res.nodeIndex >= 0 ? fLayout.nodes[res.nodeIndex]?.item : undefined;
        if (hit) {
          executeSectorRef.current(hit);
          return true;
        }
        return false;
      }
      const res = resolveMultiRingRadialSelection(
        s.pointerX,
        s.pointerY,
        s.centerX,
        s.centerY,
        geom.rings,
        geom.deadzoneR,
      );
      const hit =
        res.layerIndex >= 0 && res.slotIndex >= 0
          ? dist.rings[res.layerIndex]?.[res.slotIndex]
          : undefined;
      if (hit) {
        executeSectorRef.current(hit);
        return true;
      }
      return false;
    });
    return () => onRegisterGamepadConfirm(null);
  }, [onRegisterGamepadConfirm]);

  // Dismiss on outside pointerdown ONLY when pinned open and NOT locked
  const shouldListenOutsideDismiss = Boolean(state && !state.gestureActive && !pinnedLocked);
  useEffect(() => {
    if (!shouldListenOutsideDismiss) return;
    const handleOutside = (e: PointerEvent) => {
      const target = e.target as Node;
      if (hostRef.current && hostRef.current.contains(target)) return;
      if (loupeRef.current && loupeRef.current.contains(target)) return;
      onClose();
    };
    window.addEventListener('pointerdown', handleOutside, { capture: true });
    return () => window.removeEventListener('pointerdown', handleOutside, true);
  }, [onClose, shouldListenOutsideDismiss]);

  if (!state || allItems.length === 0) return null;

  const size = isFisheyeMode ? fisheyeLayout.geometry.svgSize : geometry.svgSize;
  const activeOuterR = isFisheyeMode ? fisheyeLayout.geometry.outerR : geometry.outerR;
  const activeInnerHubR = isFisheyeMode ? fisheyeLayout.geometry.innerHubR : geometry.innerHubR;
  const activePageIndex = isFisheyeMode ? fisheyeLayout.pageIndex : distribution.pageIndex;
  const activePageCount = isFisheyeMode ? fisheyeLayout.pageCount : distribution.pageCount;
  const svgCenter = size * 0.5;
  const rayClampedDist = Math.min(geometry.outerR - 4, selection.dist);
  const rayEndX = svgCenter + Math.cos(selection.angleRad) * rayClampedDist;
  const rayEndY = svgCenter + Math.sin(selection.angleRad) * rayClampedDist;
  const activeCapSummary = isFisheyeMode
    ? `${fisheyeLayout.nodes.length}/${fisheyeLayout.totalItems} 图标 · ${fisheyeLayout.geometry.hexRingCount}环`
    : normalizedSlots.slice(0, normalizedLayers).join('/');
  // Exact flush pointy-top hex lattice tile dimensions (+0.8px subpixel bleed prevents hairline cracks)
  const mainHexW = fisheyeLayout.geometry.hexPitch + 0.8;
  const mainHexH = fisheyeLayout.geometry.hexPitch * (2 / Math.sqrt(3)) + 0.8;
  const mainHexIconPx = Math.max(12, Math.min(22, Math.round(fisheyeLayout.geometry.hexPitch * 0.52)));
  const activeSectorIsMulti = activeSector ? isMultiLevelRadialItem(activeSector) : false;
  const activeSectorAccent = activeSector
    ? isFisheyeMode
      ? resolveContrastIconColor(activeSector.accentHex, tileIsLight)
      : activeSector.accentHex
    : '';

  const adjustLayerSlotCount = (ringIdx: number, delta: number) => {
    const nextSlots: [number, number, number, number] = [...normalizedSlots] as [
      number,
      number,
      number,
      number,
    ];
    nextSlots[ringIdx] = Math.min(
      MAX_RADIAL_SLOTS_PER_LAYER,
      Math.max(MIN_RADIAL_SLOTS_PER_LAYER, (nextSlots[ringIdx] ?? 8) + delta),
    );
    onUpdateRadialLayoutConfig(normalizedLayers, nextSlots);
  };

  const activeLayerBadge = isFisheyeMode
    ? fisheyeSelection.nodeIndex >= 0
      ? `L${(fisheyeLayout.nodes[fisheyeSelection.nodeIndex]?.layerIndex ?? 0) + 1}`
      : 'L·'
    : `L${selection.layerIndex + 1}`;

  return (
    <>
      <div
        data-testid="radial-backdrop"
        data-ui-viewport-shield="true"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!state.gestureActive && !pinnedLocked) {
            onClose();
          }
        }}
        onPointerMove={(e) => {
          e.stopPropagation();
        }}
        onPointerUp={(e) => {
          e.stopPropagation();
        }}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`fixed inset-0 z-[49] touch-none select-none ${
          pinnedLocked && !state.gestureActive ? 'pointer-events-none' : 'pointer-events-auto'
        } ${isFisheyeMode ? 'bg-transparent' : 'bg-slate-950/20'}`}
      />
      <div
        ref={hostRef}
        data-testid="radial-marking-menu"
        data-ui-viewport-shield="true"
        data-radial-group-open={state.group}
        data-radial-layers={normalizedLayers}
        data-radial-mode={radialMenuMode}
        onContextMenu={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest('[data-native-context-target="true"]')
          ) {
            return;
          }
          e.preventDefault();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchMove={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        style={{
          left: `${state.centerX - size * 0.5}px`,
          top: `${state.centerY - size * 0.5}px`,
          width: `${size}px`,
          height: `${size}px`,
        }}
        className="fixed z-50 select-none touch-none pointer-events-auto"
      >
        {/* Mode 1 Only: Concentric Multi-Layer CAD Radial SVG (Mode 2 hides all backgrounds completely) */}
        {!isFisheyeMode && (
          <svg
            width={size}
            height={size}
            viewBox={`0 0 ${size} ${size}`}
            className="absolute inset-0 overflow-visible drop-shadow-[0_14px_38px_rgba(0,0,0,0.88)]"
          >
            {/* Outer Backing Disc */}
            <circle
              cx={svgCenter}
              cy={svgCenter}
              r={activeOuterR + 5}
              fill="rgba(5, 9, 17, 0.94)"
              stroke="rgba(56, 189, 248, 0.34)"
              strokeWidth="1.25"
            />

            {/* Concentric Ring Wedges (Layer 0 .. Layer N-1) */}
            {geometry.rings.map((ringBand) => {
              const ringItems = distribution.rings[ringBand.layerIndex] ?? [];
              const slotCount = ringBand.slotCount;
              const gapRad = slotCount >= 16 ? 0.022 : 0.032;
              return (
                <g
                  key={`ring-${ringBand.layerIndex}`}
                  data-testid={`radial-ring-layer-${ringBand.layerIndex}`}
                >
                  {/* Layer boundary guide ring */}
                  <circle
                    cx={svgCenter}
                    cy={svgCenter}
                    r={ringBand.outerR + 1}
                    fill="none"
                    stroke="rgba(51, 65, 85, 0.48)"
                    strokeWidth="0.75"
                    strokeDasharray={ringBand.layerIndex % 2 === 1 ? '3 3' : undefined}
                  />
                  {Array.from({ length: slotCount }, (_, slotIdx) => {
                    const item = ringItems[slotIdx] ?? null;
                    const isHovered =
                      selection.layerIndex === ringBand.layerIndex &&
                      selection.slotIndex === slotIdx &&
                      Boolean(item);
                    const path = buildRadialWedgePath(
                      svgCenter,
                      svgCenter,
                      ringBand.innerR,
                      ringBand.outerR,
                      slotIdx,
                      slotCount,
                      gapRad,
                    );

                    if (!item) {
                      return (
                        <path
                          key={`empty-${ringBand.layerIndex}-${slotIdx}`}
                          d={path}
                          fill="rgba(9, 14, 26, 0.46)"
                          stroke="rgba(30, 41, 59, 0.55)"
                          strokeWidth="0.7"
                        />
                      );
                    }

                    return (
                      <path
                        key={item.id}
                        d={path}
                        data-testid={`radial-wedge-${item.id}`}
                        onClick={() => executeSectorRef.current(item)}
                        fill={
                          isHovered
                            ? `${item.accentHex}3b`
                            : item.active
                              ? `${item.accentHex}24`
                              : ringBand.layerIndex % 2 === 0
                                ? 'rgba(13, 21, 37, 0.88)'
                                : 'rgba(10, 16, 30, 0.88)'
                        }
                        stroke={
                          isHovered
                            ? item.accentHex
                            : item.active
                              ? `${item.accentHex}ba`
                              : 'rgba(51, 65, 85, 0.72)'
                        }
                        strokeWidth={isHovered ? 2 : item.active ? 1.3 : 0.9}
                        className="cursor-pointer transition-colors"
                      />
                    );
                  })}
                </g>
              );
            })}

            {/* Directional Vector Ray from Center to Hovered Ring/Sector */}
            {!selection.inDeadzone && activeSector && (
              <g className="pointer-events-none">
                <line
                  x1={svgCenter}
                  y1={svgCenter}
                  x2={rayEndX}
                  y2={rayEndY}
                  stroke={activeSector.accentHex}
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeOpacity="0.88"
                />
                <circle
                  cx={rayEndX}
                  cy={rayEndY}
                  r="4"
                  fill={activeSector.accentHex}
                  stroke="#050810"
                  strokeWidth="1.5"
                />
              </g>
            )}

            {/* Inner Deadzone Hub Circle */}
            <circle
              cx={svgCenter}
              cy={svgCenter}
              r={activeInnerHubR - 2}
              fill="rgba(8, 13, 24, 0.97)"
              stroke={activeSector ? activeSector.accentHex : 'rgba(100, 116, 139, 0.65)'}
              strokeWidth="1.35"
            />
          </svg>
        )}

        {/* Mode 2: Flush Gap-Free Stationary Hexagonal Honeycomb (Zero Warping / Zero Overlap) */}
        {isFisheyeMode
          ? fisheyeLayout.nodes.map((node, nodeIdx) => {
              const item = node.item;
              const isHovered = fisheyeSelection.nodeIndex === nodeIdx;
              const isInLoupeRing = neighborIndexSet.has(nodeIdx);
              const isMulti = isMultiLevelRadialItem(item);
              const isNav = isMenuNavRadialItem(item);
              const iconColor = resolveContrastIconColor(item.accentHex, tileIsLight);
              const tileBg = tileIsLight
                ? isHovered
                  ? '#ffffff'
                  : isNav
                    ? item.active
                      ? 'rgba(165, 243, 252, 0.98)'
                      : 'rgba(226, 232, 240, 0.98)'
                    : isInLoupeRing
                      ? 'rgba(224, 242, 254, 0.98)'
                      : item.active
                        ? 'rgba(219, 234, 254, 0.97)'
                        : isMulti
                          ? 'rgba(238, 242, 246, 0.97)'
                          : 'rgba(248, 250, 252, 0.95)'
                : isHovered
                  ? '#172554'
                  : isNav
                    ? item.active
                      ? 'rgba(14, 116, 144, 0.97)'
                      : 'rgba(30, 41, 59, 0.97)'
                    : isInLoupeRing
                      ? 'rgba(12, 42, 68, 0.97)'
                      : item.active
                        ? 'rgba(12, 34, 58, 0.97)'
                        : isMulti
                          ? 'rgba(15, 23, 42, 0.96)'
                          : 'rgba(9, 14, 26, 0.95)';
              const baseStroke = tileIsLight
                ? 'rgba(15, 23, 42, 0.22)'
                : 'rgba(226, 232, 240, 0.22)';
              const strokeColor = isHovered
                ? iconColor
                : isInLoupeRing
                  ? iconColor
                  : isNav
                    ? iconColor
                    : item.active
                      ? iconColor
                      : isMulti
                        ? iconColor
                        : baseStroke;
              const strokeWidth = isHovered
                ? 4.6
                : isInLoupeRing
                  ? 2.8
                  : isNav
                    ? item.active
                      ? 3.8
                      : 2.6
                    : item.active
                      ? 2.6
                      : isMulti
                        ? 2.2
                        : 1.5;
              return (
                <button
                  key={`fisheye-${node.layerIndex}-${item.id}`}
                  type="button"
                  data-btn-raw="true"
                  data-testid={`radial-item-${item.id}`}
                  data-radial-fisheye-node={nodeIdx}
                  data-radial-ring={node.layerIndex}
                  data-icon-shape="hex"
                  data-hex-contrast={tileIsLight ? 'light_on_dark' : 'dark_on_light'}
                  data-hex-loupe-member={isHovered ? 'center' : isInLoupeRing ? 'neighbor' : undefined}
                  data-radial-nav={isNav ? 'true' : undefined}
                  data-multilevel={isMulti ? 'true' : undefined}
                  data-native-context-target={
                    item.id === 'action:native_context_once' ? 'true' : undefined
                  }
                  title={
                    isMulti
                      ? `${item.label} [多级菜单▸]${item.desc ? ` · ${item.desc}` : ''}`
                      : item.desc
                        ? `${item.label} · ${item.desc}`
                        : item.label
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    executeSectorRef.current(item);
                  }}
                  style={{
                    left: `${svgCenter + node.baseX}px`,
                    top: `${svgCenter + node.baseY}px`,
                    width: `${mainHexW}px`,
                    height: `${mainHexH}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: isHovered ? 46 : isInLoupeRing ? 30 : isNav ? 20 : 12,
                    backgroundColor: tileBg,
                    border: 'none',
                    boxShadow: 'none',
                    clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
                  }}
                  className="absolute flex items-center justify-center pointer-events-auto cursor-pointer"
                >
                  <svg
                    viewBox="0 0 86.6 100"
                    className="absolute inset-0 w-full h-full pointer-events-none"
                  >
                    <polygon
                      points="43.3,0 86.6,25 86.6,75 43.3,100 0,75 0,25"
                      fill="none"
                      stroke={strokeColor}
                      strokeWidth={strokeWidth}
                      strokeOpacity={isHovered ? 1 : isInLoupeRing ? 0.85 : isNav ? 0.9 : item.active ? 0.9 : isMulti ? 0.85 : 0.72}
                    />
                    {isMulti && (
                      <>
                        {/* Double-hex dashed inner ring marks a multi-level submenu portal */}
                        <polygon
                          points="43.3,9 78.8,29.5 78.8,70.5 43.3,91 7.8,70.5 7.8,29.5"
                          fill="none"
                          stroke={iconColor}
                          strokeWidth="2.1"
                          strokeDasharray="6 4.5"
                          strokeOpacity={isHovered ? 0.95 : 0.72}
                        />
                        {/* Corner chevron arrow indicating drill-down to next level */}
                        <path
                          d="M62 61 L71 68.5 L62 76"
                          fill="none"
                          stroke={iconColor}
                          strokeWidth="4.6"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </>
                    )}
                  </svg>
                  <span
                    style={{
                      color: iconColor,
                      width: `${mainHexIconPx}px`,
                      height: `${mainHexIconPx}px`,
                    }}
                    className="shrink-0 flex items-center justify-center"
                  >
                    {item.id === 'nav:pin_lock' ? (
                      pinnedLocked ? (
                        <Lock className="w-full h-full" />
                      ) : (
                        <Unlock className="w-full h-full" />
                      )
                    ) : item.id === 'action:sim_pause' && simPaused ? (
                      <Play className="w-full h-full" />
                    ) : item.id === 'action:fullscreen' && isFullscreen ? (
                      <Minimize2 className="w-full h-full" />
                    ) : item.id === 'action:mute' && muted ? (
                      <VolumeX className="w-full h-full" />
                    ) : (
                      renderSectorIcon(item, 'w-full h-full')
                    )}
                  </span>
                </button>
              );
            })
          : /* Mode 1: Polar-Positioned Sector Buttons across All Active Rings */
            geometry.rings.map((ringBand) => {
              const ringItems = distribution.rings[ringBand.layerIndex] ?? [];
              const dense = ringBand.slotCount >= 14 || geometry.outerR < 165;
              const iconSizeCls = dense ? 'w-3 h-3' : 'w-3.5 h-3.5';
              const textSizeCls = dense ? 'text-[9px]' : 'text-[10px]';

              return ringItems.map((item, slotIdx) => {
                const angle = computeRadialSectorAngle(slotIdx, ringBand.slotCount);
                const lx = svgCenter + Math.cos(angle) * ringBand.labelR;
                const ly = svgCenter + Math.sin(angle) * ringBand.labelR;
                const isHovered =
                  selection.layerIndex === ringBand.layerIndex && selection.slotIndex === slotIdx;
                return (
                  <button
                    key={`lbl-${ringBand.layerIndex}-${item.id}`}
                    type="button"
                    data-btn-raw="true"
                    data-testid={`radial-item-${item.id}`}
                    data-radial-ring={ringBand.layerIndex}
                    data-icon-shape="wheel"
                    data-native-context-target={
                      item.id === 'action:native_context_once' ? 'true' : undefined
                    }
                    title={item.desc ? `${item.label} · ${item.desc}` : item.label}
                    onClick={(e) => {
                      e.stopPropagation();
                      executeSectorRef.current(item);
                    }}
                    style={{
                      left: `${lx}px`,
                      top: `${ly}px`,
                      transform: 'translate(-50%, -50%)',
                      color: isHovered ? '#ffffff' : item.active ? item.accentHex : '#d7e0ec',
                    }}
                    className="absolute flex flex-col items-center justify-center gap-0.5 pointer-events-auto cursor-pointer px-0.5 py-0.5 leading-none max-w-[54px]"
                  >
                    <span style={{ color: item.accentHex }} className="shrink-0">
                      {item.id === 'action:sim_pause' && simPaused ? (
                        <Play className={iconSizeCls} />
                      ) : item.id === 'action:fullscreen' && isFullscreen ? (
                        <Minimize2 className={iconSizeCls} />
                      ) : item.id === 'action:mute' && muted ? (
                        <VolumeX className={iconSizeCls} />
                      ) : (
                        renderSectorIcon(item, iconSizeCls)
                      )}
                    </span>
                    <span
                      className={`${textSizeCls} font-medium whitespace-nowrap truncate max-w-[52px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]`}
                    >
                      {item.shortLabel}
                      {isMultiLevelRadialItem(item) ? '▸' : ''}
                    </span>
                  </button>
                );
              });
            })}

        {/* Center Hub Status & Back / Close */}
        <div
          style={{
            left: `${svgCenter}px`,
            top: `${svgCenter}px`,
            width: `${(activeInnerHubR - 5) * 2}px`,
            height: `${(activeInnerHubR - 5) * 2}px`,
            transform: 'translate(-50%, -50%)',
          }}
          className={`absolute rounded-full flex flex-col items-center justify-center text-center px-1 pointer-events-auto ${
            isFisheyeMode
              ? tileIsLight
                ? 'bg-slate-50/95 border border-slate-900/25 shadow-sm'
                : 'bg-[#090e1a]/95 border border-slate-200/25 shadow-sm'
              : ''
          }`}
        >
          {activeSector ? (
            <>
              <span
                className="text-[10px] font-semibold leading-tight truncate max-w-[68px]"
                style={{ color: activeSectorAccent }}
              >
                {activeSector.shortLabel}
                {activeSectorIsMulti ? '▸' : ''}
              </span>
              <span
                className={`text-[8px] font-mono-tabular leading-tight mt-0.5 ${
                  isFisheyeMode
                    ? tileIsLight
                      ? 'text-slate-700'
                      : 'text-slate-300'
                    : 'text-slate-400'
                }`}
              >
                {activeSectorIsMulti ? '多级' : activeLayerBadge} ·{' '}
                {state.gestureActive ? '松手确认' : '点击确认'}
              </span>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center gap-0.5">
              {state.group !== 'ui_hub' && (
                <button
                  type="button"
                  data-btn-raw="true"
                  data-testid="radial-back-hub-btn"
                  title="返回总控多层圆盘"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSwitchGroup('ui_hub');
                  }}
                  className={`text-[9px] flex items-center gap-0.5 cursor-pointer ${
                    isFisheyeMode
                      ? tileIsLight
                        ? 'text-sky-800 hover:text-slate-950 font-semibold'
                        : 'text-sky-300 hover:text-white'
                      : 'text-sky-300 hover:text-white'
                  }`}
                >
                  <ChevronLeft className="w-2.5 h-2.5" />
                  <span>总盘</span>
                </button>
              )}
              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-close-btn"
                title="关闭圆盘"
                aria-label="关闭圆盘"
                onClick={(e) => {
                  e.stopPropagation();
                  onClose();
                }}
                className={`w-6 h-6 rounded-xs border flex items-center justify-center cursor-pointer ${
                  isFisheyeMode
                    ? tileIsLight
                      ? 'border-slate-900/20 bg-white/80 text-slate-800 hover:text-slate-950'
                      : 'border-slate-200/20 bg-slate-900/80 text-slate-100 hover:text-white'
                    : 'border-slate-700/80 bg-[#0d1424] text-slate-300 hover:text-white'
                }`}
              >
                <X className={isFisheyeMode ? 'w-3.5 h-3.5' : 'w-3 h-3'} />
              </button>
              <span
                className={`text-[8px] font-mono-tabular leading-none ${
                  isFisheyeMode
                    ? tileIsLight
                      ? 'text-slate-700 font-semibold'
                      : 'text-slate-300'
                    : 'text-slate-400'
                }`}
              >
                {isFisheyeMode ? `${normalizedLayers}级` : `${normalizedLayers}层`}
              </span>
            </div>
          )}
        </div>

        {/* Floating Top Group Ribbon + Mode Switch + Pagination + Layer Config Toggle */}
        <div
          style={{
            left: `${svgCenter}px`,
            top: `-28px`,
            transform: 'translateX(-50%)',
          }}
          className={`absolute px-2 py-0.5 rounded-xs text-[10px] font-mono-tabular whitespace-nowrap flex items-center gap-1.5 shadow-md ${
            isFisheyeMode
              ? tileIsLight
                ? 'border border-slate-900/25 bg-slate-50/96 text-slate-900'
                : 'border border-slate-200/25 bg-[#080d18]/96 text-slate-100'
              : 'border border-cyan-500/45 bg-[#080d18]/95 text-cyan-200'
          } ${state.gestureActive ? 'pointer-events-none' : 'pointer-events-auto'}`}
        >
          <span>
            {activeSector
              ? `${GROUP_TITLE[state.group]} · ${activeSector.label}${activeSectorIsMulti ? ' [多级▸]' : ''}`
              : state.trigger === 'gamepad'
                ? `${GROUP_TITLE[state.group]} · [X]切环 [LB/RB]切组 [A]确认`
                : `${GROUP_TITLE[state.group]}（${isFisheyeMode ? `六边蜂窝·${normalizedLayers}级·${activeCapSummary}` : `${normalizedLayers}层·${activeCapSummary}`}）${pinnedLocked ? ' · 已锁' : ''}`}
          </span>

          {!state.gestureActive && (
            <div className="flex items-center gap-0.5 border-l border-slate-700/80 pl-1.5">
              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-nav-back-btn"
                title="返回上一级菜单"
                onClick={(e) => {
                  e.stopPropagation();
                  handleNavBack();
                }}
                className="px-1 py-0.25 rounded-xs border border-amber-500/60 bg-amber-950/60 hover:border-amber-300 text-amber-100 text-[9.5px] flex items-center gap-0.5 cursor-pointer"
              >
                <ArrowLeft className="w-2.5 h-2.5" />
                <span>返回</span>
              </button>
              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-nav-lock-btn"
                title="锁定后放下鼠标或操作场景时菜单依然不消失"
                onClick={(e) => {
                  e.stopPropagation();
                  togglePinLock();
                }}
                className={`px-1 py-0.25 rounded-xs border text-[9.5px] flex items-center gap-0.5 cursor-pointer ${
                  pinnedLocked
                    ? 'border-cyan-400 bg-cyan-600 text-white font-semibold'
                    : 'border-slate-600 bg-slate-900 text-slate-200 hover:border-cyan-400'
                }`}
              >
                {pinnedLocked ? <Lock className="w-2.5 h-2.5" /> : <Unlock className="w-2.5 h-2.5" />}
                <span>{pinnedLocked ? '已锁定' : '锁定'}</span>
              </button>
            </div>
          )}

          {!state.gestureActive && activePageCount > 1 && (
            <div className="flex items-center gap-0.5 border-l border-slate-700/80 pl-1.5">
              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-page-prev-btn"
                aria-label="上一页"
                onClick={(e) => {
                  e.stopPropagation();
                  setPageIndex((p) => (p - 1 + activePageCount) % activePageCount);
                }}
                className="w-4 h-4 rounded-xs border border-slate-700 bg-slate-900 hover:border-cyan-400 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-2.5 h-2.5" />
              </button>
              <span data-testid="radial-page-indicator" className="text-[9.5px] text-amber-300 px-0.5">
                {activePageIndex + 1}/{activePageCount}
              </span>
              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-page-next-btn"
                aria-label="下一页"
                onClick={(e) => {
                  e.stopPropagation();
                  setPageIndex((p) => (p + 1) % activePageCount);
                }}
                className="w-4 h-4 rounded-xs border border-slate-700 bg-slate-900 hover:border-cyan-400 text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-2.5 h-2.5" />
              </button>
            </div>
          )}

          {!state.gestureActive && (
            <>
              <div
                className="flex items-center rounded-xs border border-slate-700/90 overflow-hidden bg-slate-900"
                title="切换环形菜单布局模式：经典扇环分层 vs 高密距离缩放鱼眼模式"
              >
                <button
                  type="button"
                  data-btn-raw="true"
                  data-testid="radial-mode-concentric-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeRadialMenuMode('concentric_rings');
                  }}
                  className={`px-1.5 py-0.25 text-[9.5px] cursor-pointer ${
                    !isFisheyeMode
                      ? 'bg-sky-900/90 text-sky-100 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  扇环
                </button>
                <button
                  type="button"
                  data-btn-raw="true"
                  data-testid="radial-mode-fisheye-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onChangeRadialMenuMode('fisheye_cluster');
                  }}
                  className={`px-1.5 py-0.25 text-[9.5px] cursor-pointer border-l border-slate-700/90 ${
                    isFisheyeMode
                      ? 'bg-cyan-900/90 text-cyan-100 font-semibold'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  鱼眼
                </button>
              </div>

              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-config-toggle-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setConfigOpen((v) => !v);
                }}
                className={`px-1.5 py-0.25 rounded-xs border text-[9.5px] cursor-pointer flex items-center gap-0.5 ${
                  configOpen
                    ? 'border-amber-400/80 bg-amber-950/70 text-amber-100'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:text-white hover:border-cyan-400/70'
                }`}
              >
                <Layers className="w-2.5 h-2.5" />
                <span>配置层数</span>
              </button>

              <button
                type="button"
                data-btn-raw="true"
                data-testid="radial-fluid-toggle-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFluidRadialDrag();
                }}
                className={`px-1 py-0.25 rounded-xs border text-[9.5px] cursor-pointer ${
                  fluidRadialDrag
                    ? 'border-cyan-400/70 bg-cyan-950/70 text-cyan-200'
                    : 'border-slate-700 bg-slate-900 text-slate-400 hover:text-slate-200'
                }`}
              >
                {fluidRadialDrag ? '流畅:开' : '流畅:关'}
              </button>
            </>
          )}
        </div>

        {/* Inline Live Multi-Layer & Per-Layer Slot Configurator Popover */}
        {!state.gestureActive && configOpen && (
          <div
            data-testid="radial-config-popover"
            onClick={(e) => e.stopPropagation()}
            style={{
              left: `${svgCenter}px`,
              top: `0px`,
              transform: 'translateX(-50%)',
            }}
            className="absolute z-[55] w-[286px] rounded-xs border border-cyan-400/65 bg-[#070b14]/97 backdrop-blur-md p-2.5 shadow-2xl text-slate-200 space-y-2 pointer-events-auto"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-1">
              <span className="text-[11px] font-semibold text-cyan-200 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>环形层级与按钮容量设置</span>
              </span>
              <button
                type="button"
                data-btn-raw="true"
                aria-label="收起层数设置"
                onClick={() => setConfigOpen(false)}
                className="w-5 h-5 rounded-xs border border-slate-700 bg-slate-900 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Radial Display Mode Picker (Mode 1 vs Mode 2) */}
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                data-btn-raw="true"
                onClick={() => onChangeRadialMenuMode('concentric_rings')}
                className={`px-2 py-1 rounded-xs border text-left cursor-pointer ${
                  !isFisheyeMode
                    ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                    : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-sky-500/60'
                }`}
              >
                <div className="text-[10px]">模式1 · 扇环分层</div>
                <div className="text-[8.5px] text-slate-400 font-normal">精密同心扇区盘</div>
              </button>
              <button
                type="button"
                data-btn-raw="true"
                onClick={() => onChangeRadialMenuMode('fisheye_cluster')}
                className={`px-2 py-1 rounded-xs border text-left cursor-pointer ${
                  isFisheyeMode
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                    : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-cyan-500/60'
                }`}
              >
                <div className="text-[10px]">模式2 · 六边蜂窝纯图标</div>
                <div className="text-[8.5px] text-slate-400 font-normal">反色防遮挡·多级提示</div>
              </button>
            </div>

            {/* Level Count Picker (1..8) */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>环形菜单级数 ({MIN_RADIAL_LAYERS}–{MAX_RADIAL_LAYERS} 级)</span>
                <span className="font-mono-tabular text-cyan-300">
                  {isFisheyeMode
                    ? `${fisheyeLayout.geometry.hexRingCount}环 · ${fisheyeLayout.totalCapacity}格`
                    : `共 ${Array.from({ length: normalizedLayers }, (_, i) => normalizedSlots[i] ?? Math.min(MAX_RADIAL_SLOTS_PER_LAYER, 18 + (i - 3) * 2)).reduce((a, b) => a + b, 0)} 槽位`}
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1">
                {Array.from({ length: MAX_RADIAL_LAYERS }, (_, i) => i + 1).map((cnt) => {
                  const active = normalizedLayers === cnt;
                  return (
                    <button
                      key={`layer-cnt-${cnt}`}
                      type="button"
                      data-btn-raw="true"
                      data-testid={`radial-set-layers-${cnt}`}
                      onClick={() =>
                        onUpdateRadialLayoutConfig(cnt, [
                          ...normalizedSlots,
                        ] as [number, number, number, number])
                      }
                      className={`h-6 rounded-xs border text-[10.5px] font-mono-tabular cursor-pointer ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100 font-semibold'
                          : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-cyan-500/60'
                      }`}
                    >
                      {cnt} 级
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Per-Layer Slot Count Steppers */}
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">
                前 4 环扇区按钮数 ({MIN_RADIAL_SLOTS_PER_LAYER}–{MAX_RADIAL_SLOTS_PER_LAYER} 格)
              </div>
              <div className="space-y-1">
                {Array.from({ length: Math.min(4, normalizedLayers) }, (_, rIdx) => {
                  const val = normalizedSlots[rIdx];
                  const ringNames = ['第 1 层 (内环)', '第 2 层 (中环)', '第 3 层 (外环)', '第 4 层 (超外环)'];
                  return (
                    <div
                      key={`slot-cfg-${rIdx}`}
                      className="flex items-center justify-between gap-2 px-1.5 py-1 rounded-xs border border-slate-800 bg-[#0b111e]"
                    >
                      <span className="text-[10px] text-slate-200">{ringNames[rIdx]}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          data-btn-raw="true"
                          data-testid={`radial-layer-${rIdx}-minus`}
                          aria-label={`减少第${rIdx + 1}层按钮数量`}
                          onClick={() => adjustLayerSlotCount(rIdx, -1)}
                          className="w-5 h-5 rounded-xs border border-slate-700 bg-[#070b14] text-slate-200 hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                        >
                          <Minus className="w-2.5 h-2.5" />
                        </button>
                        <span
                          data-testid={`radial-layer-${rIdx}-count`}
                          className="w-8 text-center font-mono-tabular text-[10.5px] text-cyan-300 font-semibold"
                        >
                          {val} 格
                        </span>
                        <button
                          type="button"
                          data-btn-raw="true"
                          data-testid={`radial-layer-${rIdx}-plus`}
                          aria-label={`增加第${rIdx + 1}层按钮数量`}
                          onClick={() => adjustLayerSlotCount(rIdx, 1)}
                          className="w-5 h-5 rounded-xs border border-slate-700 bg-[#070b14] text-slate-200 hover:border-cyan-400 flex items-center justify-center cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">预设方案</div>
              <div className="flex flex-wrap gap-1">
                {RADIAL_LAYOUT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    data-btn-raw="true"
                    data-testid={`radial-preset-${preset.id}`}
                    onClick={() =>
                      onUpdateRadialLayoutConfig(preset.layerCount, [
                        ...preset.slotCounts,
                      ] as [number, number, number, number])
                    }
                    className="px-1.5 py-0.5 rounded-xs border border-slate-700 bg-[#0b111e] hover:border-cyan-400 text-[9.5px] font-mono-tabular text-slate-300 hover:text-cyan-100 cursor-pointer"
                  >
                    {preset.shortLabel}
                  </button>
                ))}
                <button
                  type="button"
                  data-btn-raw="true"
                  onClick={() =>
                    onUpdateRadialLayoutConfig(4, [
                      ...DEFAULT_RADIAL_LAYER_SLOT_COUNTS,
                    ] as [number, number, number, number])
                  }
                  className="px-1.5 py-0.5 rounded-xs border border-amber-500/45 bg-amber-950/40 hover:border-amber-400 text-[9.5px] text-amber-200 cursor-pointer"
                >
                  恢复 4级默认
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Bottom Description Telemetry Strip when Hovering Any Sector */}
        {activeSector?.desc && (
          <div
            style={{
              left: `${svgCenter}px`,
              bottom: `-26px`,
              transform: 'translateX(-50%)',
            }}
            className={`absolute px-2.5 py-0.5 rounded-xs text-[10px] whitespace-nowrap pointer-events-none max-w-[380px] truncate shadow-md ${
              isFisheyeMode
                ? tileIsLight
                  ? 'border border-slate-900/25 bg-slate-50/96 text-slate-900'
                  : 'border border-slate-200/25 bg-[#060a13]/96 text-slate-100'
                : 'border border-slate-700/80 bg-[#060a13]/95 text-slate-300'
            }`}
          >
            <span className="font-semibold mr-1.5" style={{ color: activeSectorAccent }}>
              {activeSector.label}
              {activeSectorIsMulti ? ' [多级▸]' : ''}
            </span>
            <span
              className={
                isFisheyeMode
                  ? tileIsLight
                    ? 'text-slate-700'
                    : 'text-slate-300'
                  : 'text-slate-400'
              }
            >
              {activeSector.desc}
            </span>
          </div>
        )}
      </div>

      {/* Detached Side/Top/Bottom Hexagonal Magnifier Frame (NEVER overlaps main honeycomb) */}
      {isFisheyeMode && activeNeighborhood && loupePlacement && (() => {
        const frameH = loupePlacement.loupeOuterR * 2;
        const frameW = Math.round(frameH * (Math.sqrt(3) / 2));
        const cx = frameW * 0.5;
        const cy = frameH * 0.5;
        const lTileW = loupePlacement.tileWidth + 0.8;
        const lTileH = loupePlacement.tileHeight + 0.8;
        const lIconPx = Math.max(18, Math.round(loupePlacement.tileWidth * 0.42));
        const frameAccent = resolveContrastIconColor(activeNeighborhood.center.item.accentHex, tileIsLight);
        const slots: Array<{
          key: string;
          x: number;
          y: number;
          isCenter: boolean;
          node: typeof activeNeighborhood.center | null;
        }> = [
          {
            key: `loupe-center-${activeNeighborhood.center.item.id}`,
            x: cx,
            y: cy,
            isCenter: true,
            node: activeNeighborhood.center,
          },
          ...activeNeighborhood.neighbors.map((slot) => ({
            key: `loupe-n-${slot.slotIndex}-${slot.node?.item.id ?? 'empty'}`,
            x: cx + slot.unitX * loupePlacement.loupePitch,
            y: cy + slot.unitY * loupePlacement.loupePitch,
            isCenter: false,
            node: slot.node,
          })),
        ];

        return (
          <div
            ref={loupeRef}
            data-testid="radial-hex-loupe"
            data-loupe-side={loupePlacement.side}
            data-hex-contrast={tileIsLight ? 'light_on_dark' : 'dark_on_light'}
            data-ui-viewport-shield="true"
            onContextMenu={(e) => e.preventDefault()}
            onPointerDown={(e) => e.stopPropagation()}
            onPointerMove={(e) => e.stopPropagation()}
            onPointerUp={(e) => e.stopPropagation()}
            style={{
              left: `${loupePlacement.centerX}px`,
              top: `${loupePlacement.centerY}px`,
              width: `${frameW}px`,
              height: `${frameH}px`,
              transform: 'translate(-50%, -50%)',
            }}
            className={`fixed z-[51] select-none touch-none ${
              state.gestureActive ? 'pointer-events-none' : 'pointer-events-auto'
            }`}
          >
            {/* Outer hexagonal frame border intentionally removed so ONLY the magnified 1-ring cluster appears */}

            {/* Clean Label Tag Above the Detached Hex Magnifier */}
            <div
              style={{
                left: '50%',
                top: '-22px',
                transform: 'translateX(-50%)',
              }}
              className={`absolute px-2 py-0.5 rounded-xs text-[10px] font-mono-tabular whitespace-nowrap shadow-md pointer-events-none border ${
                tileIsLight
                  ? 'bg-slate-50/96 border-slate-900/25 text-slate-900'
                  : 'bg-[#080d18]/96 border-slate-200/25 text-slate-100'
              }`}
            >
              <span className="font-semibold" style={{ color: frameAccent }}>
                临近放大
              </span>
              <span className={tileIsLight ? 'text-slate-600 ml-1' : 'text-slate-300 ml-1'}>
                {activeNeighborhood.filledCount}格 · {activeNeighborhood.center.item.shortLabel}
              </span>
            </div>

            {/* Flush Magnified Center Button + Immediate 1-Ring Neighbors ONLY */}
            {slots.map((slot) => {
              if (!slot.node) {
                return (
                  <div
                    key={slot.key}
                    style={{
                      left: `${slot.x}px`,
                      top: `${slot.y}px`,
                      width: `${lTileW}px`,
                      height: `${lTileH}px`,
                      transform: 'translate(-50%, -50%)',
                      backgroundColor: tileIsLight
                        ? 'rgba(226, 232, 240, 0.55)'
                        : 'rgba(15, 23, 42, 0.55)',
                      clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
                    }}
                    className="absolute pointer-events-none flex items-center justify-center"
                  >
                    <svg viewBox="0 0 86.6 100" className="absolute inset-0 w-full h-full">
                      <polygon
                        points="43.3,0 86.6,25 86.6,75 43.3,100 0,75 0,25"
                        fill="none"
                        stroke={tileIsLight ? 'rgba(15,23,42,0.16)' : 'rgba(226,232,240,0.16)'}
                        strokeWidth="1.4"
                      />
                    </svg>
                  </div>
                );
              }

              const nItem = slot.node.item;
              const isMulti = isMultiLevelRadialItem(nItem);
              const nColor = resolveContrastIconColor(nItem.accentHex, tileIsLight);
              const bg = tileIsLight
                ? slot.isCenter
                  ? '#ffffff'
                  : nItem.active
                    ? 'rgba(219, 234, 254, 0.98)'
                    : 'rgba(248, 250, 252, 0.98)'
                : slot.isCenter
                  ? '#172554'
                  : nItem.active
                    ? 'rgba(12, 34, 58, 0.98)'
                    : 'rgba(9, 14, 26, 0.98)';

              return (
                <button
                  key={slot.key}
                  type="button"
                  data-btn-raw="true"
                  data-testid={`radial-loupe-item-${nItem.id}`}
                  data-icon-shape="hex"
                  data-multilevel={isMulti ? 'true' : undefined}
                  title={
                    isMulti
                      ? `${nItem.label} [多级菜单▸]${nItem.desc ? ` · ${nItem.desc}` : ''}`
                      : nItem.desc
                        ? `${nItem.label} · ${nItem.desc}`
                        : nItem.label
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    executeSectorRef.current(nItem);
                  }}
                  style={{
                    left: `${slot.x}px`,
                    top: `${slot.y}px`,
                    width: `${lTileW}px`,
                    height: `${lTileH}px`,
                    transform: 'translate(-50%, -50%)',
                    zIndex: slot.isCenter ? 10 : 5,
                    backgroundColor: bg,
                    border: 'none',
                    boxShadow: 'none',
                    clipPath: 'polygon(50% 0%, 100% 25%, 100% 75%, 50% 100%, 0% 75%, 0% 25%)',
                  }}
                  className="absolute flex flex-col items-center justify-center gap-0.5 cursor-pointer px-1"
                >
                  <svg viewBox="0 0 86.6 100" className="absolute inset-0 w-full h-full pointer-events-none">
                    <polygon
                      points="43.3,0 86.6,25 86.6,75 43.3,100 0,75 0,25"
                      fill="none"
                      stroke={slot.isCenter ? nColor : tileIsLight ? 'rgba(15,23,42,0.28)' : 'rgba(226,232,240,0.28)'}
                      strokeWidth={slot.isCenter ? 3.8 : 1.7}
                    />
                    {isMulti && (
                      <>
                        <polygon
                          points="43.3,8 79.5,29 79.5,71 43.3,92 7.1,71 7.1,29"
                          fill="none"
                          stroke={nColor}
                          strokeWidth="1.6"
                          strokeDasharray="5 3.5"
                          strokeOpacity="0.82"
                        />
                        <path
                          d="M64 62 L72 68.5 L64 75"
                          fill="none"
                          stroke={nColor}
                          strokeWidth="3.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </>
                    )}
                  </svg>
                  <span
                    style={{
                      color: nColor,
                      width: `${lIconPx}px`,
                      height: `${lIconPx}px`,
                    }}
                    className="shrink-0 flex items-center justify-center"
                  >
                    {nItem.id === 'nav:pin_lock' ? (
                      pinnedLocked ? (
                        <Lock className="w-full h-full" />
                      ) : (
                        <Unlock className="w-full h-full" />
                      )
                    ) : nItem.id === 'action:sim_pause' && simPaused ? (
                      <Play className="w-full h-full" />
                    ) : nItem.id === 'action:fullscreen' && isFullscreen ? (
                      <Minimize2 className="w-full h-full" />
                    ) : nItem.id === 'action:mute' && muted ? (
                      <VolumeX className="w-full h-full" />
                    ) : (
                      renderSectorIcon(nItem, 'w-full h-full')
                    )}
                  </span>
                  <span
                    style={{
                      color: tileIsLight ? '#0f172a' : '#f1f5f9',
                    }}
                    className="text-[9.5px] font-semibold leading-none whitespace-nowrap max-w-[92%] truncate"
                  >
                    {nItem.shortLabel}
                    {isMulti ? '▸' : ''}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })()}
    </>
  );
};
