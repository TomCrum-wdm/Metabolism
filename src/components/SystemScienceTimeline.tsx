import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Download,
  GitBranch,
  Maximize2,
  Minimize2,
  Search,
  ShieldCheck,
  Table2,
  Trash2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ConservationStatus,
  exportEntropyTimelineAsCsv,
  exportLedgerAsJsonl,
  SCIENCE_DOMAIN_META,
  SCIENCE_DOMAINS,
  ScienceDomain,
  ScienceEventRecord,
  SystemScienceSnapshot,
} from '../engine/systemScience';

export interface SystemScienceTimelineProps {
  open: boolean;
  snapshot: SystemScienceSnapshot;
  onRefreshSnapshot?: () => void;
  onClearLedger?: () => void;
  onClose: () => void;
}

type ActiveViewTab = 'timeline' | 'conservation' | 'ledger';

const LABEL_COL_W = 104;
const ENTROPY_LANE_H = 66;
const RESIDUAL_LANE_H = 16;
const SWIMLANE_H = 26;
const RULER_H = 22;

const ENTROPY_CHANNELS_ORDER = [
  { key: 'stellar', label: '恒星辐射', color: '#f59e0b' },
  { key: 'tidal', label: '引力潮汐', color: '#fb923c' },
  { key: 'volcanic', label: '地质热流', color: '#f43f5e' },
  { key: 'atmosphere', label: '大气/潜热', color: '#60a5fa' },
  { key: 'fluid', label: '流体耗散', color: '#38bdf8' },
  { key: 'reaction', label: '化学代谢', color: '#06b6d4' },
  { key: 'life', label: '生命活动', color: '#10b981' },
] as const;

const STATUS_META: Record<ConservationStatus, { label: string; color: string }> = {
  conserved: { label: '守恒合规', color: '#10b981' },
  open_boundary: { label: '开放通量', color: '#38bdf8' },
  warning: { label: '轻微漂移', color: '#f59e0b' },
  violated: { label: '残差越界', color: '#f43f5e' },
};

function formatTimeSec(t: number): string {
  if (!Number.isFinite(t)) return '0.0s';
  if (t < 60) return `${t.toFixed(1)}s`;
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}m${s.toFixed(0).padStart(2, '0')}s`;
}

function formatSci(v: number): string {
  if (!Number.isFinite(v) || v === 0) return '0';
  const av = Math.abs(v);
  if (av >= 0.01 && av < 10000) return v.toFixed(2);
  return v.toExponential(2);
}

function triggerTextDownload(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface PositionedNode {
  x: number;
  y: number;
  event: ScienceEventRecord;
  count: number;
  memberIds: number[];
}

function buildAdjacency(edges: SystemScienceSnapshot['edges']): {
  parents: Map<number, number[]>;
  children: Map<number, number[]>;
} {
  const parents = new Map<number, number[]>();
  const children = new Map<number, number[]>();
  for (const e of edges) {
    const p = parents.get(e.effectId);
    if (p) p.push(e.causeId);
    else parents.set(e.effectId, [e.causeId]);
    const c = children.get(e.causeId);
    if (c) c.push(e.effectId);
    else children.set(e.causeId, [e.effectId]);
  }
  return { parents, children };
}

function collectChain(
  startId: number,
  adj: Map<number, number[]>,
  maxDepth = 14,
): Set<number> {
  const visited = new Set<number>();
  const q: Array<{ id: number; d: number }> = [{ id: startId, d: 0 }];
  while (q.length > 0) {
    const cur = q.shift()!;
    if (cur.d >= maxDepth) continue;
    const nexts = adj.get(cur.id);
    if (!nexts) continue;
    for (const nid of nexts) {
      if (!visited.has(nid)) {
        visited.add(nid);
        q.push({ id: nid, d: cur.d + 1 });
      }
    }
  }
  return visited;
}

export const SystemScienceTimeline: React.FC<SystemScienceTimelineProps> = ({
  open,
  snapshot,
  onClearLedger,
  onClose,
}) => {
  const [tab, setTab] = useState<ActiveViewTab>('timeline');
  const [expanded, setExpanded] = useState<boolean>(false);
  const [liveFollow, setLiveFollow] = useState<boolean>(true);
  const [domainFilter, setDomainFilter] = useState<ScienceDomain | 'all'>('all');
  const [milestonesOnly, setMilestonesOnly] = useState<boolean>(false);
  const [searchText, setSearchText] = useState<string>('');
  const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
  const [hoveredEventId, setHoveredEventId] = useState<number | null>(null);
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null);

  const [fullMinT, fullMaxT] = snapshot.timeRange;
  const fullSpan = Math.max(1, fullMaxT - fullMinT);
  const [viewSpanSec, setViewSpanSec] = useState<number>(Math.max(12, fullSpan));
  const [viewStartSec, setViewStartSec] = useState<number>(fullMinT);

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const hitNodesRef = useRef<PositionedNode[]>([]);
  const dragStateRef = useRef<{
    active: boolean;
    mode: 'main' | 'minimap';
    startX: number;
    origStart: number;
  }>({ active: false, mode: 'main', startX: 0, origStart: 0 });
  const [canvasWidth, setCanvasWidth] = useState<number>(960);

  // Sync live-follow window
  const effSpan = Math.min(Math.max(2, viewSpanSec), Math.max(12, fullSpan));
  const effStart = liveFollow
    ? Math.max(fullMinT, fullMaxT - effSpan)
    : Math.min(Math.max(fullMinT, viewStartSec), Math.max(fullMinT, fullMaxT - effSpan));
  const effEnd = effStart + effSpan;

  useEffect(() => {
    if (!open) return;
    const el = canvasWrapRef.current;
    if (!el) return;
    const updateSize = () => {
      const w = Math.max(320, el.clientWidth);
      setCanvasWidth(w);
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [open, expanded, tab]);

  const { parents: parentAdj, children: childAdj } = useMemo(
    () => buildAdjacency(snapshot.edges),
    [snapshot.edges],
  );

  const eventById = useMemo(() => {
    const m = new Map<number, ScienceEventRecord>();
    for (const e of snapshot.events) m.set(e.id, e);
    return m;
  }, [snapshot.events]);

  const filteredEvents = useMemo(() => {
    return snapshot.events.filter((e) => {
      if (domainFilter !== 'all' && e.domain !== domainFilter) return false;
      if (milestonesOnly && e.severity === 'info') return false;
      if (searchText.trim().length > 0) {
        const q = searchText.trim().toLowerCase();
        if (!e.label.toLowerCase().includes(q) && !String(e.id).includes(q)) return false;
      }
      return true;
    });
  }, [domainFilter, milestonesOnly, searchText, snapshot.events]);

  const activeSpotlightId = hoveredEventId ?? selectedEventId;
  const spotlightAncestors = useMemo(
    () => (activeSpotlightId !== null ? collectChain(activeSpotlightId, parentAdj) : new Set<number>()),
    [activeSpotlightId, parentAdj],
  );
  const spotlightDescendants = useMemo(
    () => (activeSpotlightId !== null ? collectChain(activeSpotlightId, childAdj) : new Set<number>()),
    [activeSpotlightId, childAdj],
  );

  const visibleLanes = useMemo<ReadonlyArray<ScienceDomain>>(
    () => (domainFilter === 'all' ? SCIENCE_DOMAINS : [domainFilter]),
    [domainFilter],
  );

  const totalCanvasH = RULER_H + ENTROPY_LANE_H + RESIDUAL_LANE_H + visibleLanes.length * SWIMLANE_H + 8;

  const focusEventOnTimeline = useCallback(
    (evId: number) => {
      const ev = eventById.get(evId);
      if (!ev) return;
      setSelectedEventId(evId);
      setLiveFollow(false);
      setTab('timeline');
      const nextStart = Math.max(fullMinT, ev.simTimeSec - effSpan * 0.5);
      setViewStartSec(nextStart);
    },
    [effSpan, eventById, fullMinT],
  );

  const handleZoom = useCallback(
    (factor: number, anchorNorm = 0.5) => {
      const nextSpan = Math.min(Math.max(2, effSpan * factor), Math.max(12, fullSpan * 1.05));
      const anchorT = effStart + effSpan * anchorNorm;
      setViewSpanSec(nextSpan);
      if (!liveFollow || factor < 1) {
        setLiveFollow(false);
        setViewStartSec(Math.max(fullMinT, Math.min(fullMaxT - nextSpan, anchorT - nextSpan * anchorNorm)));
      }
    },
    [effSpan, effStart, fullMaxT, fullMinT, liveFollow],
  );

  // Render Overview Minimap Canvas
  useEffect(() => {
    if (!open || tab !== 'timeline') return;
    const canvas = minimapCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(200, canvasWidth);
    const h = 30;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = '#06080d';
    ctx.fillRect(0, 0, w, h);

    const trackW = Math.max(10, w - LABEL_COL_W);
    ctx.fillStyle = '#0b0e17';
    ctx.fillRect(0, 0, LABEL_COL_W, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LABEL_COL_W - 0.5, 0);
    ctx.lineTo(LABEL_COL_W - 0.5, h);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillText('全历史概览', 8, h * 0.5);

    const toX = (t: number) => LABEL_COL_W + ((t - fullMinT) / fullSpan) * trackW;

    // Entropy waveform preview
    if (snapshot.timeline.length > 1) {
      let maxE = 0.25;
      for (const s of snapshot.timeline) {
        if (s.totalEntropyProdRate > maxE) maxE = s.totalEntropyProdRate;
      }
      ctx.beginPath();
      ctx.moveTo(toX(snapshot.timeline[0].simTimeSec), h - 2);
      for (const s of snapshot.timeline) {
        const y = h - 2 - (s.totalEntropyProdRate / maxE) * (h - 7);
        ctx.lineTo(toX(s.simTimeSec), y);
      }
      ctx.lineTo(toX(snapshot.timeline[snapshot.timeline.length - 1].simTimeSec), h - 2);
      ctx.closePath();
      ctx.fillStyle = 'rgba(6, 182, 212, 0.28)';
      ctx.fill();
    }

    // Milestone hairlines
    for (const ev of snapshot.events) {
      if (ev.severity === 'info') continue;
      const x = toX(ev.simTimeSec);
      ctx.strokeStyle = ev.severity === 'critical' ? '#f43f5e' : '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(x, 2);
      ctx.lineTo(x, h - 2);
      ctx.stroke();
    }

    // Active viewport window overlay
    const x1 = toX(effStart);
    const x2 = toX(effEnd);
    ctx.fillStyle = 'rgba(6, 182, 212, 0.14)';
    ctx.fillRect(x1, 0, Math.max(6, x2 - x1), h);
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x1 + 0.5, 0.5, Math.max(5, x2 - x1 - 1), h - 1);
  }, [canvasWidth, effEnd, effStart, fullMinT, fullSpan, open, snapshot.events, snapshot.timeline, tab]);

  // Render Multi-Lane High-DPI Scientific Timeline Canvas
  useEffect(() => {
    if (!open || tab !== 'timeline') return;
    const canvas = mainCanvasRef.current;
    if (!canvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(320, canvasWidth);
    const h = totalCanvasH;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const trackW = Math.max(10, w - LABEL_COL_W);
    const toX = (t: number) => LABEL_COL_W + ((t - effStart) / effSpan) * trackW;

    // Background
    ctx.fillStyle = '#07090e';
    ctx.fillRect(0, 0, w, h);

    // Subtle alternating lane bands
    const laneTop = RULER_H + ENTROPY_LANE_H + RESIDUAL_LANE_H;
    for (let i = 0; i < visibleLanes.length; i++) {
      const y = laneTop + i * SWIMLANE_H;
      if (i % 2 === 1) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.42)';
        ctx.fillRect(LABEL_COL_W, y, trackW, SWIMLANE_H);
      }
      ctx.strokeStyle = '#141c2b';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }

    // Time Ruler ticks
    ctx.fillStyle = '#0b0e17';
    ctx.fillRect(0, 0, w, RULER_H);
    const targetTicks = Math.max(4, Math.floor(trackW / 96));
    const rawStep = effSpan / targetTicks;
    const niceSteps = [0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600, 1800, 3600];
    const step = niceSteps.find((s) => s >= rawStep) ?? Math.ceil(rawStep);
    const firstTick = Math.ceil(effStart / step) * step;

    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.textBaseline = 'middle';
    for (let t = firstTick; t <= effEnd; t += step) {
      const x = toX(t);
      if (x < LABEL_COL_W || x > w) continue;
      ctx.strokeStyle = '#1e293b';
      ctx.beginPath();
      ctx.moveTo(x + 0.5, RULER_H - 6);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
      ctx.fillStyle = '#94a3b8';
      ctx.fillText(formatTimeSec(t), x + 3, RULER_H * 0.5);
    }

    // Clip drawing to timeline track region
    ctx.save();
    ctx.beginPath();
    ctx.rect(LABEL_COL_W, RULER_H, trackW, h - RULER_H);
    ctx.clip();

    // LANE A: Stacked Entropy Production Area Chart (dS/dt)
    const entTop = RULER_H;
    const entBot = RULER_H + ENTROPY_LANE_H;
    const visibleSamples = snapshot.timeline.filter(
      (s) => s.simTimeSec >= effStart - effSpan * 0.08 && s.simTimeSec <= effEnd + effSpan * 0.08,
    );
    if (visibleSamples.length > 0) {
      let maxE = 0.25;
      for (const s of visibleSamples) {
        if (s.totalEntropyProdRate > maxE) maxE = s.totalEntropyProdRate;
      }
      maxE *= 1.15;

      const cumulative = new Float64Array(visibleSamples.length);
      for (const ch of ENTROPY_CHANNELS_ORDER) {
        ctx.beginPath();
        for (let i = 0; i < visibleSamples.length; i++) {
          const s = visibleSamples[i];
          const v = s.byDomain[ch.key] ?? 0;
          const nextCum = cumulative[i] + v;
          const x = toX(s.simTimeSec);
          const y = entBot - (nextCum / maxE) * (ENTROPY_LANE_H - 8);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        for (let i = visibleSamples.length - 1; i >= 0; i--) {
          const s = visibleSamples[i];
          const x = toX(s.simTimeSec);
          const y = entBot - (cumulative[i] / maxE) * (ENTROPY_LANE_H - 8);
          ctx.lineTo(x, y);
          cumulative[i] += s.byDomain[ch.key] ?? 0;
        }
        ctx.closePath();
        ctx.globalAlpha = 0.34;
        ctx.fillStyle = ch.color;
        ctx.fill();
        ctx.globalAlpha = 0.9;
        ctx.strokeStyle = ch.color;
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < visibleSamples.length; i++) {
          const s = visibleSamples[i];
          const x = toX(s.simTimeSec);
          const y = entBot - (cumulative[i] / maxE) * (ENTROPY_LANE_H - 8);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
      ctx.globalAlpha = 1;

      // Peak readout inside top right of entropy lane
      ctx.fillStyle = '#94a3b8';
      ctx.font = '9px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`peak ${maxE.toFixed(2)}`, w - 8, entTop + 9);
      ctx.textAlign = 'left';
    }

    // LANE B: Conservation Residual Status Strip
    const resTop = RULER_H + ENTROPY_LANE_H;
    ctx.strokeStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(LABEL_COL_W, resTop + 0.5);
    ctx.lineTo(w, resTop + 0.5);
    ctx.stroke();
    if (visibleSamples.length > 0) {
      for (let i = 0; i < visibleSamples.length; i++) {
        const s = visibleSamples[i];
        const x1 = toX(s.simTimeSec);
        const x2 = i + 1 < visibleSamples.length ? toX(visibleSamples[i + 1].simTimeSec) : x1 + Math.max(4, trackW / Math.max(10, visibleSamples.length));
        ctx.fillStyle = STATUS_META[s.conservationStatus].color;
        ctx.globalAlpha = s.conservationStatus === 'conserved' ? 0.55 : 0.85;
        ctx.fillRect(x1, resTop + 3, Math.max(2, x2 - x1), RESIDUAL_LANE_H - 6);
      }
      ctx.globalAlpha = 1;
    }

    // LANE C: Cluster & Position Events per Swimlane
    const laneYMap = new Map<ScienceDomain, number>();
    visibleLanes.forEach((d, idx) => laneYMap.set(d, laneTop + idx * SWIMLANE_H + SWIMLANE_H * 0.5));

    const eventNodePos = new Map<number, { x: number; y: number }>();
    const placedNodes: PositionedNode[] = [];
    const bucketPx = 14;

    const bucketMap = new Map<string, ScienceEventRecord[]>();
    for (const ev of filteredEvents) {
      if (ev.simTimeSec < effStart - effSpan * 0.05 || ev.simTimeSec > effEnd + effSpan * 0.05) continue;
      if (!laneYMap.has(ev.domain)) continue;
      const bx = Math.round(toX(ev.simTimeSec) / bucketPx);
      const key = `${ev.domain}:${bx}:${ev.severity === 'info' ? 0 : ev.id}`;
      const arr = bucketMap.get(key);
      if (arr) arr.push(ev);
      else bucketMap.set(key, [ev]);
    }

    for (const group of bucketMap.values()) {
      const rep = group.reduce((best, cur) =>
        cur.severity === 'critical'
          ? cur
          : cur.severity === 'phase' && best.severity === 'info'
            ? cur
            : best,
      );
      const x = toX(rep.simTimeSec);
      const y = laneYMap.get(rep.domain)!;
      const memberIds = group.map((g) => g.id);
      for (const id of memberIds) {
        eventNodePos.set(id, { x, y });
      }
      placedNodes.push({ x, y, event: rep, count: group.length, memberIds });
    }
    hitNodesRef.current = placedNodes;

    // Cross-Lane Bézier Causal Arcs (drawn BEFORE nodes so nodes pop cleanly on top)
    for (const edge of snapshot.edges) {
      const p1 = eventNodePos.get(edge.causeId);
      const p2 = eventNodePos.get(edge.effectId);
      if (!p1 && !p2) continue;

      const causeEv = eventById.get(edge.causeId);
      const effEv = eventById.get(edge.effectId);
      if (!causeEv || !effEv) continue;
      const x1 = p1 ? p1.x : toX(causeEv.simTimeSec);
      const y1 = p1 ? p1.y : laneYMap.get(causeEv.domain) ?? laneTop;
      const x2 = p2 ? p2.x : toX(effEv.simTimeSec);
      const y2 = p2 ? p2.y : laneYMap.get(effEv.domain) ?? laneTop;

      const isUpPath =
        activeSpotlightId !== null &&
        (edge.effectId === activeSpotlightId || spotlightAncestors.has(edge.effectId)) &&
        (spotlightAncestors.has(edge.causeId) || edge.causeId === activeSpotlightId);
      const isDownPath =
        activeSpotlightId !== null &&
        (edge.causeId === activeSpotlightId || spotlightDescendants.has(edge.causeId)) &&
        (spotlightDescendants.has(edge.effectId) || edge.effectId === activeSpotlightId);

      if (activeSpotlightId !== null && !isUpPath && !isDownPath) {
        ctx.strokeStyle = 'rgba(100, 116, 139, 0.14)';
        ctx.lineWidth = 1;
      } else if (isUpPath) {
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2;
      } else if (isDownPath) {
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
      } else {
        ctx.strokeStyle = 'rgba(6, 182, 212, 0.48)';
        ctx.lineWidth = 1.25;
      }

      const cpOffset = Math.max(18, Math.abs(x2 - x1) * 0.42);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.bezierCurveTo(x1 + cpOffset, y1, x2 - cpOffset, y2, x2, y2);
      ctx.stroke();

      // Tiny directional arrowhead near target node
      if (isUpPath || isDownPath || activeSpotlightId === null) {
        const ax = x2 - 6;
        ctx.fillStyle = ctx.strokeStyle as string;
        ctx.beginPath();
        ctx.moveTo(x2 - 1, y2);
        ctx.lineTo(ax, y2 - 2.6);
        ctx.lineTo(ax, y2 + 2.6);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Event Nodes (circles / diamonds / cluster pills)
    for (const node of placedNodes) {
      const ev = node.event;
      const isSel = activeSpotlightId !== null && node.memberIds.includes(activeSpotlightId);
      const isAnc = node.memberIds.some((id) => spotlightAncestors.has(id));
      const isDesc = node.memberIds.some((id) => spotlightDescendants.has(id));
      const dimmed = activeSpotlightId !== null && !isSel && !isAnc && !isDesc;

      const baseColor = isSel
        ? '#06b6d4'
        : isAnc
          ? '#f59e0b'
          : isDesc
            ? '#10b981'
            : SCIENCE_DOMAIN_META[ev.domain].colorHex;

      ctx.globalAlpha = dimmed ? 0.2 : 1;
      if (node.count > 1) {
        ctx.fillStyle = '#0b0e17';
        ctx.strokeStyle = baseColor;
        ctx.lineWidth = 1.3;
        ctx.fillRect(node.x - 10, node.y - 7, 20, 14);
        ctx.strokeRect(node.x - 10, node.y - 7, 20, 14);
        ctx.fillStyle = baseColor;
        ctx.font = '9px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`×${node.count}`, node.x, node.y + 0.5);
        ctx.textAlign = 'left';
      } else if (ev.severity === 'critical') {
        const r = isSel ? 7 : 5.5;
        ctx.fillStyle = '#f43f5e';
        ctx.strokeStyle = isSel ? '#ffffff' : '#fecdd3';
        ctx.lineWidth = isSel ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - r);
        ctx.lineTo(node.x + r, node.y);
        ctx.lineTo(node.x, node.y + r);
        ctx.lineTo(node.x - r, node.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (ev.severity === 'phase') {
        const r = isSel ? 6.5 : 5;
        ctx.fillStyle = baseColor;
        ctx.strokeStyle = isSel ? '#ffffff' : '#07090e';
        ctx.lineWidth = isSel ? 1.8 : 1;
        ctx.beginPath();
        ctx.moveTo(node.x, node.y - r);
        ctx.lineTo(node.x + r, node.y);
        ctx.lineTo(node.x, node.y + r);
        ctx.lineTo(node.x - r, node.y);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const r = isSel ? 5.2 : 3.6;
        ctx.fillStyle = baseColor;
        ctx.beginPath();
        ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
        ctx.fill();
        if (isSel) {
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // Current Sim Playhead Line
    const nowX = toX(snapshot.simTimeSec);
    if (nowX >= LABEL_COL_W && nowX <= w) {
      ctx.strokeStyle = 'rgba(6, 182, 212, 0.72)';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(nowX + 0.5, RULER_H);
      ctx.lineTo(nowX + 0.5, h);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.restore();

    // Sticky Left Label Column
    ctx.fillStyle = '#0b0e17';
    ctx.fillRect(0, 0, LABEL_COL_W, h);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(LABEL_COL_W - 0.5, 0);
    ctx.lineTo(LABEL_COL_W - 0.5, h);
    ctx.stroke();

    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#64748b';
    ctx.fillText('SIM TIME', 8, RULER_H * 0.5);

    ctx.fillStyle = '#e2e8f0';
    ctx.fillText('熵产 dS/dt', 8, RULER_H + ENTROPY_LANE_H * 0.5);

    ctx.fillStyle = '#94a3b8';
    ctx.fillText('守恒残差', 8, RULER_H + ENTROPY_LANE_H + RESIDUAL_LANE_H * 0.5);

    visibleLanes.forEach((d, idx) => {
      const meta = SCIENCE_DOMAIN_META[d];
      const cy = laneTop + idx * SWIMLANE_H + SWIMLANE_H * 0.5;
      ctx.fillStyle = meta.colorHex;
      ctx.fillRect(8, cy - 3.5, 3, 7);
      ctx.fillStyle = domainFilter === d ? '#ffffff' : '#cbd5e1';
      ctx.fillText(meta.label, 16, cy);
    });
  }, [
    activeSpotlightId,
    canvasWidth,
    domainFilter,
    effEnd,
    effSpan,
    effStart,
    eventById,
    filteredEvents,
    open,
    snapshot.edges,
    snapshot.simTimeSec,
    snapshot.timeline,
    spotlightAncestors,
    spotlightDescendants,
    tab,
    totalCanvasH,
    visibleLanes,
  ]);

  const findNearestHit = (clientX: number, clientY: number): PositionedNode | null => {
    const canvas = mainCanvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = clientX - rect.left;
    const y = clientY - rect.top;
    let best: PositionedNode | null = null;
    let bestDist = 14;
    for (const node of hitNodesRef.current) {
      const d = Math.hypot(node.x - x, node.y - y);
      if (d < bestDist) {
        bestDist = d;
        best = node;
      }
    }
    return best;
  };

  if (!open) return null;

  const selectedEvent = selectedEventId !== null ? eventById.get(selectedEventId) ?? null : null;
  const hoveredEvent = hoveredEventId !== null ? eventById.get(hoveredEventId) ?? null : null;
  const cons = snapshot.conservation;
  const overallMeta = STATUS_META[cons.overallStatus];

  const selectedParents = selectedEvent ? parentAdj.get(selectedEvent.id) ?? [] : [];
  const selectedChildren = selectedEvent ? childAdj.get(selectedEvent.id) ?? [] : [];

  return (
    <section
      data-testid="system-science-timeline"
      data-radial-ignore="true"
      data-no-context-menu="true"
      data-ui-viewport-shield="true"
      className={`fixed left-0 right-0 bottom-0 z-[48] border-t border-[#1E293B] bg-[#07090E] text-[#F8FAFC] flex flex-col select-none shadow-2xl ${
        expanded ? 'h-[66vh]' : 'h-[312px]'
      }`}
    >
      {/* Header Bar */}
      <div className="px-2.5 py-1 border-b border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-2 shrink-0 text-[11px]">
        <div className="flex items-center gap-2 min-w-0">
          <GitBranch className="w-3.5 h-3.5 text-[#06B6D4] shrink-0" />
          <span className="font-semibold text-slate-100 whitespace-nowrap">系统科学时间轴</span>
          <span className="text-slate-600">·</span>
          <span className="font-mono tabular-nums text-[10px] text-[#94A3B8] truncate">
            {snapshot.events.length} 事件 · {snapshot.edges.length} 因果边 ·{' '}
            <span style={{ color: overallMeta.color }}>{overallMeta.label}</span>
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <div className="flex items-center border border-[#1E293B] bg-[#07090E]">
            {(
              [
                { id: 'timeline', label: '时间轴', icon: Activity },
                { id: 'conservation', label: '守恒账本', icon: ShieldCheck },
                { id: 'ledger', label: '事件表', icon: Table2 },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  data-testid={`science-tab-${t.id}`}
                  onClick={() => setTab(t.id)}
                  className={`h-6 px-2 text-[10px] flex items-center gap-1 cursor-pointer whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-cyan-950/60 text-cyan-100 font-semibold border-b border-[#06B6D4]'
                      : 'text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                `terrasphere_ledger_${Date.now()}.jsonl`,
                exportLedgerAsJsonl(snapshot),
                'application/x-ndjson',
              )
            }
            className="h-6 px-2 border border-[#1E293B] bg-[#07090E] hover:border-[#06B6D4] text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3 h-3 text-[#06B6D4]" />
            <span>JSONL</span>
          </button>
          <button
            type="button"
            onClick={() =>
              triggerTextDownload(
                `terrasphere_entropy_${Date.now()}.csv`,
                exportEntropyTimelineAsCsv(snapshot),
                'text/csv',
              )
            }
            className="h-6 px-2 border border-[#1E293B] bg-[#07090E] hover:border-[#10B981] text-[10px] text-slate-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3 h-3 text-[#10B981]" />
            <span>CSV</span>
          </button>
          {onClearLedger && (
            <button
              type="button"
              title="清空总账与时间轴"
              onClick={onClearLedger}
              className="h-6 w-6 border border-[#1E293B] bg-[#07090E] hover:border-[#F43F5E] text-[#94A3B8] hover:text-[#F43F5E] flex items-center justify-center cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
          <button
            type="button"
            title={expanded ? '收起高度' : '展开高度'}
            onClick={() => setExpanded((v) => !v)}
            className="h-6 w-6 border border-[#1E293B] bg-[#07090E] hover:border-[#06B6D4] text-[#94A3B8] hover:text-white flex items-center justify-center cursor-pointer"
          >
            {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
          </button>
          <button
            type="button"
            title="关闭系统科学时间轴 (ESC)"
            onClick={onClose}
            className="h-6 w-6 border border-[#1E293B] bg-[#07090E] hover:border-[#F43F5E] text-[#94A3B8] hover:text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Filter & Zoom Controls Bar */}
      {(tab === 'timeline' || tab === 'ledger') && (
        <div className="px-2.5 py-1 border-b border-[#1E293B] bg-[#090D15] flex flex-wrap items-center justify-between gap-2 shrink-0 text-[10px]">
          <div className="flex items-center gap-0.5 flex-wrap">
            <button
              type="button"
              onClick={() => setDomainFilter('all')}
              className={`h-5 px-2 border cursor-pointer whitespace-nowrap ${
                domainFilter === 'all'
                  ? 'border-[#06B6D4] bg-cyan-950/60 text-cyan-100 font-semibold'
                  : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
              }`}
            >
              全部
            </button>
            {SCIENCE_DOMAINS.map((d) => {
              const meta = SCIENCE_DOMAIN_META[d];
              const active = domainFilter === d;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDomainFilter(active ? 'all' : d)}
                  className={`h-5 px-1.5 border cursor-pointer whitespace-nowrap flex items-center gap-1 ${
                    active
                      ? 'border-[#06B6D4] bg-cyan-950/55 text-white font-semibold'
                      : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                  }`}
                >
                  <span className="w-1.5 h-1.5 shrink-0" style={{ backgroundColor: meta.colorHex }} />
                  <span>{meta.shortLabel}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setMilestonesOnly((v) => !v)}
              className={`h-5 px-2 ml-1 border cursor-pointer whitespace-nowrap ${
                milestonesOnly
                  ? 'border-[#F59E0B] bg-amber-950/55 text-amber-100 font-semibold'
                  : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
              }`}
            >
              仅关键/相变
            </button>
          </div>

          {tab === 'timeline' ? (
            <div className="flex items-center gap-1 font-mono tabular-nums">
              <button
                type="button"
                onClick={() => setLiveFollow((v) => !v)}
                className={`h-5 px-2 border cursor-pointer whitespace-nowrap ${
                  liveFollow
                    ? 'border-[#10B981] bg-emerald-950/55 text-emerald-200 font-semibold'
                    : 'border-[#1E293B] bg-[#0B0E17] text-[#94A3B8] hover:text-white'
                }`}
              >
                {liveFollow ? '跟随最新' : '已定格'}
              </button>
              <button
                type="button"
                title="放大时间轴"
                onClick={() => handleZoom(0.6)}
                className="h-5 w-5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] flex items-center justify-center cursor-pointer"
              >
                <ZoomIn className="w-3 h-3" />
              </button>
              <button
                type="button"
                title="缩小时间轴"
                onClick={() => handleZoom(1.6)}
                className="h-5 w-5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] flex items-center justify-center cursor-pointer"
              >
                <ZoomOut className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setViewSpanSec(Math.max(12, fullSpan));
                  setViewStartSec(fullMinT);
                  setLiveFollow(true);
                }}
                className="h-5 px-1.5 border border-[#1E293B] bg-[#0B0E17] hover:border-[#06B6D4] text-[#94A3B8] hover:text-white cursor-pointer whitespace-nowrap"
              >
                全景
              </button>
              <span className="text-[#94A3B8] pl-1 whitespace-nowrap">
                {formatTimeSec(effStart)} – {formatTimeSec(effEnd)}
              </span>
            </div>
          ) : (
            <label className="flex items-center gap-1 border border-[#1E293B] bg-[#0B0E17] px-1.5 h-5">
              <Search className="w-3 h-3 text-[#94A3B8]" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder="筛选事件或 ID..."
                className="bg-transparent outline-none text-[10px] text-slate-100 w-36"
              />
            </label>
          )}
        </div>
      )}

      {/* TAB 1: ADVANCED MULTI-LANE CANVAS TIMELINE */}
      {tab === 'timeline' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Minimap Overview Strip */}
          <canvas
            ref={minimapCanvasRef}
            style={{ height: 30, width: '100%' }}
            className="block shrink-0 border-b border-[#1E293B] cursor-ew-resize"
            onPointerDown={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const norm = Math.max(0, Math.min(1, (e.clientX - rect.left - LABEL_COL_W) / Math.max(10, rect.width - LABEL_COL_W)));
              const targetCenter = fullMinT + norm * fullSpan;
              setLiveFollow(false);
              setViewStartSec(Math.max(fullMinT, Math.min(fullMaxT - effSpan, targetCenter - effSpan * 0.5)));
              dragStateRef.current = {
                active: true,
                mode: 'minimap',
                startX: e.clientX,
                origStart: Math.max(fullMinT, Math.min(fullMaxT - effSpan, targetCenter - effSpan * 0.5)),
              };
            }}
            onPointerMove={(e) => {
              if (!dragStateRef.current.active || dragStateRef.current.mode !== 'minimap') return;
              const rect = e.currentTarget.getBoundingClientRect();
              const trackW = Math.max(10, rect.width - LABEL_COL_W);
              const dt = ((e.clientX - dragStateRef.current.startX) / trackW) * fullSpan;
              setViewStartSec(Math.max(fullMinT, Math.min(fullMaxT - effSpan, dragStateRef.current.origStart + dt)));
            }}
            onPointerUp={() => {
              dragStateRef.current.active = false;
            }}
          />

          {/* Main Scrollable Multi-Lane Canvas */}
          <div ref={canvasWrapRef} className="relative flex-1 min-h-0 overflow-y-auto overflow-x-hidden bg-[#07090E]">
            <canvas
              ref={mainCanvasRef}
              style={{ width: '100%', height: totalCanvasH }}
              className="block cursor-crosshair"
              onWheel={(e) => {
                e.preventDefault();
                const rect = e.currentTarget.getBoundingClientRect();
                const anchor = Math.max(0, Math.min(1, (e.clientX - rect.left - LABEL_COL_W) / Math.max(10, rect.width - LABEL_COL_W)));
                handleZoom(e.deltaY < 0 ? 0.78 : 1.28, anchor);
              }}
              onPointerDown={(e) => {
                const hit = findNearestHit(e.clientX, e.clientY);
                if (hit) {
                  setSelectedEventId(hit.event.id);
                  return;
                }
                dragStateRef.current = {
                  active: true,
                  mode: 'main',
                  startX: e.clientX,
                  origStart: effStart,
                };
              }}
              onPointerMove={(e) => {
                if (dragStateRef.current.active && dragStateRef.current.mode === 'main') {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const trackW = Math.max(10, rect.width - LABEL_COL_W);
                  const dt = -((e.clientX - dragStateRef.current.startX) / trackW) * effSpan;
                  setLiveFollow(false);
                  setViewStartSec(Math.max(fullMinT, Math.min(fullMaxT - effSpan, dragStateRef.current.origStart + dt)));
                  return;
                }
                const hit = findNearestHit(e.clientX, e.clientY);
                if (hit) {
                  setHoveredEventId(hit.event.id);
                  setHoverPos({ x: e.clientX, y: e.clientY });
                } else if (hoveredEventId !== null) {
                  setHoveredEventId(null);
                  setHoverPos(null);
                }
              }}
              onPointerUp={() => {
                dragStateRef.current.active = false;
              }}
              onPointerLeave={() => {
                dragStateRef.current.active = false;
                setHoveredEventId(null);
                setHoverPos(null);
              }}
            />

            {hoveredEvent && hoverPos && (
              <div
                style={{
                  left: Math.min(window.innerWidth - 260, hoverPos.x + 12),
                  top: Math.max(12, hoverPos.y - 68),
                }}
                className="fixed z-[60] pointer-events-none border border-[#06B6D4]/80 bg-[#07090E] px-2 py-1 text-[10px] font-mono tabular-nums max-w-[250px] shadow-lg"
              >
                <div className="flex items-center gap-1.5 text-slate-100 font-semibold truncate">
                  <span style={{ color: SCIENCE_DOMAIN_META[hoveredEvent.domain].colorHex }}>
                    #{hoveredEvent.id}
                  </span>
                  <span className="truncate">{hoveredEvent.label}</span>
                </div>
                <div className="text-[#94A3B8] text-[9px] mt-0.5">
                  {SCIENCE_DOMAIN_META[hoveredEvent.domain].label} · {formatTimeSec(hoveredEvent.simTimeSec)} · 上游 {hoveredEvent.causeIds.length} · 下游 {(childAdj.get(hoveredEvent.id) ?? []).length}
                </div>
              </div>
            )}
          </div>

          {/* Selected Event Causal Inspector Strip */}
          <div className="px-2.5 py-1 border-t border-[#1E293B] bg-[#0B0E17] flex items-center justify-between gap-2 shrink-0 text-[10px] font-mono tabular-nums overflow-x-auto">
            {selectedEvent ? (
              <div className="flex items-center gap-2 min-w-0">
                <span style={{ color: SCIENCE_DOMAIN_META[selectedEvent.domain].colorHex }} className="font-semibold shrink-0">
                  #{selectedEvent.id}
                </span>
                <span className="text-slate-100 truncate max-w-[220px]">{selectedEvent.label}</span>
                <span className="text-slate-600">·</span>
                <span className="text-[#94A3B8] shrink-0">{formatTimeSec(selectedEvent.simTimeSec)}</span>
                <span className="text-slate-600">·</span>
                <span className="text-[#F59E0B] shrink-0">上游:</span>
                {selectedParents.length === 0 ? (
                  <span className="text-slate-500 shrink-0">根节点</span>
                ) : (
                  selectedParents.slice(0, 3).map((pid) => (
                    <button
                      key={pid}
                      type="button"
                      onClick={() => focusEventOnTimeline(pid)}
                      className="text-amber-300 hover:underline cursor-pointer shrink-0"
                    >
                      #{pid}
                    </button>
                  ))
                )}
                <span className="text-slate-600">→</span>
                <span className="text-[#10B981] shrink-0">下游:</span>
                {selectedChildren.length === 0 ? (
                  <span className="text-slate-500 shrink-0">末梢</span>
                ) : (
                  selectedChildren.slice(0, 3).map((cid) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => focusEventOnTimeline(cid)}
                      className="text-emerald-300 hover:underline cursor-pointer shrink-0"
                    >
                      #{cid}
                    </button>
                  ))
                )}
              </div>
            ) : (
              <div className="text-[#94A3B8]">
                单击时间轴上任意节点以激活因果聚光灯（琥珀=上游根因 · 青蓝=当前 · 翡翠=下游影响），滚轮缩放，拖拽平移。
              </div>
            )}
            <button
              type="button"
              onClick={() => setTab('ledger')}
              className="text-[#06B6D4] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
            >
              展开事件表
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: CONSERVATION KERNEL LEDGER */}
      {tab === 'conservation' && (
        <div className="flex-1 min-h-0 overflow-auto p-2.5 space-y-2 text-[10.5px] font-mono tabular-nums">
          <div className="flex flex-wrap items-center gap-4 pb-1.5 border-b border-[#1E293B] text-[#94A3B8]">
            <span>
              全局状态 <strong style={{ color: overallMeta.color }}>{overallMeta.label}</strong>
            </span>
            <span>
              总质量 <strong className="text-slate-100">{formatSci(cons.totalMassKg)} kg</strong>
            </span>
            <span>
              总能量 <strong className="text-slate-100">{formatSci(cons.totalEnergyJ)} J</strong>
            </span>
            <span>
              总熵产率 <strong className="text-[#06B6D4]">{cons.totalEntropyProdRate.toFixed(4)}</strong>
            </span>
            <span>
              最大相对误差 <strong style={{ color: overallMeta.color }}>{cons.worstRelErr.toExponential(2)}</strong>
            </span>
          </div>

          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#1E293B] text-[#94A3B8] text-[9.5px]">
                <th className="py-1 pr-2">模拟域</th>
                <th className="py-1 pr-2">质量 (kg)</th>
                <th className="py-1 pr-2">能量 (J)</th>
                <th className="py-1 pr-2">熵产率 dS/dt</th>
                <th className="py-1 pr-2">入流 / 出流 (kg)</th>
                <th className="py-1 pr-2">相对误差</th>
                <th className="py-1 pr-2">状态</th>
                <th className="py-1">说明</th>
              </tr>
            </thead>
            <tbody>
              {cons.entries.map((row) => {
                const st = STATUS_META[row.status];
                return (
                  <tr key={row.domain} className="border-b border-[#1E293B]/60 hover:bg-slate-900/40">
                    <td className="py-1.5 pr-2 font-semibold" style={{ color: SCIENCE_DOMAIN_META[row.domain].colorHex }}>
                      {row.label}
                    </td>
                    <td className="py-1.5 pr-2 text-slate-100">{formatSci(row.massKg)}</td>
                    <td className="py-1.5 pr-2 text-slate-100">{formatSci(row.energyJ)}</td>
                    <td className="py-1.5 pr-2 text-[#06B6D4]">{row.entropyProdRate.toFixed(4)}</td>
                    <td className="py-1.5 pr-2 text-[#94A3B8]">
                      {formatSci(row.fluxInMassKg)} / {formatSci(row.fluxOutMassKg)}
                    </td>
                    <td className="py-1.5 pr-2" style={{ color: st.color }}>
                      {row.relErr.toExponential(2)}
                    </td>
                    <td className="py-1.5 pr-2 font-semibold" style={{ color: st.color }}>
                      {st.label}
                    </td>
                    <td className="py-1.5 text-[#94A3B8]">{row.note}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {snapshot.crossScaleAudit && (
            <div className="pt-2 border-t border-[#1E293B] space-y-1.5">
              <div className="flex flex-wrap items-center gap-3 text-[#94A3B8]">
                <span className="text-sky-300 font-semibold">跨层闭合审计 (TransferPacket)</span>
                <span>
                  闭合状态{' '}
                  <strong className={snapshot.crossScaleAudit.isStrictlyClosed ? 'text-[#10B981]' : 'text-[#F43F5E]'}>
                    {snapshot.crossScaleAudit.isStrictlyClosed ? '严格闭合' : '存在残差'}
                  </strong>
                </span>
                <span>
                  内部转移 <strong className="text-slate-100">{formatSci(snapshot.crossScaleAudit.totalInternalMassTransferredKg)} kg</strong>
                </span>
                <span>
                  内部能量 <strong className="text-slate-100">{formatSci(snapshot.crossScaleAudit.totalInternalEnergyTransferredJ)} J</strong>
                </span>
                <span>
                  闭环误差 <strong className="text-emerald-300">{snapshot.crossScaleAudit.globalClosedMassRelErr.toExponential(2)}</strong>
                </span>
                <span className="text-slate-500">·</span>
                <span>
                  P <strong className="text-sky-300">{snapshot.crossScaleAudit.reservoir.surfacePressureAtm.toFixed(3)}atm</strong>
                </span>
                <span>
                  RH <strong className="text-cyan-300">{Math.round(snapshot.crossScaleAudit.reservoir.relativeHumidity * 100)}%</strong>
                </span>
                <span>
                  T <strong className="text-amber-300">{snapshot.crossScaleAudit.reservoir.meanSurfaceTempC.toFixed(1)}°C</strong>
                </span>
                <span>
                  冰盖 <strong className="text-slate-100">{Math.round(snapshot.crossScaleAudit.reservoir.iceCoverageFrac * 100)}%</strong>
                </span>
                <span>
                  τ <strong className="text-rose-300">{snapshot.crossScaleAudit.reservoir.aerosolOpticalDepth.toFixed(2)}</strong>
                </span>
              </div>

              {snapshot.crossScaleAudit.closureMatrix.length > 0 ? (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-[#1E293B] text-[#94A3B8] text-[9.5px]">
                      <th className="py-1 pr-2">源域 → 汇域</th>
                      <th className="py-1 pr-2">转账类型</th>
                      <th className="py-1 pr-2">次数</th>
                      <th className="py-1 pr-2">累计质量 (kg)</th>
                      <th className="py-1 pr-2">累计能量 (J)</th>
                      <th className="py-1 pr-2">潜热 (J)</th>
                      <th className="py-1 pr-2">边界</th>
                      <th className="py-1">最大残差 (M/E)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {snapshot.crossScaleAudit.closureMatrix.map((row) => (
                      <tr key={row.key} className="border-b border-[#1E293B]/50 hover:bg-slate-900/40">
                        <td className="py-1 pr-2 text-slate-200 whitespace-nowrap">
                          {row.sourceDomain} → {row.targetDomain}
                        </td>
                        <td className="py-1 pr-2 text-sky-300">{row.kind}</td>
                        <td className="py-1 pr-2 text-[#94A3B8]">{row.count}</td>
                        <td className="py-1 pr-2 text-slate-100">{formatSci(row.totalMassKg)}</td>
                        <td className="py-1 pr-2 text-slate-100">{formatSci(row.totalEnergyJ)}</td>
                        <td className="py-1 pr-2 text-amber-300">{formatSci(row.totalLatentHeatJ)}</td>
                        <td className="py-1 pr-2">
                          <span className={row.openBoundary ? 'text-sky-400' : 'text-emerald-400'}>
                            {row.openBoundary ? '开放通量' : '内部闭环'}
                          </span>
                        </td>
                        <td className="py-1 text-[#94A3B8]">
                          {row.maxMassResidualKg.toExponential(1)} / {row.maxEnergyResidualJ.toExponential(1)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="text-[#94A3B8] text-[10px] py-1">
                  尚无跨层转移凭证；撞击、潮汐耗散、火山脱气、蒸发或降雨发生后将自动入账。
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SEARCHABLE STRUCTURED EVENT LEDGER */}
      {tab === 'ledger' && (
        <div className="flex-1 min-h-0 overflow-auto text-[10px] font-mono tabular-nums">
          <table className="w-full text-left border-collapse">
            <thead className="sticky top-0 bg-[#0B0E17] border-b border-[#1E293B] text-[#94A3B8] text-[9.5px]">
              <tr>
                <th className="py-1 px-2">ID</th>
                <th className="py-1 px-2">时刻</th>
                <th className="py-1 px-2">域</th>
                <th className="py-1 px-2">级别</th>
                <th className="py-1 px-2">事件描述</th>
                <th className="py-1 px-2">上游原因</th>
                <th className="py-1 px-2">下游效应</th>
                <th className="py-1 px-2">残差</th>
              </tr>
            </thead>
            <tbody>
              {filteredEvents.slice().reverse().slice(0, 300).map((ev) => {
                const meta = SCIENCE_DOMAIN_META[ev.domain];
                const kids = childAdj.get(ev.id) ?? [];
                const isSel = selectedEventId === ev.id;
                return (
                  <tr
                    key={ev.id}
                    onClick={() => focusEventOnTimeline(ev.id)}
                    className={`border-b border-[#1E293B]/50 cursor-pointer ${
                      isSel ? 'bg-cyan-950/35 text-white' : 'hover:bg-slate-900/50 text-slate-200'
                    }`}
                  >
                    <td className="py-1 px-2 font-semibold" style={{ color: meta.colorHex }}>
                      #{ev.id}
                    </td>
                    <td className="py-1 px-2 text-[#94A3B8]">{formatTimeSec(ev.simTimeSec)}</td>
                    <td className="py-1 px-2" style={{ color: meta.colorHex }}>
                      {meta.shortLabel}
                    </td>
                    <td
                      className="py-1 px-2"
                      style={{
                        color:
                          ev.severity === 'critical'
                            ? '#f43f5e'
                            : ev.severity === 'phase'
                              ? '#f59e0b'
                              : '#94a3b8',
                      }}
                    >
                      {ev.severity === 'critical' ? '关键' : ev.severity === 'phase' ? '相变' : '常规'}
                    </td>
                    <td className="py-1 px-2 truncate max-w-[340px]">{ev.label}</td>
                    <td className="py-1 px-2 text-amber-300">
                      {ev.causeIds.length > 0 ? ev.causeIds.map((c) => `#${c}`).join(', ') : '—'}
                    </td>
                    <td className="py-1 px-2 text-emerald-300">
                      {kids.length > 0 ? kids.map((c) => `#${c}`).join(', ') : '—'}
                    </td>
                    <td className="py-1 px-2 text-[#94A3B8]">
                      {ev.conservationRelErr !== null ? ev.conservationRelErr.toExponential(2) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
