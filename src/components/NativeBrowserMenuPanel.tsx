import React, { useEffect, useRef } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Copy,
  ExternalLink,
  Printer,
  RefreshCw,
  Share2,
  X,
} from 'lucide-react';
import { BrowserCapabilities } from '../engine/browserAdapt';

interface NativeBrowserMenuPanelProps {
  position: { x: number; y: number } | null;
  capabilities: BrowserCapabilities;
  onNotify: (msg: string) => void;
  onClose: () => void;
}

export const NativeBrowserMenuPanel: React.FC<NativeBrowserMenuPanelProps> = ({
  position,
  capabilities,
  onNotify,
  onClose,
}) => {
  const panelRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!position) return;
    const handleOutside = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('pointerdown', handleOutside, { capture: true });
    return () => window.removeEventListener('pointerdown', handleOutside, true);
  }, [onClose, position]);

  if (!position) return null;

  const currentUrl = typeof window !== 'undefined' ? window.location.href : '';

  const copyCurrentUrl = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(currentUrl);
        onNotify('已复制当前页面链接');
        return;
      }
    } catch {
      // fallback below
    }
    onNotify('请长按下方页面链接或使用系统分享');
  };

  const triggerOsShare = async () => {
    if (capabilities.webShareSupported && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: document.title || 'TerraSphere Planet Sandbox',
          url: currentUrl,
        });
        onClose();
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
      }
    }
    await copyCurrentUrl();
    onClose();
  };

  return (
    <>
      <div
        data-testid="native-menu-backdrop"
        data-ui-viewport-shield="true"
        onPointerDown={(e) => {
          e.stopPropagation();
          onClose();
        }}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onTouchStart={(e) => e.stopPropagation()}
        onTouchMove={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className="fixed inset-0 z-[49] bg-transparent touch-none pointer-events-auto"
      />
      <div
        ref={panelRef}
        data-testid="native-browser-menu-panel"
        data-ui-viewport-shield="true"
        data-native-context-target="true"
        data-allow-select="true"
        style={{ left: `${position.x}px`, top: `${position.y}px` }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className="fixed z-50 w-[276px] rounded-sm border border-amber-400/65 bg-[#0a0f1d]/97 backdrop-blur-md shadow-2xl text-slate-100 overflow-hidden"
      >
      <div className="px-2.5 py-1.5 border-b border-slate-800 bg-[#11182b] flex items-center justify-between gap-2">
        <span className="font-display text-[11px] font-semibold text-amber-200 truncate">
          浏览器原生菜单
        </span>
        <button
          type="button"
          data-testid="native-browser-menu-close-btn"
          onClick={onClose}
          aria-label="关闭浏览器原生菜单"
          className="w-5 h-5 rounded-xs border border-slate-700 bg-[#080c15] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div className="p-2 space-y-2 text-[11px]">
        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            data-testid="native-menu-back-btn"
            onClick={() => {
              window.history.back();
              onClose();
            }}
            className="h-8 px-1.5 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-slate-500 flex items-center justify-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>后退</span>
          </button>

          <button
            type="button"
            data-testid="native-menu-forward-btn"
            onClick={() => {
              window.history.forward();
              onClose();
            }}
            className="h-8 px-1.5 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-slate-500 flex items-center justify-center gap-1 cursor-pointer"
          >
            <ArrowRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span>前进</span>
          </button>

          <button
            type="button"
            data-testid="native-menu-reload-btn"
            onClick={() => window.location.reload()}
            className="h-8 px-1.5 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 flex items-center justify-center gap-1 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span>刷新</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1">
          <button
            type="button"
            data-testid="native-menu-os-share-btn"
            onClick={() => void triggerOsShare()}
            className="h-8 px-2 rounded-xs border border-cyan-500/55 bg-cyan-950/45 hover:bg-cyan-900/65 text-cyan-100 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Share2 className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="truncate">系统原生分享</span>
          </button>

          <button
            type="button"
            data-testid="native-menu-print-btn"
            onClick={() => {
              onClose();
              window.print();
            }}
            className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-emerald-400/75 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span className="truncate">打印 / 存PDF</span>
          </button>

          <button
            type="button"
            data-testid="native-menu-copy-url-btn"
            onClick={() => {
              void copyCurrentUrl();
              onClose();
            }}
            className="col-span-2 h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Copy className="w-3.5 h-3.5 text-sky-300 shrink-0" />
            <span className="truncate">复制当前应用链接</span>
          </button>
        </div>

        {/* Unblocked Native Link & Selectable Text Target */}
        <a
          href={currentUrl}
          data-testid="native-menu-raw-link"
          data-native-context-target="true"
          data-allow-select="true"
          onClick={(e) => {
            e.preventDefault();
            void copyCurrentUrl();
          }}
          className="block p-2 rounded-xs border border-amber-500/40 bg-[#070b14] text-[10px] text-amber-200/90 hover:border-amber-400 transition-colors"
        >
          <span className="flex items-center justify-between gap-1.5 font-medium text-amber-200 mb-0.5">
            <span>原生菜单直达区（右键/长按无拦截）</span>
            <ExternalLink className="w-3 h-3 shrink-0" />
          </span>
          <span className="block truncate font-mono-tabular text-[9.5px] text-slate-400">
            {currentUrl}
          </span>
        </a>
      </div>
      </div>
    </>
  );
};
