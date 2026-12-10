import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Crosshair,
  Droplets,
  Flame,
  Grid3x3,
  Hammer,
  Layers,
  LayoutGrid,
  Minus,
  PanelLeftClose,
  PanelLeftOpen,
  Pause,
  Play,
  Plus,
  Redo2,
  SlidersHorizontal,
  Undo2,
  Wrench,
} from 'lucide-react';
import { PagedScrollContainer } from './PagedScrollbar';
import {
  getBlockyRenderMeta,
  getFluidRenderMeta,
  getNextBlockyRenderAlgorithm,
  getNextFluidRenderStyle,
  getNextSmoothMeshAlgorithm,
  getSmoothMeshMeta,
  resolveBlockyRenderAlgorithm,
  resolveFluidRenderStyle,
  resolveSmoothMeshAlgorithm,
} from '../engine/renderStyle';
import { MaterialId } from '../engine/voxelPlanet';
import {
  BUILTIN_TOOLS,
  PlanetToolDef,
  TOOL_GROUP_LABELS,
  ToolGroup,
} from '../engine/toolRegistry';
import {
  clampLeftPaletteWidth,
  computeCompactAutoCols,
  LEFT_PALETTE_DEFAULT_W,
  LEFT_PALETTE_MIN_W,
} from '../engine/viewportLayout';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { ToolIcon } from './ToolIcon';

export const EDITOR_MATERIALS: ReadonlyArray<{
  id: MaterialId;
  label: string;
  swatch: string;
}> = [
  { id: MaterialId.Soil, label: '沃土', swatch: '#4a8f4f' },
  { id: MaterialId.Stone, label: '灰岩', swatch: '#7a828f' },
  { id: MaterialId.Basalt, label: '玄武岩', swatch: '#333845' },
  { id: MaterialId.Sandstone, label: '砂岩', swatch: '#c27d57' },
  { id: MaterialId.Crystal, label: '晶矿', swatch: '#29d1e0' },
  { id: MaterialId.Ice, label: '极冰', swatch: '#d6edfc' },
  { id: MaterialId.Magma, label: '熔岩', swatch: '#ff571a' },
];

type CategoryFilter = 'all' | ToolGroup;

interface LeftToolPaletteProps {
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  expanded: boolean;
  widthPx: number;
  studioOpen: boolean;
  iconOnlyMode?: boolean;
  canUndo?: boolean;
  canRedo?: boolean;
  onToggleExpanded: () => void;
  onSetExpanded?: (expanded: boolean) => void;
  onResizeWidth: (nextWidthPx: number) => void;
  onResetWidth?: () => void;
  onToggleStudio: () => void;
  onSelectTool: (tool: PlanetToolDef) => void;
  onUpdateConfig: (partial: Partial<SandboxConfig>) => void;
  onUndo?: () => void;
  onRedo?: () => void;
}

const GROUP_FILTERS: ReadonlyArray<{
  id: CategoryFilter;
  label: string;
  icon: React.ReactNode;
}> = [
  { id: 'all', label: '全部工具', icon: <LayoutGrid className="w-3 h-3" /> },
  { id: 'pierce', label: '射线工具', icon: <Crosshair className="w-3 h-3" /> },
  { id: 'cataclysm', label: '天灾工具', icon: <Flame className="w-3 h-3" /> },
  { id: 'sculpt', label: '塑形工具', icon: <Hammer className="w-3 h-3" /> },
  { id: 'paint', label: '流霜工具', icon: <Droplets className="w-3 h-3" /> },
  { id: 'custom', label: '自定义', icon: <Wrench className="w-3 h-3" /> },
];

const GROUP_ORDER: ReadonlyArray<ToolGroup> = [
  'custom',
  'inspect',
  'pierce',
  'cataclysm',
  'sculpt',
  'paint',
];

const TILE_SIZE_PX = 28;
const TILE_GAP_PX = 3;
const INNER_PADDING_PX = 6;

export const LeftToolPalette: React.FC<LeftToolPaletteProps> = ({
  config,
  telemetry,
  tools,
  activeTool,
  expanded,
  widthPx,
  studioOpen,
  canUndo = false,
  canRedo = false,
  onToggleExpanded,
  onSetExpanded,
  onResizeWidth,
  onResetWidth,
  onToggleStudio,
  onSelectTool,
  onUpdateConfig,
  onUndo,
  onRedo,
}) => {
  const [groupFilter, setGroupFilter] = useState<CategoryFilter>('all');
  const [resizing, setResizing] = useState(false);

  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startWidth: number;
  } | null>(null);

  const effectiveWidth = expanded
    ? clampLeftPaletteWidth(widthPx)
    : LEFT_PALETTE_MIN_W;

  const cols = expanded
    ? computeCompactAutoCols(
        effectiveWidth,
        TILE_SIZE_PX,
        TILE_GAP_PX,
        INNER_PADDING_PX,
      )
    : 1;

  const gridStyle: React.CSSProperties = useMemo(
    () => ({
      gridTemplateColumns: `repeat(${cols}, ${TILE_SIZE_PX}px)`,
      gap: `${TILE_GAP_PX}px`,
    }),
    [cols],
  );

  const activeMat =
    EDITOR_MATERIALS.find((m) => m.id === config.material) ??
    EDITOR_MATERIALS[0];

  const customCount = useMemo(
    () => tools.filter((t) => t.group === 'custom').length,
    [tools],
  );

  const visibleGroups = useMemo(() => {
    const order =
      groupFilter === 'all'
        ? GROUP_ORDER
        : ([groupFilter] as ReadonlyArray<ToolGroup>);
    return order
      .map((g) => ({
        group: g,
        label: TOOL_GROUP_LABELS[g],
        items: tools.filter((t) => t.group === g),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [groupFilter, tools]);

  const stopResize = useCallback(() => {
    dragStateRef.current = null;
    setResizing(false);
  }, []);

  useEffect(() => {
    if (!resizing) return;
    const handleMove = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st || e.pointerId !== st.pointerId) return;
      e.preventDefault();
      const rawNext = st.startWidth + (e.clientX - st.startX);
      if (rawNext <= 60) {
        onSetExpanded?.(false);
        return;
      }
      if (!expanded) {
        onSetExpanded?.(true);
      }
      const maxVw =
        typeof window !== 'undefined' ? window.innerWidth : 1440;
      onResizeWidth(clampLeftPaletteWidth(rawNext, maxVw));
    };
    const handleUp = (e: PointerEvent) => {
      const st = dragStateRef.current;
      if (!st || e.pointerId !== st.pointerId) return;
      stopResize();
    };
    window.addEventListener('pointermove', handleMove, { passive: false });
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, [expanded, onResizeWidth, onSetExpanded, resizing, stopResize]);

  const stepBrushRadius = useCallback(
    (factor: number) => {
      const minR = Math.max(0.02, telemetry.planetRadius * 0.002);
      const maxR = Math.max(2, telemetry.planetRadius * 0.45);
      const next = Math.min(maxR, Math.max(minR, config.brushRadius * factor));
      onUpdateConfig({ brushRadius: Number(next.toPrecision(3)) });
    },
    [config.brushRadius, onUpdateConfig, telemetry.planetRadius],
  );

  const showLabelsInHeader = effectiveWidth >= 136 && expanded;
  const minSliderNote = `${(config.brushRadius * activeTool.attributes.radiusMult).toPrecision(3)}m`;

  return (
    <aside
      data-testid="left-tool-palette"
      data-palette-cols={cols}
      style={{ width: `${effectiveWidth}px` }}
      className={`relative h-full shrink-0 border-r border-slate-800 bg-[#080c15] flex flex-col overflow-visible select-none ${
        resizing ? '' : 'transition-[width] duration-150'
      }`}
    >
      {/* Palette Header */}
      <div
        data-radial-group="tools"
        className="h-7 px-1 border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-0.5 shrink-0 overflow-hidden"
      >
        {showLabelsInHeader && (
          <span className="font-display text-[10px] font-semibold tracking-wide text-slate-200 pl-1 whitespace-nowrap truncate">
            工具 · {tools.length}
          </span>
        )}
        <div
          className={`flex items-center gap-0.5 ${
            showLabelsInHeader ? 'ml-auto' : 'w-full justify-between'
          }`}
        >
          {expanded && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="open-tool-studio-btn"
              title="属性调校与自定义工具工坊"
              aria-label="工具工坊"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleStudio();
              }}
              className={`h-5 w-6 rounded-xs flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                studioOpen
                  ? 'bg-sky-950 text-sky-300 border border-sky-500/60'
                  : 'hover:bg-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            data-testid="toggle-left-palette-btn"
            title={expanded ? '折叠为单列极简工具栏' : '展开紧凑工具栏'}
            aria-label={expanded ? '折叠工具栏' : '展开工具栏'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleExpanded();
            }}
            className={`h-5 rounded-xs hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0 ${
              expanded ? 'w-6' : 'w-full'
            }`}
          >
            {expanded ? (
              <PanelLeftClose className="w-3.5 h-3.5" />
            ) : (
              <PanelLeftOpen className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Scrollable Fixed-Tile Compact Workspace */}
      <PagedScrollContainer
        axis="vertical"
        outwardSide="right"
        pagerPlacement={expanded ? 'footer' : 'ends'}
        dataRadialGroup="tools"
        testId="left-tool-palette-scroller"
        className="flex-1 min-h-0"
        viewportClassName="px-1.5 py-1.5 space-y-1.5"
      >
        {/* Compact Category Filters (fixed cell width, never stretched) */}
        {expanded && (
          <div
            data-testid="left-category-grid"
            style={gridStyle}
            className="grid justify-start pb-1 border-b border-slate-800/80"
          >
            {GROUP_FILTERS.map((f) => {
              if (f.id === 'custom' && customCount === 0) return null;
              const active = groupFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  tabIndex={-1}
                  title={f.label}
                  aria-label={f.label}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setGroupFilter(f.id);
                  }}
                  className={`w-7 h-6 rounded-xs flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'bg-sky-950/90 text-sky-300 border border-sky-500/65'
                      : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/70 border border-transparent'
                  }`}
                >
                  {f.icon}
                </button>
              );
            })}
          </div>
        )}

        {/* Tool Buttons (strict fixed 28x28 tiles, packs more columns as width increases) */}
        {visibleGroups.map((sec, idx) => (
          <div
            key={sec.group}
            className={idx > 0 ? 'pt-1 border-t border-slate-800/70' : ''}
          >
            {expanded && effectiveWidth >= 140 && (
              <div className="pb-0.5 text-[9px] font-medium text-slate-500 flex items-center justify-between whitespace-nowrap">
                <span className="truncate">{sec.label}</span>
                <span className="font-mono-tabular">{sec.items.length}</span>
              </div>
            )}
            <div style={gridStyle} className="grid justify-start">
              {sec.items.map((tool) => {
                const active = config.tool === tool.id;
                return (
                  <button
                    key={tool.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`left-tool-${tool.id}`}
                    aria-pressed={active}
                    aria-label={tool.name}
                    title={`${tool.name}${tool.keyHint ? ` [${tool.keyHint}]` : ''} · ${tool.desc}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectTool(tool);
                    }}
                    className={`relative w-7 h-7 rounded-xs border transition-colors cursor-pointer flex items-center justify-center shrink-0 ${
                      active
                        ? 'border-sky-400 bg-sky-950/85 text-white shadow-[0_0_8px_rgba(56,189,248,0.22)]'
                        : 'border-slate-800/75 bg-[#0c1220] hover:border-slate-600 hover:bg-[#11192b] text-slate-300'
                    }`}
                  >
                    <span
                      className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
                      style={{ color: tool.attributes.colorHex }}
                    >
                      <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5" />
                    </span>
                    {tool.keyHint && tool.keyHint.length === 1 && (
                      <span className="absolute bottom-0 right-0.5 text-[7px] leading-none font-mono-tabular text-slate-500 pointer-events-none">
                        {tool.keyHint}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        {/* Inline 7 Material Swatches (directly accessible without hidden drawer) */}
        <div
          data-testid="left-material-grid"
          className="pt-1.5 border-t border-slate-800/80"
        >
          {expanded && effectiveWidth >= 140 && (
            <div className="pb-0.5 text-[9px] font-medium text-slate-500 whitespace-nowrap">
              材质 · {activeMat.label}
            </div>
          )}
          <div style={gridStyle} className="grid justify-start">
            {EDITOR_MATERIALS.map((mat) => {
              const active = config.material === mat.id;
              return (
                <button
                  key={mat.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`left-material-${mat.id}`}
                  title={`材质：${mat.label}`}
                  aria-label={`材质：${mat.label}`}
                  aria-pressed={active}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({ material: mat.id });
                  }}
                  className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'border-emerald-400 bg-emerald-950/60 shadow-[0_0_6px_rgba(52,211,153,0.25)]'
                      : 'border-slate-800/75 bg-[#0c1220] hover:border-slate-600'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-[2px] border border-white/25 shrink-0"
                    style={{ backgroundColor: mat.swatch }}
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* Inline Quick Engineering Buttons (More controls packed directly in compact rail) */}
        <div
          data-testid="left-quick-actions-grid"
          className="pt-1.5 border-t border-slate-800/80"
        >
          {expanded && effectiveWidth >= 140 && (
            <div className="pb-0.5 text-[9px] font-medium text-slate-500 whitespace-nowrap">
              快捷工程操作
            </div>
          )}
          <div style={gridStyle} className="grid justify-start">
            {onUndo && (
              <button
                type="button"
                tabIndex={-1}
                disabled={!canUndo}
                data-testid="left-action-undo"
                title="撤销 [Ctrl+Z]"
                aria-label="撤销"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUndo();
                }}
                className="w-7 h-7 rounded-xs border border-slate-800/80 bg-[#0c1220] hover:border-slate-600 text-slate-200 disabled:opacity-30 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Undo2 className="w-3.5 h-3.5" />
              </button>
            )}
            {onRedo && (
              <button
                type="button"
                tabIndex={-1}
                disabled={!canRedo}
                data-testid="left-action-redo"
                title="重做 [Ctrl+Y]"
                aria-label="重做"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRedo();
                }}
                className="w-7 h-7 rounded-xs border border-slate-800/80 bg-[#0c1220] hover:border-slate-600 text-slate-200 disabled:opacity-30 flex items-center justify-center cursor-pointer shrink-0"
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-brush-dec"
              title="缩小笔刷半径"
              aria-label="缩小笔刷"
              onClick={(e) => {
                e.currentTarget.blur();
                stepBrushRadius(0.8);
              }}
              className="w-7 h-7 rounded-xs border border-slate-800/80 bg-[#0c1220] hover:border-amber-400/70 text-amber-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-brush-inc"
              title="放大笔刷半径"
              aria-label="放大笔刷"
              onClick={(e) => {
                e.currentTarget.blur();
                stepBrushRadius(1.25);
              }}
              className="w-7 h-7 rounded-xs border border-slate-800/80 bg-[#0c1220] hover:border-amber-400/70 text-amber-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-pause"
              title={config.simPaused ? '恢复物理模拟 [K]' : '暂停物理模拟 [K]'}
              aria-label={config.simPaused ? '恢复模拟' : '暂停模拟'}
              aria-pressed={config.simPaused}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ simPaused: !config.simPaused });
              }}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 ${
                config.simPaused
                  ? 'border-amber-400 bg-amber-950/75 text-amber-200'
                  : 'border-slate-800/80 bg-[#0c1220] hover:border-slate-600 text-slate-200'
              }`}
            >
              {config.simPaused ? (
                <Play className="w-3.5 h-3.5" />
              ) : (
                <Pause className="w-3.5 h-3.5" />
              )}
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-voxel-edges"
              title="切换体素边界高亮"
              aria-label="体素边界"
              aria-pressed={config.voxelEdges}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ voxelEdges: !config.voxelEdges });
              }}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 ${
                config.voxelEdges
                  ? 'border-cyan-400/80 bg-cyan-950/70 text-cyan-200'
                  : 'border-slate-800/80 bg-[#0c1220] hover:border-slate-600 text-slate-400'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-wireframe"
              title="切换网格线框叠加"
              aria-label="线框模式"
              aria-pressed={config.wireframe}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ wireframe: !config.wireframe });
              }}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 ${
                config.wireframe
                  ? 'border-sky-400/80 bg-sky-950/70 text-sky-200'
                  : 'border-slate-800/80 bg-[#0c1220] hover:border-slate-600 text-slate-400'
              }`}
            >
              <Grid3x3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-coord-grid"
              title="切换地理坐标经纬网"
              aria-label="经纬网格"
              aria-pressed={config.showCoordGrid}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ showCoordGrid: !config.showCoordGrid });
              }}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 ${
                config.showCoordGrid
                  ? 'border-emerald-400/80 bg-emerald-950/70 text-emerald-200'
                  : 'border-slate-800/80 bg-[#0c1220] hover:border-slate-600 text-slate-400'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="palette-add-custom-btn"
              title="新建或编辑自定义工具属性"
              aria-label="自定义工具工坊"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleStudio();
              }}
              className={`w-7 h-7 rounded-xs border flex items-center justify-center cursor-pointer shrink-0 ${
                studioOpen
                  ? 'border-sky-400 bg-sky-950/75 text-sky-200'
                  : 'border-emerald-500/45 bg-[#0c1220] hover:border-emerald-400 text-emerald-300'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-render-style-terrain"
              data-radial-group="render_style"
              title={
                config.terrainRenderMode === 'blocky'
                  ? `轮切方块渲染算法：当前 ${getBlockyRenderMeta(resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm)).label} (右键/长按展开轮盘)`
                  : `轮切平滑等值面算法：当前 ${getSmoothMeshMeta(resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm)).label} (右键/长按展开轮盘)`
              }
              aria-label="轮切地形渲染算法"
              onClick={(e) => {
                e.currentTarget.blur();
                if (config.terrainRenderMode === 'blocky') {
                  onUpdateConfig({
                    blockyRenderAlgorithm: getNextBlockyRenderAlgorithm(
                      resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm),
                    ),
                  });
                } else {
                  onUpdateConfig({
                    smoothMeshAlgorithm: getNextSmoothMeshAlgorithm(
                      resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm),
                    ),
                  });
                }
              }}
              className="w-7 h-7 rounded-xs border border-emerald-500/45 bg-[#0c1220] hover:border-emerald-400 text-emerald-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-render-style-fluid"
              data-radial-group="render_style"
              title={`轮切流体渲染风格：当前 ${getFluidRenderMeta(resolveFluidRenderStyle(config.fluidRenderStyle)).label} (右键/长按展开轮盘)`}
              aria-label="轮切流体渲染风格"
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({
                  fluidRenderStyle: getNextFluidRenderStyle(
                    resolveFluidRenderStyle(config.fluidRenderStyle),
                  ),
                });
              }}
              className="w-7 h-7 rounded-xs border border-cyan-500/45 bg-[#0c1220] hover:border-cyan-400 text-cyan-300 flex items-center justify-center cursor-pointer shrink-0"
            >
              <Droplets className="w-3.5 h-3.5" />
            </button>
          </div>
          {expanded && effectiveWidth >= 140 && (
            <div className="mt-1.5 grid grid-cols-2 gap-1 text-[9.5px]">
              <button
                type="button"
                tabIndex={-1}
                data-radial-group="render_style"
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (config.terrainRenderMode === 'blocky') {
                    onUpdateConfig({
                      blockyRenderAlgorithm: getNextBlockyRenderAlgorithm(
                        resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm),
                      ),
                    });
                  } else {
                    onUpdateConfig({
                      smoothMeshAlgorithm: getNextSmoothMeshAlgorithm(
                        resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm),
                      ),
                    });
                  }
                }}
                className="h-6 px-1.5 rounded-xs border border-slate-800 bg-[#0b1220] hover:border-emerald-400/70 text-emerald-200 truncate cursor-pointer text-left"
                title="点击轮切地形算法，右键打开渲染风格轮盘"
              >
                {config.terrainRenderMode === 'blocky'
                  ? getBlockyRenderMeta(resolveBlockyRenderAlgorithm(config.blockyRenderAlgorithm)).shortLabel
                  : getSmoothMeshMeta(resolveSmoothMeshAlgorithm(config.smoothMeshAlgorithm)).shortLabel}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-radial-group="render_style"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({
                    fluidRenderStyle: getNextFluidRenderStyle(
                      resolveFluidRenderStyle(config.fluidRenderStyle),
                    ),
                  });
                }}
                className="h-6 px-1.5 rounded-xs border border-slate-800 bg-[#0b1220] hover:border-cyan-400/70 text-cyan-200 truncate cursor-pointer text-left"
                title="点击轮切流体渲染风格，右键打开渲染风格轮盘"
              >
                {getFluidRenderMeta(resolveFluidRenderStyle(config.fluidRenderStyle)).shortLabel}
              </button>
            </div>
          )}
        </div>
      </PagedScrollContainer>

      {/* Compact Active Tool + Material + Radius Footer */}
      <div className="px-1.5 py-1 border-t border-slate-800 bg-[#0b101d] shrink-0 overflow-hidden">
        {expanded ? (
          <div className="flex items-center justify-between gap-1 text-[9.5px] font-mono-tabular text-slate-300 whitespace-nowrap">
            <span className="flex items-center gap-1 min-w-0">
              <span
                className="w-2 h-2 rounded-[1px] shrink-0 border border-white/25"
                style={{ backgroundColor: activeMat.swatch }}
              />
              <span className="truncate font-sans text-slate-200">{activeTool.name}</span>
            </span>
            <span className="text-amber-300 shrink-0">{minSliderNote}</span>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-0.5 text-[8px] font-mono-tabular text-amber-300">
            <span
              className="w-2.5 h-2.5 rounded-[1px] border border-white/25"
              style={{ backgroundColor: activeMat.swatch }}
              title={activeMat.label}
            />
            <span>{minSliderNote}</span>
          </div>
        )}
      </div>

      {/* Right-Edge Interactive Drag Resizer Handle */}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="拖动调整左侧工具栏宽度"
        data-testid="left-palette-resizer"
        data-no-context-menu="true"
        data-radial-ignore="true"
        title={`拖动调整宽度（双击恢复 ${LEFT_PALETTE_DEFAULT_W}px 紧凑默认）`}
        onContextMenu={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onPointerDown={(e) => {
          e.stopPropagation();
          if (e.button === 2) {
            e.preventDefault();
            return;
          }
          dragStateRef.current = {
            pointerId: e.pointerId,
            startX: e.clientX,
            startWidth: effectiveWidth,
          };
          setResizing(true);
        }}
        onDoubleClick={(e) => {
          e.stopPropagation();
          onSetExpanded?.(true);
          onResetWidth?.();
        }}
        style={{ touchAction: 'none' }}
        className="absolute top-0 bottom-0 -right-1 w-2.5 z-30 cursor-col-resize flex items-center justify-center group"
      >
        <div
          className={`w-[2px] h-10 rounded-full transition-colors ${
            resizing
              ? 'bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.85)]'
              : 'bg-slate-700/70 group-hover:bg-cyan-400/90'
          }`}
        />
      </div>
    </aside>
  );
};

// Keep re-export convenience for consumers checking BUILTIN_TOOLS
export { BUILTIN_TOOLS };
