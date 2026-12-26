import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDownToLine,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  GraduationCap,
  History,
  RefreshCw,
  Sparkles,
  WifiOff,
  X,
} from 'lucide-react';
import {
  APP_RELEASE_NOTES,
  formatShortBuildStamp,
  getCurrentReleaseNote,
} from '../engine/appVersion';
import { TutorialActionId } from '../engine/beginnerTutorial';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { usePWAInstall } from '../pwa/usePWAInstall';
import { BeginnerTutorialModal } from './BeginnerTutorialModal';

interface AppUpdateControlProps {
  compact?: boolean;
  iconOnly?: boolean;
  alwaysShowVersionLabel?: boolean;
  launchUrl?: string;
  isLight?: boolean;
  onTutorialAction?: (actionId: TutorialActionId) => void;
}

type VersionModalTab = 'overview' | 'changelog';

export const AppUpdateControl: React.FC<AppUpdateControlProps> = ({
  compact = false,
  iconOnly = false,
  alwaysShowVersionLabel = false,
  launchUrl,
  isLight = false,
  onTutorialAction,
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
  const [activeTab, setActiveTab] = useState<VersionModalTab>('overview');
  const [expandedVersions, setExpandedVersions] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    APP_RELEASE_NOTES.slice(0, 2).forEach((entry) => {
      initial[entry.version] = true;
    });
    return initial;
  });
  const [tutorialOpen, setTutorialOpen] = useState(false);

  const isChecking = status === 'checking';
  const hasUpdate = needRefresh || status === 'update-available';
  const effectiveIconOnly = iconOnly && !alwaysShowVersionLabel;
  const currentRelease = getCurrentReleaseNote(current.version);

  const lastCheckedStr = lastCheckedAt
    ? new Date(lastCheckedAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    : '尚未手动检查';

  useEffect(() => {
    if (!detailsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setDetailsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [detailsOpen]);

  const toggleReleaseExpanded = (ver: string) => {
    setExpandedVersions((prev) => ({
      ...prev,
      [ver]: !prev[ver],
    }));
  };

  const openTutorialFromVersion = () => {
    setDetailsOpen(false);
    setTutorialOpen(true);
  };

  const versionModalContent =
    detailsOpen && typeof document !== 'undefined'
      ? createPortal(
          <div
            data-app-modal-portal="true"
            className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-5 bg-black/65 backdrop-blur-[2px] pointer-events-auto select-text"
            onPointerDown={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              if (e.target === e.currentTarget) {
                setDetailsOpen(false);
              }
            }}
          >
            <div
              data-testid="app-version-popover"
              role="dialog"
              aria-modal="true"
              aria-label="版本管理、更新日志与新手教程"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[85vh] flex flex-col rounded-sm border border-slate-700 bg-[#090e1a] text-xs text-slate-200 shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="shrink-0 px-3.5 py-2.5 border-b border-slate-800 bg-[#0c1322] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-display font-semibold text-sm text-white truncate">
                    版本管理与更新内容
                  </span>
                  <span className="font-mono-tabular text-[10.5px] px-1.5 py-0.5 rounded-xs border border-cyan-500/50 bg-cyan-950/60 text-cyan-200 shrink-0">
                    v{current.version}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    data-testid="version-open-tutorial-btn"
                    onClick={openTutorialFromVersion}
                    className="h-7 px-2 rounded-xs border border-amber-400/60 bg-amber-950/55 hover:bg-amber-900/70 text-[11px] font-medium text-amber-200 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                    <span>新手教程</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setDetailsOpen(false)}
                    className="p-1 text-slate-400 hover:text-white cursor-pointer"
                    aria-label="关闭版本信息"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="shrink-0 px-3.5 pt-2.5 pb-2 border-b border-slate-800/80 bg-[#070b14] grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  data-testid="version-tab-overview"
                  onClick={() => setActiveTab('overview')}
                  className={`h-7 px-2.5 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'overview'
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>当前版本与检查更新</span>
                </button>
                <button
                  type="button"
                  data-testid="version-tab-changelog"
                  onClick={() => setActiveTab('changelog')}
                  className={`h-7 px-2.5 rounded-xs border text-[11px] font-medium flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                    activeTab === 'changelog'
                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-[#0b111f] text-slate-400 hover:text-white'
                  }`}
                >
                  <History className="w-3.5 h-3.5 shrink-0" />
                  <span>每次更新内容 ({APP_RELEASE_NOTES.length})</span>
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 min-h-0 overflow-y-auto no-scrollbar p-3.5 space-y-3">
                {activeTab === 'overview' ? (
                  <>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-[11px] font-mono-tabular rounded-xs border border-slate-800/90 bg-[#060a13] p-2.5">
                      <span className="text-slate-400">当前运行版本</span>
                      <span className="text-right text-cyan-300 font-semibold">
                        v{current.version}
                      </span>

                      <span className="text-slate-400">构建批次 ID</span>
                      <span
                        className="text-right text-slate-200 truncate"
                        title={current.buildId}
                      >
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
                      <span className="text-right text-slate-400">
                        {lastCheckedStr}
                      </span>
                    </div>

                    <div
                      data-testid="app-update-status-text"
                      className={`rounded-xs border px-2.5 py-2 text-[11px] flex items-center gap-1.5 ${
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

                    {/* Built-in Current Release Highlights */}
                    <div
                      data-testid="version-current-release-card"
                      className="rounded-xs border border-cyan-500/35 bg-[#0a1324] p-3 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono-tabular text-[10.5px] font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shrink-0">
                            v{currentRelease.version}
                          </span>
                          <span className="font-semibold text-white truncate">
                            {currentRelease.title}
                          </span>
                        </div>
                        <span className="font-mono-tabular text-[10px] text-slate-400 shrink-0">
                          {currentRelease.date}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        {currentRelease.summary}
                      </p>
                      <ul className="space-y-1 text-[11px] text-slate-300">
                        {currentRelease.highlights.map((item) => (
                          <li key={item} className="flex items-start gap-1.5 leading-snug">
                            <span className="text-cyan-400 shrink-0">•</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                      <div className="pt-1 flex items-center justify-between gap-2 border-t border-slate-800/80">
                        <button
                          type="button"
                          onClick={() => setActiveTab('changelog')}
                          className="text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer flex items-center gap-1"
                        >
                          <span>查看全部 {APP_RELEASE_NOTES.length} 个版本更新内容</span>
                          <ChevronRight className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={openTutorialFromVersion}
                          className="text-[11px] text-amber-300 hover:text-amber-200 cursor-pointer flex items-center gap-1"
                        >
                          <GraduationCap className="w-3 h-3" />
                          <span>进入新手教程</span>
                        </button>
                      </div>
                    </div>
                  </>
                ) : (
                  <div
                    data-testid="version-changelog-list"
                    className="space-y-2"
                  >
                    {APP_RELEASE_NOTES.map((entry) => {
                      const isCurrent =
                        entry.version === current.version.trim().replace(/^v/i, '');
                      const expanded = Boolean(expandedVersions[entry.version]);
                      return (
                        <article
                          key={entry.version}
                          data-testid={`version-release-${entry.version}`}
                          className={`rounded-xs border overflow-hidden ${
                            isCurrent
                              ? 'border-cyan-500/60 bg-[#0b1528]'
                              : 'border-slate-800 bg-[#070c17]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => toggleReleaseExpanded(entry.version)}
                            className="w-full px-3 py-2 flex items-start justify-between gap-2 text-left cursor-pointer hover:bg-white/[0.03] transition-colors"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span
                                  className={`font-mono-tabular text-[10.5px] font-bold px-1.5 py-0.5 rounded-xs border ${
                                    isCurrent
                                      ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                                      : 'border-slate-700 bg-slate-900 text-slate-300'
                                  }`}
                                >
                                  v{entry.version}
                                </span>
                                {isCurrent && (
                                  <span className="font-mono-tabular text-[9.5px] px-1 py-0.5 rounded-xs border border-emerald-500/50 bg-emerald-950/60 text-emerald-300">
                                    当前运行
                                  </span>
                                )}
                                <span className="font-semibold text-white text-[11.5px]">
                                  {entry.title}
                                </span>
                              </div>
                              <p className="text-[11px] text-slate-400 leading-snug">
                                {entry.summary}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0 pt-0.5 text-slate-400">
                              <span className="font-mono-tabular text-[10px]">
                                {entry.date}
                              </span>
                              {expanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                            </div>
                          </button>
                          {expanded && (
                            <ul className="px-3 pb-2.5 pt-1 border-t border-slate-800/70 space-y-1 text-[11px] text-slate-300">
                              {entry.highlights.map((hl) => (
                                <li
                                  key={hl}
                                  className="flex items-start gap-1.5 leading-relaxed"
                                >
                                  <span className="text-cyan-400 shrink-0">•</span>
                                  <span>{hl}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer Actions */}
              <div className="shrink-0 px-3.5 py-2.5 border-t border-slate-800 bg-[#0c1322] grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={isChecking}
                  onClick={() => void checkForUpdates()}
                  className={`h-7.5 px-2.5 rounded-xs border border-cyan-500/60 bg-cyan-950/50 hover:bg-cyan-900/60 text-[11px] text-cyan-200 font-medium cursor-pointer flex items-center justify-center gap-1 ${
                    hasUpdate ? '' : ''
                  }`}
                >
                  <RefreshCw
                    className={`w-3 h-3 ${isChecking ? 'animate-spin' : ''}`}
                  />
                  <span>手动检查更新</span>
                </button>

                {hasUpdate ? (
                  <button
                    type="button"
                    onClick={() => void applyUpdate()}
                    className="h-7.5 px-2.5 rounded-xs border border-amber-400 bg-amber-600/80 hover:bg-amber-500 text-[11px] text-white font-semibold cursor-pointer flex items-center justify-center gap-1"
                  >
                    <ArrowDownToLine className="w-3 h-3" />
                    <span>更新并重载</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={openTutorialFromVersion}
                    className="h-7.5 px-2.5 rounded-xs border border-amber-500/50 bg-amber-950/45 hover:bg-amber-900/60 text-[11px] text-amber-200 font-medium cursor-pointer flex items-center justify-center gap-1"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>打开新手引导教程</span>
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
          </div>,
          document.body,
        )
      : null;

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
        title={`当前版本 v${current.version} (${current.buildId}) · 点击查看版本管理、更新内容与新手教程`}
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

      {versionModalContent}

      <BeginnerTutorialModal
        open={tutorialOpen}
        onClose={() => setTutorialOpen(false)}
        isLight={isLight}
        onAction={onTutorialAction}
      />
    </div>
  );
};
