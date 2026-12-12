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
} from '../engine/browserAdapt';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { NumericCadInput } from './NumericCadInput';
import { PWAInstallButton } from './PWAInstallButton';

import { TitleAppearanceMode } from '../engine/seedTiles';

interface TitleBrowserAdaptViewProps {
  appearanceMode?: TitleAppearanceMode;
  browserAdaptConfig?: Partial<BrowserAdaptConfig>;
  browserCaps?: BrowserCapabilities;
  fullscreenMode: FullscreenRuntimeMode;
  launchUrl: string;
  onPatchBrowserAdapt: (partial: Partial<BrowserAdaptConfig>) => void;
  onResetBrowserAdapt: () => void;
  onToggleFullscreen?: () => void;
  onOpenShare?: () => void;
}

type BooleanBrowserAdaptKey =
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
    key: 'disableBrowserZoom',
    title: '禁用浏览器强制缩放',
    desc: '屏蔽 Ctrl+滚轮、Ctrl+加减与 Safari 双指页面缩放，保持画布比例稳定',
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
  browserAdaptConfig,
  browserCaps,
  fullscreenMode,
  launchUrl,
  onPatchBrowserAdapt,
  onResetBrowserAdapt,
  onToggleFullscreen,
  onOpenShare,
}) => {
  const [copiedUrl, setCopiedUrl] = useState(false);
  const adaptCfg = resolveBrowserAdaptConfig(browserAdaptConfig);
  const caps = browserCaps ?? detectBrowserCapabilities();
  const appUpdate = useAppUpdate();
  const isLight = appearanceMode === 'light';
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
      className="max-w-5xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-5"
    >
      {/* Left Column: Runtime Diagnostics & Instant Browser Actions */}
      <div className="lg:col-span-5 space-y-4">
        <div className={cardCls}>
          <div
            className={`flex items-center justify-between gap-2 pb-2 border-b ${
              isLight ? 'border-slate-200' : 'border-slate-800/80'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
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

        <div className={cardCls}>
          <h3 className={`font-display text-sm font-semibold ${isLight ? 'text-slate-950' : 'text-white'}`}>
            视口接管与分发工具
          </h3>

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

      {/* Right Column: Precision Browser Guard Toggles */}
      <div
        className={`lg:col-span-7 rounded-sm border p-4 flex flex-col gap-3 ${
          isLight ? 'border-slate-300 bg-white shadow-xs' : 'border-slate-800 bg-[#0b111e]'
        }`}
      >
        <div
          className={`flex items-center justify-between gap-3 pb-2 border-b ${
            isLight ? 'border-slate-200' : 'border-slate-800/80'
          }`}
        >
          <div>
            <h2 className={`font-display text-sm font-semibold ${isLight ? 'text-slate-950' : 'text-white'}`}>
              防误触与浏览器精密防护策略
            </h2>
            <p className={`text-xs mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
              即时作用于当前网页容器并自动持久化保存
            </p>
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {ADAPT_ITEMS.map((item) => {
            const checked = adaptCfg[item.key];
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
                  onChange={(e) => onPatchBrowserAdapt({ [item.key]: e.target.checked })}
                  className="accent-cyan-500 cursor-pointer shrink-0 mt-0.5 w-4 h-4"
                />
              </label>
            );
          })}
        </div>
        <div
          className={`rounded-xs border p-3 space-y-3 ${
            isLight ? 'border-slate-300 bg-slate-50' : 'border-slate-800 bg-[#070b14]'
          }`}
        >
          <div
            className={`flex flex-wrap items-center justify-between gap-2 pb-2 border-b ${
              isLight ? 'border-slate-200' : 'border-slate-800/80'
            }`}
          >
            <div>
              <span className={`text-xs font-semibold block ${isLight ? 'text-cyan-800' : 'text-cyan-200'}`}>
                右键与长按分级触发阈值
              </span>
              <span className={`text-[11px] block mt-0.5 ${isLight ? 'text-slate-600' : 'text-slate-400'}`}>
                相机 / 运动 / 物理场 / 工具等多功能按钮保持秒开；普通按钮与空白界面拉长阈值防止误触
              </span>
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
      </div>
    </div>
  );
};
