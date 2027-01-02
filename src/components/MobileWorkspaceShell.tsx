import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Aperture,
  Axis3d,
  Box,
  Camera,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Cloud,
  Compass,
  Crosshair,
  Droplets,
  ExternalLink,
  Eye,
  EyeOff,
  FlaskConical,
  Focus,
  Footprints,
  Globe2,
  Grid,
  Hammer,
  Hand,
  HeartHandshake,
  Layers,
  LayoutGrid,
  Lock,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Menu,
  Minimize2,
  Orbit,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Share2,
  ShieldCheck,
  Sliders,
  SlidersHorizontal,
  Square,
  Sun,
  Terminal,
  Thermometer,
  Undo2,
  Unlock,
  Volume2,
  VolumeX,
  Wind,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  DEFAULT_PLAYER_SCALE,
  formatPlayerScaleLabel,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
} from '../engine/cameraMath';
import { SurveyBenchmark } from '../engine/geologySurvey';
import {
  formatSpeedMetric,
  getUiLayoutLabel,
  LOCOMOTION_MODES,
  NEXT_UI_LAYOUT_MODE,
  PlayerLocomotionMode,
  UiLayoutMode,
} from '../engine/locomotion';
import { PlanetToolDef, ToolGroup } from '../engine/toolRegistry';
import { TerrainOverlayMode } from '../engine/voxelPlanet';
import { countEnabledSubsystems } from '../engine/perfMonitor';
import { clampMobileLeftPaneWidth } from '../engine/viewportLayout';
import { CameraMode, SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import {
  formatRenderStyleSummary,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
} from '../engine/renderStyle';
import {
  resolveVisualStyleMode,
  VISUAL_STYLE_OPTIONS,
} from '../engine/macroPlanetShell';
import {
  DEFAULT_SSE_TARGET_PX,
  MAX_SSE_TARGET_PX,
  MIN_SSE_TARGET_PX,
} from '../engine/asyncChunkMesher';
import { AppUpdateControl } from './AppUpdateControl';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { NumericCadInput } from './NumericCadInput';
import { OfflineIndicator } from './OfflineIndicator';
import { PrecisionLodControls } from './PrecisionLodControls';
import { PWAInstallButton } from './PWAInstallButton';
import { RenderStyleControls } from './RenderStyleControls';
import { RightInspectorTab } from './RightInspectorDock';
import { SmartRangeSlider } from './SmartRangeSlider';
import { ToolIcon } from './ToolIcon';
import { CompoundEyeControls } from './CompoundEyeControls';
import {
  buildExplicitButtonMarkerProps,
  getToolButtonMarkerColors,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';

export interface MobileRenderQuickStripProps {
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
}

/**
 * Collapsible floating quick debug strip directly below the mobile/tablet top bar.
 * Surfaces the 4 WebGPU rendering pipelines, uniform SSE LOD presets, LOD heatmap toggle,
 * and clean inline frame telemetry with zero static pills and zero backdrop-blur over WebGL.
 */
export const MobileRenderQuickStrip: React.FC<MobileRenderQuickStripProps> = ({
  config,
  telemetry,
  onUpdateConfig,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [lodPopoverOpen, setLodPopoverOpen] = useState(false);
  const visualStyle = resolveVisualStyleMode(config.visualStyle);
  const sseTargetPx = Math.max(
    MIN_SSE_TARGET_PX,
    Math.min(
      MAX_SSE_TARGET_PX,
      typeof config.sseTargetPx === 'number' && Number.isFinite(config.sseTargetPx)
        ? config.sseTargetPx
        : DEFAULT_SSE_TARGET_PX,
    ),
  );
  const heatmapOn = Boolean(config.lodHeatmapEnabled) || config.terrainOverlay === 'lod';
  const fps = Math.max(0, Math.round(telemetry.fps || 0));
  const kTri = Math.max(0, (telemetry.terrainVertices || 0) / 3000);
  const chunks = Math.max(0, telemetry.activeChunks || 0);
  const fpsTone =
    fps >= 50 ? 'text-emerald-300' : fps >= 28 ? 'text-amber-300' : 'text-rose-300';

  if (collapsed) {
    return (
      <div
        data-testid="mobile-render-quick-strip-collapsed"
        className="w-full h-6 px-2 flex items-center justify-between gap-2 bg-[#07090E]/92 border-b border-[#1E293B] text-[10px] shrink-0 select-none z-30"
      >
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-quick-strip-expand-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            setCollapsed(false);
          }}
          className="h-4.5 px-1.5 rounded-xs border border-slate-700/80 bg-[#0B0E17] text-cyan-300 hover:border-cyan-400 flex items-center gap-1 cursor-pointer whitespace-nowrap"
        >
          <ChevronDown className="w-3 h-3 shrink-0" />
          <span>画质·LOD</span>
        </button>
        <span className="font-mono tabular-nums text-[9.5px] text-slate-300 whitespace-nowrap truncate">
          <span className="text-cyan-300">SSE {sseTargetPx.toFixed(1)}px</span>
          <span className="text-slate-600 mx-1">·</span>
          <span className={fpsTone}>{fps} FPS</span>
          <span className="text-slate-600 mx-1">·</span>
          <span>{kTri.toFixed(kTri >= 100 ? 0 : 1)}K tri</span>
          <span className="text-slate-600 mx-1">·</span>
          <span>{chunks}块</span>
        </span>
      </div>
    );
  }

  return (
    <div className="relative w-full shrink-0 z-30 select-none">
      <div
        data-testid="mobile-render-quick-strip"
        className="w-full px-2 py-1 bg-[#07090E]/94 border-b border-[#1E293B] flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[10px]"
      >
        {/* 4 WebGPU Rendering Pipelines */}
        <div className="flex items-center gap-0.5 shrink-0" role="group" aria-label="渲染管线">
          {VISUAL_STYLE_OPTIONS.map((opt) => {
            const active = visualStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                tabIndex={-1}
                data-testid={`mobile-quick-style-${opt.id}`}
                aria-pressed={active}
                title={opt.label}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ visualStyle: opt.id });
                }}
                className={`h-6 px-1.5 rounded-xs border text-[9.5px] leading-none cursor-pointer whitespace-nowrap transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-950/75 text-amber-100 font-semibold'
                    : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-slate-600'
                }`}
              >
                {opt.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Continuous SSE Slider + Precision LOD Popover + Heatmap Toggle */}
        <div className="flex items-center gap-1.5 shrink-0" role="group" aria-label="精密 SSE LOD">
          <div className="flex items-center gap-1.5 px-1.5 h-6 rounded-xs border border-[#1E293B] bg-[#0B0E17]">
            <span className="font-mono tabular-nums text-[9.5px] text-cyan-300 whitespace-nowrap">
              SSE {sseTargetPx.toFixed(1)}px
            </span>
            <div className="w-24 sm:w-28 flex items-center">
              <SmartRangeSlider
                value={sseTargetPx}
                min={MIN_SSE_TARGET_PX}
                max={MAX_SSE_TARGET_PX}
                step={0.1}
                unit="px"
                title="屏幕空间像素误差阈值 (0.5 - 32.0 px)"
                ariaLabel="屏幕像素误差 SSE"
                testId="mobile-quick-sse-slider"
                className="w-full"
                accentColor="#22d3ee"
                onChangeValue={(v) =>
                  onUpdateConfig({
                    sseTargetPx: Math.max(
                      MIN_SSE_TARGET_PX,
                      Math.min(MAX_SSE_TARGET_PX, Number(v.toFixed(2))),
                    ),
                  })
                }
              />
            </div>
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-quick-precision-lod-btn"
            aria-expanded={lodPopoverOpen}
            title="打开底层 16 项精密 LOD 参数面板"
            onClick={(e) => {
              e.currentTarget.blur();
              setLodPopoverOpen((v) => !v);
            }}
            className={`h-6 px-1.5 rounded-xs border text-[9.5px] leading-none flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
              lodPopoverOpen
                ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100 font-semibold'
                : 'border-[#1E293B] bg-[#0B0E17] text-cyan-200 hover:border-cyan-500/70'
            }`}
          >
            <SlidersHorizontal className="w-3 h-3 shrink-0" />
            <span>精密LOD</span>
            {lodPopoverOpen ? (
              <ChevronUp className="w-3 h-3 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 shrink-0" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-quick-lod-heatmap-btn"
            aria-pressed={heatmapOn}
            title="切换 LOD 八叉树分级热力着色（青1x / 绿2x / 黄4x / 橙8x / 红16x）"
            onClick={(e) => {
              e.currentTarget.blur();
              const next = !heatmapOn;
              onUpdateConfig({
                lodHeatmapEnabled: next,
                ...(config.terrainOverlay === 'lod' && !next
                  ? { terrainOverlay: 'material' }
                  : {}),
              });
            }}
            className={`h-6 px-1.5 rounded-xs border text-[9.5px] leading-none cursor-pointer whitespace-nowrap transition-colors ${
              heatmapOn
                ? 'border-emerald-400 bg-emerald-950/80 text-emerald-100 font-semibold'
                : 'border-[#1E293B] bg-[#0B0E17] text-slate-300 hover:border-slate-600'
            }`}
          >
            热力
          </button>
        </div>

        {/* Inline Telemetry + Collapse */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          <span
            data-testid="mobile-quick-telemetry"
            className="font-mono tabular-nums text-[9.5px] text-slate-300 whitespace-nowrap"
          >
            <span className={fpsTone}>{fps} FPS</span>
            <span className="text-slate-600 mx-1">·</span>
            <span>{kTri.toFixed(kTri >= 100 ? 0 : 1)}K tri</span>
            <span className="text-slate-600 mx-1">·</span>
            <span>{chunks}块</span>
          </span>
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-quick-strip-collapse-btn"
            title="收起快捷条"
            onClick={(e) => {
              e.currentTarget.blur();
              setLodPopoverOpen(false);
              setCollapsed(true);
            }}
            className="h-6 px-1 rounded-xs border border-[#1E293B] bg-[#0B0E17] text-slate-400 hover:text-slate-100 hover:border-slate-600 flex items-center cursor-pointer"
          >
            <ChevronUp className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Floating Precision LOD Popover directly under Mobile Quick Strip */}
      {lodPopoverOpen && (
        <div
          data-testid="mobile-quick-precision-lod-popover"
          data-ui-viewport-shield="true"
          className="absolute top-full left-1 right-1 sm:left-auto sm:right-2 sm:w-[400px] mt-1 max-h-[68dvh] overflow-y-auto rounded-xs border border-cyan-500/60 bg-[#07090E]/98 p-2.5 shadow-2xl space-y-2 z-40"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-800">
            <span className="text-[10.5px] font-semibold text-cyan-200 flex items-center gap-1.5 whitespace-nowrap">
              <SlidersHorizontal className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>底层精密 LOD 参数控制台</span>
            </span>
            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-quick-precision-lod-close"
              onClick={() => setLodPopoverOpen(false)}
              className="h-6 px-2 rounded-xs border border-[#1E293B] bg-[#0B0E17] text-[10px] text-slate-300 hover:text-white cursor-pointer whitespace-nowrap"
            >
              收起面板
            </button>
          </div>
          <PrecisionLodControls
            config={config}
            onUpdateConfig={onUpdateConfig}
            planetRadius={telemetry.planetRadius}
            compact
            defaultExpanded
            requireInputUnlock
            testIdPrefix="mobile-top-lod"
          />
        </div>
      )}
    </div>
  );
};

export type MobileSheetKind =
  | null
  | 'menu'
  | 'tools'
  | 'params'
  | 'inspector';

type MenuTabId = 'camera' | 'geo' | 'modules' | 'system';

const CAMERA_LABEL: Record<CameraMode, string> = {
  explorer: '探索',
  firstPerson: '第一人称',
  orbit: '轨道',
  detail: '细节',
  fps: 'FPS自由',
  landing: '降落FPS',
  perspective: '透视',
  compoundEye: '生物复眼',
};

const CAMERA_MODES: ReadonlyArray<{
  id: CameraMode;
  label: string;
  desc: string;
}> = [
  { id: 'explorer', label: '探索视角', desc: '地表第三人称角色跟随' },
  { id: 'firstPerson', label: '第一人称视角', desc: '角色眼睛地表漫游' },
  { id: 'orbit', label: '轨道视角', desc: '环绕行星全局俯瞰' },
  { id: 'detail', label: '细节摄像机', desc: '锁定体素区域安全放大' },
  { id: 'fps', label: '自由 FPS 摄像机', desc: '无约束 6DoF 自由飞行' },
  { id: 'landing', label: '降落摄像机', desc: '选址着陆 + 地表行走' },
  { id: 'perspective', label: '透视摄像机', desc: '可调 FOV 透视相机' },
  { id: 'compoundEye', label: '生物复眼', desc: '多微视角低分小眼拼像' },
];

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

const OVERLAY_OPTIONS: ReadonlyArray<{
  id: TerrainOverlayMode;
  label: string;
}> = [
  { id: 'material', label: '岩性材质' },
  { id: 'temperature', label: '三维温度场' },
  { id: 'pressure', label: '静水/围压' },
  { id: 'density', label: '径向层析' },
  { id: 'metabolism', label: '耗散代谢场' },
  { id: 'lod', label: 'LOD网格' },
];

const NEXT_OVERLAY_MODE: Record<TerrainOverlayMode, TerrainOverlayMode> = {
  material: 'temperature',
  temperature: 'pressure',
  pressure: 'density',
  density: 'metabolism',
  metabolism: 'lod',
  lod: 'material',
};

const NEXT_LOCOMOTION_MODE: Record<PlayerLocomotionMode, PlayerLocomotionMode> = {
  walk_jetpack: 'vector_flight',
  vector_flight: 'xyz_ortho',
  xyz_ortho: 'walk_jetpack',
};

const QUICK_MOBILE_TOOL_IDS: ReadonlyArray<string> = [
  'probe',
  'carve',
  'build',
  'water',
  'magma',
  'laser',
  'tractorBeam',
];

const TOOL_GROUPS: ReadonlyArray<{
  id: 'all' | ToolGroup;
  label: string;
}> = [
  { id: 'all', label: '全部' },
  { id: 'inspect', label: '勘探' },
  { id: 'pierce', label: '射线' },
  { id: 'cataclysm', label: '天灾' },
  { id: 'sculpt', label: '塑形' },
  { id: 'paint', label: '流霜' },
  { id: 'custom', label: '自定义' },
];

const QUICK_SCALE_CHIPS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '10⁻⁷', value: 1e-7 },
  { label: '10⁻⁴', value: 1e-4 },
  { label: '0.35', value: DEFAULT_PLAYER_SCALE },
  { label: '1', value: 1 },
  { label: '10³', value: 1000 },
  { label: '10⁶', value: 1e6 },
];

const INSPECTOR_TABS: ReadonlyArray<{
  id: RightInspectorTab;
  label: string;
  shortLabel: string;
  desc: string;
  accent: string;
  icon: React.ReactNode;
}> = [
  {
    id: 'system',
    label: '系统设置 [F2]',
    shortLabel: '系统',
    desc: '光追画质、LOD与工作区偏好',
    accent: 'border-sky-400 bg-sky-950/75 text-sky-200',
    icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'metabolism',
    label: '耗散代谢 [J]',
    shortLabel: '代谢',
    desc: '欧拉通量场与反应超图',
    accent: 'border-emerald-400 bg-emerald-950/75 text-emerald-200',
    icon: <FlaskConical className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'gravity',
    label: '行星引力沙盘',
    shortLabel: '引力',
    desc: '等势线、洛希圈、N体与 E↔L 耦合',
    accent: 'border-cyan-400 bg-cyan-950/75 text-cyan-200',
    icon: <Orbit className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'atmos',
    label: '大气与云温 [C]',
    shortLabel: '大气',
    desc: '大气散射、积云与热力学场',
    accent: 'border-sky-400 bg-sky-950/75 text-sky-200',
    icon: <Cloud className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'survey',
    label: '地质测绘 [U]',
    shortLabel: '测绘',
    desc: '控制网基准点、剖面与多坐标系',
    accent: 'border-teal-400 bg-teal-950/75 text-teal-200',
    icon: <Compass className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'debug',
    label: '性能与体素探针 [F3]',
    shortLabel: '性能',
    desc: 'GPU 耗时、DrawCalls 与实时体素探针',
    accent: 'border-emerald-400 bg-emerald-950/75 text-emerald-200',
    icon: <Terminal className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'studio',
    label: '工具属性工坊',
    shortLabel: '工坊',
    desc: '自定义工具半径/强度/热力曲线',
    accent: 'border-amber-400 bg-amber-950/75 text-amber-200',
    icon: <Wrench className="w-4 h-4 shrink-0" />,
  },
  {
    id: 'companion',
    label: '亲子陪娃探索舱 [F6]',
    shortLabel: '陪娃',
    desc: '防破坏安全锁、护眼锁、绘本与寻宝',
    accent: 'border-amber-400 bg-amber-950/75 text-amber-200',
    icon: <HeartHandshake className="w-4 h-4 shrink-0" />,
  },
];

export interface MobileWorkspaceShellProps {
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  benchmarks: ReadonlyArray<SurveyBenchmark>;
  rightTab: RightInspectorTab | null;
  touchEnabled: boolean;
  uiLayoutMode: UiLayoutMode;
  iconOnlyMode?: boolean;
  studioOpen: boolean;
  mapsOpen: boolean;
  directorOpen: boolean;
  directorPreviewing: boolean;
  kidSafeGuard: boolean;
  newTabUrl: string;
  activeSheet: MobileSheetKind;
  onChangeActiveSheet: (sheet: MobileSheetKind) => void;
  onSelectRightTab: (tab: RightInspectorTab | null) => void;
  onSelectTool: (tool: PlanetToolDef) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onVirtualOrthoChange: (x: number, y: number, z: number) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onToggleIconOnlyMode?: () => void;
  onToggleDirector: () => void;
  onQuickScreenshot: () => void;
  onPrepareNewTab: () => void;
  onOpenSeedModal: () => void;
  onToggleMaps: () => void;
  onToggleTouch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearWater: () => void;
  onResetPlanet: () => void;
  onPause: () => void;
  onReselectLanding: () => void;
  onFocusCamera: () => void;
  onStopDirectorPreview: () => void;
  widgetRackOpen?: boolean;
  onToggleWidgetRack?: () => void;
  onChangeCameraZoomNorm?: (norm: number) => void;
  onNudgeCameraZoom?: (delta: number) => void;
  onLevelHorizon?: () => void;
  onTogglePointerLock?: () => void;
  fullscreenMode?: FullscreenRuntimeMode;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
  onOpenBrowserSettings?: () => void;
  legendNode?: React.ReactNode;
  inspectorContent?: React.ReactNode;
}

export const MobileCompactTopBar: React.FC<
  Pick<
    MobileWorkspaceShellProps,
    | 'telemetry'
    | 'config'
    | 'kidSafeGuard'
    | 'mapsOpen'
    | 'directorOpen'
    | 'directorPreviewing'
    | 'activeSheet'
    | 'iconOnlyMode'
    | 'fullscreenMode'
    | 'onToggleFullscreen'
    | 'onOpenShare'
    | 'onToggleIconOnlyMode'
    | 'onChangeActiveSheet'
    | 'onSelectRightTab'
    | 'onUpdateConfig'
    | 'onChangeLocomotionMode'
    | 'onOpenSeedModal'
    | 'onToggleMaps'
    | 'onToggleDirector'
    | 'onQuickScreenshot'
    | 'onUndo'
    | 'onRedo'
    | 'onStopDirectorPreview'
  >
> = ({
  telemetry,
  config,
  kidSafeGuard,
  mapsOpen,
  directorOpen,
  directorPreviewing,
  activeSheet,
  iconOnlyMode = true,
  fullscreenMode = 'off',
  onToggleFullscreen,
  onOpenShare,
  onToggleIconOnlyMode,
  onChangeActiveSheet,
  onSelectRightTab,
  onUpdateConfig,
  onChangeLocomotionMode,
  onOpenSeedModal,
  onToggleMaps,
  onToggleDirector,
  onQuickScreenshot,
  onUndo,
  onRedo,
  onStopDirectorPreview,
}) => {
  const isDowngraded =
    telemetry.backendInfo.isDowngraded || telemetry.backend === 'WebGL2';
  const locMode = config.locomotionMode ?? 'walk_jetpack';

  return (
    <header
      data-testid="mobile-compact-top-bar"
      className="shrink-0 w-full h-9 px-1.5 border-b border-slate-800 bg-[#080c15] flex items-center justify-between gap-1 z-20"
    >
      {/* Left compact telemetry pill group */}
      <div className="flex items-center gap-0 min-w-0 font-mono-tabular text-[10px] shrink-0">
        <button
          type="button"
          tabIndex={-1}
          onClick={() => onOpenSeedModal()}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'cosmos_scale']))}
          className="h-7 px-1.5 rounded-xs border border-slate-800 bg-[#0b101d] flex items-center gap-1 text-white font-display font-semibold cursor-pointer"
          title="点击切换星球种子与存档"
          aria-label="星球种子与存档"
        >
          <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="truncate max-w-[54px]">#{telemetry.seed}</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={() => {
            onSelectRightTab('debug');
            onChangeActiveSheet('inspector');
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['pointer', 'probe']))}
          title="打开 WebGPU 性能与体素探针 [F3]"
          className={`h-7 px-1.5 rounded-xs border text-[9.5px] flex items-center gap-1 shrink-0 cursor-pointer ${
            isDowngraded
              ? 'border-amber-500/70 bg-amber-950/60 text-amber-200'
              : 'border-emerald-500/45 bg-emerald-950/40 text-emerald-300'
          }`}
        >
          <span>{isDowngraded ? 'GL2' : 'GPU'}</span>
          <span
            className={
              telemetry.fps >= 55
                ? 'text-emerald-200'
                : telemetry.fps >= 30
                  ? 'text-amber-200'
                  : 'text-rose-200'
            }
          >
            {Math.round(telemetry.fps)}
          </span>
        </button>
      </div>

      {/* Right high-density icon toolbar strip (zero wasted void) */}
      <div className="flex items-center gap-0 overflow-x-auto no-scrollbar justify-end min-w-0">
        {directorPreviewing && (
          <button
            type="button"
            tabIndex={-1}
            onClick={onStopDirectorPreview}
            data-active="true"
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'sim']))}
            title="停止导演预览 [Esc]"
            aria-label="停止预览"
            className={`h-7 rounded-xs border border-rose-500/70 bg-rose-950/75 text-[10px] text-rose-100 flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
              iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
            }`}
          >
            <Square className="w-3 h-3" />
            {!iconOnlyMode && <span>停播</span>}
          </button>
        )}

        {(() => {
          const { enabled, total } = countEnabledSubsystems(config.simSubsystems);
          const partialPaused = !config.simPaused && enabled < total;
          return (
            <button
              type="button"
              tabIndex={-1}
              data-testid="mobile-sim-pause-btn"
              data-active={config.simPaused || partialPaused || undefined}
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'play']))}
              title={
                config.simPaused
                  ? '恢复物理模拟 [K]'
                  : partialPaused
                    ? `局部模拟运行中 (${enabled}/${total}) · 点击冻结 [K]`
                    : '冻结物理模拟 [K]'
              }
              aria-label={config.simPaused ? '恢复物理模拟' : '冻结物理模拟'}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
                config.simPaused
                  ? 'border-amber-400 bg-amber-950/80 text-amber-200'
                  : partialPaused
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                    : 'border-slate-700/80 bg-[#0d1322] text-emerald-300'
              }`}
            >
              {config.simPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
          );
        })()}

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-locomotion-cycle-btn"
          data-radial-group="locomotion"
          onClick={() => onChangeLocomotionMode(NEXT_LOCOMOTION_MODE[locMode])}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'camera']))}
          title={`切换机动模式：${locMode} [H · 长按/右键展开圆环]`}
          aria-label="切换机动模式"
          className={`h-7 rounded-xs border border-emerald-500/45 bg-[#0d1322] text-emerald-300 text-[10px] flex items-center justify-center gap-1 shrink-0 cursor-pointer ${
            iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
          }`}
        >
          {locMode === 'walk_jetpack' ? (
            <Footprints className="w-3.5 h-3.5 shrink-0" />
          ) : locMode === 'vector_flight' ? (
            <Wind className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Axis3d className="w-3.5 h-3.5 shrink-0" />
          )}
          {!iconOnlyMode && (
            <span>
              {locMode === 'walk_jetpack'
                ? '步喷'
                : locMode === 'vector_flight'
                  ? '飞'
                  : '正交'}
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-overlay-cycle-btn"
          data-radial-group="overlay"
          data-active={config.terrainOverlay !== 'material' || undefined}
          onClick={() =>
            onUpdateConfig({ terrainOverlay: NEXT_OVERLAY_MODE[config.terrainOverlay] })
          }
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'probe']))}
          title={`表面物理场轮切：${config.terrainOverlay} [T · 长按/右键展开圆环]`}
          aria-label="切换物理着色场"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
            config.terrainOverlay !== 'material'
              ? 'border-amber-400 bg-amber-950/75 text-amber-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-300'
          }`}
        >
          <Thermometer className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-active={config.showCoordGrid || undefined}
          onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'render']))}
          title="三维经纬网开关"
          aria-label="三维经纬网"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
            config.showCoordGrid
              ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-300'
          }`}
        >
          <Grid className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-active={config.showGravityVectors || undefined}
          onClick={() =>
            onUpdateConfig({ showGravityVectors: !config.showGravityVectors })
          }
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'sim']))}
          title="牛顿引力场开关 [G]"
          aria-label="牛顿引力场"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
            config.showGravityVectors
              ? 'border-sky-400 bg-sky-950/75 text-sky-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-300'
          }`}
        >
          <Magnet className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-active={mapsOpen || undefined}
          onClick={onToggleMaps}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
          title="全景地质地图 [N]"
          aria-label="全景地图"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
            mapsOpen
              ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
              : 'border-slate-700/80 bg-[#0d1322] text-cyan-300'
          }`}
        >
          <MapIcon className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-active={kidSafeGuard || undefined}
          onClick={() => {
            onSelectRightTab('companion');
            onChangeActiveSheet('inspector');
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['companion', 'system']))}
          title="亲子陪娃探索舱 [F6]"
          aria-label="亲子陪娃探索舱"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
            kidSafeGuard
              ? 'border-amber-400 bg-amber-950/75 text-amber-200'
              : 'border-slate-700/80 bg-[#0d1322] text-rose-300'
          }`}
        >
          <HeartHandshake className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-active={directorOpen || undefined}
          onClick={onToggleDirector}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'camera']))}
          title="导演影棚模式 [F9]"
          aria-label="导演模式"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
            directorOpen
              ? 'border-rose-400 bg-rose-950/75 text-rose-200'
              : 'border-slate-700/80 bg-[#0d1322] text-rose-300'
          }`}
        >
          <Clapperboard className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          onClick={onQuickScreenshot}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'render']))}
          title="纯净截屏 [F10]"
          aria-label="纯净截屏"
          className="w-7 h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] text-sky-300 flex items-center justify-center shrink-0 cursor-pointer"
        >
          <Aperture className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-camera-cycle-btn"
          data-radial-group="camera"
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({ cameraMode: NEXT_CAMERA_MODE[config.cameraMode] });
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera']))}
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] text-[10px] text-slate-200 flex items-center justify-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${
            iconOnlyMode ? 'w-7 px-0' : 'px-1.5'
          }`}
          title={`切换摄像机视角：${CAMERA_LABEL[config.cameraMode]} [Tab · 长按/右键展开圆环]`}
          aria-label={`摄像机视角：${CAMERA_LABEL[config.cameraMode]}`}
        >
          <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          {!iconOnlyMode && <span>{CAMERA_LABEL[config.cameraMode]}</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={!telemetry.canUndo}
          onClick={onUndo}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['history']))}
          title="撤销 [Ctrl+Z]"
          aria-label="撤销"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 ${
            telemetry.canUndo
              ? 'border-slate-700 bg-[#0d1322] text-slate-200 cursor-pointer'
              : 'border-slate-800/60 bg-[#090d18] text-slate-600 cursor-not-allowed'
          }`}
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          tabIndex={-1}
          disabled={!telemetry.canRedo}
          onClick={onRedo}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['history']))}
          title="重做 [Ctrl+Y]"
          aria-label="重做"
          className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 ${
            telemetry.canRedo
              ? 'border-slate-700 bg-[#0d1322] text-slate-200 cursor-pointer'
              : 'border-slate-800/60 bg-[#090d18] text-slate-600 cursor-not-allowed'
          }`}
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>

        {onOpenShare && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-top-share-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShare();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'cosmos_scale']))}
            title="智能分享链接 / 复制 PWA 链接"
            aria-label="智能分享链接"
            className="w-7 h-7 rounded-xs border border-sky-500/60 bg-sky-950/55 text-sky-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5" />
          </button>
        )}

        {onToggleFullscreen && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-top-fullscreen-btn"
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
            className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
              fullscreenMode !== 'off'
                ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                : 'border-slate-700 bg-[#0d1322] text-emerald-300'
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
            data-testid="mobile-icon-only-btn"
            aria-pressed={iconOnlyMode}
            data-active={iconOnlyMode || undefined}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleIconOnlyMode();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
            title={iconOnlyMode ? '恢复文字标签 [F8]' : '无字仅图标模式 [F8]'}
            aria-label="无字仅图标模式"
            className={`w-7 h-7 rounded-xs border flex items-center justify-center shrink-0 cursor-pointer ${
              iconOnlyMode
                ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                : 'border-slate-700 bg-[#0d1322] text-slate-300'
            }`}
          >
            {iconOnlyMode ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-secondary-menu-btn"
          aria-expanded={activeSheet === 'menu'}
          data-active={activeSheet === 'menu' || undefined}
          aria-label="功能菜单"
          title="全功能二级菜单"
          onClick={(e) => {
            e.currentTarget.blur();
            onChangeActiveSheet(activeSheet === 'menu' ? null : 'menu');
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'system']))}
          className={`h-7 rounded-xs border text-[10.5px] font-medium flex items-center justify-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${
            iconOnlyMode ? 'w-7 px-0' : 'px-2'
          } ${
            activeSheet === 'menu'
              ? 'border-cyan-400 bg-cyan-950/80 text-white'
              : 'border-slate-700 bg-[#0d1322] text-slate-100 hover:border-cyan-400/70'
          }`}
        >
          <Menu className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          {!iconOnlyMode && <span>菜单</span>}
        </button>
      </div>
    </header>
  );
};

export const MobileCompactBottomDock: React.FC<
  Pick<
    MobileWorkspaceShellProps,
    | 'config'
    | 'tools'
    | 'activeTool'
    | 'rightTab'
    | 'uiLayoutMode'
    | 'activeSheet'
    | 'iconOnlyMode'
    | 'widgetRackOpen'
    | 'onToggleWidgetRack'
    | 'onChangeActiveSheet'
    | 'onSelectRightTab'
    | 'onSelectTool'
    | 'onUpdateConfig'
    | 'onChangeUiLayoutMode'
  >
> = ({
  config,
  tools,
  activeTool,
  rightTab,
  uiLayoutMode,
  activeSheet,
  iconOnlyMode = true,
  widgetRackOpen = true,
  onToggleWidgetRack,
  onChangeActiveSheet,
  onSelectRightTab,
  onSelectTool,
  onUpdateConfig,
  onChangeUiLayoutMode,
}) => {
  const [renderPopoverOpen, setRenderPopoverOpen] = useState(false);
  const matSpec =
    EDITOR_MATERIALS.find((m) => m.id === config.material) ?? EDITOR_MATERIALS[0];
  const quickTools = useMemo(
    () =>
      QUICK_MOBILE_TOOL_IDS.map((id) => tools.find((t) => t.id === id)).filter(
        (t): t is PlanetToolDef => Boolean(t),
      ),
    [tools],
  );

  return (
    <footer
      data-testid="mobile-compact-bottom-dock"
      className="shrink-0 w-full h-11 px-1 border-t border-slate-800 bg-[#080c15] flex items-center justify-between gap-0 z-20"
    >
      {/* Left: Active Tool Drawer + Quick Core Tools + 7 Material Swatches */}
      <div className="flex items-center gap-0 overflow-x-auto no-scrollbar min-w-0">
        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-tools-sheet-btn"
          data-radial-group="tools"
          data-active={activeSheet === 'tools' || undefined}
          title={`全部工具 (${tools.length})：${activeTool.name} · 材质：${matSpec.label}（长按/右键展开圆环）`}
          aria-label={`工具：${activeTool.name}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onChangeActiveSheet(activeSheet === 'tools' ? null : 'tools');
          }}
          {...buildExplicitButtonMarkerProps(getToolButtonMarkerColors(activeTool))}
          className={`h-8 px-2 rounded-xs border flex items-center gap-1.5 shrink-0 cursor-pointer ${
            activeSheet === 'tools'
              ? 'border-amber-400 bg-amber-950/70 text-white'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200'
          }`}
        >
          <span
            className="w-4 h-4 flex items-center justify-center shrink-0"
            style={{ color: activeTool.attributes.colorHex }}
          >
            <ToolIcon iconName={activeTool.iconName} className="w-3.5 h-3.5" />
          </span>
          {!iconOnlyMode && (
            <span className="text-[11px] font-medium truncate max-w-[64px]">
              {activeTool.name}
            </span>
          )}
          <span
            className="w-2.5 h-2.5 rounded-xs shrink-0 border border-slate-500"
            style={{ backgroundColor: matSpec.swatch }}
          />
        </button>

        {/* High-density Quick Core Tool Icons */}
        <div data-radial-group="tools" className="flex items-center gap-0 shrink-0">
          {quickTools.map((tool) => {
            const active = config.tool === tool.id;
            return (
              <button
                key={tool.id}
                type="button"
                tabIndex={-1}
                data-active={active || undefined}
                title={tool.name}
                aria-label={tool.name}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onSelectTool(tool);
                }}
                {...buildExplicitButtonMarkerProps(getToolButtonMarkerColors(tool))}
                className={`w-7 h-8 rounded-xs border flex items-center justify-center cursor-pointer ${
                  active
                    ? 'border-amber-400 bg-amber-950/75 text-white'
                    : 'border-slate-800 bg-[#0b101d] text-slate-300 hover:border-slate-600'
                }`}
              >
                <span style={{ color: tool.attributes.colorHex }}>
                  <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5" />
                </span>
              </button>
            );
          })}
        </div>

        {/* High-density 7 Material Micro-Swatches */}
        <div className="flex items-center gap-0 pl-0.5 border-l border-slate-800 shrink-0">
          {EDITOR_MATERIALS.map((mat) => {
            const active = config.material === mat.id;
            return (
              <button
                key={mat.id}
                type="button"
                tabIndex={-1}
                data-active={active || undefined}
                title={mat.label}
                aria-label={mat.label}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ material: mat.id });
                }}
                {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                className={`w-5 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                  active
                    ? 'border-emerald-400 bg-slate-800 scale-105'
                    : 'border-slate-800 bg-[#0b101d]'
                }`}
              >
                <span
                  data-btn-swatch="true"
                  className="w-3 h-3 rounded-[1px]"
                  style={{ backgroundColor: mat.swatch }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Right: Widget Rack Toggle + Params + Blocky + Theme + Inspector */}
      <div className="flex items-center gap-0 shrink-0 pl-0.5 border-l border-slate-800">
        {onToggleWidgetRack && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-widget-rack-toggle-btn"
            aria-pressed={widgetRackOpen}
            data-active={widgetRackOpen || undefined}
            title={widgetRackOpen ? '收起移动操控微件栏 (12项)' : '展开移动操控微件栏 (12项)'}
            aria-label="移动操控微件栏"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleWidgetRack();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'camera']))}
            className={`h-8 rounded-xs border flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
              iconOnlyMode ? 'w-8 px-0 relative' : 'px-2 text-[10px]'
            } ${
              widgetRackOpen
                ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                : 'border-slate-700/80 bg-[#0d1322] text-slate-300'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />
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
          data-testid="mobile-params-sheet-btn"
          data-active={activeSheet === 'params' || undefined}
          title="笔刷与世界参数抽屉"
          aria-label="参数抽屉"
          onClick={(e) => {
            e.currentTarget.blur();
            onChangeActiveSheet(activeSheet === 'params' ? null : 'params');
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['planet_scale', 'play']))}
          className={`h-8 rounded-xs border font-mono-tabular text-[10px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
            iconOnlyMode ? 'w-8 px-0' : 'px-2'
          } ${
            activeSheet === 'params'
              ? 'border-sky-400 bg-sky-950/75 text-white'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200'
          }`}
        >
          <Sliders className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          {!iconOnlyMode && (
            <span className="whitespace-nowrap">
              {(config.brushRadius * activeTool.attributes.radiusMult).toPrecision(2)}m · {formatPlayerScaleLabel(config.playerScale)}×
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-blocky-btn"
          data-active={config.terrainRenderMode === 'blocky' || undefined}
          aria-label="方块化切换"
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({
              terrainRenderMode:
                config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
            });
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'planet_scale']))}
          className={`h-8 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
            iconOnlyMode ? 'w-8 px-0' : 'px-2'
          } ${
            config.terrainRenderMode === 'blocky'
              ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-300'
          }`}
          title="切换方块化/平滑地形 [V]"
        >
          <Box className="w-3.5 h-3.5 shrink-0" />
          {!iconOnlyMode && <span>方块</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-render-style-btn"
          data-radial-group="render_style"
          aria-expanded={renderPopoverOpen}
          data-active={renderPopoverOpen || undefined}
          aria-label="渲染与流体风格切换"
          title={`渲染风格：${formatRenderStyleSummary({
            terrainRenderMode: config.terrainRenderMode,
            smoothMeshAlgorithm: resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm),
            blockyRenderAlgorithm: resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm),
            fluidRenderStyle: resolveFluidRenderStyle(config.fluidRenderStyle),
          })} (点击打开菜单 / 长按右键圆环)`}
          onClick={(e) => {
            e.currentTarget.blur();
            setRenderPopoverOpen((v) => !v);
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'material']))}
          className={`h-8 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
            iconOnlyMode ? 'w-8 px-0' : 'px-2'
          } ${
            renderPopoverOpen
              ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100'
              : 'border-cyan-500/45 bg-[#0d1322] text-cyan-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5 shrink-0" />
          {!iconOnlyMode && <span className="whitespace-nowrap">渲染</span>}
        </button>

        {renderPopoverOpen && (
          <div
            data-testid="mobile-render-style-menu"
            className="fixed bottom-12 right-2 z-30 w-80 max-w-[94vw] max-h-[65dvh] overflow-y-auto rounded-sm border border-cyan-500/50 bg-[#090d18] p-2.5 shadow-2xl space-y-2"
          >
            <RenderStyleControls
              config={config}
              onUpdateConfig={onUpdateConfig}
              requireInputUnlock
              compact
              testIdPrefix="mobile-dock-render"
            />
            <div className="pt-1 border-t border-slate-800 flex justify-end">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setRenderPopoverOpen(false)}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger']))}
                className="px-2.5 py-1 rounded-xs border border-slate-700 bg-[#0d1322] text-[10px] text-slate-300 cursor-pointer"
              >
                关闭
              </button>
            </div>
          </div>
        )}

        <button
          type="button"
          tabIndex={-1}
          title={`轮换界面主题（当前：${getUiLayoutLabel(uiLayoutMode)}）[F4]`}
          aria-label="切换视图主题"
          onClick={(e) => {
            e.currentTarget.blur();
            onChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode]);
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout']))}
          className={`h-8 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
            iconOnlyMode ? 'w-8 px-0' : 'px-2'
          } border-slate-700/80 bg-[#0d1322] text-cyan-300`}
        >
          <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
          {!iconOnlyMode && <span>主题</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="mobile-inspector-sheet-btn"
          data-active={activeSheet === 'inspector' || rightTab !== null || undefined}
          title="打开科学检查器面板"
          aria-label="面板"
          onClick={(e) => {
            e.currentTarget.blur();
            if (activeSheet === 'inspector') {
              onChangeActiveSheet(null);
            } else {
              if (!rightTab) onSelectRightTab('system');
              onChangeActiveSheet('inspector');
            }
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'layout']))}
          className={`h-8 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer shrink-0 ${
            iconOnlyMode ? 'w-8 px-0' : 'px-2'
          } ${
            activeSheet === 'inspector' || rightTab !== null
              ? 'border-teal-400 bg-teal-950/75 text-teal-100'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200'
          }`}
        >
          <FlaskConical className="w-3.5 h-3.5 text-teal-400 shrink-0" />
          {!iconOnlyMode && <span>面板</span>}
        </button>
      </div>
    </footer>
  );
};

/**
 * High-density Mobile Manipulation Widget Deck (12+ live controls including Planet Zoom slider).
 * Sits transparently below the compact top bar without shrinking the 1:1 square planet viewport.
 * All numeric inputs lock OS virtual keyboard by default until explicitly unlocked.
 */
export const MobileControlWidgetRack: React.FC<
  Pick<
    MobileWorkspaceShellProps,
    | 'telemetry'
    | 'config'
    | 'iconOnlyMode'
    | 'widgetRackOpen'
    | 'onToggleWidgetRack'
    | 'onUpdateConfig'
    | 'onChangeLocomotionMode'
    | 'onClearWater'
    | 'onFocusCamera'
    | 'onResetPlanet'
    | 'onChangeCameraZoomNorm'
    | 'onNudgeCameraZoom'
    | 'onLevelHorizon'
  >
> = ({
  telemetry,
  config,
  iconOnlyMode = true,
  widgetRackOpen = true,
  onToggleWidgetRack,
  onUpdateConfig,
  onChangeLocomotionMode,
  onClearWater,
  onFocusCamera,
  onResetPlanet,
  onChangeCameraZoomNorm,
  onNudgeCameraZoom,
  onLevelHorizon,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!widgetRackOpen) return null;

  const zoomPct = Math.round((telemetry.cameraZoomNorm ?? 0.45) * 100);
  const zoomDistLabel =
    telemetry.cameraZoomDistM >= 1000 || telemetry.cameraZoomDistM < 0.01
      ? telemetry.cameraZoomDistM.toExponential(1).replace('+', '')
      : telemetry.cameraZoomDistM.toFixed(1);

  return (
    <section
      data-testid="mobile-control-widget-rack"
      className="relative z-[18] shrink-0 mx-1.5 mt-1.5 max-w-[820px] sm:mx-auto sm:w-[calc(100%-0.75rem)] rounded-sm border border-slate-700/75 bg-[#060a14]/86 backdrop-blur-sm shadow-xl text-slate-200 pointer-events-auto select-none"
    >
      {/* Always-Ready Compact Strip: 1. Planet Zoom, 2. Player Scale, 3. Brush Radius, 4. Expand 12-Widget Grid */}
      <div className="px-2 py-1 flex items-center gap-2 flex-wrap sm:flex-nowrap">
        {/* Widget 1: Planet Camera Zoom Slider */}
        <div
          className="flex items-center gap-1 min-w-[138px] flex-1"
          data-testid="mobile-widget-planet-zoom"
        >
          <button
            type="button"
            tabIndex={-1}
            title="拉远星球"
            aria-label="拉远星球"
            onClick={() => onNudgeCameraZoom?.(1.8)}
            className="w-6 h-6 rounded-xs border border-slate-700/80 bg-[#0b101d] text-slate-300 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ZoomOut className="w-3 h-3" />
          </button>
          <div className="flex-1 min-w-[54px]">
            <SmartRangeSlider
              value={zoomPct}
              min={0}
              max={100}
              step={1}
              integer
              title="星球视距缩放"
              unit="%"
              ariaLabel="星球缩放"
              testId="mobile-planet-zoom-slider"
              accentColor="#22d3ee"
              onChangeValue={(v) => onChangeCameraZoomNorm?.(v / 100)}
            />
          </div>
          <button
            type="button"
            tabIndex={-1}
            title="放大聚焦星球"
            aria-label="放大星球"
            onClick={() => onNudgeCameraZoom?.(-1.8)}
            className="w-6 h-6 rounded-xs border border-slate-700/80 bg-[#0b101d] text-cyan-300 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <ZoomIn className="w-3 h-3" />
          </button>
          <span className="font-mono-tabular text-[9.5px] text-cyan-200 w-10 text-right shrink-0">
            {zoomDistLabel}m
          </span>
        </div>

        {/* Widget 2: Player Scale Quick Log Slider */}
        <div
          className="flex items-center gap-1 min-w-[116px] flex-1"
          data-testid="mobile-widget-player-scale"
        >
          <Footprints className="w-3 h-3 text-emerald-400 shrink-0" />
          <div className="flex-1 min-w-[50px]">
            <SmartRangeSlider
              value={config.playerScale}
              min={1e-7}
              max={1e6}
              scale="log"
              title="角色缩放尺度"
              unit="×"
              ariaLabel="角色大小"
              testId="mobile-player-scale-slider"
              accentColor="#34d399"
              presets={QUICK_SCALE_CHIPS}
              onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
            />
          </div>
          <span className="font-mono-tabular text-[9.5px] text-emerald-200 w-10 text-right shrink-0">
            {formatPlayerScaleLabel(config.playerScale)}×
          </span>
        </div>

        {/* Widget 3: Brush Radius Quick Log Slider */}
        <div
          className="flex items-center gap-1 min-w-[112px] flex-1"
          data-testid="mobile-widget-brush-radius"
        >
          <Hammer className="w-3 h-3 text-amber-400 shrink-0" />
          <div className="flex-1 min-w-[46px]">
            <SmartRangeSlider
              value={config.brushRadius}
              min={Math.max(
                1e-8,
                Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)),
              )}
              max={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
              scale="log"
              title="笔刷作用半径"
              unit="m"
              ariaLabel="笔刷半径"
              testId="mobile-brush-radius-slider"
              accentColor="#fbbf24"
              onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
            />
          </div>
          <span className="font-mono-tabular text-[9.5px] text-amber-200 w-9 text-right shrink-0">
            {config.brushRadius.toPrecision(2)}m
          </span>
        </div>

        {/* Expand / Collapse Full 12-Widget Grid + Hide Rack */}
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-widget-rack-expand-btn"
            aria-expanded={expanded}
            title={expanded ? '折叠移动操控微件网格' : '展开全部 12 项移动操控微件'}
            onClick={() => setExpanded((v) => !v)}
            className={`h-6 px-1.5 rounded-xs border text-[9.5px] font-mono-tabular flex items-center gap-1 cursor-pointer ${
              expanded
                ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100'
                : 'border-slate-700 bg-[#0b101d] text-slate-200'
            }`}
          >
            <Layers className="w-3 h-3 text-cyan-400 shrink-0" />
            <span>12</span>
            {expanded ? (
              <ChevronUp className="w-3 h-3 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 shrink-0" />
            )}
          </button>

          {onToggleWidgetRack && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="隐藏操控微件栏"
              title="隐藏微件栏（底部栏可随时重新开启）"
              onClick={onToggleWidgetRack}
              className="w-6 h-6 rounded-xs border border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Expanded 12-Widget Grid (All Numeric Inputs Locked Against Accidental IME Popup) */}
      {expanded && (
        <div
          data-testid="mobile-widget-rack-expanded"
          className="absolute top-full left-0 right-0 mt-1 z-30 rounded-sm border border-slate-700/90 bg-[#060a14]/96 backdrop-blur-md shadow-2xl px-2 pb-2 pt-1.5 max-h-[54dvh] overflow-y-auto grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 text-[10px]"
        >
          {/* 1. Planet Camera Zoom (CAD + Lock) */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-cyan-300 font-medium">
              <span className="flex items-center gap-1">
                <ZoomIn className="w-3 h-3" />
                <span>{iconOnlyMode ? '缩放' : '星球缩放'}</span>
              </span>
              <span className="font-mono-tabular">{zoomPct}%</span>
            </div>
            <NumericCadInput
              value={zoomPct}
              minValid={0}
              maxValid={100}
              integer
              unit="%"
              ariaLabel="星球视距缩放"
              testId="mobile-cad-zoom"
              sliderMin={0}
              sliderMax={100}
              sliderStep={1}
              requireInputUnlock
              onChangeValue={(v) => onChangeCameraZoomNorm?.(v / 100)}
            />
          </div>

          {/* 2. Player Scale */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-emerald-300 font-medium">
              <span className="flex items-center gap-1">
                <Footprints className="w-3 h-3" />
                <span>{iconOnlyMode ? '尺度' : '角色尺度'}</span>
              </span>
              <span className="font-mono-tabular">
                {formatPlayerScaleLabel(config.playerScale)}×
              </span>
            </div>
            <NumericCadInput
              value={config.playerScale}
              minValid={MIN_PLAYER_SCALE}
              maxValid={MAX_PLAYER_SCALE}
              unit="×"
              ariaLabel="角色大小"
              testId="mobile-cad-scale"
              sliderScale="log"
              sliderMin={1e-7}
              sliderMax={1e6}
              presets={QUICK_SCALE_CHIPS}
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
            />
          </div>

          {/* 3. Brush Radius */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-amber-300 font-medium">
              <span className="flex items-center gap-1">
                <Hammer className="w-3 h-3" />
                <span>{iconOnlyMode ? '半径' : '笔刷半径'}</span>
              </span>
              <span className="font-mono-tabular">{config.brushRadius.toPrecision(2)}m</span>
            </div>
            <NumericCadInput
              value={config.brushRadius}
              minValid={1e-9}
              unit="m"
              ariaLabel="笔刷半径"
              testId="mobile-cad-radius"
              sliderScale="log"
              sliderMin={Math.max(
                1e-8,
                Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)),
              )}
              sliderMax={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
            />
          </div>

          {/* 4. Brush Strength */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-orange-300 font-medium">
              <span>{iconOnlyMode ? '强度' : '笔刷强度'}</span>
              <span className="font-mono-tabular">{config.brushStrength.toFixed(2)}</span>
            </div>
            <NumericCadInput
              value={config.brushStrength}
              minValid={0.01}
              ariaLabel="笔刷强度"
              testId="mobile-cad-strength"
              sliderMin={0.1}
              sliderMax={6}
              sliderStep={0.05}
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
            />
          </div>

          {/* 5. Gravity Multiplier */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-sky-300 font-medium">
              <span className="flex items-center gap-1">
                <Magnet className="w-3 h-3" />
                <span>{iconOnlyMode ? '重力' : '重力倍率'}</span>
              </span>
              <span className="font-mono-tabular">{config.gravityScale.toFixed(2)}g</span>
            </div>
            <NumericCadInput
              value={config.gravityScale}
              unit="g"
              ariaLabel="引力系数"
              testId="mobile-cad-gravity"
              sliderMin={0}
              sliderMax={4}
              sliderStep={0.05}
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
            />
          </div>

          {/* 6. Sun Elevation */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-yellow-300 font-medium">
              <span className="flex items-center gap-1">
                <Sun className="w-3 h-3" />
                <span>{iconOnlyMode ? '仰角' : '日照仰角'}</span>
              </span>
              <span className="font-mono-tabular">{Math.round(config.sunElevationDeg)}°</span>
            </div>
            <NumericCadInput
              value={config.sunElevationDeg}
              unit="°"
              ariaLabel="太阳高度角"
              testId="mobile-cad-sun-elev"
              sliderMin={-90}
              sliderMax={90}
              sliderStep={1}
              integer
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ sunElevationDeg: v })}
            />
          </div>

          {/* 7. Sun Azimuth */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-amber-200 font-medium">
              <span className="flex items-center gap-1">
                <Compass className="w-3 h-3" />
                <span>{iconOnlyMode ? '方位' : '日照方位'}</span>
              </span>
              <span className="font-mono-tabular">{Math.round(config.sunAzimuthDeg)}°</span>
            </div>
            <NumericCadInput
              value={config.sunAzimuthDeg}
              unit="°"
              ariaLabel="太阳方位角"
              testId="mobile-cad-sun-az"
              sliderMin={0}
              sliderMax={360}
              sliderStep={1}
              integer
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ sunAzimuthDeg: v })}
            />
          </div>

          {/* 8. Camera FOV */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-indigo-300 font-medium">
              <span className="flex items-center gap-1">
                <Camera className="w-3 h-3" />
                <span>{iconOnlyMode ? 'FOV' : '视角广角'}</span>
              </span>
              <span className="font-mono-tabular">{Math.round(config.perspectiveFov)}°</span>
            </div>
            <NumericCadInput
              value={config.perspectiveFov}
              minValid={15}
              maxValid={125}
              integer
              unit="°"
              ariaLabel="相机FOV"
              testId="mobile-cad-fov"
              sliderMin={18}
              sliderMax={115}
              sliderStep={1}
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
            />
          </div>

          {/* 9. Movement Speed Multiplier */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="flex items-center justify-between text-teal-300 font-medium">
              <span className="flex items-center gap-1">
                <Wind className="w-3 h-3" />
                <span>{iconOnlyMode ? '航速' : '移速倍率'}</span>
              </span>
              <span className="font-mono-tabular">{(config.fpsSpeedMult ?? 1).toFixed(2)}×</span>
            </div>
            <NumericCadInput
              value={config.fpsSpeedMult ?? 1}
              minValid={0.05}
              maxValid={10}
              unit="×"
              ariaLabel="移速倍率"
              testId="mobile-cad-speed"
              sliderMin={0.1}
              sliderMax={5}
              sliderStep={0.05}
              requireInputUnlock
              onChangeValue={(v) => onUpdateConfig({ fpsSpeedMult: v })}
            />
          </div>

          {/* 10. Locomotion 3-Mode Quick Widget */}
          <div data-radial-group="locomotion" className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1.5 space-y-1">
            <div className="text-emerald-300 font-medium">
              {iconOnlyMode ? '机动' : '机动模式'}
            </div>
            <div className="grid grid-cols-3 gap-0">
              {LOCOMOTION_MODES.map((m) => {
                const active = (config.locomotionMode ?? 'walk_jetpack') === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    tabIndex={-1}
                    data-active={active || undefined}
                    title={m.label}
                    aria-label={m.label}
                    onClick={() => onChangeLocomotionMode(m.id)}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'camera']))}
                    className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/80 text-white'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300'
                    }`}
                  >
                    {m.id === 'walk_jetpack' ? (
                      <Footprints className="w-3.5 h-3.5" />
                    ) : m.id === 'vector_flight' ? (
                      <Wind className="w-3.5 h-3.5" />
                    ) : (
                      <Axis3d className="w-3.5 h-3.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 11. 7-Material Micro Swatch Widget */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1 space-y-1">
            <div className="text-slate-300 font-medium">
              {iconOnlyMode ? '材质' : '体素材质'}
            </div>
            <div className="grid grid-cols-7 gap-0">
              {EDITOR_MATERIALS.map((mat) => {
                const active = config.material === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    tabIndex={-1}
                    data-active={active || undefined}
                    title={mat.label}
                    aria-label={mat.label}
                    onClick={() => onUpdateConfig({ material: mat.id })}
                    {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                    className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                      active ? 'border-emerald-400 bg-slate-800' : 'border-slate-800 bg-[#0d1322]'
                    }`}
                  >
                    <span
                      data-btn-swatch="true"
                      className="w-3 h-3 rounded-[1px]"
                      style={{ backgroundColor: mat.swatch }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* 12. Quick Simulation & World Action Cluster */}
          <div className="rounded-xs border border-slate-800 bg-[#090e1a]/90 p-1 space-y-1">
            <div className="text-sky-300 font-medium">
              {iconOnlyMode ? '操控' : '物理/环境'}
            </div>
            <div className="grid grid-cols-5 gap-0">
              <button
                type="button"
                tabIndex={-1}
                data-active={config.voxelEdges || undefined}
                title={`体素描边：${config.voxelEdges ? '开' : '关'}`}
                aria-label="体素描边"
                onClick={() => onUpdateConfig({ voxelEdges: !config.voxelEdges })}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'planet_scale']))}
                className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                  config.voxelEdges
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-400'
                }`}
              >
                <Box className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-radial-group="overlay"
                data-active={config.terrainOverlay !== 'material' || undefined}
                title="物理场着色轮切 [T · 长按/右键展开圆环]"
                aria-label="物理场着色"
                onClick={() =>
                  onUpdateConfig({
                    terrainOverlay: NEXT_OVERLAY_MODE[config.terrainOverlay],
                  })
                }
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'probe']))}
                className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                  config.terrainOverlay !== 'material'
                    ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-300'
                }`}
              >
                <Thermometer className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="清空水体"
                aria-label="清空水体"
                onClick={onClearWater}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'material']))}
                className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-cyan-300 flex items-center justify-center cursor-pointer"
              >
                <Droplets className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="聚焦准星区域 [F]"
                aria-label="聚焦区域"
                onClick={onFocusCamera}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera']))}
                className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-sky-300 flex items-center justify-center cursor-pointer"
              >
                <Focus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="随机重置星球"
                aria-label="随机重置"
                onClick={onResetPlanet}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'cosmos_scale']))}
                className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-amber-300 flex items-center justify-center cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-0">
              <button
                type="button"
                tabIndex={-1}
                data-testid="mobile-orbit-unlock-btn"
                aria-pressed={Boolean(config.orbitCameraUnlocked)}
                data-active={config.orbitCameraUnlocked || undefined}
                title={config.orbitCameraUnlocked ? '极点已解锁 (360°环绕)' : '环绕极点解锁'}
                aria-label="环绕极点解锁"
                onClick={() =>
                  onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked })
                }
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'cosmos_scale']))}
                className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                  config.orbitCameraUnlocked
                    ? 'border-cyan-400 bg-cyan-950/80 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-300'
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
                data-testid="mobile-smart-cam-btn"
                aria-pressed={config.smartCameraEnabled ?? true}
                data-active={(config.smartCameraEnabled ?? true) || undefined}
                title="智能防遮挡相机"
                aria-label="智能相机"
                onClick={() =>
                  onUpdateConfig({ smartCameraEnabled: !(config.smartCameraEnabled ?? true) })
                }
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'planet_scale']))}
                className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                  (config.smartCameraEnabled ?? true)
                    ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-400'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="mobile-gyro-hud-btn"
                aria-pressed={config.showGyroscopeHud ?? true}
                data-active={(config.showGyroscopeHud ?? true) || undefined}
                title="陀螺仪姿态仪"
                aria-label="陀螺仪姿态仪"
                onClick={() =>
                  onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) })
                }
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'camera']))}
                className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                  (config.showGyroscopeHud ?? true)
                    ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-400'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="mobile-level-horizon-btn"
                title="平视归正地平线"
                aria-label="平视归正"
                onClick={() => onLevelHorizon?.()}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera']))}
                className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-emerald-300 flex items-center justify-center cursor-pointer"
              >
                <Crosshair className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

export const MobileWorkspaceSheets: React.FC<MobileWorkspaceShellProps> = ({
  telemetry,
  config,
  tools,
  activeTool,
  benchmarks,
  rightTab,
  touchEnabled,
  uiLayoutMode,
  iconOnlyMode = false,
  mapsOpen,
  directorOpen,
  directorPreviewing,
  kidSafeGuard,
  newTabUrl,
  activeSheet,
  onChangeActiveSheet,
  onSelectRightTab,
  onSelectTool,
  onUpdateConfig,
  onChangeLocomotionMode,
  onVirtualOrthoChange,
  onChangeUiLayoutMode,
  onToggleIconOnlyMode,
  onToggleDirector,
  onQuickScreenshot,
  onPrepareNewTab,
  onOpenSeedModal,
  onToggleMaps,
  onToggleTouch,
  onClearWater,
  onResetPlanet,
  onPause,
  onReselectLanding,
  onFocusCamera,
  onStopDirectorPreview,
  fullscreenMode = 'off',
  onToggleFullscreen,
  onOpenShare,
  onOpenBrowserSettings,
  legendNode,
  inspectorContent,
}) => {
  const [menuTab, setMenuTab] = useState<MenuTabId>('camera');
  const [toolFilter, setToolFilter] = useState<'all' | ToolGroup>('all');

  const customCount = useMemo(
    () => tools.filter((t) => t.group === 'custom').length,
    [tools],
  );

  const filteredTools = useMemo(() => {
    if (toolFilter === 'all') return tools;
    return tools.filter((t) => t.group === toolFilter);
  }, [toolFilter, tools]);

  // If a rightTab was triggered via keyboard shortcut (e.g., F2/F3/C/J/U/F6) while mobile mode is active, show inspector drawer!
  const effectiveSheet: MobileSheetKind =
    activeSheet ?? (rightTab !== null ? 'inspector' : null);

  if (!effectiveSheet) return null;

  const closeSheet = () => {
    if (effectiveSheet === 'inspector') {
      onSelectRightTab(null);
    }
    onChangeActiveSheet(null);
  };

  return (
    <div
      data-testid="mobile-secondary-drawer-backdrop"
      className="fixed inset-0 z-40 bg-black/55 backdrop-blur-[2px] flex flex-col justify-end"
      onClick={closeSheet}
    >
      <div
        data-testid={`mobile-sheet-${effectiveSheet}`}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-h-[84dvh] rounded-t-xl border-t border-slate-700 bg-[#080c15] text-slate-200 shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Sheet Header */}
        <div className="shrink-0 h-11 px-3 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {effectiveSheet === 'menu' && (
              <>
                <Menu className="w-4 h-4 text-cyan-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  全功能二级菜单
                </span>
              </>
            )}
            {effectiveSheet === 'tools' && (
              <>
                <Hammer className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  工具箱与地质材质 ({tools.length})
                </span>
              </>
            )}
            {effectiveSheet === 'params' && (
              <>
                <Sliders className="w-4 h-4 text-sky-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  参数台与比例尺
                </span>
              </>
            )}
            {effectiveSheet === 'inspector' && (
              <>
                <FlaskConical className="w-4 h-4 text-teal-400 shrink-0" />
                <span className="font-display text-sm font-semibold text-white">
                  科学模块与检查器
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            tabIndex={-1}
            data-testid="mobile-sheet-close-btn"
            onClick={closeSheet}
            className="min-h-9 px-3 rounded-xs border border-slate-700 bg-[#080c15] text-xs text-slate-200 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>收起</span>
          </button>
        </div>

        {/* SHEET 1: FULL SECONDARY MENU (Zero Feature Loss) */}
        {effectiveSheet === 'menu' && (
          <>
            <div className="shrink-0 grid grid-cols-4 gap-1 p-2 border-b border-slate-800 bg-[#070b14]">
              {(
                [
                  { id: 'camera', label: '视角/机动' },
                  { id: 'geo', label: '地质/物理' },
                  { id: 'modules', label: '科学模块' },
                  { id: 'system', label: '录制/系统' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`mobile-menu-tab-${tab.id}`}
                  onClick={() => setMenuTab(tab.id)}
                  className={`min-h-10 px-2 rounded-xs border text-xs font-medium cursor-pointer transition-colors ${
                    menuTab === tab.id
                      ? 'border-cyan-400 bg-cyan-950/80 text-white'
                      : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-4">
              {menuTab === 'camera' && (
                <>
                  {/* Camera Context Actions */}
                  {(directorPreviewing ||
                    config.cameraMode === 'perspective' ||
                    config.cameraMode === 'compoundEye' ||
                    config.cameraMode === 'detail' ||
                    config.cameraMode === 'landing' ||
                    config.cameraMode === 'firstPerson') && (
                    <div className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5 space-y-2">
                      {directorPreviewing && (
                        <button
                          type="button"
                          onClick={onStopDirectorPreview}
                          className="w-full min-h-10 px-3 rounded-xs border border-rose-500/70 bg-rose-950/70 text-xs text-rose-100 flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Square className="w-3.5 h-3.5" />
                          <span>停止导演预览 [Esc]</span>
                        </button>
                      )}
                      {config.cameraMode === 'perspective' && (
                        <div className="flex items-center gap-2 text-xs">
                          <span className="text-indigo-300 shrink-0">透视 FOV</span>
                          <SmartRangeSlider
                            value={config.perspectiveFov}
                            min={18}
                            max={115}
                            step={1}
                            integer
                            title="透视视场角 FOV"
                            unit="°"
                            accentColor="#818cf8"
                            className="flex-1"
                            presets={[
                              { label: '24°长焦', value: 24 },
                              { label: '35°电影', value: 35 },
                              { label: '52°默认', value: 52 },
                              { label: '75°广角', value: 75 },
                              { label: '105°超广', value: 105 },
                            ]}
                            onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
                          />
                          <span className="font-mono-tabular text-indigo-200 w-9 text-right">
                            {Math.round(config.perspectiveFov)}°
                          </span>
                        </div>
                      )}
                      {config.cameraMode === 'compoundEye' && (
                        <CompoundEyeControls
                          compact
                          value={config.compoundEye}
                          telemetry={telemetry}
                          onChange={(compoundEye) => onUpdateConfig({ compoundEye })}
                        />
                      )}
                      <div className="grid grid-cols-2 gap-1.5">
                        {(config.cameraMode === 'detail' ||
                          config.cameraMode === 'perspective' ||
                          config.cameraMode === 'compoundEye') && (
                          <button
                            type="button"
                            onClick={() => {
                              onFocusCamera();
                              closeSheet();
                            }}
                            className="min-h-10 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-xs text-cyan-200 cursor-pointer whitespace-nowrap"
                          >
                            锁定/重置聚焦 [F]
                          </button>
                        )}
                        {config.cameraMode === 'landing' && (
                          <button
                            type="button"
                            onClick={() => {
                              onReselectLanding();
                              closeSheet();
                            }}
                            className="min-h-10 px-2 rounded-xs border border-emerald-500/60 bg-emerald-950/60 text-xs text-emerald-200 cursor-pointer whitespace-nowrap"
                          >
                            重选降落点 [R]
                          </button>
                        )}
                        {config.cameraMode === 'firstPerson' && (
                          <button
                            type="button"
                            onClick={() => onUpdateConfig({ cameraMode: 'explorer' })}
                            className="min-h-10 px-2 rounded-xs border border-sky-500/60 bg-sky-950/60 text-xs text-sky-200 cursor-pointer whitespace-nowrap"
                          >
                            切回第三人称
                          </button>
                        )}
                      </div>
                    </div>
                  )}

                  {/* All 7 Camera Modes */}
                  <section data-radial-group="camera" className="space-y-2">
                    <h3 className="text-[11px] font-semibold text-slate-400">
                      摄像机模式 [Tab]
                    </h3>
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5">
                      {CAMERA_MODES.map((m) => {
                        const active = config.cameraMode === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onUpdateConfig({ cameraMode: m.id })}
                            className={`min-h-11 p-2 rounded-xs border text-left flex flex-col justify-center cursor-pointer ${
                              active
                                ? 'border-sky-400 bg-sky-950/75 text-white'
                                : 'border-slate-800 bg-[#0d1322] text-slate-300'
                            }`}
                          >
                            <span className="text-xs font-medium">{m.label}</span>
                            {!iconOnlyMode && (
                              <span className="text-[10px] text-slate-400 truncate">
                                {m.desc}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* All 3 Locomotion Modes + XYZ Ortho Pad */}
                  <section data-radial-group="locomotion" className="space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-[11px] font-semibold text-slate-400">
                        角色机动模式 [H]
                      </h3>
                      <span className="text-[11px] font-mono-tabular text-emerald-300">
                        {formatSpeedMetric(telemetry.playerSpeedMs)}
                      </span>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {LOCOMOTION_MODES.map((m) => {
                        const active = (config.locomotionMode ?? 'walk_jetpack') === m.id;
                        return (
                          <button
                            key={m.id}
                            type="button"
                            onClick={() => onChangeLocomotionMode(m.id)}
                            className={`min-h-11 px-2 py-1.5 rounded-xs border text-xs flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                              active
                                ? 'border-cyan-400 bg-cyan-950/80 text-white'
                                : 'border-slate-800 bg-[#0d1322] text-slate-300'
                            }`}
                          >
                            {m.id === 'walk_jetpack' ? (
                              <Footprints className="w-3.5 h-3.5" />
                            ) : m.id === 'vector_flight' ? (
                              <Wind className="w-3.5 h-3.5" />
                            ) : (
                              <Axis3d className="w-3.5 h-3.5" />
                            )}
                            <span>{m.shortLabel}</span>
                          </button>
                        );
                      })}
                    </div>

                    {(config.locomotionMode ?? 'walk_jetpack') === 'xyz_ortho' && (
                      <div className="grid grid-cols-6 gap-1 pt-1">
                        {(
                          [
                            { label: '-X', v: [-1, 0, 0] },
                            { label: '+X', v: [1, 0, 0] },
                            { label: '-Y', v: [0, -1, 0] },
                            { label: '+Y', v: [0, 1, 0] },
                            { label: '-Z', v: [0, 0, -1] },
                            { label: '+Z', v: [0, 0, 1] },
                          ] as const
                        ).map((ax) => (
                          <button
                            key={ax.label}
                            type="button"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              onVirtualOrthoChange(ax.v[0], ax.v[1], ax.v[2]);
                            }}
                            onPointerUp={() => onVirtualOrthoChange(0, 0, 0)}
                            onPointerLeave={() => onVirtualOrthoChange(0, 0, 0)}
                            className="min-h-10 rounded-xs border border-amber-500/50 bg-amber-950/35 text-xs font-mono-tabular text-amber-200 cursor-pointer"
                          >
                            {ax.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </section>

                  {/* Player Scale */}
                  <section className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">无限角色大小 (10⁻⁷× ~ 10⁶×)</span>
                      <span className="font-mono-tabular text-cyan-300">
                        {formatPlayerScaleLabel(config.playerScale)}×
                      </span>
                    </div>
                    <NumericCadInput
                      value={config.playerScale}
                      minValid={MIN_PLAYER_SCALE}
                      maxValid={MAX_PLAYER_SCALE}
                      unit="×"
                      ariaLabel="角色大小"
                      sliderScale="log"
                      sliderMin={1e-7}
                      sliderMax={1e6}
                      presets={QUICK_SCALE_CHIPS}
                      className="w-full"
                      onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                    />
                  </section>
                </>
              )}

              {menuTab === 'geo' && (
                <>
                  {/* Telemetry Readout Grid */}
                  <section className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5 space-y-2 text-[11px] font-mono-tabular">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 items-center">
                      <select
                        value={config.coordSystem}
                        onChange={(e) =>
                          onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                        }
                        className="bg-[#080c15] border border-slate-700 rounded-xs px-2 h-8 text-cyan-300"
                      >
                        {COORD_SYSTEM_SPECS.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} · {s.shortName}
                          </option>
                        ))}
                      </select>
                      <div className="rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 truncate">
                        <span className="text-[9.5px] text-slate-400 mr-1.5">玩家</span>
                        <span className="text-slate-100">{telemetry.playerCoord.compact}</span>
                      </div>
                      <div className="rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 truncate">
                        <span className="text-[9.5px] text-slate-400 mr-1.5">准星</span>
                        <span className="text-teal-300">
                          {telemetry.hoveredCoord ? telemetry.hoveredCoord.compact : '悬停读取'}
                        </span>
                      </div>
                    </div>
                    <div className="grid grid-cols-4 gap-1.5 pt-1 border-t border-slate-800 text-center">
                      <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                        <span className="text-slate-500 block text-[9.5px]">海拔</span>
                        <span>{telemetry.altitude.toFixed(1)}m</span>
                      </div>
                      <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                        <span className="text-slate-500 block text-[9.5px]">温度</span>
                        <span className="text-amber-300">{telemetry.localTempC.toFixed(1)}°C</span>
                      </div>
                      <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                        <span className="text-slate-500 block text-[9.5px]">气压</span>
                        <span className="text-cyan-200">{telemetry.localPressureAtm.toFixed(2)}atm</span>
                      </div>
                      <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                        <span className="text-slate-500 block text-[9.5px]">水/熔/汽</span>
                        <span className="text-cyan-300">
                          {Math.round(telemetry.waterParticles)}/{Math.round(telemetry.magmaParticles)}/{Math.round(telemetry.steamParticles)}
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Simulation & Render Toggles */}
                  <section
                    className={`grid gap-2 ${
                      iconOnlyMode
                        ? 'grid-cols-4'
                        : 'grid-cols-2 sm:grid-cols-4'
                    }`}
                  >
                    <button
                      type="button"
                      title="方块化体素 [V]"
                      aria-label="方块化体素"
                      onClick={() =>
                        onUpdateConfig({
                          terrainRenderMode:
                            config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                        })
                      }
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.terrainRenderMode === 'blocky'
                          ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Box className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">方块化 [V]</span>}
                    </button>

                    {(() => {
                      const { enabled, total } = countEnabledSubsystems(config.simSubsystems);
                      const partialPaused = !config.simPaused && enabled < total;
                      return (
                        <button
                          type="button"
                          title={config.simPaused ? '恢复模拟 [K]' : `冻结模拟 [K] (活跃 ${enabled}/${total})`}
                          aria-label={config.simPaused ? '恢复模拟' : '冻结模拟'}
                          onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
                          className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                            config.simPaused
                              ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                              : partialPaused
                                ? 'border-cyan-400/80 bg-cyan-950/60 text-cyan-100'
                                : 'border-slate-800 bg-[#0d1322] text-slate-200'
                          }`}
                        >
                          {config.simPaused ? (
                            <Play className="w-4 h-4 shrink-0" />
                          ) : (
                            <Pause className="w-4 h-4 shrink-0" />
                          )}
                          {!iconOnlyMode && (
                            <span className="truncate">
                              {config.simPaused
                                ? '恢复 [K]'
                                : partialPaused
                                  ? `局部 ${enabled}/${total}`
                                  : '冻结 [K]'}
                            </span>
                          )}
                        </button>
                      );
                    })()}

                    <button
                      type="button"
                      title="牛顿引力场 [G]"
                      aria-label="牛顿引力场"
                      onClick={() =>
                        onUpdateConfig({ showGravityVectors: !config.showGravityVectors })
                      }
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.showGravityVectors
                          ? 'border-sky-400 bg-sky-950/70 text-sky-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Magnet className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">引力场 [G]</span>}
                    </button>

                    <button
                      type="button"
                      title="三维经纬网"
                      aria-label="三维经纬网"
                      onClick={() =>
                        onUpdateConfig({ showCoordGrid: !config.showCoordGrid })
                      }
                      className={`min-h-10 px-2 rounded-xs border text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                        config.showCoordGrid
                          ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Grid className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">经纬网</span>}
                    </button>
                  </section>

                  {/* Explicit Render Style & Multiphase Fluid Selectors */}
                  <section className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5">
                    <RenderStyleControls
                      config={config}
                      onUpdateConfig={onUpdateConfig}
                      planetRadius={telemetry.planetRadius}
                      requireInputUnlock
                      testIdPrefix="mobile-geo-render"
                    />
                  </section>

                  {/* Terrain Overlay Field */}
                  <section data-radial-group="overlay" className="space-y-2">
                    <h3 className="text-[11px] font-semibold text-slate-400 flex items-center gap-1.5">
                      <Thermometer className="w-3.5 h-3.5 text-amber-400" />
                      <span>地形表面着色场 [T]</span>
                    </h3>
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {OVERLAY_OPTIONS.map((ov) => (
                        <button
                          key={ov.id}
                          type="button"
                          onClick={() => onUpdateConfig({ terrainOverlay: ov.id })}
                          className={`min-h-10 px-2 rounded-xs border text-xs cursor-pointer ${
                            config.terrainOverlay === ov.id
                              ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                              : 'border-slate-800 bg-[#0d1322] text-slate-300'
                          }`}
                        >
                          {ov.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* World Actions */}
                  <section className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        onClearWater();
                        closeSheet();
                      }}
                      className="min-h-11 px-3 rounded-xs border border-slate-700 bg-[#0d1322] text-xs text-cyan-200 cursor-pointer"
                    >
                      排空水体
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetPlanet();
                        closeSheet();
                      }}
                      className="min-h-11 px-3 rounded-xs border border-slate-700 bg-[#0d1322] text-xs text-amber-200 cursor-pointer"
                    >
                      随机重置星球
                    </button>
                  </section>
                </>
              )}

              {menuTab === 'modules' && (
                <section
                  className={`grid gap-1.5 ${
                    iconOnlyMode
                      ? 'grid-cols-4 sm:grid-cols-8'
                      : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                  }`}
                >
                  <button
                    type="button"
                    title="全景地图与星球剖面 [N] · 多投影地质图、等高线、温度图与横剖面"
                    aria-label="全景地图与星球剖面"
                    onClick={() => {
                      onChangeActiveSheet(null);
                      onToggleMaps();
                    }}
                    className={`min-h-12 p-2.5 rounded-xs border flex items-center cursor-pointer ${
                      iconOnlyMode ? 'justify-center' : 'justify-between gap-2 text-left'
                    } ${
                      mapsOpen
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-200 hover:border-cyan-400/70'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <MapIcon className="w-4 h-4 text-cyan-400 shrink-0" />
                      {!iconOnlyMode && (
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">全景地图 [N]</div>
                          <div className="text-[10px] text-slate-400 truncate">
                            多投影与横剖面
                          </div>
                        </div>
                      )}
                    </div>
                    {!iconOnlyMode && <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                  </button>

                  {INSPECTOR_TABS.map((item) => {
                    const active = rightTab === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={`${item.label} · ${item.desc}`}
                        aria-label={item.label}
                        onClick={() => {
                          onSelectRightTab(item.id);
                          onChangeActiveSheet('inspector');
                        }}
                        className={`min-h-12 p-2.5 rounded-xs border flex items-center cursor-pointer ${
                          iconOnlyMode ? 'justify-center relative' : 'justify-between gap-2 text-left'
                        } ${
                          active
                            ? item.accent
                            : 'border-slate-800 bg-[#0d1322] text-slate-200 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {item.icon}
                          {!iconOnlyMode && (
                            <div className="min-w-0">
                              <div className="text-xs font-medium truncate">
                                {item.shortLabel}
                                {item.id === 'survey' && benchmarks.length > 0
                                  ? ` (${benchmarks.length})`
                                  : ''}
                              </div>
                              <div className="text-[10px] text-slate-400 truncate">
                                {item.desc}
                              </div>
                            </div>
                          )}
                        </div>
                        {!iconOnlyMode && <ChevronRight className="w-3.5 h-3.5 text-slate-500 shrink-0" />}
                      </button>
                    );
                  })}
                </section>
              )}

              {menuTab === 'system' && (
                <section className="space-y-3">
                  <div
                    className={`grid gap-2 ${
                      iconOnlyMode
                        ? 'grid-cols-4 sm:grid-cols-8'
                        : 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4'
                    }`}
                  >
                    {onToggleIconOnlyMode && (
                      <button
                        type="button"
                        title={iconOnlyMode ? '关闭无字模式 [F8]' : '开启无字仅图标模式 [F8]'}
                        aria-label="无字仅图标模式"
                        onClick={onToggleIconOnlyMode}
                        className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                          iconOnlyMode
                            ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                            : 'border-slate-800 bg-[#0d1322] text-slate-200'
                        }`}
                      >
                        {iconOnlyMode ? <Eye className="w-4 h-4 shrink-0" /> : <EyeOff className="w-4 h-4 shrink-0" />}
                        {!iconOnlyMode && <span className="truncate">无字模式 [F8]</span>}
                      </button>
                    )}

                    <button
                      type="button"
                      title={`轮换至：${getUiLayoutLabel(NEXT_UI_LAYOUT_MODE[uiLayoutMode])} [F4]`}
                      aria-label="切换视图主题"
                      onClick={() => {
                        onChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode]);
                        closeSheet();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-xs text-cyan-100 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <LayoutGrid className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && (
                        <span className="truncate">
                          切{getUiLayoutLabel(NEXT_UI_LAYOUT_MODE[uiLayoutMode]).slice(0, 4)} [F4]
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      title="导演录制 [F9]"
                      aria-label="导演录制"
                      onClick={() => {
                        closeSheet();
                        onToggleDirector();
                      }}
                      className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                        directorOpen
                          ? 'border-rose-400 bg-rose-950/70 text-rose-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Clapperboard className="w-4 h-4 text-rose-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">导演录制 [F9]</span>}
                    </button>

                    <button
                      type="button"
                      title="纯净截屏 [F10]"
                      aria-label="纯净截屏"
                      onClick={() => {
                        closeSheet();
                        onQuickScreenshot();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Aperture className="w-4 h-4 text-sky-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">截屏 [F10]</span>}
                    </button>

                    <button
                      type="button"
                      title="种子与存档 [B]"
                      aria-label="种子与存档"
                      onClick={() => {
                        closeSheet();
                        onOpenSeedModal();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Sliders className="w-4 h-4 text-emerald-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">种子存档 [B]</span>}
                    </button>

                    <button
                      type="button"
                      title={`触屏摇杆：${touchEnabled ? '开' : '关'}`}
                      aria-label="触屏摇杆"
                      onClick={onToggleTouch}
                      className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                        touchEnabled
                          ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                          : 'border-slate-800 bg-[#0d1322] text-slate-200'
                      }`}
                    >
                      <Hand className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">触屏:{touchEnabled ? '开' : '关'}</span>}
                    </button>

                    <button
                      type="button"
                      title={config.muted ? '已静音 [M]' : '声音开 [M]'}
                      aria-label="声音开关"
                      onClick={() => onUpdateConfig({ muted: !config.muted })}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      {config.muted ? (
                        <VolumeX className="w-4 h-4 shrink-0" />
                      ) : (
                        <Volume2 className="w-4 h-4 shrink-0" />
                      )}
                      {!iconOnlyMode && <span className="truncate">{config.muted ? '静音' : '声音'}</span>}
                    </button>

                    <a
                      href={newTabUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="新标签页打开"
                      aria-label="新标签页打开"
                      onPointerDown={onPrepareNewTab}
                      onClick={onPrepareNewTab}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2"
                    >
                      <ExternalLink className="w-4 h-4 text-sky-400 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">新标签页</span>}
                    </a>

                    {onOpenShare && (
                      <button
                        type="button"
                        data-testid="mobile-sheet-share-btn"
                        title="智能软件分享 / 复制应用与种子链接"
                        aria-label="智能软件分享"
                        onClick={() => {
                          closeSheet();
                          onOpenShare();
                        }}
                        className="min-h-11 px-2.5 rounded-xs border border-sky-500/60 bg-sky-950/50 text-xs text-sky-100 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Share2 className="w-4 h-4 text-sky-300 shrink-0" />
                        {!iconOnlyMode && <span className="truncate">智能分享</span>}
                      </button>
                    )}

                    {onToggleFullscreen && (
                      <button
                        type="button"
                        data-testid="mobile-sheet-fullscreen-btn"
                        title={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏沉浸视口'}
                        aria-label={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}
                        onClick={() => {
                          closeSheet();
                          onToggleFullscreen();
                        }}
                        className={`min-h-11 px-2.5 rounded-xs border text-xs flex items-center justify-center gap-2 cursor-pointer ${
                          fullscreenMode !== 'off'
                            ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                            : 'border-slate-800 bg-[#0d1322] text-emerald-200'
                        }`}
                      >
                        {fullscreenMode !== 'off' ? (
                          <Minimize2 className="w-4 h-4 text-emerald-300 shrink-0" />
                        ) : (
                          <Maximize2 className="w-4 h-4 text-emerald-300 shrink-0" />
                        )}
                        {!iconOnlyMode && (
                          <span className="truncate">
                            {fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}
                          </span>
                        )}
                      </button>
                    )}

                    {onOpenBrowserSettings && (
                      <button
                        type="button"
                        data-testid="mobile-sheet-browser-adapt-btn"
                        title="浏览器精密适配专题设置"
                        aria-label="浏览器精密适配"
                        onClick={() => {
                          onOpenBrowserSettings();
                          onChangeActiveSheet('inspector');
                        }}
                        className="min-h-11 px-2.5 rounded-xs border border-cyan-500/50 bg-cyan-950/40 text-xs text-cyan-100 flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <ShieldCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                        {!iconOnlyMode && <span className="truncate">浏览器适配</span>}
                      </button>
                    )}

                    <button
                      type="button"
                      title="暂停菜单 [P]"
                      aria-label="暂停菜单"
                      onClick={() => {
                        closeSheet();
                        onPause();
                      }}
                      className="min-h-11 px-2.5 rounded-xs border border-slate-800 bg-[#0d1322] text-xs text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <Pause className="w-4 h-4 shrink-0" />
                      {!iconOnlyMode && <span className="truncate">暂停 [P]</span>}
                    </button>
                  </div>

                  {/* PWA Install, Update Check & Offline Indicator */}
                  <div className="rounded-xs border border-slate-800 bg-[#0b101d] p-2.5 grid grid-cols-2 sm:grid-cols-3 gap-2 items-center">
                    <OfflineIndicator iconOnly={iconOnlyMode} />
                    <AppUpdateControl iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                    <PWAInstallButton iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
                  </div>
                </section>
              )}
            </div>
          </>
        )}

        {/* SHEET 2: TOOLS & MATERIALS DRAWER */}
        {effectiveSheet === 'tools' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {/* Group filter in responsive multi-column grid */}
            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1">
              {TOOL_GROUPS.map((grp) => {
                if (grp.id === 'custom' && customCount === 0) return null;
                const active = toolFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    onClick={() => setToolFilter(grp.id)}
                    className={`min-h-9 px-2 rounded-xs border text-xs whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    {grp.label}
                  </button>
                );
              })}
              <button
                type="button"
                title="工具工坊"
                aria-label="工具工坊"
                onClick={() => {
                  onSelectRightTab('studio');
                  onChangeActiveSheet('inspector');
                }}
                className="min-h-9 px-2 rounded-xs border border-sky-500/60 bg-sky-950/60 text-xs text-sky-200 flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                {!iconOnlyMode && <span>工坊</span>}
              </button>
            </div>

            {/* Tools Grid */}
            <div
              data-radial-group="tools"
              className={`grid gap-1.5 ${
                iconOnlyMode
                  ? 'grid-cols-5 sm:grid-cols-8'
                  : 'grid-cols-3 sm:grid-cols-5'
              }`}
            >
              {filteredTools.map((tool) => {
                const active = config.tool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    title={`${tool.name} · ${tool.desc}`}
                    aria-label={tool.name}
                    onClick={() => {
                      onSelectTool(tool);
                      closeSheet();
                    }}
                    className={`min-h-11 p-2 rounded-xs border flex items-center cursor-pointer ${
                      iconOnlyMode ? 'justify-center' : 'gap-2 text-left'
                    } ${
                      active
                        ? 'border-amber-400 bg-amber-950/70 text-white'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300'
                    }`}
                  >
                    <span
                      className="w-4 h-4 flex items-center justify-center shrink-0"
                      style={{ color: tool.attributes.colorHex }}
                    >
                      <ToolIcon iconName={tool.iconName} className="w-4 h-4" />
                    </span>
                    {!iconOnlyMode && (
                      <span className="text-[11px] font-medium leading-tight truncate">
                        {tool.name}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Material Swatches */}
            <div className="pt-2 border-t border-slate-800 space-y-1.5">
              <div className="text-[11px] text-slate-400 font-medium">地质体素材质</div>
              <div
                className={`grid gap-1.5 ${
                  iconOnlyMode ? 'grid-cols-7' : 'grid-cols-4 sm:grid-cols-7'
                }`}
              >
                {EDITOR_MATERIALS.map((mat) => {
                  const active = config.material === mat.id;
                  return (
                    <button
                      key={mat.id}
                      type="button"
                      title={mat.label}
                      aria-label={mat.label}
                      onClick={() => onUpdateConfig({ material: mat.id })}
                      className={`min-h-10 px-2 rounded-xs border flex items-center text-xs cursor-pointer ${
                        iconOnlyMode ? 'justify-center px-0' : 'gap-1.5'
                      } ${
                        active
                          ? 'border-emerald-400 bg-slate-800 text-white'
                          : 'border-slate-800 bg-[#0d1322] text-slate-300'
                      }`}
                    >
                      <span
                        data-btn-swatch="true"
                        className="w-3.5 h-3.5 rounded-xs shrink-0"
                        style={{ backgroundColor: mat.swatch }}
                      />
                      {!iconOnlyMode && <span className="truncate">{mat.label}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* SHEET 3: PARAMETERS BENCH */}
        {effectiveSheet === 'params' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3 text-xs">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <span style={{ color: activeTool.attributes.colorHex }}>
                  <ToolIcon iconName={activeTool.iconName} className="w-4 h-4" />
                </span>
                <span className="font-semibold text-white">{activeTool.name}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onSelectRightTab('studio');
                  onChangeActiveSheet('inspector');
                }}
                className="min-h-8 px-2.5 rounded-xs border border-sky-500/60 bg-sky-950/60 text-sky-200 text-[11px] cursor-pointer"
              >
                属性/自定义
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 block">
                <span className="text-slate-400 block">笔刷半径</span>
                <NumericCadInput
                  value={config.brushRadius}
                  minValid={1e-9}
                  unit="m"
                  ariaLabel="笔刷半径"
                  sliderScale="log"
                  sliderMin={Math.max(
                    1e-8,
                    Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)),
                  )}
                  sliderMax={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                  presets={[
                    { value: 0.5 },
                    { value: 1.0 },
                    { value: 1.9 },
                    { value: 3.5 },
                    { value: 6.0 },
                  ]}
                  requireInputUnlock
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">笔刷强度</span>
                <NumericCadInput
                  value={config.brushStrength}
                  minValid={0.01}
                  ariaLabel="笔刷强度"
                  sliderMin={0.1}
                  sliderMax={6}
                  sliderStep={0.05}
                  presets={[
                    { value: 0.5 },
                    { value: 1.0 },
                    { value: 1.85 },
                    { value: 3.0 },
                    { value: 5.0 },
                  ]}
                  requireInputUnlock
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">引力系数 (g)</span>
                <NumericCadInput
                  value={config.gravityScale}
                  unit="g"
                  ariaLabel="引力系数"
                  sliderMin={0}
                  sliderMax={4}
                  sliderStep={0.05}
                  presets={[
                    { label: '0g失重', value: 0 },
                    { label: '0.16g月', value: 0.16 },
                    { label: '0.38g火', value: 0.38 },
                    { label: '1.0g地', value: 1.0 },
                    { label: '2.5g超重', value: 2.5 },
                  ]}
                  requireInputUnlock
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">太阳高度角 (°)</span>
                <NumericCadInput
                  value={config.sunElevationDeg}
                  unit="°"
                  ariaLabel="太阳高度角"
                  sliderMin={-90}
                  sliderMax={90}
                  sliderStep={1}
                  integer
                  presets={[
                    { label: '-90°极夜', value: -90 },
                    { label: '0°晨昏', value: 0 },
                    { label: '28°斜照', value: 28 },
                    { label: '45°', value: 45 },
                    { label: '90°直射', value: 90 },
                  ]}
                  requireInputUnlock
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ sunElevationDeg: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">太阳方位角 (°)</span>
                <NumericCadInput
                  value={config.sunAzimuthDeg}
                  unit="°"
                  ariaLabel="太阳方位角"
                  sliderMin={0}
                  sliderMax={360}
                  sliderStep={1}
                  integer
                  requireInputUnlock
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ sunAzimuthDeg: v })}
                />
              </label>

              <label className="space-y-1 block">
                <span className="text-slate-400 block">透视 FOV (°)</span>
                <NumericCadInput
                  value={config.perspectiveFov}
                  minValid={15}
                  maxValid={125}
                  unit="°"
                  ariaLabel="透视FOV"
                  sliderMin={18}
                  sliderMax={115}
                  sliderStep={1}
                  integer
                  requireInputUnlock
                  className="w-full"
                  onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
                />
              </label>
            </div>

            <div className="space-y-1.5 pt-1 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">角色大小</span>
                <span className="font-mono-tabular text-cyan-300">
                  {formatPlayerScaleLabel(config.playerScale)}×
                </span>
              </div>
              <NumericCadInput
                value={config.playerScale}
                minValid={MIN_PLAYER_SCALE}
                maxValid={MAX_PLAYER_SCALE}
                unit="×"
                ariaLabel="角色大小"
                sliderScale="log"
                sliderMin={1e-7}
                sliderMax={1e6}
                presets={QUICK_SCALE_CHIPS}
                requireInputUnlock
                className="w-full"
                onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
              />
              <div className="grid grid-cols-6 gap-1">
                {QUICK_SCALE_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => onUpdateConfig({ playerScale: chip.value })}
                    className="min-h-8 rounded-xs border border-slate-800 bg-[#0d1322] text-[10px] font-mono-tabular text-slate-300 cursor-pointer"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => {
                  onSelectRightTab('system');
                  onChangeActiveSheet('inspector');
                }}
                className="min-h-10 rounded-xs border border-slate-700 bg-[#0d1322] text-slate-200 cursor-pointer"
              >
                全局设置
              </button>
              <button
                type="button"
                onClick={onClearWater}
                className="min-h-10 rounded-xs border border-slate-700 bg-[#0d1322] text-cyan-200 cursor-pointer"
              >
                排空水体
              </button>
              <button
                type="button"
                onClick={onResetPlanet}
                className="min-h-10 rounded-xs border border-slate-700 bg-[#0d1322] text-amber-200 cursor-pointer"
              >
                随机重置
              </button>
            </div>
          </div>
        )}

        {/* SHEET 4: ACTIVE INSPECTOR DRAWER */}
        {effectiveSheet === 'inspector' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* Responsive Balanced Grid (4x2 on portrait, 8x1 on wide) Across 7 Inspectors + Panoramic Map */}
            <div className="shrink-0 grid grid-cols-4 sm:grid-cols-8 gap-1 p-2 border-b border-slate-800 bg-[#070b14]">
              {INSPECTOR_TABS.map((t) => {
                const active = rightTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => onSelectRightTab(t.id)}
                    className={`min-h-9 px-1.5 rounded-xs border text-xs flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                      active
                        ? t.accent
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    {t.icon}
                    {!iconOnlyMode && <span className="truncate">{t.shortLabel}</span>}
                  </button>
                );
              })}
              <button
                type="button"
                title="全景地图与星球剖面 [N]"
                aria-label="全景地图"
                onClick={() => {
                  closeSheet();
                  onToggleMaps();
                }}
                className={`min-h-9 px-1.5 rounded-xs border text-xs flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                  mapsOpen
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1322] text-cyan-300'
                }`}
              >
                <MapIcon className="w-4 h-4 shrink-0" />
                {!iconOnlyMode && <span className="truncate">地图</span>}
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
        )}
      </div>
    </div>
  );
};

type LandscapeDeckTab = 'tools' | 'controls' | 'params' | 'inspector' | 'system';

export interface MobileLandscapeLeftDeckProps
  extends Omit<MobileWorkspaceShellProps, 'activeSheet' | 'onChangeActiveSheet'> {
  paneWidthPx: number;
  onResizeWidth?: (widthPx: number) => void;
  onResetWidth?: () => void;
}

/**
 * Unified Left Control Deck for Mobile Mode in Landscape Orientation (`vw > vh`).
 * Consolidates all top-bar, bottom-dock, 12-widget CAD rack, tools, camera/locomotion,
 * and science inspectors on the left pane so the right-side 3D viewport spans 100% full height.
 */
export const MobileLandscapeLeftDeck: React.FC<MobileLandscapeLeftDeckProps> = ({
  paneWidthPx,
  onResizeWidth,
  onResetWidth,
  telemetry,
  config,
  tools,
  activeTool,
  benchmarks,
  rightTab,
  touchEnabled,
  uiLayoutMode,
  iconOnlyMode = false,
  mapsOpen,
  directorOpen,
  directorPreviewing,
  kidSafeGuard,
  newTabUrl,
  onSelectRightTab,
  onSelectTool,
  onUpdateConfig,
  onChangeLocomotionMode,
  onVirtualOrthoChange,
  onChangeUiLayoutMode,
  onToggleIconOnlyMode,
  onToggleDirector,
  onQuickScreenshot,
  onPrepareNewTab,
  onOpenSeedModal,
  onToggleMaps,
  onToggleTouch,
  onUndo,
  onRedo,
  onClearWater,
  onResetPlanet,
  onPause,
  onReselectLanding,
  onFocusCamera,
  onStopDirectorPreview,
  onChangeCameraZoomNorm,
  onNudgeCameraZoom,
  onLevelHorizon,
  fullscreenMode = 'off',
  onToggleFullscreen,
  onOpenShare,
  onOpenBrowserSettings,
  legendNode,
  inspectorContent,
}) => {
  const [deckTab, setDeckTab] = useState<LandscapeDeckTab>(
    rightTab ? 'inspector' : 'tools',
  );
  const [toolFilter, setToolFilter] = useState<'all' | ToolGroup>('all');
  const [resizing, setResizing] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startWidth: number;
  } | null>(null);
  const prevRightTabRef = useRef<RightInspectorTab | null>(rightTab);

  useEffect(() => {
    if (!resizing || !onResizeWidth) return;
    const handleMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st || e.pointerId !== st.pointerId) return;
      e.preventDefault();
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
      onResizeWidth(clampMobileLeftPaneWidth(st.startWidth + (e.clientX - st.startX), vw));
    };
    const handleUp = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st || e.pointerId !== st.pointerId) return;
      dragStateRef.current = null;
      setResizing(false);
    };
    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [onResizeWidth, resizing]);

  useEffect(() => {
    if (rightTab !== null && prevRightTabRef.current !== rightTab) {
      setDeckTab('inspector');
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

  const quickTools = useMemo(
    () =>
      QUICK_MOBILE_TOOL_IDS.map((id) => tools.find((t) => t.id === id)).filter(
        (t): t is PlanetToolDef => Boolean(t),
      ),
    [tools],
  );

  const zoomPct = Math.round((telemetry.cameraZoomNorm ?? 0.45) * 100);
  const { enabled: simEnabled, total: simTotal } = countEnabledSubsystems(config.simSubsystems);
  const partialSimPaused = !config.simPaused && simEnabled < simTotal;
  const matSpec =
    EDITOR_MATERIALS.find((m) => m.id === config.material) ?? EDITOR_MATERIALS[0];

  const openInspector = (tab: RightInspectorTab) => {
    onSelectRightTab(tab);
    setDeckTab('inspector');
  };

  return (
    <aside
      data-testid="mobile-landscape-left-deck"
      style={{ width: `${paneWidthPx}px` }}
      className="relative h-full shrink-0 border-r border-slate-800 bg-[#080c15] text-slate-200 flex flex-col overflow-visible z-20 select-none"
    >
      {/* Top Status + High-Density Quick Grid */}
      <div className="shrink-0 p-1.5 border-b border-slate-800 bg-[#0b101d] space-y-1.5 overflow-hidden">
        <div className="flex items-center justify-between gap-1">
          <button
            type="button"
            tabIndex={-1}
            onClick={onOpenSeedModal}
            title="调整复杂种子 / 存档 [B]"
            className="h-7 px-2 rounded-xs border border-slate-700/80 bg-[#0d1322] font-mono-tabular text-[10px] flex items-center gap-1.5 min-w-0 cursor-pointer"
          >
            <Globe2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            {!iconOnlyMode && (
              <span className="font-semibold text-white truncate">#{telemetry.seed}</span>
            )}
            <span className="text-emerald-300 shrink-0">{Math.round(telemetry.fps)}FPS</span>
          </button>

          <div className="grid grid-cols-6 gap-1 shrink-0">
            <button
              type="button"
              tabIndex={-1}
              disabled={!telemetry.canUndo}
              title="撤销"
              aria-label="撤销"
              onClick={onUndo}
              className="w-7 h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 disabled:opacity-35 flex items-center justify-center cursor-pointer"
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
              className="w-7 h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 disabled:opacity-35 flex items-center justify-center cursor-pointer"
            >
              <Redo2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title={config.simPaused ? '恢复模拟 [K]' : `冻结模拟 [K] (${simEnabled}/${simTotal})`}
              aria-label={config.simPaused ? '恢复模拟' : '冻结模拟'}
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                config.simPaused
                  ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                  : partialSimPaused
                    ? 'border-cyan-400 bg-cyan-950/65 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1322] text-slate-200'
              }`}
            >
              {config.simPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              title={config.orbitCameraUnlocked ? '极点已解锁 (360°环绕) [O]' : '解锁环绕极点 [O]'}
              aria-label="环绕极点解锁"
              onClick={() => onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked })}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                config.orbitCameraUnlocked
                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                  : 'border-slate-800 bg-[#0d1322] text-slate-300'
              }`}
            >
              {config.orbitCameraUnlocked ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="全景地图与星球剖面 [N]"
              aria-label="全景地图"
              onClick={onToggleMaps}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                mapsOpen
                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                  : 'border-slate-800 bg-[#0d1322] text-cyan-300'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              title="暂停与子系统剖析菜单 [P]"
              aria-label="暂停菜单"
              onClick={onPause}
              className="w-7 h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {directorPreviewing && (
          <button
            type="button"
            tabIndex={-1}
            onClick={onStopDirectorPreview}
            className="w-full h-7 rounded-xs border border-rose-500/70 bg-rose-950/75 text-[11px] text-rose-100 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Square className="w-3 h-3 fill-current" />
            <span>停止导演预览 [Esc]</span>
          </button>
        )}

        {/* 5-Tab Unified Control Deck Switcher */}
        <div className="grid grid-cols-5 gap-0">
          {(
            [
              { id: 'tools', label: '工具', icon: Hammer, color: 'text-amber-400', markers: ['create', 'destroy'] },
              { id: 'controls', label: '操控', icon: Camera, color: 'text-sky-400', markers: ['camera', 'play'] },
              { id: 'params', label: '参数', icon: Sliders, color: 'text-cyan-400', markers: ['planet_scale', 'sim'] },
              { id: 'inspector', label: '检查', icon: FlaskConical, color: 'text-emerald-400', markers: ['probe', 'cosmos_scale'] },
              { id: 'system', label: '系统', icon: LayoutGrid, color: 'text-slate-300', markers: ['system', 'layout'] },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            const active = deckTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                tabIndex={-1}
                data-testid={`landscape-deck-tab-${t.id}`}
                data-active={active || undefined}
                onClick={() => {
                  setDeckTab(t.id);
                  if (t.id === 'inspector' && !rightTab) {
                    onSelectRightTab('system');
                  }
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors([...t.markers]))}
                className={`h-8 px-0 rounded-xs border text-[10.5px] font-medium flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-950/75 text-white'
                    : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-cyan-300' : t.color}`} />
                {!iconOnlyMode && <span className="truncate">{t.label}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Deck Body */}
      <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
        {deckTab === 'tools' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2">
            {/* Active Tool + Material Summary Card */}
            <div className="rounded-xs border border-slate-800 bg-[#0b101d] px-2 py-1.5 grid grid-cols-2 gap-2 items-center text-[11px]">
              <div className="flex items-center gap-1.5 min-w-0">
                <span style={{ color: activeTool.attributes.colorHex }}>
                  <ToolIcon iconName={activeTool.iconName} className="w-4 h-4 shrink-0" />
                </span>
                <span className="font-semibold text-white truncate">{activeTool.name}</span>
              </div>
              <div className="flex items-center justify-end gap-1.5 min-w-0 font-mono-tabular text-[10px]">
                <span
                  className="w-2.5 h-2.5 rounded-[1px] shrink-0 border border-slate-500"
                  style={{ backgroundColor: matSpec.swatch }}
                />
                <span className="text-slate-300 truncate">{matSpec.label}</span>
                <span className="text-amber-300 shrink-0">
                  {(config.brushRadius * activeTool.attributes.radiusMult).toPrecision(2)}m
                </span>
              </div>
            </div>

            {/* 7 Quick Core Tools + 7 Material Swatches (non-stretching fixed-size tiles) */}
            <div
              data-radial-group="tools"
              style={{ gridTemplateColumns: 'repeat(auto-fill, 30px)' }}
              className="grid gap-0 justify-start"
            >
              {quickTools.map((tool) => {
                const active = config.tool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    tabIndex={-1}
                    data-active={active || undefined}
                    title={tool.name}
                    aria-label={tool.name}
                    onClick={() => onSelectTool(tool)}
                    {...buildExplicitButtonMarkerProps(getToolButtonMarkerColors(tool))}
                    className={`w-[30px] h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-950/75 text-white'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    <span style={{ color: tool.attributes.colorHex }}>
                      <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5" />
                    </span>
                  </button>
                );
              })}
            </div>

            <div
              style={{ gridTemplateColumns: 'repeat(auto-fill, 30px)' }}
              className="grid gap-0 justify-start"
            >
              {EDITOR_MATERIALS.map((mat) => {
                const active = config.material === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    tabIndex={-1}
                    data-active={active || undefined}
                    title={mat.label}
                    aria-label={mat.label}
                    onClick={() => onUpdateConfig({ material: mat.id })}
                    {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                    className={`w-[30px] h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                      active
                        ? 'border-emerald-400 bg-slate-800 text-white'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300'
                    }`}
                  >
                    <span
                      data-btn-swatch="true"
                      className="w-3 h-3 rounded-[1px] shrink-0"
                      style={{ backgroundColor: mat.swatch }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Tool Group Tabs (compact non-stretching buttons) */}
            <div
              style={{ gridTemplateColumns: 'repeat(auto-fill, 46px)' }}
              className="grid gap-0 justify-start pt-1 border-t border-slate-800"
            >
              {TOOL_GROUPS.map((grp) => {
                if (grp.id === 'custom' && customCount === 0) return null;
                const active = toolFilter === grp.id;
                return (
                  <button
                    key={grp.id}
                    type="button"
                    data-active={active || undefined}
                    onClick={() => setToolFilter(grp.id)}
                    {...buildExplicitButtonMarkerProps(
                      typesToMarkerColors(
                        grp.id === 'pierce'
                          ? ['destroy', 'planet_scale']
                          : grp.id === 'cataclysm'
                            ? ['destroy', 'cosmos_scale']
                            : grp.id === 'sculpt'
                              ? ['create', 'planet_scale']
                              : grp.id === 'paint'
                                ? ['material', 'create']
                                : grp.id === 'inspect'
                                  ? ['probe', 'camera']
                                  : grp.id === 'custom'
                                    ? ['create', 'layout']
                                    : ['layout'],
                      ),
                    )}
                    className={`w-[46px] h-7 px-0 rounded-xs border text-[10px] whitespace-nowrap cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    {grp.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => openInspector('studio')}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['create', 'layout']))}
                className="w-[46px] h-7 px-0 rounded-xs border border-sky-500/60 bg-sky-950/60 text-[10px] text-sky-200 flex items-center justify-center gap-0.5 whitespace-nowrap cursor-pointer"
              >
                <Plus className="w-3 h-3 shrink-0" />
                <span>工坊</span>
              </button>
            </div>

            {/* Full Tool Grid (fixed cell width so widening adds more buttons per row instead of stretching) */}
            <div
              data-radial-group="tools"
              style={{
                gridTemplateColumns: iconOnlyMode
                  ? 'repeat(auto-fill, 34px)'
                  : 'repeat(auto-fill, 64px)',
              }}
              className="grid gap-0 justify-start"
            >
              {filteredTools.map((tool) => {
                const active = config.tool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    data-active={active || undefined}
                    title={`${tool.name} · ${tool.desc}`}
                    aria-label={tool.name}
                    onClick={() => onSelectTool(tool)}
                    {...buildExplicitButtonMarkerProps(getToolButtonMarkerColors(tool))}
                    className={`min-h-8 px-0 rounded-xs border flex items-center cursor-pointer ${
                      iconOnlyMode ? 'w-[34px] justify-center' : 'w-16 gap-1 text-left'
                    } ${
                      active
                        ? 'border-amber-400 bg-amber-950/70 text-white'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
                      style={{ color: tool.attributes.colorHex }}
                    >
                      <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5" />
                    </span>
                    {!iconOnlyMode && (
                      <span className="text-[10px] font-medium truncate">{tool.name}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {deckTab === 'controls' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2.5 text-[11px]">
            {/* Geo Telemetry 2+4 Card Grid */}
            <div className="rounded-xs border border-slate-800 bg-[#0b101d] p-2 space-y-1.5 font-mono-tabular">
              <div className="grid grid-cols-2 gap-1.5 items-center text-[10px]">
                <select
                  value={config.coordSystem}
                  onChange={(e) =>
                    onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                  }
                  className="bg-[#080c15] border border-slate-700 rounded-xs px-1.5 h-7 text-cyan-300"
                >
                  {COORD_SYSTEM_SPECS.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} · {s.shortName}
                    </option>
                  ))}
                </select>
                <div className="rounded-xs border border-slate-800/80 bg-[#070b14] px-1.5 py-1 truncate">
                  <span className="text-slate-400 mr-1">位:</span>
                  <span className="text-slate-100">{telemetry.playerCoord.compact}</span>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1 text-center text-[10px]">
                <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                  <span className="text-slate-500 block text-[9px]">海拔</span>
                  <span>{telemetry.altitude.toFixed(1)}m</span>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                  <span className="text-slate-500 block text-[9px]">温度</span>
                  <span className="text-amber-300">{telemetry.localTempC.toFixed(1)}°C</span>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                  <span className="text-slate-500 block text-[9px]">气压</span>
                  <span className="text-cyan-200">{telemetry.localPressureAtm.toFixed(2)}atm</span>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#070b14] py-1">
                  <span className="text-slate-500 block text-[9px]">水/熔/汽</span>
                  <span className="text-cyan-300">
                    {Math.round(telemetry.waterParticles)}/{Math.round(telemetry.magmaParticles)}/{Math.round(telemetry.steamParticles)}
                  </span>
                </div>
              </div>
            </div>

            {/* Camera Modes Grid */}
            <section data-radial-group="camera" className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px] text-slate-400">
                <span className="font-semibold">摄像机模式 [Tab]</span>
                <div className="flex items-center gap-1">
                  {(config.cameraMode === 'detail' ||
                    config.cameraMode === 'perspective' ||
                    config.cameraMode === 'compoundEye') && (
                    <button
                      type="button"
                      onClick={onFocusCamera}
                      className="px-1.5 py-0.5 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-[10px] text-cyan-200 cursor-pointer"
                    >
                      聚焦 [F]
                    </button>
                  )}
                  {config.cameraMode === 'landing' && (
                    <button
                      type="button"
                      onClick={onReselectLanding}
                      className="px-1.5 py-0.5 rounded-xs border border-emerald-500/60 bg-emerald-950/60 text-[10px] text-emerald-200 cursor-pointer"
                    >
                      重选着陆 [R]
                    </button>
                  )}
                </div>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {CAMERA_MODES.map((m) => {
                  const active = config.cameraMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onUpdateConfig({ cameraMode: m.id })}
                      className={`min-h-9 px-1.5 rounded-xs border text-left flex flex-col justify-center cursor-pointer ${
                        active
                          ? 'border-sky-400 bg-sky-950/75 text-white'
                          : 'border-slate-800 bg-[#0d1322] text-slate-300'
                      }`}
                    >
                      <span className="text-[10.5px] font-medium truncate">{m.label}</span>
                    </button>
                  );
                })}
              </div>
              {config.cameraMode === 'compoundEye' && (
                <div className="pt-1">
                  <CompoundEyeControls
                    compact
                    value={config.compoundEye}
                    telemetry={telemetry}
                    onChange={(compoundEye) => onUpdateConfig({ compoundEye })}
                  />
                </div>
              )}
            </section>

            {/* Locomotion 3 Modes + XYZ Ortho */}
            <section data-radial-group="locomotion" className="space-y-1">
              <div className="flex items-center justify-between text-[10.5px]">
                <span className="font-semibold text-slate-400">机动模式 [H]</span>
                <span className="font-mono-tabular text-emerald-300">
                  {formatSpeedMetric(telemetry.playerSpeedMs)}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {LOCOMOTION_MODES.map((m) => {
                  const active = (config.locomotionMode ?? 'walk_jetpack') === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onChangeLocomotionMode(m.id)}
                      className={`h-8 px-1.5 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/80 text-white'
                          : 'border-slate-800 bg-[#0d1322] text-slate-300'
                      }`}
                    >
                      {m.id === 'walk_jetpack' ? (
                        <Footprints className="w-3.5 h-3.5 shrink-0" />
                      ) : m.id === 'vector_flight' ? (
                        <Wind className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <Axis3d className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span className="truncate">{m.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              {(config.locomotionMode ?? 'walk_jetpack') === 'xyz_ortho' && (
                <div className="grid grid-cols-6 gap-1 pt-0.5">
                  {(
                    [
                      { label: '-X', v: [-1, 0, 0] },
                      { label: '+X', v: [1, 0, 0] },
                      { label: '-Y', v: [0, -1, 0] },
                      { label: '+Y', v: [0, 1, 0] },
                      { label: '-Z', v: [0, 0, -1] },
                      { label: '+Z', v: [0, 0, 1] },
                    ] as const
                  ).map((ax) => (
                    <button
                      key={ax.label}
                      type="button"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onVirtualOrthoChange(ax.v[0], ax.v[1], ax.v[2]);
                      }}
                      onPointerUp={() => onVirtualOrthoChange(0, 0, 0)}
                      onPointerLeave={() => onVirtualOrthoChange(0, 0, 0)}
                      className="h-8 rounded-xs border border-amber-500/50 bg-amber-950/35 text-xs font-mono-tabular text-amber-200 cursor-pointer"
                    >
                      {ax.label}
                    </button>
                  ))}
                </div>
              )}
            </section>

            {/* Viewport & Physics Quick Grid */}
            <section className="space-y-1">
              <div className="text-[10.5px] font-semibold text-slate-400">
                视图着色 &amp; 物理快捷矩阵
              </div>
              <div className="grid grid-cols-4 gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      terrainRenderMode:
                        config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
                    })
                  }
                  className={`h-8 rounded-xs border flex items-center justify-center gap-1 cursor-pointer ${
                    config.terrainRenderMode === 'blocky'
                      ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                      : 'border-slate-800 bg-[#0d1322] text-slate-200'
                  }`}
                >
                  <Box className="w-3.5 h-3.5 shrink-0" />
                  <span>方块</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateConfig({ showGravityVectors: !config.showGravityVectors })
                  }
                  className={`h-8 rounded-xs border flex items-center justify-center gap-1 cursor-pointer ${
                    config.showGravityVectors
                      ? 'border-sky-400 bg-sky-950/70 text-sky-100'
                      : 'border-slate-800 bg-[#0d1322] text-slate-200'
                  }`}
                >
                  <Magnet className="w-3.5 h-3.5 shrink-0" />
                  <span>引力场</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
                  className={`h-8 rounded-xs border flex items-center justify-center gap-1 cursor-pointer ${
                    config.showCoordGrid
                      ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                      : 'border-slate-800 bg-[#0d1322] text-slate-200'
                  }`}
                >
                  <Grid className="w-3.5 h-3.5 shrink-0" />
                  <span>经纬网</span>
                </button>
                <button
                  type="button"
                  onClick={() => onLevelHorizon?.()}
                  className="h-8 rounded-xs border border-slate-800 bg-[#0d1322] text-emerald-300 flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Crosshair className="w-3.5 h-3.5 shrink-0" />
                  <span>归正</span>
                </button>
              </div>
              <div data-radial-group="overlay" className="grid grid-cols-3 gap-1 text-[10px]">
                {OVERLAY_OPTIONS.map((ov) => (
                  <button
                    key={ov.id}
                    type="button"
                    onClick={() => onUpdateConfig({ terrainOverlay: ov.id })}
                    className={`h-7 px-1 rounded-xs border truncate cursor-pointer ${
                      config.terrainOverlay === ov.id
                        ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                        : 'border-slate-800 bg-[#0d1322] text-slate-300'
                    }`}
                  >
                    {ov.label}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-1 text-[10px]">
                <button
                  type="button"
                  onClick={onClearWater}
                  className="h-8 rounded-xs border border-slate-700 bg-[#0d1322] text-cyan-200 cursor-pointer"
                >
                  排空水体
                </button>
                <button
                  type="button"
                  onClick={onResetPlanet}
                  className="h-8 rounded-xs border border-slate-700 bg-[#0d1322] text-amber-200 cursor-pointer"
                >
                  随机重置星球
                </button>
              </div>
            </section>
          </div>
        )}

        {deckTab === 'params' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2 text-[10px]">
            {/* All CAD Manipulation Widgets in 2-col Grid */}
            <div className="grid grid-cols-2 gap-1.5">
              {/* 1. Planet Zoom */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-cyan-300 font-medium">
                  <span className="flex items-center gap-1">
                    <ZoomIn className="w-3 h-3" />
                    <span>星球缩放</span>
                  </span>
                  <span className="font-mono-tabular">{zoomPct}%</span>
                </div>
                <NumericCadInput
                  value={zoomPct}
                  minValid={0}
                  maxValid={100}
                  integer
                  unit="%"
                  ariaLabel="星球视距缩放"
                  sliderMin={0}
                  sliderMax={100}
                  sliderStep={1}
                  requireInputUnlock
                  onChangeValue={(v) => onChangeCameraZoomNorm?.(v / 100)}
                />
              </div>

              {/* 2. Player Scale */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-emerald-300 font-medium">
                  <span className="flex items-center gap-1">
                    <Footprints className="w-3 h-3" />
                    <span>角色尺度</span>
                  </span>
                  <span className="font-mono-tabular">
                    {formatPlayerScaleLabel(config.playerScale)}×
                  </span>
                </div>
                <NumericCadInput
                  value={config.playerScale}
                  minValid={MIN_PLAYER_SCALE}
                  maxValid={MAX_PLAYER_SCALE}
                  unit="×"
                  ariaLabel="角色大小"
                  sliderScale="log"
                  sliderMin={1e-7}
                  sliderMax={1e6}
                  presets={QUICK_SCALE_CHIPS}
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                />
              </div>

              {/* 3. Brush Radius */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-amber-300 font-medium">
                  <span>笔刷半径</span>
                  <span className="font-mono-tabular">{config.brushRadius.toPrecision(2)}m</span>
                </div>
                <NumericCadInput
                  value={config.brushRadius}
                  minValid={1e-9}
                  unit="m"
                  ariaLabel="笔刷半径"
                  sliderScale="log"
                  sliderMin={Math.max(
                    1e-8,
                    Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)),
                  )}
                  sliderMax={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                />
              </div>

              {/* 4. Brush Strength */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-orange-300 font-medium">
                  <span>笔刷强度</span>
                  <span className="font-mono-tabular">{config.brushStrength.toFixed(2)}</span>
                </div>
                <NumericCadInput
                  value={config.brushStrength}
                  minValid={0.01}
                  ariaLabel="笔刷强度"
                  sliderMin={0.1}
                  sliderMax={6}
                  sliderStep={0.05}
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                />
              </div>

              {/* 5. Gravity */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-sky-300 font-medium">
                  <span>重力倍率</span>
                  <span className="font-mono-tabular">{config.gravityScale.toFixed(2)}g</span>
                </div>
                <NumericCadInput
                  value={config.gravityScale}
                  unit="g"
                  ariaLabel="引力系数"
                  sliderMin={0}
                  sliderMax={4}
                  sliderStep={0.05}
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
                />
              </div>

              {/* 6. Movement Speed */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-teal-300 font-medium">
                  <span>移速倍率</span>
                  <span className="font-mono-tabular">{(config.fpsSpeedMult ?? 1).toFixed(2)}×</span>
                </div>
                <NumericCadInput
                  value={config.fpsSpeedMult ?? 1}
                  minValid={0.05}
                  maxValid={10}
                  unit="×"
                  ariaLabel="移速倍率"
                  sliderMin={0.1}
                  sliderMax={5}
                  sliderStep={0.05}
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ fpsSpeedMult: v })}
                />
              </div>

              {/* 7. Sun Elevation */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-yellow-300 font-medium">
                  <span>日照仰角</span>
                  <span className="font-mono-tabular">{Math.round(config.sunElevationDeg)}°</span>
                </div>
                <NumericCadInput
                  value={config.sunElevationDeg}
                  unit="°"
                  ariaLabel="太阳高度角"
                  sliderMin={-90}
                  sliderMax={90}
                  sliderStep={1}
                  integer
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ sunElevationDeg: v })}
                />
              </div>

              {/* 8. Sun Azimuth */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-amber-200 font-medium">
                  <span>日照方位</span>
                  <span className="font-mono-tabular">{Math.round(config.sunAzimuthDeg)}°</span>
                </div>
                <NumericCadInput
                  value={config.sunAzimuthDeg}
                  unit="°"
                  ariaLabel="太阳方位角"
                  sliderMin={0}
                  sliderMax={360}
                  sliderStep={1}
                  integer
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ sunAzimuthDeg: v })}
                />
              </div>

              {/* 9. Perspective FOV */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="flex items-center justify-between text-indigo-300 font-medium">
                  <span>透视 FOV</span>
                  <span className="font-mono-tabular">{Math.round(config.perspectiveFov)}°</span>
                </div>
                <NumericCadInput
                  value={config.perspectiveFov}
                  minValid={15}
                  maxValid={125}
                  integer
                  unit="°"
                  ariaLabel="相机FOV"
                  sliderMin={18}
                  sliderMax={115}
                  sliderStep={1}
                  requireInputUnlock
                  onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
                />
              </div>

              {/* 10. Quick Zoom Nudge & Smart Camera */}
              <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-1.5 space-y-1">
                <div className="text-sky-300 font-medium">相机与陀螺仪</div>
                <div className="grid grid-cols-4 gap-1">
                  <button
                    type="button"
                    title="拉远星球"
                    onClick={() => onNudgeCameraZoom?.(1.8)}
                    className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-300 flex items-center justify-center cursor-pointer"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="放大星球"
                    onClick={() => onNudgeCameraZoom?.(-1.8)}
                    className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-cyan-300 flex items-center justify-center cursor-pointer"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="智能防遮挡相机"
                    onClick={() =>
                      onUpdateConfig({ smartCameraEnabled: !(config.smartCameraEnabled ?? true) })
                    }
                    className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                      (config.smartCameraEnabled ?? true)
                        ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    <Globe2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    title="陀螺仪姿态仪"
                    onClick={() =>
                      onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) })
                    }
                    className={`h-7 rounded-xs border flex items-center justify-center cursor-pointer ${
                      (config.showGyroscopeHud ?? true)
                        ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    <Compass className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Quick Player Scale Chips */}
            <div className="grid grid-cols-6 gap-1">
              {QUICK_SCALE_CHIPS.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() => onUpdateConfig({ playerScale: chip.value })}
                  className="h-7 rounded-xs border border-slate-800 bg-[#0d1322] text-[10px] font-mono-tabular text-slate-300 cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Precision LOD Controls for Landscape Mobile/Tablet */}
            <div className="rounded-xs border border-slate-800 bg-[#090e1a] p-2">
              <PrecisionLodControls
                config={config}
                onUpdateConfig={onUpdateConfig}
                planetRadius={telemetry.planetRadius}
                compact
                defaultExpanded={false}
                requireInputUnlock
                testIdPrefix="mobile-landscape-lod"
              />
            </div>
          </div>
        )}

        {deckTab === 'inspector' && (
          <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
            {/* 4x2 Balanced Inspector Grid */}
            <div className="shrink-0 grid grid-cols-4 gap-1 p-1.5 border-b border-slate-800 bg-[#070b14]">
              {INSPECTOR_TABS.map((t) => {
                const active = rightTab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => onSelectRightTab(t.id)}
                    className={`h-8 px-1 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                      active
                        ? t.accent
                        : 'border-slate-800 bg-[#0d1322] text-slate-400'
                    }`}
                  >
                    {t.icon}
                    {!iconOnlyMode && (
                      <span className="truncate">
                        {t.shortLabel}
                        {t.id === 'survey' && benchmarks.length > 0 ? `(${benchmarks.length})` : ''}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                title="全景地图与星球剖面 [N]"
                aria-label="全景地图"
                onClick={onToggleMaps}
                className={`h-8 px-1 rounded-xs border text-[10.5px] flex items-center justify-center gap-1 whitespace-nowrap cursor-pointer ${
                  mapsOpen
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                    : 'border-slate-800 bg-[#0d1322] text-cyan-300'
                }`}
              >
                <MapIcon className="w-4 h-4 shrink-0" />
                {!iconOnlyMode && <span className="truncate">地图</span>}
              </button>
            </div>
            <div className="flex-1 min-h-0 flex flex-col overflow-y-auto">
              {inspectorContent}
            </div>
            {legendNode && (
              <div className="shrink-0 max-h-36 overflow-y-auto border-t border-slate-800">
                {legendNode}
              </div>
            )}
          </div>
        )}

        {deckTab === 'system' && (
          <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-2 text-[11px]">
            <div className="grid grid-cols-3 gap-1.5">
              {onToggleIconOnlyMode && (
                <button
                  type="button"
                  onClick={onToggleIconOnlyMode}
                  className={`h-9 px-2 rounded-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                    iconOnlyMode
                      ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                      : 'border-slate-800 bg-[#0d1322] text-slate-200'
                  }`}
                >
                  {iconOnlyMode ? <Eye className="w-3.5 h-3.5 shrink-0" /> : <EyeOff className="w-3.5 h-3.5 shrink-0" />}
                  <span className="truncate">无字 [F8]</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => onChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode])}
                className="h-9 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-cyan-100 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">换主题 [F4]</span>
              </button>

              <button
                type="button"
                onClick={() => openInspector('companion')}
                className={`h-9 px-2 rounded-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                  kidSafeGuard
                    ? 'border-amber-400 bg-amber-950/75 text-amber-100'
                    : 'border-slate-800 bg-[#0d1322] text-rose-300'
                }`}
              >
                <HeartHandshake className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">陪娃 [F6]</span>
              </button>

              <button
                type="button"
                onClick={onToggleDirector}
                className={`h-9 px-2 rounded-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                  directorOpen
                    ? 'border-rose-400 bg-rose-950/70 text-rose-100'
                    : 'border-slate-800 bg-[#0d1322] text-slate-200'
                }`}
              >
                <Clapperboard className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                <span className="truncate">导演 [F9]</span>
              </button>

              <button
                type="button"
                onClick={onQuickScreenshot}
                className="h-9 px-2 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Aperture className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">截屏 [F10]</span>
              </button>

              <button
                type="button"
                onClick={onOpenSeedModal}
                className="h-9 px-2 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span className="truncate">种子 [B]</span>
              </button>

              <button
                type="button"
                onClick={onToggleTouch}
                className={`h-9 px-2 rounded-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                  touchEnabled
                    ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                    : 'border-slate-800 bg-[#0d1322] text-slate-200'
                }`}
              >
                <Hand className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">触屏:{touchEnabled ? '开' : '关'}</span>
              </button>

              <button
                type="button"
                onClick={() => onUpdateConfig({ muted: !config.muted })}
                className="h-9 px-2 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {config.muted ? (
                  <VolumeX className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Volume2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span className="truncate">{config.muted ? '静音' : '声音'}</span>
              </button>

              <a
                href={newTabUrl}
                target="_blank"
                rel="noopener noreferrer"
                onPointerDown={onPrepareNewTab}
                onClick={onPrepareNewTab}
                className="h-9 px-2 rounded-xs border border-slate-800 bg-[#0d1322] text-slate-200 flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                <span className="truncate">新标签页</span>
              </a>

              {onOpenShare && (
                <button
                  type="button"
                  data-testid="landscape-share-btn"
                  onClick={onOpenShare}
                  className="h-9 px-2 rounded-xs border border-sky-500/60 bg-sky-950/50 text-sky-100 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span className="truncate">智能分享</span>
                </button>
              )}

              {onToggleFullscreen && (
                <button
                  type="button"
                  data-testid="landscape-fullscreen-btn"
                  onClick={onToggleFullscreen}
                  className={`h-9 px-2 rounded-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                    fullscreenMode !== 'off'
                      ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                      : 'border-slate-800 bg-[#0d1322] text-emerald-200'
                  }`}
                >
                  {fullscreenMode !== 'off' ? (
                    <Minimize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  ) : (
                    <Maximize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                  )}
                  <span className="truncate">
                    {fullscreenMode !== 'off' ? '退全屏' : '强全屏'}
                  </span>
                </button>
              )}

              {onOpenBrowserSettings && (
                <button
                  type="button"
                  data-testid="landscape-browser-adapt-btn"
                  onClick={() => {
                    onOpenBrowserSettings();
                    setDeckTab('inspector');
                  }}
                  className="h-9 px-2 rounded-xs border border-cyan-500/50 bg-cyan-950/40 text-cyan-100 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                  <span className="truncate">浏览器适配</span>
                </button>
              )}
            </div>

            <div className="rounded-xs border border-slate-800 bg-[#0b101d] p-2 grid grid-cols-3 gap-1.5 items-center">
              <OfflineIndicator iconOnly={iconOnlyMode} />
              <AppUpdateControl iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
              <PWAInstallButton iconOnly={iconOnlyMode} launchUrl={newTabUrl} />
            </div>
          </div>
        )}
      </div>

      {/* Interactive Right-Edge Drag Resizer */}
      {onResizeWidth && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="拖动调整左侧工作栏宽度"
          data-testid="mobile-left-deck-resizer"
          data-no-context-menu="true"
          data-radial-ignore="true"
          title="拖动调整宽度（双击恢复紧凑默认）"
          onContextMenu={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (e.button === 2) {
              e.preventDefault();
              return;
            }
            dragStateRef.current = {
              pointerId: e.pointerId,
              startX: e.clientX,
              startWidth: paneWidthPx,
            };
            setResizing(true);
          }}
          onDoubleClick={(e) => {
            e.stopPropagation();
            onResetWidth?.();
          }}
          style={{ touchAction: 'none' }}
          className="absolute top-0 bottom-0 -right-1 w-2.5 z-30 cursor-col-resize flex items-center justify-center group"
        >
          <div
            className={`w-[2px] h-10 rounded-full transition-colors ${
              resizing
                ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]'
                : 'bg-slate-700/70 group-hover:bg-cyan-400/90'
            }`}
          />
        </div>
      )}
    </aside>
  );
};
