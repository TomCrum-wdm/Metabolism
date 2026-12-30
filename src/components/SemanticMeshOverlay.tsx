import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  ArrowRight,
  Compass,
  Minus,
  Network,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  CONSTRUCTIVIST_LEGEND_MAP,
  CONSTRUCTIVIST_LEGENDS,
  ConstructivistLegendId,
  getActiveLegendIds,
  setActiveLegendIds,
  subscribeLegendHighlight,
  toggleActiveLegendId,
} from '../engine/buttonColorMarkers';
import {
  buildSemanticMeshGraph,
  closeSemanticMesh,
  computeConstructivistMeshLayout,
  getSemanticMeshOpenState,
  getSemanticNeighborhood,
  searchSemanticMesh,
  SemanticMeshNode,
  subscribeSemanticMeshOpen,
} from '../engine/semanticMesh';
import { PlanetToolDef } from '../engine/toolRegistry';
import { ConstructivistGlyph } from './ConstructivistLegendBar';

export interface SemanticMeshOverlayProps {
  tools: ReadonlyArray<PlanetToolDef>;
  onSelectToolById: (toolId: string) => void;
  onExecuteCommand: (commandId: string) => void;
}

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 820;

export const SemanticMeshOverlay: React.FC<SemanticMeshOverlayProps> = ({
  tools,
  onSelectToolById,
  onExecuteCommand,
}) => {
  const openState = useSyncExternalStore(
    subscribeSemanticMeshOpen,
    getSemanticMeshOpenState,
    getSemanticMeshOpenState,
  );
  const globalActiveLegends = useSyncExternalStore(
    subscribeLegendHighlight,
    getActiveLegendIds,
    getActiveLegendIds,
  );

  const [query, setQuery] = useState('');
  const [selectedLegends, setSelectedLegends] = useState<ConstructivistLegendId[]>([]);
  const [focusNodeId, setFocusNodeId] = useState<string | null>(null);
  const [onlyPath, setOnlyPath] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; startX: number; startY: number; ox: number; oy: number }>({
    active: false,
    startX: 0,
    startY: 0,
    ox: 0,
    oy: 0,
  });
  const searchInputRef = useRef<HTMLInputElement>(null);

  const graph = useMemo(() => buildSemanticMeshGraph(tools), [tools]);
  const positions = useMemo(
    () => computeConstructivistMeshLayout(graph, VIEW_WIDTH, VIEW_HEIGHT),
    [graph],
  );

  // Sync initial state when opened
  useEffect(() => {
    if (!openState.open) return;
    setQuery(openState.initialQuery || '');
    setFocusNodeId(openState.focusNodeId ?? null);
    setSelectedLegends([...globalActiveLegends]);
    setOnlyPath(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    const t = window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 30);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openState.open, openState.initialQuery, openState.focusNodeId]);

  // Keyboard navigation (Escape closes, Enter executes focused/first node)
  useEffect(() => {
    if (!openState.open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeSemanticMesh();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openState.open]);

  const searchResult = useMemo(
    () => searchSemanticMesh(graph, query, selectedLegends),
    [graph, query, selectedLegends],
  );

  const neighborhood = useMemo(
    () => getSemanticNeighborhood(graph, focusNodeId),
    [graph, focusNodeId],
  );

  const focusNode: SemanticMeshNode | null = focusNodeId
    ? graph.nodeMap.get(focusNodeId) ?? null
    : null;

  const focusNeighbors = useMemo(() => {
    if (!focusNodeId) return [];
    const adj = graph.adjacency.get(focusNodeId) ?? [];
    return adj
      .map((a) => graph.nodeMap.get(a.neighborId))
      .filter((n): n is SemanticMeshNode => Boolean(n))
      .slice(0, 18);
  }, [focusNodeId, graph]);

  const hasFilter = query.trim().length > 0 || selectedLegends.length > 0;

  const isNodeVisible = useCallback(
    (nodeId: string): boolean => {
      if (!onlyPath) return true;
      if (focusNodeId) {
        return (
          nodeId === focusNodeId ||
          neighborhood.directIds.has(nodeId) ||
          neighborhood.secondHopIds.has(nodeId)
        );
      }
      if (hasFilter) {
        return searchResult.matchedIds.has(nodeId) || searchResult.neighborIds.has(nodeId);
      }
      return true;
    },
    [focusNodeId, hasFilter, neighborhood.directIds, neighborhood.secondHopIds, onlyPath, searchResult.matchedIds, searchResult.neighborIds],
  );

  const handleTriggerNode = useCallback(
    (node: SemanticMeshNode, closeAfter = true) => {
      if (node.kind === 'tool' && node.toolId) {
        onSelectToolById(node.toolId);
        if (closeAfter) closeSemanticMesh();
        return;
      }
      if (node.kind === 'command' && node.commandId) {
        onExecuteCommand(node.commandId);
        if (closeAfter) closeSemanticMesh();
        return;
      }
      if (node.kind === 'legend' && node.legendId) {
        toggleActiveLegendId(node.legendId, false);
        setSelectedLegends((prev) =>
          prev.length === 1 && prev[0] === node.legendId ? [] : [node.legendId!],
        );
        setFocusNodeId(node.id);
        return;
      }
      setFocusNodeId(node.id);
    },
    [onExecuteCommand, onSelectToolById],
  );

  const toggleLegendFilter = (legId: ConstructivistLegendId) => {
    setSelectedLegends((prev) => {
      const next = prev.includes(legId) ? prev.filter((x) => x !== legId) : [...prev, legId];
      setActiveLegendIds(next);
      return next;
    });
  };

  if (!openState.open) return null;

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setOnlyPath(false);
  };

  return (
    <div
      data-testid="semantic-mesh-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="网状搜索与标签关系图谱"
      className="fixed inset-0 z-[120] cst-mesh-grid text-[#EFECE4] flex flex-col select-none"
    >
      {/* Top Constructivist Header Bar */}
      <header className="shrink-0 h-12 px-4 border-b border-[#2E3136] bg-[#141517] flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 shrink-0">
          <span className="w-6 h-6 bg-[#D63F2E] text-[#141517] flex items-center justify-center font-bold shrink-0">
            <Network className="w-3.5 h-3.5" />
          </span>
          <div className="flex items-baseline gap-2">
            <h2 className="font-display text-sm font-semibold tracking-wide text-[#EFECE4] whitespace-nowrap">
              网状搜索与标签图谱
            </h2>
            <span className="font-mono-tabular text-[10px] text-[#9A9890] whitespace-nowrap">
              {graph.nodes.length} 节点 · {graph.edges.length} 关系边
            </span>
          </div>
        </div>

        {/* Center Search Input */}
        <div className="flex-1 max-w-md flex items-center h-8 px-2.5 border border-[#46494F] bg-[#1B1D20] focus-within:border-[#EFECE4]">
          <Search className="w-3.5 h-3.5 text-[#9A9890] shrink-0" />
          <input
            ref={searchInputRef}
            type="text"
            data-testid="semantic-mesh-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && searchResult.rankedNodes.length > 0) {
                const target = focusNode ?? searchResult.rankedNodes[0];
                handleTriggerNode(target, target.kind === 'tool' || target.kind === 'command');
              }
            }}
            placeholder="搜索工具、命令、快捷键或标签（空格多词组合）…"
            className="flex-1 min-w-0 px-2 bg-transparent text-xs text-[#EFECE4] placeholder:text-[#9A9890] outline-none"
          />
          {query && (
            <button
              type="button"
              data-mesh-control="true"
              aria-label="清空搜索"
              onClick={() => setQuery('')}
              className="w-5 h-5 flex items-center justify-center text-[#9A9890] hover:text-[#EFECE4] cursor-pointer"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            data-mesh-control="true"
            aria-pressed={onlyPath}
            onClick={() => setOnlyPath((v) => !v)}
            className={`h-7 px-2.5 border text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap ${
              onlyPath
                ? 'border-[#EFECE4] bg-[#EFECE4] text-[#141517] font-semibold'
                : 'border-[#2E3136] bg-[#1B1D20] text-[#EFECE4] hover:border-[#46494F]'
            }`}
          >
            <Compass className="w-3 h-3" />
            <span>仅看高亮路径</span>
          </button>
          <button
            type="button"
            data-mesh-control="true"
            onClick={resetView}
            title="重置缩放与视角"
            className="h-7 px-2 border border-[#2E3136] bg-[#1B1D20] hover:border-[#46494F] text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-3 h-3" />
            <span>重置视图</span>
          </button>
          <button
            type="button"
            data-mesh-control="true"
            data-testid="semantic-mesh-close-btn"
            onClick={() => closeSemanticMesh()}
            aria-label="关闭关系图谱"
            className="h-7 px-2.5 border border-[#46494F] bg-[#1B1D20] hover:bg-[#D63F2E] hover:border-[#D63F2E] text-[11px] flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <X className="w-3.5 h-3.5" />
            <span>关闭</span>
          </button>
        </div>
      </header>

      {/* Secondary Legend Filter Rail */}
      <div className="shrink-0 h-9 px-4 border-b border-[#2E3136] bg-[#17191C] flex items-center justify-between gap-4 overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0">
          <span className="text-[10.5px] text-[#9A9890] mr-1 whitespace-nowrap">色标聚焦</span>
          {CONSTRUCTIVIST_LEGENDS.map((leg) => {
            const active = selectedLegends.includes(leg.id);
            return (
              <button
                key={leg.id}
                type="button"
                data-legend-chip="true"
                data-mesh-control="true"
                aria-pressed={active}
                onClick={() => toggleLegendFilter(leg.id)}
                style={{
                  borderColor: active ? leg.colorHex : '#2E3136',
                  backgroundColor: active ? leg.colorHex : '#1B1D20',
                  color: active ? '#141517' : '#EFECE4',
                }}
                className="h-6 px-2 border text-[10.5px] flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 font-medium"
              >
                <ConstructivistGlyph
                  kind={leg.glyph}
                  color={active ? '#141517' : leg.colorHex}
                  className="w-2.5 h-2.5 shrink-0"
                />
                <span>{leg.label}</span>
                <span className={`font-mono-tabular text-[9.5px] ${active ? 'text-[#141517]/75' : 'text-[#9A9890]'}`}>
                  {graph.legendCounts[leg.id]}
                </span>
              </button>
            );
          })}
          {selectedLegends.length > 0 && (
            <button
              type="button"
              data-legend-chip="true"
              data-mesh-control="true"
              onClick={() => {
                setSelectedLegends([]);
                setActiveLegendIds([]);
              }}
              className="h-6 px-2 border border-[#2E3136] bg-[#1B1D20] text-[#9A9890] hover:text-[#EFECE4] text-[10.5px] cursor-pointer whitespace-nowrap"
            >
              清空色标
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 text-[10.5px] text-[#9A9890] font-mono-tabular shrink-0 whitespace-nowrap">
          <span>命中 {searchResult.rankedNodes.length}</span>
          <span aria-hidden="true">·</span>
          <button
            type="button"
            data-mesh-control="true"
            onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
            aria-label="缩小图谱"
            className="w-5 h-5 border border-[#2E3136] bg-[#1B1D20] flex items-center justify-center text-[#EFECE4] cursor-pointer"
          >
            <Minus className="w-3 h-3" />
          </button>
          <span className="w-10 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            data-mesh-control="true"
            onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
            aria-label="放大图谱"
            className="w-5 h-5 border border-[#2E3136] bg-[#1B1D20] flex items-center justify-center text-[#EFECE4] cursor-pointer"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Main Split: Mesh Canvas + Constructivist Inspector */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Interactive Webbed Graph Canvas */}
        <div
          className="flex-1 min-w-0 relative overflow-hidden cursor-grab active:cursor-grabbing"
          onWheel={(e) => {
            e.preventDefault();
            const delta = e.deltaY < 0 ? 0.12 : -0.12;
            setZoom((z) => Math.max(0.55, Math.min(2.2, Number((z + delta).toFixed(2)))));
          }}
          onPointerDown={(e) => {
            if ((e.target as HTMLElement).closest('button, [data-mesh-node="true"]')) return;
            dragRef.current = {
              active: true,
              startX: e.clientX,
              startY: e.clientY,
              ox: pan.x,
              oy: pan.y,
            };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.active) return;
            setPan({
              x: dragRef.current.ox + (e.clientX - dragRef.current.startX),
              y: dragRef.current.oy + (e.clientY - dragRef.current.startY),
            });
          }}
          onPointerUp={() => {
            dragRef.current.active = false;
          }}
          onPointerLeave={() => {
            dragRef.current.active = false;
          }}
        >
          <svg
            viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
            className="w-full h-full block"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
          >
            {/* Subtle architectural reference rings */}
            <g opacity="0.14" stroke="#EFECE4" strokeWidth="1" fill="none">
              <circle cx={VIEW_WIDTH / 2} cy={VIEW_HEIGHT / 2} r={Math.min(VIEW_WIDTH, VIEW_HEIGHT) * 0.11} />
              <circle cx={VIEW_WIDTH / 2} cy={VIEW_HEIGHT / 2} r={Math.min(VIEW_WIDTH, VIEW_HEIGHT) * 0.23} strokeDasharray="4 6" />
              <circle cx={VIEW_WIDTH / 2} cy={VIEW_HEIGHT / 2} r={Math.min(VIEW_WIDTH, VIEW_HEIGHT) * 0.36} strokeDasharray="2 6" />
              <line x1={VIEW_WIDTH / 2} y1="24" x2={VIEW_WIDTH / 2} y2={VIEW_HEIGHT - 24} />
              <line x1="24" y1={VIEW_HEIGHT / 2} x2={VIEW_WIDTH - 24} y2={VIEW_HEIGHT / 2} />
            </g>

            {/* Semantic Relation Edges */}
            <g>
              {graph.edges.map((edge) => {
                const sPos = positions.get(edge.source);
                const tPos = positions.get(edge.target);
                if (!sPos || !tPos) return null;
                if (!isNodeVisible(edge.source) || !isNodeVisible(edge.target)) return null;

                const isFocusEdge =
                  focusNodeId !== null &&
                  (edge.source === focusNodeId || edge.target === focusNodeId);
                const isSecondHopEdge =
                  focusNodeId !== null &&
                  !isFocusEdge &&
                  (neighborhood.directIds.has(edge.source) || neighborhood.directIds.has(edge.target)) &&
                  (neighborhood.directIds.has(edge.source) || neighborhood.secondHopIds.has(edge.source)) &&
                  (neighborhood.directIds.has(edge.target) || neighborhood.secondHopIds.has(edge.target));
                const isSearchEdge =
                  hasFilter &&
                  searchResult.matchedIds.has(edge.source) &&
                  searchResult.matchedIds.has(edge.target);

                const active = isFocusEdge || isSearchEdge;
                const legColor = CONSTRUCTIVIST_LEGEND_MAP[edge.legendId].colorHex;
                const stroke = active ? legColor : isSecondHopEdge ? '#EFECE4' : '#6A6962';
                const opacity = active
                  ? 0.92
                  : isSecondHopEdge
                    ? 0.35
                    : focusNodeId || hasFilter
                      ? 0.08
                      : edge.kind === 'co_occurrence'
                        ? 0.36
                        : 0.19;

                return (
                  <line
                    key={edge.id}
                    x1={sPos.x}
                    y1={sPos.y}
                    x2={tPos.x}
                    y2={tPos.y}
                    stroke={stroke}
                    strokeWidth={active ? 1.8 : edge.kind === 'co_occurrence' ? 1.2 : 0.8}
                    strokeDasharray={edge.kind === 'co_occurrence' ? '4 3' : undefined}
                    opacity={opacity}
                  />
                );
              })}
            </g>

            {/* Nodes */}
            <g>
              {graph.nodes.map((node) => {
                const pos = positions.get(node.id);
                if (!pos || !isNodeVisible(node.id)) return null;
                const leg = CONSTRUCTIVIST_LEGEND_MAP[node.primaryLegend];
                const isFocus = focusNodeId === node.id;
                const isDirect = neighborhood.directIds.has(node.id);
                const isMatched = !hasFilter || searchResult.matchedIds.has(node.id);
                const isNeighborHit = hasFilter && searchResult.neighborIds.has(node.id);
                const lit =
                  isFocus ||
                  isDirect ||
                  (hasFilter && isMatched) ||
                  (!focusNodeId && !hasFilter && (node.kind === 'legend' || node.kind === 'tag'));
                const opacity = isFocus
                  ? 1
                  : isDirect || (hasFilter && isMatched)
                    ? 0.96
                    : isNeighborHit || neighborhood.secondHopIds.has(node.id)
                      ? 0.62
                      : focusNodeId || hasFilter
                        ? 0.18
                        : 0.78;

                const showLabel =
                  node.kind === 'legend' ||
                  node.kind === 'tag' ||
                  isFocus ||
                  isDirect ||
                  (hasFilter && isMatched && searchResult.rankedNodes.length <= 28);

                const r = isFocus ? pos.radius + 4 : pos.radius;

                return (
                  <g
                    key={node.id}
                    data-mesh-node="true"
                    transform={`translate(${pos.x}, ${pos.y})`}
                    opacity={opacity}
                    className="cursor-pointer"
                    onClick={() => setFocusNodeId(node.id)}
                    onDoubleClick={() => handleTriggerNode(node, true)}
                  >
                    {node.kind === 'legend' ? (
                      <>
                        <rect
                          x={-r}
                          y={-r}
                          width={r * 2}
                          height={r * 2}
                          fill={lit || isFocus ? leg.colorHex : '#1B1D20'}
                          stroke={isFocus ? '#EFECE4' : leg.colorHex}
                          strokeWidth={isFocus ? 2.6 : 1.5}
                        />
                        <text
                          y="4"
                          textAnchor="middle"
                          fontSize="11.5"
                          fontWeight="700"
                          fill={lit || isFocus ? '#141517' : '#EFECE4'}
                        >
                          {node.shortLabel}
                        </text>
                      </>
                    ) : node.kind === 'tag' ? (
                      <>
                        <polygon
                          points={`0,${-r} ${r},0 0,${r} ${-r},0`}
                          fill={isFocus ? '#EFECE4' : lit ? '#23262A' : '#1B1D20'}
                          stroke={isFocus ? leg.colorHex : lit ? leg.colorHex : '#46494F'}
                          strokeWidth={isFocus ? 2.4 : 1.3}
                        />
                        <text
                          y={r + 13}
                          textAnchor="middle"
                          fontSize="10"
                          fill={isFocus ? '#EFECE4' : '#CFCBC0'}
                        >
                          {node.shortLabel}
                        </text>
                      </>
                    ) : node.kind === 'tool' ? (
                      <>
                        <circle
                          r={r}
                          fill={isFocus ? '#EFECE4' : hasFilter && isMatched ? leg.colorHex : '#1B1D20'}
                          stroke={isFocus || lit ? leg.colorHex : '#5C5B55'}
                          strokeWidth={isFocus ? 2.4 : 1.3}
                        />
                        {showLabel && (
                          <text
                            y={r + 11}
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="#EFECE4"
                          >
                            {node.shortLabel}
                          </text>
                        )}
                      </>
                    ) : (
                      <>
                        <rect
                          x={-r * 0.85}
                          y={-r * 0.85}
                          width={r * 1.7}
                          height={r * 1.7}
                          fill={isFocus ? '#EFECE4' : hasFilter && isMatched ? leg.colorHex : '#1B1D20'}
                          stroke={isFocus || lit ? leg.colorHex : '#46494F'}
                          strokeWidth={isFocus ? 2.2 : 1.1}
                        />
                        {showLabel && (
                          <text
                            y={r + 11}
                            textAnchor="middle"
                            fontSize="9"
                            fill="#CFCBC0"
                          >
                            {node.shortLabel}
                          </text>
                        )}
                      </>
                    )}
                  </g>
                );
              })}
            </g>
          </svg>

          {/* Subtle Bottom Legend Key */}
          <div className="pointer-events-none absolute left-4 bottom-3 flex items-center gap-4 text-[10px] text-[#9A9890] font-mono-tabular">
            <span>方块 · 色标锚点</span>
            <span>菱形 · 标签节点</span>
            <span>圆点 · 工具节点</span>
            <span>小方 · 工作台命令</span>
            <span>单击检视 / 双击执行</span>
          </div>
        </div>

        {/* Right Constructivist Detail & Quick-Jump Panel */}
        <aside className="w-[300px] shrink-0 border-l border-[#2E3136] bg-[#181A1E] flex flex-col min-h-0">
          {focusNode ? (
            <div className="flex flex-col h-full min-h-0">
              <div className="p-4 border-b border-[#2E3136] space-y-2.5 shrink-0">
                <div className="flex items-center justify-between text-[10px] text-[#9A9890]">
                  <span>
                    {focusNode.kind === 'legend'
                      ? '功能色标锚点'
                      : focusNode.kind === 'tag'
                        ? '语义标签'
                        : focusNode.kind === 'tool'
                          ? '交互工具'
                          : '工作台命令'}
                    {focusNode.shortcut ? ` · ${focusNode.shortcut}` : ''}
                  </span>
                  <button
                    type="button"
                    data-mesh-control="true"
                    onClick={() => setFocusNodeId(null)}
                    className="text-[#9A9890] hover:text-[#EFECE4] cursor-pointer"
                  >
                    返回列表
                  </button>
                </div>

                <h3 className="font-display text-base font-semibold text-[#EFECE4] leading-snug">
                  {focusNode.label}
                </h3>
                <p className="text-xs text-[#B6B3AA] leading-relaxed">{focusNode.desc}</p>

                <div className="flex flex-wrap items-center gap-1.5 pt-1">
                  {focusNode.legendIds.map((lid) => {
                    const spec = CONSTRUCTIVIST_LEGEND_MAP[lid];
                    return (
                      <button
                        key={lid}
                        type="button"
                        data-legend-chip="true"
                        data-mesh-control="true"
                        onClick={() => toggleActiveLegendId(lid, false)}
                        style={{ borderColor: spec.colorHex, color: spec.colorHex }}
                        className="h-5 px-1.5 border bg-[#141517] text-[10px] flex items-center gap-1 cursor-pointer"
                      >
                        <ConstructivistGlyph kind={spec.glyph} color={spec.colorHex} className="w-2 h-2" />
                        <span>{spec.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-1.5 pt-1">
                  {(focusNode.kind === 'tool' || focusNode.kind === 'command') && (
                    <button
                      type="button"
                      data-mesh-control="true"
                      onClick={() => handleTriggerNode(focusNode, true)}
                      className="flex-1 h-8 bg-[#EFECE4] text-[#141517] hover:bg-[#D99B26] text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    >
                      <span>{focusNode.kind === 'tool' ? '切换至此工具' : '执行此命令'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <button
                    type="button"
                    data-mesh-control="true"
                    onClick={() => {
                      setActiveLegendIds(focusNode.legendIds);
                      setSelectedLegends([...focusNode.legendIds]);
                    }}
                    className="h-8 px-2.5 border border-[#46494F] bg-[#1B1D20] hover:border-[#EFECE4] text-[11px] text-[#EFECE4] flex items-center gap-1 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3 h-3" />
                    <span>点亮色标</span>
                  </button>
                </div>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-1">
                <div className="text-[10.5px] text-[#9A9890] px-1 pb-1">
                  直连邻居（{focusNeighbors.length}）
                </div>
                {focusNeighbors.map((nb) => {
                  const leg = CONSTRUCTIVIST_LEGEND_MAP[nb.primaryLegend];
                  return (
                    <button
                      key={nb.id}
                      type="button"
                      data-mesh-control="true"
                      onClick={() => setFocusNodeId(nb.id)}
                      className="w-full px-2 py-1.5 border border-[#2E3136] bg-[#141517] hover:border-[#EFECE4] flex items-center justify-between gap-2 text-left cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <ConstructivistGlyph kind={leg.glyph} color={leg.colorHex} className="w-2.5 h-2.5" />
                        <span className="text-xs text-[#EFECE4] truncate">{nb.label}</span>
                      </span>
                      <span className="text-[9.5px] text-[#9A9890] shrink-0">
                        {nb.kind === 'tool'
                          ? '工具'
                          : nb.kind === 'command'
                            ? '命令'
                            : nb.kind === 'tag'
                              ? '标签'
                              : '色标'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-col h-full min-h-0">
              <div className="px-3.5 py-2.5 border-b border-[#2E3136] flex items-center justify-between shrink-0">
                <span className="text-xs font-semibold text-[#EFECE4]">
                  {hasFilter ? `检索结果（${searchResult.rankedNodes.length}）` : '全部索引节点'}
                </span>
                {hasFilter && (
                  <button
                    type="button"
                    data-mesh-control="true"
                    onClick={() => {
                      setQuery('');
                      setSelectedLegends([]);
                    }}
                    className="text-[10.5px] text-[#9A9890] hover:text-[#EFECE4] cursor-pointer"
                  >
                    清空筛选
                  </button>
                )}
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto p-2 space-y-1">
                {searchResult.rankedNodes.length === 0 ? (
                  <div className="p-4 text-center space-y-2">
                    <div className="text-xs text-[#9A9890]">未找到匹配的节点</div>
                    <button
                      type="button"
                      data-mesh-control="true"
                      onClick={() => {
                        setQuery('');
                        setSelectedLegends([]);
                      }}
                      className="h-7 px-3 border border-[#46494F] bg-[#1B1D20] text-xs text-[#EFECE4] cursor-pointer"
                    >
                      恢复全网视图
                    </button>
                  </div>
                ) : (
                  searchResult.rankedNodes.slice(0, 60).map((node) => {
                    const leg = CONSTRUCTIVIST_LEGEND_MAP[node.primaryLegend];
                    return (
                      <button
                        key={node.id}
                        type="button"
                        data-mesh-control="true"
                        onClick={() => setFocusNodeId(node.id)}
                        onDoubleClick={() => handleTriggerNode(node, true)}
                        className="w-full px-2 py-1.5 border border-[#2E3136] bg-[#141517] hover:border-[#EFECE4] flex items-center justify-between gap-2 text-left cursor-pointer"
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <ConstructivistGlyph kind={leg.glyph} color={leg.colorHex} className="w-2.5 h-2.5" />
                          <span className="text-[11.5px] text-[#EFECE4] truncate">{node.label}</span>
                        </span>
                        <span className="font-mono-tabular text-[9.5px] text-[#9A9890] shrink-0">
                          {node.shortcut ??
                            (node.kind === 'tool'
                              ? '工具'
                              : node.kind === 'command'
                                ? '命令'
                                : node.kind === 'tag'
                                  ? '标签'
                                  : '色标')}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
