import React, { useState } from 'react';
import {
  ArrowDownToLine,
  Check,
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  RefreshCw,
  RotateCcw,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { formatShortBuildStamp } from '../engine/appVersion';
import {
  BrowserAdaptConfig,
  BrowserCapabilities,
  copyTextReliable,
  DEFAULT_BROWSER_ADAPT_CONFIG,
  detectBrowserCapabilities,
  FullscreenRuntimeMode,
  resolveBrowserAdaptConfig,
  resolveUiZoomMode,
  UiZoomMode,
} from '../engine/browserAdapt';
import {
  DEFAULT_RADIAL_LAYER_SLOT_COUNTS,
  MAX_RADIAL_SLOTS_PER_LAYER,
  MIN_RADIAL_SLOTS_PER_LAYER,
  normalizeRadialLayerCount,
  normalizeRadialLayerSlotCounts,
  RADIAL_LAYOUT_PRESETS,
} from '../engine/radialMenu';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { NumericCadInput } from './NumericCadInput';
import { PWAInstallButton } from './PWAInstallButton';

import { TitleAppearanceMode } from '../engine/seedTiles';
import { ScrubberDockSide } from '../engine/customScrollbar';

interface TitleBrowserAdaptViewProps {
  appearanceMode?: TitleAppearanceMode;
  dockSide?: ScrubberDockSide;
  browserAdaptConfig?: Partial<BrowserAdaptConfig>;
  browserCaps?: BrowserCapabilities;
  browserZoomScale?: number;
  manualUiZoomScale?: number;
  uiZoomDisplayScale?: number;
  fullscreenMode: FullscreenRuntimeMode;
  launchUrl: string;
  onPatchBrowserAdapt: (partial: Partial<BrowserAdaptConfig>) => void;
  onResetBrowserAdapt: () => void;
  onSetManualUiZoomScale?: (scale: number) => void;
  onResetUiZoom?: () => void;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
}

type BooleanBrowserAdaptKey =
  | 'smoothUiZoom'
  | 'disableBrowserZoom'
  | 'disableTextSelection'
  | 'customContextMenu'
  | 'blockContextMenuOnSwipe'
  | 'fluidRadialDrag'
  | 'disableBrowserGestures'
  | 'forceFullscreenFallback'
  | 'visualViewportLock';

const ADAPT_ITEMS: ReadonlyArray<{
  key: BooleanBrowserAdaptKey;
  title: string;
  desc: string;
}> = [
  {
    key: 'smoothUiZoom',
    title: '平滑 UI 缩放（同步浏览器缩放）',
    desc: '放行浏览器 Ctrl+滚轮 / Ctrl+± / 双指缩放，并用临界阻尼动画平滑过渡与浏览器 UI 缩放同步',
  },
  {
    key: 'disableBrowserZoom',
    title: '禁用浏览器强制缩放',
    desc: '屏蔽 Ctrl+滚轮、Ctrl+加减与 Safari 双指页面缩放，保持画布比例锁定',
  },
  {
    key: 'disableTextSelection',
    title: '禁用长按误选文字',
    desc: '防止触控长按或拖拽磁贴时触发系统蓝条高亮选区（输入框仍可正常编辑）',
  },
  {
    key: 'customContextMenu',
    title: '精密右键 / 径向菜单',
    desc: '接管浏览器默认右键弹窗，按点击位置智能呼出全局或专属径向圆盘',
  },
  {
    key: 'blockContextMenuOnSwipe',
    title: '疑似滑动屏蔽右键菜单',
    desc: '页面滚动、拖动画布或滑动超出防误触距离时直接屏蔽右键与长按菜单',
  },
  {
    key: 'fluidRadialDrag',
    title: '流畅模式径向拖拽',
    desc: '按住功能按钮直接向外拉出圆盘并划向选项松手生效，无需二次点击',
  },
  {
    key: 'disableBrowserGestures',
    title: '阻断边缘滑动与系统手势',
    desc: '防止 Edge / iOS 边缘侧滑返回、下拉刷新及幽灵图拖拽打断游戏操作',
  },
  {
    key: 'forceFullscreenFallback',
    title: 'Edge / iOS 强制全屏接管',
    desc: '当系统禁止原生 Fullscreen API 时，自动切换为 100dvh 沉浸视口',
  },
  {
    key: 'visualViewportLock',
    title: 'VisualViewport 动态锁定',
    desc: '实时追踪移动端地址栏与软键盘视口变化，消除底部工具条遮挡',
  },
];

export const TitleBrowserAdaptView: React.FC<TitleBrowserAdaptViewProps> = ({
  appearanceMode = 'dark',
  dockSide = 'top',
  browserAdaptConfig,
  browserCaps,
  browserZoomScale = 1,
  manualUiZoomScale = 1,
  uiZoomDisplayScale = 1,
  fullscreenMode,
  launchUrl,
  onPatchBrowserAdapt,
  onResetBrowserAdapt,
  onSetManualUiZoomScale,
  onResetUiZoom,
  onToggleFullscreen,
  onOpenShare,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const adaptCfg = resolveBrowserAdaptConfig(browserAdaptConfig);
  const zoomMode = resolveUiZoomMode(adaptCfg);
  const browserZoomPct = Math.round(browserZoomScale * 100);
  const displayZoomPct = Math.round(uiZoomDisplayScale * 100);
  const manualZoomPct = Math.round(manualUiZoomScale * 100);
  const caps = browserCaps ?? detectBrowserCapabilities();
  const appUpdate = useAppUpdate();
  const isLight = appearanceMode === 'light';
  const isRightDock = dockSide === 'right';
  const edgeMarginCls = isRightDock ? 'ml-auto mr-0' : dockSide === 'left' ? 'mr-auto ml-0' : 'mx-auto';
  const cardCls = isLight
    ? 'rounded-sm border border-slate-300 bg-white p-4 space-y-3 shadow-xs'
    : 'rounded-sm border border-slate-800 bg-[#0b111e] p-4 space-y-3';
  const subBtnCls = isLight
    ? 'h-9 px-3 rounded-xs border border-slate-300 bg-slate-50 hover:border-sky-600 text-xs font-medium text-slate-900 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors'
    : 'h-9 px-3 rounded-xs border border-slate-700 bg-[#070b14] hover:border-sky-400/80 text-xs font-medium text-slate-200 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors';

  const containerLabel = caps.isStandalonePwa
    ? 'PWA 独立应用窗口'
    : caps.isInIframe
      ? '嵌入式预览框架 (iFrame)'
      : caps.isMobileEdge
        ? '移动端 Edge 浏览器'
        : caps.isIOS
          ? 'iOS Safari / WebKit'
          : '桌面标准现代浏览器';

  const fullscreenLabel =
    fullscreenMode === 'native'
      ? '原生全屏运行中'
      : fullscreenMode === 'software'
        ? '强制沉浸全屏运行中'
        : caps.nativeFullscreenSupported
          ? '支持原生全屏 API'
          : '受限环境 · 强制视口接管';

  return (
    <div
      data-testid="submenu-browser-view"
      data-dock={dockSide}
      className={`max-w-5xl ${edgeMarginCls} w-full grid grid-cols-1 lg:grid-cols-12 gap-5`}
    >
      {/* Diagnostics & Instant Browser Actions */}
      <div className={`lg:col-span-5 space-y-4 ${isRightDock ? 'lg:order-2' : ''}`}>
        <div data-scrub-section="01·环境诊断" className={cardCls}>
          <div
            className={`flex items-center justify-between gap-2 pb-2 border-b ${
              isRightDock ? 'flex-row-reverse' : ''
            } ${
              isLight ? 'border-slate-200' : 'border-slate-800/80'
            }`}
          >
            <div className={`flex items-center gap-2 min-w-0 ${isRightDock ? 'flex-row-reverse' : ''}`}>
              <span
                data-jump-left-anchor="true"
                className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
              >
                01
              </span>
              <ShieldCheck className={`w-4 h-4 shrink-0 ${isLight ? 'text-cyan-700' : 'text-cyan-400'}`} />
              <h2 className={`font-display text-sm font-semibold truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
                当前运行环境诊断
              </h2>
            </div>
            <span className={`font-mono-tabular text-[11px] shrink-0 ${isLight ? 'text-cyan-800' : 'text-cyan-300'}`}>
              v{appUpdate.current.version}
            </span>
          </div>

          <dl className="grid grid-cols-2 gap-y-2.5 gap-x-3 text-xs font-mono-tabular">
            <div>
              <dt className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>运行容器</dt>
              <dd className={`mt-0.5 truncate ${isLight ? 'text-slate-900' : 'text-slate-100'}`}>{containerLabel}</dd>
            </div>
            <div>
              <dt className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>全屏通道</dt>
              <dd className={`mt-0.5 truncate ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`}>{fullscreenLabel}</dd>
            </div>
            <div>
              <dt className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>实时视口</dt>
              <dd className={`mt-0.5 ${isLight ? 'text-slate-800' : 'text-slate-200'}`}>
                {caps.viewportWidth} × {caps.viewportHeight}
              </dd>
            </div>
            <div>
              <dt className={`text-[11px] ${isLight ? 'text-slate-500' : 'text-slate-400'}`}>离线应用服务</dt>
              <dd className={`mt-0.5 ${isLight ? 'text-sky-700' : 'text-sky-300'}`}>
                {appUpdate.offlineReady || appUpdate.swRegistered
                  ? 'Service Worker 就绪'
                  : '在线运行'}
              </dd>
            </div>
          </dl>
        </div>

        <div data-scrub-section="02·全屏分发" className={cardCls}>
          <div className={`flex items-center gap-2 mb-2 ${isRightDock ? 'flex-row-reverse text-right' : ''}`}>
            <span
              data-jump-left-anchor="true"
              className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
            >
              02
            </span>
            <h3 className={`font-display text-sm font-semibold ${isLight ? 'text-slate-950' : 'text-white'}`}>
              视口接管与分发工具
            </h3>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {onToggleFullscreen && (
              <button
                type="button"
                data-testid="browser-view-fullscreen-btn"
                onClick={onToggleFullscreen}
                className={`h-9 px-3 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                  fullscreenMode !== 'off'
                    ? isLight
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-emerald-400/80 bg-emerald-950/60 text-emerald-100'
                    : isLight
                      ? 'border-cyan-600 bg-cyan-50 hover:bg-cyan-100 text-cyan-900'
                      : 'border-cyan-500/60 bg-cyan-950/45 hover:bg-cyan-900/60 text-cyan-100'
                }`}
              >
                {fullscreenMode !== 'off' ? (
                  <Minimize2 className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{fullscreenMode !== 'off' ? '退出全屏' : '强制全屏'}</span>
              </button>
            )}

            {onOpenShare && (
              <button
                type="button"
                data-testid="browser-view-share-btn"
                onClick={onOpenShare}
                className={subBtnCls}
              >
                <Share2 className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
                <span>智能分享</span>
              </button>
            )}

            <button
              type="button"
              data-testid="browser-view-copy-btn"
              onClick={() => {
                const targetUrl =
                  launchUrl || (typeof window !== 'undefined' ? window.location.href : '/');
                void copyTextReliable(targetUrl).then((ok) => {
                  if (ok) {
                    setCopiedUrl(true);
                    window.setTimeout(() => setCopiedUrl(false), 1800);
                  }
                });
              }}
              className={`h-9 px-3 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
                copiedUrl
                  ? isLight
                    ? 'border-emerald-600 bg-emerald-100 text-emerald-900'
                    : 'border-emerald-400 bg-emerald-950/60 text-emerald-200'
                  : subBtnCls
              }`}
            >
              {copiedUrl ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Copy className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-slate-600' : 'text-slate-400'}`} />
              )}
              <span>{copiedUrl ? '已复制链接' : '复制直达链'}</span>
            </button>

            <a
              href={launchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={subBtnCls}
            >
              <ExternalLink className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-sky-400'}`} />
              <span>新标签页打开</span>
            </a>

            <button
              type="button"
              disabled={appUpdate.status === 'checking'}
              onClick={() => void appUpdate.checkForUpdates()}
              className={subBtnCls}
            >
              <RefreshCw
                className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-cyan-700' : 'text-cyan-400'} ${
                  appUpdate.status === 'checking' ? 'animate-spin' : ''
                }`}
              />
              <span>{appUpdate.status === 'checking' ? '检查中...' : '检查更新'}</span>
            </button>

            <div className="flex items-center">
              <PWAInstallButton alwaysVisible launchUrl={launchUrl} />
            </div>
          </div>

          {(appUpdate.needRefresh || appUpdate.status === 'update-available') && (
            <button
              type="button"
              onClick={() => void appUpdate.applyUpdate()}
              className="w-full h-9 px-3 rounded-xs border border-amber-400 bg-amber-600/85 hover:bg-amber-500 text-xs font-semibold text-white flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ArrowDownToLine className="w-3.5 h-3.5 shrink-0" />
              <span>发现新版本 · 立即更新重启</span>
            </button>
          )}

          <p
            className={`text-[11px] font-mono-tabular pt-1 border-t ${
              isLight ? 'text-slate-600 border-slate-200' : 'text-slate-400 border-slate-800/80'
            }`}
          >
            构建批次 {appUpdate.current.buildId} · {formatShortBuildStamp(appUpdate.current.buildTime)} ·{' '}
            {appUpdate.statusText}
          </p>
        </div>
      </div>

      {/* Precision Browser Guard Toggles */}
      <div
        data-scrub-section="03·防误触开关"
        className={`lg:col-span-7 rounded-sm border p-4 flex flex-col gap-3 ${
          isRightDock ? 'lg:order-1' : ''
        } ${
          isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-3 pb-2 border-b ${
            isRightDock ? 'flex-row-reverse text-right' : ''
          } ${
            isLight ? 'border-slate-200' : 'border-slate-800/80'
          }`}
        >
          <div className="flex items-center gap-2">
            <span
              data-jump-left-anchor="true"
              className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
            >
              03
            </span>
            <div>
              <h2 className={`font-display text-sm font-semibold ${isLight ? 'text-slate-950' : 'text-white'}`}>
                防误触与浏览器精密防护策略
              </h2>
              <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                即时作用于当前网页容器并自动持久化保存
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="browser-view-reset-btn"
            onClick={() => {
              onPatchBrowserAdapt({ ...DEFAULT_BROWSER_ADAPT_CONFIG });
              onResetBrowserAdapt();
            }}
            className={`h-8 px-3 rounded-xs border text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              isLight
                ? 'border-slate-300 bg-slate-50 hover:border-cyan-600 text-slate-900'
                : 'border-slate-700 bg-[#070b14] hover:border-cyan-400/80 text-slate-200'
            }`}
          >
            <RotateCcw className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-cyan-700' : 'text-cyan-400'}`} />
            <span>全部开启推荐</span>
          </button>
        </div>

        <div
          className={`rounded-xs border p-3 space-y-2.5 ${
            isLight ? 'border-cyan-300 bg-cyan-50/70' : 'border-cyan-500/35 bg-[#071120]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className={`text-xs font-semibold block ${isLight ? 'text-cyan-950' : 'text-cyan-100'}`}>
                UI 缩放模式（与浏览器 UI 缩放同步）
              </span>
              <span className={`text-[11px] font-mono-tabular block mt-0.5 ${isLight ? 'text-cyan-800' : 'text-cyan-300/90'}`}>
                浏览器 {browserZoomPct}% · 当前 {displayZoomPct}%
                {manualZoomPct !== 100 ? ` · 偏移 ${manualZoomPct}%` : ''}
              </span>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {(
                [
                  { id: 'smooth', label: '平滑同步' },
                  { id: 'native', label: '原生缩放' },
                  { id: 'locked', label: '锁定缩放' },
                ] as ReadonlyArray<{ id: UiZoomMode; label: string }>
              ).map((m) => {
                const active = zoomMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    data-testid={`title-browser-zoom-mode-${m.id}`}
                    onClick={() =>
                      onPatchBrowserAdapt(
                        m.id === 'smooth'
                          ? { smoothUiZoom: true, disableBrowserZoom: false }
                          : m.id === 'locked'
                            ? { smoothUiZoom: false, disableBrowserZoom: true }
                            : { smoothUiZoom: false, disableBrowserZoom: false },
                      )
                    }
                    className={`h-7 px-2.5 rounded-xs border text-[11px] cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? isLight
                          ? 'border-cyan-700 bg-cyan-600 text-white font-semibold'
                          : 'border-cyan-300 bg-cyan-500/30 text-cyan-50 font-semibold'
                        : isLight
                          ? 'border-slate-300 bg-white text-slate-800 hover:border-cyan-500'
                          : 'border-slate-700 bg-[#070b14] text-slate-300 hover:border-cyan-500/60'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
          {zoomMode !== 'locked' && onSetManualUiZoomScale && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="title-browser-zoom-out"
                onClick={() => onSetManualUiZoomScale(Math.max(0.5, manualUiZoomScale - 0.1))}
                className={`h-6 w-7 rounded-xs border text-xs font-mono-tabular cursor-pointer shrink-0 ${
                  isLight
                    ? 'border-slate-300 bg-white text-slate-900 hover:border-cyan-600'
                    : 'border-slate-700 bg-[#0b111e] text-slate-200 hover:border-cyan-400'
                }`}
              >
                -
              </button>
              <input
                type="range"
                data-testid="title-browser-zoom-slider"
                min={50}
                max={200}
                step={5}
                value={manualZoomPct}
                onChange={(e) => onSetManualUiZoomScale(Number(e.target.value) / 100)}
                className="studio-slider flex-1"
                aria-label="UI 缩放比例"
              />
              <button
                type="button"
                data-testid="title-browser-zoom-in"
                onClick={() => onSetManualUiZoomScale(Math.min(2, manualUiZoomScale + 0.1))}
                className={`h-6 w-7 rounded-xs border text-xs font-mono-tabular cursor-pointer shrink-0 ${
                  isLight
                    ? 'border-slate-300 bg-white text-slate-900 hover:border-cyan-600'
                    : 'border-slate-700 bg-[#0b111e] text-slate-200 hover:border-cyan-400'
                }`}
              >
                +
              </button>
              <button
                type="button"
                data-testid="title-browser-zoom-reset"
                onClick={() => onResetUiZoom?.()}
                className={`h-6 px-2 rounded-xs border text-[10.5px] font-mono-tabular cursor-pointer shrink-0 whitespace-nowrap ${
                  isLight
                    ? 'border-slate-300 bg-white text-slate-800 hover:border-cyan-600'
                    : 'border-slate-700 bg-[#0b111e] text-slate-200 hover:border-cyan-400'
                }`}
              >
                同步重置
              </button>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ADAPT_ITEMS.map((item) => {
            const checked =
              item.key === 'disableBrowserZoom'
                ? zoomMode === 'locked'
                : adaptCfg[item.key];
            return (
              <label
                key={item.key}
                className={`rounded-xs border p-3 flex items-start justify-between gap-3 cursor-pointer transition-colors ${
                  checked
                    ? isLight
                      ? 'border-cyan-600/70 bg-cyan-50/90'
                      : 'border-cyan-500/45 bg-[#0f192d]'
                    : isLight
                      ? 'border-slate-300 bg-slate-50 hover:border-slate-400'
                      : 'border-slate-800 bg-[#070b14] hover:border-slate-700'
                }`}
              >
                <div className="min-w-0">
                  <span className={`text-xs font-semibold block ${isLight ? 'text-slate-950' : 'text-slate-100'}`}>
                    {item.title}
                  </span>
                  <span className={`text-[11px] leading-relaxed block mt-1 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    {item.desc}
                  </span>
                </div>
                <input
                  type="checkbox"
                  data-testid={`title-browser-${item.key}`}
                  checked={checked}
                  onChange={(e) => {
                    const nextChecked = e.target.checked;
                    if (item.key === 'smoothUiZoom') {
                      onPatchBrowserAdapt(
                        nextChecked
                          ? { smoothUiZoom: true, disableBrowserZoom: false }
                          : { smoothUiZoom: false },
                      );
                    } else if (item.key === 'disableBrowserZoom') {
                      onPatchBrowserAdapt(
                        nextChecked
                          ? { disableBrowserZoom: true, smoothUiZoom: false }
                          : { disableBrowserZoom: false },
                      );
                    } else {
                      onPatchBrowserAdapt({ [item.key]: nextChecked });
                    }
                  }}
                  className="accent-cyan-500 cursor-pointer shrink-0 mt-0.5 w-4 h-4"
                />
              </label>
            );
          })}
        </div>
        <div
          data-scrub-section="04·触发阈值"
          className={`rounded-xs border p-3 space-y-3 ${
            isLight ? 'border-slate-300 bg-slate-50' : 'border-slate-800 bg-[#070b14]'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${
              isLight ? 'border-slate-200' : 'border-slate-800/80'
            }`}
          >
            <div className="flex items-center gap-2">
              <span
                data-jump-left-anchor="true"
                className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
              >
                04
              </span>
              <div>
                <span className={`text-xs font-semibold block ${isLight ? 'text-cyan-800' : 'text-cyan-200'}`}>
                  右键与长按分级触发阈值
                </span>
              <span className={`text-[11px] block mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                相机 / 运动 / 物理场 / 工具等多功能按钮保持秒开；普通按钮与空白界面拉长阈值防止误触
              </span>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {(
                [
                  {
                    label: '灵敏',
                    patch: {
                      specialButtonTriggerMs: 240,
                      generalContextTriggerMs: 650,
                      generalRightClickHoldMs: 180,
                      swipeGuardDistancePx: 12,
                    },
                  },
                  {
                    label: '推荐默认',
                    patch: {
                      specialButtonTriggerMs: DEFAULT_BROWSER_ADAPT_CONFIG.specialButtonTriggerMs,
                      generalContextTriggerMs: DEFAULT_BROWSER_ADAPT_CONFIG.generalContextTriggerMs,
                      generalRightClickHoldMs: DEFAULT_BROWSER_ADAPT_CONFIG.generalRightClickHoldMs,
                      swipeGuardDistancePx: DEFAULT_BROWSER_ADAPT_CONFIG.swipeGuardDistancePx,
                    },
                  },
                  {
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
                  key={preset.label}
                  type="button"
                  onClick={() => onPatchBrowserAdapt(preset.patch)}
                  className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer whitespace-nowrap ${
                    isLight
                      ? 'border-slate-300 bg-white hover:border-cyan-600 text-slate-900'
                      : 'border-slate-700 bg-[#0b111e] hover:border-cyan-400 text-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={isLight ? 'text-slate-800' : 'text-slate-300'}>滑动拦截判定距离</span>
                <span className={`font-mono-tabular ${isLight ? 'text-amber-700 font-semibold' : 'text-amber-300'}`}>
                  {adaptCfg.swipeGuardDistancePx} px
                </span>
              </div>
              <NumericCadInput
                value={adaptCfg.swipeGuardDistancePx}
                minValid={2}
                maxValid={64}
                integer
                unit="px"
                ariaLabel="滑动拦截判定距离"
                testId="title-browser-swipeGuardDistancePx"
                sliderMin={4}
                sliderMax={32}
                sliderStep={1}
                accentColor="#f59e0b"
                theme={isLight ? 'light' : 'dark'}
                onChangeValue={(v) => onPatchBrowserAdapt({ swipeGuardDistancePx: v })}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={isLight ? 'text-slate-800' : 'text-slate-300'}>特殊多功能按钮长按阈值</span>
                <span className={`font-mono-tabular ${isLight ? 'text-cyan-800 font-semibold' : 'text-cyan-300'}`}>
                  {adaptCfg.specialButtonTriggerMs} ms
                </span>
              </div>
              <NumericCadInput
                value={adaptCfg.specialButtonTriggerMs}
                minValid={80}
                maxValid={1500}
                integer
                unit="ms"
                ariaLabel="特殊多功能按钮长按阈值"
                testId="title-browser-specialButtonTriggerMs"
                sliderMin={120}
                sliderMax={800}
                sliderStep={20}
                accentColor="#22d3ee"
                theme={isLight ? 'light' : 'dark'}
                onChangeValue={(v) => onPatchBrowserAdapt({ specialButtonTriggerMs: v })}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={isLight ? 'text-slate-800' : 'text-slate-300'}>普通按钮 / 空白区长按阈值</span>
                <span className={`font-mono-tabular ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-300'}`}>
                  {adaptCfg.generalContextTriggerMs} ms
                </span>
              </div>
              <NumericCadInput
                value={adaptCfg.generalContextTriggerMs}
                minValid={200}
                maxValid={4000}
                integer
                unit="ms"
                ariaLabel="普通按钮或空白区长按阈值"
                testId="title-browser-generalContextTriggerMs"
                sliderMin={400}
                sliderMax={2400}
                sliderStep={50}
                accentColor="#34d399"
                theme={isLight ? 'light' : 'dark'}
                onChangeValue={(v) => onPatchBrowserAdapt({ generalContextTriggerMs: v })}
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className={isLight ? 'text-slate-800' : 'text-slate-300'}>普通按钮 / 空白区右键按住阈值</span>
                <span className={`font-mono-tabular ${isLight ? 'text-sky-700 font-semibold' : 'text-sky-300'}`}>
                  {adaptCfg.generalRightClickHoldMs} ms
                </span>
              </div>
              <NumericCadInput
                value={adaptCfg.generalRightClickHoldMs}
                minValid={0}
                maxValid={2000}
                integer
                unit="ms"
                ariaLabel="普通按钮或空白区右键按住阈值"
                testId="title-browser-generalRightClickHoldMs"
                sliderMin={0}
                sliderMax={1200}
                sliderStep={20}
                accentColor="#38bdf8"
                theme={isLight ? 'light' : 'dark'}
                onChangeValue={(v) => onPatchBrowserAdapt({ generalRightClickHoldMs: v })}
              />
            </div>
          </div>
        </div>

        {(() => {
          const layerCount = normalizeRadialLayerCount(adaptCfg.radialLayerCount);
          const slotCounts = normalizeRadialLayerSlotCounts(adaptCfg.radialLayerSlotCounts);
          const totalCap = slotCounts.slice(0, layerCount).reduce((sum, n) => sum + n, 0);
          const updateLayerSlot = (layerIdx: number, nextVal: number) => {
            const clamped = Math.max(
              MIN_RADIAL_SLOTS_PER_LAYER,
              Math.min(MAX_RADIAL_SLOTS_PER_LAYER, Math.round(nextVal)),
            );
            const nextTuple: [number, number, number, number] = [...slotCounts];
            nextTuple[layerIdx] = clamped;
            onPatchBrowserAdapt({ radialLayerSlotCounts: nextTuple });
          };
          return (
            <div
              data-scrub-section="05·多层环形"
              data-testid="title-browser-radial-config"
              className={`rounded-xs border p-3 space-y-3 ${
                isLight ? 'border-slate-300 bg-slate-50' : 'border-slate-800 bg-[#070b14]'
              }`}
            >
              <div
                className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${
                  isLight ? 'border-slate-200' : 'border-slate-800/80'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    data-jump-left-anchor="true"
                    className="font-mono-tabular text-xs font-bold px-1.5 py-0.5 rounded-xs border border-cyan-400/60 bg-cyan-950/80 text-cyan-200 shadow-xs shrink-0"
                  >
                    05
                  </span>
                  <div>
                    <span className={`text-xs font-semibold block ${isLight ? 'text-cyan-800' : 'text-cyan-200'}`}>
                      多层全功能环形菜单层数与小按钮密度
                    </span>
                    <span className={`text-[11px] block mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                      自定义 1~4 层同心圆环与每层 4~24 个小按钮，备份全部工具、面板、视角与系统设置
                    </span>
                  </div>
                </div>
                <span className={`font-mono-tabular text-xs font-semibold ${isLight ? 'text-cyan-800' : 'text-cyan-300'}`}>
                  {layerCount} 层 · 每页 {totalCap} 格
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="title-radial-mode-concentric"
                  onClick={() => onPatchBrowserAdapt({ radialMenuMode: 'concentric_rings' })}
                  className={`p-2 rounded-xs border text-left cursor-pointer transition-colors ${
                    adaptCfg.radialMenuMode !== 'fisheye_cluster'
                      ? isLight
                        ? 'border-sky-600 bg-sky-50 text-sky-950'
                        : 'border-sky-400 bg-sky-950/60 text-sky-100'
                      : isLight
                        ? 'border-slate-300 bg-white text-slate-800 hover:border-sky-500'
                        : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-sky-400'
                  }`}
                >
                  <div className="text-xs font-semibold">模式 1 · 同心扇环分层</div>
                  <div className={`text-[10.5px] mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    经典多环扇区分层布局，松手立即执行当前指向扇区
                  </div>
                </button>
                <button
                  type="button"
                  data-testid="title-radial-mode-fisheye"
                  onClick={() => onPatchBrowserAdapt({ radialMenuMode: 'fisheye_cluster' })}
                  className={`p-2 rounded-xs border text-left cursor-pointer transition-colors ${
                    adaptCfg.radialMenuMode === 'fisheye_cluster'
                      ? isLight
                        ? 'border-cyan-600 bg-cyan-50 text-cyan-950'
                        : 'border-cyan-400 bg-cyan-950/65 text-cyan-100'
                      : isLight
                        ? 'border-slate-300 bg-white text-slate-800 hover:border-cyan-500'
                        : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-cyan-400'
                  }`}
                >
                  <div className="text-xs font-semibold">模式 2 · 六边形蜂窝纯图标（默认）</div>
                  <div className={`text-[10.5px] mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                    无缝六边形蜂窝排列、反色防遮挡与多级提示；旁边独立六边形放大框仅显示鼠标临近一圈按钮，互不重叠
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className={`text-xs ${isLight ? 'text-slate-700' : 'text-slate-300'}`}>蜂窝级数</span>
                  {Array.from({ length: 8 }, (_, i) => i + 1).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      data-testid={`title-radial-layers-${cnt}`}
                      onClick={() => onPatchBrowserAdapt({ radialLayerCount: cnt })}
                      className={`h-7 px-2 rounded-xs border font-mono-tabular text-xs cursor-pointer ${
                        layerCount === cnt
                          ? isLight
                            ? 'border-cyan-600 bg-cyan-600 text-white font-semibold'
                            : 'border-cyan-400 bg-cyan-950/80 text-cyan-100 font-semibold'
                          : isLight
                            ? 'border-slate-300 bg-white text-slate-800 hover:border-cyan-600'
                            : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {cnt}级
                    </button>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-1">
                  {RADIAL_LAYOUT_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onPatchBrowserAdapt({
                          radialLayerCount: preset.layerCount,
                          radialLayerSlotCounts: [...preset.slotCounts],
                        })
                      }
                      className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer whitespace-nowrap ${
                        layerCount === preset.layerCount &&
                        preset.slotCounts.slice(0, layerCount).every((n, i) => slotCounts[i] === n)
                          ? isLight
                            ? 'border-cyan-600 bg-cyan-100 text-cyan-900 font-semibold'
                            : 'border-cyan-400 bg-cyan-950/70 text-cyan-100 font-semibold'
                          : isLight
                            ? 'border-slate-300 bg-white text-slate-800 hover:border-cyan-600'
                            : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-cyan-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      onPatchBrowserAdapt({
                        radialLayerCount: DEFAULT_BROWSER_ADAPT_CONFIG.radialLayerCount,
                        radialLayerSlotCounts: [...DEFAULT_RADIAL_LAYER_SLOT_COUNTS],
                      })
                    }
                    className={`h-6 px-2 rounded-xs border text-[10.5px] cursor-pointer whitespace-nowrap ${
                      isLight
                        ? 'border-slate-300 bg-white text-slate-800 hover:border-amber-600'
                        : 'border-slate-700 bg-[#0b111e] text-slate-300 hover:border-amber-400'
                    }`}
                  >
                    默认3层
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {[0, 1, 2, 3].map((idx) => {
                  const enabled = idx < layerCount;
                  const val = slotCounts[idx];
                  const labels = ['第1层 内环', '第2层 中环', '第3层 外环', '第4层 扩展'];
                  return (
                    <div
                      key={idx}
                      className={`rounded-xs border px-2 py-1.5 flex items-center justify-between gap-1 ${
                        enabled
                          ? isLight
                            ? 'border-slate-300 bg-white text-slate-900'
                            : 'border-slate-700 bg-[#0b111e] text-slate-200'
                          : isLight
                            ? 'border-slate-200 bg-slate-100 text-slate-400 opacity-60'
                            : 'border-slate-800 bg-[#050810] text-slate-600 opacity-55'
                      }`}
                    >
                      <span className="text-[10.5px] truncate">{labels[idx]}</span>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={!enabled || val <= MIN_RADIAL_SLOTS_PER_LAYER}
                          onClick={() => updateLayerSlot(idx, val - 1)}
                          className={`w-5 h-5 rounded-xs border font-mono-tabular text-xs cursor-pointer disabled:opacity-35 ${
                            isLight
                              ? 'border-slate-300 bg-slate-50 text-slate-900 hover:border-cyan-600'
                              : 'border-slate-700 bg-[#070b14] text-slate-200 hover:border-cyan-400'
                          }`}
                        >
                          -
                        </button>
                        <span className={`w-5 text-center font-mono-tabular font-semibold ${isLight ? 'text-cyan-800' : 'text-cyan-300'}`}>
                          {val}
                        </span>
                        <button
                          type="button"
                          disabled={!enabled || val >= MAX_RADIAL_SLOTS_PER_LAYER}
                          onClick={() => updateLayerSlot(idx, val + 1)}
                          className={`w-5 h-5 rounded-xs border font-mono-tabular text-xs cursor-pointer disabled:opacity-35 ${
                            isLight
                              ? 'border-slate-300 bg-slate-50 text-slate-900 hover:border-cyan-600'
                              : 'border-slate-700 bg-[#070b14] text-slate-200 hover:border-cyan-400'
                          }`}
                        >
                          +
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
