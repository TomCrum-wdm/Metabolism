import React from 'react';
import {
  Cpu,
  Pause,
  Play,
  Power,
  RotateCcw,
  StepForward,
  Zap,
} from 'lucide-react';
import {
  countEnabledSubsystems,
  DEFAULT_SIM_SUBSYSTEMS,
  PerformanceMetricsSnapshot,
  resolveSimSubsystems,
  SIM_SUBSYSTEM_META,
  SimulationSubsystemId,
  SimulationSubsystemsConfig,
} from '../engine/perfMonitor';
import { SandboxConfig } from '../engine/webgpuScene';

interface SimulationSubsystemsPanelProps {
  perf: PerformanceMetricsSnapshot;
  config: SandboxConfig;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onStepOnce?: () => void;
  compact?: boolean;
  showGlobalFreezeToggle?: boolean;
}

const ACCENT_BAR_CLASS: Record<SimulationSubsystemId, string> = {
  waterFluid: 'bg-cyan-400',
  magmaFluid: 'bg-orange-500',
  steamFluid: 'bg-slate-300',
  fvmFlux: 'bg-teal-400',
  metabolismReaction: 'bg-emerald-400',
  terrainStreaming: 'bg-amber-400',
  gpuVoxel: 'bg-violet-400',
  playerPhysics: 'bg-sky-400',
  debrisEntities: 'bg-orange-400',
  atmosphereClouds: 'bg-indigo-400',
};

const COMPUTE_BADGE_CLASS: Record<'CPU' | 'WebGPU' | 'CPU+GPU', string> = {
  CPU: 'border-sky-500/40 bg-sky-950/50 text-sky-300',
  WebGPU: 'border-violet-500/40 bg-violet-950/50 text-violet-300',
  'CPU+GPU': 'border-cyan-500/40 bg-cyan-950/50 text-cyan-300',
};

export const SimulationSubsystemsPanel: React.FC<SimulationSubsystemsPanelProps> = ({
  perf,
  config,
  onUpdateConfig,
  onStepOnce,
  compact = false,
  showGlobalFreezeToggle = false,
}) => {
  const resolved = resolveSimSubsystems(config.simSubsystems);
  const { enabled: enabledCount, total: totalCount } = countEnabledSubsystems(resolved);

  const toggleSubsystem = (id: SimulationSubsystemId) => {
    onUpdateConfig({
      simSubsystems: {
        ...resolved,
        [id]: !resolved[id],
      },
    });
  };

  const applyPreset = (
    nextSubsystems: SimulationSubsystemsConfig,
    simPausedOverride?: boolean,
  ) => {
    onUpdateConfig({
      simSubsystems: nextSubsystems,
      ...(simPausedOverride !== undefined ? { simPaused: simPausedOverride } : {}),
    });
  };

  const entryById = new Map(perf.subsystems.map((s) => [s.id, s]));
  let maxRowMs = 0.25;
  for (const s of perf.subsystems) {
    const v = s.active ? s.currentMs : s.avgActiveMs;
    if (v > maxRowMs) maxRowMs = v;
  }

  return (
    <div
      data-testid="sim-subsystems-panel"
      className="rounded-xs border border-slate-800 bg-[#0b1120] p-2.5 space-y-2"
    >
      {/* Header + Summary Metrics */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <Cpu className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="font-semibold text-xs text-white">
            独立模拟开关与实时耗时剖析
          </span>
          <span
            data-testid="subsystems-enabled-count"
            className={`px-1.5 py-0.5 rounded-xs border text-[10px] font-mono-tabular whitespace-nowrap ${
              config.simPaused
                ? 'border-amber-500/60 bg-amber-950/60 text-amber-200'
                : enabledCount < totalCount
                  ? 'border-cyan-500/60 bg-cyan-950/60 text-cyan-200'
                  : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
            }`}
          >
            {config.simPaused ? '全局冻结' : `活跃 ${enabledCount}/${totalCount}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[10px] font-mono-tabular">
          <span className="text-slate-300">
            模拟总耗{' '}
            <span className="text-sky-300 font-semibold">
              {perf.totalActiveSimMs.toFixed(2)} ms
            </span>
          </span>
          {perf.estimatedSavedMs > 0.005 && (
            <span
              data-testid="subsystems-saved-ms"
              className="px-1.5 py-0.5 rounded-xs border border-emerald-500/40 bg-emerald-950/50 text-emerald-300 font-semibold"
            >
              已节省 -{perf.estimatedSavedMs.toFixed(2)} ms/帧
            </span>
          )}
        </div>
      </div>

      {/* Quick Presets + Global Freeze / Single Step */}
      <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-1">
        <button
          type="button"
          tabIndex={-1}
          data-testid="subsystems-preset-all-on"
          onClick={(e) => {
            e.currentTarget.blur();
            applyPreset({ ...DEFAULT_SIM_SUBSYSTEMS }, false);
          }}
          className="px-1.5 py-1 rounded-xs border border-slate-700 hover:border-emerald-400/70 bg-[#0f172a] text-[10px] text-slate-200 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
        >
          <RotateCcw className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
          <span>全部开启</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="subsystems-preset-freeze-fluids"
          title="仅冻结液态水/岩浆/蒸汽三相流体模拟，保留通量反应与角色地形"
          onClick={(e) => {
            e.currentTarget.blur();
            applyPreset(
              {
                ...resolved,
                waterFluid: false,
                magmaFluid: false,
                steamFluid: false,
              },
              false,
            );
          }}
          className="px-1.5 py-1 rounded-xs border border-slate-700 hover:border-cyan-400/70 bg-[#0f172a] text-[10px] text-slate-200 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
        >
          <span>停三相流体</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="subsystems-preset-sculpt-only"
          title="仅保留地形流式与大气视野，关闭流体/通量/代谢/物理重力方便静态精雕"
          onClick={(e) => {
            e.currentTarget.blur();
            applyPreset(
              {
                waterFluid: false,
                magmaFluid: false,
                steamFluid: false,
                fvmFlux: false,
                metabolismReaction: false,
                gpuVoxel: false,
                terrainStreaming: true,
                playerPhysics: false,
                debrisEntities: false,
                atmosphereClouds: true,
              },
              false,
            );
          }}
          className="px-1.5 py-1 rounded-xs border border-slate-700 hover:border-amber-400/70 bg-[#0f172a] text-[10px] text-slate-200 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
        >
          <span>静景造景</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="subsystems-preset-eco"
          title="关闭高耗流体/热力场/FVM通量与反应，仅留角色物理与流式地形"
          onClick={(e) => {
            e.currentTarget.blur();
            applyPreset(
              {
                waterFluid: false,
                magmaFluid: false,
                steamFluid: false,
                fvmFlux: false,
                metabolismReaction: false,
                gpuVoxel: false,
                terrainStreaming: true,
                playerPhysics: true,
                debrisEntities: false,
                atmosphereClouds: false,
              },
              false,
            );
          }}
          className="px-1.5 py-1 rounded-xs border border-slate-700 hover:border-cyan-400/70 bg-[#0f172a] text-[10px] text-slate-200 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
        >
          <Zap className="w-2.5 h-2.5 text-cyan-400 shrink-0" />
          <span>省电降载</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="subsystems-preset-all-off"
          title="关闭所有独立模拟，仅保留相机漫游与纯渲染"
          onClick={(e) => {
            e.currentTarget.blur();
            applyPreset({
              waterFluid: false,
              magmaFluid: false,
              steamFluid: false,
              fvmFlux: false,
              metabolismReaction: false,
              gpuVoxel: false,
              terrainStreaming: false,
              playerPhysics: false,
              debrisEntities: false,
              atmosphereClouds: false,
            });
          }}
          className="px-1.5 py-1 rounded-xs border border-slate-700 hover:border-rose-400/70 bg-[#0f172a] text-[10px] text-slate-300 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
        >
          <Power className="w-2.5 h-2.5 text-rose-400 shrink-0" />
          <span>仅留渲染</span>
        </button>

        {onStepOnce && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="sim-step-once-btn"
            title="让当前已开启的独立模拟向前单步推进 1 帧 (16.7ms)"
            onClick={(e) => {
              e.currentTarget.blur();
              onStepOnce();
            }}
            className="px-1.5 py-1 rounded-xs border border-sky-500/50 hover:border-sky-400 bg-sky-950/50 text-[10px] font-medium text-sky-200 cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap"
          >
            <StepForward className="w-3 h-3 shrink-0" />
            <span>单步 +1帧</span>
          </button>
        )}

        {showGlobalFreezeToggle && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="panel-global-freeze-btn"
            onClick={(e) => {
              e.currentTarget.blur();
              onUpdateConfig({ simPaused: !config.simPaused });
            }}
            className={`px-1.5 py-1 rounded-xs border text-[10px] font-medium cursor-pointer transition-colors flex items-center justify-center gap-1 whitespace-nowrap ${
              config.simPaused
                ? 'border-amber-400 bg-amber-950/70 text-amber-200'
                : 'border-slate-700 bg-[#0f172a] text-slate-200 hover:border-slate-500'
            }`}
          >
            {config.simPaused ? (
              <>
                <Play className="w-2.5 h-2.5 shrink-0" />
                <span>全局恢复</span>
              </>
            ) : (
              <>
                <Pause className="w-2.5 h-2.5 shrink-0" />
                <span>全局冻结</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* 10 Independent Simulations Matrix (always multi-column grid) */}
      <div
        className={
          compact
            ? 'grid grid-cols-2 gap-1.5'
            : 'grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5'
        }
      >
        {SIM_SUBSYSTEM_META.map((meta) => {
          const isEnabled = resolved[meta.id];
          const snap = entryById.get(meta.id);
          const isActiveNow = snap?.active ?? false;
          const currentMs = snap?.currentMs ?? 0;
          const avgActiveMs = snap?.avgActiveMs ?? 0;
          const sharePct = snap?.sharePct ?? 0;
          const workload = snap?.workloadLabel ?? '-';

          const displayMs = isActiveNow
            ? currentMs
            : isEnabled
              ? currentMs > 0.01
                ? currentMs
                : avgActiveMs
              : avgActiveMs;
          const barWidthPct = Math.min(100, Math.round((displayMs / maxRowMs) * 100));

          return (
            <div
              key={meta.id}
              data-testid={`subsystem-row-${meta.id}`}
              title={meta.description}
              className={`rounded-xs border px-2 py-1.5 flex flex-col justify-between gap-1 transition-colors min-w-0 ${
                !isEnabled
                  ? 'border-slate-800/70 bg-[#070b14]/90 opacity-85'
                  : config.simPaused && !isActiveNow
                    ? 'border-amber-500/30 bg-[#0d1322]'
                    : 'border-slate-800 bg-[#0d1322]'
              }`}
            >
              {/* Tile Header: Name + Toggle Switch */}
              <div className="flex items-center justify-between gap-1 min-w-0">
                <span
                  className={`text-[10.5px] font-semibold truncate ${
                    isEnabled ? 'text-slate-100' : 'text-slate-400 line-through'
                  }`}
                >
                  {meta.label}
                </span>
                <button
                  type="button"
                  tabIndex={-1}
                  role="switch"
                  aria-checked={isEnabled}
                  data-testid={`subsystem-toggle-${meta.id}`}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    toggleSubsystem(meta.id);
                  }}
                  className={`px-1.5 h-5 rounded-xs border text-[9.5px] font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isEnabled
                      ? 'border-emerald-500/60 bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-200'
                      : 'border-slate-700 bg-slate-900/90 hover:border-slate-500 text-slate-400'
                  }`}
                >
                  {isEnabled ? '运行中' : '已暂停'}
                </button>
              </div>

              {/* Tile Body: Compute Kind + Workload + Cost Readout */}
              <div className="flex items-center justify-between gap-1 min-w-0 font-mono-tabular">
                <div className="flex items-center gap-1 min-w-0">
                  <span
                    className={`px-1 py-0 rounded-xs border text-[8.5px] shrink-0 ${COMPUTE_BADGE_CLASS[meta.computeKind]}`}
                  >
                    {meta.computeKind}
                  </span>
                  <span className="text-[9.5px] text-slate-400 truncate" title={workload}>
                    {workload}
                  </span>
                </div>
                <div className="text-right shrink-0 leading-tight">
                  {isEnabled ? (
                    <span className="text-[10px] font-semibold text-white">
                      {isActiveNow
                        ? `${currentMs.toFixed(2)}ms`
                        : avgActiveMs > 0
                          ? `~${avgActiveMs.toFixed(2)}ms`
                          : '0.00ms'}
                      {isActiveNow && (
                        <span className="text-[8.5px] text-slate-400 ml-1">
                          {sharePct.toFixed(0)}%
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-[9.5px] font-semibold text-emerald-300">
                      {avgActiveMs > 0.005 ? `省${avgActiveMs.toFixed(2)}ms` : '已停'}
                    </span>
                  )}
                </div>
              </div>

              {/* Relative Cost Bar */}
              <div className="h-1 w-full rounded-xs bg-slate-900 overflow-hidden">
                <div
                  style={{ width: `${Math.max(displayMs > 0.005 ? 3 : 0, barWidthPct)}%` }}
                  className={`h-full transition-all duration-150 ${
                    isEnabled ? ACCENT_BAR_CLASS[meta.id] : 'bg-slate-600/50'
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
