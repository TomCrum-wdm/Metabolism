import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Compass,
  Cpu,
  Flame,
  Globe2,
  Layers,
  Map as MapIcon,
  Pause,
  Play,
  Sparkles,
  TrendingUp,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import { dirToLonLat } from '../engine/cartography';
import {
  GeodynamicLutSnapshot,
  PlanetaryEpochId,
} from '../engine/geodynamicPlanetogenesis';
import {
  CrossEpochProfileEntry,
  getEpochDescriptor,
  LifecycleHistoryPoint,
  PLANETARY_EPOCHS,
  PLANETARY_FATE_META,
} from '../engine/planetaryLifecycle';
import {
  HZ_STATUS_META,
  StellarAstrophysicsParams,
} from '../engine/stellarAstrophysics';
import { SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';
import { PagedScrollContainer } from './PagedScrollbar';
import { RightInspectorTab } from './RightInspectorDock';

export type ObservatorySubTab = 'tectonics' | 'causal' | 'evolution' | 'astrophysics';
type TectonicLayerMode = 'plate_stress' | 'hypsometry' | 'plume_drainage' | 'isostasy';

interface PlanetaryObservatoryPanelProps {
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  lutSnapshot: GeodynamicLutSnapshot | null;
  crossEpochProfiles?: CrossEpochProfileEntry[];
  onJumpLifecycleEpoch: (epoch: PlanetaryEpochId) => void;
  onSetLifecycleParams: (partial: {
    lifecycleEnabled?: boolean;
    couplingEnabled?: boolean;
    timeScaleGaPerSec?: number;
    ageGa?: number;
  }) => void;
  onSetAstrophysicsParams?: (partial: Partial<StellarAstrophysicsParams>) => void;
  onTriggerGiantSlingshot?: () => void;
  onTriggerGeologicalEvent?: (
    kind: 'volcano' | 'quake' | 'uplift' | 'erosion' | 'hydrothermal',
  ) => void;
  onSelectRightTab: (tab: RightInspectorTab) => void;
  onOpenMaps: () => void;
  onOpenSeedModal: () => void;
  onClose: () => void;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function bilerpLut(
  arr: Float32Array,
  w: number,
  h: number,
  u: number,
  v: number,
): number {
  const fxFull = u * w - 0.5;
  const fyFull = clamp(v * h - 0.5, 0, h - 1.001);
  const x0 = ((Math.floor(fxFull) % w) + w) % w;
  const x1 = (x0 + 1) % w;
  const y0 = clamp(Math.floor(fyFull), 0, h - 1);
  const y1 = clamp(y0 + 1, 0, h - 1);
  const tx = fxFull - Math.floor(fxFull);
  const ty = fyFull - Math.floor(fyFull);
  const i00 = y0 * w + x0;
  const i10 = y0 * w + x1;
  const i01 = y1 * w + x0;
  const i11 = y1 * w + x1;
  const top = arr[i00] + (arr[i10] - arr[i00]) * tx;
  const bot = arr[i01] + (arr[i11] - arr[i01]) * tx;
  return top + (bot - top) * ty;
}

type HistoryMetricKey =
  | 'surfaceMeanTempC'
  | 'coreHeatTw'
  | 'atmosphericO2Pct'
  | 'ozoneColumnDu'
  | 'planetaryAlbedoPct'
  | 'volatileCo2Bar'
  | 'oceanLiquidPct'
  | 'isostaticMeanM'
  | 'homeostasisIndex';

const HISTORY_SERIES: ReadonlyArray<{
  key: HistoryMetricKey;
  label: string;
  unit: string;
  color: string;
  min: number;
  max: number;
  getVal: (p: LifecycleHistoryPoint) => number;
}> = [
  {
    key: 'surfaceMeanTempC',
    label: '均温',
    unit: '°C',
    color: '#fbbf24',
    min: -60,
    max: 450,
    getVal: (p) => p.surfaceMeanTempC,
  },
  {
    key: 'coreHeatTw',
    label: '核热',
    unit: 'TW',
    color: '#fb923c',
    min: 0,
    max: 160,
    getVal: (p) => p.coreHeatTw,
  },
  {
    key: 'atmosphericO2Pct',
    label: 'O₂',
    unit: '%',
    color: '#34d399',
    min: 0,
    max: 30,
    getVal: (p) => p.atmosphericO2Pct,
  },
  {
    key: 'ozoneColumnDu',
    label: 'O₃',
    unit: 'DU',
    color: '#2dd4bf',
    min: 0,
    max: 420,
    getVal: (p) => p.ozoneColumnDu ?? 0,
  },
  {
    key: 'planetaryAlbedoPct',
    label: '反照率',
    unit: '%',
    color: '#e2e8f0',
    min: 5,
    max: 78,
    getVal: (p) => (p.planetaryAlbedo ?? 0.3) * 100,
  },
  {
    key: 'volatileCo2Bar',
    label: 'CO₂',
    unit: 'bar',
    color: '#fb7185',
    min: 0,
    max: 5,
    getVal: (p) => p.volatileCo2Bar,
  },
  {
    key: 'oceanLiquidPct',
    label: '液态水',
    unit: '%',
    color: '#38bdf8',
    min: 0,
    max: 100,
    getVal: (p) => p.oceanLiquidFraction * 100,
  },
  {
    key: 'isostaticMeanM',
    label: '均衡',
    unit: 'm',
    color: '#a3e635',
    min: -0.5,
    max: 0.5,
    getVal: (p) => p.isostaticMeanM ?? 0,
  },
  {
    key: 'homeostasisIndex',
    label: '稳态',
    unit: '/100',
    color: '#a78bfa',
    min: 0,
    max: 100,
    getVal: (p) => p.homeostasisIndex,
  },
];

export const PlanetaryObservatoryPanel: React.FC<PlanetaryObservatoryPanelProps> = ({
  telemetry,
  config,
  lutSnapshot,
  crossEpochProfiles,
  onJumpLifecycleEpoch,
  onSetLifecycleParams,
  onSetAstrophysicsParams,
  onTriggerGiantSlingshot,
  onTriggerGeologicalEvent,
  onSelectRightTab,
  onOpenMaps,
  onOpenSeedModal,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<ObservatorySubTab>('tectonics');
  const [layerMode, setLayerMode] = useState<TectonicLayerMode>('plate_stress');
  const [compareEpochA, setCompareEpochA] = useState<PlanetaryEpochId>('epoch1_magma_ocean');
  const [compareEpochB, setCompareEpochB] = useState<PlanetaryEpochId>('epoch4_biosphere_homeostasis');
  const [visibleSeries, setVisibleSeries] = useState<Record<HistoryMetricKey, boolean>>({
    surfaceMeanTempC: true,
    coreHeatTw: true,
    atmosphericO2Pct: true,
    ozoneColumnDu: false,
    planetaryAlbedoPct: false,
    volatileCo2Bar: false,
    oceanLiquidPct: true,
    isostaticMeanM: false,
    homeostasisIndex: false,
  });
  const [hoveredHistIdx, setHoveredHistIdx] = useState<number | null>(null);
  const mapCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const lc = telemetry.lifecycle;
  const epochDesc = getEpochDescriptor(lc.epoch);
  const fateMeta = PLANETARY_FATE_META[lc.fate];
  const geoReadout = telemetry.hoveredGeodynamics ?? telemetry.playerGeodynamics;
  const isHoverGeo = Boolean(telemetry.hoveredGeodynamics);

  // Render spherical geodynamic LUT projection on Canvas2D (zero mock data)
  useEffect(() => {
    if (subTab !== 'tectonics') return;
    const canvas = mapCanvasRef.current;
    if (!canvas || !lutSnapshot) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = 256;
    const H = 128;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W;
      canvas.height = H;
    }

    const img = ctx.createImageData(W, H);
    const px = img.data;
    const {
      width: lw,
      height: lh,
      elevM,
      isostasyM,
      continental,
      convergence,
      plumeHeat,
      drainage,
      faultShear,
      summary,
    } = lutSnapshot;
    const minE = Math.min(-0.6, summary.trenchDepthM);
    const maxE = Math.max(0.8, summary.peakElevationM);
    const spanE = Math.max(0.2, maxE - minE);

    for (let y = 0; y < H; y++) {
      const v = (y + 0.5) / H;
      for (let x = 0; x < W; x++) {
        const u = (x + 0.5) / W;
        const pIdx = (y * W + x) * 4;
        const elev = bilerpLut(elevM, lw, lh, u, v);
        const iso = isostasyM ? bilerpLut(isostasyM, lw, lh, u, v) : 0;
        const cont = bilerpLut(continental, lw, lh, u, v);
        const conv = bilerpLut(convergence, lw, lh, u, v);
        const plume = bilerpLut(plumeHeat, lw, lh, u, v);
        const drain = bilerpLut(drainage, lw, lh, u, v);
        const shear = bilerpLut(faultShear, lw, lh, u, v);

        let r = 0.08;
        let g = 0.12;
        let b = 0.2;

        if (layerMode === 'plate_stress') {
          const isCont = cont >= 0.46;
          r = isCont ? 0.22 : 0.07;
          g = isCont ? 0.25 : 0.13;
          b = isCont ? 0.29 : 0.23;

          if (conv > 0.06) {
            const c = clamp(conv * 1.2, 0, 1);
            r = r * (1 - c) + 0.94 * c;
            g = g * (1 - c) + 0.26 * c;
            b = b * (1 - c) + 0.16 * c;
          } else if (conv < -0.06) {
            const d = clamp(-conv * 1.25, 0, 1);
            r = r * (1 - d) + 0.1 * d;
            g = g * (1 - d) + 0.72 * d;
            b = b * (1 - d) + 0.96 * d;
          }
          if (shear > 0.2) {
            const s = clamp((shear - 0.2) * 1.15, 0, 0.7);
            r = r * (1 - s) + 0.96 * s;
            g = g * (1 - s) + 0.78 * s;
            b = b * (1 - s) + 0.18 * s;
          }
        } else if (layerMode === 'hypsometry') {
          const ne = clamp((elev - minE) / spanE, 0, 1);
          if (elev < 0) {
            const d = clamp((elev - minE) / Math.max(0.1, -minE), 0, 1);
            r = 0.04 + d * 0.1;
            g = 0.18 + d * 0.36;
            b = 0.46 + d * 0.38;
          } else {
            r = 0.18 + ne * 0.68;
            g = 0.48 + (1 - Math.abs(ne - 0.6) * 1.4) * 0.28;
            b = 0.22 + (ne > 0.85 ? (ne - 0.85) * 4.2 : 0);
          }
        } else if (layerMode === 'isostasy') {
          const isCont = cont >= 0.46;
          r = isCont ? 0.16 : 0.07;
          g = isCont ? 0.19 : 0.11;
          b = isCont ? 0.24 : 0.18;
          if (iso >= 0.02) {
            const up = clamp(iso / Math.max(0.2, lutSnapshot.radius * 0.03), 0, 1);
            r = r * (1 - up) + (0.09 + up * 0.84) * up;
            g = g * (1 - up) + (0.76 - up * 0.1) * up;
            b = b * (1 - up) + (0.48 - up * 0.34) * up;
          } else if (iso <= -0.02) {
            const sub = clamp(-iso / Math.max(0.2, lutSnapshot.radius * 0.03), 0, 1);
            r = r * (1 - sub) + 0.11 * sub;
            g = g * (1 - sub) + (0.38 + sub * 0.34) * sub;
            b = b * (1 - sub) + 0.94 * sub;
          }
        } else {
          // plume_drainage
          r = cont >= 0.46 ? 0.15 : 0.06;
          g = cont >= 0.46 ? 0.18 : 0.11;
          b = cont >= 0.46 ? 0.22 : 0.19;
          if (plume > 0.2) {
            const p = clamp((plume - 0.2) * 1.35, 0, 1);
            r = r * (1 - p) + 0.98 * p;
            g = g * (1 - p) + 0.36 * p;
            b = b * (1 - p) + 0.66 * p;
          }
          if (drain > 3.5) {
            const w = clamp(Math.log1p(drain - 3.5) / 3.2, 0, 0.92);
            r = r * (1 - w) + 0.14 * w;
            g = g * (1 - w) + 0.94 * w;
            b = b * (1 - w) + 0.88 * w;
          }
        }

        // Subtle 30-deg graticule lines
        if (x % 21 === 0 || y % 21 === 0) {
          r = r * 0.84 + 0.06;
          g = g * 0.84 + 0.09;
          b = b * 0.84 + 0.14;
        }

        px[pIdx] = clamp(Math.round(r * 255), 0, 255);
        px[pIdx + 1] = clamp(Math.round(g * 255), 0, 255);
        px[pIdx + 2] = clamp(Math.round(b * 255), 0, 255);
        px[pIdx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);

    // Helper: unit dir -> equirectangular canvas (x, y)
    const dirToPx = (dx: number, dy: number, dz: number): [number, number] => {
      const sph = dirToLonLat(dx, dy, dz);
      const u = sph.lonRad / (Math.PI * 2) + 0.5;
      const v = 0.5 - sph.latRad / Math.PI;
      return [u * W, v * H];
    };

    // Draw crater rings
    if (layerMode === 'plume_drainage' || layerMode === 'hypsometry') {
      ctx.save();
      ctx.strokeStyle = 'rgba(226, 232, 240, 0.48)';
      ctx.lineWidth = 0.9;
      for (const cr of lutSnapshot.craters) {
        const [cx, cy] = dirToPx(cr.dir[0], cr.dir[1], cr.dir[2]);
        const rx = clamp((cr.angularRadiusRad / Math.PI) * H, 2, 16);
        ctx.beginPath();
        ctx.arc(cx, cy, rx, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw mantle plume hotspots
    for (const mp of lutSnapshot.plumes) {
      const [mx, my] = dirToPx(mp.dir[0], mp.dir[1], mp.dir[2]);
      ctx.save();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(mx, my, 4.2, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Draw tectonic plate nuclei & Euler drift velocity vectors
    for (const pl of lutSnapshot.plates) {
      const [nx, ny, nz] = pl.nucleusDir;
      const [ox, oy, oz] = pl.eulerOmega;
      const [px0, py0] = dirToPx(nx, ny, nz);
      // v = omega x r
      const vx = oy * nz - oz * ny;
      const vy = oz * nx - ox * nz;
      const vz = ox * ny - oy * nx;
      const [px1, py1] = dirToPx(nx + vx * 0.24, ny + vy * 0.24, nz + vz * 0.24);

      ctx.save();
      if (Math.hypot(px1 - px0, py1 - py0) < W * 0.35) {
        ctx.strokeStyle = pl.isContinental ? '#fde68a' : '#7dd3fc';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(px0, py0);
        ctx.lineTo(px1, py1);
        ctx.stroke();
      }
      ctx.fillStyle = pl.isContinental ? '#f59e0b' : '#0284c7';
      ctx.fillRect(px0 - 5, py0 - 4, 10, 8);
      ctx.font = 'bold 7px monospace';
      ctx.fillStyle = '#04070e';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${pl.isContinental ? 'C' : 'O'}${pl.id}`, px0, py0 + 0.5);
      ctx.restore();
    }

    // Draw player POS crosshair
    const pU = ((telemetry.playerLonDeg / 360) + 0.5 + 1) % 1;
    const pV = clamp(0.5 - telemetry.playerLatDeg / 180, 0, 1);
    const ppx = pU * W;
    const ppy = pV * H;
    ctx.save();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(ppx - 5, ppy);
    ctx.lineTo(ppx + 5, ppy);
    ctx.moveTo(ppx, ppy - 5);
    ctx.lineTo(ppx, ppy + 5);
    ctx.stroke();
    ctx.restore();

    // Draw hovered cursor CUR crosshair if present
    if (telemetry.hoveredWorldPos) {
      const [hx, hy, hz] = telemetry.hoveredWorldPos;
      const [cpx, cpy] = dirToPx(hx, hy, hz);
      ctx.save();
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(cpx - 3, cpy - 3, 6, 6);
      ctx.restore();
    }
  }, [
    layerMode,
    lutSnapshot,
    subTab,
    telemetry.hoveredWorldPos,
    telemetry.playerLatDeg,
    telemetry.playerLonDeg,
  ]);

  // Build deep-time multi-series SVG paths
  const historyChart = useMemo(() => {
    const pts = telemetry.lifecycleHistory ?? [];
    const W = 340;
    const H = 148;
    const padL = 6;
    const padR = 6;
    const padT = 8;
    const padB = 18;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    if (pts.length === 0) {
      return { W, H, minAge: 0, maxAge: 6, seriesPaths: [], pts: [] as LifecycleHistoryPoint[] };
    }
    const minAge = pts[0].ageGa;
    const maxAge = Math.max(minAge + 0.4, pts[pts.length - 1].ageGa);
    const ageSpan = Math.max(0.1, maxAge - minAge);

    const seriesPaths = HISTORY_SERIES.filter((s) => visibleSeries[s.key]).map((s) => {
      const coords = pts.map((p, idx) => {
        const x =
          pts.length === 1
            ? padL + innerW * 0.5
            : padL + ((p.ageGa - minAge) / ageSpan) * innerW;
        const val = s.getVal(p);
        const norm = clamp((val - s.min) / (s.max - s.min || 1), 0, 1);
        const y = padT + (1 - norm) * innerH;
        return { x, y, val, idx };
      });
      const d =
        coords.length === 1
          ? `M ${coords[0].x.toFixed(1)},${coords[0].y.toFixed(1)} L ${(coords[0].x + 2).toFixed(1)},${coords[0].y.toFixed(1)}`
          : `M ${coords.map((c) => `${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' L ')}`;
      return { ...s, d, coords };
    });

    return { W, H, minAge, maxAge, seriesPaths, pts };
  }, [telemetry.lifecycleHistory, visibleSeries]);

  const activeHistPoint =
    hoveredHistIdx !== null && historyChart.pts[hoveredHistIdx]
      ? historyChart.pts[hoveredHistIdx]
      : historyChart.pts[historyChart.pts.length - 1] ?? null;

  // Atmospheric partial pressure segments (bar -> %)
  const atmoSegments = useMemo(() => {
    const total = Math.max(0.05, lc.effectiveSurfaceAtm);
    const o2Bar = (lc.atmosphericO2Pct / 100) * total;
    const co2Bar = lc.volatileCo2Bar;
    const h2oBar = lc.volatileH2oBar;
    const n2Bar = Math.max(0, total - o2Bar - co2Bar - h2oBar);
    const sum = Math.max(0.001, n2Bar + co2Bar + h2oBar + o2Bar);
    return [
      { id: 'N₂', label: 'N₂ 惰性背景', bar: n2Bar, pct: (n2Bar / sum) * 100, color: '#64748b' },
      { id: 'CO₂', label: 'CO₂ 温室碳库', bar: co2Bar, pct: (co2Bar / sum) * 100, color: '#f43f5e' },
      { id: 'H₂O', label: 'H₂O 潜热蒸汽', bar: h2oBar, pct: (h2oBar / sum) * 100, color: '#38bdf8' },
      { id: 'O₂', label: 'O₂ 代谢氧', bar: o2Bar, pct: (o2Bar / sum) * 100, color: '#10b981' },
    ];
  }, [lc.atmosphericO2Pct, lc.effectiveSurfaceAtm, lc.volatileCo2Bar, lc.volatileH2oBar]);

  const metSnap = telemetry.metabolismSummary;

  return (
    <aside
      data-testid="planetary-observatory-panel"
      className="flex-1 min-h-0 flex flex-col bg-[#080c15] text-slate-100 overflow-visible"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 px-3 py-2 bg-[#0b101d] shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <Globe2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="font-display text-xs font-semibold text-white truncate">
            星球系统演化观测台
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={onOpenMaps}
            title="打开全屏多投影地图与切片剖面工作站 [N]"
            className="h-6 px-1.5 rounded-xs border border-slate-700 bg-[#0d1322] hover:border-cyan-400 text-[10px] text-cyan-200 flex items-center gap-1 cursor-pointer whitespace-nowrap"
          >
            <MapIcon className="w-3 h-3" />
            <span>全图</span>
          </button>
          <button
            type="button"
            aria-label="关闭演化观测台"
            onClick={onClose}
            className="w-6 h-6 rounded-xs border border-slate-800 bg-[#0d1322] hover:border-slate-500 text-slate-300 flex items-center justify-center cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Persistent Epoch 0-5 Stepper + Fate Banner + Clock */}
      <div className="border-b border-slate-800 bg-[#070b14] px-2.5 py-2 space-y-1.5 shrink-0 font-mono-tabular">
        <div className="flex items-center justify-between gap-1.5 text-[10.5px]">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-white font-semibold">{lc.ageGa.toFixed(2)} Ga</span>
            <span
              className={`px-1.5 py-0.5 rounded-xs border text-[9.5px] font-medium whitespace-nowrap ${fateMeta.toneClass}`}
              title={fateMeta.summary}
            >
              {fateMeta.glyph} {fateMeta.label}
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() =>
                onSetLifecycleParams({
                  timeScaleGaPerSec: lc.timeScaleGaPerSec > 0 ? 0 : 0.2,
                })
              }
              className={`h-5 px-1.5 rounded-xs border text-[9.5px] flex items-center gap-1 cursor-pointer ${
                lc.timeScaleGaPerSec > 0
                  ? 'border-cyan-400 bg-cyan-950/70 text-cyan-100'
                  : 'border-slate-700 bg-[#0b101d] text-slate-300 hover:border-cyan-400'
              }`}
              title="切换深时演化时钟运行状态"
            >
              {lc.timeScaleGaPerSec > 0 ? (
                <>
                  <Pause className="w-2.5 h-2.5" />
                  <span>{lc.timeScaleGaPerSec}Ga/s</span>
                </>
              ) : (
                <>
                  <Play className="w-2.5 h-2.5" />
                  <span>推进演化</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                onSetLifecycleParams({ couplingEnabled: !lc.couplingEnabled })
              }
              className={`h-5 px-1.5 rounded-xs border text-[9.5px] cursor-pointer ${
                lc.couplingEnabled
                  ? 'border-emerald-500/60 bg-emerald-950/50 text-emerald-200'
                  : 'border-slate-700 bg-[#0b101d] text-slate-400'
              }`}
              title="开关：地质代谢-大气-热通量双向物理耦合"
            >
              耦合:{lc.couplingEnabled ? '开' : '关'}
            </button>
          </div>
        </div>

        {/* 6-Epoch Interactive Stepper */}
        <div className="grid grid-cols-6 gap-0.5">
          {PLANETARY_EPOCHS.map((ep, idx) => {
            const active = ep.id === lc.epoch;
            return (
              <button
                key={ep.id}
                type="button"
                data-testid={`obs-epoch-${ep.id}`}
                onClick={() => onJumpLifecycleEpoch(ep.id)}
                title={`${ep.label} · ${ep.summary}`}
                className={`h-5 rounded-xs border text-[9px] truncate px-0.5 cursor-pointer transition-colors ${
                  active
                    ? 'border-cyan-400 bg-cyan-950/80 text-white font-semibold'
                    : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-slate-200'
                }`}
              >
                E{idx}·{ep.shortLabel.slice(0, 2)}
              </button>
            );
          })}
        </div>

        <div className="text-[9.5px] font-sans text-slate-400 truncate" title={epochDesc.summary}>
          {epochDesc.label} — {epochDesc.summary}
        </div>
      </div>

      {/* Observatory Sub-View Switcher */}
      <div className="grid grid-cols-4 border-b border-slate-800 bg-[#090e1a] p-1 gap-1 shrink-0 text-[10px]">
        {(
          [
            { id: 'tectonics', label: '板块/热柱', icon: <Layers className="w-3 h-3" /> },
            { id: 'causal', label: '因果通量网', icon: <Activity className="w-3 h-3" /> },
            { id: 'evolution', label: '深时曲线', icon: <TrendingUp className="w-3 h-3" /> },
            { id: 'astrophysics', label: '恒星/跨纪元', icon: <Sparkles className="w-3 h-3" /> },
          ] as const
        ).map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`obs-subtab-${t.id}`}
              onClick={() => setSubTab(t.id)}
              className={`h-6 px-1 rounded-xs border flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${
                active
                  ? 'border-cyan-400 bg-cyan-950/75 text-white font-medium'
                  : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Body */}
      <PagedScrollContainer
        outwardSide="left"
        pagerPlacement="footer"
        testId="observatory-scroller"
        bottomOverscroll
        className="flex-1 min-h-0"
        viewportClassName="p-2.5 flex flex-col gap-2.5 text-[11px]"
      >
        {subTab === 'tectonics' && (
          <>
            {lutSnapshot ? (
              <div className="rounded-xs border border-slate-800 bg-[#050810] p-2 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[10.5px] font-semibold text-cyan-300">
                    球面动力学物理场 ({lutSnapshot.summary.plateCount} 板块 · {lutSnapshot.summary.plumeCount} 热柱)
                  </span>
                  <div className="flex items-center gap-0.5">
                    {(
                      [
                        { id: 'plate_stress', label: '应力' },
                        { id: 'hypsometry', label: '海陆' },
                        { id: 'plume_drainage', label: '热柱河网' },
                        { id: 'isostasy', label: '均衡' },
                      ] as const
                    ).map((lm) => (
                      <button
                        key={lm.id}
                        type="button"
                        data-testid={`obs-layer-${lm.id}`}
                        onClick={() => setLayerMode(lm.id)}
                        className={`h-5 px-1.5 rounded-xs border text-[9.5px] cursor-pointer ${
                          layerMode === lm.id
                            ? 'border-sky-400 bg-sky-950/75 text-white'
                            : 'border-slate-800 bg-[#0b101d] text-slate-400 hover:text-white'
                        }`}
                      >
                        {lm.label}
                      </button>
                    ))}
                  </div>
                </div>

                <canvas
                  ref={mapCanvasRef}
                  data-testid="obs-geodynamic-canvas"
                  className="w-full aspect-[2/1] rounded-xs border border-slate-800 block bg-[#04070e]"
                />

                {/* Layer Color Key */}
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[9.5px] font-mono-tabular text-slate-400">
                  {layerMode === 'plate_stress' ? (
                    <>
                      <span className="text-rose-300">■ 俯冲挤压 (+σ)</span>
                      <span className="text-cyan-300">■ 洋脊裂谷 (-σ)</span>
                      <span className="text-amber-300">■ 走滑断裂</span>
                      <span className="text-pink-300">○ 地幔羽流</span>
                    </>
                  ) : layerMode === 'hypsometry' ? (
                    <>
                      <span className="text-sky-300">■ 海盆 ({lutSnapshot.summary.trenchDepthM.toFixed(2)}m)</span>
                      <span className="text-emerald-300">■ 大陆架/平原</span>
                      <span className="text-amber-200">■ 造山峰顶 (+{lutSnapshot.summary.peakElevationM.toFixed(2)}m)</span>
                    </>
                  ) : layerMode === 'isostasy' ? (
                    <>
                      <span className="text-emerald-300">■ 冰后/剥蚀回弹 (+m)</span>
                      <span className="text-sky-300">■ 盆地载荷沉降 (-m)</span>
                      <span className="text-slate-300">
                        均移 {lc.isostaticMeanM >= 0 ? '+' : ''}
                        {lc.isostaticMeanM.toFixed(2)}m
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-pink-300">■ 地幔热柱通道</span>
                      <span className="text-teal-300">■ 汇流河网 (Max {lutSnapshot.summary.maxDrainageArea.toFixed(0)})</span>
                      <span className="text-slate-300">○ Pi-缩放撞击坑</span>
                    </>
                  )}
                  <span className="ml-auto text-sky-300">+ 角色 / □ 光标</span>
                </div>
              </div>
            ) : (
              <div className="rounded-xs border border-amber-500/40 bg-amber-950/20 p-2.5 space-y-1.5 text-[10.5px]">
                <div className="font-semibold text-amber-200">
                  当前世界使用经典分形噪声生成器 (classic_noise)
                </div>
                <p className="text-slate-400 text-[10px]">
                  经典噪声模式下无球面构造板块与地幔热柱查找表。可在种子生成器中切换至「真实地球动力学构造」以解锁板块碰撞边界与流域拓扑观测。
                </p>
                <button
                  type="button"
                  onClick={onOpenSeedModal}
                  className="h-6 px-2 rounded-xs border border-amber-400/60 bg-amber-950/60 text-amber-100 text-[10px] cursor-pointer"
                >
                  打开星球种子生成器
                </button>
              </div>
            )}

            {/* Local Cursor / Player Geodynamic Regime Probe */}
            {geoReadout && (
              <div
                data-testid="obs-local-geodynamics"
                className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1.5 font-mono-tabular"
              >
                <div className="flex items-center justify-between border-b border-slate-800 pb-1">
                  <span className="font-sans text-[10.5px] font-semibold text-emerald-300 flex items-center gap-1">
                    <Compass className="w-3 h-3" />
                    <span>{isHoverGeo ? '光标地表构造探针' : '角色所在构造区'}</span>
                  </span>
                  <span className="text-[10px] text-white font-semibold">
                    {geoReadout.regimeLabel}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 text-[10px]">
                  <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                    <div className="text-[9px] text-slate-500">地壳性质</div>
                    <div className="text-slate-200 truncate">{geoReadout.crustType}</div>
                  </div>
                  <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                    <div className="text-[9px] text-slate-500">汇聚 σ · 均衡Δz</div>
                    <div
                      className={
                        geoReadout.convergence >= 0 ? 'text-rose-300' : 'text-cyan-300'
                      }
                    >
                      {geoReadout.convergence >= 0 ? '+' : ''}
                      {geoReadout.convergence.toFixed(2)} · {(geoReadout.isostasyM ?? 0) >= 0 ? '+' : ''}
                      {(geoReadout.isostasyM ?? 0).toFixed(2)}m
                    </div>
                  </div>
                  <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                    <div className="text-[9px] text-slate-500">地幔热柱 / 汇水</div>
                    <div className="text-amber-300">
                      {(geoReadout.plumeHeat * 100).toFixed(0)}% · {geoReadout.drainage.toFixed(1)}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Tectonic Plate Kinematics Table */}
            {lutSnapshot && (
              <div className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1.5 font-mono-tabular">
                <div className="flex items-center justify-between text-[10px] text-slate-300 border-b border-slate-800 pb-1">
                  <span className="font-sans font-semibold">板块运动学与陆壳占比</span>
                  <span className="text-cyan-300">
                    陆壳 {(lutSnapshot.summary.continentalFraction * 100).toFixed(1)}% · 断层{' '}
                    {lutSnapshot.summary.faultCorridorCount}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 max-h-36 overflow-y-auto pr-0.5">
                  {lutSnapshot.plates.map((pl) => {
                    const omegaDeg = (
                      Math.hypot(pl.eulerOmega[0], pl.eulerOmega[1], pl.eulerOmega[2]) * 57.3
                    ).toFixed(1);
                    return (
                      <div
                        key={pl.id}
                        className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1 flex items-center justify-between text-[9.5px]"
                      >
                        <span className={pl.isContinental ? 'text-amber-300' : 'text-sky-300'}>
                          {pl.isContinental ? `C${pl.id} 陆块` : `O${pl.id} 洋壳`}
                        </span>
                        <span className="text-slate-400">
                          {(pl.areaFraction * 100).toFixed(0)}% · {omegaDeg}°/Ga
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </>
        )}

        {subTab === 'causal' && (
          <>
            {/* Interactive SVG Causal Coupling Topology */}
            <div className="rounded-xs border border-slate-800 bg-[#050810] p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-cyan-300">
                  全局物理引擎实时因果通量网络
                </span>
                <span className="font-mono-tabular text-slate-400">点击节点跳转调试台</span>
              </div>

              <svg
                viewBox="0 0 348 214"
                className="w-full h-auto bg-[#04070e] border border-slate-800/80 rounded-xs block"
              >
                <defs>
                  <marker
                    id="obs-arrow-cyan"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#38bdf8" />
                  </marker>
                  <marker
                    id="obs-arrow-amber"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#fbbf24" />
                  </marker>
                  <marker
                    id="obs-arrow-emerald"
                    viewBox="0 0 8 8"
                    refX="7"
                    refY="4"
                    markerWidth="5"
                    markerHeight="5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 7 4 L 0 7 z" fill="#34d399" />
                  </marker>
                </defs>

                {/* Causal Flux Edges */}
                {/* Core -> Tectonic */}
                <path
                  d="M 102 46 L 130 46"
                  stroke="#fb923c"
                  strokeWidth="1.6"
                  markerEnd="url(#obs-arrow-amber)"
                />
                {/* Tectonic -> Atmos */}
                <path
                  d="M 226 46 L 250 46"
                  stroke="#fbbf24"
                  strokeWidth="1.6"
                  markerEnd="url(#obs-arrow-amber)"
                />
                {/* Atmos <-> FVM (bidirectional feedback) */}
                <path
                  d="M 294 74 L 246 116"
                  stroke="#38bdf8"
                  strokeWidth={lc.couplingEnabled ? '1.8' : '1.0'}
                  strokeDasharray={lc.couplingEnabled ? undefined : '3 3'}
                  markerEnd="url(#obs-arrow-cyan)"
                />
                <path
                  d="M 192 116 L 268 74"
                  stroke="#34d399"
                  strokeWidth={lc.couplingEnabled ? '1.6' : '0.9'}
                  strokeDasharray={lc.couplingEnabled ? undefined : '3 3'}
                  markerEnd="url(#obs-arrow-emerald)"
                />
                {/* Tectonic -> FVM */}
                <path
                  d="M 178 74 L 178 112"
                  stroke="#fb923c"
                  strokeWidth="1.5"
                  markerEnd="url(#obs-arrow-amber)"
                />
                {/* Core -> Climate */}
                <path
                  d="M 56 74 L 56 112"
                  stroke="#fbbf24"
                  strokeWidth="1.4"
                  markerEnd="url(#obs-arrow-amber)"
                />
                {/* FVM -> Climate/Habitability */}
                <path
                  d="M 122 146 L 106 146"
                  stroke="#34d399"
                  strokeWidth="1.6"
                  markerEnd="url(#obs-arrow-emerald)"
                />

                {/* Node 1: Core & Stellar */}
                <g
                  className="cursor-pointer"
                  onClick={() => onSelectRightTab('atmos')}
                >
                  <rect
                    x="6"
                    y="12"
                    width="96"
                    height="60"
                    rx="2"
                    fill="#0b101d"
                    stroke="#fb923c"
                    strokeOpacity="0.65"
                  />
                  <text x="12" y="26" fill="#fdba74" fontSize="9" fontWeight="600">
                    地核 / 恒星能量
                  </text>
                  <text x="12" y="42" fill="#f8fafc" fontSize="9.5" fontFamily="monospace">
                    {lc.coreHeatTw.toFixed(0)} TW 核热
                  </text>
                  <text x="12" y="56" fill="#fde68a" fontSize="9" fontFamily="monospace">
                    {lc.stellarLuminosityRel.toFixed(2)} L☉ 辐照
                  </text>
                </g>

                {/* Node 2: Tectonic & Volcanism / Weathering */}
                <g
                  className="cursor-pointer"
                  onClick={() => setSubTab('tectonics')}
                >
                  <rect
                    x="130"
                    y="12"
                    width="96"
                    height="60"
                    rx="2"
                    fill="#0b101d"
                    stroke="#f43f5e"
                    strokeOpacity="0.65"
                  />
                  <text x="136" y="26" fill="#fda4af" fontSize="9" fontWeight="600">
                    构造火山 ↔ 风化
                  </text>
                  <text x="136" y="42" fill="#f8fafc" fontSize="9" fontFamily="monospace">
                    活跃 {lc.tectonicVigor.toFixed(2)} · 脱气 {telemetry.lifecycleRates.degasRate.toFixed(2)}
                  </text>
                  <text x="136" y="56" fill="#7dd3fc" fontSize="9" fontFamily="monospace">
                    风化汇 -{lc.weatheringRate.toFixed(2)}
                  </text>
                </g>

                {/* Node 3: Atmosphere & Greenhouse */}
                <g
                  className="cursor-pointer"
                  onClick={() => onSelectRightTab('atmos')}
                >
                  <rect
                    x="250"
                    y="12"
                    width="92"
                    height="60"
                    rx="2"
                    fill="#0b101d"
                    stroke="#38bdf8"
                    strokeOpacity="0.7"
                  />
                  <text x="256" y="26" fill="#7dd3fc" fontSize="9" fontWeight="600">
                    温室大气包层
                  </text>
                  <text x="256" y="42" fill="#f8fafc" fontSize="9" fontFamily="monospace">
                    {lc.effectiveSurfaceAtm.toFixed(2)} atm
                  </text>
                  <text x="256" y="56" fill="#fbbf24" fontSize="9" fontFamily="monospace">
                    ΔT +{lc.greenhouseDeltaC.toFixed(1)}°C
                  </text>
                </g>

                {/* Node 4: Eulerian FVM + Multiphase Fluid */}
                <g
                  className="cursor-pointer"
                  onClick={() => onSelectRightTab('metabolism')}
                >
                  <rect
                    x="122"
                    y="114"
                    width="220"
                    height="88"
                    rx="2"
                    fill="#0b101d"
                    stroke="#10b981"
                    strokeOpacity="0.7"
                  />
                  <text x="130" y="129" fill="#6ee7b7" fontSize="9" fontWeight="600">
                    欧拉 FVM 反应超图 & SPH 多相流体
                  </text>
                  <text x="130" y="145" fill="#e2e8f0" fontSize="9" fontFamily="monospace">
                    水:{telemetry.waterParticles} · 岩浆:{telemetry.magmaParticles} · 蒸汽:{telemetry.steamParticles}
                  </text>
                  <text x="130" y="160" fill="#a7f3d0" fontSize="9" fontFamily="monospace">
                    均通量|J|:{metSnap ? metSnap.telemetry.meanFluxMagnitude.toFixed(3) : '--'} · 熵产σ:{metSnap ? metSnap.telemetry.totalEntropyProdRate.toFixed(2) : '--'}
                  </text>
                  <text x="130" y="175" fill="#94a3b8" fontSize="8.5" fontFamily="monospace">
                    后端: {telemetry.activePipelines.fvmEngine}
                  </text>
                  <text x="130" y="190" fill="#cbd5e1" fontSize="8.5" fontFamily="monospace">
                    火山×{telemetry.lifecycleRates.volcanismMult.toFixed(2)} · 侵蚀×{telemetry.lifecycleRates.erosionMult.toFixed(2)}
                  </text>
                </g>

                {/* Node 5: Climate & Habitability */}
                <g
                  className="cursor-pointer"
                  onClick={() => onSelectRightTab('debug')}
                >
                  <rect
                    x="6"
                    y="114"
                    width="100"
                    height="88"
                    rx="2"
                    fill="#0b101d"
                    stroke="#a78bfa"
                    strokeOpacity="0.7"
                  />
                  <text x="12" y="129" fill="#c4b5fd" fontSize="9" fontWeight="600">
                    能量平衡与稳态
                  </text>
                  <text x="12" y="146" fill="#fbbf24" fontSize="10" fontFamily="monospace">
                    {lc.surfaceMeanTempC.toFixed(1)}°C 均温
                  </text>
                  <text x="12" y="162" fill="#38bdf8" fontSize="9" fontFamily="monospace">
                    液态水 {(lc.oceanLiquidFraction * 100).toFixed(0)}%
                  </text>
                  <text x="12" y="177" fill="#34d399" fontSize="9" fontFamily="monospace">
                    生物 {(lc.biosphereActivity * 100).toFixed(0)}% · O₂ {lc.atmosphericO2Pct.toFixed(1)}%
                  </text>
                  <text x="12" y="192" fill="#f8fafc" fontSize="9" fontFamily="monospace">
                    稳态 {lc.homeostasisIndex}/100
                  </text>
                </g>
              </svg>
            </div>

            {/* Atmospheric Partial-Pressure Stacked Gauge */}
            <div className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1.5 font-mono-tabular">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-sans font-semibold text-sky-300 flex items-center gap-1">
                  <Wind className="w-3 h-3" />
                  <span>大气成分分压结构</span>
                </span>
                <span className="text-slate-300">总压 {lc.effectiveSurfaceAtm.toFixed(2)} atm</span>
              </div>
              <div className="h-3 w-full rounded-xs border border-slate-800 overflow-hidden flex bg-[#04070e]">
                {atmoSegments.map((seg) => (
                  <div
                    key={seg.id}
                    style={{ width: `${Math.max(1.5, seg.pct)}%`, backgroundColor: seg.color }}
                    title={`${seg.label}: ${seg.bar.toFixed(3)} bar (${seg.pct.toFixed(1)}%)`}
                  />
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1 text-[9.5px]">
                {atmoSegments.map((seg) => (
                  <div key={seg.id} className="flex items-center gap-1 text-slate-300 truncate">
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: seg.color }}
                    />
                    <span className="truncate">
                      {seg.id} {seg.pct.toFixed(0)}%
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Active Simulation Pipelines & Subsystems Status */}
            <div className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1 font-mono-tabular">
              <div className="flex items-center justify-between text-[10px] border-b border-slate-800 pb-1">
                <span className="font-sans font-semibold text-slate-200 flex items-center gap-1">
                  <Cpu className="w-3 h-3 text-emerald-400" />
                  <span>底层计算管线实时路由</span>
                </span>
                <span className="text-emerald-300">{telemetry.backend}</span>
              </div>
              <div className="space-y-1 text-[10px]">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">体素几何管线</span>
                  <span className="text-sky-300">{telemetry.activePipelines.terrainEngine}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">多相流体求解器</span>
                  <span className="text-cyan-300">{telemetry.activePipelines.fluidEngine}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">反应通量网络</span>
                  <span className="text-emerald-300">{telemetry.activePipelines.fvmEngine}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">流固地质耦合</span>
                  <span className={telemetry.activePipelines.geoFluidActive ? 'text-amber-300' : 'text-slate-500'}>
                    {telemetry.activePipelines.geoFluidActive ? '岩浆凝结/水蚀启用' : '已关闭'}
                  </span>
                </div>
              </div>
            </div>

            {/* Stage P1: Biogeochemical Feedback, Crustal Isostasy & Subsurface Rheology */}
            <div
              data-testid="obs-p1-rheology-card"
              className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1.5 font-mono-tabular"
            >
              <div className="flex items-center justify-between text-[10px] border-b border-slate-800 pb-1">
                <span className="font-sans font-semibold text-teal-300">
                  生物地球化学 · 地壳均衡与地下热液流变
                </span>
                {onTriggerGeologicalEvent && (
                  <button
                    type="button"
                    data-testid="obs-trigger-hydrothermal-btn"
                    onClick={() => onTriggerGeologicalEvent('hydrothermal')}
                    className="h-5 px-1.5 rounded-xs border border-teal-500/60 bg-teal-950/50 hover:bg-teal-900/60 text-teal-200 text-[9.5px] cursor-pointer whitespace-nowrap"
                  >
                    +热液脉动
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-1 text-[10px]">
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[9px] text-slate-500">臭氧柱 O₃</div>
                  <div className="text-teal-300">{(lc.ozoneColumnDu ?? 0).toFixed(0)} DU</div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[9px] text-slate-500">Bond 反照率 α</div>
                  <div className="text-slate-100">{(lc.planetaryAlbedo ?? 0.3).toFixed(2)}</div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[9px] text-slate-500">生物风化增益</div>
                  <div className="text-emerald-300">{(lc.bioticWeatheringMult ?? 1).toFixed(2)}×</div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[9px] text-slate-500">冰后回弹速率</div>
                  <div className="text-lime-300">
                    {(lc.isostaticReboundRateCmYr ?? 0) >= 0 ? '+' : ''}
                    {(lc.isostaticReboundRateCmYr ?? 0).toFixed(1)} cm/yr
                  </div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[9px] text-slate-500">盆地挠曲沉降</div>
                  <div className="text-sky-300">-{(lc.basinSubsidenceRateCmYr ?? 0).toFixed(1)} cm/yr</div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[9px] text-slate-500">地下热液通量</div>
                  <div className="text-amber-300">
                    {(metSnap?.geologicalStats.hydrothermalFluxRate ?? lc.hydrothermalFluxRate ?? 0).toFixed(2)}
                  </div>
                </div>
              </div>

              {metSnap && (
                <div className="grid grid-cols-3 gap-1 text-[9.5px] text-slate-400 pt-0.5">
                  <div>
                    岩浆房:{' '}
                    <span className="text-orange-300">
                      {metSnap.geologicalStats.magmaChamberVoxels ?? 0}
                    </span>
                  </div>
                  <div>
                    含水溶洞:{' '}
                    <span className="text-cyan-300">
                      {metSnap.geologicalStats.aquiferCavernVoxels ?? 0}
                    </span>
                  </div>
                  <div>
                    热液矿脉:{' '}
                    <span className="text-teal-300">
                      {metSnap.geologicalStats.hydrothermalVeinVoxels ?? 0}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {subTab === 'evolution' && (
          <>
            {/* Multi-Series Deep-Time Evolution SVG Chart */}
            <div className="rounded-xs border border-slate-800 bg-[#050810] p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px]">
                <span className="font-semibold text-amber-300">
                  行星深时物理演化曲线 (0 → {historyChart.maxAge.toFixed(1)} Ga)
                </span>
                <span className="font-mono-tabular text-slate-400">
                  {historyChart.pts.length} 采样点
                </span>
              </div>

              {/* Channel Toggle Bar */}
              <div className="flex flex-wrap gap-1">
                {HISTORY_SERIES.map((s) => {
                  const on = visibleSeries[s.key];
                  return (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() =>
                        setVisibleSeries((prev) => ({ ...prev, [s.key]: !prev[s.key] }))
                      }
                      className={`h-5 px-1.5 rounded-xs border text-[9.5px] font-mono-tabular flex items-center gap-1 cursor-pointer ${
                        on
                          ? 'border-slate-600 bg-[#0d1322] text-white'
                          : 'border-slate-800 bg-[#060912] text-slate-500'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-xs shrink-0"
                        style={{ backgroundColor: on ? s.color : '#334155' }}
                      />
                      <span>{s.label}</span>
                    </button>
                  );
                })}
              </div>

              <svg
                viewBox={`0 0 ${historyChart.W} ${historyChart.H}`}
                data-testid="obs-evolution-chart"
                className="w-full h-36 bg-[#04070e] border border-slate-800/80 rounded-xs block cursor-crosshair"
                onMouseMove={(e) => {
                  const n = historyChart.pts.length;
                  if (n <= 1) return;
                  const rect = e.currentTarget.getBoundingClientRect();
                  const frac = clamp((e.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
                  setHoveredHistIdx(Math.round(frac * (n - 1)));
                }}
                onMouseLeave={() => setHoveredHistIdx(null)}
              >
                {/* Horizontal subtle grid lines */}
                {[0.25, 0.5, 0.75].map((f) => (
                  <line
                    key={f}
                    x1={6}
                    x2={historyChart.W - 6}
                    y1={8 + f * (historyChart.H - 26)}
                    y2={8 + f * (historyChart.H - 26)}
                    stroke="#1e293b"
                    strokeDasharray="2 3"
                    strokeWidth="0.8"
                  />
                ))}

                {historyChart.seriesPaths.map((sp) => (
                  <path
                    key={sp.key}
                    d={sp.d}
                    fill="none"
                    stroke={sp.color}
                    strokeWidth="1.6"
                    strokeLinejoin="round"
                  />
                ))}

                {/* Interactive Crosshair Dot */}
                {activeHistPoint &&
                  historyChart.seriesPaths.map((sp) => {
                    const idx =
                      hoveredHistIdx !== null && sp.coords[hoveredHistIdx]
                        ? hoveredHistIdx
                        : sp.coords.length - 1;
                    const c = sp.coords[idx];
                    if (!c) return null;
                    return (
                      <circle
                        key={sp.key}
                        cx={c.x}
                        cy={c.y}
                        r={2.5}
                        fill={sp.color}
                        stroke="#04070e"
                        strokeWidth="0.8"
                      />
                    );
                  })}

                <text x={8} y={historyChart.H - 5} fill="#64748b" fontSize="8.5" fontFamily="monospace">
                  {historyChart.minAge.toFixed(2)} Ga
                </text>
                <text
                  x={historyChart.W - 8}
                  y={historyChart.H - 5}
                  textAnchor="end"
                  fill="#94a3b8"
                  fontSize="8.5"
                  fontFamily="monospace"
                >
                  {historyChart.maxAge.toFixed(2)} Ga
                </text>
              </svg>

              {activeHistPoint && (
                <div className="grid grid-cols-3 gap-1 text-[9.5px] font-mono-tabular">
                  <div className="rounded-xs border border-slate-800 bg-[#070b14] px-1.5 py-0.5">
                    <span className="text-slate-500">时刻 </span>
                    <span className="text-white">{activeHistPoint.ageGa.toFixed(2)} Ga</span>
                  </div>
                  <div className="rounded-xs border border-slate-800 bg-[#070b14] px-1.5 py-0.5">
                    <span className="text-slate-500">均温 </span>
                    <span className="text-amber-300">
                      {activeHistPoint.surfaceMeanTempC.toFixed(1)}°C
                    </span>
                  </div>
                  <div className="rounded-xs border border-slate-800 bg-[#070b14] px-1.5 py-0.5">
                    <span className="text-slate-500">核热 </span>
                    <span className="text-orange-300">
                      {activeHistPoint.coreHeatTw.toFixed(0)}TW
                    </span>
                  </div>
                  <div className="rounded-xs border border-slate-800 bg-[#070b14] px-1.5 py-0.5">
                    <span className="text-slate-500">CO₂ </span>
                    <span className="text-rose-300">
                      {activeHistPoint.volatileCo2Bar.toFixed(2)}b
                    </span>
                  </div>
                  <div className="rounded-xs border border-slate-800 bg-[#070b14] px-1.5 py-0.5">
                    <span className="text-slate-500">O₂ </span>
                    <span className="text-emerald-300">
                      {activeHistPoint.atmosphericO2Pct.toFixed(1)}%
                    </span>
                  </div>
                  <div className="rounded-xs border border-slate-800 bg-[#070b14] px-1.5 py-0.5">
                    <span className="text-slate-500">稳态 </span>
                    <span className="text-violet-300">
                      {activeHistPoint.homeostasisIndex}/100
                    </span>
                  </div>
                </div>
              )}

              {/* Direct Deep-Time Age Scrubber */}
              <div className="pt-1 border-t border-slate-800/80 flex items-center gap-2 text-[10px] font-mono-tabular">
                <span className="text-slate-400 shrink-0">年龄直调</span>
                <input
                  type="range"
                  min={0.02}
                  max={10.0}
                  step={0.05}
                  value={lc.ageGa}
                  onChange={(e) =>
                    onSetLifecycleParams({ ageGa: Number(e.target.value) })
                  }
                  className="flex-1 accent-cyan-400 cursor-pointer"
                />
                <span className="text-cyan-200 w-14 text-right">{lc.ageGa.toFixed(2)} Ga</span>
              </div>
            </div>

            {/* Geologic Event Chronicle */}
            <div className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1.5">
              <div className="flex items-center justify-between text-[10px] border-b border-slate-800 pb-1">
                <span className="font-semibold text-slate-200 flex items-center gap-1">
                  <Flame className="w-3 h-3 text-orange-400" />
                  <span>地质演化编年史</span>
                </span>
                <span className="font-mono-tabular text-slate-500">
                  {lc.chronicle.length} 条记录
                </span>
              </div>
              <div className="space-y-1 max-h-44 overflow-y-auto pr-0.5 text-[10px]">
                {lc.chronicle.map((entry, idx) => (
                  <div
                    key={`${entry.ageGa}-${idx}`}
                    className="rounded-xs border border-slate-800/80 bg-[#050810] px-2 py-1 flex items-start gap-2"
                  >
                    <span className="font-mono-tabular text-cyan-300 shrink-0">
                      {entry.ageGa.toFixed(2)}Ga
                    </span>
                    <span className="text-slate-200 leading-snug">{entry.event}</span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {subTab === 'astrophysics' && (
          <>
            {/* 1. Stellar Evolution & Habitable Zone Drift SVG Gauge */}
            {(() => {
              const astro = lc.astrophysicsSnap;
              const astroP = lc.astrophysics;
              const hzBadge = HZ_STATUS_META[astro.hzStatus];
              const auToX = (au: number) => {
                const lo = Math.log10(0.05);
                const hi = Math.log10(6.5);
                const n = clamp((Math.log10(Math.max(0.05, au)) - lo) / (hi - lo), 0, 1);
                return 14 + n * 312;
              };
              const xRunaway = auToX(astro.runawayInnerAu);
              const xHzIn = auToX(astro.conservativeInnerAu);
              const xHzOut = auToX(astro.conservativeOuterAu);
              const xSnow = auToX(astro.snowlineAu);
              const xOrbit = auToX(astro.orbitAu);

              return (
                <div
                  data-testid="obs-hz-drift-card"
                  className="rounded-xs border border-slate-800 bg-[#050810] p-2 space-y-2 font-mono-tabular"
                >
                  <div className="flex items-center justify-between gap-1 text-[10px]">
                    <span className="font-sans font-semibold text-amber-300">
                      恒星演化与宜居带漂移 ({astro.spectralLabel})
                    </span>
                    <span className={`px-1.5 py-0.5 rounded-xs border text-[9px] ${hzBadge.toneClass}`}>
                      {hzBadge.glyph} {hzBadge.label}
                    </span>
                  </div>

                  <svg
                    viewBox="0 0 340 62"
                    data-testid="obs-hz-drift-svg"
                    className="w-full h-16 bg-[#04070e] border border-slate-800/80 rounded-xs block"
                  >
                    {/* Hot inner exclusion band */}
                    <rect
                      x={14}
                      y={16}
                      width={Math.max(2, xRunaway - 14)}
                      height={18}
                      fill="#f43f5e"
                      fillOpacity={0.22}
                    />
                    {/* Conservative Habitable Zone Band */}
                    <rect
                      x={xHzIn}
                      y={14}
                      width={Math.max(4, xHzOut - xHzIn)}
                      height={22}
                      fill="#10b981"
                      fillOpacity={0.30}
                      stroke="#34d399"
                      strokeWidth="0.9"
                    />
                    {/* Snowline Frost Marker */}
                    <line
                      x1={xSnow}
                      x2={xSnow}
                      y1={10}
                      y2={42}
                      stroke="#38bdf8"
                      strokeDasharray="2 2"
                      strokeWidth="1"
                    />
                    <text x={Math.min(326, xSnow)} y={8} textAnchor="middle" fill="#7dd3fc" fontSize="7.5">
                      雪线 {astro.snowlineAu.toFixed(2)}AU
                    </text>

                    {/* Axis baseline */}
                    <line x1={14} x2={326} y1={25} y2={25} stroke="#334155" strokeWidth="1" />

                    {/* Planet current orbit marker */}
                    <polygon
                      points={`${xOrbit},11 ${xOrbit - 4.5},20 ${xOrbit + 4.5},20`}
                      fill="#fbbf24"
                      stroke="#04070e"
                      strokeWidth="0.8"
                    />
                    <circle cx={xOrbit} cy={25} r={3.2} fill="#fde047" />
                    <text
                      x={clamp(xOrbit, 36, 304)}
                      y={54}
                      textAnchor="middle"
                      fill="#fde68a"
                      fontSize="8.5"
                      fontWeight="700"
                    >
                      行星 {astro.orbitAu.toFixed(2)} AU (HZ {astro.conservativeInnerAu.toFixed(2)}–{astro.conservativeOuterAu.toFixed(2)})
                    </text>
                  </svg>

                  <div className="grid grid-cols-3 gap-1 text-[9.5px]">
                    <div className="rounded-xs border border-slate-800/80 bg-[#060912] px-1.5 py-1">
                      <div className="text-[8.5px] text-slate-500">光度 · 阶段</div>
                      <div className="text-amber-300 truncate">
                        {astro.stellarLuminositySolar.toFixed(2)} L☉ · {astro.stageLabel.slice(0, 5)}
                      </div>
                    </div>
                    <div className="rounded-xs border border-slate-800/80 bg-[#060912] px-1.5 py-1">
                      <div className="text-[8.5px] text-slate-500">有效辐照 / 偏心率</div>
                      <div className="text-cyan-300">
                        {astro.effectiveSolarFluxRel.toFixed(2)}× · e={astro.effectiveEccentricity.toFixed(2)}
                      </div>
                    </div>
                    <div className="rounded-xs border border-slate-800/80 bg-[#060912] px-1.5 py-1">
                      <div className="text-[8.5px] text-slate-500">主序寿命 τ_MS</div>
                      <div className="text-slate-200">{astro.mainSequenceLifetimeGa.toFixed(1)} Ga</div>
                    </div>
                  </div>

                  {/* Interactive Orbital & Stellar Mass Controls */}
                  {onSetAstrophysicsParams && (
                    <div className="pt-1 border-t border-slate-800/80 space-y-1.5 text-[9.5px]">
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 w-16 shrink-0">恒星质量</span>
                        <input
                          type="range"
                          min={0.25}
                          max={1.85}
                          step={0.05}
                          value={astroP.starMassSolar}
                          onChange={(e) =>
                            onSetAstrophysicsParams({ starMassSolar: Number(e.target.value) })
                          }
                          className="flex-1 accent-amber-400 cursor-pointer"
                        />
                        <span className="text-amber-200 w-14 text-right">
                          {astroP.starMassSolar.toFixed(2)} M☉
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 w-16 shrink-0">轨道半长轴</span>
                        <input
                          type="range"
                          min={0.1}
                          max={3.6}
                          step={0.05}
                          value={astroP.orbitAu}
                          onChange={(e) =>
                            onSetAstrophysicsParams({ orbitAu: Number(e.target.value) })
                          }
                          className="flex-1 accent-emerald-400 cursor-pointer"
                        />
                        <span className="text-emerald-200 w-14 text-right">
                          {astroP.orbitAu.toFixed(2)} AU
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-slate-400 w-16 shrink-0">轨道偏心率</span>
                        <input
                          type="range"
                          min={0.0}
                          max={0.45}
                          step={0.01}
                          value={astroP.eccentricity}
                          onChange={(e) =>
                            onSetAstrophysicsParams({ eccentricity: Number(e.target.value) })
                          }
                          className="flex-1 accent-cyan-400 cursor-pointer"
                        />
                        <span className="text-cyan-200 w-14 text-right">
                          e={astroP.eccentricity.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}

            {/* 2. Tidal Locking, Binary Perturbation & Giant-Planet Slingshot Card */}
            <div
              data-testid="obs-tidal-slingshot-card"
              className="rounded-xs border border-slate-800 bg-[#060912] p-2 space-y-1.5 font-mono-tabular"
            >
              <div className="flex items-center justify-between gap-1 text-[10px] border-b border-slate-800 pb-1">
                <span className="font-sans font-semibold text-violet-300">
                  潮汐锁定 · 双星摄动与巨行星弹弓
                </span>
                <span className="text-slate-400">
                  脉冲 #{lc.slingshotPulseCount ?? 0}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 text-[9.5px]">
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[8.5px] text-slate-500">同步潮汐锁定</div>
                  <div className="text-violet-300">
                    {(lc.tidalLockFraction * 100).toFixed(0)}% (τ={lc.astrophysicsSnap.tidalLockTimescaleGa.toFixed(1)}Ga)
                  </div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[8.5px] text-slate-500">潮汐摩擦内热</div>
                  <div className="text-orange-300">+{lc.tidalHeatTw.toFixed(1)} TW</div>
                </div>
                <div className="rounded-xs border border-slate-800/80 bg-[#050810] px-1.5 py-1">
                  <div className="text-[8.5px] text-slate-500">昼夜向日温差</div>
                  <div className="text-sky-300">
                    +{lc.astrophysicsSnap.substellarTempDeltaC.toFixed(0)}/{lc.astrophysicsSnap.antistellarTempDeltaC.toFixed(0)}°C
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[9.5px]">
                {onSetAstrophysicsParams && (
                  <button
                    type="button"
                    data-testid="obs-toggle-binary-btn"
                    onClick={() =>
                      onSetAstrophysicsParams({ binaryEnabled: !lc.astrophysics.binaryEnabled })
                    }
                    className={`h-6 px-2 rounded-xs border cursor-pointer ${
                      lc.astrophysics.binaryEnabled
                        ? 'border-fuchsia-400 bg-fuchsia-950/60 text-fuchsia-100'
                        : 'border-slate-700 bg-[#0b101d] text-slate-300'
                    }`}
                  >
                    双星摄动: {lc.astrophysics.binaryEnabled ? '开' : '关'}
                  </button>
                )}
                {onTriggerGiantSlingshot && (
                  <button
                    type="button"
                    data-testid="obs-trigger-slingshot-btn"
                    onClick={onTriggerGiantSlingshot}
                    className="h-6 px-2 rounded-xs border border-rose-500/70 bg-rose-950/60 hover:bg-rose-900/70 text-rose-100 flex items-center gap-1 cursor-pointer ml-auto"
                    title="模拟外侧巨行星轨道共振向内太阳系抛射大型陨石并引发体素成坑与热冲击"
                  >
                    <Zap className="w-3 h-3" />
                    <span>巨行星弹弓轰击</span>
                  </button>
                )}
              </div>
            </div>

            {/* 3. Cross-Epoch Profile Comparison & Chronicle Atlas */}
            {(() => {
              const profiles = crossEpochProfiles ?? [];
              const entryA = profiles.find((p) => p.epoch === compareEpochA) ?? profiles[0];
              const entryB = profiles.find((p) => p.epoch === compareEpochB) ?? profiles[profiles.length - 1];

              return (
                <div
                  data-testid="obs-cross-epoch-panel"
                  className="rounded-xs border border-slate-800 bg-[#050810] p-2 space-y-2 font-mono-tabular"
                >
                  <div className="flex items-center justify-between text-[10px] border-b border-slate-800 pb-1">
                    <span className="font-sans font-semibold text-cyan-300">
                      跨纪元剖面对比观测台 (E0–E5 真实谱系)
                    </span>
                    <span className="text-slate-400">{profiles.length} 纪元</span>
                  </div>

                  {profiles.length > 0 && entryA && entryB ? (
                    <>
                      {/* Epoch A vs Epoch B Selectors */}
                      <div className="grid grid-cols-2 gap-1.5 text-[9.5px]">
                        <label className="space-y-0.5">
                          <span className="text-amber-300 block">基准纪元 A</span>
                          <select
                            data-testid="obs-compare-epoch-a"
                            value={compareEpochA}
                            onChange={(e) => setCompareEpochA(e.target.value as PlanetaryEpochId)}
                            className="w-full h-6 rounded-xs border border-slate-700 bg-[#090d18] px-1.5 text-slate-100"
                          >
                            {profiles.map((pr, idx) => (
                              <option key={pr.epoch} value={pr.epoch}>
                                E{idx} · {pr.shortLabel} ({pr.ageGa}Ga)
                              </option>
                            ))}
                          </select>
                        </label>
                        <label className="space-y-0.5">
                          <span className="text-emerald-300 block">对照纪元 B</span>
                          <select
                            data-testid="obs-compare-epoch-b"
                            value={compareEpochB}
                            onChange={(e) => setCompareEpochB(e.target.value as PlanetaryEpochId)}
                            className="w-full h-6 rounded-xs border border-slate-700 bg-[#090d18] px-1.5 text-slate-100"
                          >
                            {profiles.map((pr, idx) => (
                              <option key={pr.epoch} value={pr.epoch}>
                                E{idx} · {pr.shortLabel} ({pr.ageGa}Ga)
                              </option>
                            ))}
                          </select>
                        </label>
                      </div>

                      {/* Side-by-side Physical Profile Deltas */}
                      <div className="grid grid-cols-3 gap-1 text-[9.5px]">
                        <div className="rounded-xs border border-slate-800/80 bg-[#060912] px-1.5 py-1">
                          <div className="text-[8.5px] text-slate-500">均温 A → B</div>
                          <div className="text-amber-200">
                            {entryA.surfaceMeanTempC}° → {entryB.surfaceMeanTempC}°
                          </div>
                        </div>
                        <div className="rounded-xs border border-slate-800/80 bg-[#060912] px-1.5 py-1">
                          <div className="text-[8.5px] text-slate-500">大气压 A → B</div>
                          <div className="text-sky-200">
                            {entryA.effectiveSurfaceAtm} → {entryB.effectiveSurfaceAtm} atm
                          </div>
                        </div>
                        <div className="rounded-xs border border-slate-800/80 bg-[#060912] px-1.5 py-1">
                          <div className="text-[8.5px] text-slate-500">O₂ · 液水 A → B</div>
                          <div className="text-emerald-200">
                            {entryA.atmosphericO2Pct}% → {entryB.atmosphericO2Pct}%
                          </div>
                        </div>
                      </div>

                      {/* Hypsometric Elevation Band Comparison (from active GeodynamicPlanetaryField) */}
                      <div className="space-y-1 text-[9px]">
                        <div className="text-slate-400">海陆高程带谱系对比 (深海 / 浅海 / 陆原 / 造山)</div>
                        {[
                          { tag: `A · ${entryA.shortLabel}`, h: entryA.hypsometry },
                          { tag: `B · ${entryB.shortLabel}`, h: entryB.hypsometry },
                        ].map((row) => (
                          <div key={row.tag} className="space-y-0.5">
                            <div className="flex justify-between text-slate-300">
                              <span>{row.tag}</span>
                              <span>
                                水 {(row.h.deepOceanPct + row.h.shelfPct).toFixed(0)}% · 陆 {(row.h.plainPct + row.h.mountainPct).toFixed(0)}%
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-xs border border-slate-800 overflow-hidden flex bg-[#04070e]">
                              <div
                                style={{ width: `${row.h.deepOceanPct}%`, backgroundColor: '#1d4ed8' }}
                                title={`深海盆地 ${row.h.deepOceanPct}%`}
                              />
                              <div
                                style={{ width: `${row.h.shelfPct}%`, backgroundColor: '#0ea5e9' }}
                                title={`浅海陆架 ${row.h.shelfPct}%`}
                              />
                              <div
                                style={{ width: `${row.h.plainPct}%`, backgroundColor: '#10b981' }}
                                title={`大陆平原 ${row.h.plainPct}%`}
                              />
                              <div
                                style={{ width: `${row.h.mountainPct}%`, backgroundColor: '#f59e0b' }}
                                title={`造山高峰 ${row.h.mountainPct}%`}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* 6-Epoch Chronicle Atlas Overview */}
                      <div className="space-y-1 pt-1 border-t border-slate-800/80">
                        <div className="text-[9px] text-slate-400">全生命周期六纪元编年谱系（点击切换当前纪元）</div>
                        <div className="grid grid-cols-2 gap-1 text-[9px]">
                          {profiles.map((pr, idx) => (
                            <button
                              key={pr.epoch}
                              type="button"
                              onClick={() => onJumpLifecycleEpoch(pr.epoch)}
                              className={`px-1.5 py-1 rounded-xs border text-left cursor-pointer ${
                                pr.epoch === lc.epoch
                                  ? 'border-cyan-400 bg-cyan-950/65 text-white'
                                  : 'border-slate-800 bg-[#060912] text-slate-300 hover:border-slate-600'
                              }`}
                            >
                              <div className="flex justify-between">
                                <span className="font-semibold">E{idx}·{pr.shortLabel}</span>
                                <span className="text-slate-400">{pr.ageGa}Ga</span>
                              </div>
                              <div className="text-amber-300">
                                {pr.surfaceMeanTempC}°C · {pr.coreHeatTw.toFixed(0)}TW · 稳态{pr.homeostasisIndex}
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="text-[9.5px] text-slate-400">正在采样星系全纪元物理剖面...</div>
                  )}
                </div>
              );
            })()}
          </>
        )}
      </PagedScrollContainer>
    </aside>
  );
};
