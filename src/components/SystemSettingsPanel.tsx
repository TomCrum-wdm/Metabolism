import React from 'react';
import {
  ArrowDownToLine,
  BookOpen,
  Check,
  Compass,
  Copy,
  Cpu,
  Crosshair,
  Eye,
  EyeOff,
  LayoutPanelLeft,
  Lock,
  Maximize2,
  Minimize2,
  Monitor,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Unlock,
  UserCheck,
  X,
} from 'lucide-react';
import { PagedScrollContainer } from './PagedScrollbar';
import { RenderStyleControls } from './RenderStyleControls';
import { CompoundEyeControls } from './CompoundEyeControls';
import {
  BrowserAdaptConfig,
  BrowserCapabilities,
  copyTextReliable,
  DEFAULT_BROWSER_ADAPT_CONFIG,
  detectBrowserCapabilities,
  FullscreenRuntimeMode,
  resolveBrowserAdaptConfig,
} from '../engine/browserAdapt';
import { formatShortBuildStamp } from '../engine/appVersion';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { PWAInstallButton } from './PWAInstallButton';
import {
  DEFAULT_GLOBAL_SLIDER_PREFS,
  getGlobalSliderPrefs,
  SLIDER_SNAP_LABELS,
  SLIDER_SPEED_TABLE,
  SliderSnapMode,
  SliderSpeedPreset,
  subscribeGlobalSliderPrefs,
  updateGlobalSliderPrefs,
} from '../engine/smartSlider';
import { SmartRangeSlider } from './SmartRangeSlider';
import { COORD_SYSTEM_SPECS, CoordSystemId } from '../engine/coordinates';
import {
  computeCharacterScaleMetrics,
  DEFAULT_PLAYER_SCALE,
  formatPlayerScaleLabel,
  GYROSCOPE_STYLE_OPTIONS,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
  resolveGyroscopeStyle,
} from '../engine/cameraMath';
import {
  buildRenderQualityConfig,
  DEFAULT_RENDER_QUALITY,
  RayTracingMode,
  RENDER_QUALITY_PRESETS,
  RenderQualityConfig,
  RenderQualityPreset,
  ShadowQualityLevel,
} from '../engine/renderQuality';
import { DEFAULT_PLANET_RADIUS } from '../engine/gravity';
import { TerrainOverlayMode, TerrainRenderMode } from '../engine/voxelPlanet';
import {
  LOCOMOTION_MODES,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import { LodMode, SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { NumericCadInput } from './NumericCadInput';

interface SystemSettingsPanelProps {
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  autoSaveEnabled: boolean;
  touchEnabled: boolean;
  leftDockOpen: boolean;
  bottomDockOpen: boolean;
  workspaceDensity: 'compact' | 'standard';
  uiLayoutMode: UiLayoutMode;
  iconOnlyMode?: boolean;
  newTabUrl?: string;
  browserCaps?: BrowserCapabilities;
  fullscreenMode?: FullscreenRuntimeMode;
  zenViewport?: boolean;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  onToggleIconOnlyMode?: () => void;
  onOpenCompanion?: () => void;
  onToggleFullscreen?: () => void;
  onToggleZenViewport?: () => void;
  onOpenShareModal?: () => void;
  onToggleAutoSave: (enabled: boolean) => void;
  onToggleTouch: () => void;
  onToggleLeftDock: () => void;
  onToggleBottomDock: () => void;
  onChangeDensity: (density: 'compact' | 'standard') => void;
  onResetAllDefaults: () => void;
  onLevelHorizon?: () => void;
  onTogglePointerLock?: () => void;
  onClose: () => void;
}

const SCALE_PRESETS: ReadonlyArray<{ label: string; value: number; title: string }> = [
  { label: '10⁻⁷×', value: 1e-7, title: '微米纳米尺度 (0.0000001×)' },
  { label: '10⁻⁴×', value: 1e-4, title: '细胞微生物尺度 (0.0001×)' },
  { label: '10⁻²×', value: 0.01, title: '毫米微缩尺度 (0.01×)' },
  { label: '0.35×', value: DEFAULT_PLAYER_SCALE, title: '默认探索尺度 (0.35×)' },
  { label: '1×', value: 1, title: '标准人形比例 (1×)' },
  { label: '10³×', value: 1000, title: '巨构巨人尺度 (1,000×)' },
  { label: '10⁶×', value: 1e6, title: '行星泰坦尺度 (1,000,000×)' },
];

const OVERLAY_OPTIONS: ReadonlyArray<{ id: TerrainOverlayMode; label: string }> = [
  { id: 'material', label: '岩性材质' },
  { id: 'temperature', label: '温度场' },
  { id: 'pressure', label: '压力应力场' },
  { id: 'density', label: '圈层密度' },
  { id: 'lod', label: 'LOD网格' },
  { id: 'metabolism', label: '代谢场' },
];

export const SystemSettingsPanel: React.FC<SystemSettingsPanelProps> = ({
  config,
  telemetry,
  autoSaveEnabled,
  touchEnabled,
  leftDockOpen,
  bottomDockOpen,
  workspaceDensity,
  uiLayoutMode,
  iconOnlyMode = false,
  newTabUrl,
  browserCaps,
  fullscreenMode = 'off',
  zenViewport = false,
  onUpdateConfig,
  onChangeLocomotionMode,
  onChangeUiLayoutMode,
  onToggleIconOnlyMode,
  onOpenCompanion,
  onToggleFullscreen,
  onToggleZenViewport,
  onOpenShareModal,
  onToggleAutoSave,
  onToggleTouch,
  onToggleLeftDock,
  onToggleBottomDock,
  onChangeDensity,
  onResetAllDefaults,
  onLevelHorizon,
  onTogglePointerLock,
  onClose,
}) => {
  const [sliderPrefs, setSliderPrefs] = React.useState(getGlobalSliderPrefs);
  const [copiedUrlQuick, setCopiedUrlQuick] = React.useState(false);
  React.useEffect(() => subscribeGlobalSliderPrefs(() => setSliderPrefs(getGlobalSliderPrefs())), []);
  const appUpdate = useAppUpdate();
  const adaptCfg = resolveBrowserAdaptConfig(config.browserAdapt);
  const resolvedCaps = browserCaps ?? detectBrowserCapabilities();
  const patchBrowserAdapt = (partial: Partial<BrowserAdaptConfig>) => {
    onUpdateConfig({
      browserAdapt: { ...adaptCfg, ...partial },
    });
  };

  const rq: RenderQualityConfig = config.renderQuality ?? DEFAULT_RENDER_QUALITY;
  const planetScale = telemetry.planetRadius / DEFAULT_PLANET_RADIUS;
  const charMetrics = computeCharacterScaleMetrics(
    planetScale,
    config.playerScale,
    config.gravityScale,
    telemetry.nativeVoxelSize,
  );

  const patchQuality = (partial: Partial<RenderQualityConfig>) => {
    onUpdateConfig({
      renderQuality: { ...rq, ...partial },
    });
  };

  const rtLabels: Record<RayTracingMode, string> = {
    off: '关闭',
    ssr: 'SSR反射',
    ssgi_ssr: 'SSGI全追',
  };

  const shadowLabels: Record<ShadowQualityLevel, string> = {
    standard: '1K',
    high: '2K',
    ultra: '4K',
  };

  const padClass = workspaceDensity === 'compact' ? 'p-2 space-y-2' : 'p-2.5 space-y-2.5';

  return (
    <section
      data-testid="system-settings-panel"
      className="flex-1 min-h-0 flex flex-col bg-[#080c15] text-slate-200 overflow-hidden"
    >
      {/* Panel Header */}
      <div className="px-3 py-2 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-xs font-semibold text-white truncate">
              全局系统设置与参数标定
            </h2>
            <p className="text-[10px] font-mono-tabular text-slate-400 truncate">
              实时同步引擎 · 自动写入本地持久化配置
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            tabIndex={-1}
            data-testid="system-reset-defaults-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onResetAllDefaults();
            }}
            title="清空自定义偏好并恢复全局默认设置"
            className="h-6 px-2 rounded-xs border border-slate-700 bg-[#080c15] hover:border-amber-400/80 text-[10px] text-slate-300 hover:text-amber-200 flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <RotateCcw className="w-3 h-3 shrink-0" />
            <span>恢复默认</span>
          </button>
          <button
            type="button"
            tabIndex={-1}
            data-testid="system-settings-close-btn"
            onClick={onClose}
            aria-label="关闭系统设置"
            className="w-6 h-6 rounded-xs border border-slate-800 bg-[#080c15] hover:border-slate-500 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Engineering Parameters */}
      <PagedScrollContainer
        outwardSide="left"
        pagerPlacement="footer"
        testId="system-settings-scroller"
        className="flex-1 min-h-0"
        viewportClassName={`text-[11px] ${padClass}`}
      >
        {/* Section 1: Character Scale (Unrestricted) & Locomotion Kinematics */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <UserCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>角色多尺度比例与操控</span>
            </span>
            <span
              data-testid="system-scale-readout"
              className="font-mono-tabular text-[10.5px] text-cyan-300 font-semibold"
            >
              {formatPlayerScaleLabel(config.playerScale)}×
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
              <span>极微 10⁻¹² 至 极巨 10¹² (无级对数滑块 + 自由数值输入)</span>
              <span className="font-mono-tabular text-slate-300 shrink-0">
                眼高 {charMetrics.eyeHeight < 1e-3 || charMetrics.eyeHeight >= 1e5
                  ? `${charMetrics.eyeHeight.toExponential(1)}m`
                  : `${charMetrics.eyeHeight.toFixed(3)}m`}
              </span>
            </div>

            <NumericCadInput
              value={config.playerScale}
              minValid={MIN_PLAYER_SCALE}
              maxValid={MAX_PLAYER_SCALE}
              unit="×"
              ariaLabel="全局角色大小倍率"
              testId="system-player-scale-input"
              sliderScale="log"
              sliderMin={1e-7}
              sliderMax={1e6}
              onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
            />

            <div className="grid grid-cols-7 gap-1 pt-0.5">
              {SCALE_PRESETS.map((preset) => {
                const isNear =
                  Math.abs(Math.log10(Math.max(1e-12, config.playerScale)) - Math.log10(preset.value)) < 0.08;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    tabIndex={-1}
                    data-testid={`scale-preset-${preset.value}`}
                    title={preset.title}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onUpdateConfig({ playerScale: preset.value });
                    }}
                    className={`h-6 px-0.5 rounded-xs border text-[9.5px] font-mono-tabular cursor-pointer whitespace-nowrap transition-colors ${
                      isNear
                        ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200 font-semibold'
                        : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <div className="space-y-1 pt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-[10px]">
                <span className="text-slate-400">玩家运动与飞行模式 [H 切换]</span>
                <span className="font-mono-tabular text-cyan-300">
                  {LOCOMOTION_MODES.find((m) => m.id === config.locomotionMode)?.shortLabel ?? '走路喷气'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1">
                {LOCOMOTION_MODES.map((m) => {
                  const active = config.locomotionMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`sys-locomotion-${m.id}`}
                      title={`${m.label}：${m.desc}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onChangeLocomotionMode(m.id);
                      }}
                      className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap transition-colors ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200 font-semibold'
                          : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {m.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-slate-800/80">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">视角灵敏度</span>
              <NumericCadInput
                value={config.mouseSensitivity ?? 1.0}
                minValid={0.1}
                maxValid={5.0}
                unit="×"
                ariaLabel="鼠标灵敏度"
                testId="system-mouse-sens-input"
                sliderMin={0.2}
                sliderMax={3.0}
                sliderStep={0.05}
                onChangeValue={(v) => onUpdateConfig({ mouseSensitivity: v })}
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">摄像机阻尼平滑</span>
              <NumericCadInput
                value={config.cameraDamping ?? 1.0}
                minValid={0.2}
                maxValid={4.0}
                unit="×"
                ariaLabel="摄像机阻尼"
                testId="system-camera-damping-input"
                sliderMin={0.3}
                sliderMax={2.5}
                sliderStep={0.05}
                onChangeValue={(v) => onUpdateConfig({ cameraDamping: v })}
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">移动速度倍率</span>
              <NumericCadInput
                value={config.fpsSpeedMult ?? 1.0}
                minValid={0.05}
                maxValid={20.0}
                unit="×"
                ariaLabel="漫游速度倍率"
                testId="system-speed-mult-input"
                sliderScale="log"
                sliderMin={0.1}
                sliderMax={5.0}
                onChangeValue={(v) => onUpdateConfig({ fpsSpeedMult: v })}
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">主相机广角 FOV</span>
              <NumericCadInput
                value={config.perspectiveFov}
                minValid={18}
                maxValid={115}
                unit="°"
                ariaLabel="视角FOV"
                testId="system-fov-input"
                sliderMin={18}
                sliderMax={115}
                sliderStep={1}
                onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">全局重力倍率</span>
              <NumericCadInput
                value={config.gravityScale}
                minValid={0}
                maxValid={100}
                unit="g"
                ariaLabel="重力系数"
                testId="system-gravity-input"
                sliderMin={0}
                sliderMax={4}
                sliderStep={0.05}
                onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">恒星高度角</span>
              <NumericCadInput
                value={config.sunElevationDeg}
                minValid={-90}
                maxValid={90}
                unit="°"
                ariaLabel="太阳高度角"
                testId="system-sun-el-input"
                sliderMin={-90}
                sliderMax={90}
                sliderStep={1}
                onChangeValue={(v) => onUpdateConfig({ sunElevationDeg: v })}
              />
            </label>
          </div>

          <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-slate-400">智能视角与极点环绕控制</span>
              <span className="font-mono-tabular text-sky-300">
                {telemetry.orbitCameraUnlocked ? '360° 极点已解锁' : '常规极点限制'}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1">
              <button
                type="button"
                tabIndex={-1}
                data-testid="sys-orbit-unlock-btn"
                aria-pressed={Boolean(config.orbitCameraUnlocked)}
                title="解锁环绕相机南北极点俯仰限制，可 360° 连续环绕 [O]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked });
                }}
                className={`h-6 px-1.5 rounded-xs border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  config.orbitCameraUnlocked
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                }`}
              >
                {config.orbitCameraUnlocked ? (
                  <Unlock className="w-3 h-3 text-cyan-300 shrink-0" />
                ) : (
                  <Lock className="w-3 h-3 text-slate-400 shrink-0" />
                )}
                <span>{config.orbitCameraUnlocked ? '极点已解锁' : '环绕解锁 [O]'}</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="sys-smart-cam-btn"
                aria-pressed={config.smartCameraEnabled ?? true}
                title="智能相机防遮挡弹簧臂与温和转弯辅助"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ smartCameraEnabled: !(config.smartCameraEnabled ?? true) });
                }}
                className={`h-6 px-1.5 rounded-xs border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  (config.smartCameraEnabled ?? true)
                    ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-400 hover:border-slate-600'
                }`}
              >
                <Sparkles className="w-3 h-3 shrink-0" />
                <span>智能相机</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                data-testid="sys-gyro-hud-btn"
                aria-pressed={config.showGyroscopeHud ?? true}
                title="在视口角落显示三维陀螺仪人工地平线 [F7]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({ showGyroscopeHud: !(config.showGyroscopeHud ?? true) });
                }}
                className={`h-6 px-1.5 rounded-xs border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                  (config.showGyroscopeHud ?? true)
                    ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-400 hover:border-slate-600'
                }`}
              >
                <Compass className="w-3 h-3 shrink-0" />
                <span>陀螺仪 [F7]</span>
              </button>
            </div>

            <div className="space-y-1 pt-0.5">
              <div className="flex items-center justify-between text-[9.5px]">
                <span className="text-slate-400">XYZ 陀螺仪样式</span>
                <span className="font-mono-tabular text-cyan-300">
                  {GYROSCOPE_STYLE_OPTIONS.find(
                    (o) => o.id === resolveGyroscopeStyle(config.gyroscopeStyle),
                  )?.label ?? '航空地平线球'}
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1">
                {GYROSCOPE_STYLE_OPTIONS.map((opt) => {
                  const active = resolveGyroscopeStyle(config.gyroscopeStyle) === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`sys-gyro-style-${opt.id}`}
                      title={opt.desc}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onUpdateConfig({ gyroscopeStyle: opt.id, showGyroscopeHud: true });
                      }}
                      className={`h-6 px-1 rounded-xs border text-[9px] cursor-pointer whitespace-nowrap truncate transition-colors ${
                        active
                          ? 'border-cyan-400 bg-cyan-950/80 text-cyan-100 font-semibold'
                          : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      {opt.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-1.5 border-t border-slate-800/80 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] text-slate-400">真实多视点生物复眼光学</span>
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="sys-activate-compound-eye-btn"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({
                      cameraMode: config.cameraMode === 'compoundEye' ? 'explorer' : 'compoundEye',
                    });
                  }}
                  className={`h-5 px-2 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap transition-colors ${
                    config.cameraMode === 'compoundEye'
                      ? 'border-amber-400 bg-amber-950/80 text-amber-100 font-semibold'
                      : 'border-slate-700 bg-[#080c15] text-amber-300 hover:border-amber-400'
                  }`}
                >
                  {config.cameraMode === 'compoundEye' ? '当前已启用复眼 · 切回探索' : '切换至生物复眼相机'}
                </button>
              </div>
              <CompoundEyeControls
                compact
                value={config.compoundEye}
                telemetry={telemetry}
                onChange={(compoundEye) => onUpdateConfig({ compoundEye })}
              />
            </div>

            {(onLevelHorizon || onTogglePointerLock) && (
              <div className="grid grid-cols-2 gap-1">
                {onLevelHorizon && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="sys-level-horizon-btn"
                    title="一键平视归正地平线 [\]"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onLevelHorizon();
                    }}
                    className="h-6 px-2 rounded-xs border border-slate-700 bg-[#080c15] hover:border-emerald-400 text-[9.5px] text-emerald-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3 h-3 shrink-0" />
                    <span>平视归正 [\]</span>
                  </button>
                )}
                {onTogglePointerLock && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="sys-pointer-lock-btn"
                    aria-pressed={telemetry.pointerLocked}
                    title="锁定鼠标指针实现 FPS 无边界转视角 (Esc 退出)"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onTogglePointerLock();
                    }}
                    className={`h-6 px-2 rounded-xs border text-[9.5px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                      telemetry.pointerLocked
                        ? 'border-amber-400 bg-amber-950/75 text-amber-100 font-semibold'
                        : 'border-slate-700 bg-[#080c15] text-slate-200 hover:border-amber-400'
                    }`}
                  >
                    <Crosshair className="w-3 h-3 shrink-0" />
                    <span>{telemetry.pointerLocked ? '已锁准星 (Esc解锁)' : '锁准星视角'}</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Section 2: Graphics, Ray Tracing & Voxel Surface */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <Monitor className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>渲染管线与体素表面质量</span>
            </span>
            <span className="font-mono-tabular text-[10px] text-slate-400">
              {RENDER_QUALITY_PRESETS.find((p) => p.id === rq.preset)?.shortLabel ?? rq.preset}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {RENDER_QUALITY_PRESETS.filter(
              (p): p is typeof p & { id: Exclude<RenderQualityPreset, 'offline_raytraced'> } =>
                p.id !== 'offline_raytraced',
            ).map((preset) => {
              const active = rq.preset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`sys-quality-${preset.id}`}
                  onClick={() =>
                    onUpdateConfig({ renderQuality: buildRenderQualityConfig(preset.id) })
                  }
                  className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'border-sky-400 bg-sky-950/75 text-sky-200 font-semibold'
                      : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {preset.shortLabel}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 block">实时光追策略</span>
              <div className="grid grid-cols-3 gap-0.5">
                {(['off', 'ssr', 'ssgi_ssr'] as ReadonlyArray<RayTracingMode>).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    tabIndex={-1}
                    onClick={() => patchQuality({ rayTracingMode: mode })}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      rq.rayTracingMode === mode
                        ? 'border-cyan-400 bg-cyan-950/70 text-cyan-200 font-medium'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {rtLabels[mode]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[10px] text-slate-400 block">阴影分辨率</span>
              <div className="grid grid-cols-3 gap-0.5">
                {(['standard', 'high', 'ultra'] as ReadonlyArray<ShadowQualityLevel>).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    tabIndex={-1}
                    onClick={() => patchQuality({ shadowQuality: lvl })}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      rq.shadowQuality === lvl
                        ? 'border-amber-400 bg-amber-950/70 text-amber-200 font-medium'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {shadowLabels[lvl]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <div>
              <span className="text-[10px] text-slate-400 block mb-1">体素网格风格</span>
              <div className="grid grid-cols-2 gap-1">
                {(['smooth', 'blocky'] as ReadonlyArray<TerrainRenderMode>).map((m) => (
                  <button
                    key={m}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ terrainRenderMode: m })}
                    className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                      config.terrainRenderMode === m
                        ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                        : 'border-slate-800 bg-[#080c15] text-slate-300'
                    }`}
                  >
                    {m === 'smooth' ? '平滑等值面' : '方块化体素'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="text-[10px] text-slate-400 block mb-1">地表物理场叠加</span>
              <select
                value={config.terrainOverlay}
                onChange={(e) =>
                  onUpdateConfig({ terrainOverlay: e.target.value as TerrainOverlayMode })
                }
                className="w-full h-6 rounded-xs border border-slate-700 bg-[#080c15] px-1.5 text-[10px] text-slate-200 focus:outline-none focus:border-sky-400"
              >
                {OVERLAY_OPTIONS.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Explicit Render Style Selector Block (3-way synced with Top Bar & Radial Menu) */}
          <div className="pt-2 border-t border-slate-800/80">
            <RenderStyleControls
              config={config}
              onUpdateConfig={onUpdateConfig}
              compact
              testIdPrefix="sys-render"
            />
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 pt-1 border-t border-slate-800/80 text-[10.5px]">
            {[
              { key: 'pbrEnhanced' as const, label: 'PBR 程序纹理增强', val: rq.pbrEnhanced },
              { key: 'aoEnabled' as const, label: '屏幕环境光遮蔽 AO', val: rq.aoEnabled },
              { key: 'bloomEnabled' as const, label: '高光辉光 Bloom', val: rq.bloomEnabled },
              { key: 'volumetricFog' as const, label: '体积大气透视散射', val: rq.volumetricFog },
            ].map((item) => (
              <label key={item.key} className="flex items-center justify-between cursor-pointer">
                <span className="text-slate-300 truncate">{item.label}</span>
                <input
                  type="checkbox"
                  checked={item.val}
                  onChange={(e) => patchQuality({ [item.key]: e.target.checked })}
                  className="accent-sky-400 cursor-pointer"
                />
              </label>
            ))}

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300 truncate">方块体素边线轮廓</span>
              <input
                type="checkbox"
                checked={config.voxelEdges}
                onChange={(e) => onUpdateConfig({ voxelEdges: e.target.checked })}
                className="accent-emerald-400 cursor-pointer"
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300 truncate">线框调试轮廓</span>
              <input
                type="checkbox"
                checked={config.wireframe}
                onChange={(e) => onUpdateConfig({ wireframe: e.target.checked })}
                className="accent-amber-400 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Section 3: Distant Horizons LOD & Streaming Budget */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <Cpu className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>遥远地平线 LOD 与分块流式预算</span>
            </span>
            <span className="font-mono-tabular text-[10px] text-emerald-300">
              活动块 {telemetry.activeChunks}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-1">
            {(['auto', 0, 1, 2] as ReadonlyArray<LodMode>).map((mode) => (
              <button
                key={String(mode)}
                type="button"
                tabIndex={-1}
                onClick={() => onUpdateConfig({ lodMode: mode })}
                className={`h-6 rounded-xs border text-[10px] cursor-pointer whitespace-nowrap ${
                  config.lodMode === mode
                    ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-300'
                }`}
              >
                {mode === 'auto' ? '自动分级' : `强制 LOD${mode}`}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-3 gap-1.5">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">LOD0 阈值</span>
              <NumericCadInput
                value={config.lod0Dist}
                minValid={0.1}
                unit="m"
                ariaLabel="LOD0 距离阈值"
                sliderMin={2}
                sliderMax={Math.max(40, Math.round(telemetry.planetRadius * 3))}
                onChangeValue={(v) => onUpdateConfig({ lod0Dist: v })}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">LOD1 阈值</span>
              <NumericCadInput
                value={config.lod1Dist}
                minValid={0.2}
                unit="m"
                ariaLabel="LOD1 距离阈值"
                sliderMin={4}
                sliderMax={Math.max(80, Math.round(telemetry.planetRadius * 6))}
                onChangeValue={(v) => onUpdateConfig({ lod1Dist: v })}
              />
            </label>
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">地平线流预算</span>
              <NumericCadInput
                value={config.horizonStreamBudget ?? 1.0}
                minValid={0.25}
                maxValid={4.0}
                unit="×"
                ariaLabel="远景网格重建预算"
                testId="system-horizon-budget-input"
                sliderMin={0.25}
                sliderMax={3.0}
                sliderStep={0.05}
                onChangeValue={(v) => onUpdateConfig({ horizonStreamBudget: v })}
              />
            </label>
          </div>
        </div>

        {/* Section 3B: Full GPU Voxel Pipeline & Multiphase Thermodynamic Fluid Engine */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <Cpu className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span>全 GPU 体素管线与多相地质流体</span>
            </span>
            <span className="font-mono-tabular text-[10px] text-orange-300">
              {telemetry.gpuVoxel?.active || telemetry.gpuFluidActive ? `${telemetry.backend} Compute` : `${telemetry.backend} 兼容回退`}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[10px]">
            <label className="flex items-center justify-between gap-1.5 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1.5 cursor-pointer">
              <span className="text-slate-300 truncate" title="全 GPU 体素剔除/温压管线">
                GPU 体素剔除/温压
              </span>
              <input
                type="checkbox"
                data-testid="sys-gpu-voxel-toggle"
                checked={config.gpuVoxelPipelineEnabled ?? true}
                onChange={(e) => onUpdateConfig({ gpuVoxelPipelineEnabled: e.target.checked })}
                className="accent-orange-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1.5 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1.5 cursor-pointer">
              <span className="text-slate-300 truncate" title="启用 GPU 多相 PIC 流体 (水 / 熔岩 / 蒸汽)">
                GPU 多相 PIC 流体
              </span>
              <input
                type="checkbox"
                data-testid="sys-gpu-fluid-toggle"
                checked={config.gpuMultiphaseFluidEnabled ?? true}
                onChange={(e) => onUpdateConfig({ gpuMultiphaseFluidEnabled: e.target.checked })}
                className="accent-cyan-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1.5 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1.5 cursor-pointer col-span-2 sm:col-span-1">
              <span className="text-slate-300 truncate" title="流体-岩石耦合 (高压侵蚀 / 岩浆冷却固结玄武岩)">
                流体-岩石耦合
              </span>
              <input
                type="checkbox"
                data-testid="sys-fluid-coupling-toggle"
                checked={config.fluidGeoCouplingEnabled ?? true}
                onChange={(e) => onUpdateConfig({ fluidGeoCouplingEnabled: e.target.checked })}
                className="accent-amber-400 cursor-pointer shrink-0"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80">
            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">岩浆注入温度</span>
              <NumericCadInput
                value={config.magmaInjectionTempK ?? 1480}
                minValid={950}
                maxValid={2400}
                unit="K"
                ariaLabel="岩浆注入温度"
                testId="sys-magma-temp-input"
                sliderMin={950}
                sliderMax={2200}
                sliderStep={10}
                onChangeValue={(v) => onUpdateConfig({ magmaInjectionTempK: v })}
              />
            </label>

            <label className="space-y-1">
              <span className="text-[10px] text-slate-400 block">流体静压耦合倍率</span>
              <NumericCadInput
                value={config.fluidPressureScale ?? 1.0}
                minValid={0.1}
                maxValid={5.0}
                unit="×"
                ariaLabel="流体静压耦合倍率"
                testId="sys-pressure-scale-input"
                sliderMin={0.25}
                sliderMax={4.0}
                sliderStep={0.05}
                onChangeValue={(v) => onUpdateConfig({ fluidPressureScale: v })}
              />
            </label>
          </div>

          <div className="rounded-xs border border-slate-800/90 bg-[#060911] px-2 py-1.5 grid grid-cols-2 gap-x-2 gap-y-1 font-mono-tabular text-[10px]">
            <span className="text-slate-400">可见 GPU 体素实例</span>
            <span className="text-right text-slate-200">
              {(telemetry.gpuVoxel?.visibleSurfaceInstances ?? 0).toLocaleString()}
            </span>

            <span className="text-slate-400">流体多相 (水/熔/汽)</span>
            <span className="text-right text-cyan-300">
              {Math.round(telemetry.waterParticles)} /{' '}
              <span className="text-orange-400">{Math.round(telemetry.magmaParticles)}</span> /{' '}
              <span className="text-slate-200">{Math.round(telemetry.steamParticles)}</span>
            </span>

            <span className="text-slate-400">峰值压力 / 峰值温度</span>
            <span className="text-right text-amber-300">
              {telemetry.peakFluidPressureAtm.toFixed(1)} atm · {telemetry.peakFluidTempK.toFixed(0)}K
            </span>

            <span className="text-slate-400">Compute 耗时 / 显存</span>
            <span className="text-right text-emerald-300">
              {((telemetry.gpuVoxel?.lastDispatchMs ?? 0) + (telemetry.gpuFluid?.lastDispatchMs ?? 0)).toFixed(2)}ms ·{' '}
              {(((telemetry.gpuVoxel?.vramBytes ?? 0) + (telemetry.gpuFluid?.vramBytes ?? 0)) / (1024 * 1024)).toFixed(1)}MB
            </span>
          </div>
        </div>

        {/* Section 4: Coordinate Datum, Workspace Layout & Persistence */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span>坐标系基准与工程工作区布局</span>
            </span>
          </div>

          <label className="space-y-1 block">
            <span className="text-[10px] text-slate-400 block">默认实时空间坐标系</span>
            <select
              data-testid="system-crs-select"
              value={config.coordSystem}
              onChange={(e) => onUpdateConfig({ coordSystem: e.target.value as CoordSystemId })}
              className="w-full h-7 rounded-xs border border-slate-700 bg-[#080c15] px-2 text-[11px] font-mono-tabular text-cyan-200 focus:outline-none focus:border-cyan-400"
            >
              {COORD_SYSTEM_SPECS.map((spec) => (
                <option key={spec.id} value={spec.id}>
                  [{spec.code}] {spec.name}
                </option>
              ))}
            </select>
          </label>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 pt-0.5">
            <div className="rounded-xs border border-slate-800/80 bg-[#070b14] p-1.5 space-y-1">
              <span className="flex items-center gap-1 text-[9.5px] text-slate-400">
                <LayoutPanelLeft className="w-3 h-3 text-cyan-400 shrink-0" />
                <span className="truncate">界面布局 [F4]</span>
              </span>
              <div className="grid grid-cols-3 gap-1">
                {UI_LAYOUT_MODE_META.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`sys-ui-layout-${item.id}`}
                    title={item.desc}
                    onClick={() => onChangeUiLayoutMode(item.id)}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap px-1 ${
                      uiLayoutMode === item.id
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200 font-semibold'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xs border border-slate-800/80 bg-[#070b14] p-1.5 space-y-1">
              <span className="flex items-center gap-1 text-[9.5px] text-slate-400">
                <LayoutPanelLeft className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="truncate">面板排布密度</span>
              </span>
              <div className="grid grid-cols-2 gap-1">
                {(['standard', 'compact'] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onChangeDensity(d)}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      workspaceDensity === d
                        ? 'border-sky-400 bg-sky-950/70 text-sky-200'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {d === 'standard' ? '标准' : '紧凑'}
                  </button>
                ))}
              </div>
            </div>

            <div className="rounded-xs border border-slate-800/80 bg-[#070b14] p-1.5 space-y-1 col-span-2 sm:col-span-1">
              <span className="flex items-center gap-1 text-[9.5px] text-slate-400">
                {iconOnlyMode ? (
                  <Eye className="w-3 h-3 text-cyan-400 shrink-0" />
                ) : (
                  <EyeOff className="w-3 h-3 text-slate-400 shrink-0" />
                )}
                <span className="truncate">仅图标模式 [F8]</span>
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="sys-icon-only-toggle"
                onClick={() => onToggleIconOnlyMode?.()}
                className={`w-full h-6 px-2 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap transition-colors ${
                  iconOnlyMode
                    ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200 font-semibold'
                    : 'border-slate-800 bg-[#080c15] text-slate-300 hover:border-slate-600'
                }`}
              >
                {iconOnlyMode ? '已开启 · 仅图标' : '图标 + 文字'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800/80 text-[10px]">
            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">三维经纬网</span>
              <input
                type="checkbox"
                checked={config.showCoordGrid}
                onChange={(e) => onUpdateConfig({ showCoordGrid: e.target.checked })}
                className="accent-cyan-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">引力矢量场</span>
              <input
                type="checkbox"
                checked={config.showGravityVectors}
                onChange={(e) => onUpdateConfig({ showGravityVectors: e.target.checked })}
                className="accent-sky-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">左侧工具箱</span>
              <input
                type="checkbox"
                checked={leftDockOpen}
                onChange={onToggleLeftDock}
                className="accent-sky-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">底部参数台</span>
              <input
                type="checkbox"
                checked={bottomDockOpen}
                onChange={onToggleBottomDock}
                className="accent-sky-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">自动保存世界</span>
              <input
                type="checkbox"
                checked={autoSaveEnabled}
                onChange={(e) => onToggleAutoSave(e.target.checked)}
                className="accent-emerald-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">触屏虚拟摇杆</span>
              <input
                type="checkbox"
                checked={touchEnabled}
                onChange={onToggleTouch}
                className="accent-cyan-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">全局静音 [M]</span>
              <input
                type="checkbox"
                checked={config.muted}
                onChange={(e) => onUpdateConfig({ muted: e.target.checked })}
                className="accent-amber-400 cursor-pointer shrink-0"
              />
            </label>

            <label className="flex items-center justify-between gap-1 rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1 cursor-pointer">
              <span className="text-slate-300 truncate">分块边界线</span>
              <input
                type="checkbox"
                checked={config.showChunkBounds}
                onChange={(e) => onUpdateConfig({ showChunkBounds: e.target.checked })}
                className="accent-sky-400 cursor-pointer shrink-0"
              />
            </label>
          </div>
        </div>

        {/* Section 4B: Browser Precision Adaptation Suite */}
        <div
          data-testid="browser-precision-settings-section"
          className="rounded-xs border border-cyan-500/35 bg-[#0c111d] p-2.5 space-y-2"
        >
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5 gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-white min-w-0">
              <ShieldCheck className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">浏览器精密适配与防干扰专题</span>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => onUpdateConfig({ browserAdapt: { ...DEFAULT_BROWSER_ADAPT_CONFIG } })}
              className="text-[9.5px] text-slate-400 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
            >
              全部开启默认防护
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1.5 rounded-xs border border-slate-800/90 bg-[#060911] px-2 py-1.5 font-mono-tabular text-[10px]">
            <div>
              <span className="text-slate-400 block text-[9px]">运行容器</span>
              <span className="text-cyan-300 truncate block">
                {resolvedCaps.isStandalonePwa
                  ? 'PWA 独立窗口'
                  : resolvedCaps.isInIframe
                    ? '嵌入式框架'
                    : resolvedCaps.isMobileEdge
                      ? '移动端 Edge'
                      : resolvedCaps.isIOS
                        ? 'iOS Safari'
                        : '桌面/标准Web'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px]">全屏通道</span>
              <span
                className={
                  fullscreenMode !== 'off'
                    ? 'text-emerald-300'
                    : resolvedCaps.nativeFullscreenSupported
                      ? 'text-slate-200'
                      : 'text-amber-300'
                }
              >
                {fullscreenMode === 'native'
                  ? '原生全屏中'
                  : fullscreenMode === 'software'
                    ? '强制沉浸全屏'
                    : resolvedCaps.nativeFullscreenSupported
                      ? '原生全屏可用'
                      : '受限 · 强力接管'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[9px]">实时视口</span>
              <span className="text-slate-200">
                {resolvedCaps.viewportWidth}×{resolvedCaps.viewportHeight}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
            {onToggleFullscreen && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="browser-force-fullscreen-btn"
                onClick={() => onToggleFullscreen()}
                className={`h-7 px-2 rounded-xs border text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  fullscreenMode !== 'off'
                    ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                    : 'border-cyan-500/60 bg-cyan-950/50 hover:bg-cyan-900/65 text-cyan-100'
                }`}
              >
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-3 h-3 shrink-0" />
                ) : (
                  <Maximize2 className="w-3 h-3 shrink-0" />
                )}
                <span>{fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}</span>
              </button>
            )}

            {onToggleZenViewport && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="browser-zen-fullscreen-btn"
                onClick={() => onToggleZenViewport()}
                className={`h-7 px-2 rounded-xs border text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                  zenViewport
                    ? 'border-amber-400 bg-amber-950/70 text-amber-100'
                    : 'border-slate-700 bg-[#080c15] hover:border-sky-400 text-slate-200'
                }`}
              >
                <Eye className="w-3 h-3 shrink-0" />
                <span>{zenViewport ? '恢复UI边框' : '纯享无栏'}</span>
              </button>
            )}

            {onOpenShareModal && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="browser-smart-share-btn"
                onClick={onOpenShareModal}
                className="h-7 px-2 rounded-xs border border-sky-500/60 bg-sky-950/50 hover:bg-sky-900/70 text-[10px] font-medium text-sky-100 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Share2 className="w-3 h-3 shrink-0" />
                <span>智能分享</span>
              </button>
            )}

            <button
              type="button"
              tabIndex={-1}
              data-testid="browser-copy-link-btn"
              onClick={() => {
                const targetUrl =
                  newTabUrl || (typeof window !== 'undefined' ? window.location.href : '/');
                void copyTextReliable(targetUrl).then((ok) => {
                  if (ok) {
                    setCopiedUrlQuick(true);
                    window.setTimeout(() => setCopiedUrlQuick(false), 1800);
                  }
                });
              }}
              className={`h-7 px-2 rounded-xs border text-[10px] font-medium flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                copiedUrlQuick
                  ? 'border-emerald-400 bg-emerald-950/70 text-emerald-200'
                  : 'border-slate-700 bg-[#080c15] hover:border-emerald-400 text-slate-200'
              }`}
            >
              {copiedUrlQuick ? <Check className="w-3 h-3 shrink-0" /> : <Copy className="w-3 h-3 shrink-0" />}
              <span>{copiedUrlQuick ? '已复制链接' : '复制直达链'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[10px]">
            {(
              [
                {
                  key: 'disableBrowserZoom',
                  label: '禁用浏览器强制放大',
                  desc: '屏蔽 Ctrl+滚轮/Ctrl+加减与 Safari 双指页面缩放',
                  accent: 'accent-cyan-400',
                },
                {
                  key: 'disableTextSelection',
                  label: '禁用浏览器复制文字',
                  desc: '防止长按或误拖选中界面文字（输入框仍可正常复制）',
                  accent: 'accent-sky-400',
                },
                {
                  key: 'customContextMenu',
                  label: '替换浏览器右键菜单',
                  desc: '单击右键呼出精密快捷菜单（保留右键拖拽旋转星球）',
                  accent: 'accent-emerald-400',
                },
                {
                  key: 'blockContextMenuOnSwipe',
                  label: '疑似滑动屏蔽右键菜单',
                  desc: '滚动列表、拖动画布或手指滑动超出阈值时直接拦截右键与长按菜单',
                  accent: 'accent-amber-400',
                },
                {
                  key: 'disableBrowserGestures',
                  label: '禁用浏览器边缘/系统手势',
                  desc: '阻断侧滑返回、下拉刷新、拖拽幽灵图干扰游戏操控',
                  accent: 'accent-amber-400',
                },
                {
                  key: 'forceFullscreenFallback',
                  label: 'Edge/iOS 强制全屏接管',
                  desc: '系统拒绝原生全屏时自动切换至 100dvh 强制沉浸视口',
                  accent: 'accent-emerald-400',
                },
                {
                  key: 'visualViewportLock',
                  label: 'VisualViewport 动态锁定',
                  desc: '实时追踪移动端地址栏/输入法高度，消除底部遮挡',
                  accent: 'accent-cyan-400',
                },
                {
                  key: 'fluidRadialDrag',
                  label: '流畅模式径向菜单',
                  desc: '按住 UI 按钮直接拉出圆环，迅速拖向目标松手即生效',
                  accent: 'accent-cyan-400',
                },
              ] as ReadonlyArray<{
                key:
                  | 'disableBrowserZoom'
                  | 'disableTextSelection'
                  | 'customContextMenu'
                  | 'blockContextMenuOnSwipe'
                  | 'disableBrowserGestures'
                  | 'forceFullscreenFallback'
                  | 'visualViewportLock'
                  | 'fluidRadialDrag';
                label: string;
                desc: string;
                accent: string;
              }>
            ).map((item) => (
              <label
                key={item.key}
                title={item.desc}
                className="rounded-xs border border-slate-800/80 bg-[#070b14] px-2 py-1.5 flex items-start justify-between gap-2 cursor-pointer hover:border-slate-700"
              >
                <div className="min-w-0">
                  <span className="text-slate-100 font-medium block truncate">{item.label}</span>
                  <span className="text-[9px] text-slate-400 leading-tight block mt-0.5">
                    {item.desc}
                  </span>
                </div>
                <input
                  type="checkbox"
                  data-testid={`sys-browser-${item.key}`}
                  checked={adaptCfg[item.key]}
                  onChange={(e) => patchBrowserAdapt({ [item.key]: e.target.checked })}
                  className={`${item.accent} cursor-pointer shrink-0 mt-0.5`}
                />
              </label>
            ))}
          </div>

          <div
            data-testid="sys-context-trigger-settings"
            className="rounded-xs border border-slate-800/90 bg-[#060911] p-2 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[10.5px] font-semibold text-cyan-200 block truncate">
                  右键与长按分级触发阈值
                </span>
                <span className="text-[9px] text-slate-400 block">
                  相机/运动/物理场/工具等特殊按钮保持高响应；其余按钮与空白界面自动拉长防误触门槛
                </span>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {(
                  [
                    {
                      id: 'fast',
                      label: '灵敏',
                      patch: {
                        specialButtonTriggerMs: 240,
                        generalContextTriggerMs: 650,
                        generalRightClickHoldMs: 180,
                        swipeGuardDistancePx: 12,
                      },
                    },
                    {
                      id: 'std',
                      label: '推荐',
                      patch: {
                        specialButtonTriggerMs: DEFAULT_BROWSER_ADAPT_CONFIG.specialButtonTriggerMs,
                        generalContextTriggerMs: DEFAULT_BROWSER_ADAPT_CONFIG.generalContextTriggerMs,
                        generalRightClickHoldMs: DEFAULT_BROWSER_ADAPT_CONFIG.generalRightClickHoldMs,
                        swipeGuardDistancePx: DEFAULT_BROWSER_ADAPT_CONFIG.swipeGuardDistancePx,
                      },
                    },
                    {
                      id: 'strict',
                      label: '强防误触',
                      patch: {
                        specialButtonTriggerMs: 420,
                        generalContextTriggerMs: 1400,
                        generalRightClickHoldMs: 560,
                        swipeGuardDistancePx: 7,
                      },
                    },
                  ] as const
                ).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => patchBrowserAdapt(preset.patch)}
                    className="h-5 px-1.5 rounded-xs border border-slate-700 bg-[#0b101d] hover:border-cyan-400 text-[9px] text-slate-300 hover:text-cyan-200 cursor-pointer whitespace-nowrap"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px]">
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">滑动拦截判定距离</span>
                  <span className="font-mono-tabular text-amber-300">
                    {adaptCfg.swipeGuardDistancePx}px
                  </span>
                </div>
                <SmartRangeSlider
                  value={adaptCfg.swipeGuardDistancePx}
                  min={4}
                  max={28}
                  step={1}
                  title="滑动拦截判定距离"
                  unit="px"
                  accentColor="#fbbf24"
                  presets={[{ value: 6 }, { value: 10 }, { value: 16 }, { value: 22 }]}
                  onChangeValue={(v) => patchBrowserAdapt({ swipeGuardDistancePx: Math.round(v) })}
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">特殊多功能按钮长按阈值</span>
                  <span className="font-mono-tabular text-cyan-300">
                    {adaptCfg.specialButtonTriggerMs}ms
                  </span>
                </div>
                <SmartRangeSlider
                  value={adaptCfg.specialButtonTriggerMs}
                  min={160}
                  max={700}
                  step={20}
                  title="特殊按钮（相机/工具等）长按阈值"
                  unit="ms"
                  accentColor="#22d3ee"
                  presets={[{ value: 240 }, { value: 320 }, { value: 420 }, { value: 560 }]}
                  onChangeValue={(v) =>
                    patchBrowserAdapt({ specialButtonTriggerMs: Math.round(v) })
                  }
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">普通按钮 / 空白区长按阈值</span>
                  <span className="font-mono-tabular text-emerald-300">
                    {adaptCfg.generalContextTriggerMs}ms
                  </span>
                </div>
                <SmartRangeSlider
                  value={adaptCfg.generalContextTriggerMs}
                  min={450}
                  max={2200}
                  step={50}
                  title="普通按钮与空白区长按阈值"
                  unit="ms"
                  accentColor="#34d399"
                  presets={[{ value: 650 }, { value: 900 }, { value: 1300 }, { value: 1800 }]}
                  onChangeValue={(v) =>
                    patchBrowserAdapt({ generalContextTriggerMs: Math.round(v) })
                  }
                />
              </div>

              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-300">普通按钮 / 空白区右键按住阈值</span>
                  <span className="font-mono-tabular text-sky-300">
                    {adaptCfg.generalRightClickHoldMs}ms
                  </span>
                </div>
                <SmartRangeSlider
                  value={adaptCfg.generalRightClickHoldMs}
                  min={0}
                  max={1000}
                  step={20}
                  title="普通按钮与空白区右键按住阈值（特殊按钮保持0ms秒开）"
                  unit="ms"
                  accentColor="#38bdf8"
                  presets={[{ value: 0 }, { value: 220 }, { value: 360 }, { value: 600 }]}
                  onChangeValue={(v) =>
                    patchBrowserAdapt({ generalRightClickHoldMs: Math.round(v) })
                  }
                />
              </div>
            </div>
          </div>
        </div>

        {/* Section 5: Global Smart Slider Engine & Touch Acceleration */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>智能滑块物理引擎与数轴调参策略</span>
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={() => updateGlobalSliderPrefs(DEFAULT_GLOBAL_SLIDER_PREFS)}
              className="text-[9.5px] text-slate-400 hover:text-cyan-300 cursor-pointer"
            >
              重置滑块预设
            </button>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 block">全局默认滑块速度倍率</span>
            <div className="grid grid-cols-5 gap-1">
              {(Object.keys(SLIDER_SPEED_TABLE) as SliderSpeedPreset[]).map((preset) => {
                const active = sliderPrefs.defaultSpeedPreset === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    tabIndex={-1}
                    onClick={() => updateGlobalSliderPrefs({ defaultSpeedPreset: preset })}
                    className={`h-6 rounded-xs border text-[9.5px] font-mono-tabular cursor-pointer ${
                      active
                        ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {SLIDER_SPEED_TABLE[preset].shortLabel}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 block">默认智能滑块界面形态</span>
            <div className="grid grid-cols-2 gap-1">
              {([
                { id: 'workbench', label: '完整智能工作台' },
                { id: 'transparent', label: '透明实时透视层 (不挡视野)' },
              ] as const).map((item) => {
                const active = sliderPrefs.defaultPanelMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`sys-slider-panel-mode-${item.id}`}
                    onClick={() => updateGlobalSliderPrefs({ defaultPanelMode: item.id })}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer ${
                      active
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-200'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <span className="text-[10px] text-slate-400 block">全局默认吸附约束模式</span>
            <div className="grid grid-cols-4 gap-1">
              {(['free', 'integer', 'detents', '125'] as SliderSnapMode[]).map((mode) => {
                const active = sliderPrefs.defaultSnapMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    tabIndex={-1}
                    onClick={() => updateGlobalSliderPrefs({ defaultSnapMode: mode })}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer ${
                      active
                        ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                        : 'border-slate-800 bg-[#080c15] text-slate-400 hover:text-white'
                    }`}
                  >
                    {SLIDER_SNAP_LABELS[mode].label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex justify-between text-[10px]">
              <span className="text-slate-400">快速滑动加速度灵敏度</span>
              <span className="font-mono-tabular text-cyan-300">
                {sliderPrefs.accelSensitivity.toFixed(2)}×
              </span>
            </div>
            <SmartRangeSlider
              value={sliderPrefs.accelSensitivity}
              min={0.4}
              max={2.5}
              step={0.05}
              title="快速滑动加速度灵敏度"
              unit="×"
              accentColor="#22d3ee"
              presets={[
                { value: 0.6 },
                { value: 1.0 },
                { value: 1.2 },
                { value: 1.8 },
                { value: 2.4 },
              ]}
              onChangeValue={(v) => updateGlobalSliderPrefs({ accelSensitivity: v })}
            />
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px] pt-1 border-t border-slate-800/80">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">速度自适应加速度</span>
              <input
                type="checkbox"
                checked={sliderPrefs.adaptiveAccelEnabled}
                onChange={(e) =>
                  updateGlobalSliderPrefs({ adaptiveAccelEnabled: e.target.checked })
                }
                className="accent-cyan-400 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">垂直拉离显微降档</span>
              <input
                type="checkbox"
                checked={sliderPrefs.verticalFineGearEnabled}
                onChange={(e) =>
                  updateGlobalSliderPrefs({ verticalFineGearEnabled: e.target.checked })
                }
                className="accent-sky-400 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">弹道惯性滑行</span>
              <input
                type="checkbox"
                checked={sliderPrefs.inertiaEnabled}
                onChange={(e) => updateGlobalSliderPrefs({ inertiaEnabled: e.target.checked })}
                className="accent-emerald-400 cursor-pointer"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-slate-300">悬停滚轮微调</span>
              <input
                type="checkbox"
                checked={sliderPrefs.wheelNudgeEnabled}
                onChange={(e) => updateGlobalSliderPrefs({ wheelNudgeEnabled: e.target.checked })}
                className="accent-amber-400 cursor-pointer"
              />
            </label>
          </div>
        </div>

        {/* Section 6: App Version, Manual Update Check, PWA & Parent-Child Entry */}
        <div className="rounded-xs border border-slate-800 bg-[#0c111d] p-2.5 space-y-2">
          <div className="flex items-center justify-between border-b border-slate-800/80 pb-1.5">
            <span className="flex items-center gap-1.5 font-semibold text-white">
              <RefreshCw className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>版本信息、检查更新与离线 PWA</span>
            </span>
            <span
              data-testid="sys-app-version-readout"
              className="font-mono-tabular text-[10.5px] text-cyan-300 font-semibold"
            >
              v{appUpdate.current.version}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] font-mono-tabular bg-[#060911] border border-slate-800/90 rounded-xs px-2 py-1.5">
            <span className="text-slate-400">构建批次 ID</span>
            <span className="text-right text-slate-200 truncate">{appUpdate.current.buildId}</span>
            <span className="text-slate-400">构建时间</span>
            <span className="text-right text-slate-300">{formatShortBuildStamp(appUpdate.current.buildTime)}</span>
            <span className="text-slate-400">离线引擎</span>
            <span className="text-right text-emerald-300">
              {appUpdate.offlineReady || appUpdate.swRegistered ? 'Service Worker 就绪' : '浏览器模式'}
            </span>
          </div>

          <div className="text-[10.5px] text-slate-300 leading-snug">
            {appUpdate.statusText}
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="sys-check-update-btn"
              disabled={appUpdate.status === 'checking'}
              onClick={() => void appUpdate.checkForUpdates()}
              title="手动检查更新"
              aria-label="手动检查更新"
              className="h-7 px-2 rounded-xs border border-cyan-500/70 bg-cyan-950/60 hover:bg-cyan-900/70 text-[10.5px] text-cyan-100 font-medium flex items-center justify-center gap-1 cursor-pointer"
            >
              <RefreshCw className={`w-3 h-3 shrink-0 ${appUpdate.status === 'checking' ? 'animate-spin' : ''}`} />
              {!iconOnlyMode && (
                <span>{appUpdate.status === 'checking' ? '检查中...' : '手动检查更新'}</span>
              )}
            </button>

            {(appUpdate.needRefresh || appUpdate.status === 'update-available') && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => void appUpdate.applyUpdate()}
                title="立即更新重启"
                aria-label="立即更新重启"
                className="h-7 px-2 rounded-xs border border-amber-400 bg-amber-600/80 hover:bg-amber-500 text-[10.5px] text-white font-semibold flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowDownToLine className="w-3 h-3 shrink-0" />
                {!iconOnlyMode && <span>立即更新重启</span>}
              </button>
            )}

            <PWAInstallButton compact iconOnly={iconOnlyMode} launchUrl={newTabUrl} />

            {onOpenCompanion && (
              <button
                type="button"
                tabIndex={-1}
                onClick={onOpenCompanion}
                title="打开陪娃舱 [F6]"
                aria-label="打开陪娃舱 [F6]"
                className="h-7 px-2 rounded-xs border border-amber-500/60 bg-amber-950/50 hover:bg-amber-900/65 text-[10.5px] text-amber-100 font-medium flex items-center justify-center gap-1 cursor-pointer"
              >
                <BookOpen className="w-3 h-3 text-amber-300 shrink-0" />
                {!iconOnlyMode && <span>打开陪娃舱 [F6]</span>}
              </button>
            )}
          </div>
        </div>
      </PagedScrollContainer>
    </section>
  );
};
