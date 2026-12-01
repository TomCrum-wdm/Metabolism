import React, { useMemo, useState } from 'react';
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
  Flame,
  FlaskConical,
  Footprints,
  Globe2,
  Grid,
  Hand,
  HeartHandshake,
  Layers,
  Magnet,
  Map as MapIcon,
  Navigation,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Sliders,
  SlidersHorizontal,
  Sparkles,
  Terminal,
  Thermometer,
  Undo2,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
} from 'lucide-react';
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
import { TerrainOverlayMode } from '../engine/voxelPlanet';
import {
  CameraMode,
  PlanetarySandboxEngine,
  SandboxConfig,
  SandboxTelemetry,
} from '../engine/webgpuScene';
import { AppUpdateControl } from './AppUpdateControl';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { NumericCadInput } from './NumericCadInput';
import { PWAInstallButton } from './PWAInstallButton';
import { RightInspectorTab } from './RightInspectorDock';
import { SmartRangeSlider } from './SmartRangeSlider';
import {
  MinimapViewShape,
  SporeGeospatialMinimap,
} from './SporeGeospatialMinimap';
import { ToolIcon } from './ToolIcon';

interface SporeHudOverlayProps {
  engine: PlanetarySandboxEngine | null;
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  benchmarks: ReadonlyArray<SurveyBenchmark>;
  rightTab: RightInspectorTab | null;
  touchEnabled: boolean;
  onSelectRightTab: (tab: RightInspectorTab) => void;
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
};

const NEXT_CAMERA_MODE: Record<CameraMode, CameraMode> = {
  explorer: 'firstPerson',
  firstPerson: 'orbit',
  orbit: 'detail',
  detail: 'fps',
  fps: 'landing',
  landing: 'perspective',
  perspective: 'explorer',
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
  onSelectRightTab,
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
  newTabUrl,
  kidSafeGuard = false,
  legendNode,
  inspectorContent,
}) => {
  const [topCollapsed, setTopCollapsed] = useState(false);
  const [toolboxCollapsed, setToolboxCollapsed] = useState(false);
  const [toolFilter, setToolFilter] = useState<SporeToolboxFilter>('all');
  const [minimapProj, setMinimapProj] = useState<MinimapViewShape>('equirectangular');
  const [showMinimapGraticule, setShowMinimapGraticule] = useState(true);
  const [gridStepDeg, setGridStepDeg] = useState<15 | 30 | 45>(30);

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

  return (
    <div
      data-testid="spore-hud-overlay"
      className="fixed inset-0 z-20 pointer-events-none select-none flex flex-col justify-between"
    >
      {/* Subtle center targeting reticle */}
      <div
        className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none"
        aria-hidden="true"
      >
        <div className="w-2 h-2 rounded-full border border-cyan-300/75 bg-sky-400/35" />
      </div>

      {/* Top-Left Spore Compact Planetary Card + Top-Right UI Layout Switch */}
      <div className="flex items-start justify-between p-2.5 gap-2">
        <div
          data-testid="spore-top-capsule"
          className="pointer-events-auto rounded-xl border border-cyan-500/35 bg-[#070b14]/86 backdrop-blur-md shadow-xl text-slate-200 max-w-[330px] overflow-hidden"
        >
          <div className="px-2.5 py-1.5 flex items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0b1120]/85">
            <div className="flex items-center gap-1.5 min-w-0">
              <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="font-display text-[11.5px] font-semibold text-white truncate">
                TerraSphere · #{telemetry.seed}
              </span>
              <span className="text-[10px] font-mono-tabular text-cyan-300 shrink-0">
                {Math.round(telemetry.fps)} FPS
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-to-workstation-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onChangeUiLayoutMode('workstation');
                }}
                title="切换回精密工程工作台布局 (F4)"
                className="h-5 px-1.5 rounded-sm border border-sky-400/60 bg-sky-950/75 hover:bg-sky-900/80 text-[10px] text-sky-200 cursor-pointer whitespace-nowrap"
              >
                工作台 [F4]
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setTopCollapsed((v) => !v)}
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
            <div className="px-2.5 py-1.5 space-y-1 text-[10.5px]">
              <div className="flex items-center justify-between gap-2 font-mono-tabular">
                <span className="text-slate-400">
                  半径 {telemetry.planetRadius.toFixed(1)}m · {telemetry.backend}
                </span>
                <span
                  className="font-semibold"
                  style={{ color: activeLocoMeta.accentHex }}
                >
                  {activeLocoMeta.shortLabel} [{activeLocoMeta.keyHint}]
                </span>
              </div>
              <p className="text-[9.5px] text-slate-400 leading-snug">
                {activeLocoMeta.controlsHint}
              </p>
              <div className="flex items-center gap-1.5 pt-0.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      cameraMode: NEXT_CAMERA_MODE[config.cameraMode],
                    });
                  }}
                  className="h-5 px-2 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-cyan-400 text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Camera className="w-2.5 h-2.5 text-sky-400" />
                  <span>{CAMERA_LABEL[config.cameraMode]} [Tab]</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onOpenSeedModal();
                  }}
                  className="h-5 px-2 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-emerald-400 text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Sliders className="w-2.5 h-2.5 text-emerald-400" />
                  <span>种子 [B]</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPause();
                  }}
                  className="h-5 px-2 rounded-sm border border-slate-700 bg-[#0c1322] hover:border-slate-500 text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer ml-auto"
                >
                  <Pause className="w-2.5 h-2.5" />
                  <span>暂停 [P]</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Top-Right PWA Version/Update Strip + Companion Entry + Optional Floating Inspector Drawer */}
        <div className="flex flex-col items-end gap-2 ml-auto">
          <div className="pointer-events-auto rounded-lg border border-slate-700/80 bg-[#070b14]/86 backdrop-blur-md px-2 py-1 shadow-lg flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="spore-companion-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSelectRightTab('companion');
              }}
              title="打开亲子陪娃探索舱（护眼锁、绘本朗读、经纬寻宝、问答、勋章）[F6]"
              className={`h-7 px-2 rounded-xs border text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                rightTab === 'companion'
                  ? 'border-amber-400 bg-amber-950/75 text-amber-100'
                  : kidSafeGuard
                    ? 'border-emerald-500/70 bg-emerald-950/55 text-emerald-200 hover:border-emerald-400'
                    : 'border-slate-700 bg-[#0d1424] text-amber-200 hover:border-amber-400'
              }`}
            >
              <HeartHandshake className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>{kidSafeGuard ? '陪娃·守' : '陪娃 [F6]'}</span>
            </button>
            <AppUpdateControl compact launchUrl={newTabUrl} />
            <PWAInstallButton compact launchUrl={newTabUrl} />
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

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-3d-grid-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    const next = !config.showCoordGrid;
                    onUpdateConfig({ showCoordGrid: next });
                    if (next) setShowMinimapGraticule(true);
                  }}
                  title="同步开启/关闭 3D 星球经纬坐标网格与极轴"
                  className={`h-5 px-1.5 rounded-sm border text-[9.5px] flex items-center gap-0.5 cursor-pointer whitespace-nowrap ${
                    config.showCoordGrid
                      ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                      : 'border-slate-700 bg-[#0c1322] text-slate-300 hover:text-white'
                  }`}
                >
                  <Grid className="w-2.5 h-2.5" />
                  <span>3D网格</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-map-grid-step-btn"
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
            <div className="flex items-center justify-between gap-1 text-[9.5px]">
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-open-maps-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMaps();
                }}
                className="flex-1 h-6 px-2 rounded-md border border-slate-700/90 bg-[#0c1322] hover:border-cyan-400 text-cyan-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <MapIcon className="w-3 h-3" />
                <span>全景地图/剖面 [N]</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="spore-open-survey-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectRightTab('survey');
                }}
                className={`h-6 px-2 rounded-md border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  rightTab === 'survey'
                    ? 'border-teal-400 bg-teal-950/80 text-teal-200'
                    : 'border-slate-700/90 bg-[#0c1322] hover:border-teal-400 text-teal-200'
                }`}
              >
                <Compass className="w-3 h-3" />
                <span>测绘{benchmarks.length > 0 ? `(${benchmarks.length})` : ''}</span>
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
              <div className="grid grid-cols-3 gap-1">
                {LOCOMOTION_MODES.map((m) => {
                  const active = telemetry.locomotionMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`spore-loco-${m.id}`}
                      aria-pressed={active}
                      title={m.desc}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeLocomotionMode(m.id);
                      }}
                      className={`h-7 px-1 rounded-md border text-[9.5px] font-medium flex flex-col items-center justify-center leading-tight cursor-pointer transition-colors ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/85 text-white shadow-[0_0_10px_rgba(34,211,238,0.28)]'
                          : 'border-slate-700/80 bg-[#0b1120] text-slate-300 hover:border-slate-500 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-0.5 whitespace-nowrap">
                        {LOCO_ICON[m.id]}
                        <span>{m.shortLabel}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Dynamic Orthogonal XYZ Axis Thrusters OR Velocity Vector / Scale bar */}
              {isOrtho ? (
                <div
                  data-testid="spore-xyz-ortho-pad"
                  className="rounded-md border border-amber-500/45 bg-amber-950/20 px-1.5 py-1 space-y-1"
                >
                  <div className="flex items-center justify-between text-[9px] font-mono-tabular text-amber-200">
                    <span>世界正交矢量 (m/s)</span>
                    <span>
                      X:{telemetry.playerVelocity[0].toFixed(1)} Y:{telemetry.playerVelocity[1].toFixed(1)} Z:{telemetry.playerVelocity[2].toFixed(1)}
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-0.5 text-[9.5px] font-mono-tabular">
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
          className="pointer-events-auto hidden xl:flex items-center gap-1.5 rounded-xl border border-slate-700/85 bg-[#070b14]/88 backdrop-blur-md px-2.5 py-1.5 text-[10px] font-mono-tabular shadow-xl"
        >
          <button
            type="button"
            tabIndex={-1}
            disabled={!telemetry.canUndo}
            onClick={(e) => {
              e.currentTarget.blur();
              onUndo();
            }}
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
            title="重做 (Ctrl+Y)"
            className={`h-6 px-1.5 rounded-sm border flex items-center gap-1 ${
              telemetry.canRedo
                ? 'border-slate-700 bg-[#0b1120] text-slate-200 hover:border-emerald-400 cursor-pointer'
                : 'border-slate-800/60 bg-[#080c15] text-slate-600 cursor-not-allowed'
            }`}
          >
            <Redo2 className="w-3 h-3" />
          </button>

          <span className="text-slate-700">|</span>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onUpdateConfig({ simPaused: !config.simPaused });
            }}
            title="冻结/恢复物理模拟 [K]"
            className={`h-6 px-2 rounded-sm border flex items-center gap-1 cursor-pointer ${
              config.simPaused
                ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                : 'border-slate-700 bg-[#0b1120] text-slate-200 hover:border-slate-500'
            }`}
          >
            {config.simPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
            <span>{config.simPaused ? '已冻结' : '运行中'}</span>
          </button>

          <span className="text-slate-300">
            T <span className="text-amber-300">{telemetry.localTempC.toFixed(1)}°C</span>
          </span>
          <span className="text-slate-300">
            P <span className="text-sky-300">{telemetry.localPressureAtm.toFixed(2)}atm</span>
          </span>
          <span className="text-slate-300">
            H₂O <span className="text-cyan-300">{Math.round(telemetry.waterParticles)}</span>
          </span>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onClearWater();
            }}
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
            title="重随星球地形与生态"
            className="h-6 px-1.5 rounded-sm border border-slate-700 bg-[#0b1120] text-slate-300 hover:text-amber-200 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
          </button>
        </div>

        {/* BOTTOM-RIGHT: Spore Tabbed Toolbox Deck + Utility Mini-Radar */}
        <div
          data-testid="spore-toolbox-pod"
          className="pointer-events-auto rounded-2xl border border-amber-500/40 bg-[#090d18]/92 backdrop-blur-md shadow-[0_10px_32px_rgba(0,0,0,0.68)] p-2 flex flex-col gap-1.5 max-w-full"
        >
          {/* Spore Top Category Tabs Strip */}
          <div className="flex items-center justify-between gap-1.5 border-b border-slate-800/90 pb-1">
            <div className="flex items-center gap-0.5 overflow-x-auto">
              {TOOLBOX_TABS.map((tab) => {
                if (tab.id === 'custom' && customCount === 0) return null;
                const active = toolFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`spore-tool-tab-${tab.id}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      setToolFilter(tab.id);
                      if (toolboxCollapsed) setToolboxCollapsed(false);
                    }}
                    className={`h-6 px-2 rounded-t-md border text-[10px] font-medium flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? 'border-amber-400/90 bg-amber-950/65 text-amber-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-slate-100'
                    }`}
                  >
                    {tab.icon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectRightTab('studio');
                }}
                title="工具属性调节与自定义工坊"
                className={`h-6 px-1.5 rounded-sm border text-[9.5px] flex items-center gap-1 cursor-pointer ${
                  rightTab === 'studio'
                    ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                    : 'border-slate-700 bg-[#0d1322] text-slate-300 hover:text-white'
                }`}
              >
                <Wrench className="w-3 h-3" />
                <span>工坊</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setToolboxCollapsed((v) => !v)}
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
            <div className="flex flex-col sm:flex-row items-stretch gap-2">
              {/* Left 2-row Tool Tile Grid + Materials + Brush Tuning */}
              <div className="flex flex-col gap-1.5 min-w-0">
                <div className="grid grid-cols-5 sm:grid-cols-6 gap-1 max-h-[84px] overflow-y-auto pr-0.5">
                  {filteredTools.map((tool) => {
                    const active = config.tool === tool.id;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        tabIndex={-1}
                        data-testid={`spore-tool-${tool.id}`}
                        aria-pressed={active}
                        title={`${tool.name}${tool.keyHint ? ` [${tool.keyHint}]` : ''} · ${tool.desc}`}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onSelectTool(tool);
                        }}
                        className={`relative h-9 w-[66px] px-1 rounded-md border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-colors ${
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
                        <span className="text-[9px] leading-none truncate max-w-full">
                          {tool.name}
                        </span>
                        {tool.keyHint && (
                          <span className="absolute top-0.5 right-1 text-[7.5px] font-mono-tabular text-slate-500">
                            {tool.keyHint}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Material Swatches + Brush Radius / Strength */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800/85">
                  <div className="flex items-center gap-1">
                    {EDITOR_MATERIALS.map((mat) => {
                      const active = config.material === mat.id;
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`spore-mat-${mat.id}`}
                          title={`地质材质：${mat.label}`}
                          onClick={(e) => {
                            e.currentTarget.blur();
                            onUpdateConfig({ material: mat.id });
                          }}
                          className={`w-5 h-5 rounded-sm border flex items-center justify-center cursor-pointer ${
                            active
                              ? 'border-emerald-400 scale-110 bg-slate-800'
                              : 'border-slate-700 bg-[#0b1120] opacity-80 hover:opacity-100'
                          }`}
                        >
                          <span
                            className="w-3 h-3 rounded-xs"
                            style={{ backgroundColor: mat.swatch }}
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex items-center gap-2 text-[9.5px] text-slate-300">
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
              <div className="border-t sm:border-t-0 sm:border-l border-slate-800/90 pt-1.5 sm:pt-0 sm:pl-2 grid grid-cols-4 sm:grid-cols-2 gap-1 shrink-0 content-start">
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="spore-blocky-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      terrainRenderMode:
                        config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                    });
                  }}
                  title="切换平滑地形与方块化体素 [V]"
                  className={`h-7 px-1.5 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    config.terrainRenderMode === 'blocky'
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Box className="w-3 h-3 shrink-0" />
                  <span>{config.terrainRenderMode === 'blocky' ? '方块' : '方块化'}</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      terrainOverlay: NEXT_OVERLAY[config.terrainOverlay],
                    });
                  }}
                  title="切换体素着色场 [T]"
                  className={`h-7 px-1.5 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    config.terrainOverlay !== 'material'
                      ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Thermometer className="w-3 h-3 shrink-0" />
                  <span>{OVERLAY_LABEL[config.terrainOverlay]}</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('atmos');
                  }}
                  title="大气与温度场设置 [C]"
                  className={`h-7 px-1.5 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    rightTab === 'atmos'
                      ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Cloud className="w-3 h-3 shrink-0" />
                  <span>大气</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('metabolism');
                  }}
                  title="耗散代谢与地质演化 [J]"
                  className={`h-7 px-1.5 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    rightTab === 'metabolism'
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <FlaskConical className="w-3 h-3 shrink-0" />
                  <span>代谢</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('system');
                  }}
                  title="全局系统设置 [F2]"
                  className={`h-7 px-1.5 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    rightTab === 'system'
                      ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <SlidersHorizontal className="w-3 h-3 shrink-0" />
                  <span>设置</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectRightTab('debug');
                  }}
                  title="GPU 性能与体素探针 [F3]"
                  className={`h-7 px-1.5 rounded-md border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                    rightTab === 'debug'
                      ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                      : 'border-slate-700 bg-[#0d1424] text-slate-300 hover:text-white'
                  }`}
                >
                  <Terminal className="w-3 h-3 shrink-0" />
                  <span>性能</span>
                </button>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleDirector();
                  }}
                  title="高级导演录制系统 [F9]"
                  className="h-7 px-1.5 rounded-md border border-slate-700 bg-[#0d1424] hover:border-rose-400 text-[9.5px] text-slate-300 hover:text-rose-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Clapperboard className="w-3 h-3 text-rose-400 shrink-0" />
                  <span>导演</span>
                </button>

                <div className="flex items-center gap-0.5">
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ showGravityVectors: !config.showGravityVectors });
                    }}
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
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onToggleTouch();
                    }}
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
                    title="纯净截屏 [F10]"
                    className="flex-1 h-7 rounded-md border border-slate-700 bg-[#0d1424] text-sky-300 hover:text-white flex items-center justify-center cursor-pointer"
                  >
                    <Aperture className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ muted: !config.muted });
                    }}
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
