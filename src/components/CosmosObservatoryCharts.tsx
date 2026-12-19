import React, { useState } from 'react';
import {
  BodyComposition,
  LagrangianBody,
  TelemetryHistorySample,
} from '../engine/gravitySandbox';

function fmtSci(val: number, unit = ''): string {
  if (!Number.isFinite(val)) return `--${unit}`;
  const abs = Math.abs(val);
  if (abs === 0) return `0${unit}`;
  if (abs >= 1e5 || (abs > 0 && abs < 1e-2)) {
    return `${val.toExponential(2)}${unit}`;
  }
  return `${val.toFixed(2)}${unit}`;
}

interface ChartSeriesDef {
  id: string;
  title: string;
  unit: string;
  color: string;
  accessor: (s: TelemetryHistorySample) => number;
  formatter?: (v: number) => string;
  secondaryAccessor?: (s: TelemetryHistorySample) => number;
  secondaryLabel?: string;
  secondaryColor?: string;
}

const CHART_SERIES: ReadonlyArray<ChartSeriesDef> = [
  {
    id: 'energy',
    title: '轨道总能量相对漂移 ΔE/E₀',
    unit: '%',
    color: '#10B981',
    accessor: (s) => s.energyDriftRel * 100,
    formatter: (v) => `${v >= 0 ? '+' : ''}${v.toFixed(4)}%`,
  },
  {
    id: 'momentum',
    title: '系统总角动量模长 |L|',
    unit: ' kg·m²/s',
    color: '#06B6D4',
    accessor: (s) => s.totalAngularMomentumMag,
    formatter: (v) => fmtSci(v, ' kg·m²/s'),
  },
  {
    id: 'flux',
    title: 'E↔L 跨界质量通量 (剥离 vs 沉降)',
    unit: ' kg/s',
    color: '#38BDF8',
    accessor: (s) => s.eToLFluxKgS,
    secondaryAccessor: (s) => s.lToEFluxKgS,
    secondaryLabel: 'L→E',
    secondaryColor: '#F59E0B',
    formatter: (v) => fmtSci(v, ' kg/s'),
  },
  {
    id: 'temp',
    title: '选中天体热力学演化 T(t)',
    unit: ' K',
    color: '#F43F5E',
    accessor: (s) => s.selectedTempK,
    formatter: (v) => `${v.toFixed(0)} K`,
  },
];

function buildPolylinePoints(
  samples: ReadonlyArray<TelemetryHistorySample>,
  accessor: (s: TelemetryHistorySample) => number,
  w: number,
  h: number,
  padX: number,
  padY: number,
  minV: number,
  maxV: number,
): { points: string; coords: Array<{ x: number; y: number; val: number }> } {
  const n = samples.length;
  const span = Math.max(1e-9, maxV - minV);
  const innerW = w - padX * 2;
  const innerH = h - padY * 2;
  const coords: Array<{ x: number; y: number; val: number }> = [];
  const pts: string[] = [];

  for (let i = 0; i < n; i++) {
    const val = accessor(samples[i]);
    const tx = n <= 1 ? 0.5 : i / (n - 1);
    const ty = (val - minV) / span;
    const x = padX + tx * innerW;
    const y = h - padY - ty * innerH;
    coords.push({ x, y, val });
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return { points: pts.join(' '), coords };
}

export const CosmosTelemetryCharts: React.FC<{
  history: ReadonlyArray<TelemetryHistorySample>;
}> = ({ history }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const samples = history.length > 0 ? history : [];
  const activeIdx =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < samples.length
      ? hoverIdx
      : samples.length - 1;
  const activeSample = samples[activeIdx] ?? null;

  return (
    <div data-testid="cosmos-telemetry-charts" className="space-y-2">
      <div className="flex items-center justify-between text-[10px] font-mono tabular-nums border border-[#1E293B] bg-[#0B0E17] px-2 py-1">
        <span className="text-[#94A3B8]">
          采样点 {samples.length}/120 · 悬停十字线查看精确物理数值
        </span>
        <span className="text-[#06B6D4]">
          {activeSample ? `t=${activeSample.simTimeSec.toFixed(1)}s` : '等待遥测采样'}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2">
        {CHART_SERIES.map((def) => {
          const vals = samples.map(def.accessor);
          const secVals = def.secondaryAccessor ? samples.map(def.secondaryAccessor) : [];
          const allVals = [...vals, ...secVals].filter(Number.isFinite);
          let minV = allVals.length > 0 ? Math.min(...allVals) : 0;
          let maxV = allVals.length > 0 ? Math.max(...allVals) : 1;
          if (Math.abs(maxV - minV) < 1e-9) {
            const pad = Math.max(1e-4, Math.abs(minV) * 0.05);
            minV -= pad;
            maxV += pad;
          } else {
            const pad = (maxV - minV) * 0.12;
            minV -= pad;
            maxV += pad;
          }

          const W = 320;
          const H = 74;
          const padX = 6;
          const padY = 8;
          const primary = buildPolylinePoints(
            samples,
            def.accessor,
            W,
            H,
            padX,
            padY,
            minV,
            maxV,
          );
          const secondary = def.secondaryAccessor
            ? buildPolylinePoints(samples, def.secondaryAccessor, W, H, padX, padY, minV, maxV)
            : null;

          const curCoord = primary.coords[activeIdx];
          const curVal = activeSample ? def.accessor(activeSample) : 0;
          const curSecVal =
            activeSample && def.secondaryAccessor ? def.secondaryAccessor(activeSample) : null;

          return (
            <div
              key={def.id}
              className="border border-[#1E293B] bg-[#0B0E17] p-1.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[9.5px] font-mono tabular-nums">
                <span className="text-slate-300 truncate">{def.title}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <span style={{ color: def.color }} className="font-semibold">
                    {def.formatter ? def.formatter(curVal) : fmtSci(curVal, def.unit)}
                  </span>
                  {curSecVal !== null && def.secondaryLabel && (
                    <span style={{ color: def.secondaryColor }} className="font-semibold">
                      {def.secondaryLabel}:{' '}
                      {def.formatter ? def.formatter(curSecVal) : fmtSci(curSecVal, def.unit)}
                    </span>
                  )}
                </div>
              </div>

              <svg
                viewBox={`0 0 ${W} ${H}`}
                className="w-full h-[64px] block bg-[#07090E] border border-[#1E293B] cursor-crosshair"
                onMouseMove={(e) => {
                  if (samples.length === 0) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = Math.max(
                    0,
                    Math.min(1, (e.clientX - rect.left) / Math.max(1, rect.width)),
                  );
                  setHoverIdx(Math.round(ratio * (samples.length - 1)));
                }}
                onMouseLeave={() => setHoverIdx(null)}
              >
                {/* Reference grid */}
                <line x1={padX} y1={H * 0.5} x2={W - padX} y2={H * 0.5} stroke="#1E293B" strokeDasharray="3 3" strokeWidth="0.7" />
                <line x1={padX} y1={padY} x2={W - padX} y2={padY} stroke="#111827" strokeWidth="0.7" />
                <line x1={padX} y1={H - padY} x2={W - padX} y2={H - padY} stroke="#111827" strokeWidth="0.7" />

                {secondary && secondary.coords.length > 0 && (
                  <polyline
                    fill="none"
                    stroke={def.secondaryColor}
                    strokeWidth="1.35"
                    strokeDasharray="3 2"
                    points={secondary.points}
                  />
                )}
                {primary.coords.length > 0 && (
                  <polyline
                    fill="none"
                    stroke={def.color}
                    strokeWidth="1.6"
                    points={primary.points}
                  />
                )}

                {curCoord && (
                  <>
                    <line
                      x1={curCoord.x}
                      y1={2}
                      x2={curCoord.x}
                      y2={H - 2}
                      stroke="#94A3B8"
                      strokeWidth="0.8"
                      strokeDasharray="2 2"
                    />
                    <circle
                      cx={curCoord.x}
                      cy={curCoord.y}
                      r="2.8"
                      fill={def.color}
                      stroke="#07090E"
                      strokeWidth="1"
                    />
                  </>
                )}
              </svg>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const COMP_COLORS: Record<BodyComposition, { core: string; mantle: string; crust: string; label: string }> = {
  iron: { core: '#E2E8F0', mantle: '#94A3B8', crust: '#475569', label: '纯铁镍致密核' },
  silicate: { core: '#F59E0B', mantle: '#B45309', crust: '#78716C', label: '铁核/硅酸盐幔/玄武壳' },
  icy: { core: '#64748B', mantle: '#38BDF8', crust: '#BAE6FD', label: '岩核/高压冰幔/水冰壳' },
  gas: { core: '#94A3B8', mantle: '#38BDF8', crust: '#06B6D4', label: '超临界金属氢/氦包层' },
  plasma: { core: '#FEF08A', mantle: '#F59E0B', crust: '#FB923C', label: '核聚变辐射区/对流等离子层' },
  exotic: { core: '#C084FC', mantle: '#7C3AED', crust: '#22D3EE', label: '相对论简并奇异态视界' },
};

export const CelestialStrataDiagram: React.FC<{
  body: Omit<LagrangianBody, 'trail'>;
}> = ({ body }) => {
  const palette = COMP_COLORS[body.composition] ?? COMP_COLORS.silicate;
  return (
    <div className="border border-[#1E293B] bg-[#07090E] p-2 flex items-center gap-2.5">
      <svg viewBox="0 0 88 88" className="w-[74px] h-[74px] shrink-0 block">
        <defs>
          <clipPath id={`strata-clip-${body.id}`}>
            <circle cx="44" cy="44" r="34" />
          </clipPath>
        </defs>
        {body.hasRing && (
          <ellipse
            cx="44"
            cy="44"
            rx="42"
            ry="13"
            fill="none"
            stroke="#38BDF8"
            strokeOpacity="0.55"
            strokeWidth="2.5"
            transform="rotate(-14 44 44)"
          />
        )}
        <g clipPath={`url(#strata-clip-${body.id})`}>
          <circle cx="44" cy="44" r="34" fill={palette.crust} />
          <circle cx="44" cy="44" r="24" fill={palette.mantle} />
          <circle cx="44" cy="44" r="12" fill={palette.core} />
        </g>
        <circle cx="44" cy="44" r="34" fill="none" stroke="#94A3B8" strokeWidth="1" />
        {/* Cutaway wedge lines */}
        <line x1="44" y1="44" x2="78" y2="44" stroke="#07090E" strokeWidth="1.2" />
        <line x1="44" y1="44" x2="44" y2="10" stroke="#07090E" strokeWidth="1.2" />
      </svg>

      <div className="flex-1 min-w-0 space-y-1 text-[9.5px] font-mono tabular-nums">
        <div className="text-slate-100 font-semibold truncate">{palette.label}</div>
        <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 text-[#94A3B8]">
          <span>密度: {body.densityKgM3.toFixed(0)} kg/m³</span>
          <span>温度: {body.temperatureK.toFixed(0)} K</span>
          <span>挥发物: {(body.volatileFraction * 100).toFixed(0)}%</span>
          <span>抗张: {(body.tensileStrengthPa / 1e6).toFixed(1)} MPa</span>
        </div>
        <div className="text-[9px] text-[#06B6D4]">
          流体洛希 {body.rocheFluidRadius.toFixed(1)}m · 刚体洛希 {body.rocheRigidRadius.toFixed(1)}m
        </div>
      </div>
    </div>
  );
};
