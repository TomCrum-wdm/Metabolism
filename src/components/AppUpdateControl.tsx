import React, { useState } from 'react';
import {
  ArrowDownToLine,
  CheckCircle2,
  RefreshCw,
  WifiOff,
  X,
} from 'lucide-react';
import { formatShortBuildStamp } from '../engine/appVersion';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { usePWAInstall } from '../pwa/usePWAInstall';

interface AppUpdateControlProps {
  compact?: boolean;
  iconOnly?: boolean;
  alwaysShowVersionLabel?: boolean;
  launchUrl?: string;
}

export const AppUpdateControl: React.FC<AppUpdateControlProps> = ({
  compact = false,
  iconOnly = false,
  alwaysShowVersionLabel = false,
  launchUrl,
}) => {
  const {
    current,
    remote,
    status,
    statusText,
    needRefresh,
    swRegistered,
    offlineReady,
    lastCheckedAt,
    checkForUpdates,
    applyUpdate,
  } = useAppUpdate();
  const { isInstalled, isInstallable, install } = usePWAInstall();
  const [detailsOpen, setDetailsOpen] = useState(false);

  const isChecking = status === 'checking';
  const hasUpdate = needRefresh || status === 'update-available';
  const effectiveIconOnly = iconOnly && !alwaysShowVersionLabel;

  const lastCheckedStr = lastCheckedAt
    ? new Date(lastCheckedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '尚未手动检查';

  return (
    <div className="relative flex items-center gap-1 shrink-0">
      <button
        type="button"
        tabIndex={-1}
        data-testid="app-version-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          setDetailsOpen((v) => !v);
        }}
        title={`当前版本 v${current.version} (${current.buildId}) · 点击查看构建详情与检查更新`}
        aria-label={`当前版本 v${current.version}`}
        className={`rounded-xs border font-mono-tabular transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
          effectiveIconOnly
            ? 'h-7 px-1.5 text-[10px]'
            : compact
              ? 'h-7 px-2 text-[10.5px]'
              : 'h-8 px-2.5 text-[11px]'
        } ${
          hasUpdate
            ? 'border-amber-400/80 bg-amber-950/70 text-amber-200 hover:bg-amber-900/75'
            : 'border-cyan-500/45 bg-[#091b2b] text-cyan-200 hover:border-cyan-400 hover:text-white'
        }`}
      >
        <span>v{current.version}</span>
        {hasUpdate && !effectiveIconOnly && (
          <span className="text-amber-300 font-semibold">· 有更新</span>
        )}
      </button>

      {hasUpdate ? (
        <button
          type="button"
          tabIndex={-1}
          data-testid="app-apply-update-btn"
          onClick={(e) => {
            e.currentTarget.blur();
            void applyUpdate();
          }}
          title="检测到新版本，点击立即应用更新并重载"
          aria-label="立即更新"
          className={`rounded-xs border border-amber-400 bg-amber-600/85 hover:bg-amber-500 text-white font-medium flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
            effectiveIconOnly
              ? 'h-7 w-7 px-0'
              : compact
                ? 'h-7 px-2 text-[11px]'
                : 'h-8 px-2.5 text-xs'
          }`}
        >
          <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
          {!effectiveIconOnly && <span>立即更新</span>}
        </button>
      ) : (
        <button
          type="button"
          tabIndex={-1}
          data-testid="app-check-update-btn"
          disabled={isChecking}
          onClick={(e) => {
            e.currentTarget.blur();
            void checkForUpdates();
          }}
          title="手动检查服务器最新版本与 PWA Service Worker 缓存"
          aria-label="检查更新"
          className={`rounded-xs border border-slate-700/80 bg-[#0d1322] hover:border-cyan-400/80 text-slate-200 font-medium flex items-center justify-center gap-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors disabled:opacity-60 ${
            effectiveIconOnly
              ? 'h-7 w-7 px-0'
              : compact
                ? 'h-7 px-2 text-[11px]'
                : 'h-8 px-2.5 text-xs'
          }`}
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-cyan-400 shrink-0 ${
              isChecking ? 'animate-spin' : ''
            }`}
          />
          {!effectiveIconOnly && <span>{isChecking ? '检查中...' : '检查更新'}</span>}
        </button>
      )}

      {detailsOpen && (
        <div
          data-testid="app-version-popover"
          className="fixed sm:absolute right-2 sm:right-0 top-11 sm:top-9 z-50 w-80 max-w-[92vw] rounded-sm border border-slate-700 bg-[#090e1a] p-3 text-xs text-slate-200 shadow-2xl space-y-2.5 pointer-events-auto"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
            <span className="font-display font-semibold text-white">
              版本清单与更新检查
            </span>
            <button
              type="button"
              onClick={() => setDetailsOpen(false)}
              className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
              aria-label="关闭版本信息"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[11px] font-mono-tabular">
            <span className="text-slate-400">当前运行版本</span>
            <span className="text-right text-cyan-300 font-semibold">
              v{current.version}
            </span>

            <span className="text-slate-400">构建批次 ID</span>
            <span className="text-right text-slate-200 truncate" title={current.buildId}>
              {current.buildId}
            </span>

            <span className="text-slate-400">构建时间</span>
            <span className="text-right text-slate-300">
              {formatShortBuildStamp(current.buildTime)}
            </span>

            <span className="text-slate-400">PWA 缓存状态</span>
            <span className="text-right text-emerald-300">
              {isInstalled
                ? '已安装独立应用'
                : offlineReady || swRegistered
                  ? 'SW 已就绪'
                  : '浏览器在线运行'}
            </span>

            {remote && (
              <>
                <span className="text-slate-400">远端最新版本</span>
                <span className="text-right text-sky-300">
                  v{remote.version}
                </span>
              </>
            )}

            <span className="text-slate-400">上次检查</span>
            <span className="text-right text-slate-400">{lastCheckedStr}</span>
          </div>

          <div
            data-testid="app-update-status-text"
            className={`rounded-xs border px-2 py-1.5 text-[11px] flex items-center gap-1.5 ${
              status === 'update-available'
                ? 'border-amber-500/60 bg-amber-950/50 text-amber-200'
                : status === 'offline' || status === 'error'
                  ? 'border-rose-500/50 bg-rose-950/40 text-rose-200'
                  : 'border-slate-800 bg-[#060911] text-slate-300'
            }`}
          >
            {status === 'offline' ? (
              <WifiOff className="w-3.5 h-3.5 shrink-0 text-amber-300" />
            ) : (
              <CheckCircle2
                className={`w-3.5 h-3.5 shrink-0 ${
                  hasUpdate ? 'text-amber-300' : 'text-emerald-400'
                }`}
              />
            )}
            <span className="leading-snug">{statusText}</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-0.5">
            <button
              type="button"
              disabled={isChecking}
              onClick={() => void checkForUpdates()}
              className={`h-7 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/50 hover:bg-cyan-900/60 text-[11px] text-cyan-200 font-medium cursor-pointer flex items-center justify-center gap-1 ${
                hasUpdate ? '' : 'sm:col-span-2'
              }`}
            >
              <RefreshCw
                className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`}
              />
              <span>手动检查更新</span>
            </button>

            {hasUpdate && (
              <button
                type="button"
                onClick={() => void applyUpdate()}
                className="h-7 px-2 rounded-xs border border-amber-400 bg-amber-600/80 hover:bg-amber-500 text-[11px] text-white font-semibold cursor-pointer flex items-center justify-center gap-1"
              >
                <ArrowDownToLine className="w-3 h-3" />
                <span>更新并重载</span>
              </button>
            )}

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={() => void install()}
                className="sm:col-span-2 h-7 px-2 rounded-xs border border-emerald-500/60 bg-emerald-950/50 hover:bg-emerald-900/60 text-[11px] text-emerald-200 font-medium cursor-pointer"
              >
                立即安装离线 PWA 桌面应用
              </button>
            )}

            {!isInstalled && !isInstallable && launchUrl && (
              <a
                href={launchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="sm:col-span-2 h-7 px-2 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-sky-400 text-[11px] text-slate-300 flex items-center justify-center"
              >
                在新标签页打开完整域名以启用原生安装
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
