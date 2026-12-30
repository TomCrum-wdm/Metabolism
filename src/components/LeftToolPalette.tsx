import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  Compass,
  Droplets,
  Grid3x3,
  Layers,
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
import { UiButtonDisplayMode } from '../engine/persistence';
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
  filterToolsByCategoryTags,
  getToolCategoryTags,
  PlanetToolDef,
  TOOL_CATEGORY_TAG_MAP,
  TOOL_CATEGORY_TAGS,
  TOOL_GROUP_LABELS,
  ToolCategoryTag,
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
import {
  POINTER_CATEGORY_TAG_MAP,
  POINTER_PRESET_MAP,
  PointerPrefs,
  PointerPresetDef,
  PointerPresetId,
  resolveEffectivePointerVisual,
} from '../engine/pointerSystem';
import { PointerPresetIcon } from './PointerDebugInspector';
import {
  buildExplicitButtonMarkerProps,
  getPointerButtonMarkerColors,
  getToolButtonMarkerColors,
} from '../engine/buttonColorMarkers';

const QUICK_POINTER_IDS: ReadonlyArray<PointerPresetId> = [
  'ui_cursor',
  'auto_tool',
  'camera_orbit',
  'destroy_blast',
  'survey_probe',
  'debug_inspector',
  'browser_native',
];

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

interface LeftToolPaletteProps {
  config: SandboxConfig;
  telemetry: SandboxTelemetry;
  tools: ReadonlyArray<PlanetToolDef>;
  activeTool: PlanetToolDef;
  expanded: boolean;
  widthPx: number;
  studioOpen: boolean;
  iconOnlyMode?: boolean;
  buttonDisplayMode?: UiButtonDisplayMode;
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
  pointerPrefs?: PointerPrefs;
  onSelectPointerPreset?: (preset: PointerPresetDef) => void;
  onOpenDebugInspector?: () => void;
}

const GROUP_ORDER: ReadonlyArray<ToolGroup> = [
  'custom',
  'inspect',
  'pierce',
  'cataclysm',
  'sculpt',
  'paint',
];

const TILE_SIZE_PX = 28;
const TILE_GAP_PX = 0;
const INNER_PADDING_PX = 0;

export const LeftToolPalette: React.FC<LeftToolPaletteProps> = ({
  config,
  telemetry,
  tools,
  activeTool,
  expanded,
  widthPx,
  studioOpen,
  iconOnlyMode = false,
  buttonDisplayMode,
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
  pointerPrefs,
  onSelectPointerPreset,
}) => {
  const [selectedTags, setSelectedTags] = useState<ToolCategoryTag[]>([]);
  const [matchMode, setMatchMode] = useState<'all' | 'any'>('all');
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
    () =>
      expanded
        ? {
            gridTemplateColumns: `repeat(${cols}, ${TILE_SIZE_PX}px)`,
            gap: `${TILE_GAP_PX}px`,
          }
        : {
            gridTemplateColumns: 'minmax(0, 1fr)',
            gap: '0px',
          },
    [cols, expanded],
  );

  const activeMat =
    EDITOR_MATERIALS.find((m) => m.id === config.material) ??
    EDITOR_MATERIALS[0];

  const tagCounts = useMemo(() => {
    const counts = new Map<ToolCategoryTag, number>();
    for (const tag of TOOL_CATEGORY_TAGS) {
      counts.set(tag.id, 0);
    }
    for (const tool of tools) {
      for (const tag of getToolCategoryTags(tool)) {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      }
    }
    return counts;
  }, [tools]);

  const filteredTools = useMemo(
    () => filterToolsByCategoryTags(tools, selectedTags, matchMode),
    [matchMode, selectedTags, tools],
  );

  const toggleTag = useCallback((tagId: ToolCategoryTag) => {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((item) => item !== tagId) : [...prev, tagId],
    );
  }, []);

  const visibleGroups = useMemo(() => {
    return GROUP_ORDER.map((g) => ({
      group: g,
      label: TOOL_GROUP_LABELS[g],
      items: filteredTools.filter((t) => t.group === g),
    })).filter((sec) => sec.items.length > 0);
  }, [filteredTools]);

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

  const displayMode: UiButtonDisplayMode =
    buttonDisplayMode ?? (iconOnlyMode ? 'icon_only' : 'both');
  const showBtnIcon = displayMode !== 'text_only';
  const showBtnText = displayMode !== 'icon_only';
  const showLabelsInHeader = effectiveWidth >= 136 && expanded;
  const minSliderNote = `${(config.brushRadius * activeTool.attributes.radiusMult).toPrecision(3)}m`;

  return (
    <aside
      data-testid="left-tool-palette"
      data-palette-cols={cols}
      data-allow-edge-scroll="true"
      style={{ width: `${effectiveWidth}px` }}
      className={`relative h-full shrink-0 border-r border-slate-800 bg-[#080c15] flex flex-col overflow-visible select-none ${
        resizing ? '' : 'transition-[width] duration-150'
      }`}
    >
      {/* Palette Header */}
      <div
        data-radial-group="tools"
        className={`border-b border-slate-800 bg-[#0b101d] flex items-center justify-between gap-0 shrink-0 overflow-hidden p-0 m-0 ${
          expanded ? 'h-7 px-0' : 'w-full aspect-square'
        }`}
      >
        {showLabelsInHeader && (
          <span className="font-display text-[10px] font-semibold tracking-wide text-slate-200 pl-1 whitespace-nowrap truncate">
            工具 · {tools.length}
          </span>
        )}
        <div
          className={`flex items-center gap-0 ${
            showLabelsInHeader ? 'ml-auto' : expanded ? 'w-full justify-between' : 'w-full h-full'
          }`}
        >
          {expanded && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="open-tool-studio-btn"
              data-active={studioOpen}
              {...buildExplicitButtonMarkerProps(['#10B981', '#F43F5E', '#F59E0B'])}
              title="属性调校与自定义工具工坊"
              aria-label="工具工坊"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleStudio();
              }}
              className={`h-5 w-6 rounded-xs flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                studioOpen
                  ? 'bg-sky-950 text-sky-300'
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
            data-active={expanded}
            {...buildExplicitButtonMarkerProps(['#0EA5E9', '#94A3B8'])}
            title={expanded ? '折叠为单列极简工具栏' : '展开紧凑工具栏'}
            aria-label={expanded ? '折叠工具栏' : '展开工具栏'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleExpanded();
            }}
            className={`rounded-none hover:bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer shrink-0 p-0 m-0 ${
              expanded ? 'h-5 w-6 rounded-xs' : 'w-full h-full'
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
        scrollStrategy="continuous_px"
        stepPx={96}
        dragToScroll
        dataRadialScrollHost
        dataRadialGroup="tools"
        testId="left-tool-palette-scroller"
        className="flex-1 min-h-0"
        viewportClassName="p-0 space-y-0"
      >
        {/* Functional Pointer Quick Bar (Colored & Overlapping with Toolbar Tags) */}
        {pointerPrefs && onSelectPointerPreset && (
          <div
            data-testid="left-pointer-switcher"
            className="pb-0 border-b border-slate-800/80 space-y-0"
          >
            {expanded && (
              <div className="flex items-center justify-between text-[9px] font-mono tabular-nums text-slate-400 px-1">
                <span>功能指针</span>
                <span
                  style={{
                    color: resolveEffectivePointerVisual(pointerPrefs.presetId, activeTool)
                      .primaryColor,
                  }}
                >
                  {resolveEffectivePointerVisual(pointerPrefs.presetId, activeTool).preset.shortLabel}
                </span>
              </div>
            )}
            <div className={expanded ? 'grid grid-cols-3 gap-0' : 'flex flex-col items-stretch gap-0 p-0 m-0'}>
              {QUICK_POINTER_IDS.map((pid) => {
                const preset = POINTER_PRESET_MAP[pid];
                const active = pointerPrefs.presetId === pid;
                const tagColor =
                  POINTER_CATEGORY_TAG_MAP[preset.tags[0]]?.colorHex ?? preset.primaryColor;
                const markerProps = buildExplicitButtonMarkerProps(
                  getPointerButtonMarkerColors(preset),
                );
                return (
                  <button
                    key={pid}
                    type="button"
                    tabIndex={-1}
                    data-testid={`left-pointer-${pid}`}
                    aria-pressed={active}
                    data-active={active}
                    title={`${preset.label} · ${preset.desc}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectPointerPreset(preset);
                    }}
                    {...markerProps}
                    style={{
                      ...markerProps.style,
                      backgroundColor: active ? `${preset.primaryColor}26` : undefined,
                    }}
                    className={`${
                      expanded
                        ? pid === 'browser_native'
                          ? 'col-span-3 h-5 rounded-xs gap-0.5'
                          : 'h-5 rounded-xs gap-0.5'
                        : 'w-full aspect-square p-0 m-0 gap-0 rounded-none'
                    } flex items-center justify-center cursor-pointer transition-colors ${
                      active
                        ? 'text-white font-semibold'
                        : 'bg-[#0c1220] text-slate-400 hover:text-white'
                    }`}
                  >
                    {showBtnIcon && (
                      <span
                        className="flex items-center justify-center shrink-0"
                        style={{ color: active ? preset.primaryColor : tagColor }}
                      >
                        <PointerPresetIcon presetId={pid} className="w-2.5 h-2.5" />
                      </span>
                    )}
                    {showBtnText && expanded && (effectiveWidth >= 165 || !showBtnIcon) && (
                      <span className="text-[8.5px] truncate">
                        {pid === 'browser_native' ? preset.label : preset.shortLabel}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Combinable Overlapping Tag Filters (destruction, creation, fun play, cosmos, planet, probe) */}
        {expanded && (
          <div
            data-testid="left-category-grid"
            className="pb-0 border-b border-slate-800/80 space-y-0"
          >
            <div className="grid grid-cols-2 gap-0 text-[9px]">
              <button
                type="button"
                tabIndex={-1}
                data-active={selectedTags.length === 0}
                {...buildExplicitButtonMarkerProps(['#0EA5E9', '#38BDF8'])}
                onClick={() => setSelectedTags([])}
                className={`h-5 rounded-xs font-mono-tabular cursor-pointer whitespace-nowrap ${
                  selectedTags.length === 0
                    ? 'bg-cyan-950/70 text-cyan-100 font-semibold'
                    : 'bg-[#0c1220] text-slate-400 hover:text-white'
                }`}
              >
                全部 {filteredTools.length}/{tools.length}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-active={matchMode === 'any'}
                {...buildExplicitButtonMarkerProps([
                  matchMode === 'all' ? '#38BDF8' : '#F59E0B',
                  '#0EA5E9',
                ])}
                onClick={() => setMatchMode((m) => (m === 'all' ? 'any' : 'all'))}
                title={matchMode === 'all' ? '交集(且)：同时满足所选标签' : '并集(或)：满足任一所选标签'}
                className={`h-5 rounded-xs font-mono-tabular cursor-pointer whitespace-nowrap ${
                  matchMode === 'all'
                    ? 'bg-sky-950/55 text-sky-200'
                    : 'bg-amber-950/50 text-amber-200'
                }`}
              >
                {matchMode === 'all' ? '且' : '或'}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-0">
              {TOOL_CATEGORY_TAGS.map((tag) => {
                const active = selectedTags.includes(tag.id);
                const count = tagCounts.get(tag.id) ?? 0;
                const markerProps = buildExplicitButtonMarkerProps([tag.colorHex]);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    tabIndex={-1}
                    data-testid={`left-tag-${tag.id}`}
                    aria-pressed={active}
                    data-active={active}
                    title={`${tag.label} (${count}) · ${tag.desc}`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      toggleTag(tag.id);
                    }}
                    {...markerProps}
                    style={{
                      ...markerProps.style,
                      backgroundColor: active ? `${tag.colorHex}26` : undefined,
                    }}
                    className={`h-6 rounded-xs flex items-center justify-between gap-0.5 cursor-pointer transition-colors min-w-0 ${
                      active
                        ? 'text-white font-semibold'
                        : 'bg-[#0c1220] text-slate-300 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-0.5 min-w-0 pl-0.5">
                      <span className="text-[9px] truncate">{tag.shortLabel}</span>
                    </span>
                    {effectiveWidth >= 148 && (
                      <span className="font-mono-tabular text-[8px] text-slate-400 shrink-0 pr-0.5">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Tool Buttons (flush zero-gap tiles with multi-color semantic outer contours) */}
        {visibleGroups.length === 0 ? (
          <div className="p-0 border border-slate-800 bg-[#0c1220] text-[9px] text-slate-400 space-y-0 text-center">
            <div className="py-1">该标签交集无匹配工具</div>
            {matchMode === 'all' && selectedTags.length > 1 && (
              <button
                type="button"
                tabIndex={-1}
                {...buildExplicitButtonMarkerProps(['#F59E0B', '#0EA5E9'])}
                onClick={() => setMatchMode('any')}
                className="w-full h-5 rounded-xs bg-amber-950/40 text-amber-200 cursor-pointer"
              >
                切为并集(或)
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              {...buildExplicitButtonMarkerProps(['#38BDF8', '#22C55E'])}
              onClick={() => setSelectedTags([])}
              className="w-full h-5 rounded-xs bg-cyan-950/40 text-cyan-200 cursor-pointer"
            >
              重置全部
            </button>
          </div>
        ) : (
          visibleGroups.map((sec, idx) => (
            <div
              key={sec.group}
              className={idx > 0 ? 'pt-0 border-t border-slate-800/70' : ''}
            >
              {expanded && effectiveWidth >= 140 && (
                <div className="px-1 py-0.5 text-[9px] font-medium text-slate-500 flex items-center justify-between whitespace-nowrap">
                  <span className="truncate">{sec.label}</span>
                  <span className="font-mono-tabular">{sec.items.length}</span>
                </div>
              )}
              <div style={gridStyle} className="grid justify-start">
                {sec.items.map((tool) => {
                  const active = config.tool === tool.id;
                  const tags = getToolCategoryTags(tool);
                  const markerProps = buildExplicitButtonMarkerProps(
                    getToolButtonMarkerColors(tool),
                  );
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      tabIndex={-1}
                      data-testid={`left-tool-${tool.id}`}
                      aria-pressed={active}
                      data-active={active}
                      aria-label={tool.name}
                      title={`${tool.name}${tool.keyHint ? ` [${tool.keyHint}]` : ''} · ${tags
                        .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].label)
                        .join(' / ')} · ${tool.desc}`}
                      onClick={(e) => {
                        e.currentTarget.blur();
                        onSelectTool(tool);
                      }}
                      {...markerProps}
                      style={{
                        ...markerProps.style,
                        backgroundColor: active ? `${tool.attributes.colorHex}26` : undefined,
                      }}
                      className={`relative ${
                        expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'
                      } transition-colors cursor-pointer flex items-center justify-center shrink-0 overflow-hidden ${
                        active
                          ? 'text-white shadow-[0_0_8px_rgba(56,189,248,0.22)]'
                          : 'bg-[#0c1220] hover:bg-[#11192b] text-slate-300'
                      }`}
                    >
                      <span
                        className="w-3.5 h-3.5 flex items-center justify-center shrink-0"
                        style={{ color: tool.attributes.colorHex }}
                      >
                        <ToolIcon iconName={tool.iconName} className="w-3.5 h-3.5" />
                      </span>
                      {tool.keyHint && tool.keyHint.length === 1 && (
                        <span
                          data-btn-badge="true"
                          className="absolute bottom-0 right-0.5 text-[7px] leading-none font-mono-tabular text-slate-400 pointer-events-none"
                        >
                          {tool.keyHint}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}

        {/* Inline 7 Material Swatches (directly accessible without hidden drawer) */}
        <div
          data-testid="left-material-grid"
          className="pt-0 border-t border-slate-800/80"
        >
          {expanded && effectiveWidth >= 140 && (
            <div className="px-1 py-0.5 text-[9px] font-medium text-slate-500 whitespace-nowrap">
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
                  data-active={active}
                  {...buildExplicitButtonMarkerProps([mat.swatch, '#FB923C'])}
                  title={`材质：${mat.label}`}
                  aria-label={`材质：${mat.label}`}
                  aria-pressed={active}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onUpdateConfig({ material: mat.id });
                  }}
                  className={`${
                    expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'
                  } flex items-center justify-center cursor-pointer transition-colors shrink-0 ${
                    active
                      ? 'bg-emerald-950/60 shadow-[0_0_6px_rgba(52,211,153,0.25)]'
                      : 'bg-[#0c1220]'
                  }`}
                >
                  <span
                    data-btn-swatch="true"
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
          className="pt-0 border-t border-slate-800/80"
        >
          {expanded && effectiveWidth >= 140 && (
            <div className="px-1 py-0.5 text-[9px] font-medium text-slate-500 whitespace-nowrap">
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
                {...buildExplicitButtonMarkerProps(['#22C55E', '#94A3B8'])}
                title="撤销 [Ctrl+Z]"
                aria-label="撤销"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUndo();
                }}
                className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} bg-[#0c1220] text-slate-200 disabled:opacity-30 flex items-center justify-center cursor-pointer shrink-0`}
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
                {...buildExplicitButtonMarkerProps(['#22C55E', '#94A3B8'])}
                title="重做 [Ctrl+Y]"
                aria-label="重做"
                onClick={(e) => {
                  e.currentTarget.blur();
                  onRedo();
                }}
                className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} bg-[#0c1220] text-slate-200 disabled:opacity-30 flex items-center justify-center cursor-pointer shrink-0`}
              >
                <Redo2 className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-brush-dec"
              {...buildExplicitButtonMarkerProps(['#F59E0B', '#38BDF8'])}
              title="缩小笔刷半径"
              aria-label="缩小笔刷"
              onClick={(e) => {
                e.currentTarget.blur();
                stepBrushRadius(0.8);
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} bg-[#0c1220] text-amber-300 flex items-center justify-center cursor-pointer shrink-0`}
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-brush-inc"
              {...buildExplicitButtonMarkerProps(['#F59E0B', '#10B981'])}
              title="放大笔刷半径"
              aria-label="放大笔刷"
              onClick={(e) => {
                e.currentTarget.blur();
                stepBrushRadius(1.25);
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} bg-[#0c1220] text-amber-300 flex items-center justify-center cursor-pointer shrink-0`}
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-pause"
              data-active={config.simPaused}
              {...buildExplicitButtonMarkerProps(['#EAB308', '#A855F7'])}
              title={config.simPaused ? '恢复物理模拟 [K]' : '暂停物理模拟 [K]'}
              aria-label={config.simPaused ? '恢复模拟' : '暂停模拟'}
              aria-pressed={config.simPaused}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ simPaused: !config.simPaused });
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} flex items-center justify-center cursor-pointer shrink-0 ${
                config.simPaused
                  ? 'bg-amber-950/75 text-amber-200'
                  : 'bg-[#0c1220] text-slate-200'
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
              data-active={config.voxelEdges}
              {...buildExplicitButtonMarkerProps(['#C084FC', '#38BDF8'])}
              title="切换体素边界高亮"
              aria-label="体素边界"
              aria-pressed={config.voxelEdges}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ voxelEdges: !config.voxelEdges });
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} flex items-center justify-center cursor-pointer shrink-0 ${
                config.voxelEdges
                  ? 'bg-cyan-950/70 text-cyan-200'
                  : 'bg-[#0c1220] text-slate-400'
              }`}
            >
              <Box className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-wireframe"
              data-active={config.wireframe}
              {...buildExplicitButtonMarkerProps(['#C084FC', '#60A5FA'])}
              title="切换网格线框叠加"
              aria-label="线框模式"
              aria-pressed={config.wireframe}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ wireframe: !config.wireframe });
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} flex items-center justify-center cursor-pointer shrink-0 ${
                config.wireframe
                  ? 'bg-sky-950/70 text-sky-200'
                  : 'bg-[#0c1220] text-slate-400'
              }`}
            >
              <Grid3x3 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-coord-grid"
              data-active={config.showCoordGrid}
              {...buildExplicitButtonMarkerProps(['#2DD4BF', '#38BDF8'])}
              title="切换地理坐标经纬网"
              aria-label="经纬网格"
              aria-pressed={config.showCoordGrid}
              onClick={(e) => {
                e.currentTarget.blur();
                onUpdateConfig({ showCoordGrid: !config.showCoordGrid });
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} flex items-center justify-center cursor-pointer shrink-0 ${
                config.showCoordGrid
                  ? 'bg-emerald-950/70 text-emerald-200'
                  : 'bg-[#0c1220] text-slate-400'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="palette-add-custom-btn"
              data-active={studioOpen}
              {...buildExplicitButtonMarkerProps(['#10B981', '#F43F5E', '#F59E0B'])}
              title="新建或编辑自定义工具属性"
              aria-label="自定义工具工坊"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleStudio();
              }}
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} flex items-center justify-center cursor-pointer shrink-0 ${
                studioOpen
                  ? 'bg-sky-950/75 text-sky-200'
                  : 'bg-[#0c1220] text-emerald-300'
              }`}
            >
              <Wrench className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-render-style-terrain"
              data-radial-group="render_style"
              {...buildExplicitButtonMarkerProps(['#C084FC', '#38BDF8', '#10B981'])}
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
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} bg-[#0c1220] text-emerald-300 flex items-center justify-center cursor-pointer shrink-0`}
            >
              <Layers className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              data-testid="left-action-render-style-fluid"
              data-radial-group="render_style"
              {...buildExplicitButtonMarkerProps(['#C084FC', '#FB923C', '#38BDF8'])}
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
              className={`${expanded ? 'w-7 h-7 rounded-xs' : 'w-full aspect-square p-0 m-0 rounded-none'} bg-[#0c1220] text-cyan-300 flex items-center justify-center cursor-pointer shrink-0`}
            >
              <Droplets className="w-3.5 h-3.5" />
            </button>
          </div>
          {expanded && effectiveWidth >= 140 && (
            <div className="mt-0 grid grid-cols-2 gap-0 text-[9.5px]">
              <button
                type="button"
                tabIndex={-1}
                data-radial-group="render_style"
                {...buildExplicitButtonMarkerProps(['#C084FC', '#38BDF8'])}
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
                className="h-6 rounded-xs bg-[#0b1220] text-emerald-200 truncate cursor-pointer text-left"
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
                {...buildExplicitButtonMarkerProps(['#C084FC', '#FB923C'])}
                onClick={(e) => {
                  e.currentTarget.blur();
                  onUpdateConfig({
                    fluidRenderStyle: getNextFluidRenderStyle(
                      resolveFluidRenderStyle(config.fluidRenderStyle),
                    ),
                  });
                }}
                className="h-6 rounded-xs bg-[#0b1220] text-cyan-200 truncate cursor-pointer text-left"
                title="点击轮切流体渲染风格，右键打开渲染风格轮盘"
              >
                {getFluidRenderMeta(resolveFluidRenderStyle(config.fluidRenderStyle)).shortLabel}
              </button>
            </div>
          )}
        </div>
      </PagedScrollContainer>

      {/* Compact Active Tool + Material + Radius Footer */}
      <div
        className={`border-t border-slate-800 bg-[#0b101d] shrink-0 overflow-hidden m-0 ${
          expanded ? 'px-1.5 py-1' : 'p-0 py-0.5'
        }`}
      >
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
