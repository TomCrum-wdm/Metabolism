import React, { useState } from 'react';
import {
  Activity,
  Cpu,
  ExternalLink,
  Eye,
  Gauge,
  Layers,
  Maximize2,
  Minimize2,
  PauseCircle,
  Play,
  Share2,
} from 'lucide-react';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { countEnabledSubsystems } from '../engine/perfMonitor';
import { OfflineIndicator } from './OfflineIndicator';
import { PWAInstallButton } from './PWAInstallButton';
import { SimulationSubsystemsPanel } from './SimulationSubsystemsPanel';

interface PauseModalProps {
  telemetry: SandboxTelemetry;
  gravityScale: number;
  config: SandboxConfig;
  newTabUrl: string;
  fullscreenMode?: FullscreenRuntimeMode;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onStepOnce?: () => void;
  onPrepareNewTab: () => void;
  onResume: () => void;
  onQuickSave: () => Promise<void>;
  onOpenSeedModal: () => void;
  onResetPlanet: () => void;
  onReturnTitle: () => void;
}

function fmtRadius(r: number): string {
  if (r >= 100) return `${r.toFixed(0)}m`;
  if (r >= 10) return `${r.toFixed(1)}m`;
  return `${r.toFixed(2)}m`;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  telemetry,
  gravityScale,
  config,
  newTabUrl,
  fullscreenMode = 'off',
  onToggleFullscreen,
  onOpenShare,
  onUpdateConfig,
  onStepOnce,
  onPrepareNewTab,
  onResume,
  onQuickSave,
  onOpenSeedModal,
  onResetPlanet,
  onReturnTitle,
}) => {
  const [savedNotice, setSavedNotice] = useState(false);
  const perf = telemetry.perf;
  const livePreview = Boolean(config.pauseModalLivePreview);
  const { enabled: enabledCount, total: totalCount } = countEnabledSubsystems(
    config.simSubsystems,
  );

  const totalSimPlusMeshMs = perf.simStepMs + perf.meshBuildMs;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-4"
      style={{
        backgroundColor: livePreview
          ? 'rgba(4, 7, 15, 0.56)'
          : 'rgba(4, 7, 15, 0.80)',
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
    >
      <div
        className="w-full max-w-3xl max-h-[92dvh] overflow-y-auto rounded-sm border border-slate-700/90 p-4 sm:p-5 space-y-3.5"
        style={{ backgroundColor: 'rgba(9, 13, 24, 0.96)' }}
      >
        {/* Header Bar */}
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="pause-title"
                className="font-display text-lg sm:text-xl font-bold text-white"
              >
                模拟控制与暂停中心
              </h2>
              <span
                className={`px-1.5 py-0.5 rounded-xs border text-[10px] font-mono-tabular font-semibold ${
                  livePreview
                    ? 'border-emerald-400/70 bg-emerald-950/60 text-emerald-200'
                    : 'border-amber-400/60 bg-amber-950/60 text-amber-200'
                }`}
              >
                {livePreview
                  ? `背景实时运行 (${enabledCount}/${totalCount} 子系统)`
                  : '全局步进已冻结'}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5 font-mono-tabular">
              种子 #{telemetry.seed} · R₀={fmtRadius(telemetry.planetRadius)} ·{' '}
              {Math.round(telemetry.terrainVertices / 3)} 面 · 水{' '}
              {Math.round(telemetry.waterParticles)} / 岩浆{' '}
              {Math.round(telemetry.magmaParticles)} / 蒸汽{' '}
              {Math.round(telemetry.steamParticles)} · {Number(gravityScale.toFixed(3))} g
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              data-testid="pause-live-preview-toggle"
              aria-pressed={livePreview}
              title="开启后可在暂停面板打开时直接实时运行所选子系统，便于对比开关后的 FPS 与毫秒消耗"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ pauseModalLivePreview: !livePreview });
              }}
              className={`h-7 px-2 rounded-xs border text-[11px] font-medium transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap ${
                livePreview
                  ? 'border-emerald-400 bg-emerald-950/70 text-emerald-100'
                  : 'border-slate-700 bg-[#0d1322] text-slate-300 hover:border-sky-400/70'
              }`}
            >
              {livePreview ? (
                <Eye className="w-3.5 h-3.5 text-emerald-300" />
              ) : (
                <PauseCircle className="w-3.5 h-3.5 text-amber-300" />
              )}
              <span>{livePreview ? '实时调参预览: 开' : '实时调参预览: 关'}</span>
            </button>
            <OfflineIndicator />
            <PWAInstallButton compact />
          </div>
        </div>

        {/* Live Telemetry & Performance Budget KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono-tabular">
          <div className="rounded-xs border border-slate-800 bg-[#0d1322] p-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <Gauge className="w-3 h-3 text-emerald-400" />
                帧率 / 帧间隔
              </span>
              <span className="text-slate-500">1%L {perf.fps1PercentLow}</span>
            </div>
            <div className="text-sm font-semibold text-white mt-0.5">
              {perf.fps} FPS{' '}
              <span className="text-[11px] font-normal text-slate-400">
                ({perf.frameTimeMs.toFixed(1)}ms)
              </span>
            </div>
          </div>

          <div className="rounded-xs border border-slate-800 bg-[#0d1322] p-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <Cpu className="w-3 h-3 text-sky-400" />
                物理 + 构网耗时
              </span>
              <span className="text-slate-500">CPU {perf.cpuTickMs.toFixed(1)}ms</span>
            </div>
            <div className="text-sm font-semibold text-sky-300 mt-0.5">
              {totalSimPlusMeshMs.toFixed(2)} ms
              <span className="text-[10px] font-normal text-slate-400 ml-1">
                ({perf.simStepMs.toFixed(1)}+{perf.meshBuildMs.toFixed(1)})
              </span>
            </div>
          </div>

          <div className="rounded-xs border border-slate-800 bg-[#0d1322] p-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <Activity className="w-3 h-3 text-cyan-400" />
                GPU / 渲染提交
              </span>
              <span className="text-slate-500">{telemetry.backend}</span>
            </div>
            <div className="text-sm font-semibold text-cyan-300 mt-0.5">
              {perf.gpuTimeMs !== null
                ? `${perf.gpuTimeMs.toFixed(2)} ms`
                : `提交 ${perf.renderSubmitMs.toFixed(2)} ms`}
            </div>
          </div>

          <div className="rounded-xs border border-slate-800 bg-[#0d1322] p-2">
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span className="flex items-center gap-1">
                <Layers className="w-3 h-3 text-amber-400" />
                批次 &amp; 区块
              </span>
              <span className="text-slate-500">{telemetry.activeChunks} 区块</span>
            </div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5">
              {perf.drawCalls} DrawCalls
            </div>
          </div>
        </div>

        {/* Independent 10-Simulation Toggle & Cost Breakdown */}
        <SimulationSubsystemsPanel
          perf={perf}
          config={config}
          onUpdateConfig={onUpdateConfig}
          onStepOnce={onStepOnce}
        />

        {/* Primary & Utility Actions */}
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onResume();
            }}
            className="w-full py-2.5 rounded-xs bg-sky-500 hover:bg-sky-400 text-slate-950 font-display font-semibold text-sm transition-colors cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>
              继续创造 (Esc / P){enabledCount < totalCount ? ` · 仅运行 ${enabledCount}/${totalCount} 项` : ''}
            </span>
          </button>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                void onQuickSave().then(() => setSavedNotice(true));
              }}
              className="w-full py-2 px-2 rounded-xs border border-emerald-500/60 hover:border-emerald-400 bg-emerald-950/30 text-emerald-200 text-xs font-medium transition-colors cursor-pointer truncate"
            >
              {savedNotice ? '已持久化保存 ✓' : '保存当前体素进度'}
            </button>

            <a
              href={newTabUrl}
              target="_blank"
              rel="noopener noreferrer"
              onPointerDown={onPrepareNewTab}
              onClick={onPrepareNewTab}
              className="w-full py-2 px-2 rounded-xs border border-slate-700 hover:border-sky-400/80 bg-[#0d1322] text-slate-200 text-xs font-medium transition-colors flex items-center justify-center gap-1.5 truncate"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">新标签页打开</span>
            </a>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onOpenSeedModal();
              }}
              className="w-full py-2 px-2 rounded-xs border border-slate-700 hover:border-sky-400/70 text-slate-200 text-xs font-medium transition-colors cursor-pointer truncate"
            >
              复杂种子 / 存档
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onResetPlanet();
              }}
              className="w-full py-2 px-2 rounded-xs border border-slate-700 hover:border-slate-500 text-slate-300 text-xs font-medium transition-colors cursor-pointer truncate"
            >
              生成新星球并重置
            </button>

            {onOpenShare && (
              <button
                type="button"
                data-testid="pause-share-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onOpenShare();
                }}
                className="w-full py-2 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/40 hover:bg-cyan-900/60 text-cyan-100 text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 truncate"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">智能分享 / 复制链接</span>
              </button>
            )}

            {onToggleFullscreen && (
              <button
                type="button"
                data-testid="pause-fullscreen-btn"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFullscreen();
                }}
                className={`w-full py-2 px-2 rounded-xs border text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5 truncate ${
                  fullscreenMode !== 'off'
                    ? 'border-emerald-400 bg-emerald-950/60 text-emerald-100'
                    : 'border-slate-700 hover:border-emerald-400/70 text-slate-200'
                }`}
              >
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                )}
                <span className="truncate">
                  {fullscreenMode !== 'off' ? '退出全屏模式' : '强制全屏视图'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onReturnTitle();
              }}
              className="col-span-2 sm:col-span-3 w-full py-2 px-2 rounded-xs border border-slate-800 hover:border-slate-600 text-slate-400 hover:text-slate-200 text-xs transition-colors cursor-pointer"
            >
              返回主标题界面
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
