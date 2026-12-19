import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Aperture,
  Axis3d,
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Cloud,
  Compass,
  Crosshair,
  Droplets,
  Eye,
  EyeOff,
  Flame,
  FlaskConical,
  Footprints,
  Globe2,
  Grid,
  Hand,
  HeartHandshake,
  Layers,
  Lock,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Menu,
  Minimize2,
  Navigation,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Sparkles,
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
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  formatPlayerScaleLabel,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
} from '../engine/cameraMath';
import { SurveyBenchmark } from '../engine/geologySurvey';
import {
  formatSpeedMetric,
  getLocomotionMeta,
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UiLayoutMode,
} from '../engine/locomotion';
import { PlanetToolDef, ToolGroup } from '../engine/toolRegistry';
import { getEpochDescriptor, PLANETARY_FATE_META } from '../engine/planetaryLifecycle';
import { HZ_STATUS_META } from '../engine/stellarAstrophysics';
import { TerrainOverlayMode } from '../engine/voxelPlanet';
import { countEnabledSubsystems } from '../engine/perfMonitor';
import {
  CameraMode,
  PlanetarySandboxEngine,
  SandboxConfig,
  SandboxTelemetry,
} from '../engine/webgpuScene';
import {
  formatRenderStyleSummary,
  getNextFluidRenderStyle,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
} from '../engine/renderStyle';
import { AppUpdateControl } from './AppUpdateControl';
import { CompoundEyeControls } from './CompoundEyeControls';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { NumericCadInput } from './NumericCadInput';
import { PWAInstallButton } from './PWAInstallButton';
import { RenderStyleControls } from './RenderStyleControls';
import { RightInspectorTab } from './RightInspectorDock';
import { SmartRangeSlider } from './SmartRangeSlider';
import {
  MinimapViewShape,
  SporeGeospatialMinimap,
} from './SporeGeospatialMinimap';
import { ToolIcon } from './ToolIcon';
import {
  buildExplicitButtonMarkerProps,
  getToolButtonMarkerColors,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';

interface SporeHudOverlayProps {
  engine: PlanetarySandboxEngine | null;
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  benchmarks: ReadonlyArray<SurveyBenchmark>;
  rightTab: RightInspectorTab | null;
  touchEnabled: boolean;
  isMobileMode?: boolean;
  isLandscape?: boolean;
  leftPaneWidthPx?: number;
  iconOnlyMode?: boolean;
  widgetRackOpen?: boolean;
  onToggleWidgetRack?: () => void;
  onToggleIconOnlyMode?: () => void;
  onSelectRightTab: (tab: RightInspectorTab) => void;
  onCloseRightTab?: () => void;
  onSelectTool: (tool: PlanetToolDef) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onToggleMaps: () => void;
  onToggleDirector: () => void;
  onQuickScreenshot: () => void;
  onOpenSeedModal: () => void;
  onToggleTouch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearWater: () => void;
  onResetPlanet: () => void;
  onPause: () => void;
  onVirtualOrthoChange: (x: number, y: number, z: number) => void;
  onLevelHorizon?: () => void;
  onTogglePointerLock?: () => void;
  fullscreenMode?: FullscreenRuntimeMode;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
  onOpenBrowserSettings?: () => void;
  newTabUrl?: string;
  kidSafeGuard?: boolean;
  legendNode?: React.ReactNode;
  inspectorContent?: React.ReactNode;
}

type SporeToolboxFilter = 'all' | ToolGroup;

const TOOLBOX_TABS: ReadonlyArray<{
  id: SporeToolboxFilter;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'all', label: '全部', icon: <Sparkles className="w-3 h-3" /> },
  { id: 'pierce', label: '射线', icon: <Crosshair className="w-3 h-3" /> },
  { id: 'cataclysm', label: '天灾', icon: <Flame className="w-3 h-3" /> },
  { id: 'sculpt', label: '塑形', icon: <Layers className="w-3 h-3" /> },
  { id: 'paint', label: '流霜', icon: <Droplets className="w-3 h-3" /> },
  { id: 'inspect', label: '探测', icon: <Compass className="w-3 h-3" /> },
  { id: 'custom', label: '自定', icon: <Plus className="w-3 h-3" /> },
];

const CAMERA_LABEL: Record<CameraMode, string> = {
  explorer: '探索',
  firstPerson: '第一人称',
  orbit: '轨道',
  detail: '细节放大',
  fps: 'FPS自由',
  landing: '降落FPS',
  perspective: '透视',
  compoundEye: '生物复眼',
};

const NEXT_CAMERA_MODE: Record<CameraMode, CameraMode> = {
  explorer: 'firstPerson',
  firstPerson: 'orbit',
  orbit: 'detail',
  detail: 'fps',
  fps: 'landing',
  landing: 'perspective',
  perspective: 'compoundEye',
  compoundEye: 'explorer',
};

const OVERLAY_LABEL: Record<TerrainOverlayMode, string> = {
  material: '材质',
  temperature: '温度',
  pressure: '压力',
  density: '层析',
  lod: 'LOD',
  metabolism: '代谢',
};

const NEXT_OVERLAY: Record<TerrainOverlayMode, TerrainOverlayMode> = {
  material: 'temperature',
  temperature: 'pressure',
  pressure: 'density',
  density: 'metabolism',
  metabolism: 'material',
  lod: 'material',
};

const LOCO_ICON: Record<PlayerLocomotionMode, React.ReactNode> = {
  walk_jetpack: <Footprints className="w-3.5 h-3.5" />,
  vector_flight: <Wind className="w-3.5 h-3.5" />,
  xyz_ortho: <Axis3d className="w-3.5 h-3.5" />,
};

export const SporeHudOverlay: React.FC<SporeHudOverlayProps> = ({
  engine,
  telemetry,
  config,
  tools,
  activeTool,
  benchmarks,
  rightTab,
  touchEnabled,
  isMobileMode = false,
  isLandscape = false,
  leftPaneWidthPx = 0,
  iconOnlyMode = false,
  widgetRackOpen = true,
  onToggleWidgetRack,
  onToggleIconOnlyMode,
  onSelectRightTab,
  onCloseRightTab,
  onSelectTool,
  onUpdateConfig,
  onChangeLocomotionMode,
  onChangeUiLayoutMode,
  onToggleMaps,
  onToggleDirector,
  onQuickScreenshot,
  onOpenSeedModal,
  onToggleTouch,
  onUndo,
  onRedo,
  onClearWater,
  onResetPlanet,
  onPause,
  onVirtualOrthoChange,
  onLevelHorizon,
  onTogglePointerLock,
  fullscreenMode = 'off',
  onToggleFullscreen,
  onOpenShare,
  onOpenBrowserSettings,
  newTabUrl,
  kidSafeGuard = false,
  legendNode,
  inspectorContent,
}) => {
  const [topCollapsed, setTopCollapsed] = useState(false);
  const [renderStyleOpen, setRenderStyleOpen] = useState(false);
  const [toolboxCollapsed, setToolboxCollapsed] = useState(false);
  const [mobilePodDrawer, setMobilePodDrawer] = useState<'geo' | 'toolbox' | 'system' | null>(null);
  const [landscapeTab, setLandscapeTab] = useState<'geo' | 'toolbox' | 'params' | 'system'>(
    rightTab ? 'system' : 'toolbox',
  );
  const prevRightTabRef = useRef<RightInspectorTab | null>(rightTab);
  const [toolFilter, setToolFilter] = useState<SporeToolboxFilter>('all');
  const [minimapProj, setMinimapProj] = useState<MinimapViewShape>('equirectangular');
  const [showMinimapGraticule, setShowMinimapGraticule] = useState(true);
  const [gridStepDeg, setGridStepDeg] = useState<15 | 30 | 45>(30);

  useEffect(() => {
    if (rightTab !== null && prevRightTabRef.current !== rightTab) {
      setLandscapeTab('system');
    }
    prevRightTabRef.current = rightTab;
  }, [rightTab]);

  const customCount = useMemo(
    () => tools.filter((t) => t.group === 'custom').length,
    [tools],
  );

  const filteredTools = useMemo(() => {
    if (toolFilter === 'all') return tools;
    return tools.filter((t) => t.group === toolFilter);
  }, [toolFilter, tools]);

  const activeLocoMeta = getLocomotionMeta(telemetry.locomotionMode);
  const isOrtho = telemetry.locomotionMode === 'xyz_ortho';
  const isVector = telemetry.locomotionMode === 'vector_flight';

  const pulseOrtho = (x: number, y: number, z: number) => {
    onVirtualOrthoChange(x, y, z);
  };

  if (isMobileMode && isLandscape && leftPaneWidthPx > 0) {
    const { enabled: simEnabled, total: simTotal } = countEnabledSubsystems(config.simSubsystems);
    const partialSimPaused = !config.simPaused && simEnabled < simTotal;
    return (
      <aside
        data-testid="spore-hud-overlay"
        style={{ width: `${leftPaneWidthPx}px` }}
        className="fixed top-0 left-0 bottom-0 z-20 pointer-events-auto select-none border-r border-cyan-500/35 bg-[#070b14]/96 backdrop-blur-md text-slate-200 flex flex-col overflow-hidden"
      >
        {/* Slim Spore Landscape Header + Quick Utility Strip */}
        <div
          data-testid="spore-mobile-landscape-header"
          className="shrink-0 p-1.5 border-b border-cyan-500/30 bg-[#0b1120] space-y-1.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={onOpenSeedModal}
              className="h-7 px-2 rounded-sm border border-cyan-500/35 bg-[#070b14] font-mono-tabular text-[10px] flex items-center gap-1.5 min-w-0 cursor-pointer"
            >
              <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              {!iconOnlyMode && (
                <span className="font-display font-semibold text-white truncate">
                  #{telemetry.seed}
                </span>
              )}
              <span className="text-cyan-300 shrink-0">{Math.round(telemetry.fps)}FPS</span>
            </button>

            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                tabIndex={-1}
                disabled={!telemetry.canUndo}
                title="撤销"
                onClick={onUndo}
                className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-slate-200 disabled:opacity-35 flex items-center justify-center cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                disabled={!telemetry.canRedo}
                title="重做"
                onClick={onRedo}
                className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-slate-200 disabled:opacity-35 flex items-center justify-center cursor-pointer"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                title={config.simPaused ? '恢复物理模拟' : `冻结 (${simEnabled}/${simTotal})`}
                onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                className={`w-7 h-7 rounded-sm border flex items-center justify-center cursor-pointer ${
                  config.simPaused
                    ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                    : partialSimPaused
                      ? 'border-cyan-400 bg-cyan-950/65 text-cyan-100'
                      : 'border-slate-700/80 bg-[#0d1424] text-slate-200'
                }`}
              >
                {config.simPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                title={config.orbitCameraUnlocked ? '极点已解锁' : '环绕极点解锁'}
                onClick={() =>
                  onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked })
                }
                className={`w-7 h-7 rounded-sm border flex items-center justify-center cursor-pointer ${
                  config.orbitCameraUnlocked
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                    : 'border-slate-700/80 bg-[#0d1424] text-slate-300'
                }`}
              >
                {config.orbitCameraUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="切换至工程工作台 [F4]"
                onClick={() => onChangeUiLayoutMode('workstation')}
                className="w-7 h-7 rounded-sm border border-sky-400/60 bg-sky-950/75 text-sky-200 flex items-center justify-center cursor-pointer"
              >
                <Layers className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="切换至融合工坊（办公+CAD多布局）"
                onClick={() => onChangeUiLayoutMode('studio_pro')}
                className="w-7 h-7 rounded-sm border border-amber-400/60 bg-amber-950/70 text-amber-200 flex items-center justify-center cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="暂停菜单 [P]"
                onClick={onPause}
                className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-slate-200 flex items-center justify-center cursor-pointer"
              >
                <Menu className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'toolbox', label: '工具' },
                { id: 'geo', label: '地学' },
                { id: 'params', label: '参数' },
                { id: 'system', label: '系统/面板' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                tabIndex={-1}
                onClick={() => setLandscapeTab(t.id)}
                className={`h-7 px-1 rounded-sm border text-[10.5px] font-medium whitespace-nowrap cursor-pointer ${
                  landscapeTab === t.id
                    ? 'border-cyan-400 bg-cyan-950/80 text-white'
                    : 'border-slate-800 bg-[#0d1424] text-slate-400 hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Unified Left Pane Body */}
        <div className="flex-1 min-h-0 flex flex-col overflow-y-auto p-2 space-y-2.5 text-xs">
          {landscapeTab === 'toolbox' && (
            <>
              <div className="grid grid-cols-4 gap-1">
                {TOOLBOX_TABS.map((tab) => {
                  if (tab.id === 'custom' && customCount === 0) return null;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setToolFilter(tab.id)}
                      className={`h-8 px-1 rounded-sm border text-[10.5px] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                        toolFilter === tab.id
                          ? 'border-amber-400 bg-amber-950/65 text-amber-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-400'
                      }`}
                    >
                      {tab.icon}
                      {!iconOnlyMode && <span className="truncate">{tab.label}</span>}
                    </button>
                  );
                })}
              </div>

              <div data-radial-group="tools" className={`grid gap-1.5 ${iconOnlyMode ? 'grid-cols-5' : 'grid-cols-3'}`}>
                {filteredTools.map((tool) => (
                  <button
                    key={tool.id}
                    type="button"
                    title={`${tool.name} · ${tool.desc}`}
                    onClick={() => onSelectTool(tool)}
                    className={`min-h-9 p-1.5 rounded-sm border flex items-center cursor-pointer ${
                      iconOnlyMode ? 'justify-center' : 'gap-1.5 text-left'
                    } ${
                      config.tool === tool.id
                        ? 'border-amber-400 bg-amber-950/70 text-white'
                        : 'border-slate-800 bg-[#0d1424] text-slate-300'
                    }`}
                  >
                    <span style={{ color: tool.attributes.colorHex }}>
                      <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5 shrink-0" />
                    </span>
                    {!iconOnlyMode && (
                      <span className="text-[10.5px] truncate">{tool.name}</span>
                    )}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-7 gap-1 pt-1 border-t border-slate-800">
                {EDITOR_MATERIALS.map((mat) => (
                  <button
                    key={mat.id}
                    type="button"
                    onClick={() => onUpdateConfig({ material: mat.id })}
                    className={`h-8 rounded-sm border flex items-center justify-center cursor-pointer ${
                      config.material === mat.id
                        ? 'border-emerald-400 bg-slate-800'
                        : 'border-slate-800 bg-[#0b1120]'
                    }`}
                    title={mat.label}
                  >
                    <span
                      data-btn-swatch="true"
                      className="w-3.5 h-3.5 rounded-xs"
                      style={{ backgroundColor: mat.swatch }}
                    />
                  </button>
                ))}
              </div>
            </>
          )}

          {landscapeTab === 'geo' && (
            <>
              <div className="grid grid-cols-3 gap-1.5 items-center">
                <select
                  value={config.coordSystem}
                  onChange={(e) =>
                    onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                  }
                  className="col-span-2 bg-[#0b1120] border border-slate-700 rounded-sm px-2 h-8 text-[11px] font-mono-tabular text-cyan-200"
                >
                  {COORD_SYSTEM_SPECS.map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.code} · {spec.shortName}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
                  className={`h-8 rounded-sm border text-[10.5px] cursor-pointer ${
                    config.showCoordGrid
                      ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                      : 'border-slate-700 bg-[#0c1322] text-slate-300'
                  }`}
                >
                  3D网格
                </button>
              </div>

              <div className="flex justify-center">
                <SporeGeospatialMinimap
                  engine={engine}
                  telemetry={telemetry}
                  config={config}
                  benchmarks={benchmarks}
                  projection={minimapProj}
                  gridStepDeg={gridStepDeg}
                  showGraticule={showMinimapGraticule}
                  onChangeProjection={setMinimapProj}
                  onTeleport={(latDeg, lonDeg) => engine?.teleportToLatLon(latDeg, lonDeg)}
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 font-mono-tabular text-[10.5px]">
                <div className="rounded-sm border border-slate-800 bg-[#090f1c] p-1.5 truncate">
                  海拔 {telemetry.altitude.toFixed(1)}m
                </div>
                <div className="rounded-sm border border-slate-800 bg-[#090f1c] p-1.5 text-emerald-300 truncate">
                  {formatSpeedMetric(telemetry.playerSpeedMs)}
                </div>
                <div className="rounded-sm border border-slate-800 bg-[#090f1c] p-1.5 text-amber-300 truncate">
                  俯仰 {telemetry.playerPitchDeg.toFixed(0)}°
                </div>
              </div>

              <div data-radial-group="locomotion" className="grid grid-cols-3 gap-1.5">
                {LOCOMOTION_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onChangeLocomotionMode(m.id)}
                    className={`h-9 rounded-sm border text-[11px] flex items-center justify-center gap-1 cursor-pointer ${
                      telemetry.locomotionMode === m.id
                        ? 'border-cyan-400 bg-cyan-950/85 text-white'
                        : 'border-slate-700 bg-[#0b1120] text-slate-300'
                    }`}
                  >
                    {LOCO_ICON[m.id]}
                    <span className="truncate">{m.shortLabel}</span>
                  </button>
                ))}
              </div>

              {isOrtho && (
                <div className="grid grid-cols-6 gap-1">
                  {(
                    [
                      { label: '-X', vec: [-1, 0, 0] },
                      { label: '+X', vec: [1, 0, 0] },
                      { label: '-Y', vec: [0, -1, 0] },
                      { label: '+Y', vec: [0, 1, 0] },
                      { label: '-Z', vec: [0, 0, -1] },
                      { label: '+Z', vec: [0, 0, 1] },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.label}
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        pulseOrtho(btn.vec[0], btn.vec[1], btn.vec[2]);
                      }}
                      onPointerUp={() => pulseOrtho(0, 0, 0)}
                      onPointerLeave={() => pulseOrtho(0, 0, 0)}
                      className="h-8 rounded-xs border border-amber-400/50 bg-[#0d1424] text-xs font-mono-tabular text-amber-200 cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleMaps}
                  className="h-9 rounded-sm border border-slate-700 bg-[#0c1322] text-xs text-cyan-200 cursor-pointer"
                >
                  全景地图/剖面 [N]
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRightTab('survey')}
                  className="h-9 rounded-sm border border-slate-700 bg-[#0c1322] text-xs text-teal-200 cursor-pointer"
                >
                  地质测绘 ({benchmarks.length})
                </button>
              </div>
            </>
          )}

          {landscapeTab === 'params' && (
            <>
              <div className="grid grid-cols-2 gap-2 text-[10.5px]">
                <div className="rounded-sm border border-slate-800 bg-[#0b1120] p-2 space-y-1">
                  <div className="flex justify-between text-amber-300">
                    <span>笔刷半径</span>
                    <span className="font-mono-tabular">{config.brushRadius.toPrecision(2)}m</span>
                  </div>
                  <SmartRangeSlider
                    value={config.brushRadius}
                    min={Math.max(1e-7, Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)))}
                    max={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                    scale="log"
                    title="笔刷半径 (m)"
                    unit="m"
                    accentColor="#f59e0b"
                    className="w-full"
                    onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                  />
                </div>
                <div className="rounded-sm border border-slate-800 bg-[#0b1120] p-2 space-y-1">
                  <div className="flex justify-between text-sky-300">
                    <span>笔刷强度</span>
                    <span className="font-mono-tabular">{config.brushStrength.toFixed(2)}</span>
                  </div>
                  <SmartRangeSlider
                    value={config.brushStrength}
                    min={0.1}
                    max={6}
                    step={0.05}
                    title="笔刷强度"
                    accentColor="#38bdf8"
                    className="w-full"
                    onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                  />
                </div>
                <div className="col-span-2 rounded-sm border border-slate-800 bg-[#0b1120] p-2 space-y-1">
                  <div className="flex justify-between text-emerald-300">
                    <span>角色大小 (10⁻⁷× ~ 10⁶×)</span>
                    <span className="font-mono-tabular">
                      {formatPlayerScaleLabel(config.playerScale)}×
                    </span>
                  </div>
                  <NumericCadInput
                    value={config.playerScale}
                    minValid={MIN_PLAYER_SCALE}
                    maxValid={MAX_PLAYER_SCALE}
                    unit="×"
                    ariaLabel="角色比例"
                    sliderScale="log"
                    sliderMin={1e-7}
                    sliderMax={1e6}
                    className="w-full"
                    onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                  />
                </div>
              </div>

              <div className="rounded-sm border border-slate-800 bg-[#0b1120] p-2">
                <RenderStyleControls
                  config={config}
                  onUpdateConfig={onUpdateConfig}
                  compact
                  testIdPrefix="spore-land-render"
                />
              </div>

              <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                <button
                  type="button"
                  data-radial-group="render_style"
                  onClick={() =>
                    onUpdateConfig({
                      terrainRenderMode:
                        config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                    })
                  }
                  className="h-9 rounded-sm border border-slate-700 bg-[#0d1424] cursor-pointer"
                >
                  {config.terrainRenderMode === 'blocky' ? '切换平滑' : '方块化 [V]'}
                </button>
                <button
                  type="button"
                  data-radial-group="overlay"
                  onClick={() =>
                    onUpdateConfig({ terrainOverlay: NEXT_OVERLAY[config.terrainOverlay] })
                  }
                  className="h-9 rounded-sm border border-slate-700 bg-[#0d1424] cursor-pointer"
                >
                  着色:{OVERLAY_LABEL[config.terrainOverlay]}
                </button>
                <button
                  type="button"
                  onClick={() => onLevelHorizon?.()}
                  className="h-9 rounded-sm border border-slate-700 bg-[#0d1424] text-emerald-300 cursor-pointer"
                >
                  平视归正 [\]
                </button>
                <button
                  type="button"
                  onClick={onClearWater}
                  className="h-9 rounded-sm border border-slate-700 bg-[#0d1424] text-cyan-200 cursor-pointer"
                >
                  排空水体
                </button>
                <button
                  type="button"
                  onClick={onResetPlanet}
                  className="h-9 rounded-sm border border-slate-700 bg-[#0d1424] text-amber-200 cursor-pointer"
                >
                  重置星球
                </button>
                <button
                  type="button"
                  onClick={() => onSelectRightTab('studio')}
                  className="h-9 rounded-sm border border-sky-500/60 bg-sky-950/60 text-sky-200 cursor-pointer"
                >
                  工具工坊
                </button>
              </div>
            </>
          )}

          {landscapeTab === 'system' && (
            <>
              {rightTab && inspectorContent ? (
                <div className="flex flex-col flex-1 min-h-0 -m-2">
                  <div className="shrink-0 h-9 px-2.5 border-b border-slate-800 bg-[#0b1120] flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">科学模块检查器</span>
                    <button
                      type="button"
                      onClick={() => onCloseRightTab?.()}
                      className="h-6 px-2 rounded-sm border border-slate-700 bg-[#080c15] text-[11px] text-slate-200 cursor-pointer"
                    >
                      返回网格
                    </button>
                  </div>
                  <div className="flex-1 min-h-0 overflow-y-auto">{inspectorContent}</div>
                  {legendNode && (
                    <div className="shrink-0 max-h-36 overflow-y-auto border-t border-slate-800">
                      {legendNode}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                    <button
                      type="button"
                      data-radial-group="camera"
                      onClick={() =>
                        onUpdateConfig({ cameraMode: NEXT_CAMERA_MODE[config.cameraMode] })
                      }
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="truncate">{CAMERA_LABEL[config.cameraMode]}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRightTab('system')}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>系统 [F2]</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRightTab('debug')}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Terminal className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>性能 [F3]</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRightTab('metabolism')}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <FlaskConical className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>代谢 [J]</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRightTab('observatory')}
                      className="h-9 px-2 rounded-sm border border-cyan-500/60 bg-cyan-950/50 text-cyan-100 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>演化台</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRightTab('atmos')}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Cloud className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>大气 [C]</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectRightTab('companion')}
                      className={`h-9 px-2 rounded-sm border flex items-center justify-center gap-1 cursor-pointer ${
                        kidSafeGuard
                          ? 'border-amber-400 bg-amber-950/60 text-amber-100'
                          : 'border-slate-700 bg-[#0c1322]'
                      }`}
                    >
                      <HeartHandshake className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>陪娃 [F6]</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleDirector}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Clapperboard className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>导演 [F9]</span>
                    </button>
                    <button
                      type="button"
                      onClick={onQuickScreenshot}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Aperture className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span>截屏 [F10]</span>
                    </button>
                    <button
                      type="button"
                      onClick={onToggleTouch}
                      className="h-9 px-2 rounded-sm border border-slate-700 bg-[#0c1322] flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Hand className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span>触屏:{touchEnabled ? '开' : '关'}</span>
                    </button>
                    {onOpenShare && (
                      <button
                        type="button"
                        onClick={onOpenShare}
                        className="h-9 px-2 rounded-sm border border-sky-500/60 bg-sky-950/50 text-sky-100 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                        <span>智能分享</span>
                      </button>
                    )}
                    {onToggleFullscreen && (
                      <button
                        type="button"
                        onClick={onToggleFullscreen}
                        className={`h-9 px-2 rounded-sm border flex items-center justify-center gap-1 cursor-pointer ${
                          fullscreenMode !== 'off'
                            ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                            : 'border-slate-700 bg-[#0c1322] text-emerald-200'
                        }`}
                      >
                        {fullscreenMode !== 'off' ? (
                          <Minimize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        ) : (
                          <Maximize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                        )}
                        <span>{fullscreenMode !== 'off' ? '退全屏' : '强全屏'}</span>
                      </button>
                    )}
                    {onOpenBrowserSettings && (
                      <button
                        type="button"
                        onClick={() => {
                          onOpenBrowserSettings();
                          setLandscapeTab('system');
                        }}
                        className="h-9 px-2 rounded-sm border border-cyan-500/50 bg-cyan-950/40 text-cyan-100 flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <ShieldCheck className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                        <span>浏览器适配</span>
                      </button>
                    )}
                  </div>

                  <div className="rounded-sm border border-slate-800 bg-[#0b1120] p-2 grid grid-cols-2 gap-1.5 items-center">
                    <AppUpdateControl iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                    <PWAInstallButton iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </aside>
    );
  }

  if (isMobileMode) {
    return (
      <div
        data-testid="spore-hud-overlay"
        className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between"
      >
        {/* Slim Mobile Spore Top Bar (h-9, high-density icons) */}
        <div
          data-testid="spore-mobile-top-bar"
          className="pointer-events-auto h-9 px-1.5 border-b border-cyan-500/30 bg-[#070b14]/92 backdrop-blur-md flex items-center justify-between gap-1 text-slate-200"
        >
          <button
            type="button"
            tabIndex={-1}
            onClick={onOpenSeedModal}
            title="切换星球种子与存档"
            className="flex items-center gap-1 min-w-0 font-mono-tabular text-[10px] shrink-0 h-7 px-1.5 rounded-sm border border-cyan-500/35 bg-[#0b1120] cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            {!iconOnlyMode && (
              <span className="font-display font-semibold text-white truncate">
                #{telemetry.seed}
              </span>
            )}
            <span className="text-cyan-300 shrink-0">{Math.round(telemetry.fps)}</span>
          </button>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar justify-end min-w-0">
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-mobile-render-style-btn"
              data-radial-group="render_style"
              title={`渲染与流体风格：${formatRenderStyleSummary({
                terrainRenderMode: config.terrainRenderMode,
                smoothMeshAlgorithm: resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm),
                blockyRenderAlgorithm: resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm),
                fluidRenderStyle: resolveFluidRenderStyle(config.fluidRenderStyle),
              })}（点击切换流体 / 右键长按展开圆环 / 工具箱抽屉可细调）`}
              aria-label="渲染与流体风格"
              onClick={() =>
                onUpdateConfig({
                  fluidRenderStyle: getNextFluidRenderStyle(
                    resolveFluidRenderStyle(config.fluidRenderStyle),
                  ),
                })
              }
              className="w-7 h-7 rounded-sm border border-cyan-500/50 bg-[#0d1424] text-cyan-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-radial-group="overlay"
              title={`物理场着色：${OVERLAY_LABEL[config.terrainOverlay]} [T · 长按/右键展开圆环]`}
              aria-label="切换物理着色场"
              onClick={() =>
                onUpdateConfig({ terrainOverlay: NEXT_OVERLAY[config.terrainOverlay] })
              }
              className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                config.terrainOverlay !== 'material'
                  ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                  : 'border-slate-700/80 bg-[#0d1424] text-slate-300'
              }`}
            >
              <Thermometer className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="三维经纬网开关"
              aria-label="经纬网"
              onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
              className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                config.showCoordGrid
                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                  : 'border-slate-700/80 bg-[#0d1424] text-slate-300'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-mobile-orbit-unlock-btn"
              aria-pressed={Boolean(config.orbitCameraUnlocked)}
              title={config.orbitCameraUnlocked ? '极点已解锁 (360°环绕) [O]' : '环绕极点解锁 [O]'}
              aria-label="环绕极点解锁"
              onClick={() => onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked })}
              className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                config.orbitCameraUnlocked
                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                  : 'border-slate-700/80 bg-[#0d1424] text-slate-300'
              }`}
            >
              {config.orbitCameraUnlocked ? (
                <Unlock className="w-3.5 h-3.5" />
              ) : (
                <Lock className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-mobile-gyro-btn"
              aria-pressed={config.showGyroscopeHud ?? true}
              title="陀螺仪姿态仪 [F7]"
              aria-label="陀螺仪姿态仪"
              onClick={() => onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) })}
              className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                (config.showGyroscopeHud ?? true)
                  ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                  : 'border-slate-700/80 bg-[#0d1424] text-slate-400'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            {onLevelHorizon && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-mobile-level-btn"
                title="平视归正地平线 [\]"
                aria-label="平视归正"
                onClick={onLevelHorizon}
                className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-emerald-300 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              title="全景地质地图 [N]"
              aria-label="全景地图"
              onClick={onToggleMaps}
              className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-cyan-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="亲子陪娃探索舱 [F6]"
              aria-label="亲子陪娃探索舱"
              onClick={() => onSelectRightTab('companion')}
              className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                kidSafeGuard
                  ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                  : 'border-slate-700/80 bg-[#0d1424] text-rose-300'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="导演影棚模式 [F9]"
              aria-label="导演模式"
              onClick={onToggleDirector}
              className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-rose-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Clapperboard className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="纯净截屏 [F10]"
              aria-label="截屏"
              onClick={onQuickScreenshot}
              className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Aperture className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-radial-group="camera"
              title={`视角: ${CAMERA_LABEL[config.cameraMode]} [Tab · 长按/右键展开圆环]`}
              aria-label="切换视角"
              onClick={() =>
                onUpdateConfig({ cameraMode: NEXT_CAMERA_MODE[config.cameraMode] })
              }
              className={`h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-[10px] text-slate-200 flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
              }`}
            >
              <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              {!iconOnlyMode && <span>{CAMERA_LABEL[config.cameraMode]}</span>}
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={!telemetry.canUndo}
              title="撤销"
              aria-label="撤销"
              onClick={onUndo}
              className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-slate-200 disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              disabled={!telemetry.canRedo}
              title="重做"
              aria-label="重做"
              onClick={onRedo}
              className="w-7 h-7 rounded-sm border border-slate-700/80 bg-[#0d1424] text-slate-200 disabled:opacity-35 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            {onOpenShare && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-mobile-share-btn"
                title="智能分享链接 / 复制 PWA 链接"
                aria-label="智能分享链接"
                onClick={onOpenShare}
                className="w-7 h-7 rounded-sm border border-sky-500/60 bg-sky-950/55 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onToggleFullscreen && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-mobile-fullscreen-btn"
                title={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏沉浸视口'}
                aria-label={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}
                onClick={onToggleFullscreen}
                className={`w-7 h-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                  fullscreenMode !== 'off'
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                    : 'border-slate-700/80 bg-[#0d1424] text-emerald-300'
                }`}
              >
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            )}
            {onToggleIconOnlyMode && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-mobile-icon-only-btn"
                aria-pressed={iconOnlyMode}
                title={iconOnlyMode ? '恢复文字标签 [F8]' : '无字仅图标模式 [F8]'}
                aria-label="无字仅图标模式"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleIconOnlyMode();
                }}
                className={`h-7 w-7 rounded-sm border flex items-center justify-center shrink-0 cursor-pointer ${
                  iconOnlyMode
                    ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                    : 'border-slate-700 bg-[#0d1424] text-slate-300'
                }`}
              >
                {iconOnlyMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-to-workstation-btn"
              title="切换至工程工作台 [F4]"
              aria-label="切换至工作台"
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeUiLayoutMode('workstation');
              }}
              className={`h-7 rounded-sm border border-sky-400/60 bg-sky-950/75 text-[10px] text-sky-200 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 shrink-0 ${
                iconOnlyMode ? 'w-7 px-0' : 'px-2'
              }`}
            >
              <Layers className="w-3 h-3 shrink-0" />
              {!iconOnlyMode && <span>工作台</span>}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-to-studio-pro-btn"
              title="切换至融合工坊"
              aria-label="切换至融合工坊"
              onClick={(e) => {
                e.currentTarget.blur();
                onChangeUiLayoutMode('studio_pro');
              }}
              className={`h-7 rounded-sm border border-amber-400/60 bg-amber-950/70 text-[10px] text-amber-200 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 shrink-0 ${
                iconOnlyMode ? 'w-7 px-0' : 'px-2'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3 shrink-0" />
              {!iconOnlyMode && <span>工坊</span>}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-mobile-system-btn"
              title="系统菜单"
              aria-label="系统菜单"
              onClick={() =>
                setMobilePodDrawer((prev) => (prev === 'system' ? null : 'system'))
              }
              className={`h-7 rounded-sm border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 ${
                iconOnlyMode ? 'w-7 px-0' : 'px-2'
              } ${
                mobilePodDrawer === 'system'
                  ? 'border-cyan-400 bg-cyan-950/80 text-white'
                  : 'border-slate-700 bg-[#0d1424] text-slate-200'
              }`}
            >
              <Menu className="w-3.5 h-3.5 text-cyan-400" />
              {!iconOnlyMode && <span>菜单</span>}
            </button>
          </div>
        </div>

        {/* Slim Mobile Spore Bottom Pod Launchers (h-11, high-density) */}
        <div
          data-testid="spore-mobile-bottom-bar"
          className="pointer-events-auto h-11 px-1.5 border-t border-cyan-500/30 bg-[#070b14]/92 backdrop-blur-md flex items-center justify-between gap-1"
        >
          <button
            type="button"
            tabIndex={-1}
            data-testid="spore-mobile-geo-btn"
            title={`地学坐标：${telemetry.playerCoord.compact}`}
            aria-label="地学仪表盘"
            onClick={() =>
              setMobilePodDrawer((prev) => (prev === 'geo' ? null : 'geo'))
            }
            className={`flex-1 min-w-0 h-8 px-2 rounded-lg border flex items-center gap-1.5 text-left cursor-pointer ${
              mobilePodDrawer === 'geo'
                ? 'border-cyan-400 bg-cyan-950/80 text-white'
                : 'border-cyan-500/40 bg-[#0b1120] text-cyan-200'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="text-[10px] font-mono-tabular truncate">
              {telemetry.playerCoord.compact}
            </span>
          </button>

          {(() => {
            const { enabled, total } = countEnabledSubsystems(config.simSubsystems);
            const partialPaused = !config.simPaused && enabled < total;
            return (
              <button
                type="button"
                tabIndex={-1}
                title={
                  config.simPaused
                    ? '恢复物理模拟'
                    : partialPaused
                      ? `独立模拟 ${enabled}/${total} 运行中 · 点击全局冻结`
                      : '冻结物理模拟'
                }
                aria-label={config.simPaused ? '恢复' : '冻结'}
                onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                className={`h-8 rounded-lg border text-[10px] flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
                  iconOnlyMode ? 'w-8 px-0' : 'px-2'
                } ${
                  config.simPaused
                    ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                    : partialPaused
                      ? 'border-cyan-400/80 bg-cyan-950/65 text-cyan-100'
                      : 'border-slate-700 bg-[#0b1120] text-slate-200'
                }`}
              >
                {config.simPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                {!iconOnlyMode && (
                  <span>{config.simPaused ? '恢复' : partialPaused ? `${enabled}/${total}` : '冻结'}</span>
                )}
              </button>
            );
          })()}

          <button
            type="button"
            tabIndex={-1}
            title="方块化/平滑地形 [V]"
            aria-label="方块化切换"
            onClick={() =>
              onUpdateConfig({
                terrainRenderMode:
                  config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
              })
            }
            className={`h-8 rounded-lg border text-[10px] flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              iconOnlyMode ? 'w-8 px-0' : 'px-2'
            } ${
              config.terrainRenderMode === 'blocky'
                ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                : 'border-slate-700 bg-[#0b1120] text-slate-300'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            {!iconOnlyMode && <span>方块</span>}
          </button>

          {onToggleWidgetRack && (
            <button
              type="button"
              tabIndex={-1}
              aria-pressed={widgetRackOpen}
              title={widgetRackOpen ? '收起移动操控微件栏 (12项)' : '展开移动操控微件栏 (12项)'}
              aria-label="移动操控微件栏"
              onClick={onToggleWidgetRack}
              className={`h-8 rounded-lg border flex items-center justify-center gap-1 shrink-0 cursor-pointer relative ${
                iconOnlyMode ? 'w-8 px-0' : 'px-2 text-[10px]'
              } ${
                widgetRackOpen
                  ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                  : 'border-slate-700 bg-[#0b1120] text-slate-300'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {iconOnlyMode ? (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-cyan-400" />
              ) : (
                <span>微件</span>
              )}
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="spore-mobile-toolbox-btn"
            data-radial-group="tools"
            title={`工具箱：${activeTool.name} (长按/右键展开圆环)`}
            aria-label="Spore 工具箱"
            onClick={() =>
              setMobilePodDrawer((prev) => (prev === 'toolbox' ? null : 'toolbox'))
            }
            className={`h-8 px-2 rounded-lg border flex items-center justify-between gap-1.5 cursor-pointer shrink-0 ${
              mobilePodDrawer === 'toolbox'
                ? 'border-amber-400 bg-amber-950/80 text-white'
                : 'border-amber-500/40 bg-[#0b1120] text-amber-100'
            }`}
          >
            <span
              className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
              style={{ color: activeTool.attributes.colorHex }}
            >
              <ToolIcon iconName={activeTool.iconName} className="w-3.5 h-3.5" />
            </span>
            {!iconOnlyMode && (
              <span className="text-[10.5px] font-medium truncate max-w-[64px]">
                {activeTool.name}
              </span>
            )}
            <Wrench className="w-3 h-3 text-amber-300 shrink-0" />
          </button>
        </div>

        {/* Mobile Drawer Backdrop for Geo / Toolbox / System */}
        {mobilePodDrawer && (
          <div
            className="pointer-events-auto fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex flex-col justify-end"
            onClick={() => setMobilePodDrawer(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[82dvh] rounded-t-2xl border-t border-cyan-500/40 bg-[#070b14] text-slate-200 shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 h-11 px-3 border-b border-slate-800 bg-[#0b1120] flex items-center justify-between">
                <span className="font-display text-sm font-semibold text-white">
                  {mobilePodDrawer === 'geo'
                    ? 'Spore 地学仪表盘 · 经纬网与机动'
                    : mobilePodDrawer === 'toolbox'
                      ? 'Spore 造物工具箱与科学舱'
                      : 'Spore 系统、视角与 PWA'}
                </span>
                <button
                  type="button"
                  onClick={() => setMobilePodDrawer(null)}
                  className="min-h-9 px-3 rounded-sm border border-slate-700 bg-[#080c15] text-xs text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>收起</span>
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
                {mobilePodDrawer === 'geo' && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <select
                        value={config.coordSystem}
                        onChange={(e) =>
                          onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                        }
                        className="flex-1 bg-[#0b1120] border border-slate-700 rounded-sm px-2 min-h-9 text-xs font-mono-tabular text-cyan-200"
                      >
                        {COORD_SYSTEM_SPECS.map((spec) => (
                          <option key={spec.id} value={spec.id}>
                            {spec.code} · {spec.shortName}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const next = !config.showCoordGrid;
                          onUpdateConfig({ showCoordGrid: next });
                          if (next) setShowMinimapGraticule(true);
                        }}
                        className={`min-h-9 px-2.5 rounded-sm border text-xs cursor-pointer ${
                          config.showCoordGrid
                            ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                            : 'border-slate-700 bg-[#0c1322] text-slate-300'
                        }`}
                      >
                        3D网格
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (!showMinimapGraticule) setShowMinimapGraticule(true);
                          else if (gridStepDeg === 30) setGridStepDeg(15);
                          else if (gridStepDeg === 15) setGridStepDeg(45);
                          else setShowMinimapGraticule(false);
                        }}
                        className="min-h-9 px-2.5 rounded-sm border border-sky-400/60 bg-sky-950/60 text-xs font-mono-tabular text-sky-200 cursor-pointer"
                      >
                        {showMinimapGraticule ? `${gridStepDeg}°` : '无格'}
                      </button>
                    </div>

                    <div className="flex justify-center">
                      <SporeGeospatialMinimap
                        engine={engine}
                        telemetry={telemetry}
                        config={config}
                        benchmarks={benchmarks}
                        projection={minimapProj}
                        gridStepDeg={gridStepDeg}
                        showGraticule={showMinimapGraticule}
                        onChangeProjection={setMinimapProj}
                        onTeleport={(latDeg, lonDeg) => {
                          engine?.teleportToLatLon(latDeg, lonDeg);
                          setMobilePodDrawer(null);
                        }}
                      />
                    </div>

                    <div className="rounded-lg border border-slate-800 bg-[#090f1c] p-2.5 space-y-1 text-xs font-mono-tabular">
                      <div className="flex justify-between">
                        <span className="text-slate-400">玩家坐标</span>
                        <span className="text-cyan-200">{telemetry.playerCoord.compact}</span>
                      </div>
                      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-slate-800/80 text-[11px]">
                        <div>海拔 {telemetry.altitude.toFixed(2)}m</div>
                        <div className="text-emerald-300">速度 {formatSpeedMetric(telemetry.playerSpeedMs)}</div>
                        <div className="text-amber-300">俯仰 {telemetry.playerPitchDeg.toFixed(0)}°</div>
                      </div>
                    </div>

                    <div data-radial-group="locomotion" className="grid grid-cols-3 gap-1.5">
                      {LOCOMOTION_MODES.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onChangeLocomotionMode(m.id)}
                          className={`min-h-11 rounded-md border text-xs flex items-center justify-center gap-1 cursor-pointer ${
                            telemetry.locomotionMode === m.id
                              ? 'border-cyan-400 bg-cyan-950/85 text-white'
                              : 'border-slate-700 bg-[#0b1120] text-slate-300'
                          }`}
                        >
                          {LOCO_ICON[m.id]}
                          <span>{m.shortLabel}</span>
                        </button>
                      ))}
                    </div>

                    {isOrtho ? (
                      <div className="grid grid-cols-6 gap-1">
                        {(
                          [
                            { label: '-X', vec: [-1, 0, 0] },
                            { label: '+X', vec: [1, 0, 0] },
                            { label: '-Y', vec: [0, -1, 0] },
                            { label: '+Y', vec: [0, 1, 0] },
                            { label: '-Z', vec: [0, 0, -1] },
                            { label: '+Z', vec: [0, 0, 1] },
                          ] as const
                        ).map((btn) => (
                          <button
                            key={btn.label}
                            type="button"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              pulseOrtho(btn.vec[0], btn.vec[1], btn.vec[2]);
                            }}
                            onPointerUp={() => pulseOrtho(0, 0, 0)}
                            onPointerLeave={() => pulseOrtho(0, 0, 0)}
                            className="min-h-10 rounded-xs border border-amber-400/50 bg-[#0d1424] text-xs font-mono-tabular text-amber-200 cursor-pointer"
                          >
                            {btn.label}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400">角色大小</span>
                          <span className="text-cyan-300 font-mono-tabular">
                            {formatPlayerScaleLabel(config.playerScale)}×
                          </span>
                        </div>
                        <NumericCadInput
                          value={config.playerScale}
                          minValid={MIN_PLAYER_SCALE}
                          maxValid={MAX_PLAYER_SCALE}
                          unit="×"
                          ariaLabel="角色比例"
                          sliderScale="log"
                          sliderMin={1e-7}
                          sliderMax={1e6}
                          className="w-full"
                          onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                        />
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onToggleMaps();
                        }}
                        className="min-h-11 rounded-md border border-slate-700 bg-[#0c1322] text-xs text-cyan-200 cursor-pointer"
                      >
                        全景地图/剖面 [N]
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('survey');
                        }}
                        className="min-h-11 rounded-md border border-slate-700 bg-[#0c1322] text-xs text-teal-200 cursor-pointer"
                      >
                        地质测绘 ({benchmarks.length})
                      </button>
                    </div>
                  </div>
                )}

                {mobilePodDrawer === 'toolbox' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-4 sm:grid-cols-7 gap-1">
                      {TOOLBOX_TABS.map((tab) => {
                        if (tab.id === 'custom' && customCount === 0) return null;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            title={tab.label}
                            aria-label={tab.label}
                            onClick={() => setToolFilter(tab.id)}
                            className={`min-h-9 px-1.5 rounded-md border text-xs flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                              toolFilter === tab.id
                                ? 'border-amber-400 bg-amber-950/65 text-amber-100'
                                : 'border-slate-800 bg-[#0d1322] text-slate-400'
                            }`}
                          >
                            {tab.icon}
                            {!iconOnlyMode && <span className="truncate">{tab.label}</span>}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      data-radial-group="tools"
                      className={`grid gap-1.5 ${
                        iconOnlyMode
                          ? 'grid-cols-5 sm:grid-cols-8'
                          : 'grid-cols-3 sm:grid-cols-5'
                      }`}
                    >
                      {filteredTools.map((tool) => (
                        <button
                          key={tool.id}
                          type="button"
                          title={`${tool.name} · ${tool.desc}`}
                          aria-label={tool.name}
                          onClick={() => {
                            onSelectTool(tool);
                            setMobilePodDrawer(null);
                          }}
                          className={`min-h-11 p-2 rounded-md border flex items-center cursor-pointer ${
                            iconOnlyMode ? 'justify-center' : 'gap-1.5 text-left'
                          } ${
                            config.tool === tool.id
                              ? 'border-amber-400 bg-amber-950/70 text-white'
                              : 'border-slate-800 bg-[#0d1424] text-slate-300'
                          }`}
                        >
                          <span style={{ color: tool.attributes.colorHex }}>
                            <ToolIcon iconName={tool.iconName} className="w-4 h-4" />
                          </span>
                          {!iconOnlyMode && (
                            <span className="text-[11px] truncate">{tool.name}</span>
                          )}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-7 gap-1 pt-1 border-t border-slate-800">
                      {EDITOR_MATERIALS.map((mat) => (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() => onUpdateConfig({ material: mat.id })}
                          className={`min-h-9 rounded-sm border flex items-center justify-center cursor-pointer ${
                            config.material === mat.id
                              ? 'border-emerald-400 bg-slate-800'
                              : 'border-slate-800 bg-[#0b1120]'
                          }`}
                          title={mat.label}
                          aria-label={mat.label}
                        >
                          <span
                            data-btn-swatch="true"
                            className="w-4 h-4 rounded-xs"
                            style={{ backgroundColor: mat.swatch }}
                          />
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="text-slate-400 block">笔刷半径</span>
                        <SmartRangeSlider
                          value={config.brushRadius}
                          min={Math.max(1e-7, Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)))}
                          max={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                          scale="log"
                          title="笔刷半径 (m)"
                          unit="m"
                          accentColor="#f59e0b"
                          className="w-full"
                          onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="text-slate-400 block">笔刷强度</span>
                        <SmartRangeSlider
                          value={config.brushStrength}
                          min={0.1}
                          max={6}
                          step={0.05}
                          title="笔刷强度"
                          accentColor="#38bdf8"
                          className="w-full"
                          onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                        />
                      </label>
                    </div>

                    <div className="rounded-md border border-slate-800 bg-[#0b1120] p-2">
                      <RenderStyleControls
                        config={config}
                        onUpdateConfig={onUpdateConfig}
                        compact
                        testIdPrefix="spore-mob-render"
                      />
                    </div>

                    <div className="grid grid-cols-3 gap-1.5 pt-2 border-t border-slate-800 text-xs">
                      <button
                        type="button"
                        data-radial-group="render_style"
                        onClick={() =>
                          onUpdateConfig({
                            terrainRenderMode:
                              config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                          })
                        }
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0d1424] cursor-pointer"
                      >
                        {config.terrainRenderMode === 'blocky' ? '切换平滑' : '方块化 [V]'}
                      </button>
                      <button
                        type="button"
                        data-radial-group="overlay"
                        onClick={() =>
                          onUpdateConfig({ terrainOverlay: NEXT_OVERLAY[config.terrainOverlay] })
                        }
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0d1424] cursor-pointer"
                      >
                        着色: {OVERLAY_LABEL[config.terrainOverlay]}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('studio');
                        }}
                        className="min-h-10 rounded-md border border-sky-500/60 bg-sky-950/60 text-sky-200 cursor-pointer"
                      >
                        工具工坊
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('atmos');
                        }}
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0d1424] cursor-pointer"
                      >
                        大气 [C]
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('metabolism');
                        }}
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0d1424] cursor-pointer"
                      >
                        代谢 [J]
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('observatory');
                        }}
                        className="min-h-10 rounded-md border border-cyan-500/60 bg-cyan-950/55 text-cyan-100 cursor-pointer"
                      >
                        演化台
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('system');
                        }}
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0d1424] cursor-pointer"
                      >
                        设置 [F2]
                      </button>
                    </div>
                  </div>
                )}

                {mobilePodDrawer === 'system' && (
                  <div className="space-y-3 text-xs">
                    <div
                      className={`grid gap-2 ${
                        iconOnlyMode
                          ? 'grid-cols-4 sm:grid-cols-6'
                          : 'grid-cols-2 sm:grid-cols-4'
                      }`}
                    >
                      <button
                        type="button"
                        data-radial-group="camera"
                        onClick={() =>
                          onUpdateConfig({ cameraMode: NEXT_CAMERA_MODE[config.cameraMode] })
                        }
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Camera className="w-4 h-4 text-sky-400" />
                        <span>视角: {CAMERA_LABEL[config.cameraMode]}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('companion');
                        }}
                        className="min-h-11 px-3 rounded-md border border-amber-500/60 bg-amber-950/60 text-amber-100 flex items-center gap-2 cursor-pointer"
                      >
                        <HeartHandshake className="w-4 h-4 text-amber-400" />
                        <span>{kidSafeGuard ? '陪娃·安全锁' : '亲子陪娃 [F6]'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onSelectRightTab('debug');
                        }}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Terminal className="w-4 h-4 text-emerald-400" />
                        <span>性能与体素 [F3]</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onToggleDirector();
                        }}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Clapperboard className="w-4 h-4 text-rose-400" />
                        <span>导演录制 [F9]</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onOpenSeedModal();
                        }}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Sliders className="w-4 h-4 text-emerald-400" />
                        <span>种子与存档 [B]</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onQuickScreenshot()}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Aperture className="w-4 h-4 text-sky-400" />
                        <span>截屏 [F10]</span>
                      </button>
                      <button
                        type="button"
                        onClick={onUndo}
                        disabled={!telemetry.canUndo}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer disabled:opacity-40"
                      >
                        <Undo2 className="w-4 h-4" />
                        <span>撤销 ({telemetry.undoCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={onRedo}
                        disabled={!telemetry.canRedo}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer disabled:opacity-40"
                      >
                        <Redo2 className="w-4 h-4" />
                        <span>重做 ({telemetry.redoCount})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateConfig({ showGravityVectors: !config.showGravityVectors })
                        }
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Magnet className="w-4 h-4 text-sky-300" />
                        <span>引力场 [G]</span>
                      </button>
                      <button
                        type="button"
                        onClick={onToggleTouch}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Hand className="w-4 h-4 text-cyan-300" />
                        <span>触屏: {touchEnabled ? '开' : '关'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateConfig({ muted: !config.muted })}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        {config.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                        <span>{config.muted ? '已静音' : '声音开'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setMobilePodDrawer(null);
                          onPause();
                        }}
                        className="min-h-11 px-3 rounded-md border border-slate-700 bg-[#0c1322] flex items-center gap-2 cursor-pointer"
                      >
                        <Pause className="w-4 h-4" />
                        <span>暂停菜单 [P]</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {onOpenShare && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobilePodDrawer(null);
                            onOpenShare();
                          }}
                          className="min-h-10 rounded-md border border-sky-500/60 bg-sky-950/50 text-sky-100 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Share2 className="w-4 h-4 text-sky-300" />
                          <span>智能分享</span>
                        </button>
                      )}
                      {onToggleFullscreen && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobilePodDrawer(null);
                            onToggleFullscreen();
                          }}
                          className={`min-h-10 rounded-md border flex items-center justify-center gap-1.5 cursor-pointer ${
                            fullscreenMode !== 'off'
                              ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                              : 'border-slate-700 bg-[#0c1322] text-emerald-200'
                          }`}
                        >
                          {fullscreenMode !== 'off' ? (
                            <Minimize2 className="w-4 h-4 text-emerald-300" />
                          ) : (
                            <Maximize2 className="w-4 h-4 text-emerald-300" />
                          )}
                          <span>{fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}</span>
                        </button>
                      )}
                      {onOpenBrowserSettings && (
                        <button
                          type="button"
                          onClick={() => {
                            setMobilePodDrawer(null);
                            onOpenBrowserSettings();
                          }}
                          className="min-h-10 rounded-md border border-cyan-500/50 bg-cyan-950/40 text-cyan-100 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <ShieldCheck className="w-4 h-4 text-cyan-300" />
                          <span>浏览器适配</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={onClearWater}
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0c1322] text-cyan-200 cursor-pointer"
                      >
                        排空水体
                      </button>
                      <button
                        type="button"
                        onClick={onResetPlanet}
                        className="min-h-10 rounded-md border border-slate-700 bg-[#0c1322] text-amber-200 cursor-pointer"
                      >
                        随机重置星球
                      </button>
                    </div>

                    <div className="rounded-md border border-slate-800 bg-[#0b1120] p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2 items-center">
                      <AppUpdateControl iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                      <PWAInstallButton iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Mobile Floating Inspector Drawer when any rightTab is active */}
        {rightTab && inspectorContent && (
          <div
            className="pointer-events-auto fixed inset-0 z-45 bg-black/55 backdrop-blur-[2px] flex flex-col justify-end"
            onClick={() => onCloseRightTab?.()}
          >
            <div
              data-testid="spore-floating-inspector"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-h-[84dvh] rounded-t-2xl border-t border-cyan-500/40 bg-[#080c15] shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="shrink-0 h-10 px-3 border-b border-slate-800 bg-[#0b1120] flex items-center justify-between">
                <span className="text-xs font-semibold text-white">科学模块检查器</span>
                <button
                  type="button"
                  onClick={() => onCloseRightTab?.()}
                  className="h-7 px-2.5 rounded-sm border border-slate-700 bg-[#080c15] text-xs text-slate-200 cursor-pointer"
                >
                  关闭
                </button>
              </div>
              <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
                {inspectorContent}
              </div>
              {legendNode && (
                <div className="shrink-0 max-h-40 overflow-y-auto border-t border-slate-800">
                  {legendNode}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid="spore-hud-overlay"
      className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between"
    >
      {/* Top-Left Spore Compact Planetary Card + Top-Right UI Layout Switch */}
      <div className="flex items-start justify-between p-2.5 gap-2">
        <div
          data-testid="spore-top-capsule"
          className={`pointer-events-auto rounded-xl border border-cyan-500/35 bg-[#070b14]/86 backdrop-blur-md shadow-xl text-slate-200 overflow-hidden transition-all ${
            renderStyleOpen ? 'w-[356px] max-w-[92vw]' : 'max-w-[340px]'
          }`}
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0b1120]/85">
            <div className="flex items-center gap-1.5 min-w-0">
              <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-display text-[11.5px] font-semibold text-white truncate">
                Metabolism · #{telemetry.seed}
              </span>
              <span className="text-[10px] font-mono-tabular text-cyan-300 shrink-0">
                {Math.round(telemetry.fps)} FPS
              </span>
            </div>
            <div className="flex items-center gap-0 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-to-workstation-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onChangeUiLayoutMode('workstation');
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
                title="切换回精密工程工作台布局 (F4)"
                aria-label="切换至工作台"
                className={`h-5 rounded-sm border border-sky-400/60 bg-sky-950/75 hover:bg-sky-900/80 text-[10px] text-sky-200 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                }`}
              >
                <SlidersHorizontal className="w-2.5 h-2.5 shrink-0" />
                {!iconOnlyMode && <span>工作台</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-to-studio-pro-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onChangeUiLayoutMode('studio_pro');
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'cosmos_scale']))}
                title="切换至融合工坊（顶部菜单+办公Ribbon+多学科布局+快速操作）"
                aria-label="切换至融合工坊"
                className={`h-5 rounded-sm border border-amber-400/60 bg-amber-950/65 hover:bg-amber-900/75 text-[10px] text-amber-100 cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                  iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                }`}
              >
                <Layers className="w-2.5 h-2.5 shrink-0" />
                {!iconOnlyMode && <span>融合工坊</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setTopCollapsed((v) => !v)}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
                aria-label={topCollapsed ? '展开星球摘要' : '折叠星球摘要'}
                className="w-5 h-5 rounded-sm border border-slate-700/80 bg-[#080c15] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                {topCollapsed ? (
                  <ChevronDown className="w-3 h-3" />
                ) : (
                  <ChevronUp className="w-3 h-3" />
                )}
              </button>
            </div>
          </div>

          {!topCollapsed && (
            <div className="px-2.5 py-1.5 space-y-1 text-[10.5px] max-h-[calc(100vh-270px)] overflow-y-auto">
              <div className="flex items-center justify-between gap-2 font-mono-tabular">
                <span className="text-slate-400">
                  {iconOnlyMode ? '' : '半径 '}
                  {telemetry.planetRadius.toFixed(1)}m · {telemetry.backend}
                </span>
                <span
                  className="font-semibold"
                  style={{ color: activeLocoMeta.accentHex }}
                >
                  {activeLocoMeta.shortLabel} [{activeLocoMeta.keyHint}]
                </span>
              </div>
              {telemetry.lifecycle && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-lifecycle-badge"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('observatory');
                  }}
                  title="打开星球系统演化观测台（全生命周期/板块热柱/恒星宜居带）"
                  className={`w-full px-1.5 py-0.5 rounded-xs border text-[9.5px] font-mono-tabular flex items-center justify-between gap-1 cursor-pointer transition-colors ${
                    rightTab === 'observatory'
                      ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                      : 'border-slate-700/90 bg-[#0a101d] text-slate-200 hover:border-cyan-400/70'
                  }`}
                >
                  <span className="truncate">
                    {telemetry.lifecycle.ageGa.toFixed(2)}Ga · {getEpochDescriptor(telemetry.lifecycle.epoch).shortLabel} · {PLANETARY_FATE_META[telemetry.lifecycle.fate].glyph}
                  </span>
                  <span className="text-amber-300 shrink-0">
                    {HZ_STATUS_META[telemetry.lifecycle.hzStatus].glyph} {telemetry.lifecycle.surfaceMeanTempC.toFixed(0)}°C · 潮汐{telemetry.lifecycle.tidalHeatTw.toFixed(0)}TW
                  </span>
                </button>
              )}
              {!iconOnlyMode && (
                <p className="text-[9.5px] text-slate-400 leading-snug">
                  {activeLocoMeta.controlsHint}
                </p>
              )}
              <div className="flex flex-wrap items-center gap-0 pt-0.5">
                <button
                  type="button"
                  tabIndex={-1}
                  data-radial-group="camera"
                  title={`摄像机模式：${CAMERA_LABEL[config.cameraMode]} [Tab · 右键/长按展开圆环]`}
                  aria-label="切换摄像机模式"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      cameraMode: NEXT_CAMERA_MODE[config.cameraMode],
                    });
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera']))}
                  className={`h-5 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-cyan-400 text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-2'
                  }`}
                >
                  <Camera className="w-2.5 h-2.5 text-sky-400" />
                  {!iconOnlyMode && <span>{CAMERA_LABEL[config.cameraMode]} [Tab]</span>}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-orbit-unlock-btn"
                  aria-pressed={Boolean(config.orbitCameraUnlocked)}
                  data-active={config.orbitCameraUnlocked || undefined}
                  title={config.orbitCameraUnlocked ? '极点已解锁 (360°环绕) [O]' : '环绕极点解锁 [O]'}
                  aria-label="环绕极点解锁"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked });
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'cosmos_scale']))}
                  className={`h-5 rounded-sm border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                  } ${
                    config.orbitCameraUnlocked
                      ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100'
                      : 'border-slate-700 bg-[#0c1322] text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  {config.orbitCameraUnlocked ? (
                    <Unlock className="w-2.5 h-2.5 text-cyan-300" />
                  ) : (
                    <Lock className="w-2.5 h-2.5 text-slate-400" />
                  )}
                  {!iconOnlyMode && <span>{config.orbitCameraUnlocked ? '极点已解锁' : '环绕解锁'}</span>}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-gyro-toggle-btn"
                  aria-pressed={config.showGyroscopeHud ?? true}
                  data-active={(config.showGyroscopeHud ?? true) || undefined}
                  title="显示/隐藏陀螺仪姿态仪 [F7]"
                  aria-label="陀螺仪姿态仪"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) });
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'camera']))}
                  className={`h-5 rounded-sm border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                  } ${
                    (config.showGyroscopeHud ?? true)
                      ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                      : 'border-slate-700 bg-[#0c1322] text-slate-400 hover:border-emerald-400'
                  }`}
                >
                  <Compass className="w-2.5 h-2.5" />
                  {!iconOnlyMode && <span>陀螺仪</span>}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-render-style-btn"
                  data-radial-group="render_style"
                  aria-expanded={renderStyleOpen}
                  data-active={renderStyleOpen || undefined}
                  title="切换地形网格算法与流体渲染风格 (右键/长按展开圆环)"
                  aria-label="渲染风格"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setRenderStyleOpen((v) => !v);
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'material']))}
                  className={`h-5 rounded-sm border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                  } ${
                    renderStyleOpen
                      ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100'
                      : 'border-cyan-500/45 bg-[#0c1322] text-cyan-200 hover:border-cyan-400'
                  }`}
                >
                  <Layers className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
                  {!iconOnlyMode && (
                    <span className="truncate max-w-[125px]">
                      {formatRenderStyleSummary({
                        terrainRenderMode: config.terrainRenderMode,
                        smoothMeshAlgorithm: resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm),
                        blockyRenderAlgorithm: resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm),
                        fluidRenderStyle: resolveFluidRenderStyle(config.fluidRenderStyle),
                      })}
                    </span>
                  )}
                </button>
                {onLevelHorizon && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="spore-level-horizon-btn"
                    title="平视归正地平线 [\]"
                    aria-label="平视归正"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onLevelHorizon();
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera']))}
                    className={`h-5 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-emerald-400 text-[10px] text-emerald-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                    }`}
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    {!iconOnlyMode && <span>平视</span>}
                  </button>
                )}
                {onTogglePointerLock && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="spore-pointer-lock-btn"
                    aria-pressed={telemetry.pointerLocked}
                    data-active={telemetry.pointerLocked || undefined}
                    title="锁定准星视角 (Esc 解锁)"
                    aria-label="锁准星视角"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePointerLock();
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['pointer', 'camera']))}
                    className={`h-5 rounded-sm border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                    } ${
                      telemetry.pointerLocked
                        ? 'border-amber-400 bg-amber-950/80 text-amber-100'
                        : 'border-slate-700 bg-[#0c1322] text-slate-300 hover:border-amber-400'
                    }`}
                  >
                    <Crosshair className="w-2.5 h-2.5" />
                    {!iconOnlyMode && <span>{telemetry.pointerLocked ? '已锁视角' : '锁视角'}</span>}
                  </button>
                )}
                <button
                  type="button"
                  tabIndex={-1}
                  title="种子与存档 [B]"
                  aria-label="种子与存档"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenSeedModal();
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'cosmos_scale']))}
                  className={`h-5 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-emerald-400 text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-2'
                  }`}
                >
                  <Sliders className="w-2.5 h-2.5 text-emerald-400" />
                  {!iconOnlyMode && <span>种子 [B]</span>}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  title="暂停菜单 [P]"
                  aria-label="暂停菜单"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPause();
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'sim']))}
                  className={`h-5 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-slate-500 text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer ml-auto ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-2'
                  }`}
                >
                  <Pause className="w-2.5 h-2.5" />
                  {!iconOnlyMode && <span>暂停 [P]</span>}
                </button>
              </div>
              {renderStyleOpen && (
                <div
                  data-testid="spore-render-style-menu"
                  className="pt-1.5 border-t border-slate-800/80"
                >
                  <RenderStyleControls
                    config={config}
                    onUpdateConfig={onUpdateConfig}
                    compact
                    testIdPrefix="spore-render"
                  />
                </div>
              )}
              {config.cameraMode === 'compoundEye' && (
                <div
                  data-testid="spore-compound-eye-panel"
                  className="pt-1.5 border-t border-slate-800/80"
                >
                  <CompoundEyeControls
                    compact
                    value={config.compoundEye}
                    telemetry={telemetry}
                    onChange={(compoundEye) => onUpdateConfig({ compoundEye })}
                  />
                </div>
              )}
            </div>
          )}
        </div>

        {/* Top-Right PWA Version/Update Strip + Companion Entry + Optional Floating Inspector Drawer */}
        <div className="flex flex-col items-end gap-2 ml-auto">
          <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-[#070b14]/86 backdrop-blur-md p-0.5 shadow-lg flex flex-wrap items-center gap-0">
            {onToggleIconOnlyMode && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-icon-only-btn"
                aria-pressed={iconOnlyMode}
                data-active={iconOnlyMode || undefined}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleIconOnlyMode();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
                title={iconOnlyMode ? '关闭无字仅图标模式 [F8]' : '开启无字仅图标模式 [F8]'}
                aria-label="无字仅图标模式"
                className={`h-7 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  iconOnlyMode
                    ? 'w-7 px-0 border-cyan-400 bg-cyan-950/75 text-cyan-200'
                    : 'px-2 border-slate-700 bg-[#0d1424] text-slate-300 hover:border-cyan-400'
                }`}
              >
                {iconOnlyMode ? (
                  <Eye className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                ) : (
                  <EyeOff className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                )}
                {!iconOnlyMode && <span>无字 [F8]</span>}
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-companion-btn"
              data-active={rightTab === 'companion' || kidSafeGuard || undefined}
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectRightTab('companion');
              }}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['companion', 'system']))}
              title="打开亲子陪娃探索舱（护眼锁、绘本朗读、经纬寻宝、问答、勋章）[F6]"
              aria-label="亲子陪娃探索舱"
              className={`h-7 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                iconOnlyMode ? 'w-7 px-0' : 'px-2'
              } ${
                rightTab === 'companion'
                  ? 'border-amber-400 bg-amber-950/75 text-amber-100'
                  : kidSafeGuard
                    ? 'border-emerald-500/70 bg-emerald-950/55 text-emerald-200 hover:border-emerald-400'
                    : 'border-slate-700 bg-[#0d1424] text-amber-200 hover:border-amber-400'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              {!iconOnlyMode && <span>{kidSafeGuard ? '陪娃·守' : '陪娃 [F6]'}</span>}
            </button>
            {onOpenShare && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-share-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenShare();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'cosmos_scale']))}
                title="智能软件分享 / 复制种子或安装链接"
                aria-label="智能分享"
                className={`h-7 rounded-xs border border-sky-500/65 bg-sky-950/55 hover:bg-sky-900/65 text-[10.5px] text-sky-100 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  iconOnlyMode ? 'w-7 px-0' : 'px-2'
                }`}
              >
                <Share2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                {!iconOnlyMode && <span>分享</span>}
              </button>
            )}
            {onToggleFullscreen && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-fullscreen-btn"
                data-active={fullscreenMode !== 'off' || undefined}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFullscreen();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'system']))}
                title={
                  fullscreenMode !== 'off'
                    ? `退出全屏 (${fullscreenMode === 'software' ? '软件强制' : '原生'})`
                    : '强制全屏视口'
                }
                aria-label={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}
                className={`h-7 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  iconOnlyMode ? 'w-7 px-0' : 'px-2'
                } ${
                  fullscreenMode !== 'off'
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100'
                    : 'border-slate-700 bg-[#0d1424] text-emerald-200 hover:border-emerald-400'
                }`}
              >
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                )}
                {!iconOnlyMode && <span>{fullscreenMode !== 'off' ? '退全屏' : '全屏'}</span>}
              </button>
            )}
            <AppUpdateControl compact iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
            <PWAInstallButton compact iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
          </div>

          {rightTab && inspectorContent && (
            <div
              data-testid="spore-floating-inspector"
              className="pointer-events-auto w-[388px] max-w-[92vw] max-h-[calc(100vh-260px)] rounded-xl border border-cyan-500/40 bg-[#080c15]/95 backdrop-blur-md shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
                {inspectorContent}
              </div>
              {legendNode && (
                <div className="shrink-0 max-h-[195px] overflow-y-auto">
                  {legendNode}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Corner Pods + Slim Center Spore Telemetry Ribbon */}
      <div className="w-full px-2 pb-2 flex flex-col lg:flex-row lg:items-end justify-between gap-2">
        {/* BOTTOM-LEFT: Spore Geospatial Minimap + Explorer & Locomotion Bay */}
        <div
          data-testid="spore-geospatial-pod"
          className="pointer-events-auto rounded-2xl border border-cyan-500/45 bg-[#070b14]/90 backdrop-blur-md shadow-[0_10px_32px_rgba(0,0,0,0.65)] p-2 flex flex-col sm:flex-row items-stretch gap-2.5 max-w-full"
        >
          {/* Left Column: Geospatial Header + Oval Minimap + Grid Controls */}
          <div className="flex flex-col gap-1.5">
            {/* Spore-style top planet/CRS collar strip */}
            <div className="flex items-center justify-between gap-1.5 px-1">
              <div className="flex items-center gap-1 min-w-0">
                <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                <select
                  data-testid="spore-crs-select"
                  value={config.coordSystem}
                  onChange={(e) =>
                    onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                  }
                  className="bg-[#0b1120] border border-slate-700/80 rounded-sm px-1.5 h-5 text-[10px] font-mono-tabular text-cyan-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
                  title="切换地理/天文空间坐标系"
                >
                  {COORD_SYSTEM_SPECS.map((spec) => (
                    <option key={spec.id} value={spec.id}>
                      {spec.code} · {spec.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-0 shrink-0">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-3d-grid-btn"
                  data-active={config.showCoordGrid || undefined}
                  aria-label="3D经纬网格"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    const next = !config.showCoordGrid;
                    onUpdateConfig({ showCoordGrid: next });
                    if (next) setShowMinimapGraticule(true);
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'render']))}
                  title="同步开启/关闭 3D 星球经纬坐标网格与极轴"
                  className={`h-5 rounded-sm border text-[9.5px] flex items-center justify-center gap-0.5 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                  } ${
                    config.showCoordGrid
                      ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                      : 'border-slate-700 bg-[#0c1322] text-slate-300 hover:text-white'
                  }`}
                >
                  <Grid className="w-2.5 h-2.5" />
                  {!iconOnlyMode && <span>3D网格</span>}
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-map-grid-step-btn"
                  data-active={showMinimapGraticule || undefined}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    if (!showMinimapGraticule) {
                      setShowMinimapGraticule(true);
                    } else if (gridStepDeg === 30) {
                      setGridStepDeg(15);
                    } else if (gridStepDeg === 15) {
                      setGridStepDeg(45);
                    } else {
                      setShowMinimapGraticule(false);
                    }
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe']))}
                  title="切换小地图经纬网格密度 (30° → 15° → 45° → 关)"
                  className={`h-5 px-1.5 rounded-sm border text-[9.5px] font-mono-tabular cursor-pointer whitespace-nowrap ${
                    showMinimapGraticule
                      ? 'border-sky-400/75 bg-sky-950/75 text-sky-200'
                      : 'border-slate-700 bg-[#0c1322] text-slate-400'
                  }`}
                >
                  {showMinimapGraticule ? `${gridStepDeg}°` : '无格'}
                </button>
              </div>
            </div>

            <SporeGeospatialMinimap
              engine={engine}
              telemetry={telemetry}
              config={config}
              benchmarks={benchmarks}
              projection={minimapProj}
              gridStepDeg={gridStepDeg}
              showGraticule={showMinimapGraticule}
              onChangeProjection={setMinimapProj}
              onTeleport={(latDeg, lonDeg) => engine?.teleportToLatLon(latDeg, lonDeg)}
            />

            {/* Minimap Footer Geo Actions */}
            <div className="flex items-center justify-between gap-0 text-[9.5px]">
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-open-maps-btn"
                title="打开全景地图与剖面 [N]"
                aria-label="全景地图与剖面"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMaps();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
                className="flex-1 h-6 px-2 rounded-md border border-slate-700/90 bg-[#0c1322] hover:border-cyan-400 text-cyan-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-3 h-3" />
                {!iconOnlyMode && <span>全景地图/剖面 [N]</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-open-survey-btn"
                data-active={rightTab === 'survey' || undefined}
                title="地质测绘与多坐标系工作站 [U]"
                aria-label="地质测绘"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectRightTab('survey');
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'layout']))}
                className={`h-6 px-2 rounded-md border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  rightTab === 'survey'
                    ? 'border-teal-400 bg-teal-950/80 text-teal-200'
                    : 'border-slate-700/90 bg-[#0c1322] hover:border-teal-400 text-teal-200'
                }`}
              >
                <Compass className="w-3 h-3" />
                {!iconOnlyMode && (
                  <span>测绘{benchmarks.length > 0 ? `(${benchmarks.length})` : ''}</span>
                )}
                {iconOnlyMode && benchmarks.length > 0 && (
                  <span className="font-mono-tabular">{benchmarks.length}</span>
                )}
              </button>
            </div>
          </div>

          {/* Right Column: Coordinates Telemetry + 3-Mode Locomotion Switcher (Spore Captain Bay) */}
          <div className="w-[238px] max-w-full flex flex-col justify-between gap-1.5 border-t sm:border-t-0 sm:border-l border-slate-800/90 pt-1.5 sm:pt-0 sm:pl-2.5">
            {/* Live Geospatial Readouts */}
            <div className="rounded-lg border border-slate-800 bg-[#090f1c] px-2 py-1.5 space-y-1 text-[10px] font-mono-tabular">
              <div className="flex items-center justify-between gap-1">
                <span className="text-slate-400">玩家坐标</span>
                <span
                  data-testid="spore-player-coord-readout"
                  className="text-cyan-200 font-semibold truncate text-right"
                  title={telemetry.playerCoord.compact}
                >
                  {telemetry.playerCoord.compact}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1 text-[9.5px] border-t border-slate-800/75 pt-1">
                <div>
                  <span className="text-slate-500 block">海拔 ALT</span>
                  <span className="text-slate-200">
                    {telemetry.altitude >= 0 ? '+' : ''}
                    {telemetry.altitude.toFixed(2)}m
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">速度 SPD</span>
                  <span className="text-emerald-300">
                    {formatSpeedMetric(telemetry.playerSpeedMs)}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500 block">俯仰 PIT</span>
                  <span className="text-amber-300">
                    {telemetry.playerPitchDeg >= 0 ? '+' : ''}
                    {telemetry.playerPitchDeg.toFixed(0)}°
                  </span>
                </div>
              </div>
              {telemetry.hoveredAttitude && (
                <div className="flex items-center justify-between text-[9px] text-teal-300 border-t border-slate-800/75 pt-0.5">
                  <span>指向倾角 {telemetry.hoveredAttitude.slopeDeg.toFixed(1)}°</span>
                  <span className="truncate">{telemetry.hoveredAttitude.strikeLabel}</span>
                </div>
              )}
            </div>

            {/* 3-Mode Player Locomotion Switcher */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[9.5px]">
                <span className="text-slate-400 font-medium">机动模式切换 [H]</span>
                <span className="font-mono-tabular text-cyan-300">
                  {telemetry.jetpackActive
                    ? '推进中'
                    : isOrtho
                      ? 'XYZ正交锁定'
                      : isVector
                        ? '6DoF矢量悬停'
                        : telemetry.grounded
                          ? '地表着陆'
                          : '滞空'}
                </span>
              </div>
              <div data-radial-group="locomotion" className="grid grid-cols-3 gap-0">
                {LOCOMOTION_MODES.map((m) => {
                  const active = telemetry.locomotionMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`spore-loco-${m.id}`}
                      aria-pressed={active}
                      data-active={active || undefined}
                      title={m.desc}
                      aria-label={m.label}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeLocomotionMode(m.id);
                      }}
                      {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'camera']))}
                      className={`h-7 px-0 rounded-md border text-[9.5px] font-medium flex flex-col items-center justify-center leading-tight cursor-pointer transition-colors ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/85 text-white shadow-[0_0_10px_rgba(34,211,238,0.28)]'
                          : 'border-slate-700/80 bg-[#0b1120] text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-0.5 whitespace-nowrap">
                        {LOCO_ICON[m.id]}
                        {!iconOnlyMode && <span>{m.shortLabel}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Orthogonal XYZ Axis Thrusters OR Velocity Vector / Scale bar */}
              {isOrtho ? (
                <div
                  data-testid="spore-xyz-ortho-pad"
                  className="rounded-md border border-amber-500/45 bg-amber-950/20 px-1 py-1 space-y-1"
                >
                  <div className="flex items-center justify-between text-[9px] font-mono-tabular text-amber-200">
                    <span>世界正交矢量 (m/s)</span>
                    <span>
                      X:{telemetry.playerVelocity[0].toFixed(1)} Y:{telemetry.playerVelocity[1].toFixed(1)} Z:{telemetry.playerVelocity[2].toFixed(1)}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-0 text-[9.5px] font-mono-tabular">
                    {(
                      [
                        { label: '-X', vec: [-1, 0, 0] },
                        { label: '+X', vec: [1, 0, 0] },
                        { label: '-Y', vec: [0, -1, 0] },
                        { label: '+Y', vec: [0, 1, 0] },
                        { label: '-Z', vec: [0, 0, -1] },
                        { label: '+Z', vec: [0, 0, 1] },
                      ] as const
                    ).map((btn) => (
                      <button
                        key={btn.label}
                        type="button"
                        tabIndex={-1}
                        data-testid={`spore-ortho-btn-${btn.label}`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          pulseOrtho(btn.vec[0], btn.vec[1], btn.vec[2]);
                        }}
                        onPointerUp={() => pulseOrtho(0, 0, 0)}
                        onPointerLeave={() => pulseOrtho(0, 0, 0)}
                        {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'camera']))}
                        className="h-5 rounded-xs border border-amber-400/50 bg-[#0d1424] active:bg-amber-700/80 text-amber-200 hover:text-white cursor-pointer"
                      >
                        {btn.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="text-slate-400 whitespace-nowrap shrink-0">角色</span>
                  <NumericCadInput
                    value={config.playerScale}
                    minValid={MIN_PLAYER_SCALE}
                    maxValid={MAX_PLAYER_SCALE}
                    unit="×"
                    ariaLabel="角色比例"
                    testId="spore-player-scale-input"
                    sliderScale="log"
                    sliderMin={1e-7}
                    sliderMax={1e6}
                    presets={[
                      { label: '10⁻⁷', value: 1e-7 },
                      { label: '10⁻⁴', value: 1e-4 },
                      { label: '0.35', value: 0.35 },
                      { label: '1', value: 1 },
                      { label: '10³', value: 1000 },
                      { label: '10⁶', value: 1e6 },
                    ]}
                    className="flex-1 min-w-0"
                    onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                  />
                  <span className="font-mono-tabular text-[9.5px] text-cyan-300 shrink-0">
                    {formatPlayerScaleLabel(config.playerScale)}×
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* BOTTOM-CENTER: Slim Spore Connecting Strip (History / Sim / Environment) */}
        <div
          data-testid="spore-center-bar"
          className="pointer-events-auto hidden xl:flex items-center gap-0 rounded-xl border border-slate-700/85 bg-[#070b14]/88 backdrop-blur-md px-1.5 py-1 text-[10px] font-mono-tabular shadow-xl"
        >
          <button
            type="button"
            tabIndex={-1}
            disabled={!telemetry.canUndo}
            onClick={(e) => {
              e.currentTarget.blur();
              onUndo();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['history']))}
            title="撤销 (Ctrl+Z)"
            className={`h-6 px-1.5 rounded-sm border flex items-center gap-1 ${
              telemetry.canUndo
                ? 'border-slate-700 bg-[#0b1120] text-slate-200 hover:border-sky-400 cursor-pointer'
                : 'border-slate-800/60 bg-[#080c15] text-slate-600 cursor-not-allowed'
            }`}
          >
            <Undo2 className="w-3 h-3" />
            <span>{telemetry.undoCount}</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            disabled={!telemetry.canRedo}
            onClick={(e) => {
              e.currentTarget.blur();
              onRedo();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['history']))}
            title="重做 (Ctrl+Y)"
            className={`h-6 px-1.5 rounded-sm border flex items-center gap-1 ${
              telemetry.canRedo
                ? 'border-slate-700 bg-[#0b1120] text-slate-200 hover:border-emerald-400 cursor-pointer'
                : 'border-slate-800/60 bg-[#080c15] text-slate-600 cursor-not-allowed'
            }`}
          >
            <Redo2 className="w-3 h-3" />
          </button>

          <span className="text-slate-700 px-1">|</span>

          {(() => {
            const { enabled, total } = countEnabledSubsystems(config.simSubsystems);
            const partialPaused = !config.simPaused && enabled < total;
            return (
              <button
                type="button"
                tabIndex={-1}
                data-active={config.simPaused || partialPaused || undefined}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ simPaused: !config.simPaused });
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'play']))}
                title={`冻结/恢复物理模拟 [K] · 当前活跃 ${enabled}/${total} 项`}
                className={`h-6 px-2 rounded-sm border flex items-center gap-1 cursor-pointer ${
                  config.simPaused
                    ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                    : partialPaused
                      ? 'border-cyan-400/80 bg-cyan-950/70 text-cyan-100'
                      : 'border-slate-700 bg-[#0b1120] text-slate-200 hover:border-slate-500'
                }`}
              >
                {config.simPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
                <span>
                  {config.simPaused ? '已冻结' : partialPaused ? `局部 ${enabled}/${total}` : '运行中'}
                </span>
              </button>
            );
          })()}

          <span className="text-slate-300 px-1">
            T <span className="text-amber-300">{telemetry.localTempC.toFixed(1)}°C</span>
          </span>
          <span className="text-slate-300 px-1">
            P <span className="text-sky-300">{telemetry.localPressureAtm.toFixed(2)}atm</span>
          </span>
          <span className="text-slate-300 px-1">
            H₂O <span className="text-cyan-300">{Math.round(telemetry.waterParticles)}</span>
          </span>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onClearWater();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'material']))}
            className="h-6 px-1.5 rounded-sm border border-slate-700 bg-[#0b1120] text-slate-300 hover:text-cyan-200 cursor-pointer"
          >
            排水
          </button>
          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onResetPlanet();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'cosmos_scale']))}
            title="重随星球地形与生态"
            className="h-6 px-1.5 rounded-sm border border-slate-700 bg-[#0b1120] text-slate-300 hover:text-amber-200 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {/* BOTTOM-RIGHT: Spore Tabbed Toolbox Deck + Utility Mini-Radar */}
        <div
          data-testid="spore-toolbox-pod"
          className="pointer-events-auto rounded-2xl border border-amber-500/40 bg-[#090d18]/92 backdrop-blur-md shadow-[0_10px_32px_rgba(0,0,0,0.68)] p-1.5 flex flex-col gap-1 max-w-full"
        >
          {/* Spore Top Category Tabs Strip */}
            <div className="flex items-center justify-between gap-0 border-b border-slate-800/90 pb-0.5">
            <div className="grid grid-cols-4 sm:grid-cols-7 gap-0">
              {TOOLBOX_TABS.map((tab) => {
                if (tab.id === 'custom' && customCount === 0) return null;
                const active = toolFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`spore-tool-tab-${tab.id}`}
                    data-active={active || undefined}
                    title={tab.label}
                    aria-label={tab.label}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setToolFilter(tab.id);
                      if (toolboxCollapsed) setToolboxCollapsed(false);
                    }}
                    {...buildExplicitButtonMarkerProps(
                      typesToMarkerColors(
                        tab.id === 'pierce'
                          ? ['destroy', 'planet_scale']
                          : tab.id === 'cataclysm'
                            ? ['destroy', 'cosmos_scale']
                            : tab.id === 'sculpt'
                              ? ['create', 'planet_scale']
                              : tab.id === 'paint'
                                ? ['material', 'create']
                                : tab.id === 'inspect'
                                  ? ['probe', 'camera']
                                  : tab.id === 'custom'
                                    ? ['create', 'layout']
                                    : ['layout'],
                      ),
                    )}
                    className={`h-6 rounded-t-md border text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      iconOnlyMode ? 'w-7 px-0' : 'px-2'
                    } ${
                      active
                        ? 'border-amber-400/90 bg-amber-950/65 text-amber-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {tab.icon}
                    {!iconOnlyMode && <span>{tab.label}</span>}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-0 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                data-active={rightTab === 'studio' || undefined}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectRightTab('studio');
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['create', 'layout']))}
                title="工具属性调节与自定义工坊"
                aria-label="工具工坊"
                className={`h-6 rounded-sm border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer ${
                  iconOnlyMode ? 'w-6 px-0' : 'px-1.5'
                } ${
                  rightTab === 'studio'
                    ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                    : 'border-slate-700 bg-[#0d1322] text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="w-3 h-3" />
                {!iconOnlyMode && <span>工坊</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setToolboxCollapsed((v) => !v)}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
                aria-label={toolboxCollapsed ? '展开工具箱' : '收起工具箱'}
                className="w-6 h-6 rounded-sm border border-slate-700 bg-[#0d1322] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              >
                {toolboxCollapsed ? (
                  <ChevronUp className="w-3.5 h-3.5" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>

          {!toolboxCollapsed && (
            <div className="flex flex-col sm:flex-row items-stretch gap-1">
              {/* Left 2-row Tool Tile Grid + Materials + Brush Tuning */}
              <div className="flex flex-col gap-1 min-w-0">
                <div
                  data-radial-group="tools"
                  className={`grid gap-0 max-h-[84px] overflow-y-auto ${
                    iconOnlyMode
                      ? 'grid-cols-6 sm:grid-cols-8'
                      : 'grid-cols-5 sm:grid-cols-6'
                  }`}
                >
                  {filteredTools.map((tool) => {
                    const active = config.tool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        tabIndex={-1}
                        data-testid={`spore-tool-${tool.id}`}
                        aria-pressed={active}
                        data-active={active || undefined}
                        aria-label={tool.name}
                        title={`${tool.name}${tool.keyHint ? ` [${tool.keyHint}]` : ''} · ${tool.desc}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectTool(tool);
                        }}
                        {...buildExplicitButtonMarkerProps(getToolButtonMarkerColors(tool))}
                        className={`relative rounded-md border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                          iconOnlyMode ? 'h-8 w-8 px-0' : 'h-9 w-[66px] px-0'
                        } ${
                          active
                            ? 'border-amber-400 bg-amber-950/70 text-white shadow-[0_0_10px_rgba(245,158,11,0.28)]'
                            : 'border-slate-700/80 bg-[#0d1424] text-slate-300 hover:border-slate-500 hover:text-white'
                        }`}
                      >
                        <span
                          className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
                          style={{ color: tool.attributes.colorHex }}
                        >
                          <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5" />
                        </span>
                        {!iconOnlyMode && (
                          <span className="text-[9px] leading-none truncate max-w-full">
                            {tool.name}
                          </span>
                        )}
                        {!iconOnlyMode && tool.keyHint && (
                          <span
                            data-btn-badge="true"
                            className="absolute top-0.5 right-1 text-[7.5px] font-mono-tabular text-slate-500"
                          >
                            {tool.keyHint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Material Swatches + Brush Radius / Strength */}
                <div className="flex flex-wrap items-center justify-between gap-1 pt-0.5 border-t border-slate-800/85">
                  <div className="flex items-center gap-0">
                    {EDITOR_MATERIALS.map((mat) => {
                      const active = config.material === mat.id;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`spore-mat-${mat.id}`}
                          data-active={active || undefined}
                          title={`地质材质：${mat.label}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onUpdateConfig({ material: mat.id });
                          }}
                          {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                          className={`w-5 h-5 rounded-sm border flex items-center justify-center cursor-pointer ${
                            active
                              ? 'border-emerald-400 scale-110 bg-slate-800'
                              : 'border-slate-700 bg-[#0b1120] opacity-80 hover:opacity-100'
                          }`}
                        >
                          <span
                            data-btn-swatch="true"
                            className="w-3 h-3 rounded-xs"
                            style={{ backgroundColor: mat.swatch }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-1.5 text-[9.5px] text-slate-300">
                    <label className="flex items-center gap-1">
                      <span className="text-slate-400">半径</span>
                      <SmartRangeSlider
                        value={config.brushRadius}
                        min={Math.max(1e-7, Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)))}
                        max={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                        scale="log"
                        title="笔刷半径 (m)"
                        unit="m"
                        accentColor="#f59e0b"
                        className="w-16"
                        onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                      />
                    </label>
                    <label className="flex items-center gap-1">
                      <span className="text-slate-400">强度</span>
                      <SmartRangeSlider
                        value={config.brushStrength}
                        min={0.1}
                        max={6}
                        step={0.05}
                        title="笔刷强度"
                        accentColor="#38bdf8"
                        className="w-16"
                        onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                      />
                    </label>
                  </div>
                </div>
              </div>

              {/* Far-Right Quick Systems / Science Sub-Dock */}
              <div
                className={`border-t sm:border-t-0 sm:border-l border-slate-800/90 pt-1 sm:pt-0 sm:pl-1 grid gap-0 shrink-0 content-start ${
                  iconOnlyMode ? 'grid-cols-4' : 'grid-cols-4 sm:grid-cols-2'
                }`}
              >
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-blocky-btn"
                  data-active={config.terrainRenderMode === 'blocky' || undefined}
                  aria-label="方块化"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      terrainRenderMode:
                        config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                    });
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'planet_scale']))}
                  title="切换平滑地形与方块化体素 [V]"
                  className={`h-7 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    config.terrainRenderMode === 'blocky'
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Box className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && (
                    <span>{config.terrainRenderMode === 'blocky' ? '方块' : '方块化'}</span>
                  )}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-radial-group="overlay"
                  data-active={config.terrainOverlay !== 'material' || undefined}
                  aria-label="体素着色场"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      terrainOverlay: NEXT_OVERLAY[config.terrainOverlay],
                    });
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'probe']))}
                  title={`切换体素着色场：${OVERLAY_LABEL[config.terrainOverlay]} [T]`}
                  className={`h-7 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    config.terrainOverlay !== 'material'
                      ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Thermometer className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && <span>{OVERLAY_LABEL[config.terrainOverlay]}</span>}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-active={rightTab === 'atmos' || undefined}
                  aria-label="大气与温度场"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('atmos');
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'planet_scale']))}
                  title="大气与温度场设置 [C]"
                  className={`h-7 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    rightTab === 'atmos'
                      ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Cloud className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && <span>大气</span>}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-active={rightTab === 'metabolism' || undefined}
                  aria-label="耗散代谢"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('metabolism');
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'create']))}
                  title="耗散代谢与地质演化 [J]"
                  className={`h-7 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    rightTab === 'metabolism'
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <FlaskConical className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && <span>代谢</span>}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-open-observatory-btn"
                  data-active={rightTab === 'observatory' || undefined}
                  aria-label="星球演化观测台"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('observatory');
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'sim', 'probe']))}
                  title="打开星球系统演化观测台（板块/流变/恒星宜居带）"
                  className={`h-7 rounded-xs border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    rightTab === 'observatory'
                      ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                      : 'border-slate-700 bg-[#0d1424] text-cyan-200 hover:border-cyan-400'
                  }`}
                >
                  <Globe2 className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && <span>演化台</span>}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-active={rightTab === 'system' || undefined}
                  aria-label="全局系统设置"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('system');
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system']))}
                  title="全局系统设置 [F2]"
                  className={`h-7 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    rightTab === 'system'
                      ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && <span>设置</span>}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  data-active={rightTab === 'debug' || undefined}
                  aria-label="GPU性能与体素探针"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('debug');
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['pointer', 'probe']))}
                  title="GPU 性能与体素探针 [F3]"
                  className={`h-7 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  } ${
                    rightTab === 'debug'
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Terminal className="w-3 h-3 shrink-0" />
                  {!iconOnlyMode && <span>性能</span>}
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  aria-label="高级导演录制"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleDirector();
                  }}
                  {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'camera']))}
                  title="高级导演录制系统 [F9]"
                  className={`h-7 rounded-md border border-slate-700 bg-[#0d1424] hover:border-rose-400 text-[9.5px] text-slate-300 hover:text-rose-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
                  }`}
                >
                  <Clapperboard className="w-3 h-3 text-rose-400 shrink-0" />
                  {!iconOnlyMode && <span>导演</span>}
                </button>

                <div className="flex items-center gap-0">
                  <button
                    type="button"
                    tabIndex={-1}
                    data-active={config.showGravityVectors || undefined}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ showGravityVectors: !config.showGravityVectors });
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'sim']))}
                    title="显示/隐藏牛顿引力场 [G]"
                    className={`flex-1 h-7 rounded-md border flex items-center justify-center cursor-pointer ${
                      config.showGravityVectors
                        ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                        : 'border-slate-700 bg-[#0d1424] text-slate-300'
                    }`}
                  >
                    <Magnet className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-active={touchEnabled || undefined}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleTouch();
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'layout']))}
                    title="开关触屏摇杆"
                    className={`flex-1 h-7 rounded-md border flex items-center justify-center cursor-pointer ${
                      touchEnabled
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                        : 'border-slate-700 bg-[#0d1424] text-slate-400'
                    }`}
                  >
                    <Hand className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onQuickScreenshot();
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'render']))}
                    title="纯净截屏 [F10]"
                    className="flex-1 h-7 rounded-md border border-slate-700 bg-[#0d1424] text-sky-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Aperture className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-active={config.muted || undefined}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ muted: !config.muted });
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system']))}
                    title="静音开关 [M]"
                    className="flex-1 h-7 rounded-md border border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    {config.muted ? (
                      <VolumeX className="w-3 h-3" />
                    ) : (
                      <Volume2 className="w-3 h-3" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
