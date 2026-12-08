import React, { useEffect, useRef } from 'react';
import {
  Aperture,
  Camera,
  Compass,
  Crosshair,
  Eye,
  LayoutGrid,
  Maximize2,
  Minimize2,
  MousePointerClick,
  Pause,
  Play,
  Redo2,
  RotateCcw,
  Share2,
  SlidersHorizontal,
  Target,
  Thermometer,
  Undo2,
  X,
} from 'lucide-react';
import { FullscreenRuntimeMode } from '../engine/browserAdapt';
import { RadialMenuGroup } from '../engine/radialMenu';
import { SandboxTelemetry } from '../engine/webgpuScene';

interface CustomContextMenuProps {
  position: { x: number; y: number; onCanvas: boolean } | null;
  telemetry: SandboxTelemetry;
  simPaused: boolean;
  fullscreenMode: FullscreenRuntimeMode;
  iconOnlyMode: boolean;
  fluidRadialDrag: boolean;
  onFocusHere: () => void;
  onLevelHorizon: () => void;
  onNextCameraMode: () => void;
  onTogglePointerLock: () => void;
  onOpenRadialMenu: (group: RadialMenuGroup, x: number, y: number) => void;
  onToggleUiLayout: () => void;
  onShowNativeBrowserMenu: (x: number, y: number) => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleSimPause: () => void;
  onQuickScreenshot: () => void;
  onOpenSmartShare: () => void;
  onToggleFullscreen: () => void;
  onToggleIconOnly: () => void;
  onToggleFluidRadialDrag: () => void;
  onOpenBrowserSettings: () => void;
  onClose: () => void;
}

export const CustomContextMenu: React.FC<CustomContextMenuProps> = ({
  position,
  telemetry,
  simPaused,
  fullscreenMode,
  iconOnlyMode,
  fluidRadialDrag,
  onFocusHere,
  onLevelHorizon,
  onNextCameraMode,
  onTogglePointerLock,
  onOpenRadialMenu,
  onToggleUiLayout,
  onShowNativeBrowserMenu,
  onUndo,
  onRedo,
  onToggleSimPause,
  onQuickScreenshot,
  onOpenSmartShare,
  onToggleFullscreen,
  onToggleIconOnly,
  onToggleFluidRadialDrag,
  onOpenBrowserSettings,
  onClose,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!position) return;
    const handleOutside = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    window.addEventListener('pointerdown', handleOutside, { capture: true });
    return () => window.removeEventListener('pointerdown', handleOutside, true);
  }, [onClose, position]);

  if (!position) return null;

  const isFullscreen = fullscreenMode !== 'off';

  const runAndClose = (fn: () => void) => {
    fn();
    onClose();
  };

  return (
    <>
      <div
        data-testid="context-menu-backdrop"
        data-ui-viewport-shield="true"
        onContextMenu={(e) => e.preventDefault()}
        onPointerDown={(e) => {
          e.preventDefault();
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
        className="fixed inset-0 z-[49] bg-transparent touch-none pointer-events-auto select-none"
      />
      <div
        ref={menuRef}
        data-testid="custom-context-menu"
        data-ui-viewport-shield="true"
        style={{ left: `${position.x}px`, top: `${position.y}px` }}
        onContextMenu={(e) => {
          if (
            e.target instanceof Element &&
            e.target.closest('[data-native-context-target="true"]')
          ) {
            return;
          }
          e.preventDefault();
        }}
        onPointerDown={(e) => e.stopPropagation()}
        onPointerMove={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onWheel={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className="fixed z-50 w-[272px] rounded-sm border border-cyan-500/45 bg-[#080d18]/96 backdrop-blur-md shadow-2xl text-slate-200 overflow-hidden select-none"
      >
      <div className="px-2.5 py-1.5 border-b border-slate-800 bg-[#0d1424] flex items-center justify-between gap-2">
        <span className="font-display text-[11px] font-semibold text-white truncate">
          {position.onCanvas ? '三维视口精密菜单' : '界面控件多功能菜单'}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭右键菜单"
          className="w-5 h-5 rounded-xs border border-slate-700/80 bg-[#080c15] text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0"
        >
          <X className="w-3 h-3" />
        </button>
      </div>

      <div className="p-2 space-y-2 text-[11px]">
        {/* Context-Aware Primary Actions: Viewport Raycast Actions ONLY on Canvas */}
        {position.onCanvas ? (
          <div data-testid="ctx-canvas-actions" className="grid grid-cols-2 gap-1">
            <button
              type="button"
              data-testid="ctx-focus-here-btn"
              onClick={() => runAndClose(onFocusHere)}
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Target className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">聚焦此处 [F]</span>
            </button>

            <button
              type="button"
              onClick={() => runAndClose(onLevelHorizon)}
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-emerald-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="truncate">平视归正 [\]</span>
            </button>

            <button
              type="button"
              onClick={() => runAndClose(onNextCameraMode)}
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-cyan-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">切换视角 [Tab]</span>
            </button>

            <button
              type="button"
              onClick={() => runAndClose(onTogglePointerLock)}
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-amber-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="truncate">{telemetry.pointerLocked ? '解锁准星' : '锁定准星视角'}</span>
            </button>
          </div>
        ) : (
          <div data-testid="ctx-ui-actions" className="grid grid-cols-2 gap-1">
            <button
              type="button"
              data-testid="ctx-open-radial-hub-btn"
              onClick={() =>
                runAndClose(() => onOpenRadialMenu('ui_hub', position.x + 120, position.y + 80))
              }
              className="h-8 px-2 rounded-xs border border-cyan-500/60 bg-cyan-950/50 hover:bg-cyan-900/65 text-cyan-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span className="truncate">展开功能圆盘</span>
            </button>

            <button
              type="button"
              data-testid="ctx-open-camera-radial-btn"
              onClick={() =>
                runAndClose(() => onOpenRadialMenu('camera', position.x + 120, position.y + 80))
              }
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="truncate">相机模式圆环</span>
            </button>

            <button
              type="button"
              onClick={() => runAndClose(onToggleUiLayout)}
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-cyan-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <LayoutGrid className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="truncate">切换视图 [F4]</span>
            </button>

            <button
              type="button"
              data-testid="ctx-open-overlay-radial-btn"
              onClick={() =>
                runAndClose(() => onOpenRadialMenu('overlay', position.x + 120, position.y + 80))
              }
              className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-orange-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Thermometer className="w-3.5 h-3.5 text-orange-400 shrink-0" />
              <span className="truncate">物理着色圆环</span>
            </button>
          </div>
        )}

        {/* Editing & Simulation */}
        <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/80">
          <button
            type="button"
            disabled={!telemetry.canUndo}
            onClick={() => runAndClose(onUndo)}
            className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 disabled:opacity-40 text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Undo2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">撤销操作</span>
          </button>

          <button
            type="button"
            disabled={!telemetry.canRedo}
            onClick={() => runAndClose(onRedo)}
            className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-emerald-400/75 disabled:opacity-40 text-slate-100 flex items-center gap-1.5 cursor-pointer disabled:cursor-not-allowed whitespace-nowrap"
          >
            <Redo2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">重做操作</span>
          </button>

          <button
            type="button"
            onClick={() => runAndClose(onToggleSimPause)}
            className={`h-8 px-2 rounded-xs border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              simPaused
                ? 'border-amber-400/80 bg-amber-950/60 text-amber-100'
                : 'border-slate-800 bg-[#0d1424] hover:border-amber-400/75 text-slate-100'
            }`}
          >
            {simPaused ? (
              <Play className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            )}
            <span className="truncate">{simPaused ? '恢复物理模拟' : '冻结物理模拟'}</span>
          </button>

          <button
            type="button"
            onClick={() => runAndClose(onQuickScreenshot)}
            className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 text-slate-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Aperture className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate">纯净截屏 [F10]</span>
          </button>
        </div>

        {/* Browser Precision, Share & Fullscreen */}
        <div className="grid grid-cols-2 gap-1 pt-1 border-t border-slate-800/80">
          <button
            type="button"
            data-testid="ctx-menu-share-btn"
            onClick={() => runAndClose(onOpenSmartShare)}
            className="h-8 px-2 rounded-xs border border-cyan-500/55 bg-cyan-950/45 hover:bg-cyan-900/65 text-cyan-100 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Share2 className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">智能分享/复制</span>
          </button>

          <button
            type="button"
            data-testid="ctx-menu-fullscreen-btn"
            onClick={() => runAndClose(onToggleFullscreen)}
            className={`h-8 px-2 rounded-xs border flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              isFullscreen
                ? 'border-emerald-400 bg-emerald-950/65 text-emerald-100'
                : 'border-slate-800 bg-[#0d1424] hover:border-emerald-400/75 text-slate-100'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            )}
            <span className="truncate">{isFullscreen ? '退出全屏' : '强制全屏'}</span>
          </button>

          <button
            type="button"
            onClick={() => runAndClose(onToggleIconOnly)}
            className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-cyan-400/75 text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="truncate">{iconOnlyMode ? '显示文字标签' : '仅图标模式'}</span>
          </button>

          <button
            type="button"
            data-testid="ctx-menu-browser-settings-btn"
            onClick={() => runAndClose(onOpenBrowserSettings)}
            className="h-8 px-2 rounded-xs border border-slate-800 bg-[#0d1424] hover:border-sky-400/75 text-slate-200 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <SlidersHorizontal className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate">浏览器适配设置</span>
          </button>

          <button
            type="button"
            data-testid="ctx-menu-fluid-radial-btn"
            onClick={() => runAndClose(onToggleFluidRadialDrag)}
            title="开启后，按住任意UI按钮直接往外拉动即可滑出圆盘，松手直达对应功能"
            className={`col-span-2 h-8 px-2 rounded-xs border flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
              fluidRadialDrag
                ? 'border-cyan-500/70 bg-cyan-950/50 text-cyan-100 hover:bg-cyan-900/65'
                : 'border-slate-800 bg-[#0d1424] hover:border-cyan-400/75 text-slate-300'
            }`}
          >
            <Compass className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
            <span className="truncate">
              {fluidRadialDrag ? '流畅拖出圆环: 已开启' : '流畅拖出圆环: 已关闭'}
            </span>
          </button>

          <button
            type="button"
            data-testid="ctx-menu-native-once-btn"
            data-native-context-target="true"
            onClick={() => runAndClose(() => onShowNativeBrowserMenu(position.x, position.y))}
            title="点击立即展开浏览器原生功能菜单，或直接在此右键呼出系统原生菜单"
            className="col-span-2 h-8 px-2 rounded-xs border border-amber-500/55 bg-amber-950/40 hover:bg-amber-900/60 text-amber-100 flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <MousePointerClick className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">显示浏览器原生菜单</span>
          </button>
        </div>
      </div>
      </div>
    </>
  );
};
