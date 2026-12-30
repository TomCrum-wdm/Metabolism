import {
  classifyConstructivistGroups,
  CONSTRUCTIVIST_LEGEND_MAP,
  CONSTRUCTIVIST_LEGENDS,
  ConstructivistLegendId,
} from './buttonColorMarkers';
import {
  STUDIO_COMMAND_CATALOG,
  STUDIO_COMMAND_CATEGORIES,
  StudioCommandCategory,
  StudioCommandDescriptor,
} from './studioWorkspace';
import {
  getToolCategoryTags,
  PlanetToolDef,
  TOOL_CATEGORY_TAG_MAP,
  TOOL_CATEGORY_TAGS,
  ToolCategoryTag,
} from './toolRegistry';

export type SemanticNodeKind = 'legend' | 'tag' | 'tool' | 'command';

export type SemanticEdgeKind =
  | 'legend_member'
  | 'has_tag'
  | 'co_occurrence'
  | 'related_action';

export interface SemanticMeshNode {
  readonly id: string;
  readonly kind: SemanticNodeKind;
  readonly label: string;
  readonly shortLabel: string;
  readonly desc: string;
  readonly shortcut?: string;
  readonly legendIds: ReadonlyArray<ConstructivistLegendId>;
  readonly primaryLegend: ConstructivistLegendId;
  readonly tags: ReadonlyArray<string>;
  readonly keywords: string;
  readonly degree: number;
  readonly toolId?: string;
  readonly commandId?: string;
  readonly legendId?: ConstructivistLegendId;
  readonly tagId?: string;
}

export interface SemanticMeshEdge {
  readonly id: string;
  readonly source: string;
  readonly target: string;
  readonly kind: SemanticEdgeKind;
  readonly weight: number;
  readonly legendId: ConstructivistLegendId;
}

export interface SemanticMeshGraph {
  readonly nodes: ReadonlyArray<SemanticMeshNode>;
  readonly nodeMap: ReadonlyMap<string, SemanticMeshNode>;
  readonly edges: ReadonlyArray<SemanticMeshEdge>;
  readonly adjacency: ReadonlyMap<string, ReadonlyArray<{ neighborId: string; edge: SemanticMeshEdge }>>;
  readonly legendCounts: Record<ConstructivistLegendId, number>;
}

const TOOL_TAG_TO_LEGEND: Record<ToolCategoryTag, ConstructivistLegendId> = {
  destroy: 'destroy',
  create: 'create',
  play: 'sim',
  cosmos_scale: 'nav',
  planet_scale: 'create',
  probe: 'probe',
};

const CMD_CAT_TO_LEGEND: Record<StudioCommandCategory, ConstructivistLegendId> = {
  start: 'system',
  edit: 'system',
  view: 'nav',
  modeling: 'create',
  render: 'probe',
  geology: 'sim',
  window: 'system',
  help: 'probe',
};

function mapToolToLegends(tool: PlanetToolDef): ConstructivistLegendId[] {
  const tags = getToolCategoryTags(tool);
  const out: ConstructivistLegendId[] = [];
  for (const tag of tags) {
    const leg = TOOL_TAG_TO_LEGEND[tag];
    if (leg && !out.includes(leg)) out.push(leg);
  }
  const classified = classifyConstructivistGroups({
    testId: `tool-${tool.id}`,
    title: tool.desc,
    text: tool.name,
  });
  for (const g of classified) {
    if (!out.includes(g) && out.length < 3) out.push(g);
  }
  return out.length > 0 ? out : ['system'];
}

function mapCommandToLegends(cmd: StudioCommandDescriptor): ConstructivistLegendId[] {
  const out: ConstructivistLegendId[] = [CMD_CAT_TO_LEGEND[cmd.category]];
  const classified = classifyConstructivistGroups({
    testId: cmd.id,
    title: cmd.desc,
    text: cmd.label,
  });
  for (const g of classified) {
    if (!out.includes(g) && out.length < 3) out.push(g);
  }
  return out;
}

export function buildSemanticMeshGraph(
  tools: ReadonlyArray<PlanetToolDef>,
  commands: ReadonlyArray<StudioCommandDescriptor> = STUDIO_COMMAND_CATALOG,
): SemanticMeshGraph {
  const rawNodes: Array<Omit<SemanticMeshNode, 'degree'>> = [];
  const edges: SemanticMeshEdge[] = [];
  const edgeKeys = new Set<string>();
  const legendCounts: Record<ConstructivistLegendId, number> = {
    destroy: 0,
    create: 0,
    sim: 0,
    nav: 0,
    probe: 0,
    system: 0,
  };

  const addEdge = (
    source: string,
    target: string,
    kind: SemanticEdgeKind,
    weight: number,
    legendId: ConstructivistLegendId,
  ) => {
    if (source === target) return;
    const key = source < target ? `${source}|${target}` : `${target}|${source}`;
    if (edgeKeys.has(key)) return;
    edgeKeys.add(key);
    edges.push({ id: `${kind}:${key}`, source, target, kind, weight, legendId });
  };

  // 1. Six Constructivist Legend Anchor Nodes
  for (const leg of CONSTRUCTIVIST_LEGENDS) {
    rawNodes.push({
      id: `legend:${leg.id}`,
      kind: 'legend',
      label: leg.label,
      shortLabel: leg.shortLabel,
      desc: leg.desc,
      legendIds: [leg.id],
      primaryLegend: leg.id,
      tags: [],
      keywords: `${leg.id} ${leg.label} ${leg.shortLabel} ${leg.desc} 色标 构成`.toLowerCase(),
      legendId: leg.id,
    });
  }

  // 2. Tool Category Tag Nodes
  for (const tag of TOOL_CATEGORY_TAGS) {
    const leg = TOOL_TAG_TO_LEGEND[tag.id];
    const nodeId = `tag:${tag.id}`;
    rawNodes.push({
      id: nodeId,
      kind: 'tag',
      label: tag.label,
      shortLabel: tag.shortLabel,
      desc: tag.desc,
      legendIds: [leg],
      primaryLegend: leg,
      tags: [tag.id],
      keywords: `${tag.id} ${tag.label} ${tag.shortLabel} ${tag.desc}`.toLowerCase(),
      tagId: tag.id,
    });
    addEdge(`legend:${leg}`, nodeId, 'legend_member', 3, leg);
  }

  // 3. Command Category Tag Nodes
  for (const cat of STUDIO_COMMAND_CATEGORIES) {
    const leg = CMD_CAT_TO_LEGEND[cat.id];
    const nodeId = `tag:cmd_${cat.id}`;
    rawNodes.push({
      id: nodeId,
      kind: 'tag',
      label: cat.label,
      shortLabel: cat.label.slice(0, 2),
      desc: `工作台命令分组：${cat.label}`,
      legendIds: [leg],
      primaryLegend: leg,
      tags: [`cmd_${cat.id}`],
      keywords: `${cat.id} ${cat.label} 命令 工作台`.toLowerCase(),
      tagId: `cmd_${cat.id}`,
    });
    addEdge(`legend:${leg}`, nodeId, 'legend_member', 2.5, leg);
  }

  // 4. All Tool Nodes + Co-occurrence matrix
  const coOccur = new Map<string, number>();
  for (const tool of tools) {
    const tTags = getToolCategoryTags(tool);
    const legs = mapToolToLegends(tool);
    const primary = legs[0];
    const nodeId = `tool:${tool.id}`;
    for (const l of legs) legendCounts[l] += 1;

    rawNodes.push({
      id: nodeId,
      kind: 'tool',
      label: tool.name,
      shortLabel: tool.name.slice(0, 6),
      desc: tool.desc,
      shortcut: tool.keyHint,
      legendIds: legs,
      primaryLegend: primary,
      tags: tTags,
      keywords: `${tool.id} ${tool.name} ${tool.desc} ${tool.keyHint ?? ''} ${tTags
        .map((tid) => TOOL_CATEGORY_TAG_MAP[tid].label)
        .join(' ')} ${legs.map((lid) => CONSTRUCTIVIST_LEGEND_MAP[lid].label).join(' ')}`.toLowerCase(),
      toolId: tool.id,
    });

    for (const tid of tTags) {
      addEdge(nodeId, `tag:${tid}`, 'has_tag', 1.5, TOOL_TAG_TO_LEGEND[tid]);
    }
    if (legs.length > 0 && tTags.length === 0) {
      addEdge(nodeId, `legend:${primary}`, 'legend_member', 1, primary);
    }

    for (let i = 0; i < tTags.length; i++) {
      for (let j = i + 1; j < tTags.length; j++) {
        const a = `tag:${tTags[i]}`;
        const b = `tag:${tTags[j]}`;
        const k = a < b ? `${a}|${b}` : `${b}|${a}`;
        coOccur.set(k, (coOccur.get(k) ?? 0) + 1);
      }
    }
  }

  coOccur.forEach((weight, pairKey) => {
    const [a, b] = pairKey.split('|');
    const aTag = a.replace('tag:', '') as ToolCategoryTag;
    addEdge(a, b, 'co_occurrence', Math.min(4, 1 + weight * 0.25), TOOL_TAG_TO_LEGEND[aTag] ?? 'system');
  });

  // 5. Cross-link semantic command categories to tool categories
  const crossLinks: ReadonlyArray<[string, string, ConstructivistLegendId]> = [
    ['tag:cmd_modeling', 'tag:create', 'create'],
    ['tag:cmd_modeling', 'tag:destroy', 'destroy'],
    ['tag:cmd_geology', 'tag:planet_scale', 'sim'],
    ['tag:cmd_view', 'tag:cosmos_scale', 'nav'],
    ['tag:cmd_render', 'tag:probe', 'probe'],
    ['tag:cmd_help', 'tag:probe', 'probe'],
  ];
  for (const [a, b, leg] of crossLinks) {
    addEdge(a, b, 'co_occurrence', 1.8, leg);
  }

  // 6. All Studio Command Nodes
  for (const cmd of commands) {
    const legs = mapCommandToLegends(cmd);
    const primary = legs[0];
    const nodeId = `cmd:${cmd.id}`;
    for (const l of legs) legendCounts[l] += 1;

    rawNodes.push({
      id: nodeId,
      kind: 'command',
      label: cmd.label,
      shortLabel: cmd.shortLabel,
      desc: cmd.desc,
      shortcut: cmd.shortcut,
      legendIds: legs,
      primaryLegend: primary,
      tags: [`cmd_${cmd.category}`],
      keywords: `${cmd.id} ${cmd.label} ${cmd.shortLabel} ${cmd.desc} ${cmd.shortcut ?? ''} ${legs
        .map((lid) => CONSTRUCTIVIST_LEGEND_MAP[lid].label)
        .join(' ')}`.toLowerCase(),
      commandId: cmd.id,
    });

    addEdge(nodeId, `tag:cmd_${cmd.category}`, 'has_tag', 1.2, CMD_CAT_TO_LEGEND[cmd.category]);
    for (const extraLeg of legs) {
      if (extraLeg !== CMD_CAT_TO_LEGEND[cmd.category]) {
        addEdge(nodeId, `legend:${extraLeg}`, 'related_action', 0.9, extraLeg);
      }
    }
  }

  // Compute adjacency & degree
  const adjTemp = new Map<string, Array<{ neighborId: string; edge: SemanticMeshEdge }>>();
  for (const n of rawNodes) adjTemp.set(n.id, []);
  for (const edge of edges) {
    adjTemp.get(edge.source)?.push({ neighborId: edge.target, edge });
    adjTemp.get(edge.target)?.push({ neighborId: edge.source, edge });
  }

  const nodes: SemanticMeshNode[] = rawNodes.map((n) => ({
    ...n,
    degree: adjTemp.get(n.id)?.length ?? 0,
  }));
  const nodeMap = new Map<string, SemanticMeshNode>();
  for (const n of nodes) nodeMap.set(n.id, n);

  return {
    nodes,
    nodeMap,
    edges,
    adjacency: adjTemp,
    legendCounts,
  };
}

export function getRelatedTagsForSelection(
  tools: ReadonlyArray<PlanetToolDef>,
  selectedTags: ReadonlyArray<ToolCategoryTag>,
  limit = 6,
): Array<{ tagId: ToolCategoryTag; sharedCount: number; totalCount: number }> {
  const totalMap = new Map<ToolCategoryTag, number>();
  const sharedMap = new Map<ToolCategoryTag, number>();
  for (const tag of TOOL_CATEGORY_TAGS) {
    totalMap.set(tag.id, 0);
    sharedMap.set(tag.id, 0);
  }
  const selectedSet = new Set<ToolCategoryTag>(selectedTags);

  for (const tool of tools) {
    const tTags = getToolCategoryTags(tool);
    for (const tid of tTags) {
      totalMap.set(tid, (totalMap.get(tid) ?? 0) + 1);
    }
    if (selectedSet.size > 0 && tTags.some((tid) => selectedSet.has(tid))) {
      for (const tid of tTags) {
        if (!selectedSet.has(tid)) {
          sharedMap.set(tid, (sharedMap.get(tid) ?? 0) + 1);
        }
      }
    }
  }

  const list = TOOL_CATEGORY_TAGS
    .filter((tag) => !selectedSet.has(tag.id))
    .map((tag) => ({
      tagId: tag.id,
      sharedCount: sharedMap.get(tag.id) ?? 0,
      totalCount: totalMap.get(tag.id) ?? 0,
    }))
    .filter((item) => (selectedSet.size === 0 ? item.totalCount > 0 : item.sharedCount > 0))
    .sort((a, b) => b.sharedCount - a.sharedCount || b.totalCount - a.totalCount);

  return list.slice(0, limit);
}

export function searchSemanticMesh(
  graph: SemanticMeshGraph,
  query: string,
  legendFilter: ReadonlyArray<ConstructivistLegendId> = [],
): {
  matchedIds: Set<string>;
  neighborIds: Set<string>;
  rankedNodes: SemanticMeshNode[];
} {
  const q = query.trim().toLowerCase();
  const tokens = q ? q.split(/\s+/).filter(Boolean) : [];
  const legSet = new Set<ConstructivistLegendId>(legendFilter);

  const scored: Array<{ node: SemanticMeshNode; score: number }> = [];
  for (const node of graph.nodes) {
    if (legSet.size > 0 && !node.legendIds.some((lid) => legSet.has(lid))) {
      continue;
    }
    if (tokens.length === 0) {
      const base =
        node.kind === 'legend' ? 40 : node.kind === 'tag' ? 30 : node.kind === 'tool' ? 20 : 10;
      scored.push({ node, score: base + Math.min(8, node.degree * 0.2) });
      continue;
    }
    const labelLower = node.label.toLowerCase();
    const shortLower = node.shortLabel.toLowerCase();
    const shortcutLower = (node.shortcut ?? '').toLowerCase();
    let score = 0;
    let allHit = true;
    for (const tk of tokens) {
      if (labelLower === tk || shortLower === tk || shortcutLower === tk) {
        score += 120;
      } else if (labelLower.includes(tk) || shortLower.includes(tk)) {
        score += 65;
      } else if (shortcutLower && shortcutLower.includes(tk)) {
        score += 55;
      } else if (node.keywords.includes(tk)) {
        score += 24;
      } else {
        allHit = false;
        break;
      }
    }
    if (allHit && score > 0) {
      const kindBonus = node.kind === 'tool' ? 12 : node.kind === 'legend' ? 10 : node.kind === 'tag' ? 8 : 5;
      scored.push({ node, score: score + kindBonus });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.node.label.localeCompare(b.node.label));
  const matchedIds = new Set<string>(scored.map((s) => s.node.id));
  const neighborIds = new Set<string>();
  if (tokens.length > 0 || legSet.size > 0) {
    for (const mid of matchedIds) {
      const adj = graph.adjacency.get(mid) ?? [];
      for (const { neighborId } of adj) {
        if (!matchedIds.has(neighborId)) {
          neighborIds.add(neighborId);
        }
      }
    }
  }

  return {
    matchedIds,
    neighborIds,
    rankedNodes: scored.map((s) => s.node),
  };
}

export function getSemanticNeighborhood(
  graph: SemanticMeshGraph,
  focusNodeId: string | null,
): {
  directIds: Set<string>;
  secondHopIds: Set<string>;
} {
  const directIds = new Set<string>();
  const secondHopIds = new Set<string>();
  if (!focusNodeId || !graph.nodeMap.has(focusNodeId)) {
    return { directIds, secondHopIds };
  }
  const firstAdj = graph.adjacency.get(focusNodeId) ?? [];
  for (const { neighborId } of firstAdj) {
    directIds.add(neighborId);
  }
  for (const mid of directIds) {
    const secondAdj = graph.adjacency.get(mid) ?? [];
    for (const { neighborId } of secondAdj) {
      if (neighborId !== focusNodeId && !directIds.has(neighborId)) {
        secondHopIds.add(neighborId);
      }
    }
  }
  return { directIds, secondHopIds };
}

export interface PositionedMeshNode {
  readonly node: SemanticMeshNode;
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/**
 * Deterministic Constructivist Radial-Sector Layout:
 * - Ring 0 (inner hexagon): 6 Legend Anchors
 * - Ring 1 (mid ring): Tool & Command Category Tags placed inside their owning legend sector
 * - Ring 2 & 3 (outer precision arcs): Tools & Commands distributed evenly per sector
 * Zero idle animation loop, zero overlap jitter, crisp architectural symmetry.
 */
export function computeConstructivistMeshLayout(
  graph: SemanticMeshGraph,
  width = 1280,
  height = 820,
): Map<string, PositionedMeshNode> {
  const cx = width * 0.5;
  const cy = height * 0.5;
  const baseR = Math.min(width, height) * 0.44;
  const positions = new Map<string, PositionedMeshNode>();

  const sectorCount = CONSTRUCTIVIST_LEGENDS.length;
  const sectorSpan = (Math.PI * 2) / sectorCount;
  const legendAngles = new Map<ConstructivistLegendId, number>();

  CONSTRUCTIVIST_LEGENDS.forEach((leg, idx) => {
    const angle = -Math.PI / 2 + idx * sectorSpan;
    legendAngles.set(leg.id, angle);
    const r = baseR * 0.25;
    const node = graph.nodeMap.get(`legend:${leg.id}`);
    if (node) {
      positions.set(node.id, {
        node,
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        radius: 22,
      });
    }
  });

  // Group tags, tools, and commands by primary legend
  const tagsByLeg = new Map<ConstructivistLegendId, SemanticMeshNode[]>();
  const toolsByLeg = new Map<ConstructivistLegendId, SemanticMeshNode[]>();
  const cmdsByLeg = new Map<ConstructivistLegendId, SemanticMeshNode[]>();
  for (const leg of CONSTRUCTIVIST_LEGENDS) {
    tagsByLeg.set(leg.id, []);
    toolsByLeg.set(leg.id, []);
    cmdsByLeg.set(leg.id, []);
  }

  for (const node of graph.nodes) {
    if (node.kind === 'tag') tagsByLeg.get(node.primaryLegend)?.push(node);
    else if (node.kind === 'tool') toolsByLeg.get(node.primaryLegend)?.push(node);
    else if (node.kind === 'command') cmdsByLeg.get(node.primaryLegend)?.push(node);
  }

  const placeArc = (
    items: SemanticMeshNode[],
    centerAngle: number,
    arcSpan: number,
    innerR: number,
    outerR: number,
    nodeRadius: number,
    maxPerRing: number,
  ) => {
    if (items.length === 0) return;
    const rings = Math.max(1, Math.ceil(items.length / maxPerRing));
    for (let i = 0; i < items.length; i++) {
      const ringIdx = i % rings;
      const inRingIdx = Math.floor(i / rings);
      const countInRing = Math.ceil((items.length - ringIdx) / rings);
      const t = countInRing <= 1 ? 0.5 : inRingIdx / (countInRing - 1);
      const angle = centerAngle - arcSpan * 0.5 + t * arcSpan;
      const r =
        rings === 1 ? innerR : innerR + (outerR - innerR) * (ringIdx / Math.max(1, rings - 1));
      positions.set(items[i].id, {
        node: items[i],
        x: cx + Math.cos(angle) * r,
        y: cy + Math.sin(angle) * r,
        radius: nodeRadius,
      });
    }
  };

  for (const leg of CONSTRUCTIVIST_LEGENDS) {
    const cAngle = legendAngles.get(leg.id) ?? 0;
    const usableSpan = sectorSpan * 0.82;
    placeArc(tagsByLeg.get(leg.id) ?? [], cAngle, usableSpan * 0.72, baseR * 0.52, baseR * 0.52, 13, 8);
    placeArc(toolsByLeg.get(leg.id) ?? [], cAngle, usableSpan, baseR * 0.72, baseR * 0.90, 9.5, 11);
    placeArc(cmdsByLeg.get(leg.id) ?? [], cAngle, usableSpan, baseR * 1.02, baseR * 1.24, 8, 13);
  }

  return positions;
}

// Global open-state store so any rail/toolbar/shortcut opens the exact same Mesh Overlay
export interface SemanticMeshOpenState {
  readonly open: boolean;
  readonly initialQuery: string;
  readonly focusNodeId: string | null;
}

let meshOpenState: SemanticMeshOpenState = {
  open: false,
  initialQuery: '',
  focusNodeId: null,
};
const meshOpenListeners = new Set<() => void>();

export function getSemanticMeshOpenState(): SemanticMeshOpenState {
  return meshOpenState;
}

export function openSemanticMesh(initialQuery = '', focusNodeId: string | null = null): void {
  meshOpenState = { open: true, initialQuery, focusNodeId };
  meshOpenListeners.forEach((fn) => fn());
}

export function closeSemanticMesh(): void {
  if (!meshOpenState.open) return;
  meshOpenState = { ...meshOpenState, open: false };
  meshOpenListeners.forEach((fn) => fn());
}

export function toggleSemanticMesh(): void {
  if (meshOpenState.open) closeSemanticMesh();
  else openSemanticMesh('', null);
}

export function subscribeSemanticMeshOpen(listener: () => void): () => void {
  meshOpenListeners.add(listener);
  return () => {
    meshOpenListeners.delete(listener);
  };
}
