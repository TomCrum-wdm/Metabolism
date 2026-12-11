import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Smartphone,
  X,
} from 'lucide-react';
import { copyTextReliable } from '../engine/browserAdapt';
import { useAppUpdate } from '../pwa/useAppUpdate';
import { usePWAInstall } from '../pwa/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  iconOnly?: boolean;
  alwaysVisible?: boolean;
  launchUrl?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  iconOnly = false,
  alwaysVisible = false,
  launchUrl,
}) => {
  const { isInstallable, isInstalled, isIOS, isInIframe, install } =
    usePWAInstall();
  const { swRegistered, offlineReady, current } = useAppUpdate();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  if (isInstalled && !alwaysVisible) {
    return null;
  }

  const handleAction = () => {
    if (!isInstalled && isInstallable) {
      void install();
      return;
    }
    setShowGuideModal(true);
  };

  const targetStandaloneUrl =
    launchUrl || (typeof window !== 'undefined' ? window.location.href : '/');

  const showTextLabel = alwaysVisible || !iconOnly;
  const labelText = isInstalled
    ? '已安装 PWA'
    : isInstallable
      ? '安装 PWA'
      : isIOS
        ? '添加到主屏幕'
        : '安装 PWA';

  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        data-testid={
          isInstalled
            ? 'pwa-installed-badge-btn'
            : isInstallable
              ? 'pwa-install-btn'
              : isIOS
                ? 'pwa-ios-install-btn'
                : 'pwa-guide-install-btn'
        }
        onClick={(e) => {
          e.currentTarget.blur();
          handleAction();
        }}
        title={
          isInstalled
            ? `Metabolism v${current.version} 已作为独立 PWA 运行 · 点击查看离线引擎状态`
            : isInstallable
              ? '一键安装 Metabolism 为离线桌面/移动 PWA 应用'
              : isIOS
                ? '查看 iOS Safari 添加到主屏幕指引'
                : '查看 Metabolism PWA 离线安装与独立窗口运行指引'
        }
        aria-label={labelText}
        className={`rounded-xs border font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 whitespace-nowrap shrink-0 ${
          iconOnly && !alwaysVisible
            ? 'h-7 w-7 px-0 text-[11px]'
            : compact
              ? 'h-7 px-2 text-[11px]'
              : 'h-8 px-3 text-xs gap-1.5'
        } ${
          isInstalled
            ? 'border-emerald-400/80 bg-emerald-950/75 hover:bg-emerald-900/80 text-emerald-200'
            : isInstallable
              ? 'border-teal-400/80 bg-teal-950/75 hover:bg-teal-900/80 text-teal-100'
              : 'border-emerald-500/55 hover:border-emerald-300 bg-[#0c1d1b] text-emerald-100'
        }`}
      >
        {isInstalled ? (
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
        ) : isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
        )}
        {showTextLabel && <span>{labelText}</span>}
      </button>

      {showGuideModal && (
        <div
          data-testid="pwa-install-guide-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 pointer-events-auto"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-md rounded-sm border border-slate-700 bg-[#0b101d] p-4 text-slate-200 shadow-2xl space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <div className="flex items-center gap-2">
                <Download className="w-4 h-4 text-emerald-400 shrink-0" />
                <h3 className="font-display text-sm font-semibold text-white">
                  {isInstalled
                    ? 'Metabolism 离线 PWA 状态'
                    : '安装 Metabolism 离线 PWA 应用'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="关闭安装向导"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono-tabular border border-slate-800 rounded-xs bg-[#070b14] p-2.5">
              <div>
                <span className="text-slate-400 block text-[10px]">当前版本</span>
                <span className="text-cyan-300 font-semibold">v{current.version}</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">离线引擎状态</span>
                <span className="text-emerald-300 inline-flex items-center gap-1">
                  <CheckCircle2 className="w-3 h-3 shrink-0" />
                  {isInstalled
                    ? '已安装独立应用'
                    : offlineReady || swRegistered
                      ? 'Service Worker 就绪'
                      : 'Manifest 已注册'}
                </span>
              </div>
            </div>

            {isInIframe && (
              <div className="rounded-xs border border-amber-500/50 bg-amber-950/35 p-2.5 text-xs text-amber-100 space-y-2">
                <p className="leading-relaxed">
                  当前页面运行在嵌入式预览框架中，浏览器安全策略会拦截原生安装弹窗。请先在独立新标签页打开后再点击「安装 PWA」或浏览器地址栏右侧安装图标：
                </p>
                <a
                  href={targetStandaloneUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xs border border-amber-400/70 bg-amber-900/50 hover:bg-amber-800/60 text-amber-100 font-medium cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                  <span>在新标签页打开完整应用以安装</span>
                </a>
              </div>
            )}

            {isIOS ? (
              <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <p className="font-semibold text-white">iPhone / iPad Safari 安装步骤：</p>
                <p>1. 点击 Safari 底部或顶部工具栏中的 <strong>分享</strong> 图标。</p>
                <p>2. 向下滑动并点击 <strong>添加到主屏幕</strong>，即可离线全屏运行。</p>
              </div>
            ) : (
              <div className="text-xs text-slate-300 leading-relaxed space-y-1.5">
                <p className="font-semibold text-white">桌面与 Android 浏览器安装方式：</p>
                <p>1. <strong>Chrome / Edge 桌面端</strong>：点击浏览器地址栏最右侧的「安装 Metabolism」电脑图标，或打开右上角菜单 →「保存并分享 / 应用 → 安装应用」。</p>
                <p>2. <strong>Android Chrome / Edge</strong>：点击右上角菜单 →「安装应用 / 添加到主屏幕」。</p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-800">
              <button
                type="button"
                data-testid="pwa-copy-link-btn"
                onClick={() => {
                  void copyTextReliable(targetStandaloneUrl).then((ok) => {
                    if (ok) {
                      setCopiedLink(true);
                      window.setTimeout(() => setCopiedLink(false), 1800);
                    }
                  });
                }}
                className={`h-8 px-3 rounded-xs border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                  copiedLink
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                    : 'border-cyan-500/60 bg-cyan-950/45 hover:bg-cyan-900/65 text-cyan-100'
                }`}
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? '已复制应用链接' : '复制安装链接'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="h-8 px-4 rounded-xs border border-slate-700 bg-slate-900 hover:border-sky-400 text-xs font-medium text-slate-100 cursor-pointer"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
