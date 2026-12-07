import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Globe2,
  Link2,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import {
  buildSmartSharePayload,
  BrowserCapabilities,
  copyTextReliable,
  triggerSmartNativeShare,
} from '../engine/browserAdapt';
import { PlanetSeedConfig } from '../engine/voxelPlanet';

interface SmartShareModalProps {
  open: boolean;
  seedConfig: PlanetSeedConfig;
  waterParticles?: number;
  capabilities: BrowserCapabilities;
  onPrepareNewTab?: () => void;
  onNotify?: (msg: string) => void;
  onClose: () => void;
}

export const SmartShareModal: React.FC<SmartShareModalProps> = ({
  open,
  seedConfig,
  waterParticles,
  capabilities,
  onPrepareNewTab,
  onNotify,
  onClose,
}) => {
  const [copiedKey, setCopiedKey] = useState<'direct' | 'home' | 'bundle' | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  const payload = useMemo(
    () =>
      buildSmartSharePayload(seedConfig, {
        waterParticles,
      }),
    [seedConfig, waterParticles],
  );

  useEffect(() => {
    if (!open) {
      setCopiedKey(null);
      setShareStatus(null);
    }
  }, [open]);

  if (!open) return null;

  const handleCopy = async (key: 'direct' | 'home' | 'bundle', text: string, label: string) => {
    const ok = await copyTextReliable(text);
    if (ok) {
      setCopiedKey(key);
      setShareStatus(`已复制${label}到剪贴板`);
      onNotify?.(`已复制${label}`);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } else {
      setShareStatus('当前环境限制自动写入剪贴板，请长按上方输入框手动全选复制');
    }
  };

  const handleNativeShare = async () => {
    onPrepareNewTab?.();
    const res = await triggerSmartNativeShare(payload);
    if (res === 'shared') {
      setShareStatus('已通过系统分享面板发送');
      onNotify?.('系统分享成功');
      return;
    }
    if (res === 'cancelled') {
      setShareStatus('已取消系统分享');
      return;
    }
    const ok = await copyTextReliable(payload.copyBundleText);
    setShareStatus(
      ok
        ? '当前浏览器未开放系统分享弹窗，已自动为您复制完整分享链接与简介'
        : '系统分享不可用，请点击右侧按钮或手动全选下方链接复制',
    );
  };

  return (
    <div
      data-testid="smart-share-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 sm:p-4 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="smart-share-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-sm border border-slate-700/90 bg-[#090e1a] text-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-4 py-3 border-b border-slate-800 bg-[#0d1424] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Share2 className="w-4 h-4 text-cyan-400 shrink-0" />
            <div className="min-w-0">
              <h2 id="smart-share-title" className="font-display text-sm font-semibold text-white truncate">
                智能分享与 PWA 链接中心
              </h2>
              <p className="text-[10.5px] font-mono-tabular text-slate-400 truncate">
                {capabilities.isStandalonePwa
                  ? 'PWA 独立窗口模式 · 内置直达链接复制'
                  : capabilities.isInIframe
                    ? '嵌入式视图 · 可一键复制或独立打开'
                    : '浏览器视图 · 支持种子直达链接与系统分享'}
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="smart-share-close-btn"
            onClick={onClose}
            aria-label="关闭分享窗口"
            className="w-7 h-7 rounded-xs border border-slate-700 bg-[#080c15] hover:border-slate-500 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 space-y-3 text-xs">
          {/* Planet snapshot summary grid */}
          <div className="grid grid-cols-3 gap-2 rounded-xs border border-slate-800 bg-[#070b14] p-2.5 font-mono-tabular text-[10.5px]">
            <div>
              <span className="text-slate-400 block text-[9.5px]">当前星球种子</span>
              <span className="text-cyan-300 font-semibold">#{seedConfig.seed}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[9.5px]">行星半径 R₀</span>
              <span className="text-white font-semibold">{seedConfig.radius} m</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[9.5px]">运行容器</span>
              <span className="text-emerald-300 font-semibold inline-flex items-center gap-1">
                <Smartphone className="w-3 h-3 shrink-0" />
                {capabilities.isStandalonePwa ? 'PWA窗口' : capabilities.isMobileEdge ? 'Edge移动' : 'Web'}
              </span>
            </div>
          </div>

          {/* Direct Seed URL (always selectable via data-allow-select) */}
          <div className="space-y-1">
            <label className="flex items-center justify-between text-[11px] text-slate-300">
              <span className="inline-flex items-center gap-1.5 font-medium">
                <Link2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                当前星球直达链接（对方打开直接载入同款地形与参数）
              </span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                readOnly
                data-allow-select="true"
                data-testid="smart-share-direct-input"
                value={payload.directUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 h-9 px-2.5 rounded-xs border border-slate-700 bg-[#060911] font-mono-tabular text-[11px] text-cyan-200 focus:outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                data-testid="share-copy-direct-btn"
                onClick={() => void handleCopy('direct', payload.directUrl, '星球直达链接')}
                className={`h-9 px-3 rounded-xs border text-[11px] font-medium flex items-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap transition-colors ${
                  copiedKey === 'direct'
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                    : 'border-cyan-500/70 bg-cyan-950/60 hover:bg-cyan-900/75 text-cyan-100'
                }`}
              >
                {copiedKey === 'direct' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'direct' ? '已复制' : '复制链接'}</span>
              </button>
            </div>
          </div>

          {/* App Home URL */}
          <div className="space-y-1">
            <label className="flex items-center justify-between text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Globe2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                应用主页纯净链接（安装 PWA / 桌面入口）
              </span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                readOnly
                data-allow-select="true"
                data-testid="smart-share-home-input"
                value={payload.homeUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 h-8 px-2.5 rounded-xs border border-slate-800 bg-[#060911] font-mono-tabular text-[11px] text-slate-300 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                data-testid="share-copy-home-btn"
                onClick={() => void handleCopy('home', payload.homeUrl, '应用主页链接')}
                className={`h-8 px-2.5 rounded-xs border text-[11px] font-medium flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${
                  copiedKey === 'home'
                    ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                    : 'border-slate-700 bg-[#0d1424] hover:border-emerald-400/70 text-slate-200'
                }`}
              >
                {copiedKey === 'home' ? (
                  <Check className="w-3.5 h-3.5" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{copiedKey === 'home' ? '已复制' : '复制首页'}</span>
              </button>
            </div>
          </div>

          {/* Primary Smart Share Grid Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
            <button
              type="button"
              data-testid="share-native-system-btn"
              onClick={() => void handleNativeShare()}
              className="h-9 px-3 rounded-xs border border-sky-400/80 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Share2 className="w-3.5 h-3.5 shrink-0" />
              <span>{capabilities.webShareSupported ? '调起系统分享' : '智能分享/复制'}</span>
            </button>

            <button
              type="button"
              data-testid="share-copy-bundle-btn"
              onClick={() => void handleCopy('bundle', payload.copyBundleText, '分享文案与链接')}
              className={`h-9 px-3 rounded-xs border text-xs font-medium flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                copiedKey === 'bundle'
                  ? 'border-emerald-400 bg-emerald-950/75 text-emerald-200'
                  : 'border-slate-700 bg-[#0d1424] hover:border-cyan-400 text-slate-100'
              }`}
            >
              {copiedKey === 'bundle' ? (
                <Check className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              )}
              <span>{copiedKey === 'bundle' ? '已复制口令' : '复制完整文案'}</span>
            </button>

            <a
              href={payload.directUrl}
              target="_blank"
              rel="noopener noreferrer"
              onPointerDown={onPrepareNewTab}
              onClick={onPrepareNewTab}
              className="h-9 px-3 rounded-xs border border-slate-700 bg-[#0d1424] hover:border-sky-400 text-slate-200 text-xs font-medium flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span>独立标签页打开</span>
            </a>
          </div>

          {shareStatus && (
            <div
              data-testid="smart-share-status"
              className="rounded-xs border border-emerald-500/40 bg-emerald-950/35 px-2.5 py-1.5 text-[11px] text-emerald-200 font-mono-tabular"
            >
              {shareStatus}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
