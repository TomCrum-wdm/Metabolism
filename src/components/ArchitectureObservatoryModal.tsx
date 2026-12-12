import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Cog,
  Cpu,
  Flame,
  Gauge,
  HardDrive,
  Layers,
  Minus,
  Plus,
  Power,
  RotateCcw,
  Wrench,
  X,
} from 'lucide-react';
import {
  SIM_SUBSYSTEM_META,
  SimulationSubsystemId,
} from '../engine/perfMonitor';
import {
  ArchModuleSnapshot,
  ArchNodeId,
  ArchSeverity,
  ArchitectureSnapshot,
  ArchitectureViewMode,
  formatBytesCompact,
} from '../engine/selfArchitectureModel';

export interface ArchitectureObservatoryModalProps {
  open: boolean;
  snapshot: ArchitectureSnapshot;
  appearanceMode?: 'light' | 'dark';
  initialMode?: ArchitectureViewMode;
  onToggleSubsystem?: (id: SimulationSubsystemId) => void;
  onToggleSimPause?: () => void;
  onClose: () => void;
}

const MODE_OPTIONS: ReadonlyArray<{
  id: ArchitectureViewMode;
  label: string;
  shortDesc: string;
}> = [
  { id: 'computer', label: '计算机底层模式', shortDesc: '布尔寄存器 · TypedArray · 逻辑门' },
  { id: 'mechanical', label: '精密机械模式', shortDesc: '齿轮传动 · 主飞轮 · 液压流体泵' },
  { id: 'heatmap', label: '运行流与瓶颈热力图', shortDesc: '帧耗时分布 · 降级告警 · 优化杠杆' },
];

const SEVERITY_COLORS: Record<
  ArchSeverity,
  { stroke: string; fillDark: string; fillLight: string; textDark: string; textLight: string; label: string }
> = {
  nominal: {
    stroke: '#10b981',
    fillDark: '#06281e',
    fillLight: '#ecfdf5',
    textDark: '#6ee7b7',
    textLight: '#047857',
    label: '健康',
  },
  warm: {
    stroke: '#f59e0b',
    fillDark: '#2b1e08',
    fillLight: '#fffbeb',
    textDark: '#fcd34d',
    textLight: '#b45309',
    label: '温热',
  },
  bottleneck: {
    stroke: '#f97316',
    fillDark: '#311508',
    fillLight: '#fff7ed',
    textDark: '#fdba74',
    textLight: '#c2410c',
    label: '瓶颈',
  },
  critical: {
    stroke: '#f43f5e',
    fillDark: '#330c18',
    fillLight: '#fff1f2',
    textDark: '#fda4af',
    textLight: '#be123c',
    label: '高危',
  },
};

function buildGearPath(cx: number, cy: number, outerR: number, innerR: number, teeth: number): string {
  const n = Math.max(8, teeth);
  const step = (Math.PI * 2) / n;
  const pts: string[] = [];
  for (let i = 0; i < n; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.7;
    const p0x = cx + Math.cos(a0) * innerR;
    const p0y = cy + Math.sin(a0) * innerR;
    const p1x = cx + Math.cos(a1) * outerR;
    const p1y = cy + Math.sin(a1) * outerR;
    const p2x = cx + Math.cos(a2) * outerR;
    const p2y = cy + Math.sin(a2) * outerR;
    const p3x = cx + Math.cos(a3) * innerR;
    const p3y = cy + Math.sin(a3) * innerR;
    pts.push(
      `${i === 0 ? 'M' : 'L'}${p0x.toFixed(1)},${p0y.toFixed(1)}`,
      `L${p1x.toFixed(1)},${p1y.toFixed(1)}`,
      `L${p2x.toFixed(1)},${p2y.toFixed(1)}`,
      `L${p3x.toFixed(1)},${p3y.toFixed(1)}`,
    );
  }
  return `${pts.join(' ')} Z`;
}

const SVG_W = 1000;
const SVG_H = 600;

function toStageCoords(xPct: number, yPct: number): { x: number; y: number } {
  return {
    x: (xPct / 100) * SVG_W,
    y: (yPct / 100) * SVG_H,
  };
}

export const ArchitectureObservatoryModal: React.FC<ArchitectureObservatoryModalProps> = ({
  open,
  snapshot,
  appearanceMode = 'dark',
  initialMode = 'computer',
  onToggleSubsystem,
  onToggleSimPause,
  onClose,
}) => {
  const isLight = appearanceMode === 'light';
  const [viewMode, setViewMode] = useState<ArchitectureViewMode>(initialMode);
  const [selectedNodeId, setSelectedNodeId] = useState<ArchNodeId>(
    () => snapshot.hottestNodeId || 'isosurface_renderer',
  );
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [mechTimeSec, setMechTimeSec] = useState<number>(0);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  }>({ active: false, startX: 0, startY: 0, origPanX: 0, origPanY: 0, moved: false });

  // Reset zoom/pan when opened cleanly
  useEffect(() => {
    if (!open) return;
    setViewMode(initialMode);
  }, [initialMode, open]);

  // Escape key closes observatory
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose, open]);

  // Native non-passive wheel handler to isolate diagram zoom from parent/body scrolling
  useEffect(() => {
    if (!open) return;
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 0.1 : -0.1;
      setZoom((prev) => Math.min(2.2, Math.max(0.55, Number((prev + step).toFixed(2)))));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [open]);

  // Smooth clockwork animation timer in Mechanical & Computer modes
  useEffect(() => {
    if (!open) return;
    let raf = 0;
    let last = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      setMechTimeSec((prev) => prev + dt);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [open]);

  const selectedNode: ArchModuleSnapshot = useMemo(
    () =>
      snapshot.nodes.find((n) => n.id === selectedNodeId) ??
      snapshot.nodes[0],
    [selectedNodeId, snapshot.nodes],
  );

  const nodePositions = useMemo(() => {
    const map = new Map<ArchNodeId, { x: number; y: number }>();
    for (const n of snapshot.nodes) {
      map.set(n.id, toStageCoords(n.xPct, n.yPct));
    }
    return map;
  }, [snapshot.nodes]);

  const incomingEdges = useMemo(
    () => snapshot.edges.filter((e) => e.to === selectedNode.id),
    [selectedNode.id, snapshot.edges],
  );
  const outgoingEdges = useMemo(
    () => snapshot.edges.filter((e) => e.from === selectedNode.id),
    [selectedNode.id, snapshot.edges],
  );

  if (!open) return null;

  const surfaceShell = isLight
    ? 'bg-slate-50 text-slate-900 border-slate-300'
    : 'bg-[#070b14] text-slate-100 border-slate-800';
  const cardBg = isLight
    ? 'bg-white border-slate-300/90'
    : 'bg-[#0b111e] border-slate-800/90';
  const mutedText = isLight ? 'text-slate-600' : 'text-slate-400';

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-arch-interactive="true"]')) return;
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.moved = true;
    }
    setPan({
      x: Math.max(-420, Math.min(420, dragRef.current.origPanX + dx)),
      y: Math.max(-280, Math.min(280, dragRef.current.origPanY + dy)),
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current.active) return;
    dragRef.current.active = false;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore if capture already lost
    }
  };

  const pistonPhase =
    snapshot.simPaused && snapshot.runtimePhase === 'playing'
      ? 0
      : Math.sin(mechTimeSec * (snapshot.flywheelRpm / 18 + 1.5)) * 10;

  return (
    <div
      data-testid="architecture-observatory-modal"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Metabolism 自举式引擎架构观测台"
    >
      <div
        className={`w-full max-w-[1440px] h-full max-h-[92vh] rounded-sm border shadow-2xl flex flex-col overflow-hidden ${surfaceShell}`}
      >
        {/* Top Engineering Header */}
        <header
          className={`shrink-0 px-3 sm:px-4 py-2 border-b flex flex-wrap items-center justify-between gap-2 ${
            isLight ? 'bg-white border-slate-300' : 'bg-[#090e1a] border-slate-800'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-8 h-8 rounded-xs border flex items-center justify-center shrink-0 ${
                isLight ? 'border-sky-300 bg-sky-50 text-sky-700' : 'border-sky-500/50 bg-sky-950/60 text-sky-300'
              }`}
            >
              {viewMode === 'mechanical' ? (
                <Cog className="w-4 h-4" />
              ) : viewMode === 'heatmap' ? (
                <Flame className="w-4 h-4" />
              ) : (
                <Cpu className="w-4 h-4" />
              )}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap">
                  Metabolism 自举式引擎架构台
                </h2>
                <span
                  className={`font-mono-tabular text-[11px] whitespace-nowrap ${
                    isLight ? 'text-slate-600' : 'text-slate-400'
                  }`}
                >
                  {snapshot.runtimePhase === 'playing' ? '实时遥测流' : '标题页零GPU静态编译态'}
                  {' · '}
                  {snapshot.backend}
                  {' · '}
                  {snapshot.fps} FPS ({snapshot.frameTimeMs.toFixed(1)} ms)
                  {' · '}
                  内存约 {formatBytesCompact(snapshot.totalEstimatedMemoryBytes)}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* 3-Mode Segmented Switcher */}
            <div
              role="tablist"
              aria-label="架构可视化模式"
              className={`flex items-center gap-0.5 p-0.5 rounded-xs border ${
                isLight ? 'border-slate-300 bg-slate-100' : 'border-slate-800 bg-[#050810]'
              }`}
            >
              {MODE_OPTIONS.map((m) => {
                const active = viewMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    data-testid={`arch-mode-${m.id}-btn`}
                    title={m.shortDesc}
                    onClick={() => setViewMode(m.id)}
                    className={`h-7 px-2.5 rounded-xs text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? isLight
                          ? 'bg-slate-900 text-white'
                          : 'bg-sky-500/25 border border-sky-400/70 text-sky-100'
                        : isLight
                          ? 'text-slate-700 hover:bg-slate-200'
                          : 'text-slate-400 hover:text-white border border-transparent'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>

            {onToggleSimPause && snapshot.runtimePhase === 'playing' && (
              <button
                type="button"
                data-testid="arch-sim-pause-btn"
                onClick={onToggleSimPause}
                className={`h-7 px-2 rounded-xs border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors flex items-center gap-1 ${
                  snapshot.simPaused
                    ? 'border-amber-400 bg-amber-950/60 text-amber-200'
                    : isLight
                      ? 'border-slate-300 bg-white text-slate-800 hover:bg-slate-100'
                      : 'border-slate-700 bg-[#0d1424] text-slate-200 hover:border-slate-500'
                }`}
              >
                <Power className="w-3.5 h-3.5 shrink-0" />
                <span>{snapshot.simPaused ? '恢复时钟' : '冻结时钟'}</span>
              </button>
            )}

            {/* Diagram Zoom & Reset */}
            <div
              className={`flex items-center rounded-xs border ${
                isLight ? 'border-slate-300 bg-white' : 'border-slate-800 bg-[#0d1424]'
              }`}
            >
              <button
                type="button"
                aria-label="缩小架构图"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
                className="w-7 h-7 flex items-center justify-center cursor-pointer hover:text-sky-400"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 font-mono-tabular text-[11px] min-w-[44px] text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="放大架构图"
                onClick={() => setZoom((z) => Math.min(2.2, Number((z + 0.15).toFixed(2))))}
                className="w-7 h-7 flex items-center justify-center cursor-pointer hover:text-sky-400"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                aria-label="重置视图"
                title="重置平移与缩放"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="w-7 h-7 flex items-center justify-center border-l border-inherit cursor-pointer hover:text-sky-400"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              data-testid="arch-close-btn"
              onClick={onClose}
              className={`h-7 px-2.5 rounded-xs border text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1 transition-colors ${
                isLight
                  ? 'border-slate-300 bg-slate-100 hover:bg-slate-200 text-slate-900'
                  : 'border-slate-700 bg-[#0d1424] hover:border-slate-500 text-slate-200'
              }`}
            >
              <X className="w-3.5 h-3.5" />
              <span>关闭 [ESC]</span>
            </button>
          </div>
        </header>

        {/* Main Asymmetric Workspace: Left Interactive Canvas + Right Developer Inspector */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
          {/* Left Interactive Schematic Stage */}
          <div className="flex-1 min-w-0 min-h-0 flex flex-col overflow-hidden">
            {/* Mode-Specific Top Strip */}
            {viewMode === 'computer' && (
              <div
                data-testid="arch-boolean-register-strip"
                className={`shrink-0 px-3 py-1.5 border-b flex items-center gap-2 overflow-x-auto ${
                  isLight ? 'bg-slate-100/90 border-slate-300' : 'bg-[#060a13] border-slate-800/90'
                }`}
              >
                <span className={`text-[11px] font-semibold whitespace-nowrap shrink-0 ${mutedText}`}>
                  BOOL 寄存器:
                </span>
                {snapshot.booleanRegisters.map((reg) => {
                  const canClick = Boolean(reg.linkedSubsystem && onToggleSubsystem);
                  return (
                    <button
                      key={reg.id}
                      type="button"
                      disabled={!canClick}
                      title={`${reg.label} · ${reg.detail}${canClick ? ' (点击翻转 0/1)' : ''}`}
                      onClick={() => {
                        if (reg.linkedSubsystem && onToggleSubsystem) {
                          onToggleSubsystem(reg.linkedSubsystem);
                        }
                      }}
                      className={`px-2 py-0.5 rounded-xs border font-mono-tabular text-[11px] whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                        canClick ? 'cursor-pointer hover:border-sky-400' : 'cursor-default'
                      } ${
                        reg.bit === 1
                          ? isLight
                            ? 'border-emerald-500/70 bg-emerald-50 text-emerald-900'
                            : 'border-emerald-500/50 bg-emerald-950/50 text-emerald-200'
                          : isLight
                            ? 'border-slate-300 bg-white text-slate-500'
                            : 'border-slate-800 bg-[#0b101c] text-slate-500'
                      }`}
                    >
                      <span>{reg.symbol}</span>
                      <span
                        className={`font-bold ${
                          reg.bit === 1
                            ? isLight
                              ? 'text-emerald-700'
                              : 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        ={reg.bit}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {viewMode === 'mechanical' && (
              <div
                data-testid="arch-mechanical-gauge-strip"
                className={`shrink-0 px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular ${
                  isLight ? 'bg-amber-50/70 border-slate-300 text-slate-800' : 'bg-[#090d16] border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    主飞轮转速: <strong className="text-amber-400">{snapshot.flywheelRpm} RPM</strong>
                  </span>
                  <span>
                    离合耦合子系统: <strong>{snapshot.enabledSubsystems}/{snapshot.totalSubsystems} 啮合</strong>
                  </span>
                  <span>
                    柱塞泵负载: <strong className="text-cyan-400">{snapshot.waterParticles + snapshot.magmaParticles + snapshot.steamParticles} 粒子</strong>
                  </span>
                </div>
                <span className={mutedText}>点击任意齿轮/泵体可查看传动比并直接摘除离合器</span>
              </div>
            )}

            {viewMode === 'heatmap' && (
              <div
                data-testid="arch-heatmap-summary-strip"
                className={`shrink-0 px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular ${
                  isLight ? 'bg-rose-50/60 border-slate-300 text-slate-800' : 'bg-[#090d16] border-slate-800 text-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span>
                    CPU Tick: <strong>{snapshot.cpuTickMs.toFixed(2)} ms</strong>
                  </span>
                  <span>
                    Sim Step: <strong>{snapshot.simStepMs.toFixed(2)} ms</strong>
                  </span>
                  <span>
                    Mesh Build: <strong>{snapshot.meshBuildMs.toFixed(2)} ms</strong>
                  </span>
                  <span>
                    Render Submit: <strong>{snapshot.renderSubmitMs.toFixed(2)} ms</strong>
                  </span>
                  {snapshot.gpuTimeMs !== null && (
                    <span>
                      GPU Pass: <strong className="text-violet-300">{snapshot.gpuTimeMs.toFixed(2)} ms</strong>
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-emerald-400">■ 健康</span>
                  <span className="text-amber-400">■ 温热</span>
                  <span className="text-orange-400">■ 瓶颈</span>
                  <span className="text-rose-400">■ 高危</span>
                </div>
              </div>
            )}

            {/* Pan & Zoom Interactive SVG Stage */}
            <div
              ref={stageRef}
              data-testid="arch-interactive-stage"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`flex-1 min-h-0 relative overflow-hidden select-none touch-none overscroll-contain cursor-grab active:cursor-grabbing ${
                isLight ? 'bg-[#f1f5f9]' : 'bg-[#04070e]'
              }`}
              style={{
                backgroundImage: isLight
                  ? 'radial-gradient(circle, rgba(15,23,42,0.12) 1px, transparent 1px)'
                  : 'radial-gradient(circle, rgba(148,163,184,0.14) 1px, transparent 1px)',
                backgroundSize: '22px 22px',
              }}
            >
              <svg
                viewBox={`0 0 ${SVG_W} ${SVG_H}`}
                className="w-full h-full"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
              >
                <defs>
                  <marker
                    id="arch-arrow-active"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#38bdf8" />
                  </marker>
                  <marker
                    id="arch-arrow-hot"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#f97316" />
                  </marker>
                  <marker
                    id="arch-arrow-idle"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="#475569" />
                  </marker>
                </defs>

                {/* Signal Edges / Mechanical Drive Shafts / Thermal Bus Pipes */}
                {snapshot.edges.map((edge, idx) => {
                  const p1 = nodePositions.get(edge.from);
                  const p2 = nodePositions.get(edge.to);
                  if (!p1 || !p2) return null;

                  const dx = p2.x - p1.x;
                  const dy = p2.y - p1.y;
                  const len = Math.max(1, Math.hypot(dx, dy));
                  const ux = dx / len;
                  const uy = dy / len;
                  const pad = viewMode === 'mechanical' ? 52 : 76;
                  const sx = p1.x + ux * Math.min(pad, len * 0.25);
                  const sy = p1.y + uy * Math.min(pad, len * 0.25);
                  const ex = p2.x - ux * Math.min(pad, len * 0.25);
                  const ey = p2.y - uy * Math.min(pad, len * 0.25);

                  // Gentle quadratic bend to prevent crossing labels
                  const nx = -uy;
                  const ny = ux;
                  const bend = (idx % 2 === 0 ? 1 : -1) * 18;
                  const mx = (sx + ex) * 0.5 + nx * bend;
                  const my = (sy + ey) * 0.5 + ny * bend;
                  const pathD = `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`;

                  const isRelated =
                    edge.from === selectedNode.id || edge.to === selectedNode.id;

                  let strokeColor = '#334155';
                  if (viewMode === 'heatmap') {
                    strokeColor = edge.active ? SEVERITY_COLORS[edge.severity].stroke : '#334155';
                  } else if (viewMode === 'mechanical') {
                    strokeColor = edge.active
                      ? edge.signalKind === 'thermal_flux'
                        ? '#22d3ee'
                        : '#d97706'
                      : '#475569';
                  } else {
                    strokeColor = edge.active
                      ? edge.signalKind === 'thermal_flux'
                        ? '#10b981'
                        : edge.signalKind === 'render'
                          ? '#a78bfa'
                          : '#38bdf8'
                      : '#475569';
                  }

                  const strokeW =
                    viewMode === 'heatmap'
                      ? Math.max(1.8, 1.5 + edge.throughputScore * 4.5)
                      : viewMode === 'mechanical'
                        ? edge.active
                          ? 4.2
                          : 2.2
                        : isRelated
                          ? 2.8
                          : 1.7;

                  // Animated pulse coordinate along quadratic bezier
                  const t = edge.active ? ((mechTimeSec * (0.45 + edge.throughputScore * 0.55) + idx * 0.19) % 1) : 0.5;
                  const invT = 1 - t;
                  const dotX = invT * invT * sx + 2 * invT * t * mx + t * t * ex;
                  const dotY = invT * invT * sy + 2 * invT * t * my + t * t * ey;

                  return (
                    <g key={edge.id} opacity={isRelated || !selectedNode ? 0.96 : 0.55}>
                      {viewMode === 'mechanical' && (
                        <path
                          d={pathD}
                          fill="none"
                          stroke={isLight ? '#cbd5e1' : '#1e293b'}
                          strokeWidth={strokeW + 4}
                          strokeLinecap="round"
                        />
                      )}
                      <path
                        d={pathD}
                        fill="none"
                        stroke={strokeColor}
                        strokeWidth={strokeW}
                        strokeDasharray={edge.active ? (viewMode === 'mechanical' ? '8 5' : undefined) : '5 5'}
                        markerEnd={
                          viewMode === 'mechanical'
                            ? undefined
                            : !edge.active
                              ? 'url(#arch-arrow-idle)'
                              : edge.severity === 'bottleneck' || edge.severity === 'critical'
                                ? 'url(#arch-arrow-hot)'
                                : 'url(#arch-arrow-active)'
                        }
                      />
                      {edge.active && (
                        <circle
                          cx={dotX}
                          cy={dotY}
                          r={viewMode === 'mechanical' ? 4.2 : 3.5}
                          fill={viewMode === 'mechanical' ? '#fde68a' : strokeColor}
                        />
                      )}
                      {isRelated && (
                        <g transform={`translate(${mx}, ${my - 8})`}>
                          <rect
                            x={-68}
                            y={-10}
                            width={136}
                            height={18}
                            rx={2}
                            fill={isLight ? '#ffffff' : '#080c15'}
                            stroke={strokeColor}
                            strokeWidth={0.9}
                          />
                          <text
                            textAnchor="middle"
                            y={3}
                            fontSize={9.5}
                            fill={isLight ? '#0f172a' : '#e2e8f0'}
                            fontFamily="ui-monospace, SFMono-Regular, monospace"
                          >
                            {edge.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Module Nodes */}
                {snapshot.nodes.map((node, idx) => {
                  const pos = nodePositions.get(node.id)!;
                  const isSelected = node.id === selectedNode.id;
                  const sevColor = SEVERITY_COLORS[node.severity];

                  if (viewMode === 'mechanical') {
                    // PRECISION MECHANICAL MODE: Rotating Gears, Flywheel, Hydraulic Pistons & Valves
                    const gearOuter = node.id === 'isosurface_renderer' ? 56 : node.mechanical.mechanismKind === 'pump' ? 46 : 40;
                    const gearInner = gearOuter - 8;
                    const dir = idx % 2 === 0 ? 1 : -1;
                    const angleDeg = node.mechanical.engaged
                      ? dir * mechTimeSec * Math.max(12, node.mechanical.rpm * 0.9)
                      : 0;
                    const gearPath = buildGearPath(0, 0, gearOuter, gearInner, node.mechanical.gearTeeth);
                    const ringStroke = node.mechanical.engaged ? node.accentHex : '#64748b';

                    return (
                      <g
                        key={node.id}
                        data-arch-interactive="true"
                        data-testid={`arch-node-${node.id}`}
                        transform={`translate(${pos.x}, ${pos.y})`}
                        onClick={() => setSelectedNodeId(node.id)}
                        className="cursor-pointer"
                      >
                        {isSelected && (
                          <circle
                            r={gearOuter + 12}
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth={2}
                            strokeDasharray="5 3"
                          />
                        )}

                        {/* Rotating Gear / Flywheel */}
                        <g transform={`rotate(${angleDeg.toFixed(1)})`}>
                          <path
                            d={gearPath}
                            fill={
                              node.mechanical.engaged
                                ? isLight
                                  ? '#e2e8f0'
                                  : '#151e30'
                                : isLight
                                  ? '#f1f5f9'
                                  : '#0b101b'
                            }
                            stroke={ringStroke}
                            strokeWidth={isSelected ? 2.4 : 1.6}
                          />
                          <circle
                            r={gearInner - 9}
                            fill={isLight ? '#f8fafc' : '#090e1a'}
                            stroke={ringStroke}
                            strokeWidth={1.3}
                          />
                          {/* Spokes / Flywheel Governor */}
                          {[0, 60, 120, 180, 240, 300].map((sp) => (
                            <line
                              key={sp}
                              x1={0}
                              y1={0}
                              x2={Math.cos((sp * Math.PI) / 180) * (gearInner - 10)}
                              y2={Math.sin((sp * Math.PI) / 180) * (gearInner - 10)}
                              stroke={ringStroke}
                              strokeWidth={node.id === 'isosurface_renderer' ? 3 : 1.6}
                              opacity={0.75}
                            />
                          ))}
                          <circle r={6} fill={ringStroke} />
                        </g>

                        {/* Hydraulic Piston Chamber for SPH Fluid Pump */}
                        {node.mechanical.mechanismKind === 'pump' && (
                          <g transform={`translate(-62, -26)`}>
                            <rect
                              x={0}
                              y={0}
                              width={20}
                              height={52}
                              rx={2}
                              fill={isLight ? '#e0f2fe' : '#082032'}
                              stroke="#22d3ee"
                              strokeWidth={1.5}
                            />
                            <rect
                              x={3}
                              y={14 + pistonPhase * 0.7}
                              width={14}
                              height={10}
                              fill="#22d3ee"
                            />
                          </g>
                        )}

                        {/* Disengaged Clutch Tag */}
                        {!node.mechanical.engaged && (
                          <g transform="translate(0, -48)">
                            <rect
                              x={-36}
                              y={-9}
                              width={72}
                              height={16}
                              rx={2}
                              fill="#451a03"
                              stroke="#f59e0b"
                              strokeWidth={1}
                            />
                            <text
                              textAnchor="middle"
                              y={3}
                              fontSize={9}
                              fill="#fde68a"
                              fontFamily="ui-monospace, monospace"
                            >
                              离合脱开
                            </text>
                          </g>
                        )}

                        {/* Machine Nameplate */}
                        <g transform={`translate(0, ${gearOuter + 18})`}>
                          <rect
                            x={-84}
                            y={-12}
                            width={168}
                            height={34}
                            rx={3}
                            fill={isLight ? '#ffffff' : '#090e1a'}
                            stroke={isSelected ? '#38bdf8' : ringStroke}
                            strokeWidth={isSelected ? 1.8 : 1.1}
                          />
                          <text
                            textAnchor="middle"
                            y={2}
                            fontSize={11}
                            fontWeight="bold"
                            fill={isLight ? '#0f172a' : '#f8fafc'}
                          >
                            {node.title}
                          </text>
                          <text
                            textAnchor="middle"
                            y={16}
                            fontSize={9.5}
                            fontFamily="ui-monospace, monospace"
                            fill={node.mechanical.engaged ? '#fbbf24' : '#94a3b8'}
                          >
                            {node.mechanical.gearTeeth}齿 · {node.mechanical.rpm} RPM
                          </text>
                        </g>
                      </g>
                    );
                  }

                  // COMPUTER LOW-LEVEL MODE & HEATMAP MODE IC BLOCKS
                  const boxW = 196;
                  const boxH = 82;
                  const borderStroke =
                    viewMode === 'heatmap'
                      ? sevColor.stroke
                      : isSelected
                        ? '#38bdf8'
                        : node.active
                          ? node.accentHex
                          : '#475569';
                  const fillCol =
                    viewMode === 'heatmap'
                      ? isLight
                        ? sevColor.fillLight
                        : sevColor.fillDark
                      : isLight
                        ? '#ffffff'
                        : '#0b1220';

                  return (
                    <g
                      key={node.id}
                      data-arch-interactive="true"
                      data-testid={`arch-node-${node.id}`}
                      transform={`translate(${pos.x - boxW / 2}, ${pos.y - boxH / 2})`}
                      onClick={() => setSelectedNodeId(node.id)}
                      className="cursor-pointer"
                    >
                      {viewMode === 'heatmap' && (node.severity === 'bottleneck' || node.severity === 'critical') && (
                        <rect
                          x={-5}
                          y={-5}
                          width={boxW + 10}
                          height={boxH + 10}
                          rx={6}
                          fill="none"
                          stroke={sevColor.stroke}
                          strokeWidth={1.6}
                          strokeDasharray="4 3"
                        />
                      )}

                      <rect
                        width={boxW}
                        height={boxH}
                        rx={4}
                        fill={fillCol}
                        stroke={borderStroke}
                        strokeWidth={isSelected ? 2.4 : 1.4}
                      />

                      {/* IC Header Strip */}
                      <rect
                        width={boxW}
                        height={21}
                        rx={3}
                        fill={isLight ? '#f1f5f9' : '#10192c'}
                      />
                      <text
                        x={8}
                        y={14}
                        fontSize={9.5}
                        fontWeight="bold"
                        fontFamily="ui-monospace, monospace"
                        fill={viewMode === 'heatmap' ? (isLight ? sevColor.textLight : sevColor.textDark) : node.accentHex}
                      >
                        {node.layerTag}
                      </text>
                      <text
                        x={boxW - 8}
                        y={14}
                        textAnchor="end"
                        fontSize={9.5}
                        fontFamily="ui-monospace, monospace"
                        fill={isLight ? '#475569' : '#94a3b8'}
                      >
                        {viewMode === 'heatmap'
                          ? `${node.avgActiveMs.toFixed(2)}ms · ${node.sharePct.toFixed(1)}%`
                          : node.computeDomain}
                      </text>

                      {/* Module Title */}
                      <text
                        x={9}
                        y={38}
                        fontSize={12}
                        fontWeight="bold"
                        fill={isLight ? '#0f172a' : '#f8fafc'}
                      >
                        {node.title}
                      </text>

                      {/* Primary Structure / Workload */}
                      <text
                        x={9}
                        y={55}
                        fontSize={9.5}
                        fontFamily="ui-monospace, monospace"
                        fill={isLight ? '#334155' : '#cbd5e1'}
                      >
                        {viewMode === 'computer'
                          ? node.dataStructures[0]?.slice(0, 30)
                          : node.workloadLabel.slice(0, 30)}
                      </text>

                      {/* Footer Metric Line */}
                      <text
                        x={9}
                        y={72}
                        fontSize={9.5}
                        fontFamily="ui-monospace, monospace"
                        fill={isLight ? '#475569' : '#94a3b8'}
                      >
                        RAM {formatBytesCompact(node.estimatedMemoryBytes)} · {node.active ? 'ACTIVE' : 'BYPASS'}
                      </text>
                      <circle
                        cx={boxW - 12}
                        cy={69}
                        r={4}
                        fill={node.active ? (viewMode === 'heatmap' ? sevColor.stroke : '#10b981') : '#64748b'}
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Floating Pan/Zoom Hint */}
              <div
                className={`pointer-events-none absolute top-2.5 left-3 px-2 py-1 rounded-xs border text-[10px] font-mono-tabular ${
                  isLight
                    ? 'bg-white/90 border-slate-300 text-slate-600'
                    : 'bg-[#080d18]/90 border-slate-800 text-slate-400'
                }`}
              >
                滚轮独立缩放 · 拖拽画布平移 · 点击任意组件查看遥测与调优
              </div>
            </div>

            {/* Bottom Stage Bar: Memory Slabs (Computer) OR Logic Gates OR Bottleneck Advisories */}
            {viewMode === 'computer' && (
              <div
                data-testid="arch-memory-slab-bar"
                className={`shrink-0 px-3 py-2 border-t space-y-1.5 ${
                  isLight ? 'bg-white border-slate-300' : 'bg-[#080d18] border-slate-800'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-tabular">
                  <span className="font-semibold flex items-center gap-1.5">
                    <HardDrive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span>连续内存布局 (TypedArrays + VRAM 预估总计 {formatBytesCompact(snapshot.totalEstimatedMemoryBytes)})</span>
                  </span>
                  <span className={mutedText}>
                    逻辑门判定: {snapshot.logicGates.filter((g) => g.evaluatesTrue).length}/{snapshot.logicGates.length} 命中主通路
                  </span>
                </div>

                {/* Proportional Stacked Memory Bar */}
                <div className="h-2.5 w-full rounded-xs overflow-hidden flex bg-slate-900 border border-slate-800">
                  {snapshot.memorySlabs.map((slab) => (
                    <div
                      key={slab.id}
                      style={{
                        width: `${Math.max(3, slab.pct)}%`,
                        backgroundColor: slab.accentHex,
                      }}
                      title={`${slab.label}: ${formatBytesCompact(slab.bytes)} (${slab.pct}%) · ${slab.typedArray}`}
                    />
                  ))}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[10px] font-mono-tabular">
                  {snapshot.memorySlabs.map((slab) => (
                    <div
                      key={slab.id}
                      className={`px-2 py-1 rounded-xs border ${cardBg}`}
                      title={slab.note}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate font-semibold" style={{ color: slab.accentHex }}>
                          {slab.label}
                        </span>
                        <span>{slab.pct}%</span>
                      </div>
                      <div className={mutedText}>{formatBytesCompact(slab.bytes)}</div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {viewMode === 'heatmap' && (
              <div
                data-testid="arch-heatmap-advisories-bar"
                className={`shrink-0 px-3 py-2 border-t ${
                  isLight ? 'bg-white border-slate-300' : 'bg-[#080d18] border-slate-800'
                }`}
              >
                <div className="text-[11px] font-semibold mb-1.5 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>实时瓶颈排名与优化抓手</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 max-h-28 overflow-y-auto">
                  {snapshot.advisories.map((adv) => {
                    const sev = SEVERITY_COLORS[adv.severity];
                    return (
                      <div
                        key={adv.id}
                        onClick={() => setSelectedNodeId(adv.targetNodeId)}
                        className={`px-2.5 py-1.5 rounded-xs border cursor-pointer flex items-start justify-between gap-2 ${cardBg}`}
                      >
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold flex items-center gap-1.5">
                            <span
                              className="w-2 h-2 rounded-full shrink-0"
                              style={{ backgroundColor: sev.stroke }}
                            />
                            <span className="truncate">{adv.title}</span>
                          </div>
                          <div className={`text-[10px] truncate ${mutedText}`}>{adv.actionHint}</div>
                        </div>
                        {adv.toggleSubsystemId && onToggleSubsystem && adv.toggleLabel && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleSubsystem(adv.toggleSubsystemId!);
                            }}
                            className="px-2 py-0.5 rounded-xs border border-sky-500/60 bg-sky-950/50 text-[10px] text-sky-200 whitespace-nowrap shrink-0 cursor-pointer hover:bg-sky-900/70"
                          >
                            {adv.toggleLabel}
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right Developer Inspector Sidebar */}
          <aside
            data-testid="arch-inspector-sidebar"
            className={`w-full lg:w-[376px] shrink-0 border-t lg:border-t-0 lg:border-l flex flex-col min-h-0 overflow-y-auto p-3.5 space-y-3.5 ${
              isLight ? 'bg-white border-slate-300' : 'bg-[#090e1a] border-slate-800'
            }`}
          >
            {/* Module Header */}
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span
                  className="font-mono-tabular text-[11px] font-bold"
                  style={{ color: selectedNode.accentHex }}
                >
                  {selectedNode.layerTag} · #{selectedNode.order}
                </span>
                <span
                  className="font-mono-tabular text-[11px] font-semibold"
                  style={{
                    color: isLight
                      ? SEVERITY_COLORS[selectedNode.severity].textLight
                      : SEVERITY_COLORS[selectedNode.severity].textDark,
                  }}
                >
                  {SEVERITY_COLORS[selectedNode.severity].label} · {selectedNode.computeDomain}
                </span>
              </div>
              <h3 className="font-display text-base font-bold leading-snug">{selectedNode.title}</h3>
              <p className={`font-mono-tabular text-[11px] ${mutedText}`}>{selectedNode.subtitle}</p>
            </div>

            {/* Live Performance & Resource Readouts */}
            <div className={`p-2.5 rounded-xs border grid grid-cols-3 gap-2 font-mono-tabular ${cardBg}`}>
              <div>
                <div className={`text-[10px] ${mutedText}`}>帧耗时</div>
                <div className="text-sm font-bold">{selectedNode.avgActiveMs.toFixed(2)} ms</div>
              </div>
              <div>
                <div className={`text-[10px] ${mutedText}`}>帧占比</div>
                <div className="text-sm font-bold text-sky-400">{selectedNode.sharePct.toFixed(1)}%</div>
              </div>
              <div>
                <div className={`text-[10px] ${mutedText}`}>估算内存</div>
                <div className="text-sm font-bold text-amber-400">
                  {formatBytesCompact(selectedNode.estimatedMemoryBytes)}
                </div>
              </div>
            </div>

            {/* Mechanical / Logic / Architecture Breakdown */}
            <div className="space-y-2 text-xs">
              <div>
                <div className={`text-[11px] font-semibold mb-1 flex items-center gap-1 ${mutedText}`}>
                  <Layers className="w-3.5 h-3.5 text-sky-400" />
                  <span>软件架构职责</span>
                </div>
                <p className="leading-relaxed text-xs">{selectedNode.architectureSummary}</p>
              </div>

              <div>
                <div className={`text-[11px] font-semibold mb-1 flex items-center gap-1 ${mutedText}`}>
                  <Activity className="w-3.5 h-3.5 text-emerald-400" />
                  <span>模拟如何运转</span>
                </div>
                <p className="leading-relaxed text-xs">{selectedNode.simulationRole}</p>
              </div>
            </div>

            {/* Mechanical Spec Box */}
            <div className={`p-2.5 rounded-xs border space-y-1 text-xs ${cardBg}`}>
              <div className="flex items-center justify-between">
                <span className="font-semibold flex items-center gap-1.5">
                  <Gauge className="w-3.5 h-3.5 text-amber-400" />
                  <span>机械等效件：{selectedNode.mechanical.mechanismLabel}</span>
                </span>
              </div>
              <div className={`font-mono-tabular text-[11px] ${mutedText}`}>
                齿数 {selectedNode.mechanical.gearTeeth}T · 传动比 {selectedNode.mechanical.gearRatio}× ·{' '}
                {selectedNode.mechanical.flowMetricLabel}
              </div>
            </div>

            {/* Interactive Subsystem Clutch Toggles */}
            {selectedNode.linkedSubsystems.length > 0 && (
              <div className={`p-2.5 rounded-xs border space-y-2 ${cardBg}`}>
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold">子系统离合开关 (实时生效)</span>
                  <span className={`font-mono-tabular text-[10px] ${mutedText}`}>
                    {snapshot.runtimePhase === 'playing' ? '直接作用于模拟步进' : '已写入启动配置'}
                  </span>
                </div>
                <div className="space-y-1.5">
                  {selectedNode.linkedSubsystems.map((subId) => {
                    const meta = SIM_SUBSYSTEM_META.find((m) => m.id === subId);
                    const enabled = snapshot.subsystemsConfig[subId];
                    return (
                      <button
                        key={subId}
                        type="button"
                        data-testid={`arch-toggle-subsystem-${subId}`}
                        disabled={!onToggleSubsystem}
                        onClick={() => onToggleSubsystem?.(subId)}
                        className={`w-full px-2.5 py-1.5 rounded-xs border text-left flex items-center justify-between gap-2 transition-colors ${
                          onToggleSubsystem ? 'cursor-pointer' : 'cursor-default opacity-75'
                        } ${
                          enabled
                            ? isLight
                              ? 'border-emerald-500/60 bg-emerald-50 text-emerald-950'
                              : 'border-emerald-500/45 bg-emerald-950/35 text-emerald-100'
                            : isLight
                              ? 'border-slate-300 bg-slate-100 text-slate-600'
                              : 'border-slate-800 bg-[#070b14] text-slate-400'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-medium truncate">{meta?.label ?? subId}</div>
                          <div className={`text-[10px] truncate ${mutedText}`}>{meta?.computeKind}</div>
                        </div>
                        <span
                          className={`font-mono-tabular text-[11px] font-bold shrink-0 ${
                            enabled ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {enabled ? '啮合 ON' : '脱开 OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Logic Gate Conditions (shown in detail for Computer Mode) */}
            {viewMode === 'computer' && (
              <div className={`p-2.5 rounded-xs border space-y-1.5 ${cardBg}`}>
                <div className="text-[11px] font-semibold">底层分支门电路判定</div>
                {snapshot.logicGates.map((gate) => (
                  <div
                    key={gate.id}
                    className={`p-1.5 rounded-xs border text-[11px] ${
                      isLight ? 'border-slate-200 bg-slate-50' : 'border-slate-800/80 bg-[#070b14]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-mono-tabular">
                      <span className="font-semibold">
                        [{gate.gateType}] {gate.label}
                      </span>
                      <span className={gate.evaluatesTrue ? 'text-emerald-400' : 'text-amber-400'}>
                        {gate.evaluatesTrue ? 'TRUE' : 'ALT'}
                      </span>
                    </div>
                    <div className={`font-mono-tabular text-[10px] truncate ${mutedText}`}>
                      {gate.activeBranch}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Tech Stack, Source Files & Data Structures */}
            <div className={`p-2.5 rounded-xs border space-y-2 text-[11px] ${cardBg}`}>
              <div>
                <div className={`font-semibold mb-1 ${mutedText}`}>技术栈与源码定位</div>
                <div className="font-mono-tabular text-[10.5px] space-y-0.5 text-sky-400">
                  {selectedNode.sourceFiles.map((f) => (
                    <div key={f}>{f}</div>
                  ))}
                </div>
                <div className="mt-1 font-mono-tabular text-[10.5px]">
                  {selectedNode.techStack.join(' · ')}
                </div>
              </div>

              <div>
                <div className={`font-semibold mb-1 ${mutedText}`}>核心数据结构</div>
                <ul className="font-mono-tabular text-[10.5px] space-y-0.5 list-disc list-inside">
                  {selectedNode.dataStructures.map((ds) => (
                    <li key={ds}>{ds}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Incoming / Outgoing Pipeline Links */}
            <div className={`p-2.5 rounded-xs border space-y-1.5 text-[11px] ${cardBg}`}>
              <div className="font-semibold">管线上下游连接</div>
              <div className={`text-[10.5px] ${mutedText}`}>
                输入 ({incomingEdges.length}):{' '}
                {incomingEdges.map((e) => e.label).join(' / ') || '顶层入口'}
              </div>
              <div className={`text-[10.5px] ${mutedText}`}>
                输出 ({outgoingEdges.length}):{' '}
                {outgoingEdges.map((e) => e.label).join(' / ') || '终端汇聚'}
              </div>
            </div>

            {/* Optimization & Developer Improvement Levers */}
            <div className={`p-2.5 rounded-xs border space-y-1.5 text-xs ${cardBg}`}>
              <div className="font-semibold flex items-center gap-1.5 text-amber-400">
                <Wrench className="w-3.5 h-3.5 shrink-0" />
                <span>开发者可改进点与调优建议</span>
              </div>
              {selectedNode.bottleneckReason && (
                <div className="text-[11px] text-rose-400 font-medium">
                  当前告警：{selectedNode.bottleneckReason}
                </div>
              )}
              <ul className="space-y-1 text-[11px] leading-relaxed list-disc list-inside">
                {selectedNode.optimizationLevers.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
