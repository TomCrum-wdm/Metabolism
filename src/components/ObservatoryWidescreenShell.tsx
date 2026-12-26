import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Droplets,
  Film,
  Focus,
  Globe2,
  LayoutGrid,
  Pause,
  Redo2,
  Undo2,
  X,
} from 'lucide-react';
import {
  getLocomotionMeta,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import { PlanetToolDef } from '../engine/toolRegistry';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { RightInspectorTab } from './RightInspectorDock';
import { ToolIcon } from './ToolIcon';

const OBS_INSPECTOR_TABS: ReadonlyArray<{ id: RightInspectorTab; label: string }> = [
  { id: 'observatory', label: '观测' },
  { id: 'gravity', label: '重力' },
  { id: 'atmos', label: '大气' },
  { id: 'metabolism', label: '生态' },
  { id: 'survey', label: '勘测' },
  { id: 'studio', label: '工坊' },
  { id: 'system', label: '系统' },
];

export const ObservatoryCornerReticles: React.FC = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none fixed inset-0 z-[12] hidden md:block"
  >
    <div className="absolute top-12 left-14 w-4 h-4 border-t border-l border-[#c8a96e]/35" />
    <div className="absolute top-12 right-4 w-4 h-4 border-t border-r border-[#c8a96e]/35" />
    <div className="absolute bottom-10 left-14 w-4 h-4 border-b border-l border-[#c8a96e]/35" />
    <div className="absolute bottom-10 right-4 w-4 h-4 border-b border-r border-[#c8a96e]/35" />
  </div>
);

export const ObservatoryTopBar: React.FC<{
  activeTab: RightInspectorTab | null;
  mapsOpen: boolean;
  onSelectTab: (tab: RightInspectorTab) => void;
  onToggleMaps: () => void;
  onPause: () => void;
}> = ({ activeTab, mapsOpen, onSelectTab, onToggleMaps, onPause }) => {
  const navItems: ReadonlyArray<{
    id: string;
    label: string;
    active: boolean;
    onClick: () => void;
  }> = [
    {
      id: 'observatory',
      label: '观测',
      active: activeTab === 'observatory',
      onClick: () => onSelectTab('observatory'),
    },
    {
      id: 'gravity',
      label: '物理',
      active: activeTab === 'gravity',
      onClick: () => onSelectTab('gravity'),
    },
    {
      id: 'metabolism',
      label: '生态',
      active: activeTab === 'metabolism',
      onClick: () => onSelectTab('metabolism'),
    },
    {
      id: 'maps',
      label: '地图',
      active: mapsOpen,
      onClick: onToggleMaps,
    },
    {
      id: 'system',
      label: '设置',
      active: activeTab === 'system',
      onClick: () => onSelectTab('system'),
    },
  ];

  return (
    <header
      data-testid="observatory-top-bar"
      className="obs-theme-dark font-obs-sans shrink-0 h-10 px-4 lg:px-6 flex items-center justify-between gap-8 border-b border-[var(--obs-border)] bg-[var(--obs-bg)] z-[26] relative"
    >
      {/* Zone 1: Single wordmark */}
      <span className="font-obs-serif text-lg font-semibold tracking-[0.04em] text-[var(--obs-text)] whitespace-nowrap shrink-0">
        Metabolism
      </span>

      {/* Zone 2: 5 single-line navigation links */}
      <nav className="hidden sm:flex items-center gap-6 text-xs tracking-[0.05em]">
        {navItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={item.onClick}
            className={`py-2.5 border-b transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              item.active
                ? 'border-[var(--obs-accent)] text-[var(--obs-accent-bright)] font-medium'
                : 'border-transparent text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* Zone 3: Single primary action */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          data-testid="observatory-pause-btn"
          onClick={onPause}
          className="h-7 px-3 border border-[var(--obs-border-accent)] bg-[var(--obs-accent-soft)] hover:bg-[var(--obs-accent)] text-[var(--obs-accent-bright)] hover:text-[var(--obs-accent-ink)] text-xs font-medium tracking-[0.04em] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Pause className="w-3 h-3 shrink-0" />
          <span>暂停</span>
        </button>
      </div>
    </header>
  );
};

export const ObservatoryLeftRail: React.FC<{
  tools: PlanetToolDef[];
  activeTool: PlanetToolDef;
  config: SandboxConfig;
  canUndo: boolean;
  canRedo: boolean;
  onSelectTool: (tool: PlanetToolDef) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearWater: () => void;
  onOpenStudio: () => void;
}> = ({
  tools,
  activeTool,
  config,
  canUndo,
  canRedo,
  onSelectTool,
  onUpdateConfig,
  onUndo,
  onRedo,
  onClearWater,
  onOpenStudio,
}) => {
  const [expanded, setExpanded] = useState(false);

  const visibleTools = useMemo(() => tools.slice(0, 14), [tools]);
  const radiusPct = Math.max(0, Math.min(100, ((config.brushRadius - 0.5) / 7.5) * 100));
  const strengthPct = Math.max(0, Math.min(100, ((config.brushStrength - 0.2) / 3.8) * 100));

  return (
    <aside
      data-testid="observatory-left-rail"
      className={`obs-theme-dark obs-drawer-transition font-obs-sans shrink-0 h-full border-r border-[var(--obs-border)] bg-[var(--obs-surface)] flex flex-col z-[24] ${
        expanded ? 'w-[244px]' : 'w-12'
      }`}
    >
      {/* Rail Header */}
      <div className="h-9 px-2 border-b border-[var(--obs-border-subtle)] flex items-center justify-between gap-2 shrink-0">
        {expanded && (
          <span className="text-[11px] tracking-[0.06em] text-[var(--obs-text-muted)] pl-1 truncate">
            精密工具轨
          </span>
        )}
        <button
          type="button"
          data-testid="observatory-left-toggle"
          onClick={() => setExpanded((v) => !v)}
          className="w-8 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer shrink-0 ml-auto"
          title={expanded ? '收起工具轨' : '展开工具轨'}
          aria-label={expanded ? '收起工具轨' : '展开工具轨'}
        >
          {expanded ? (
            <ChevronLeft className="w-3.5 h-3.5" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5" />
          )}
        </button>
      </div>

      {/* Scrollable Tools */}
      <div className="flex-1 min-h-0 overflow-y-auto py-1.5 flex flex-col gap-0.5 px-1.5">
        {visibleTools.map((tool) => {
          const active = activeTool.id === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => onSelectTool(tool)}
              title={tool.desc || tool.name}
              className={`h-8 flex items-center gap-2.5 transition-colors cursor-pointer shrink-0 border-b ${
                expanded ? 'px-2.5 justify-start' : 'px-0 justify-center'
              } ${
                active
                  ? 'bg-[var(--obs-accent-soft)] border-[var(--obs-accent)] text-[var(--obs-accent-bright)]'
                  : 'bg-transparent border-transparent text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] hover:bg-[var(--obs-surface-elevated)]/70'
              }`}
            >
              <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5 shrink-0" />
              {expanded && (
                <span className="text-xs truncate flex-1 text-left">{tool.name}</span>
              )}
              {expanded && tool.keyHint && (
                <span className="font-obs-mono text-[10px] text-[var(--obs-text-muted)] shrink-0">
                  {tool.keyHint}
                </span>
              )}
            </button>
          );
        })}

        {expanded && (
          <button
            type="button"
            onClick={onOpenStudio}
            className="mt-1 h-8 px-2.5 text-[11px] text-[var(--obs-text-muted)] hover:text-[var(--obs-accent-bright)] border-t border-[var(--obs-border-subtle)] text-left transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            全部工具与工坊…
          </button>
        )}
      </div>

      {/* Brush Vernier Sliders (visible when expanded) */}
      {expanded && (
        <div className="px-3 py-2.5 border-t border-[var(--obs-border-subtle)] space-y-2.5 shrink-0">
          <div className="space-y-0.5">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="text-[var(--obs-text-secondary)]">笔刷半径</span>
              <span className="font-obs-mono text-[var(--obs-text)]">
                {config.brushRadius.toFixed(1)}
                <span className="text-[9px] text-[var(--obs-text-muted)] ml-0.5">m</span>
              </span>
            </div>
            <input
              type="range"
              min={0.5}
              max={8.0}
              step={0.1}
              value={Math.max(0.5, Math.min(8.0, config.brushRadius))}
              onChange={(e) => onUpdateConfig({ brushRadius: parseFloat(e.target.value) })}
              style={{ '--obs-pct': `${radiusPct}%` } as React.CSSProperties}
              className="obs-vernier-slider"
              aria-label="笔刷半径"
            />
          </div>

          <div className="space-y-0.5">
            <div className="flex items-baseline justify-between text-[11px]">
              <span className="text-[var(--obs-text-secondary)]">作用强度</span>
              <span className="font-obs-mono text-[var(--obs-text)]">
                {config.brushStrength.toFixed(2)}
                <span className="text-[9px] text-[var(--obs-text-muted)] ml-0.5">×</span>
              </span>
            </div>
            <input
              type="range"
              min={0.2}
              max={4.0}
              step={0.05}
              value={Math.max(0.2, Math.min(4.0, config.brushStrength))}
              onChange={(e) => onUpdateConfig({ brushStrength: parseFloat(e.target.value) })}
              style={{ '--obs-pct': `${strengthPct}%` } as React.CSSProperties}
              className="obs-vernier-slider"
              aria-label="作用强度"
            />
          </div>
        </div>
      )}

      {/* Rail Bottom Actions */}
      <div
        className={`shrink-0 border-t border-[var(--obs-border-subtle)] p-1.5 flex ${
          expanded ? 'flex-row gap-1.5' : 'flex-col gap-1'
        }`}
      >
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          title="撤销"
          aria-label="撤销"
          className="flex-1 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] disabled:opacity-30 transition-colors cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          title="重做"
          aria-label="重做"
          className="flex-1 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] disabled:opacity-30 transition-colors cursor-pointer"
        >
          <Redo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onClearWater}
          title="清空地表流体"
          aria-label="清空地表流体"
          className="flex-1 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer"
        >
          <Droplets className="w-3.5 h-3.5" />
        </button>
      </div>
    </aside>
  );
};

export const ObservatoryRightDrawer: React.FC<{
  activeTab: RightInspectorTab | null;
  uiLayoutMode: UiLayoutMode;
  onSelectTab: (tab: RightInspectorTab) => void;
  onClose: () => void;
  onChangeUiLayoutMode: (mode: UiLayoutMode) => void;
  children?: React.ReactNode;
}> = ({
  activeTab,
  uiLayoutMode,
  onSelectTab,
  onClose,
  onChangeUiLayoutMode,
  children,
}) => {
  if (!activeTab) return null;

  return (
    <aside
      data-testid="observatory-right-drawer"
      className="obs-theme-dark obs-drawer-transition font-obs-sans absolute top-0 right-0 bottom-0 w-full sm:w-[372px] max-w-[92vw] border-l border-[var(--obs-border-accent)] bg-[var(--obs-surface)] flex flex-col z-[25]"
    >
      {/* Tab Header */}
      <div className="shrink-0 h-10 px-3 border-b border-[var(--obs-border)] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1 overflow-x-auto min-w-0">
          {OBS_INSPECTOR_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onSelectTab(t.id)}
                className={`px-2 py-2 text-[11px] border-b transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[var(--obs-accent)] text-[var(--obs-accent-bright)] font-medium'
                    : 'border-transparent text-[var(--obs-text-muted)] hover:text-[var(--obs-text)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-7 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] transition-colors cursor-pointer shrink-0"
          title="收起检查器"
          aria-label="收起检查器"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Reused Live Inspector Content */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden">
        {children}
      </div>

      {/* Layout Mode Switcher Footer */}
      <div className="shrink-0 px-3 py-2 border-t border-[var(--obs-border-subtle)] bg-[var(--obs-bg)]/70 flex items-center justify-between gap-2">
        <span className="text-[10px] tracking-[0.06em] text-[var(--obs-text-muted)] whitespace-nowrap shrink-0">
          工作区布局
        </span>
        <div className="flex items-center gap-1 overflow-x-auto">
          {UI_LAYOUT_MODE_META.map((lm) => {
            const active = uiLayoutMode === lm.id;
            return (
              <button
                key={lm.id}
                type="button"
                onClick={() => onChangeUiLayoutMode(lm.id)}
                className={`px-2 py-1 text-[10px] border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)]'
                    : 'border-[var(--obs-border-subtle)] text-[var(--obs-text-muted)] hover:text-[var(--obs-text)]'
                }`}
              >
                {lm.shortLabel}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
};

export const ObservatoryBottomVernier: React.FC<{
  telemetry: SandboxTelemetry;
  locomotionMode: PlayerLocomotionMode;
  uiLayoutMode: UiLayoutMode;
  onFocusCamera: () => void;
  onOpenSeedModal: () => void;
  onToggleDirector: () => void;
  onCycleLayout: () => void;
  onToggleMaps: () => void;
}> = ({
  telemetry,
  locomotionMode,
  uiLayoutMode,
  onFocusCamera,
  onOpenSeedModal,
  onToggleDirector,
  onCycleLayout,
  onToggleMaps,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const locoMeta = getLocomotionMeta(locomotionMode);
  const layoutLabel =
    UI_LAYOUT_MODE_META.find((m) => m.id === uiLayoutMode)?.shortLabel ?? '天文台';

  if (collapsed) {
    return (
      <div className="obs-theme-dark fixed bottom-2 right-3 z-[24]">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="h-6 px-2.5 border border-[var(--obs-border)] bg-[var(--obs-surface-translucent)] text-[10px] font-obs-mono text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] flex items-center gap-1 cursor-pointer"
        >
          <ChevronUp className="w-3 h-3" />
          <span>标尺</span>
        </button>
      </div>
    );
  }

  return (
    <footer
      data-testid="observatory-bottom-vernier"
      className="obs-theme-dark font-obs-sans shrink-0 h-8 px-4 lg:px-6 border-t border-[var(--obs-border)] bg-[var(--obs-bg)] flex items-center justify-between gap-4 text-[11px] z-[24]"
    >
      {/* Left: Real Unboxed Tabular Coordinate Telemetry */}
      <div className="flex items-center gap-2.5 font-obs-mono text-[var(--obs-text-secondary)] min-w-0 truncate">
        <span className="whitespace-nowrap shrink-0">
          LAT <strong className="font-medium text-[var(--obs-text)]">{telemetry.playerLatDeg.toFixed(1)}°</strong>
        </span>
        <span aria-hidden="true" className="text-[var(--obs-text-muted)]">·</span>
        <span className="whitespace-nowrap shrink-0">
          LON <strong className="font-medium text-[var(--obs-text)]">{telemetry.playerLonDeg.toFixed(1)}°</strong>
        </span>
        <span aria-hidden="true" className="text-[var(--obs-text-muted)] hidden sm:inline">·</span>
        <span className="whitespace-nowrap shrink-0 hidden sm:inline">
          ALT <strong className="font-medium text-[var(--obs-text)]">{telemetry.altitude.toFixed(1)}</strong> m
        </span>
        <span aria-hidden="true" className="text-[var(--obs-text-muted)] hidden md:inline">·</span>
        <span className="whitespace-nowrap shrink-0 hidden md:inline">
          {Math.round(telemetry.fps)} FPS
        </span>
        <span aria-hidden="true" className="text-[var(--obs-text-muted)] hidden lg:inline">·</span>
        <span className="font-obs-sans text-[var(--obs-text-muted)] whitespace-nowrap shrink-0 hidden lg:inline">
          {locoMeta.shortLabel}
        </span>
      </div>

      {/* Right: Quiet Instrument Actions */}
      <div className="flex items-center gap-3 shrink-0 text-[var(--obs-text-secondary)]">
        <button
          type="button"
          onClick={onFocusCamera}
          className="hover:text-[var(--obs-accent-bright)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          title="聚焦重置视角"
        >
          <Focus className="w-3 h-3" />
          <span className="hidden md:inline">聚焦</span>
        </button>

        <button
          type="button"
          onClick={onOpenSeedModal}
          className="hover:text-[var(--obs-accent-bright)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          title="行星种子与生成器"
        >
          <Globe2 className="w-3 h-3" />
          <span className="hidden md:inline">种子</span>
        </button>

        <button
          type="button"
          onClick={onToggleDirector}
          className="hover:text-[var(--obs-accent-bright)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          title="导演运镜工坊"
        >
          <Film className="w-3 h-3" />
          <span className="hidden md:inline">导演</span>
        </button>

        <button
          type="button"
          onClick={onToggleMaps}
          className="hover:text-[var(--obs-accent-bright)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0 sm:hidden"
          title="打开全景地图"
        >
          <span>地图</span>
        </button>

        <button
          type="button"
          data-testid="observatory-cycle-layout-btn"
          onClick={onCycleLayout}
          className="hover:text-[var(--obs-accent-bright)] transition-colors flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          title="切换工作区布局（保留旧版方形/Spore/融合工坊）"
        >
          <LayoutGrid className="w-3 h-3" />
          <span>{layoutLabel}</span>
        </button>

        <button
          type="button"
          onClick={() => setCollapsed(true)}
          className="hover:text-[var(--obs-text)] transition-colors cursor-pointer shrink-0"
          title="收起底栏标尺"
          aria-label="收起底栏标尺"
        >
          <ChevronDown className="w-3.5 h-3.5" />
        </button>
      </div>
    </footer>
  );
};
