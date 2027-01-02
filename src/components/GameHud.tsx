import React, { useState } from 'react';
import {
  AlertTriangle,
  Aperture,
  Axis3d,
  BookOpen,
  Box,
  Camera,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  Cloud,
  Compass,
  Cpu,
  Crosshair,
  Droplets,
  ExternalLink,
  Eye,
  FlaskConical,
  Footprints,
  Globe2,
  Grid,
  Hand,
  Layers,
  LayoutGrid,
  Lock,
  Magnet,
  Map as MapIcon,
  Maximize2,
  Minimize2,
  Navigation,
  Orbit,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Share2,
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
  X,
  Zap,
} from 'lucide-react';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  formatSpeedMetric,
  getUiLayoutLabel,
  LOCOMOTION_MODES,
  NEXT_UI_LAYOUT_MODE,
  PlayerLocomotionMode,
  UiLayoutMode,
} from '../engine/locomotion';
import { TerrainOverlayMode } from '../engine/voxelPlanet';
import { PlanetaryEpochId } from '../engine/geodynamicPlanetogenesis';
import {
  getEpochDescriptor,
  PLANETARY_EPOCHS,
  PLANETARY_FATE_META,
} from '../engine/planetaryLifecycle';
import { PlanetToolDef } from '../engine/toolRegistry';
import {
  DEFAULT_PLAYER_SCALE,
  formatPlayerScaleLabel,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
} from '../engine/cameraMath';
import { countEnabledSubsystems } from '../engine/perfMonitor';
import {
  CameraMode,
  SandboxConfig,
  SandboxTelemetry,
} from '../engine/webgpuScene';
import {
  formatRenderStyleSummary,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
} from '../engine/renderStyle';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { ToolIcon } from './ToolIcon';
import { NumericCadInput } from './NumericCadInput';
import { RenderStyleControls } from './RenderStyleControls';
import { SmartRangeSlider } from './SmartRangeSlider';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { AppUpdateControl } from './AppUpdateControl';
import {
  nextUiButtonDisplayMode,
  UiButtonDisplayMode,
  UiIconStyle,
} from '../engine/persistence';
import { ButtonDisplayModeControl } from './ButtonDisplayModeControl';
import {
  buildExplicitButtonMarkerProps,
  typesToMarkerColors,
} from '../engine/buttonColorMarkers';
import {
  STUDIO_VIEWPORT_FRAME_MODES,
  StudioViewportFrameMode,
} from '../engine/studioWorkspace';
import { CompoundEyeControls } from './CompoundEyeControls';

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

const CAMERA_MODES: ReadonlyArray<{
  id: CameraMode;
  label: string;
  desc: string;
}> = [
  { id: 'explorer', label: '探索视角', desc: '地表第三人称角色跟随' },
  { id: 'firstPerson', label: '第一人称视角', desc: '角色眼睛地表漫游 · 仰望天空大气散射' },
  { id: 'orbit', label: '轨道视角', desc: '环绕行星全局俯瞰' },
  { id: 'detail', label: '细节摄像机', desc: '射线锁定体素区域安全放大' },
  { id: 'fps', label: '自由 FPS 摄像机', desc: '无约束 6DoF 自由飞行' },
  { id: 'landing', label: '降落摄像机', desc: '先选址着陆，再按地表 FPS 行走' },
  { id: 'perspective', label: '透视摄像机', desc: '可调 FOV / Shift平移视点透视相机' },
  { id: 'compoundEye', label: '真实多视点生物复眼', desc: '多微视角低分辨率小眼拼像 · 视差与曲率畸变' },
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

const OVERLAY_LABEL: Record<TerrainOverlayMode, string> = {
  material: '材质',
  temperature: '温度',
  pressure: '压力',
  density: '层析',
  lod: 'LOD',
  metabolism: '代谢场',
};

const NEXT_OVERLAY: Record<TerrainOverlayMode, TerrainOverlayMode> = {
  material: 'temperature',
  temperature: 'pressure',
  pressure: 'density',
  density: 'metabolism',
  metabolism: 'material',
  lod: 'material',
};

const QUICK_SCALE_CHIPS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '10⁻⁷', value: 1e-7 },
  { label: '10⁻⁴', value: 1e-4 },
  { label: '0.35', value: DEFAULT_PLAYER_SCALE },
  { label: '1', value: 1 },
  { label: '10³', value: 1000 },
  { label: '10⁶', value: 1e6 },
];

function fmtRadius(r: number): string {
  if (r >= 100) return `${r.toFixed(0)}m`;
  if (r >= 10) return `${r.toFixed(1)}m`;
  return `${r.toFixed(2)}m`;
}

export interface TopCommandBarProps {
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  systemOpen: boolean;
  directorOpen: boolean;
  debugOpen: boolean;
  mapsOpen: boolean;
  surveyOpen: boolean;
  surveyBenchmarkCount: number;
  atmosPanelOpen: boolean;
  metabolismOpen: boolean;
  companionOpen: boolean;
  kidSafeGuard: boolean;
  touchEnabled: boolean;
  uiLayoutMode: UiLayoutMode;
  iconOnlyMode?: boolean;
  buttonDisplayMode?: UiButtonDisplayMode;
  onChangeButtonDisplayMode?: (mode: UiButtonDisplayMode) => void;
  iconStyle?: UiIconStyle;
  onChangeIconStyle?: (style: UiIconStyle) => void;
  newTabUrl: string;
  fullscreenMode?: FullscreenRuntimeMode;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
  onToggleSystem: () => void;
  onToggleDirector: () => void;
  onQuickScreenshot: () => void;
  onPrepareNewTab: () => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onToggleIconOnlyMode?: () => void;
  onOpenSeedModal: () => void;
  onToggleMaps: () => void;
  onToggleSurvey: () => void;
  onToggleAtmosPanel: () => void;
  onToggleMetabolism: () => void;
  gravityOpen?: boolean;
  onToggleGravity?: () => void;
  onToggleCompanion: () => void;
  onToggleDebug: () => void;
  architectureOpen?: boolean;
  onToggleArchitecture?: () => void;
  scienceTimelineOpen?: boolean;
  onToggleScienceTimeline?: () => void;
  onToggleTouch: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onPause: () => void;
}

export const TopCommandBar: React.FC<TopCommandBarProps> = ({
  telemetry,
  config,
  systemOpen,
  directorOpen,
  debugOpen,
  mapsOpen,
  surveyOpen,
  surveyBenchmarkCount,
  atmosPanelOpen,
  metabolismOpen,
  companionOpen,
  kidSafeGuard,
  touchEnabled,
  uiLayoutMode,
  iconOnlyMode = false,
  buttonDisplayMode,
  onChangeButtonDisplayMode,
  iconStyle,
  onChangeIconStyle,
  newTabUrl,
  fullscreenMode = 'off',
  onToggleFullscreen,
  onOpenShare,
  onToggleSystem,
  onToggleDirector,
  onQuickScreenshot,
  onPrepareNewTab,
  onUpdateConfig,
  onChangeUiLayoutMode,
  onToggleIconOnlyMode,
  onOpenSeedModal,
  onToggleMaps,
  onToggleSurvey,
  onToggleAtmosPanel,
  onToggleMetabolism,
  gravityOpen = false,
  onToggleGravity,
  onToggleCompanion,
  onToggleDebug,
  architectureOpen = false,
  onToggleArchitecture,
  scienceTimelineOpen = false,
  onToggleScienceTimeline,
  onToggleTouch,
  onUndo,
  onRedo,
  onPause,
}) => {
  const [camMenuOpen, setCamMenuOpen] = useState(false);
  const [renderStyleMenuOpen, setRenderStyleMenuOpen] = useState(false);
  const displayMode: UiButtonDisplayMode =
    buttonDisplayMode ?? (iconOnlyMode ? 'icon_only' : 'both');
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const isTextOnly = displayMode === 'text_only';
  const isIconOnly = displayMode === 'icon_only';
  const backendInfo = telemetry.backendInfo;
  const isDowngraded = backendInfo.isDowngraded || telemetry.backend === 'WebGL2';
  const showBackendAlert = isDowngraded || backendInfo.downgradeSeverity !== 'none';
  const altStr = `${telemetry.altitude >= 0 ? '+' : ''}${telemetry.altitude.toFixed(1)}m`;
  const gravStr = `${telemetry.localGravity.toFixed(2)}m/s²`;
  const escStr = `${telemetry.escapeVelocity.toFixed(1)}m/s`;
  const tempStr = `${telemetry.localTempC.toFixed(1)}°C`;
  const pressStr = `${telemetry.localPressureAtm.toFixed(2)}atm`;

  return (
    <header
      data-testid="cad-top-bar"
      className="shrink-0 w-full min-h-9 border-b border-slate-800 bg-[#080c15] px-2.5 py-1 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 z-20 relative"
    >
      {/* Left: Brand & Compact Tabular Engineering Telemetry */}
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono-tabular">
        <div className="flex items-center gap-2 pr-2 border-r border-slate-800">
          {iconOnlyMode ? (
            <span
              className="w-6 h-6 rounded-xs border border-slate-800 bg-[#0d1322] flex items-center justify-center text-sky-400 shrink-0"
              title="Metabolism Workstation"
            >
              <Globe2 className="w-3.5 h-3.5" />
            </span>
          ) : (
            <span className="font-display font-semibold text-xs text-white tracking-tight whitespace-nowrap shrink-0">
              Metabolism Workstation
            </span>
          )}
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-backend-badge"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleDebug();
            }}
            title={
              showBackendAlert
                ? `${backendInfo.downgradeReason} (点击打开性能与后端监测 [F3])`
                : `${telemetry.backend} 硬件加速 · ${backendInfo.adapterLabel} (点击打开性能监测 [F3])`
            }
            className={`px-1.5 py-0.5 rounded-xs border text-[10px] font-semibold flex items-center gap-1 cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
              isDowngraded
                ? backendInfo.downgradeSeverity === 'critical'
                  ? 'border-rose-500/80 bg-rose-950/75 text-rose-200 hover:bg-rose-900/80'
                  : 'border-amber-500/80 bg-amber-950/75 text-amber-200 hover:bg-amber-900/80'
                : backendInfo.downgradeSeverity === 'warn'
                  ? 'border-amber-500/70 bg-amber-950/60 text-amber-200 hover:bg-amber-900/70'
                  : 'border-emerald-500/50 bg-emerald-950/45 text-emerald-300 hover:border-emerald-400'
            }`}
          >
            {showBackendAlert && <AlertTriangle className="w-3 h-3 shrink-0" />}
            <span>
              {isDowngraded
                ? 'WebGL2 降级'
                : backendInfo.isSoftwareRenderer
                  ? 'WebGPU 软光栅'
                  : backendInfo.isCompatibilityMode
                    ? 'WebGPU 兼容'
                    : 'WebGPU'}
            </span>
          </button>
        </div>

        <div className="hidden sm:flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">SEED</span>
          <span className="text-sky-300 font-medium" data-testid="hud-seed-readout">
            #{telemetry.seed}
          </span>
          <span
            className={`text-[10px] px-1 rounded-xs border ${
              telemetry.generatorMode === 'classic_noise'
                ? 'border-sky-500/40 text-sky-300 bg-sky-950/35'
                : 'border-emerald-500/40 text-emerald-300 bg-emerald-950/35'
            }`}
            title={
              telemetry.generatorMode === 'classic_noise'
                ? '当前采用经典 3D FBM 连续噪点生成器'
                : '当前采用球面板块构造 + 均衡曲率 + 汇水侵蚀物理生成器（无柏林噪声）'
            }
          >
            {telemetry.generatorMode === 'classic_noise' ? '经典噪点' : '构造物理'}
          </span>
        </div>

        <div className="flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">R₀</span>
          <span className="text-slate-100 font-medium" data-testid="hud-radius-readout">
            {fmtRadius(telemetry.planetRadius)}
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">RES</span>
          <span className="text-emerald-300 font-medium" data-testid="hud-res-readout">
            {telemetry.voxelRadius >= 1e8
              ? `${Number((telemetry.voxelRadius / 1e8).toFixed(2))}亿块`
              : telemetry.voxelRadius >= 1000
                ? `${telemetry.voxelRadius.toLocaleString()}块`
                : `${Math.round(telemetry.voxelRadius)}块`}
          </span>
        </div>

        <div className="flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">ALT</span>
          <span className="text-white">{altStr}</span>
        </div>

        <div className="flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">g</span>
          <span className="text-sky-300">{gravStr}</span>
        </div>

        <div className="hidden sm:flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">Ve</span>
          <span className="text-slate-300">{escStr}</span>
        </div>

        <div className="flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">T</span>
          <span className="text-amber-300" data-testid="hud-temp-readout">
            {tempStr}
          </span>
        </div>

        <div className="hidden md:flex items-center gap-1 whitespace-nowrap">
          <span className="text-slate-500">P</span>
          <span className="text-cyan-200">{pressStr}</span>
        </div>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span className="text-slate-500">H₂O</span>
          <span className="text-cyan-300">
            {Math.round(telemetry.waterParticles)}
          </span>
          {(telemetry.magmaParticles > 0 || telemetry.steamParticles > 0) && (
            <>
              <span className="text-slate-600">/</span>
              <span className="text-orange-400" title="熔岩粒子数">
                熔{Math.round(telemetry.magmaParticles)}
              </span>
              <span className="text-slate-300" title="水蒸气粒子数">
                汽{Math.round(telemetry.steamParticles)}
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <span
            className={
              telemetry.fps >= 55
                ? 'text-emerald-300'
                : telemetry.fps >= 30
                  ? 'text-amber-300'
                  : 'text-rose-300'
            }
          >
            {telemetry.fps} FPS
          </span>
          <span
            data-testid="hud-gpu-time"
            title={
              telemetry.perf.gpuTimeMs !== null
                ? `GPU 硬件渲染耗时 (${backendInfo.gpuTimestampSource}) · CPU总耗时 ${telemetry.perf.cpuTickMs.toFixed(1)}ms`
                : `CPU 全帧耗时 ${telemetry.perf.cpuTickMs.toFixed(1)}ms (渲染提交 ${telemetry.perf.renderSubmitMs.toFixed(1)}ms；驱动未开放硬件GPU时间戳)`
            }
            className="hidden sm:inline text-cyan-300"
          >
            {telemetry.perf.gpuTimeMs !== null
              ? `GPU ${telemetry.perf.gpuTimeMs.toFixed(1)}ms`
              : `CPU ${telemetry.perf.cpuTickMs.toFixed(1)}ms`}
          </span>
        </div>

        {(config.cameraMode === 'fps' ||
          (config.cameraMode === 'landing' && telemetry.landingStage === 'landed')) && (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-500">SPD</span>
            <span className="text-amber-300">
              {telemetry.fpsSpeed.toFixed(1)}m/s
            </span>
          </div>
        )}

        {config.cameraMode === 'detail' && (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-500">MAG</span>
            <span className="text-cyan-300" data-testid="hud-detail-mag">
              ×{telemetry.detailZoomMag.toFixed(1)}
            </span>
          </div>
        )}

        {config.cameraMode === 'perspective' && (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-500">FOV</span>
            <span className="text-indigo-300">{Math.round(config.perspectiveFov)}°</span>
          </div>
        )}

        {config.cameraMode === 'compoundEye' && (
          <div className="flex items-center gap-1 whitespace-nowrap">
            <span className="text-slate-500">复眼</span>
            <span className="text-amber-300" data-testid="hud-compound-eye-badge">
              {telemetry.compoundEyeActualFacets ?? config.compoundEye?.ommatidiaCount ?? 180}眼·
              {telemetry.compoundEyeCellRes ?? config.compoundEye?.cellResolution ?? 22}px
            </span>
          </div>
        )}

        {config.simPaused ? (
          <span className="px-1.5 py-0.5 rounded-xs border border-amber-500/60 bg-amber-950/60 text-[10px] font-semibold text-amber-300 whitespace-nowrap">
            模拟冻结
          </span>
        ) : (
          (() => {
            const { enabled, total } = countEnabledSubsystems(config.simSubsystems);
            return enabled < total ? (
              <span className="px-1.5 py-0.5 rounded-xs border border-cyan-500/60 bg-cyan-950/60 text-[10px] font-mono-tabular font-semibold text-cyan-200 whitespace-nowrap">
                独立模拟 {enabled}/{total}
              </span>
            ) : null;
          })()
        )}
      </div>

      {/* Right: Docked Engineering Command Strip */}
      <div className="flex flex-wrap items-center gap-0">
        <OfflineIndicator iconOnly={isIconOnly} />
        <AppUpdateControl compact iconOnly={isIconOnly} launchUrl={newTabUrl} />
        <PWAInstallButton compact iconOnly={isIconOnly} launchUrl={newTabUrl} />

        {onOpenShare && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="top-share-btn"
            title="智能分享与复制直达链接（支持 PWA 独立窗口）"
            aria-label="智能分享与复制链接"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenShare();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'companion']))}
            className={`h-7 rounded-xs border border-cyan-500/60 bg-cyan-950/50 hover:bg-cyan-900/70 text-[11px] font-medium text-cyan-100 transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            }`}
          >
            {showBtnIcon && <Share2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            {showBtnText && <span className={isTextOnly ? '' : 'hidden xl:inline'}>分享</span>}
          </button>
        )}

        {onToggleFullscreen && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="top-fullscreen-btn"
            aria-pressed={fullscreenMode !== 'off'}
            title={
              fullscreenMode === 'software'
                ? '退出软件强制沉浸全屏'
                : fullscreenMode === 'native'
                  ? '退出系统全屏'
                  : '进入全屏（若浏览器受限则自动启用软件强制全屏）'
            }
            aria-label={fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleFullscreen();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'camera']))}
            className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } ${
              fullscreenMode !== 'off'
                ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100'
                : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-emerald-400/70'
            }`}
          >
            {showBtnIcon &&
              (fullscreenMode !== 'off' ? (
                <Minimize2 className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              ) : (
                <Maximize2 className="w-3.5 h-3.5 text-slate-300 shrink-0" />
              ))}
            {showBtnText && (
              <span className={isTextOnly ? '' : 'hidden xl:inline'}>
                {fullscreenMode !== 'off' ? '退出全屏' : '全屏'}
              </span>
            )}
          </button>
        )}

        {(onChangeButtonDisplayMode || onToggleIconOnlyMode) && (
          <ButtonDisplayModeControl
            mode={displayMode}
            onChangeMode={(next) => {
              if (onChangeButtonDisplayMode) {
                onChangeButtonDisplayMode(next);
              } else if (onToggleIconOnlyMode && next !== displayMode) {
                onToggleIconOnlyMode();
                if (next === nextUiButtonDisplayMode(nextUiButtonDisplayMode(displayMode))) {
                  onToggleIconOnlyMode();
                }
              }
            }}
            iconStyle={iconStyle}
            onChangeIconStyle={onChangeIconStyle}
            testIdPrefix="icon-only-toggle"
          />
        )}

        <div className="relative flex items-center" data-radial-group="camera">
          <button
            type="button"
            tabIndex={-1}
            data-testid="camera-mode-btn"
            title={`切换摄像机模式：${CAMERA_LABEL[config.cameraMode]} (Tab · 右键/长按展开圆环)`}
            aria-label={`摄像机模式：${CAMERA_LABEL[config.cameraMode]}`}
            onClick={(e) => {
              e.currentTarget.blur();
              onUpdateConfig({
                cameraMode: NEXT_CAMERA_MODE[config.cameraMode],
              });
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'layout']))}
            className={`h-7 rounded-l-xs border border-slate-700/80 bg-[#0d1322] hover:border-sky-400/80 text-[11px] font-medium text-slate-200 transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            }`}
          >
            {showBtnIcon && <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
            {showBtnText && <span>{CAMERA_LABEL[config.cameraMode]} [Tab]</span>}
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="camera-menu-toggle-btn"
            title="选择摄像机模式（右键/长按展开圆环）"
            aria-expanded={camMenuOpen}
            onClick={(e) => {
              e.currentTarget.blur();
              setCamMenuOpen((v) => !v);
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'system']))}
            className="h-7 px-1 rounded-r-xs border border-l-0 border-slate-700/80 bg-[#0d1322] hover:border-sky-400/80 text-slate-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center shrink-0"
          >
            <ChevronDown className="w-3 h-3" />
          </button>

          {camMenuOpen && (
            <div
              data-testid="camera-mode-menu"
              className="absolute right-0 top-8 z-30 w-60 rounded-sm border border-slate-700 bg-[#090d18] p-0 shadow-xl flex flex-col gap-0"
            >
              {CAMERA_MODES.map((m) => {
                const active = config.cameraMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`camera-option-${m.id}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ cameraMode: m.id });
                      setCamMenuOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded-xs border transition-colors cursor-pointer flex flex-col ${
                      active
                        ? 'border-sky-400/80 bg-sky-950/70 text-white'
                        : 'border-transparent hover:bg-slate-800/80 text-slate-300'
                    }`}
                  >
                    <span className="text-[11px] font-medium flex items-center justify-between">
                      <span>{m.label}</span>
                      {active && (
                        <span className="text-[10px] text-sky-300 font-mono-tabular">
                          当前
                        </span>
                      )}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      {m.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-0 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-ui-layout-toggle-btn"
            title={`当前：${getUiLayoutLabel(uiLayoutMode)}，点击轮换至下一界面形态 (F4)`}
            aria-label="切换界面主题"
            onClick={(e) => {
              e.currentTarget.blur();
              onChangeUiLayoutMode(NEXT_UI_LAYOUT_MODE[uiLayoutMode]);
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['layout', 'render']))}
            className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } ${
              uiLayoutMode === 'spore'
                ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                : 'border-slate-700/80 bg-[#0d1322] text-cyan-200 hover:border-cyan-400/80'
            }`}
          >
            {showBtnIcon && <LayoutGrid className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
            {showBtnText && (
              <span>{uiLayoutMode === 'spore' ? '融合工坊 [F4]' : 'Spore [F4]'}</span>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-enter-studio-pro-btn"
            title="切换至融合工坊（顶部菜单 + 办公功能区 + 布局切换 + 快速操作菜单）"
            aria-label="进入融合工坊视图"
            onClick={(e) => {
              e.currentTarget.blur();
              onChangeUiLayoutMode('studio_pro');
            }}
            {...buildExplicitButtonMarkerProps(
              typesToMarkerColors(['layout', 'render', 'cosmos_scale']),
            )}
            className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } border-sky-500/60 bg-sky-950/60 hover:bg-sky-900/70 text-sky-100`}
          >
            {showBtnIcon && <Layers className="w-3.5 h-3.5 text-sky-300 shrink-0" />}
            {showBtnText && <span>融合工坊</span>}
          </button>
        </div>

        <div className="flex items-center gap-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="undo-btn"
            disabled={!telemetry.canUndo}
            aria-label="撤销"
            title={
              telemetry.canUndo
                ? `撤销：${telemetry.undoLabel ?? '地形雕刻'} (Ctrl+Z · 环形历史 ${telemetry.undoCount}/${telemetry.historyCapacity})`
                : `暂无可撤销地形操作 (Ctrl+Z · 环形历史容量 ${telemetry.historyCapacity})`
            }
            onClick={(e) => {
              e.currentTarget.blur();
              onUndo();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['history', 'planet_scale']))}
            className={`h-7 rounded-l-xs border text-[11px] font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'px-1.5 min-w-7' : 'px-2'
            } ${
              telemetry.canUndo
                ? 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-sky-400/80 hover:text-white cursor-pointer'
                : 'border-slate-800/80 bg-[#090d18] text-slate-600 cursor-not-allowed'
            }`}
          >
            {showBtnIcon && <Undo2 className="w-3.5 h-3.5 shrink-0" />}
            {showBtnText && <span className={isTextOnly ? '' : 'hidden sm:inline'}>撤销</span>}
            {telemetry.undoCount > 0 && (
              <span className="font-mono-tabular text-[10px] text-sky-300">
                {telemetry.undoCount}
              </span>
            )}
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="redo-btn"
            disabled={!telemetry.canRedo}
            aria-label="重做"
            title={
              telemetry.canRedo
                ? `重做：${telemetry.redoLabel ?? '地形雕刻'} (Ctrl+Y / Ctrl+Shift+Z · 剩余 ${telemetry.redoCount})`
                : '暂无可重做操作 (Ctrl+Y)'
            }
            onClick={(e) => {
              e.currentTarget.blur();
              onRedo();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['history', 'create']))}
            className={`h-7 rounded-r-xs border border-l-0 text-[11px] font-medium transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'px-1.5 min-w-7' : 'px-2'
            } ${
              telemetry.canRedo
                ? 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-emerald-400/80 hover:text-white cursor-pointer'
                : 'border-slate-800/80 bg-[#090d18] text-slate-600 cursor-not-allowed'
            }`}
          >
            {showBtnIcon && <Redo2 className="w-3.5 h-3.5 shrink-0" />}
            {showBtnText && <span className={isTextOnly ? '' : 'hidden sm:inline'}>重做</span>}
            {telemetry.redoCount > 0 && (
              <span className="font-mono-tabular text-[10px] text-emerald-300">
                {telemetry.redoCount}
              </span>
            )}
          </button>
        </div>

        {(() => {
          const { enabled, total } = countEnabledSubsystems(config.simSubsystems);
          const partialPaused = !config.simPaused && enabled < total;
          return (
            <button
              type="button"
              tabIndex={-1}
              data-testid="sim-pause-btn"
              aria-label={config.simPaused ? '恢复物理模拟' : '冻结物理模拟'}
              title={`冻结或恢复物理模拟 [K] · 当前独立子系统 ${enabled}/${total} 运行中 (按 P 打开子系统独立开关)`}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ simPaused: !config.simPaused });
              }}
              data-active={config.simPaused || partialPaused || undefined}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'play']))}
              className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                isIconOnly ? 'w-7 px-0' : 'px-2'
              } ${
                config.simPaused
                  ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                  : partialPaused
                    ? 'border-cyan-400/80 bg-cyan-950/55 text-cyan-100'
                    : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500'
              }`}
            >
              {config.simPaused ? (
                <>
                  {showBtnIcon && <Play className="w-3 h-3 shrink-0" />}
                  {showBtnText && <span>恢复 [K]</span>}
                </>
              ) : (
                <>
                  {showBtnIcon && <Pause className="w-3 h-3 shrink-0" />}
                  {showBtnText && (
                    <span>{partialPaused ? `局部 ${enabled}/${total}` : '冻结 [K]'}</span>
                  )}
                </>
              )}
            </button>
          );
        })()}

        <button
          type="button"
          tabIndex={-1}
          data-testid="voxel-blocky-btn"
          aria-pressed={config.terrainRenderMode === 'blocky'}
          aria-label="方块化"
          title="切换平滑等值面与方块化体素几何 (V)"
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({
              terrainRenderMode:
                config.terrainRenderMode === 'blocky' ? 'smooth' : 'blocky',
            });
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'planet_scale']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            config.terrainRenderMode === 'blocky'
              ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500'
          }`}
        >
          {showBtnIcon && <Box className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && (
            <span>
              {config.terrainRenderMode === 'blocky' ? '方块 [V]' : '方块化 [V]'}
            </span>
          )}
        </button>

        {/* Explicit Render Style & Fluid Algorithm Popover Button */}
        <div className="relative">
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-render-style-btn"
            data-radial-group="render_style"
            aria-expanded={renderStyleMenuOpen}
            aria-label="渲染风格与流体模式切换"
            title="显式切换网格算法 (MC / Surface Nets / MT / DDA) 与水体流体渲染风格 (右键/长按展开径向轮盘)"
            onClick={(e) => {
              e.currentTarget.blur();
              setCamMenuOpen(false);
              setRenderStyleMenuOpen((v) => !v);
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'material']))}
            className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } ${
              renderStyleMenuOpen
                ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                : 'border-cyan-500/45 bg-[#0d1526] text-cyan-200 hover:border-cyan-400'
            }`}
          >
            {showBtnIcon && <Layers className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
            {showBtnText && (
              <span className="truncate max-w-[168px]">
                {formatRenderStyleSummary({
                  terrainRenderMode: config.terrainRenderMode,
                  smoothMeshAlgorithm: resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm),
                  blockyRenderAlgorithm: resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm),
                  fluidRenderStyle: resolveFluidRenderStyle(config.fluidRenderStyle),
                })}
              </span>
            )}
            {showBtnText && showBtnIcon && <ChevronDown className="w-3 h-3 shrink-0" />}
          </button>

          {renderStyleMenuOpen && (
            <div
              data-testid="hud-render-style-menu"
              className="absolute right-0 top-8 z-30 w-80 max-w-[92vw] max-h-[78vh] overflow-y-auto rounded-sm border border-cyan-500/50 bg-[#090d18] p-2.5 shadow-2xl space-y-2"
            >
              <RenderStyleControls
                config={config}
                onUpdateConfig={onUpdateConfig}
                planetRadius={telemetry.planetRadius}
                compact
                testIdPrefix="hud-render"
              />
              <div className="pt-1 border-t border-slate-800/80 flex items-center justify-between text-[10px]">
                <span className="text-slate-500">右键/长按此按钮可唤出圆环轮盘</span>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setRenderStyleMenuOpen(false)}
                  className="px-2 py-0.5 rounded-xs border border-slate-700 bg-[#0d1322] text-slate-300 hover:text-white cursor-pointer"
                >
                  收起
                </button>
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          tabIndex={-1}
          data-testid="terrain-overlay-btn"
          data-radial-group="overlay"
          aria-label={`表面场着色：${OVERLAY_LABEL[config.terrainOverlay]}`}
          title={`切换地形表面着色：${OVERLAY_LABEL[config.terrainOverlay]} (T · 右键/长按展开圆环)`}
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({
              terrainOverlay: NEXT_OVERLAY[config.terrainOverlay],
            });
          }}
          data-active={config.terrainOverlay !== 'material' || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['render', 'probe', 'sim']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            config.terrainOverlay !== 'material'
              ? 'border-amber-400 bg-amber-950/70 text-amber-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500'
          }`}
        >
          {showBtnIcon && <Thermometer className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && <span>{OVERLAY_LABEL[config.terrainOverlay]} [T]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="system-settings-btn"
          aria-pressed={systemOpen}
          aria-label="系统设置"
          title="全局系统设置：无限角色比例、光追画质、地平线LOD、操控与工作区"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleSystem();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'layout']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            systemOpen
              ? 'border-sky-400 bg-sky-950/75 text-sky-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-sky-400/70'
          }`}
        >
          {showBtnIcon && <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
          {showBtnText && <span>系统设置</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="atmos-panel-btn"
          aria-pressed={atmosPanelOpen}
          aria-label="大气与云温"
          title="大气层、积云模拟与三维温度场设置 (C)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleAtmosPanel();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'render', 'planet_scale']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            atmosPanelOpen
              ? 'border-sky-400 bg-sky-950/70 text-sky-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500'
          }`}
        >
          {showBtnIcon && <Cloud className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && <span>大气/云温 [C]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="metabolism-panel-btn"
          aria-pressed={metabolismOpen}
          aria-label="耗散代谢"
          title="打开《Metabolism》欧拉耗散通量场、反应超图与 PIC 耦合控制台 (J)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMetabolism();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['sim', 'create', 'probe']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            metabolismOpen
              ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-emerald-400/70'
          }`}
        >
          {showBtnIcon && <FlaskConical className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
          {showBtnText && <span>耗散代谢 [J]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="companion-panel-btn"
          aria-pressed={companionOpen}
          aria-label="陪娃舱"
          title="打开亲子陪娃探索舱：防破坏安全锁、护眼计时、科普绘本、经纬寻宝与趣味变身 (F6)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleCompanion();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['companion', 'play']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            companionOpen || kidSafeGuard
              ? 'border-amber-400 bg-amber-950/70 text-amber-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-amber-400/70'
          }`}
        >
          {showBtnIcon && <BookOpen className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
          {showBtnText && (
            <span>{kidSafeGuard ? '陪娃·安全锁 [F6]' : '陪娃 [F6]'}</span>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="maps-modal-btn"
          aria-pressed={mapsOpen}
          aria-label="地图与剖面"
          title="打开多投影行星地图、地质图、等高线、温度图与星球剖面图 (N)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleMaps();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            mapsOpen
              ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500'
          }`}
        >
          {showBtnIcon && <MapIcon className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && <span>地图/剖面 [N]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="survey-panel-btn"
          aria-pressed={surveyOpen}
          aria-label="地质测绘"
          title="打开地质测绘与多坐标系工作站 (U)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleSurvey();
          }}
          {...buildExplicitButtonMarkerProps(
            typesToMarkerColors(['probe', 'planet_scale', 'system']),
          )}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'px-1.5 min-w-7' : 'px-2'
          } ${
            surveyOpen
              ? 'border-teal-400 bg-teal-950/70 text-teal-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-teal-400/70'
          }`}
        >
          {showBtnIcon && <Compass className="w-3.5 h-3.5 text-teal-400 shrink-0" />}
          {showBtnText && (
            <span>
              地质测绘 [U]{surveyBenchmarkCount > 0 ? ` (${surveyBenchmarkCount})` : ''}
            </span>
          )}
          {isIconOnly && surveyBenchmarkCount > 0 && (
            <span className="font-mono-tabular text-[10px] text-teal-300">
              {surveyBenchmarkCount}
            </span>
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="gravity-field-btn"
          aria-label="引力场显示"
          title="显示或隐藏牛顿引力矢量场 (G)"
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({
              showGravityVectors: !config.showGravityVectors,
            });
          }}
          data-active={config.showGravityVectors || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'probe']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            config.showGravityVectors
              ? 'border-sky-400 bg-sky-950/60 text-sky-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-300 hover:text-white'
          }`}
        >
          {showBtnIcon && <Magnet className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && <span className={isTextOnly ? '' : 'hidden xl:inline'}>引力场</span>}
        </button>

        {onToggleGravity && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="gravity-sandbox-btn"
            aria-pressed={gravityOpen}
            aria-label="引力沙盘"
            title="打开行星引力沙盘观测台：N体卫星、洛希潮汐、吸积成星与 E↔L 物理分界"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleGravity();
            }}
            {...buildExplicitButtonMarkerProps(typesToMarkerColors(['cosmos_scale', 'sim', 'play']))}
            className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } ${
              gravityOpen || telemetry.gravitySandbox.bodies.length > 0 || telemetry.gravitySandbox.fragmentCount > 0
                ? 'border-cyan-400 bg-cyan-950/65 text-cyan-200'
                : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-cyan-400/70'
            }`}
          >
            {showBtnIcon && <Orbit className="w-3.5 h-3.5 text-cyan-400 shrink-0" />}
            {showBtnText && (
              <span>
                引力沙盘
                {telemetry.gravitySandbox.bodies.length > 0
                  ? ` (${telemetry.gravitySandbox.bodies.length})`
                  : ''}
              </span>
            )}
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          data-testid="touch-toggle-btn"
          aria-pressed={touchEnabled}
          aria-label="触屏控制"
          title={`触屏虚拟摇杆：${touchEnabled ? '开' : '关'}`}
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleTouch();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'system']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            touchEnabled
              ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-300 hover:border-slate-500'
          }`}
        >
          {showBtnIcon && <Hand className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && <span>触屏:{touchEnabled ? '开' : '关'}</span>}
        </button>

        <a
          href={newTabUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid="open-new-tab-link"
          aria-label="新标签页打开"
          onPointerDown={onPrepareNewTab}
          onClick={onPrepareNewTab}
          title="在新标签页中打开当前星球种子与实时地形/水体状态"
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] hover:border-sky-400/80 text-[11px] font-medium text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          }`}
        >
          {showBtnIcon && <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
          {showBtnText && <span className={isTextOnly ? '' : 'hidden lg:inline'}>新标签页</span>}
        </a>

        <button
          type="button"
          tabIndex={-1}
          data-testid="seed-modal-btn"
          aria-label="种子与存档"
          title="星球复杂种子与持久化存档 (B)"
          onClick={(e) => {
            e.currentTarget.blur();
            onOpenSeedModal();
          }}
          {...buildExplicitButtonMarkerProps(
            typesToMarkerColors(['history', 'planet_scale', 'system']),
          )}
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] hover:border-emerald-400/80 text-[11px] font-medium text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          }`}
        >
          {showBtnIcon && <Sliders className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
          {showBtnText && <span>种子/存档 [B]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="quick-screenshot-btn"
          aria-label="快捷截屏"
          title="立即抓取纯净高画质截屏 (F10)"
          onClick={(e) => {
            e.currentTarget.blur();
            onQuickScreenshot();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'render']))}
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] hover:border-sky-400/80 text-[11px] font-medium text-slate-200 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          }`}
        >
          {showBtnIcon && <Aperture className="w-3.5 h-3.5 text-sky-400 shrink-0" />}
          {showBtnText && <span className={isTextOnly ? '' : 'hidden xl:inline'}>截屏 [F10]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="director-studio-btn"
          aria-pressed={directorOpen}
          aria-label="导演录制"
          title="高级导演系统：高分截屏、6K/165帧离线录像与动作运镜 (F9)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleDirector();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'render', 'play']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            directorOpen
              ? 'border-rose-400 bg-rose-950/70 text-rose-100'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-rose-400/70'
          }`}
        >
          {showBtnIcon && <Clapperboard className="w-3.5 h-3.5 text-rose-400 shrink-0" />}
          {showBtnText && <span>导演录制 [F9]</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="debug-menu-btn"
          aria-label="性能与体素诊断"
          title="性能监测、GPU耗时与体素检查器 (F3)"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleDebug();
          }}
          data-active={debugOpen || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'system', 'render']))}
          className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-7 px-0' : 'px-2'
          } ${
            debugOpen
              ? 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
              : 'border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500'
          }`}
        >
          {showBtnIcon && <Terminal className="w-3.5 h-3.5 shrink-0" />}
          {showBtnText && <span>性能/体素 [F3]</span>}
        </button>

        {onToggleArchitecture && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-architecture-btn"
            aria-pressed={architectureOpen}
            aria-label="系统架构蓝图"
            title="打开自举式引擎架构观测台：计算机底层 / 精密机械 / 实时瓶颈热力图 (F8)"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleArchitecture();
            }}
            {...buildExplicitButtonMarkerProps(
              typesToMarkerColors(['system', 'probe', 'cosmos_scale']),
            )}
            className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
              isIconOnly ? 'w-7 px-0' : 'px-2'
            } ${
              architectureOpen
                ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                : 'border-cyan-500/45 bg-[#0d1526] text-cyan-200 hover:border-cyan-300'
            }`}
          >
            {showBtnIcon && <Cpu className="w-3.5 h-3.5 text-cyan-300 shrink-0" />}
            {showBtnText && <span>系统架构</span>}
          </button>
        )}

        {onToggleScienceTimeline && (() => {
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
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-science-timeline-btn"
              aria-pressed={scienceTimelineOpen}
              aria-label="科学时间轴"
              title="打开/收起多轨科学时间轴（熵增 · 因果链 · 守恒账本 · 事件表）"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleScienceTimeline();
              }}
              className={`h-7 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 font-mono tabular-nums ${
                isIconOnly ? 'w-7 px-0' : 'px-2'
              } ${
                scienceTimelineOpen
                  ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                  : 'border-slate-700 bg-[#0d1526] text-slate-200 hover:border-cyan-400'
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${statusColor}`} aria-hidden="true" />
              {showBtnText && (
                <span>
                  时间轴{sci && sci.eventCount > 0 ? ` ${sci.eventCount}` : ''}
                </span>
              )}
            </button>
          );
        })()}

        <button
          type="button"
          tabIndex={-1}
          aria-label={config.muted ? '取消静音 (M)' : '静音 (M)'}
          title={config.muted ? '取消静音 (M)' : '静音 (M)'}
          onClick={(e) => {
            e.currentTarget.blur();
            onUpdateConfig({ muted: !config.muted });
          }}
          data-active={config.muted || undefined}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'system']))}
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500 transition-colors cursor-pointer flex items-center justify-center shrink-0 text-[11px] ${
            isTextOnly ? 'px-2' : 'w-7'
          }`}
        >
          {showBtnIcon &&
            (config.muted ? (
              <VolumeX className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            ))}
          {isTextOnly && <span>{config.muted ? '静音' : '音量'}</span>}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="pause-menu-btn"
          aria-label="暂停菜单 (P)"
          title="暂停菜单 (P)"
          onClick={(e) => {
            e.currentTarget.blur();
            onPause();
          }}
          {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'sim']))}
          className={`h-7 rounded-xs border border-slate-700/80 bg-[#0d1322] text-slate-200 hover:border-slate-500 transition-colors cursor-pointer flex items-center justify-center shrink-0 text-[11px] ${
            isTextOnly ? 'px-2' : 'w-7'
          }`}
        >
          {showBtnIcon && <Pause className="w-3.5 h-3.5" />}
          {isTextOnly && <span>菜单</span>}
        </button>
      </div>
    </header>
  );
};

export interface ViewportContextStripProps {
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  activeTool: PlanetToolDef;
  debugOpen: boolean;
  directorPreviewing: boolean;
  iconOnlyMode?: boolean;
  buttonDisplayMode?: UiButtonDisplayMode;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onVirtualOrthoChange: (x: number, y: number, z: number) => void;
  onToggleDebug: () => void;
  onReselectLanding: () => void;
  onFocusCamera: () => void;
  onLevelHorizon?: () => void;
  onTogglePointerLock?: () => void;
  onStopDirectorPreview: () => void;
  observatoryOpen?: boolean;
  onToggleObservatory?: () => void;
  onJumpLifecycleEpoch?: (epoch: PlanetaryEpochId) => void;
  onSetLifecycleParams?: (partial: {
    lifecycleEnabled?: boolean;
    couplingEnabled?: boolean;
    timeScaleGaPerSec?: number;
  }) => void;
  viewportFrameMode?: StudioViewportFrameMode;
  onChangeViewportFrameMode?: (mode: StudioViewportFrameMode) => void;
}

export const ViewportContextStrip: React.FC<ViewportContextStripProps> = ({
  telemetry,
  config,
  activeTool,
  debugOpen,
  directorPreviewing,
  iconOnlyMode = false,
  buttonDisplayMode,
  onUpdateConfig,
  onChangeLocomotionMode,
  onVirtualOrthoChange,
  onToggleDebug,
  onReselectLanding,
  onFocusCamera,
  onLevelHorizon,
  onTogglePointerLock,
  onStopDirectorPreview,
  observatoryOpen = false,
  onToggleObservatory,
  onJumpLifecycleEpoch,
  onSetLifecycleParams,
  viewportFrameMode = 'fill',
  onChangeViewportFrameMode,
}) => {
  const displayMode: UiButtonDisplayMode =
    buttonDisplayMode ?? (iconOnlyMode ? 'icon_only' : 'both');
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const isIconOnly = displayMode === 'icon_only';
  const [downgradeBannerDismissed, setDowngradeBannerDismissed] = useState(false);
  const [compoundEyePanelOpen, setCompoundEyePanelOpen] = useState(true);
  const backendInfo = telemetry.backendInfo;
  const isDowngraded = backendInfo.isDowngraded || telemetry.backend === 'WebGL2';
  const showBackendAlert = isDowngraded || backendInfo.downgradeSeverity !== 'none';

  const hasCameraBar =
    !directorPreviewing &&
    (config.cameraMode === 'firstPerson' ||
      config.cameraMode === 'detail' ||
      config.cameraMode === 'landing' ||
      config.cameraMode === 'perspective' ||
      config.cameraMode === 'compoundEye');

  const hasTractorBar =
    !directorPreviewing &&
    (activeTool.attributes.behavior === 'tractorBeam' || telemetry.tractorBeam.active);

  return (
    <div
      data-testid="viewport-context-header"
      className="shrink-0 border-b border-slate-800 bg-[#060a12] px-2.5 py-1 flex flex-col gap-1"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Scientific CRS & Surveying Status Bar */}
        {!directorPreviewing && (
          <div
            data-testid="hud-crs-strip"
            className="inline-flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] font-mono-tabular"
          >
            <div className="flex items-center gap-1">
              <Globe2 className="w-3 h-3 text-cyan-400 shrink-0" />
              <select
                data-testid="hud-crs-select"
                value={config.coordSystem}
                onChange={(e) =>
                  onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })
                }
                className="bg-transparent text-cyan-300 font-semibold focus:outline-none cursor-pointer"
                title="切换当前实时显示坐标系"
              >
                {COORD_SYSTEM_SPECS.map((s) => (
                  <option key={s.id} value={s.id} className="bg-[#090d18] text-slate-100">
                    {s.code} · {s.shortName}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-1 border-l border-slate-800 pl-2">
              <span className="text-slate-500">POS</span>
              <span className="text-slate-100" data-testid="hud-player-coord">
                {telemetry.playerCoord.compact}
              </span>
            </div>

            {telemetry.hoveredCoord && (
              <div className="hidden md:flex items-center gap-1 border-l border-slate-800 pl-2">
                <span className="text-slate-500">CUR</span>
                <span className="text-teal-300" data-testid="hud-hover-coord">
                  {telemetry.hoveredCoord.compact}
                </span>
              </div>
            )}

            {telemetry.hoveredAttitude && (
              <div className="hidden lg:flex items-center gap-1 border-l border-slate-800 pl-2">
                <span className="text-slate-500">产状</span>
                <span className="text-amber-300">
                  {telemetry.hoveredAttitude.strikeLabel}
                </span>
              </div>
            )}

            {(telemetry.hoveredGeodynamics ?? telemetry.playerGeodynamics) && (
              <div
                data-testid="hud-tectonic-regime"
                title={`构造应力 σ=${(telemetry.hoveredGeodynamics ?? telemetry.playerGeodynamics)!.convergence.toFixed(2)} · 地幔热柱 ${((telemetry.hoveredGeodynamics ?? telemetry.playerGeodynamics)!.plumeHeat * 100).toFixed(0)}% · 汇水 ${(telemetry.hoveredGeodynamics ?? telemetry.playerGeodynamics)!.drainage.toFixed(1)}`}
                className="hidden xl:flex items-center gap-1 border-l border-slate-800 pl-2"
              >
                <span className="text-slate-500">
                  {telemetry.hoveredGeodynamics ? '探针带' : '构造带'}
                </span>
                <span className="text-emerald-300">
                  {(telemetry.hoveredGeodynamics ?? telemetry.playerGeodynamics)!.regimeLabel}
                </span>
              </div>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-coord-grid-btn"
              aria-label="三维经纬网"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ showCoordGrid: !config.showCoordGrid });
              }}
              data-active={config.showCoordGrid || undefined}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['probe', 'planet_scale']))}
              className={`ml-1 h-5 rounded-xs border text-[10px] cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-1.5'
              } ${
                config.showCoordGrid
                  ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-400 hover:text-white'
              }`}
              title="显示/隐藏星球三维经纬坐标网格与极轴"
            >
              {showBtnIcon && <Grid className="w-2.5 h-2.5 shrink-0" />}
              {showBtnText && <span>三维经纬网</span>}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-orbit-unlock-btn"
              aria-pressed={Boolean(config.orbitCameraUnlocked)}
              aria-label="环绕相机极点解锁"
              title={
                config.orbitCameraUnlocked
                  ? '环绕相机极点已解锁：可 360° 越过南北极无限环绕 [O]'
                  : '点击解锁环绕相机极点，允许完整 360° 环绕星球 [O]'
              }
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked });
              }}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'cosmos_scale']))}
              className={`h-5 rounded-xs border text-[10px] cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-1.5'
              } ${
                config.orbitCameraUnlocked
                  ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-300 hover:text-white'
              }`}
            >
              {showBtnIcon &&
                (config.orbitCameraUnlocked ? (
                  <Unlock className="w-2.5 h-2.5 text-cyan-300 shrink-0" />
                ) : (
                  <Lock className="w-2.5 h-2.5 text-slate-400 shrink-0" />
                ))}
              {showBtnText && (
                <span>{config.orbitCameraUnlocked ? '极点已解锁' : '环绕解锁'}</span>
              )}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-smart-cam-btn"
              aria-pressed={config.smartCameraEnabled ?? true}
              aria-label="智能相机"
              title="智能相机防遮挡弹簧臂与自动辅助"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ smartCameraEnabled: !(config.smartCameraEnabled ?? true) });
              }}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'play']))}
              className={`h-5 rounded-xs border text-[10px] cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-1.5'
              } ${
                (config.smartCameraEnabled ?? true)
                  ? 'border-sky-400/80 bg-sky-950/70 text-sky-100'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-400 hover:text-white'
              }`}
            >
              {showBtnIcon && <Globe2 className="w-2.5 h-2.5 shrink-0" />}
              {showBtnText && <span>智能相机</span>}
            </button>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-gyro-hud-btn"
              aria-pressed={config.showGyroscopeHud ?? true}
              aria-label="陀螺仪姿态仪"
              title="显示/隐藏三维陀螺仪人工地平线指示器 [F7]"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) });
              }}
              {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'probe']))}
              className={`h-5 rounded-xs border text-[10px] cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                isIconOnly ? 'w-6 px-0' : 'px-1.5'
              } ${
                (config.showGyroscopeHud ?? true)
                  ? 'border-emerald-400/80 bg-emerald-950/65 text-emerald-100'
                  : 'border-slate-700/80 bg-slate-900/80 text-slate-400 hover:text-white'
              }`}
            >
              {showBtnIcon && <Compass className="w-2.5 h-2.5 shrink-0" />}
              {showBtnText && <span>陀螺仪</span>}
            </button>

            {onLevelHorizon && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-level-horizon-btn"
                aria-label="平视归正"
                title="一键平视归正地平线 [\]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onLevelHorizon();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['camera', 'history']))}
                className={`h-5 rounded-xs border border-slate-700/80 bg-slate-900/80 hover:border-emerald-400 text-[10px] text-emerald-200 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
                  isIconOnly ? 'w-6 px-0' : 'px-1.5'
                }`}
              >
                {showBtnIcon && <RotateCcw className="w-2.5 h-2.5 shrink-0" />}
                {showBtnText && <span>平视</span>}
              </button>
            )}

            {onChangeViewportFrameMode && (
              <div
                data-testid="hud-viewport-frame-switcher"
                className="flex items-center gap-0 border-l border-slate-800 pl-1"
                title="切换 3D 视口宽高模式（铺满 / 1:1 / 16:9 / 自由拖拽）"
              >
                {STUDIO_VIEWPORT_FRAME_MODES.map((m) => {
                  const active = viewportFrameMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`hud-vp-frame-${m.id}`}
                      aria-pressed={active}
                      aria-label={`视口比例 ${m.label}`}
                      title={m.desc}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeViewportFrameMode(m.id);
                      }}
                      {...buildExplicitButtonMarkerProps(
                        typesToMarkerColors(['layout', 'camera']),
                      )}
                      className={`h-5 rounded-xs border text-[10px] flex items-center justify-center cursor-pointer whitespace-nowrap shrink-0 transition-colors px-1.5 ${
                        active
                          ? 'border-sky-400 bg-sky-950/80 text-sky-100'
                          : 'border-slate-800 bg-slate-900/75 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {m.label}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Locomotion Mode Selector (Walk+Jetpack / Vector Flight / XYZ Ortho) */}
            <div
              data-testid="hud-locomotion-switcher"
              data-radial-group="locomotion"
              className="flex items-center gap-0 border-l border-slate-800 pl-1"
            >
              {LOCOMOTION_MODES.map((m) => {
                const active = (config.locomotionMode ?? 'walk_jetpack') === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`hud-loco-${m.id}`}
                    aria-pressed={active}
                    aria-label={m.label}
                    title={`${m.label} [${m.keyHint}] · ${m.controlsHint}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onChangeLocomotionMode(m.id);
                    }}
                    {...buildExplicitButtonMarkerProps(typesToMarkerColors(['play', 'camera']))}
                    className={`h-5 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                      isIconOnly ? 'w-6 px-0' : 'px-1.5'
                    } ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/80 text-white'
                        : 'border-slate-800 bg-slate-900/75 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {showBtnIcon &&
                      (m.id === 'walk_jetpack' ? (
                        <Footprints className="w-2.5 h-2.5 shrink-0" />
                      ) : m.id === 'vector_flight' ? (
                        <Wind className="w-2.5 h-2.5 shrink-0" />
                      ) : (
                        <Axis3d className="w-2.5 h-2.5 shrink-0" />
                      ))}
                    {showBtnText && <span>{m.shortLabel}</span>}
                  </button>
                );
              })}
              <span className="ml-1 text-[10px] text-emerald-300 font-mono-tabular whitespace-nowrap">
                {formatSpeedMetric(telemetry.playerSpeedMs)}
              </span>
              {(config.locomotionMode ?? 'walk_jetpack') === 'xyz_ortho' && (
                <div className="hidden xl:flex items-center gap-0 pl-1">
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
                      tabIndex={-1}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        onVirtualOrthoChange(ax.v[0], ax.v[1], ax.v[2]);
                      }}
                      onPointerUp={() => onVirtualOrthoChange(0, 0, 0)}
                      onPointerLeave={() => onVirtualOrthoChange(0, 0, 0)}
                      className="h-5 px-1 rounded-xs border border-amber-500/45 bg-amber-950/35 text-[9px] text-amber-200 hover:bg-amber-900/60 cursor-pointer"
                    >
                      {ax.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Right Side: Camera Context or Director Stop Control */}
        {directorPreviewing && (
          <div className="h-6 px-2.5 rounded-xs border border-rose-500/70 bg-rose-950/35 text-[11px] text-rose-100 flex items-center gap-2">
            <Clapperboard className="w-3.5 h-3.5 text-rose-400" />
            <span>正在实时预览导演运镜</span>
            <button
              type="button"
              tabIndex={-1}
              onClick={onStopDirectorPreview}
              className="h-5 px-2 rounded-xs border border-rose-400/60 bg-rose-950/70 hover:bg-rose-900/80 text-[10px] text-white flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Square className="w-2.5 h-2.5" />
              <span>停止预览 [Esc]</span>
            </button>
          </div>
        )}

        {hasCameraBar && (
          <div
            data-testid="camera-mode-context-bar"
            data-radial-group="camera"
            className="px-2 py-0.5 rounded-xs border border-slate-800 bg-[#0b101d] text-[10.5px] text-slate-200 flex items-center gap-2"
          >
            {config.cameraMode === 'firstPerson' && (
              <>
                <span className="flex items-center gap-1 text-sky-300 font-medium whitespace-nowrap">
                  <Camera className="w-3 h-3" />
                  <span>第一人称</span>
                </span>
                <span className="hidden sm:inline text-slate-400 text-[10px] font-mono-tabular whitespace-nowrap">
                  体型 {formatPlayerScaleLabel(config.playerScale)}× · WASD/空格漫游
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="fp-to-explorer-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({ cameraMode: 'explorer' });
                  }}
                  className="h-5 px-2 rounded-xs border border-sky-500/60 bg-sky-950/60 hover:bg-sky-900/70 text-[10px] text-sky-200 cursor-pointer whitespace-nowrap"
                >
                  切回第三人称
                </button>
                {onTogglePointerLock && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="fp-pointer-lock-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePointerLock();
                    }}
                    className={`h-5 px-2 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                      telemetry.pointerLocked
                        ? 'border-amber-400 bg-amber-950/75 text-amber-100'
                        : 'border-slate-700 bg-slate-900 text-slate-200 hover:border-amber-400'
                    }`}
                  >
                    {telemetry.pointerLocked ? '已锁视角 (Esc)' : '锁准星视角'}
                  </button>
                )}
              </>
            )}

            {config.cameraMode === 'detail' && (
              <>
                <span className="flex items-center gap-1 text-cyan-300 font-medium whitespace-nowrap">
                  <Crosshair className="w-3 h-3" />
                  <span>细节放大 ×{telemetry.detailZoomMag.toFixed(1)}</span>
                </span>
                <span className="hidden sm:inline text-slate-400 text-[10px] whitespace-nowrap">
                  滚轮拉近 · 右键俯仰 · WASD平移
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="detail-focus-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onFocusCamera();
                  }}
                  className="h-5 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/60 hover:bg-cyan-900/70 text-[10px] text-cyan-200 cursor-pointer whitespace-nowrap"
                >
                  锁定视角中心 [F]
                </button>
              </>
            )}

            {config.cameraMode === 'landing' && (
              <>
                <span className="flex items-center gap-1 text-emerald-300 font-medium whitespace-nowrap">
                  <Navigation className="w-3 h-3" />
                  <span>
                    {telemetry.landingStage === 'selecting'
                      ? '降落选址中 · 左键点击星球表面'
                      : telemetry.landingStage === 'descending'
                        ? '正在精准降落着陆...'
                        : '已着陆 · WASD地表FPS'}
                  </span>
                </span>
                {telemetry.landingStage !== 'selecting' && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="landing-reselect-btn"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onReselectLanding();
                    }}
                    className="h-5 px-2 rounded-xs border border-emerald-500/60 bg-emerald-950/60 hover:bg-emerald-900/70 text-[10px] text-emerald-200 cursor-pointer flex items-center gap-1 whitespace-nowrap"
                  >
                    <RotateCcw className="w-2.5 h-2.5" />
                    <span>重选降落点 [R]</span>
                  </button>
                )}
              </>
            )}

            {config.cameraMode === 'perspective' && (
              <>
                <span className="text-indigo-300 font-medium whitespace-nowrap">
                  透视视角
                </span>
                <div className="flex items-center gap-1.5 text-[10px] text-slate-300 whitespace-nowrap">
                  <span>FOV</span>
                  <SmartRangeSlider
                    value={config.perspectiveFov}
                    min={18}
                    max={115}
                    step={1}
                    integer
                    title="透视视场角 FOV"
                    unit="°"
                    accentColor="#818cf8"
                    className="w-24"
                    presets={[
                      { label: '24°长焦', value: 24 },
                      { label: '35°电影', value: 35 },
                      { label: '52°默认', value: 52 },
                      { label: '75°广角', value: 75 },
                      { label: '105°超广', value: 105 },
                    ]}
                    onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
                  />
                  <span className="font-mono-tabular text-indigo-200 w-7 text-right">
                    {Math.round(config.perspectiveFov)}°
                  </span>
                </div>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="persp-focus-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onFocusCamera();
                  }}
                  className="h-5 px-2 rounded-xs border border-indigo-500/60 bg-indigo-950/60 hover:bg-indigo-900/70 text-[10px] text-indigo-200 cursor-pointer whitespace-nowrap"
                >
                  重置聚焦 [F]
                </button>
              </>
            )}

            {config.cameraMode === 'compoundEye' && (
              <>
                <span className="text-amber-300 font-medium whitespace-nowrap">
                  真实生物复眼 · 多视点拼像
                </span>
                <span className="font-mono-tabular text-[10px] text-slate-300 whitespace-nowrap">
                  {telemetry.compoundEyeActualFacets ?? config.compoundEye?.ommatidiaCount ?? 180} 小眼
                  {' · '}
                  单眼 {telemetry.compoundEyeCellRes ?? config.compoundEye?.cellResolution ?? 22}px
                  {' · '}
                  角距 {(config.compoundEye?.interOmmatidialAngleDeg ?? 2.8).toFixed(1)}°
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-compound-eye-toggle-panel"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setCompoundEyePanelOpen((v) => !v);
                  }}
                  className={`h-5 px-2 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    compoundEyePanelOpen
                      ? 'border-amber-400 bg-amber-950/80 text-amber-100 font-semibold'
                      : 'border-amber-500/50 bg-amber-950/40 text-amber-200 hover:border-amber-400'
                  }`}
                >
                  <Eye className="w-2.5 h-2.5" />
                  <span>{compoundEyePanelOpen ? '收起复眼光学参数' : '调节复眼光学参数'}</span>
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="compound-eye-focus-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onFocusCamera();
                  }}
                  className="h-5 px-2 rounded-xs border border-amber-500/60 bg-amber-950/60 hover:bg-amber-900/70 text-[10px] text-amber-200 cursor-pointer whitespace-nowrap"
                >
                  重置聚焦 [F]
                </button>
                {compoundEyePanelOpen && (
                  <div className="w-full pt-1">
                    <CompoundEyeControls
                      compact
                      value={config.compoundEye}
                      telemetry={telemetry}
                      onChange={(compoundEye) => onUpdateConfig({ compoundEye })}
                    />
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Optional Tractor Beam Line (Docked above canvas, zero overlap) */}
      {hasTractorBar && (
        <div
          data-testid="tractor-beam-context-bar"
          className={`px-2 py-0.5 rounded-xs border bg-[#0b101d] text-[10.5px] font-mono-tabular flex flex-wrap items-center gap-2.5 ${
            telemetry.tractorBeam.active
              ? telemetry.tractorBeam.nearEscape
                ? 'border-amber-400/80 text-amber-100'
                : 'border-cyan-400/80 text-cyan-100'
              : 'border-slate-800 text-slate-300'
          }`}
        >
          <span className="flex items-center gap-1 font-display font-medium text-cyan-300 shrink-0">
            <Magnet className="w-3 h-3 shrink-0" />
            <span>{telemetry.tractorBeam.active ? '牵引光束捕获中' : '牵引光束 [Y]'}</span>
          </span>
          {telemetry.tractorBeam.active ? (
            <>
              <span className="text-slate-200">
                流体 <span className="text-cyan-300">{telemetry.tractorBeam.capturedFluidCount}</span>
                {' · '}
                实体 <span className="text-emerald-300">{telemetry.tractorBeam.capturedEntityCount}</span>
              </span>
              <span className="text-slate-200">
                F <span className="text-cyan-200">{telemetry.tractorBeam.beamForceN.toFixed(0)}N</span>
              </span>
              <span className="hidden md:inline text-slate-300">
                负载 <span className={telemetry.tractorBeam.loadRatio > 0.85 ? 'text-amber-300' : 'text-emerald-300'}>
                  {telemetry.tractorBeam.loadRatio.toFixed(2)}×mg
                </span>
              </span>
              {telemetry.tractorBeam.nearEscape && (
                <span className="text-amber-300 font-semibold">
                  接近逃逸 ({telemetry.tractorBeam.peakSpeedMs.toFixed(1)}/{telemetry.tractorBeam.escapeVelocityMs.toFixed(1)}m/s)
                </span>
              )}
            </>
          ) : (
            <span className="text-slate-400 text-[10px]">
              左键点击并拖拽SPH流体或动态物体 · 滚轮推进景深 · 按牛顿引力实时拉伸与反馈
            </span>
          )}
        </div>
      )}

      {/* Optional WebGPU Downgrade Alert Strip (Docked above canvas) */}
      {showBackendAlert && !downgradeBannerDismissed && !directorPreviewing && (
        <div
          data-testid="backend-downgrade-banner"
          role="alert"
          className={`px-2.5 py-1 rounded-xs border text-[11px] flex flex-wrap items-center gap-2 ${
            backendInfo.downgradeSeverity === 'critical'
              ? 'border-rose-500/80 bg-rose-950/35 text-rose-100'
              : 'border-amber-500/80 bg-amber-950/35 text-amber-100'
          }`}
        >
          <AlertTriangle
            className={`w-3.5 h-3.5 shrink-0 ${
              backendInfo.downgradeSeverity === 'critical'
                ? 'text-rose-400'
                : 'text-amber-400'
            }`}
          />
          <span className="font-semibold">
            {isDowngraded ? '警告：WebGPU 已降级为 WebGL2 后端' : '警告：WebGPU 运行在受限/软光栅模式'}
          </span>
          <span className="text-[10px] opacity-90">{backendInfo.downgradeReason}</span>
          <div className="flex items-center gap-0 ml-auto">
            <button
              type="button"
              tabIndex={-1}
              onClick={() => {
                if (!debugOpen) onToggleDebug();
              }}
              className="h-5 px-2 rounded-xs border border-amber-400/60 bg-amber-950/60 hover:bg-amber-900/70 text-[10px] text-amber-100 cursor-pointer"
            >
              性能诊断 [F3]
            </button>
            <button
              type="button"
              tabIndex={-1}
              aria-label="关闭降级提示"
              onClick={() => setDowngradeBannerDismissed(true)}
              className="h-5 w-5 rounded-xs border border-slate-700 hover:border-slate-500 flex items-center justify-center text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      {/* Planetary Lifecycle & Coupled Flux-Atmos-Thermal Instrument Strip (Docked, Zero-Pill) */}
      {!directorPreviewing && telemetry.lifecycle && (
        <div
          data-testid="hud-lifecycle-strip"
          className="px-2 py-0.5 rounded-xs border border-slate-800/90 bg-[#080d18] text-[10px] font-mono-tabular flex flex-wrap items-center justify-between gap-x-2.5 gap-y-1"
        >
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
            {onToggleObservatory ? (
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-open-observatory-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleObservatory();
                }}
                title="打开星球系统演化观测台：板块碰撞热图、因果通量拓扑、深时演化曲线"
                className={`h-5 px-1.5 rounded-xs border text-[10px] font-display font-semibold cursor-pointer flex items-center gap-1 whitespace-nowrap transition-colors ${
                  observatoryOpen
                    ? 'border-cyan-400 bg-cyan-950/80 text-white'
                    : 'border-cyan-500/45 bg-[#0b1322] text-cyan-200 hover:border-cyan-400'
                }`}
              >
                <Globe2 className="w-3 h-3 text-cyan-300 shrink-0" />
                <span>演化观测台</span>
              </button>
            ) : (
              <span className="text-slate-400 font-display font-semibold shrink-0">
                行星生命周期
              </span>
            )}

            <select
              data-testid="hud-lifecycle-epoch-select"
              value={telemetry.lifecycle.epoch}
              onChange={(e) => onJumpLifecycleEpoch?.(e.target.value as PlanetaryEpochId)}
              title={getEpochDescriptor(telemetry.lifecycle.epoch).summary}
              className="h-5 rounded-xs border border-slate-700 bg-[#0b101d] px-1.5 text-[10px] text-cyan-200 focus:border-cyan-400 focus:outline-none cursor-pointer"
            >
              {PLANETARY_EPOCHS.map((ep) => (
                <option key={ep.id} value={ep.id} className="bg-[#090d18] text-slate-100">
                  {ep.label}
                </option>
              ))}
            </select>

            {/* 6-Epoch Progress Indicator Strip */}
            <div
              className="hidden sm:flex items-center gap-0.5"
              title={`当前演化阶段：${getEpochDescriptor(telemetry.lifecycle.epoch).label}`}
            >
              {PLANETARY_EPOCHS.map((ep, idx) => {
                const activeIdx = PLANETARY_EPOCHS.findIndex((p) => p.id === telemetry.lifecycle.epoch);
                const isDone = idx < activeIdx;
                const isCurr = idx === activeIdx;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    tabIndex={-1}
                    data-btn-raw="true"
                    onClick={() => onJumpLifecycleEpoch?.(ep.id)}
                    title={ep.label}
                    className={`w-3 h-2 rounded-[1px] border cursor-pointer transition-colors ${
                      isCurr
                        ? 'border-cyan-300 bg-cyan-400'
                        : isDone
                          ? 'border-emerald-500/70 bg-emerald-500/50'
                          : 'border-slate-700 bg-slate-900'
                    }`}
                  />
                );
              })}
            </div>

            <span className="text-white" data-testid="hud-lifecycle-age">
              {telemetry.lifecycle.ageGa.toFixed(2)} Ga
            </span>

            {(() => {
              const fm = PLANETARY_FATE_META[telemetry.lifecycle.fate];
              return (
                <span
                  data-testid="hud-lifecycle-fate"
                  title={fm.summary}
                  className={`hidden md:inline-flex items-center gap-1 h-5 px-1.5 rounded-xs border text-[9.5px] whitespace-nowrap ${fm.toneClass}`}
                >
                  <span>{fm.glyph}</span>
                  <span>{fm.label}</span>
                </span>
              );
            })()}

            <div className="flex items-center gap-0" title="地质时钟演化倍速 (Ga/s)">
              {[
                { label: '暂停', rate: 0 },
                { label: '0.05Ga/s', rate: 0.05 },
                { label: '0.2Ga/s', rate: 0.2 },
                { label: '0.6Ga/s', rate: 0.6 },
              ].map((s) => {
                const active = Math.abs(telemetry.lifecycle.timeScaleGaPerSec - s.rate) < 0.01;
                return (
                  <button
                    key={s.label}
                    type="button"
                    tabIndex={-1}
                    data-testid={`hud-lifecycle-speed-${s.rate}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSetLifecycleParams?.({ timeScaleGaPerSec: s.rate });
                    }}
                    className={`h-5 px-1.5 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100'
                        : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
                    }`}
                  >
                    {s.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-lifecycle-coupling-btn"
              onClick={(e) => {
                e.currentTarget.blur();
                onSetLifecycleParams?.({ couplingEnabled: !telemetry.lifecycle.couplingEnabled });
              }}
              title="将 FVM 物种通量、火山脱气与硅酸盐风化双向耦合至全局大气压、云量与热辐射平衡"
              className={`h-5 px-1.5 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap transition-colors ${
                telemetry.lifecycle.couplingEnabled
                  ? 'border-emerald-500/60 bg-emerald-950/45 text-emerald-200'
                  : 'border-slate-700 bg-[#0b101d] text-slate-400 hover:text-white'
              }`}
            >
              双向耦合:{telemetry.lifecycle.couplingEnabled ? '开' : '关'}
            </button>

            <span className="hidden lg:inline text-slate-400">
              核 <span className="text-orange-300">{telemetry.lifecycle.coreHeatTw.toFixed(0)}TW</span>
            </span>
            <span className="hidden md:inline text-slate-400">
              均温 <span className="text-amber-300">{telemetry.lifecycle.surfaceMeanTempC.toFixed(1)}°C</span>
            </span>
            <span className="hidden md:inline text-slate-400">
              O₂ <span className="text-emerald-300">{telemetry.lifecycle.atmosphericO2Pct.toFixed(1)}%</span>
            </span>
            <span
              className="hidden xl:inline text-slate-400"
              title={`臭氧柱 ${(telemetry.lifecycle.ozoneColumnDu ?? 0).toFixed(0)} DU · Bond反照率 ${(telemetry.lifecycle.planetaryAlbedo ?? 0.3).toFixed(2)} · 生物风化 ${(telemetry.lifecycle.bioticWeatheringMult ?? 1).toFixed(2)}×`}
            >
              O₃ <span className="text-teal-300">{(telemetry.lifecycle.ozoneColumnDu ?? 0).toFixed(0)}DU</span> · α{' '}
              <span className="text-slate-200">{(telemetry.lifecycle.planetaryAlbedo ?? 0.3).toFixed(2)}</span>
            </span>
            <div
              className="hidden xl:flex items-center gap-1 text-slate-400"
              title={`热力学稳态指数: ${telemetry.lifecycle.homeostasisIndex}/100`}
            >
              <span>稳态</span>
              <div className="w-10 h-2 rounded-[1px] border border-slate-700 bg-[#04070e] overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all"
                  style={{ width: `${Math.max(2, Math.min(100, telemetry.lifecycle.homeostasisIndex))}%` }}
                />
              </div>
              <span className="text-cyan-300">{telemetry.lifecycle.homeostasisIndex}</span>
            </div>
            {telemetry.geodynamicSummary && (
              <span className="hidden xl:inline text-slate-400">
                构造 <span className="text-emerald-300">{telemetry.geodynamicSummary.plateCount}板块</span>
              </span>
            )}
          </div>

          {telemetry.explorerEnv && (
            <div
              data-testid="hud-explorer-env-status"
              title={telemetry.explorerEnv.detail}
              className={`flex items-center gap-1.5 px-1.5 h-5 rounded-xs border whitespace-nowrap ${
                telemetry.explorerEnv.status === 'thermal_hazard'
                  ? 'border-rose-500/60 bg-rose-950/35 text-rose-200'
                  : telemetry.explorerEnv.status === 'hypoxia_low_p'
                    ? 'border-amber-500/60 bg-amber-950/35 text-amber-200'
                    : telemetry.explorerEnv.status === 'cold_stress'
                      ? 'border-cyan-500/60 bg-cyan-950/35 text-cyan-200'
                      : telemetry.explorerEnv.status === 'acidic_vent'
                        ? 'border-orange-500/60 bg-orange-950/35 text-orange-200'
                        : 'border-emerald-500/50 bg-emerald-950/30 text-emerald-200'
              }`}
            >
              <span>
                {telemetry.explorerEnv.status === 'optimal'
                  ? '●'
                  : telemetry.explorerEnv.status === 'cold_stress'
                    ? '❄'
                    : '▲'}
              </span>
              <span className="font-semibold">{telemetry.explorerEnv.label}</span>
              {/* Micro SVG Bar Meters for T / P / O2 */}
              <svg width="26" height="10" viewBox="0 0 26 10" className="shrink-0 hidden sm:block" aria-hidden="true">
                {/* Temp bar */}
                <rect x="0" y="1" width="7" height="8" fill="#0f172a" />
                <rect
                  x="0"
                  y={9 - Math.max(1, Math.min(8, Math.round(((telemetry.explorerEnv.localTempC + 60) / 220) * 8)))}
                  width="7"
                  height={Math.max(1, Math.min(8, Math.round(((telemetry.explorerEnv.localTempC + 60) / 220) * 8)))}
                  fill={telemetry.explorerEnv.localTempC > 80 ? '#fb7185' : telemetry.explorerEnv.localTempC < 0 ? '#38bdf8' : '#fbbf24'}
                />
                {/* Pressure bar */}
                <rect x="9" y="1" width="7" height="8" fill="#0f172a" />
                <rect
                  x="9"
                  y={9 - Math.max(1, Math.min(8, Math.round((telemetry.explorerEnv.localPressureAtm / 3.0) * 8)))}
                  width="7"
                  height={Math.max(1, Math.min(8, Math.round((telemetry.explorerEnv.localPressureAtm / 3.0) * 8)))}
                  fill="#22d3ee"
                />
                {/* O2 bar */}
                <rect x="18" y="1" width="7" height="8" fill="#0f172a" />
                <rect
                  x="18"
                  y={9 - Math.max(1, Math.min(8, Math.round((telemetry.explorerEnv.localO2Atm / 0.35) * 8)))}
                  width="7"
                  height={Math.max(1, Math.min(8, Math.round((telemetry.explorerEnv.localO2Atm / 0.35) * 8)))}
                  fill="#34d399"
                />
              </svg>
              <span className="hidden sm:inline text-[9.5px] opacity-85">
                {telemetry.explorerEnv.detail}
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export interface BottomParameterBenchProps {
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  activeTool: PlanetToolDef;
  studioOpen: boolean;
  dockOpen: boolean;
  iconOnlyMode?: boolean;
  buttonDisplayMode?: UiButtonDisplayMode;
  onToggleDock: () => void;
  onToggleStudio: () => void;
  onToggleSystem: () => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onClearWater: () => void;
  onResetPlanet: () => void;
}

export const BottomParameterBench: React.FC<BottomParameterBenchProps> = ({
  telemetry,
  config,
  activeTool,
  studioOpen,
  dockOpen,
  iconOnlyMode = false,
  buttonDisplayMode,
  onToggleDock,
  onToggleStudio,
  onToggleSystem,
  onUpdateConfig,
  onClearWater,
  onResetPlanet,
}) => {
  const displayMode: UiButtonDisplayMode =
    buttonDisplayMode ?? (iconOnlyMode ? 'icon_only' : 'both');
  const isIconOnly = displayMode === 'icon_only';
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';

  return (
    <footer
      data-testid="bottom-parameter-bench"
      className="shrink-0 w-full border-t border-slate-800 bg-[#080c15] text-slate-200 z-20"
    >
      {/* Compact Slim Bench Toggle Bar */}
      <div className="h-6 px-2.5 border-b border-slate-800/80 bg-[#0b101d] flex items-center justify-between gap-2 text-[10px] font-mono-tabular">
        <div className="flex items-center gap-2 min-w-0 truncate text-slate-400">
          {!isIconOnly && (
            <>
              <span className="text-slate-200 font-medium truncate">{activeTool.name}</span>
              <span aria-hidden="true">·</span>
            </>
          )}
          <span className="truncate">
            {isIconOnly ? 'R ' : '半径 '}
            {(config.brushRadius * activeTool.attributes.radiusMult).toPrecision(3)}m
          </span>
          <span aria-hidden="true">·</span>
          <span className="text-cyan-300 whitespace-nowrap">
            {isIconOnly ? '' : '角色 '}
            {formatPlayerScaleLabel(config.playerScale)}×
          </span>
          {!isIconOnly && telemetry.activePipelines && (
            <span
              data-testid="hud-active-pipelines-summary"
              className="hidden lg:inline text-slate-500 truncate"
              title={`地形: ${telemetry.activePipelines.terrainEngine} | 流体: ${telemetry.activePipelines.fluidEngine} | 代谢: ${telemetry.activePipelines.fvmEngine}`}
            >
              · {telemetry.activePipelines.terrainEngine} · {telemetry.activePipelines.fluidEngine}
            </span>
          )}
        </div>

        <button
          type="button"
          tabIndex={-1}
          aria-expanded={dockOpen}
          aria-label={dockOpen ? '收起参数台' : '展开参数台'}
          title={dockOpen ? '收起底部参数台' : '展开底部参数台'}
          data-testid="toggle-dock-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleDock();
          }}
          className={`h-5 rounded-xs border border-slate-700/80 bg-[#080c15] text-[10px] text-slate-300 hover:text-white hover:border-slate-500 transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
            isIconOnly ? 'w-6 px-0' : 'px-2'
          }`}
        >
          {dockOpen ? (
            <>
              {showBtnIcon && <ChevronDown className="w-3 h-3" />}
              {showBtnText && <span>收起参数台</span>}
            </>
          ) : (
            <>
              {showBtnIcon && <ChevronUp className="w-3 h-3" />}
              {showBtnText && <span>展开参数台</span>}
            </>
          )}
        </button>
      </div>

      {dockOpen && (
        <div
          data-testid="cad-bottom-dock"
          className="px-3 py-2 flex flex-col gap-2"
        >
          {/* Row 1: Active Tool Context & Quick Materials */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[11px] min-w-0">
              {showBtnIcon && (
                <span
                  className="w-4 h-4 flex items-center justify-center shrink-0"
                  style={{ color: activeTool.attributes.colorHex }}
                  title={activeTool.name}
                >
                  <ToolIcon iconName={activeTool.iconName} className="w-3.5 h-3.5" />
                </span>
              )}
              {showBtnText && (
                <span className="font-display font-semibold text-white whitespace-nowrap">
                  {activeTool.name}
                </span>
              )}
              {showBtnText && activeTool.keyHint && (
                <span className="font-mono-tabular text-[10px] text-slate-400 whitespace-nowrap">
                  [{activeTool.keyHint}]
                </span>
              )}
              {showBtnText && (
                <span className="hidden md:inline font-mono-tabular text-[10px] text-slate-400 whitespace-nowrap">
                  {activeTool.attributes.radiusMult.toFixed(1)}×半径 · {activeTool.attributes.strengthMult.toFixed(1)}×强度
                  {activeTool.attributes.thermalDeltaC !== 0 &&
                    ` · ${activeTool.attributes.thermalDeltaC > 0 ? '+' : ''}${activeTool.attributes.thermalDeltaC}°C`}
                </span>
              )}
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-tool-attrs-btn"
                aria-label="工具属性与自定义"
                title="工具属性调校与自定义工具工坊"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleStudio();
                }}
                data-active={studioOpen || undefined}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'create']))}
                className={`h-5 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                  isIconOnly ? 'w-6 px-0' : 'px-1.5'
                } ${
                  studioOpen
                    ? 'border-sky-400 bg-sky-950/70 text-sky-200'
                    : 'border-slate-700 bg-[#0d1322] text-slate-300 hover:border-sky-400/70 hover:text-white'
                }`}
              >
                {showBtnIcon && <SlidersHorizontal className="w-2.5 h-2.5" />}
                {showBtnText && <span>属性/自定义</span>}
              </button>
            </div>

            <div className="grid grid-cols-7 gap-0">
              {EDITOR_MATERIALS.map((mat) => {
                const active = config.material === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    tabIndex={-1}
                    aria-label={`材质 ${mat.label}`}
                    title={mat.label}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ material: mat.id });
                    }}
                    data-active={active || undefined}
                    {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                    className={`h-6 rounded-xs border text-[11px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                      isIconOnly ? 'w-6 px-0' : 'px-2'
                    } ${
                      active
                        ? 'border-emerald-400 text-white bg-slate-800'
                        : 'border-slate-800 text-slate-400 hover:text-slate-200 bg-[#0d1322]'
                    }`}
                  >
                    {showBtnIcon && (
                      <span
                        data-btn-swatch="true"
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: mat.swatch }}
                      />
                    )}
                    {showBtnText && <span>{mat.label}</span>}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Row 2: Unrestricted Numeric CAD Parameters + Ultra-Wide Scale Chips + World Actions */}
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 pt-1.5 border-t border-slate-800/90 text-[11px] text-slate-300">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <label
                className="flex items-center gap-1.5 whitespace-nowrap"
                title="笔刷半径 (m)"
              >
                {isIconOnly ? (
                  <Maximize2 className="w-3 h-3 text-slate-400 shrink-0" />
                ) : (
                  <span className="text-slate-400">笔刷半径</span>
                )}
                <NumericCadInput
                  value={config.brushRadius}
                  minValid={1e-9}
                  unit="m"
                  ariaLabel="笔刷半径"
                  testId="hud-brush-radius-input"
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
                  className="w-24"
                  onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
                />
              </label>

              <label
                className="flex items-center gap-1.5 whitespace-nowrap"
                title="笔刷强度"
              >
                {isIconOnly ? (
                  <Zap className="w-3 h-3 text-slate-400 shrink-0" />
                ) : (
                  <span className="text-slate-400">笔刷强度</span>
                )}
                <NumericCadInput
                  value={config.brushStrength}
                  minValid={0.01}
                  ariaLabel="笔刷强度"
                  testId="hud-brush-strength-input"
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
                  className="w-20"
                  onChangeValue={(v) => onUpdateConfig({ brushStrength: v })}
                />
              </label>

              <label
                className="flex items-center gap-1.5 whitespace-nowrap"
                title="引力系数 (g)"
              >
                {isIconOnly ? (
                  <Magnet className="w-3 h-3 text-slate-400 shrink-0" />
                ) : (
                  <span className="text-slate-400">引力系数</span>
                )}
                <NumericCadInput
                  value={config.gravityScale}
                  unit="g"
                  ariaLabel="引力系数"
                  testId="hud-gravity-scale-input"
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
                  className="w-20"
                  onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
                />
              </label>

              <label
                className="flex items-center gap-1.5 whitespace-nowrap"
                title="太阳高度角 (°)"
              >
                {isIconOnly ? (
                  <Sun className="w-3 h-3 text-slate-400 shrink-0" />
                ) : (
                  <span className="text-slate-400">太阳高度</span>
                )}
                <NumericCadInput
                  value={config.sunElevationDeg}
                  unit="°"
                  ariaLabel="太阳高度角"
                  testId="hud-sun-el-input"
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
                  className="w-20"
                  onChangeValue={(v) =>
                    onUpdateConfig({ sunElevationDeg: v })
                  }
                />
              </label>

              <div
                className="flex items-center gap-1.5 whitespace-nowrap"
                title="角色尺度倍率 (×)"
              >
                {isIconOnly ? (
                  <Footprints className="w-3 h-3 text-slate-400 shrink-0" />
                ) : (
                  <span className="text-slate-400">角色大小</span>
                )}
                <NumericCadInput
                  value={config.playerScale}
                  minValid={MIN_PLAYER_SCALE}
                  maxValid={MAX_PLAYER_SCALE}
                  unit="×"
                  ariaLabel="角色大小"
                  testId="hud-player-scale-input"
                  sliderScale="log"
                  sliderMin={1e-7}
                  sliderMax={1e6}
                  presets={QUICK_SCALE_CHIPS.map((c) => ({ label: c.label, value: c.value }))}
                  className="w-24"
                  onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
                />
                <div className="hidden xl:grid grid-cols-6 gap-0 pl-0.5">
                  {QUICK_SCALE_CHIPS.map((chip) => {
                    const isActive =
                      Math.abs(
                        Math.log10(Math.max(1e-12, config.playerScale)) -
                          Math.log10(chip.value),
                      ) < 0.08;
                    return (
                      <button
                        key={chip.label}
                        type="button"
                        tabIndex={-1}
                        onClick={(e) => {
                          e.currentTarget.blur();
                          onUpdateConfig({ playerScale: chip.value });
                        }}
                        data-active={isActive || undefined}
                        {...buildExplicitButtonMarkerProps(
                          typesToMarkerColors(['play', 'planet_scale', 'cosmos_scale']),
                        )}
                        className={`h-5 px-1 rounded-xs border text-[9px] font-mono-tabular cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                            : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-0 ml-auto">
              <button
                type="button"
                tabIndex={-1}
                title="全局系统设置"
                aria-label="全局设置"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleSystem();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['system', 'layout']))}
                className={`h-7 rounded-xs border border-slate-700 hover:border-sky-400/80 bg-[#0d1322] text-slate-300 hover:text-white text-[11px] cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1 transition-colors ${
                  isIconOnly ? 'w-7 px-0' : 'px-2.5'
                }`}
              >
                {showBtnIcon && <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" />}
                {showBtnText && <span>全局设置</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="排空全部水体粒子"
                aria-label="排空水体"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onClearWater();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['material', 'danger']))}
                className={`h-7 rounded-xs border border-slate-700 hover:border-cyan-400/80 bg-[#0d1322] text-slate-300 hover:text-white text-[11px] cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1 transition-colors ${
                  isIconOnly ? 'w-7 px-0' : 'px-2.5'
                }`}
              >
                {showBtnIcon && <Droplets className="w-3.5 h-3.5 shrink-0" />}
                {showBtnText && <span>排空水体</span>}
              </button>
              <button
                type="button"
                tabIndex={-1}
                title="随机重置当前星球"
                aria-label="随机重置"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onResetPlanet();
                }}
                {...buildExplicitButtonMarkerProps(typesToMarkerColors(['danger', 'planet_scale']))}
                className={`h-7 rounded-xs border border-slate-700 hover:border-amber-400/80 bg-[#0d1322] text-slate-300 hover:text-white text-[11px] cursor-pointer whitespace-nowrap shrink-0 flex items-center justify-center gap-1 transition-colors ${
                  isIconOnly ? 'w-7 px-0' : 'px-2.5'
                }`}
              >
                {showBtnIcon && <RotateCcw className="w-3.5 h-3.5 shrink-0" />}
                {showBtnText && <span>随机重置</span>}
              </button>
            </div>
          </div>
        </div>
      )}
    </footer>
  );
};
