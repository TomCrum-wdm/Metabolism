import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clapperboard,
  Droplets,
  Film,
  Focus,
  Globe2,
  Grid,
  LayoutGrid,
  Map as MapIcon,
  Network,
  Pause,
  Play,
  Redo2,
  Scissors,
  Search,
  Undo2,
  X,
} from 'lucide-react';
import {
  getLocomotionMeta,
  PlayerLocomotionMode,
  UI_LAYOUT_MODE_META,
  UiLayoutMode,
} from '../engine/locomotion';
import { openSemanticMesh } from '../engine/semanticMesh';
import { PlanetToolDef } from '../engine/toolRegistry';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { EDITOR_MATERIALS } from './LeftToolPalette';
import { RightInspectorTab } from './RightInspectorDock';
import { ToolIcon } from './ToolIcon';
import { FullArtUiIcon } from './FullArtUiIcon';
import { PagedScrollContainer } from './PagedScrollbar';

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
          <FullArtUiIcon
            id="ui_pause_sim"
            fallback={<Pause className="w-3 h-3 shrink-0" />}
            className="w-4 h-4 shrink-0"
          />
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
  cutawayEnabled?: boolean;
  onSelectTool: (tool: PlanetToolDef) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onUndo: () => void;
  onRedo: () => void;
  onClearWater: () => void;
  onOpenStudio: () => void;
  onToggleCutaway?: () => void;
  onToggleMaps?: () => void;
  onToggleDirector?: () => void;
}> = ({
  tools,
  activeTool,
  config,
  canUndo,
  canRedo,
  cutawayEnabled = false,
  onSelectTool,
  onUpdateConfig,
  onUndo,
  onRedo,
  onClearWater,
  onOpenStudio,
  onToggleCutaway,
  onToggleMaps,
  onToggleDirector,
}) => {
  const [expanded, setExpanded] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const visibleTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return tools;
    return tools.filter(
      (tool) =>
        tool.name.toLowerCase().includes(q) ||
        tool.desc.toLowerCase().includes(q) ||
        (tool.keyHint ? tool.keyHint.toLowerCase().includes(q) : false),
    );
  }, [searchQuery, tools]);

  const activeMaterial =
    EDITOR_MATERIALS.find((mat) => mat.id === config.material) ?? EDITOR_MATERIALS[0];
  const radiusPct = Math.max(0, Math.min(100, ((config.brushRadius - 0.5) / 7.5) * 100));
  const strengthPct = Math.max(0, Math.min(100, ((config.brushStrength - 0.2) / 3.8) * 100));

  return (
    <aside
      data-testid="observatory-left-rail"
      data-allow-edge-scroll="true"
      className={`obs-theme-dark obs-drawer-transition font-obs-sans shrink-0 h-full min-h-0 p-0 m-0 border-r border-[var(--obs-border)] bg-[var(--obs-surface)] flex flex-col z-[24] ${
        expanded ? 'w-[244px]' : 'w-8'
      }`}
    >
      {/* Rail Header */}
      <div
        className={`border-b border-[var(--obs-border-subtle)] flex items-center shrink-0 p-0 m-0 ${
          expanded ? 'h-9 px-2 justify-between gap-2' : 'w-full aspect-square justify-center gap-0'
        }`}
      >
        {expanded && (
          <span className="text-[11px] tracking-[0.06em] text-[var(--obs-text-muted)] pl-1 truncate">
            精密工具轨
          </span>
        )}
        <button
          type="button"
          data-testid="observatory-left-toggle"
          onClick={() => setExpanded((v) => !v)}
          className={`${
            expanded ? 'w-8 h-7 ml-auto' : 'w-full h-full p-0 m-0'
          } flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer shrink-0`}
          title={expanded ? '收起工具轨' : '展开工具轨'}
          aria-label={expanded ? '收起工具轨' : '展开工具轨'}
        >
          {expanded ? (
            <FullArtUiIcon
              id="ui_collapse_rail"
              fallback={<ChevronLeft className="w-3.5 h-3.5" />}
              className="w-5 h-5"
            />
          ) : (
            <FullArtUiIcon
              id="ui_expand_rail"
              fallback={<ChevronRight className="w-3.5 h-3.5" />}
              className="w-full h-full"
            />
          )}
        </button>
      </div>

      {/* Tool Search + Mesh Graph Trigger (Expanded Mode) */}
      {expanded && (
        <div className="pl-2 pr-0 py-0 h-8 border-b border-[var(--obs-border-subtle)] flex items-center gap-1.5 shrink-0">
          <Search className="w-3 h-3 text-[var(--obs-text-muted)] shrink-0" />
          <input
            type="text"
            data-testid="observatory-left-tool-search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={`搜索全部 ${tools.length} 个工具…`}
            aria-label="搜索工具"
            className="flex-1 min-w-0 bg-transparent text-[11px] text-[var(--obs-text)] placeholder:text-[var(--obs-text-muted)] outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="清除搜索"
              onClick={() => setSearchQuery('')}
              className="text-[var(--obs-text-muted)] hover:text-[var(--obs-text)] cursor-pointer shrink-0"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            data-mesh-control="true"
            data-testid="observatory-left-mesh-btn"
            onClick={() => openSemanticMesh(searchQuery, null)}
            title="打开网状搜索与标签关系图谱 [Ctrl+K]"
            aria-label="打开网状关系图谱"
            className="h-full px-2 border-l border-[var(--obs-border-subtle)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] text-[10.5px] flex items-center gap-1 cursor-pointer whitespace-nowrap shrink-0"
          >
            <FullArtUiIcon
              id="ui_semantic_mesh"
              fallback={<Network className="w-3 h-3 shrink-0" />}
              className="w-4 h-4 shrink-0"
            />
            <span>图谱</span>
          </button>
        </div>
      )}

      {/* Scrollable Tools */}
      <PagedScrollContainer
        axis="vertical"
        outwardSide="right"
        pagerPlacement={expanded ? 'footer' : 'ends'}
        scrollStrategy="continuous_px"
        stepPx={96}
        dragToScroll
        dataRadialScrollHost
        testId="observatory-left-rail-scroller"
        className={`flex-1 ${expanded ? 'min-h-[112px]' : 'min-h-0'} w-full`}
        viewportClassName={expanded ? 'py-1.5 px-1.5 flex flex-col gap-0.5' : 'p-0 m-0 flex flex-col gap-0'}
      >
        {visibleTools.length === 0 && expanded && (
          <div className="py-4 px-2 text-center text-[11px] text-[var(--obs-text-muted)]">
            未找到匹配的工具
          </div>
        )}
        {visibleTools.map((tool) => {
          const active = activeTool.id === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              data-icon-shape={expanded ? 'rect' : 'square'}
              onClick={() => onSelectTool(tool)}
              title={tool.desc || tool.name}
              className={`flex items-center transition-colors cursor-pointer shrink-0 border-b ${
                expanded
                  ? 'h-8 px-2.5 justify-start gap-2.5'
                  : 'w-full aspect-square p-0 m-0 gap-0 justify-center'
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

        {!expanded && (
          <div className="shrink-0 border-t border-[var(--obs-border-subtle)] flex flex-col gap-0 p-0 m-0">
            <button
              type="button"
              data-mesh-control="true"
              data-testid="observatory-left-mesh-btn"
              onClick={() => openSemanticMesh('', null)}
              title="打开网状搜索与标签关系图谱 [Ctrl+K]"
              aria-label="打开网状关系图谱"
              className="w-full aspect-square p-0 m-0 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_semantic_mesh"
                fallback={<Network className="w-3.5 h-3.5" />}
                className="w-full h-full"
              />
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              title={config.simPaused ? '恢复物理模拟' : '暂停物理模拟'}
              aria-label={config.simPaused ? '恢复物理模拟' : '暂停物理模拟'}
              aria-pressed={config.simPaused}
              className={`w-full aspect-square p-0 m-0 flex items-center justify-center transition-colors cursor-pointer ${
                config.simPaused
                  ? 'bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)]'
                  : 'text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
              }`}
            >
              {config.simPaused ? (
                <FullArtUiIcon
                  id="ui_play_sim"
                  fallback={<Play className="w-3.5 h-3.5" />}
                  className="w-full h-full"
                />
              ) : (
                <FullArtUiIcon
                  id="ui_pause_sim"
                  fallback={<Pause className="w-3.5 h-3.5" />}
                  className="w-full h-full"
                />
              )}
            </button>
            {onToggleMaps && (
              <button
                type="button"
                onClick={onToggleMaps}
                title="世界地图投影"
                aria-label="世界地图投影"
                className="w-full aspect-square p-0 m-0 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer"
              >
                <FullArtUiIcon
                  id="ui_world_map"
                  fallback={<MapIcon className="w-3.5 h-3.5" />}
                  className="w-full h-full"
                />
              </button>
            )}
            {onToggleDirector && (
              <button
                type="button"
                data-testid="observatory-left-director-btn"
                onClick={onToggleDirector}
                title="打开多轨视频导演工作室 [F9]"
                aria-label="打开多轨视频导演工作室"
                className="w-full aspect-square p-0 m-0 flex items-center justify-center text-[var(--obs-accent-bright)] bg-[var(--obs-accent-soft)] hover:bg-[var(--obs-accent)] hover:text-[var(--obs-accent-ink)] transition-colors cursor-pointer"
              >
                <FullArtUiIcon
                  id="ui_director_clap"
                  fallback={<Clapperboard className="w-3.5 h-3.5" />}
                  className="w-full h-full"
                />
              </button>
            )}
            <button
              type="button"
              onClick={onUndo}
              disabled={!canUndo}
              title="撤销"
              aria-label="撤销"
              className="w-full aspect-square p-0 m-0 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] disabled:opacity-30 transition-colors cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_undo_arrow"
                fallback={<Undo2 className="w-3.5 h-3.5" />}
                className="w-full h-full"
              />
            </button>
            <button
              type="button"
              onClick={onRedo}
              disabled={!canRedo}
              title="重做"
              aria-label="重做"
              className="w-full aspect-square p-0 m-0 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] disabled:opacity-30 transition-colors cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_redo_arrow"
                fallback={<Redo2 className="w-3.5 h-3.5" />}
                className="w-full h-full"
              />
            </button>
            <button
              type="button"
              onClick={onClearWater}
              title="清空地表流体"
              aria-label="清空地表流体"
              className="w-full aspect-square p-0 m-0 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer"
            >
              <FullArtUiIcon
                id="ui_clear_water"
                fallback={<Droplets className="w-3.5 h-3.5" />}
                className="w-full h-full"
              />
            </button>
          </div>
        )}
      </PagedScrollContainer>

      {/* Brush Vernier Sliders & Material Swatches (visible when expanded; capped & scrollable on short viewports) */}
      {expanded && (
        <div
          data-radial-scroll-host="true"
          data-drag-scroll="true"
          data-drag-scroll-axis="vertical"
          data-allow-edge-scroll="true"
          className="shrink-0 max-h-[45%] overflow-y-auto no-scrollbar"
        >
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

      {/* Material Swatches & Quick Toggles (Expanded Mode) */}
        <div className="px-3 py-2 border-t border-[var(--obs-border-subtle)] space-y-2 shrink-0">
          <div data-testid="observatory-left-materials">
            <div className="flex items-baseline justify-between text-[10.5px] mb-1">
              <span className="text-[var(--obs-text-secondary)]">地表材质</span>
              <span className="font-obs-mono text-[var(--obs-accent-bright)]">
                {activeMaterial.label}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {EDITOR_MATERIALS.map((mat) => {
                const isActive = config.material === mat.id;
                return (
                  <button
                    key={mat.id}
                    type="button"
                    title={`材质：${mat.label}`}
                    aria-label={`材质：${mat.label}`}
                    aria-pressed={isActive}
                    onClick={() => onUpdateConfig({ material: mat.id })}
                    className={`h-5 border flex items-center justify-center cursor-pointer transition-colors ${
                      isActive
                        ? 'border-[var(--obs-accent-bright)] bg-[var(--obs-accent-soft)]'
                        : 'border-[var(--obs-border-subtle)] hover:border-[var(--obs-border)]'
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-[1px]"
                      style={{ backgroundColor: mat.swatch }}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1 text-[10px]">
            <button
              type="button"
              onClick={() => onUpdateConfig({ simPaused: !config.simPaused })}
              aria-pressed={config.simPaused}
              className={`h-6 border flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                config.simPaused
                  ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)]'
                  : 'border-[var(--obs-border-subtle)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
              }`}
            >
              {config.simPaused ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
              <span>{config.simPaused ? '运行' : '暂停'}</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ wireframe: !config.wireframe })}
              aria-pressed={config.wireframe}
              className={`h-6 border flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                config.wireframe
                  ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)]'
                  : 'border-[var(--obs-border-subtle)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
              }`}
            >
              <Grid className="w-2.5 h-2.5" />
              <span>线框</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ showCoordGrid: !config.showCoordGrid })}
              aria-pressed={config.showCoordGrid}
              className={`h-6 border flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                config.showCoordGrid
                  ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)]'
                  : 'border-[var(--obs-border-subtle)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
              }`}
            >
              <Globe2 className="w-2.5 h-2.5" />
              <span>经纬</span>
            </button>
            {onToggleCutaway && (
              <button
                type="button"
                onClick={onToggleCutaway}
                aria-pressed={cutawayEnabled}
                className={`h-6 border flex items-center justify-center gap-0.5 cursor-pointer transition-colors ${
                  cutawayEnabled
                    ? 'border-[var(--obs-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)]'
                    : 'border-[var(--obs-border-subtle)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)]'
                }`}
              >
                <Scissors className="w-2.5 h-2.5" />
                <span>剖切</span>
              </button>
            )}
          </div>

          {(onToggleMaps || onToggleDirector) && (
            <div className="grid grid-cols-2 gap-1 text-[10.5px]">
              {onToggleMaps && (
                <button
                  type="button"
                  onClick={onToggleMaps}
                  className="h-7 border border-[var(--obs-border-subtle)] hover:border-[var(--obs-border)] text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <MapIcon className="w-3 h-3" />
                  <span>世界地图</span>
                </button>
              )}
              {onToggleDirector && (
                <button
                  type="button"
                  data-testid="observatory-left-director-btn"
                  onClick={onToggleDirector}
                  className="h-7 border border-[var(--obs-border-accent)] bg-[var(--obs-accent-soft)] text-[var(--obs-accent-bright)] hover:bg-[var(--obs-accent)] hover:text-[var(--obs-accent-ink)] flex items-center justify-center gap-1 cursor-pointer transition-colors"
                >
                  <Clapperboard className="w-3 h-3" />
                  <span>视频导演</span>
                </button>
              )}
            </div>
          )}
        </div>
        </div>
      )}

      {/* Rail Bottom Actions (Expanded Mode) */}
      {expanded && (
        <div className="shrink-0 border-t border-[var(--obs-border-subtle)] flex flex-row gap-1.5 p-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="撤销"
            aria-label="撤销"
            className="flex-1 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] disabled:opacity-30 transition-colors cursor-pointer"
          >
            <FullArtUiIcon
              id="ui_undo_arrow"
              fallback={<Undo2 className="w-3.5 h-3.5" />}
              className="w-5 h-5"
            />
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title="重做"
            aria-label="重做"
            className="flex-1 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-text)] disabled:opacity-30 transition-colors cursor-pointer"
          >
            <FullArtUiIcon
              id="ui_redo_arrow"
              fallback={<Redo2 className="w-3.5 h-3.5" />}
              className="w-5 h-5"
            />
          </button>
          <button
            type="button"
            onClick={onClearWater}
            title="清空地表流体"
            aria-label="清空地表流体"
            className="flex-1 h-7 flex items-center justify-center text-[var(--obs-text-secondary)] hover:text-[var(--obs-accent-bright)] transition-colors cursor-pointer"
          >
            <FullArtUiIcon
              id="ui_clear_water"
              fallback={<Droplets className="w-3.5 h-3.5" />}
              className="w-5 h-5"
            />
          </button>
        </div>
      )}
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
