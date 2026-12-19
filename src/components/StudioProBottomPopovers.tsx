import React, { useEffect, useState } from 'react';
import {
  Activity,
  Box,
  Compass,
  Cpu,
  Droplets,
  Eye,
  EyeOff,
  FlaskConical,
  Grid,
  Layers,
  Magnet,
  Maximize2,
  Monitor,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Sparkles,
  StepForward,
  Unlock,
  X,
} from 'lucide-react';
import {
  formatPlayerScaleLabel,
  MAX_PLAYER_SCALE,
  MIN_PLAYER_SCALE,
} from '../engine/cameraMath';
import {
  getLocomotionMeta,
  NEXT_LOCOMOTION_MODE,
  PlayerLocomotionMode,
} from '../engine/locomotion';
import {
  RENDER_QUALITY_PRESETS,
  RenderQualityPreset,
} from '../engine/renderQuality';
import {
  BLOCKY_RENDER_ALGORITHM_OPTIONS,
  clampRenderResolutionScale,
  FLUID_RENDER_STYLE_OPTIONS,
  formatResolutionScalePct,
  RENDER_RESOLUTION_PRESETS,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
  SMOOTH_MESH_ALGORITHM_OPTIONS,
} from '../engine/renderStyle';
import {
  CameraMode,
  LodMode,
  SandboxConfig,
  SandboxTelemetry,
} from '../engine/webgpuScene';
import { NumericCadInput } from './NumericCadInput';
import { SmartRangeSlider } from './SmartRangeSlider';

export type BottomStatusPopoverId =
  | 'time'
  | 'gravity'
  | 'altitude'
  | 'scale'
  | 'backend'
  | 'fps'
  | 'terrain'
  | 'fluid';

export interface StudioProBottomPopoverProps {
  popoverId: BottomStatusPopoverId;
  anchorX: number;
  footerTopY: number;
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  viewportHudCompact: boolean;
  ribbonOpen: boolean;
  leftRailOpen: boolean;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onToggleViewportHudCompact: () => void;
  onToggleRibbonOpen: () => void;
  onToggleLeftRailOpen: () => void;
  onChangeQualityPreset: (preset: RenderQualityPreset) => void;
  onChangeLocomotionMode: (mode: PlayerLocomotionMode) => void;
  onStepOnce: () => void;
  onRunDeepTimeEpoch: (deltaMyr: number) => void;
  onInjectMetabolismPerturbation: () => void;
  onLevelHorizon: () => void;
  onFocusCamera: () => void;
  onToggleCutaway: () => void;
  onClearWater: () => void;
  onLockGravityFrame?: (bodyId: string | null, corotating?: boolean) => void;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

const POPOVER_META: Record<
  BottomStatusPopoverId,
  { title: string; accentBorder: string; accentText: string; arrowBorder: string }
> = {
  time: {
    title: '模拟时间与演化控制',
    accentBorder: 'border-cyan-500/60',
    accentText: 'text-cyan-300',
    arrowBorder: 'border-cyan-500/60',
  },
  gravity: {
    title: '重力与引力场控',
    accentBorder: 'border-amber-500/60',
    accentText: 'text-amber-300',
    arrowBorder: 'border-amber-500/60',
  },
  altitude: {
    title: '海拔、相机与运动',
    accentBorder: 'border-emerald-500/60',
    accentText: 'text-emerald-300',
    arrowBorder: 'border-emerald-500/60',
  },
  scale: {
    title: '观察与角色尺度',
    accentBorder: 'border-purple-500/60',
    accentText: 'text-purple-300',
    arrowBorder: 'border-purple-500/60',
  },
  backend: {
    title: '渲染后端与画质档位',
    accentBorder: 'border-emerald-500/60',
    accentText: 'text-emerald-300',
    arrowBorder: 'border-emerald-500/60',
  },
  fps: {
    title: '帧率、分辨率与界面精简',
    accentBorder: 'border-cyan-500/60',
    accentText: 'text-cyan-300',
    arrowBorder: 'border-cyan-500/60',
  },
  terrain: {
    title: '地形网格、算法与LOD',
    accentBorder: 'border-sky-500/60',
    accentText: 'text-sky-300',
    arrowBorder: 'border-sky-500/60',
  },
  fluid: {
    title: '流体粒子与物理耦合',
    accentBorder: 'border-cyan-500/60',
    accentText: 'text-cyan-300',
    arrowBorder: 'border-cyan-500/60',
  },
};

const TIME_SCALE_PRESETS = [0.25, 0.5, 1, 2, 5, 10] as const;

const GRAVITY_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '0g失重', value: 0 },
  { label: '0.16g月', value: 0.16 },
  { label: '0.38g火', value: 0.38 },
  { label: '1.0g地', value: 1.0 },
  { label: '2.5g超重', value: 2.5 },
];

const SCALE_PRESETS: ReadonlyArray<{ label: string; value: number }> = [
  { label: '孢子 1e-5', value: 1e-5 },
  { label: '蚁视 1e-3', value: 1e-3 },
  { label: '矮人 0.05', value: 0.05 },
  { label: '人类 1×', value: 1 },
  { label: '巨人 100×', value: 100 },
  { label: '星际 1e4', value: 1e4 },
];

const CAMERA_MODES: ReadonlyArray<{ id: CameraMode; label: string }> = [
  { id: 'explorer', label: '环绕探索' },
  { id: 'orbit', label: '自由轨道' },
  { id: 'firstPerson', label: '第一人称' },
  { id: 'fps', label: 'FPS自由' },
  { id: 'detail', label: '微距细节' },
  { id: 'perspective', label: '透视全景' },
];

const LOD_MODES: ReadonlyArray<{ id: LodMode; label: string }> = [
  { id: 'auto', label: '自动' },
  { id: 0, label: 'LOD0' },
  { id: 1, label: 'LOD1' },
  { id: 2, label: 'LOD2' },
];

const STATUS_RES_PRESETS = RENDER_RESOLUTION_PRESETS.filter((p) => p.scale >= 0.1);

function ToggleChip({
  active,
  label,
  icon,
  activeClass,
  onClick,
}: {
  active: boolean;
  label: string;
  icon?: React.ReactNode;
  activeClass?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      tabIndex={-1}
      onClick={onClick}
      className={`h-6 px-2 rounded-xs border text-[10px] flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
        active
          ? activeClass ?? 'border-cyan-400/80 bg-cyan-950/75 text-cyan-100 font-semibold'
          : 'border-slate-700/80 bg-[#0d1322] text-slate-300 hover:border-slate-500 hover:text-white'
      }`}
    >
      {icon}
      <span>{label}</span>
    </button>
  );
}

export const StudioProBottomPopover: React.FC<StudioProBottomPopoverProps> = ({
  popoverId,
  anchorX,
  footerTopY,
  telemetry,
  config,
  viewportHudCompact,
  ribbonOpen,
  leftRailOpen,
  onUpdateConfig,
  onToggleViewportHudCompact,
  onToggleRibbonOpen,
  onToggleLeftRailOpen,
  onChangeQualityPreset,
  onChangeLocomotionMode,
  onStepOnce,
  onRunDeepTimeEpoch,
  onInjectMetabolismPerturbation,
  onLevelHorizon,
  onFocusCamera,
  onToggleCutaway,
  onClearWater,
  onLockGravityFrame,
  onNotify,
  onClose,
}) => {
  const [viewportSize, setViewportSize] = useState<{ w: number; h: number }>(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 720,
  }));

  useEffect(() => {
    const onResize = () => {
      setViewportSize({ w: window.innerWidth, h: window.innerHeight });
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const meta = POPOVER_META[popoverId];
  const popoverWidth = Math.min(312, Math.max(248, viewportSize.w - 16));
  const leftPx = Math.max(
    8,
    Math.min(viewportSize.w - popoverWidth - 8, Math.round(anchorX - popoverWidth / 2)),
  );
  const bottomPx = Math.max(36, Math.round(viewportSize.h - footerTopY + 8));
  const arrowLeftPx = Math.max(
    14,
    Math.min(popoverWidth - 24, Math.round(anchorX - leftPx - 5)),
  );

  const timeScale = config.gravityTimeScale ?? 1.0;
  const resScale = clampRenderResolutionScale(config.renderResolutionScale);
  const smoothAlgo = resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm);
  const blockyAlgo = resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm);
  const fluidStyle = resolveFluidRenderStyle(config.fluidRenderStyle);
  const locoMeta = getLocomotionMeta(config.locomotionMode);

  const renderIcon = () => {
    switch (popoverId) {
      case 'time':
        return config.simPaused ? (
          <Play className="w-3.5 h-3.5 text-amber-300" />
        ) : (
          <Pause className="w-3.5 h-3.5 text-cyan-300" />
        );
      case 'gravity':
        return <Magnet className="w-3.5 h-3.5 text-amber-300" />;
      case 'altitude':
        return <Compass className="w-3.5 h-3.5 text-emerald-300" />;
      case 'scale':
        return <Maximize2 className="w-3.5 h-3.5 text-purple-300" />;
      case 'backend':
        return <Cpu className="w-3.5 h-3.5 text-emerald-300" />;
      case 'fps':
        return <Activity className="w-3.5 h-3.5 text-cyan-300" />;
      case 'terrain':
        return <Layers className="w-3.5 h-3.5 text-sky-300" />;
      case 'fluid':
        return <Droplets className="w-3.5 h-3.5 text-cyan-300" />;
    }
  };

  return (
    <div
      role="dialog"
      aria-label={meta.title}
      data-testid={`studio-status-popover-${popoverId}`}
      data-ui-viewport-shield="true"
      style={{
        left: `${leftPx}px`,
        bottom: `${bottomPx}px`,
        width: `${popoverWidth}px`,
      }}
      className={`fixed z-50 rounded-xs border ${meta.accentBorder} bg-[#090e1a]/98 backdrop-blur-md shadow-2xl text-slate-200 text-[11px]`}
    >
      {/* Header */}
      <div className="px-2.5 py-1.5 border-b border-slate-800/90 bg-[#0c1220] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          {renderIcon()}
          <span className={`font-semibold text-[11px] truncate ${meta.accentText}`}>
            {meta.title}
          </span>
        </div>
        <button
          type="button"
          tabIndex={-1}
          aria-label="关闭小组件"
          onClick={onClose}
          className="w-5 h-5 rounded-xs hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      {/* Body */}
      <div className="p-2.5 space-y-2.5 max-h-[62vh] overflow-y-auto">
        {popoverId === 'time' && (
          <>
            <div className="flex items-center justify-between font-mono-tabular text-[10px] text-slate-400 bg-[#060a13] border border-slate-800/80 px-2 py-1 rounded-xs">
              <span>当前 {telemetry.simTimeSec.toFixed(1)}s</span>
              <span className={config.simPaused ? 'text-amber-300' : 'text-emerald-300'}>
                {config.simPaused ? '已暂停' : '运行中'}
              </span>
              <span className="text-cyan-300">{timeScale.toFixed(2)}×</span>
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <ToggleChip
                active={!config.simPaused}
                label={config.simPaused ? '恢复仿真' : '暂停仿真'}
                icon={
                  config.simPaused ? (
                    <Play className="w-3 h-3 fill-current" />
                  ) : (
                    <Pause className="w-3 h-3" />
                  )
                }
                activeClass="border-emerald-400/80 bg-emerald-950/70 text-emerald-100 font-semibold"
                onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  onStepOnce();
                  onNotify('已单步推进物理仿真');
                }}
                className="h-6 px-2 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-cyan-400 text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <StepForward className="w-3 h-3" />
                <span>单步推进</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>时间流速倍率</span>
                <span className="font-mono-tabular text-cyan-300">{timeScale.toFixed(2)}×</span>
              </div>
              <SmartRangeSlider
                value={timeScale}
                min={0.1}
                max={20}
                step={0.05}
                scale="log"
                unit="×"
                ariaLabel="时间流速倍率"
                onChangeValue={(v) => onUpdateConfig({ gravityTimeScale: v })}
              />
              <div className="grid grid-cols-6 gap-1 pt-0.5">
                {TIME_SCALE_PRESETS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ gravityTimeScale: s })}
                    className={`h-5 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                      Math.abs(timeScale - s) < 0.05
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {s}×
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 pt-1 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-400">深时地质演化与代谢扰动</div>
              <div className="grid grid-cols-3 gap-1">
                {[1, 10, 50].map((myr) => (
                  <button
                    key={myr}
                    type="button"
                    tabIndex={-1}
                    onClick={() => {
                      onRunDeepTimeEpoch(myr);
                      onNotify(`已推进深时地质演化 +${myr} Myr`);
                    }}
                    className="h-6 rounded-xs border border-purple-500/40 bg-purple-950/35 hover:border-purple-400 text-[10px] text-purple-200 cursor-pointer font-mono-tabular"
                  >
                    +{myr} Myr
                  </button>
                ))}
              </div>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  onInjectMetabolismPerturbation();
                  onNotify('已注入一次代谢热化学扰动');
                }}
                className="w-full h-6 rounded-xs border border-emerald-500/40 bg-emerald-950/30 hover:border-emerald-400 text-[10px] text-emerald-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <FlaskConical className="w-3 h-3" />
                <span>注入代谢热力学扰动</span>
              </button>
            </div>
          </>
        )}

        {popoverId === 'gravity' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 whitespace-nowrap">引力系数 (g)</span>
              <NumericCadInput
                value={config.gravityScale}
                unit="g"
                ariaLabel="引力系数"
                testId="status-popover-gravity-input"
                sliderMin={0}
                sliderMax={4}
                sliderStep={0.05}
                presets={GRAVITY_PRESETS}
                className="w-36"
                onChangeValue={(v) => onUpdateConfig({ gravityScale: v })}
              />
            </div>

            <div className="grid grid-cols-5 gap-1">
              {GRAVITY_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  tabIndex={-1}
                  onClick={() => onUpdateConfig({ gravityScale: p.value })}
                  className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                    Math.abs(config.gravityScale - p.value) < 0.01
                      ? 'border-amber-400 bg-amber-950/75 text-amber-100 font-semibold'
                      : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                  }`}
                >
                  {p.label.replace(/[g].*/, 'g')}
                </button>
              ))}
            </div>

            <div className="space-y-1 pt-1 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-400">引力场可视化叠加</div>
              <div className="grid grid-cols-2 gap-1">
                <ToggleChip
                  active={config.showGravityVectors}
                  label="重力矢量"
                  icon={<Magnet className="w-3 h-3" />}
                  activeClass="border-amber-400 bg-amber-950/70 text-amber-100 font-semibold"
                  onClick={() =>
                    onUpdateConfig({ showGravityVectors: !config.showGravityVectors })
                  }
                />
                <ToggleChip
                  active={Boolean(config.showEquipotentials)}
                  label="等势面线"
                  icon={<Orbit className="w-3 h-3" />}
                  activeClass="border-amber-400 bg-amber-950/70 text-amber-100 font-semibold"
                  onClick={() =>
                    onUpdateConfig({ showEquipotentials: !config.showEquipotentials })
                  }
                />
                <ToggleChip
                  active={Boolean(config.showRocheRings)}
                  label="洛希极限圈"
                  activeClass="border-rose-400 bg-rose-950/65 text-rose-100 font-semibold"
                  onClick={() => onUpdateConfig({ showRocheRings: !config.showRocheRings })}
                />
                <ToggleChip
                  active={Boolean(config.showLagrangePoints)}
                  label="拉格朗日点"
                  activeClass="border-cyan-400 bg-cyan-950/65 text-cyan-100 font-semibold"
                  onClick={() =>
                    onUpdateConfig({ showLagrangePoints: !config.showLagrangePoints })
                  }
                />
              </div>
              <ToggleChip
                active={Boolean(config.showKeplerOrbits)}
                label="显示开普勒预测轨道"
                icon={<Sparkles className="w-3 h-3" />}
                activeClass="border-sky-400 bg-sky-950/70 text-sky-100 font-semibold w-full"
                onClick={() => onUpdateConfig({ showKeplerOrbits: !config.showKeplerOrbits })}
              />
            </div>

            {config.lockedFrameBodyId && onLockGravityFrame && (
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  onLockGravityFrame(null, false);
                  onNotify('已解除参考系锁定，恢复至原点坐标系');
                }}
                className="w-full h-6 rounded-xs border border-rose-500/60 bg-rose-950/40 hover:border-rose-400 text-[10px] text-rose-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Unlock className="w-3 h-3" />
                <span>解除参考系锁定 ({config.lockedFrameBodyId})</span>
              </button>
            )}
          </>
        )}

        {popoverId === 'altitude' && (
          <>
            <div className="flex items-center justify-between font-mono-tabular text-[10px] text-slate-400 bg-[#060a13] border border-slate-800/80 px-2 py-1 rounded-xs">
              <span>海拔 {telemetry.altitude.toFixed(1)}m</span>
              <span>
                {telemetry.playerLatDeg.toFixed(0)}°, {telemetry.playerLonDeg.toFixed(0)}°
              </span>
              <span className="text-emerald-300">{telemetry.playerSpeedMs.toFixed(1)}m/s</span>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  onLevelHorizon();
                  onNotify('已水平归正视口地平线');
                }}
                className="h-6 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-emerald-400 text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Compass className="w-3 h-3 text-emerald-400" />
                <span>水平归正</span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  onFocusCamera();
                  onNotify('已重新对焦至当前目标');
                }}
                className="h-6 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-sky-400 text-[10px] text-slate-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3 text-sky-400" />
                <span>焦点复位</span>
              </button>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">相机模式</div>
              <div className="grid grid-cols-3 gap-1">
                {CAMERA_MODES.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ cameraMode: m.id })}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      config.cameraMode === m.id
                        ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>透视视角 (FOV)</span>
                <span className="font-mono-tabular text-emerald-300">
                  {Math.round(config.perspectiveFov)}°
                </span>
              </div>
              <SmartRangeSlider
                value={config.perspectiveFov}
                min={20}
                max={120}
                step={1}
                integer
                unit="°"
                ariaLabel="透视视角FOV"
                onChangeValue={(v) => onUpdateConfig({ perspectiveFov: v })}
              />
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>移动速度倍率</span>
                <span className="font-mono-tabular text-emerald-300">
                  {(config.fpsSpeedMult ?? 1).toFixed(2)}×
                </span>
              </div>
              <SmartRangeSlider
                value={config.fpsSpeedMult ?? 1}
                min={0.1}
                max={8}
                step={0.1}
                unit="×"
                ariaLabel="移动速度倍率"
                onChangeValue={(v) => onUpdateConfig({ fpsSpeedMult: v })}
              />
            </div>

            <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/80">
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  const next = NEXT_LOCOMOTION_MODE[config.locomotionMode];
                  onChangeLocomotionMode(next);
                }}
                className="h-6 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-cyan-400 text-[10px] text-cyan-200 cursor-pointer truncate px-1.5"
              >
                运动: {locoMeta.label}
              </button>
              <ToggleChip
                active={Boolean(config.orbitCameraUnlocked)}
                label="轨道自由解锁"
                activeClass="border-emerald-400 bg-emerald-950/70 text-emerald-100 font-semibold"
                onClick={() =>
                  onUpdateConfig({ orbitCameraUnlocked: !config.orbitCameraUnlocked })
                }
              />
            </div>
          </>
        )}

        {popoverId === 'scale' && (
          <>
            <div className="flex items-center justify-between font-mono-tabular text-[10px] text-slate-400 bg-[#060a13] border border-slate-800/80 px-2 py-1 rounded-xs">
              <span>当前 {formatPlayerScaleLabel(config.playerScale)}×</span>
              <span className="text-purple-300">视距 {telemetry.cameraZoomDistM.toFixed(1)}m</span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-slate-400 whitespace-nowrap">角色倍率</span>
              <NumericCadInput
                value={config.playerScale}
                minValid={MIN_PLAYER_SCALE}
                maxValid={MAX_PLAYER_SCALE}
                unit="×"
                ariaLabel="角色观察尺度"
                testId="status-popover-scale-input"
                sliderScale="log"
                sliderMin={1e-7}
                sliderMax={1e6}
                presets={SCALE_PRESETS}
                className="w-36"
                onChangeValue={(v) => onUpdateConfig({ playerScale: v })}
              />
            </div>

            <div className="grid grid-cols-3 gap-1">
              {SCALE_PRESETS.map((chip) => {
                const isActive =
                  Math.abs(
                    Math.log10(Math.max(1e-12, config.playerScale)) - Math.log10(chip.value),
                  ) < 0.08;
                return (
                  <button
                    key={chip.label}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ playerScale: chip.value })}
                    className={`h-6 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'border-purple-400 bg-purple-950/75 text-purple-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 pt-1 border-t border-slate-800/80">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span>联动笔刷半径</span>
                <span className="font-mono-tabular text-cyan-300">
                  {config.brushRadius.toPrecision(3)}m
                </span>
              </div>
              <SmartRangeSlider
                value={config.brushRadius}
                min={Math.max(1e-8, Number((telemetry.nativeVoxelSize * 1.5).toPrecision(2)))}
                max={Math.max(10, Number((telemetry.planetRadius * 0.6).toFixed(1)))}
                scale="log"
                unit="m"
                ariaLabel="笔刷半径"
                onChangeValue={(v) => onUpdateConfig({ brushRadius: v })}
              />
            </div>
          </>
        )}

        {popoverId === 'backend' && (
          <>
            <div className="space-y-1 bg-[#060a13] border border-slate-800/80 px-2 py-1.5 rounded-xs font-mono-tabular text-[10px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">后端引擎</span>
                <span className="text-emerald-300 font-semibold">{telemetry.backend}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-slate-400 shrink-0">适配器</span>
                <span className="text-slate-200 truncate">
                  {telemetry.backendInfo.adapterLabel || '默认GPU适配器'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">画布缓冲</span>
                <span className="text-cyan-300">
                  {telemetry.perf.canvasWidth}×{telemetry.perf.canvasHeight}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Draw Calls</span>
                <span className="text-slate-200">{telemetry.perf.drawCalls}</span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">渲染画质档位</div>
              <div className="grid grid-cols-3 gap-1">
                {RENDER_QUALITY_PRESETS.map((q) => (
                  <button
                    key={q.id}
                    type="button"
                    tabIndex={-1}
                    title={q.desc}
                    onClick={() => onChangeQualityPreset(q.id)}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer whitespace-nowrap ${
                      config.renderQuality.preset === q.id
                        ? 'border-emerald-400 bg-emerald-950/75 text-emerald-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {q.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1 pt-1 border-t border-slate-800/80">
              <div className="text-[10px] text-slate-400">管线与诊断开关</div>
              <div className="grid grid-cols-2 gap-1">
                <ToggleChip
                  active={Boolean(config.gpuVoxelPipelineEnabled)}
                  label="GPU体素管线"
                  onClick={() =>
                    onUpdateConfig({
                      gpuVoxelPipelineEnabled: !config.gpuVoxelPipelineEnabled,
                    })
                  }
                />
                <ToggleChip
                  active={Boolean(config.gpuMultiphaseFluidEnabled)}
                  label="GPU多相流体"
                  onClick={() =>
                    onUpdateConfig({
                      gpuMultiphaseFluidEnabled: !config.gpuMultiphaseFluidEnabled,
                    })
                  }
                />
                <ToggleChip
                  active={config.showCoordGrid}
                  label="坐标网格"
                  icon={<Grid className="w-3 h-3" />}
                  onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
                />
                <ToggleChip
                  active={config.debugProbeEnabled}
                  label="调试探针"
                  onClick={() =>
                    onUpdateConfig({ debugProbeEnabled: !config.debugProbeEnabled })
                  }
                />
              </div>
            </div>
          </>
        )}

        {popoverId === 'fps' && (
          <>
            <div className="grid grid-cols-3 gap-1 font-mono-tabular text-[10px] bg-[#060a13] border border-slate-800/80 p-1.5 rounded-xs text-center">
              <div>
                <div className="text-slate-500 text-[9px]">当前帧率</div>
                <div className="text-cyan-300 font-semibold">{Math.round(telemetry.fps)} FPS</div>
              </div>
              <div>
                <div className="text-slate-500 text-[9px]">帧耗时</div>
                <div className="text-slate-200">{telemetry.perf.frameTimeMs.toFixed(1)}ms</div>
              </div>
              <div>
                <div className="text-slate-500 text-[9px]">1% Low</div>
                <div className="text-amber-300">{Math.round(telemetry.perf.fps1PercentLow)}</div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between text-[10px] text-slate-400">
                <span className="flex items-center gap-1">
                  <Monitor className="w-3 h-3 text-cyan-400" />
                  <span>内部渲染分辨率</span>
                </span>
                <span className="font-mono-tabular text-cyan-300">
                  {formatResolutionScalePct(resScale)}
                </span>
              </div>
              <SmartRangeSlider
                value={resScale}
                min={0.05}
                max={2.0}
                step={0.05}
                scale="log"
                ariaLabel="内部渲染分辨率"
                onChangeValue={(v) =>
                  onUpdateConfig({ renderResolutionScale: clampRenderResolutionScale(v) })
                }
              />
              <div className="grid grid-cols-4 gap-1">
                {STATUS_RES_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ renderResolutionScale: p.scale })}
                    className={`h-5 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                      Math.abs(resScale - p.scale) < 0.01
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/80">
              <ToggleChip
                active={Boolean(config.adaptiveResolutionEnabled)}
                label="自适应分辨率"
                onClick={() =>
                  onUpdateConfig({
                    adaptiveResolutionEnabled: !config.adaptiveResolutionEnabled,
                  })
                }
              />
              <ToggleChip
                active={viewportHudCompact}
                label={viewportHudCompact ? '角标已精简' : '精简视口角标'}
                icon={
                  viewportHudCompact ? (
                    <EyeOff className="w-3 h-3" />
                  ) : (
                    <Eye className="w-3 h-3" />
                  )
                }
                onClick={onToggleViewportHudCompact}
              />
              <ToggleChip
                active={ribbonOpen}
                label="顶部功能区"
                onClick={onToggleRibbonOpen}
              />
              <ToggleChip
                active={leftRailOpen}
                label="左侧工具栏"
                onClick={onToggleLeftRailOpen}
              />
            </div>
          </>
        )}

        {popoverId === 'terrain' && (
          <>
            <div className="flex items-center justify-between font-mono-tabular text-[10px] text-slate-400 bg-[#060a13] border border-slate-800/80 px-2 py-1 rounded-xs">
              <span>{(telemetry.terrainVertices / 1000).toFixed(1)}k 顶点</span>
              <span className="text-sky-300">
                {(telemetry.perf.triangles / 1000).toFixed(1)}k 三角面
              </span>
            </div>

            <div className="grid grid-cols-2 gap-1">
              <ToggleChip
                active={config.terrainRenderMode === 'smooth'}
                label="平滑等值面"
                activeClass="border-sky-400 bg-sky-950/75 text-sky-100 font-semibold"
                onClick={() => onUpdateConfig({ terrainRenderMode: 'smooth' })}
              />
              <ToggleChip
                active={config.terrainRenderMode === 'blocky'}
                label="体素方块"
                icon={<Box className="w-3 h-3" />}
                activeClass="border-sky-400 bg-sky-950/75 text-sky-100 font-semibold"
                onClick={() => onUpdateConfig({ terrainRenderMode: 'blocky' })}
              />
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">
                {config.terrainRenderMode === 'blocky' ? '方块渲染管线' : '等值面网格算法'}
              </div>
              <div className="grid grid-cols-3 gap-1">
                {config.terrainRenderMode === 'blocky'
                  ? BLOCKY_RENDER_ALGORITHM_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        tabIndex={-1}
                        title={opt.desc}
                        onClick={() => onUpdateConfig({ blockyRenderAlgorithm: opt.id })}
                        className={`h-6 rounded-xs border text-[9.5px] cursor-pointer truncate px-1 ${
                          blockyAlgo === opt.id
                            ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                            : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))
                  : SMOOTH_MESH_ALGORITHM_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        tabIndex={-1}
                        title={opt.desc}
                        onClick={() => onUpdateConfig({ smoothMeshAlgorithm: opt.id })}
                        className={`h-6 rounded-xs border text-[9.5px] cursor-pointer truncate px-1 ${
                          smoothAlgo === opt.id
                            ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                            : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">LOD 细节层级</div>
              <div className="grid grid-cols-4 gap-1">
                {LOD_MODES.map((l) => (
                  <button
                    key={String(l.id)}
                    type="button"
                    tabIndex={-1}
                    onClick={() => onUpdateConfig({ lodMode: l.id })}
                    className={`h-5 rounded-xs border font-mono-tabular text-[9.5px] cursor-pointer ${
                      config.lodMode === l.id
                        ? 'border-sky-400 bg-sky-950/75 text-sky-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/80">
              <ToggleChip
                active={config.wireframe}
                label="线框拓扑"
                icon={<Layers className="w-3 h-3" />}
                activeClass="border-purple-400 bg-purple-950/75 text-purple-100 font-semibold"
                onClick={() => onUpdateConfig({ wireframe: !config.wireframe })}
              />
              <ToggleChip
                active={config.voxelEdges}
                label="体素棱边"
                icon={<Box className="w-3 h-3" />}
                activeClass="border-sky-400 bg-sky-950/75 text-sky-100 font-semibold"
                onClick={() => onUpdateConfig({ voxelEdges: !config.voxelEdges })}
              />
              <ToggleChip
                active={Boolean(telemetry.interiorCutawayEnabled)}
                label="四象限剖切"
                icon={<Scissors className="w-3 h-3" />}
                activeClass="border-amber-400 bg-amber-950/75 text-amber-100 font-semibold"
                onClick={onToggleCutaway}
              />
              <ToggleChip
                active={config.showChunkBounds}
                label="区块包围盒"
                onClick={() => onUpdateConfig({ showChunkBounds: !config.showChunkBounds })}
              />
            </div>
          </>
        )}

        {popoverId === 'fluid' && (
          <>
            <div className="grid grid-cols-3 gap-1 font-mono-tabular text-[10px] bg-[#060a13] border border-slate-800/80 p-1.5 rounded-xs text-center">
              <div>
                <div className="text-slate-500 text-[9px]">水体</div>
                <div className="text-cyan-300 font-semibold">{telemetry.waterParticles}</div>
              </div>
              <div>
                <div className="text-slate-500 text-[9px]">岩浆</div>
                <div className="text-orange-300 font-semibold">{telemetry.magmaParticles}</div>
              </div>
              <div>
                <div className="text-slate-500 text-[9px]">蒸汽</div>
                <div className="text-slate-200 font-semibold">{telemetry.steamParticles}</div>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-[10px] text-slate-400">流体着色与重建风格</div>
              <div className="grid grid-cols-3 gap-1">
                {FLUID_RENDER_STYLE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    tabIndex={-1}
                    title={opt.desc}
                    onClick={() => onUpdateConfig({ fluidRenderStyle: opt.id })}
                    className={`h-6 rounded-xs border text-[9.5px] cursor-pointer truncate px-1 ${
                      fluidStyle === opt.id
                        ? 'border-cyan-400 bg-cyan-950/75 text-cyan-100 font-semibold'
                        : 'border-slate-800 bg-[#0d1322] text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>流体平滑尺度</span>
                  <span className="font-mono-tabular text-cyan-300">
                    {config.fluidSmoothScale.toFixed(2)}×
                  </span>
                </div>
                <SmartRangeSlider
                  value={config.fluidSmoothScale}
                  min={0.2}
                  max={2.5}
                  step={0.05}
                  unit="×"
                  ariaLabel="流体平滑尺度"
                  onChangeValue={(v) => onUpdateConfig({ fluidSmoothScale: v })}
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>流体压强倍率</span>
                  <span className="font-mono-tabular text-cyan-300">
                    {(config.fluidPressureScale ?? 1).toFixed(2)}×
                  </span>
                </div>
                <SmartRangeSlider
                  value={config.fluidPressureScale ?? 1}
                  min={0.1}
                  max={4.0}
                  step={0.05}
                  unit="×"
                  ariaLabel="流体压强倍率"
                  onChangeValue={(v) => onUpdateConfig({ fluidPressureScale: v })}
                />
              </div>

              <div className="space-y-0.5">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>岩浆注入温度</span>
                  <span className="font-mono-tabular text-orange-300">
                    {Math.round(config.magmaInjectionTempK ?? 1450)} K
                  </span>
                </div>
                <SmartRangeSlider
                  value={config.magmaInjectionTempK ?? 1450}
                  min={800}
                  max={3200}
                  step={50}
                  integer
                  unit="K"
                  ariaLabel="岩浆注入温度"
                  onChangeValue={(v) => onUpdateConfig({ magmaInjectionTempK: v })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/80">
              <ToggleChip
                active={Boolean(config.fluidGeoCouplingEnabled)}
                label="水岩耦合"
                onClick={() =>
                  onUpdateConfig({
                    fluidGeoCouplingEnabled: !config.fluidGeoCouplingEnabled,
                  })
                }
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => {
                  onClearWater();
                  onNotify('已排空全部水体粒子');
                }}
                className="h-6 rounded-xs border border-rose-500/50 bg-rose-950/35 hover:border-rose-400 text-[10px] text-rose-200 flex items-center justify-center gap-1 cursor-pointer"
              >
                <Droplets className="w-3 h-3" />
                <span>排空全部水体</span>
              </button>
            </div>
          </>
        )}
      </div>

      {/* Bottom anchor pointer arrow aimed directly at the clicked status item */}
      <span
        aria-hidden="true"
        style={{ left: `${arrowLeftPx}px` }}
        className={`absolute -bottom-[6px] w-2.5 h-2.5 rotate-45 bg-[#090e1a] border-r border-b ${meta.arrowBorder}`}
      />
    </div>
  );
};
