import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Cpu,
  Crosshair,
  Gauge,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Terminal,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import type { TitleAppearanceMode } from '../engine/seedTiles';
import type { PlanetSeedConfig } from '../engine/voxelPlanet';
import {
  buyHangarUpgrade,
  computeScifiTelemetryMetrics,
  createInitialSpaceGameState,
  cullOctreeNodes,
  evalMiniSpaceSdf,
  evalMiniTerrainRaymarchHeight,
  getDefaultScifiCareerSave,
  getUpgradeCost,
  HANGAR_UPGRADES,
  loadScifiCareerSave,
  runScifiTerminalCommand,
  saveScifiCareerSave,
  SCIFI_RENDER_TECHS,
  ScifiArcadeGameId,
  ScifiCareerSave,
  ScifiUpgradeId,
  ScifiViewportRenderMode,
  ScifiTerminalLine,
  SpaceGameInput,
  SpaceGamePhase,
  SpaceGameSoundEvent,
  SpaceGameState,
  stepSpaceGame,
  triggerOverdriveNova,
} from '../engine/scifiToys';
import { NumericCadInput } from './NumericCadInput';
import { ScifiFractalPlanetViewer } from './ScifiFractalPlanetViewer';
import { ScifiOrbitalDefenseGame } from './ScifiOrbitalDefenseGame';
import { ScifiWireframe3dGame } from './ScifiWireframe3dGame';

interface SharedToyThemeProps {
  appearanceMode: TitleAppearanceMode;
  planetConfig: PlanetSeedConfig;
  gravityScale: number;
  playerScale: number;
  gpuBackendName: string;
}

/* ============================================================================
 * 1. 数字遥测仪表阵列 (DIGITAL TELEMETRY GAUGE CLUSTER & OSCILLOSCOPE)
 * ========================================================================== */
export interface ScifiTelemetryDashboardProps extends SharedToyThemeProps {
  activeTech: ScifiViewportRenderMode;
}

export const ScifiTelemetryDashboard: React.FC<ScifiTelemetryDashboardProps> = ({
  appearanceMode,
  planetConfig,
  gravityScale,
  playerScale,
  gpuBackendName,
  activeTech,
}) => {
  const isLight = appearanceMode === 'light';
  const [waveGain, setWaveGain] = useState<number>(1.0);
  const [waveFreq, setWaveFreq] = useState<number>(1.8);
  const [busLocked, setBusLocked] = useState<boolean>(false);
  const [phaseSec, setPhaseSec] = useState<number>(0);

  useEffect(() => {
    if (busLocked) return;
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) return;
    const timer = window.setInterval(() => {
      setPhaseSec((prev) => (prev + 0.08) % (Math.PI * 20));
    }, 80);
    return () => window.clearInterval(timer);
  }, [busLocked]);

  const metrics = useMemo(
    () =>
      computeScifiTelemetryMetrics(
        planetConfig,
        gravityScale,
        playerScale,
        waveGain,
        waveFreq,
        phaseSec,
      ),
    [planetConfig, gravityScale, playerScale, waveGain, waveFreq, phaseSec],
  );

  const wavePath = useMemo(() => {
    const w = 220;
    const h = 44;
    const mid = h * 0.5;
    return metrics.waveformSamples
      .map((s, idx) => {
        const x = (idx / Math.max(1, metrics.waveformSamples.length - 1)) * w;
        const y = mid - s * (h * 0.4);
        return `${idx === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [metrics.waveformSamples]);

  const loadArcLen = 138.2;
  const loadDash = (metrics.reactorLoadPct / 100) * (loadArcLen * 0.75);
  const velPct = Math.min(100, Math.round((metrics.orbitalVelKms / 18) * 100));
  const velDash = (velPct / 100) * (loadArcLen * 0.75);
  const activeTechLabel =
    activeTech === 'fused'
      ? '五相融合实战'
      : SCIFI_RENDER_TECHS.find((t) => t.id === activeTech)?.shortLabel ?? activeTech;
  const activeCostLabel =
    activeTech === 'fused'
      ? '~0.65 ms · 5-Layer Fuse'
      : SCIFI_RENDER_TECHS.find((t) => t.id === activeTech)?.drawCostLabel ?? '';

  return (
    <section
      data-testid="scifi-telemetry-dashboard"
      className={`border p-3 flex flex-col justify-between gap-2.5 ${
        isLight
          ? 'border-sky-500/50 bg-white/95 text-slate-950'
          : 'border-cyan-400/40 bg-[#030d19]/95 text-cyan-50'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 border-b pb-2 ${
          isLight ? 'border-sky-200' : 'border-cyan-500/25'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Gauge className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-sky-700' : 'text-cyan-300'}`} />
          <h3 className="font-mono-tabular text-xs font-bold tracking-wide truncate">
            数字遥测仪表阵列
          </h3>
        </div>
        <div className="flex items-center gap-2 shrink-0 font-mono-tabular text-[10px]">
          <span
            className={
              metrics.signalStatus === 'OVERDRIVE'
                ? isLight
                  ? 'text-rose-700 font-bold'
                  : 'text-rose-300 font-bold'
                : metrics.signalStatus === 'ELEVATED'
                  ? isLight
                    ? 'text-amber-700 font-bold'
                    : 'text-amber-300 font-bold'
                  : isLight
                    ? 'text-emerald-700 font-bold'
                    : 'text-emerald-300 font-bold'
            }
          >
            状态 {metrics.signalStatus}
          </span>
          <button
            type="button"
            onClick={() => setBusLocked((v) => !v)}
            className={`h-6 px-2 border text-[10px] whitespace-nowrap shrink-0 cursor-pointer ${
              busLocked
                ? isLight
                  ? 'border-amber-600 bg-amber-100 text-amber-950 font-bold'
                  : 'border-amber-300 bg-amber-500/25 text-amber-100'
                : isLight
                  ? 'border-sky-300 bg-sky-50 text-sky-900 hover:border-sky-600'
                  : 'border-cyan-500/35 bg-[#06182b] text-cyan-200 hover:border-cyan-300'
            }`}
          >
            {busLocked ? '波形锁定' : '实时采样'}
          </button>
        </div>
      </div>

      {/* Dual SVG Radial Gauges + Readout Grid */}
      <div className="grid grid-cols-12 gap-2 items-center">
        <div className="col-span-4 flex flex-col items-center">
          <svg viewBox="0 0 60 56" className="w-20 h-[72px]" aria-label="核心负载仪表">
            <circle
              cx="30"
              cy="30"
              r="22"
              fill="none"
              stroke={isLight ? '#e2e8f0' : '#0f2942'}
              strokeWidth="5"
              strokeDasharray={`${loadArcLen * 0.75} ${loadArcLen}`}
              transform="rotate(135 30 30)"
            />
            <circle
              cx="30"
              cy="30"
              r="22"
              fill="none"
              stroke={metrics.signalStatus === 'OVERDRIVE' ? '#f43f5e' : '#06b6d4'}
              strokeWidth="5"
              strokeLinecap="butt"
              strokeDasharray={`${loadDash} ${loadArcLen}`}
              transform="rotate(135 30 30)"
            />
            <text
              x="30"
              y="31"
              textAnchor="middle"
              className={`font-mono-tabular text-[11px] font-bold ${
                isLight ? 'fill-slate-900' : 'fill-cyan-50'
              }`}
            >
              {metrics.reactorLoadPct}%
            </text>
            <text
              x="30"
              y="48"
              textAnchor="middle"
              className={`font-mono-tabular text-[7px] ${
                isLight ? 'fill-slate-600' : 'fill-cyan-300/75'
              }`}
            >
              核心负载
            </text>
          </svg>
        </div>

        <div className="col-span-4 flex flex-col items-center">
          <svg viewBox="0 0 60 56" className="w-20 h-[72px]" aria-label="轨道速度仪表">
            <circle
              cx="30"
              cy="30"
              r="22"
              fill="none"
              stroke={isLight ? '#e2e8f0' : '#0f2942'}
              strokeWidth="5"
              strokeDasharray={`${loadArcLen * 0.75} ${loadArcLen}`}
              transform="rotate(135 30 30)"
            />
            <circle
              cx="30"
              cy="30"
              r="22"
              fill="none"
              stroke="#f59e0b"
              strokeWidth="5"
              strokeDasharray={`${velDash} ${loadArcLen}`}
              transform="rotate(135 30 30)"
            />
            <text
              x="30"
              y="31"
              textAnchor="middle"
              className={`font-mono-tabular text-[10px] font-bold ${
                isLight ? 'fill-slate-900' : 'fill-amber-100'
              }`}
            >
              {metrics.orbitalVelKms}
            </text>
            <text
              x="30"
              y="48"
              textAnchor="middle"
              className={`font-mono-tabular text-[7px] ${
                isLight ? 'fill-slate-600' : 'fill-amber-300/75'
              }`}
            >
              轨道 KM/S
            </text>
          </svg>
        </div>

        <div className="col-span-4 space-y-1 font-mono-tabular text-[10px]">
          <div className="flex justify-between gap-1">
            <span className={isLight ? 'text-slate-500' : 'text-cyan-300/65'}>逃逸</span>
            <span className="font-bold">{metrics.escapeVelKms}</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className={isLight ? 'text-slate-500' : 'text-cyan-300/65'}>富矿</span>
            <span className="font-bold">{(planetConfig.crystalRichness * 100).toFixed(0)}%</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className={isLight ? 'text-slate-500' : 'text-cyan-300/65'}>重力</span>
            <span className="font-bold">{gravityScale.toFixed(2)}g</span>
          </div>
          <div className="flex justify-between gap-1">
            <span className={isLight ? 'text-slate-500' : 'text-cyan-300/65'}>总线</span>
            <span className="font-bold truncate max-w-[54px]">{gpuBackendName}</span>
          </div>
        </div>
      </div>

      {/* Live Harmonic Oscilloscope + NumericCadInput Tuners */}
      <div
        className={`border p-2 space-y-1.5 ${
          isLight ? 'border-sky-200 bg-sky-50/70' : 'border-cyan-500/25 bg-[#020812]'
        }`}
      >
        <div className="flex items-center justify-between text-[10px] font-mono-tabular">
          <span className={`flex items-center gap-1 ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
            <Activity className="w-3 h-3" />
            <span>波谱 · {activeTechLabel}</span>
          </span>
          <span className={isLight ? 'text-slate-600' : 'text-cyan-200/70'}>
            {activeCostLabel}
          </span>
        </div>

        <svg
          viewBox="0 0 220 44"
          className={`w-full h-11 border ${
            isLight ? 'border-sky-200 bg-slate-950' : 'border-cyan-500/30 bg-[#01050b]'
          }`}
          aria-label="科幻数字示波器"
        >
          <line x1="0" y1="22" x2="220" y2="22" stroke="#0e7490" strokeOpacity="0.35" strokeDasharray="3 3" />
          <line x1="110" y1="0" x2="110" y2="44" stroke="#0e7490" strokeOpacity="0.35" strokeDasharray="3 3" />
          <path d={wavePath} fill="none" stroke="#22d3ee" strokeWidth="1.6" />
        </svg>

        <div className="grid grid-cols-2 gap-2 pt-0.5">
          <div>
            <div className={`text-[10px] font-mono-tabular mb-0.5 ${isLight ? 'text-slate-600' : 'text-cyan-200/75'}`}>
              信号增益
            </div>
            <NumericCadInput
              value={waveGain}
              onChangeValue={setWaveGain}
              minValid={0.2}
              maxValid={2.5}
              sliderMin={0.2}
              sliderMax={2.5}
              sliderStep={0.05}
              unit="×"
              ariaLabel="信号增益"
              theme={isLight ? 'light' : 'dark'}
              accentColor="#06b6d4"
            />
          </div>
          <div>
            <div className={`text-[10px] font-mono-tabular mb-0.5 ${isLight ? 'text-slate-600' : 'text-cyan-200/75'}`}>
              谐振频段
            </div>
            <NumericCadInput
              value={waveFreq}
              onChangeValue={setWaveFreq}
              minValid={0.5}
              maxValid={6.0}
              sliderMin={0.5}
              sliderMax={6.0}
              sliderStep={0.1}
              unit="Hz"
              ariaLabel="谐振频率"
              theme={isLight ? 'light' : 'dark'}
              accentColor="#f59e0b"
            />
          </div>
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
 * 2. 迷你科幻指令终端 (INTERACTIVE MINI SCI-FI COMMAND TERMINAL)
 * ========================================================================== */
export interface ScifiMiniComputerProps extends SharedToyThemeProps {
  activeTech: ScifiViewportRenderMode;
  gameScore: number;
  careerCredits: number;
  onSelectTech: (tech: ScifiViewportRenderMode) => void;
  onSelectGame: (game: ScifiArcadeGameId) => void;
  onChangeGravityScale?: (g: number) => void;
  onRandomSeed: () => void;
  onEngageGame: () => void;
  onOpenHangar: () => void;
  onTriggerNova: () => void;
}

export const ScifiMiniComputer: React.FC<ScifiMiniComputerProps> = ({
  appearanceMode,
  planetConfig,
  gravityScale,
  gpuBackendName,
  activeTech,
  gameScore,
  careerCredits,
  onSelectTech,
  onSelectGame,
  onChangeGravityScale,
  onRandomSeed,
  onEngageGame,
  onOpenHangar,
  onTriggerNova,
}) => {
  const isLight = appearanceMode === 'light';
  const [cmdInput, setCmdInput] = useState<string>('');
  const [lines, setLines] = useState<ScifiTerminalLine[]>(() => [
    { id: 'boot_1', kind: 'ok', text: `微型指令终端就绪 · 总线 ${gpuBackendName}` },
    { id: 'boot_2', kind: 'info', text: '指令: game <1-4> | wgsl | grid | fractal | tech <0-5> | hangar | nova' },
  ]);
  const logEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    logEndRef.current?.scrollIntoView({ block: 'nearest' });
  }, [lines]);

  const executeCmd = (raw: string) => {
    const res = runScifiTerminalCommand(raw, {
      config: planetConfig,
      gravityScale,
      gpuBackendName,
      activeTech,
      gameScore,
      careerCredits,
    });
    if (res.clear) {
      setLines(res.lines);
    } else if (res.lines.length > 0) {
      setLines((prev) => [...prev.slice(-16), ...res.lines]);
    }
    if (res.switchGame) onSelectGame(res.switchGame);
    if (res.switchTech) onSelectTech(res.switchTech);
    if (res.setGravity !== undefined) onChangeGravityScale?.(res.setGravity);
    if (res.randomizeSeed) onRandomSeed();
    if (res.startGame) onEngageGame();
    if (res.openHangar) onOpenHangar();
    if (res.triggerNova) onTriggerNova();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmdInput.trim()) return;
    executeCmd(cmdInput);
    setCmdInput('');
  };

  return (
    <section
      data-testid="scifi-mini-computer"
      className={`border p-3 flex flex-col justify-between gap-2 ${
        isLight
          ? 'border-emerald-600/50 bg-white/95 text-slate-950'
          : 'border-emerald-400/40 bg-[#02100d]/95 text-emerald-50'
      }`}
    >
      <div
        className={`flex items-center justify-between gap-2 border-b pb-2 ${
          isLight ? 'border-emerald-200' : 'border-emerald-500/25'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Terminal className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-emerald-700' : 'text-emerald-300'}`} />
          <h3 className="font-mono-tabular text-xs font-bold tracking-wide truncate">
            迷你科幻指令终端
          </h3>
        </div>
        <span className={`font-mono-tabular text-[10px] shrink-0 ${isLight ? 'text-emerald-700 font-semibold' : 'text-emerald-300/80'}`}>
          矿晶 {careerCredits} · #{planetConfig.seed}
        </span>
      </div>

      {/* Macro Function Keys */}
      <div className="flex flex-wrap gap-1">
        {[
          { label: 'WGSL三维', cmd: 'wgsl' },
          { label: '分形行星', cmd: 'fractal' },
          { label: '轨道塔防', cmd: 'grid' },
          { label: '五相融合', cmd: 'game 1' },
          { label: '星域扫描', cmd: 'scan' },
          { label: '机库改装', cmd: 'hangar' },
          { label: '清屏', cmd: 'cls' },
        ].map((macro) => (
          <button
            key={macro.label}
            type="button"
            onClick={() => executeCmd(macro.cmd)}
            className={`h-6 px-2 border font-mono-tabular text-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isLight
                ? 'border-emerald-400 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-semibold'
                : 'border-emerald-400/35 bg-[#052019] hover:border-emerald-300 text-emerald-200'
            }`}
          >
            {macro.label}
          </button>
        ))}
      </div>

      {/* Phosphor Terminal Buffer */}
      <div
        className={`h-32 overflow-y-auto border p-2 font-mono-tabular text-[11px] leading-relaxed space-y-0.5 ${
          isLight
            ? 'border-emerald-300 bg-[#041410] text-emerald-200'
            : 'border-emerald-500/30 bg-[#010907] text-emerald-200'
        }`}
      >
        {lines.map((line) => (
          <div
            key={line.id}
            className={
              line.kind === 'cmd'
                ? 'text-cyan-300 font-semibold'
                : line.kind === 'warn'
                  ? 'text-amber-300'
                  : line.kind === 'ok'
                    ? 'text-emerald-300'
                    : 'text-emerald-200/80'
            }
          >
            {line.text}
          </div>
        ))}
        <div ref={logEndRef} />
      </div>

      {/* Prompt Input */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <span className={`font-mono-tabular text-xs font-bold ${isLight ? 'text-emerald-700' : 'text-emerald-400'}`}>
          &gt;
        </span>
        <input
          type="text"
          value={cmdInput}
          onChange={(e) => setCmdInput(e.target.value)}
          placeholder="输入指令 (help / tech 0..5 / hangar / nova)"
          aria-label="迷你科幻电脑命令行"
          className={`flex-1 min-w-0 h-7 border px-2 font-mono-tabular text-[11px] focus:outline-none ${
            isLight
              ? 'border-emerald-400 bg-emerald-50/70 text-slate-950 focus:border-emerald-700'
              : 'border-emerald-500/40 bg-[#010806] text-emerald-100 focus:border-emerald-300'
          }`}
        />
        <button
          type="submit"
          className={`h-7 px-2.5 border font-mono-tabular text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer ${
            isLight
              ? 'border-emerald-700 bg-emerald-600 hover:bg-emerald-700 text-white'
              : 'border-emerald-400 bg-emerald-400 hover:bg-emerald-300 text-slate-950'
          }`}
        >
          执行
        </button>
      </form>
    </section>
  );
};

/* ============================================================================
 * 3. 星域巡航：五重视觉融合低开销长线战机 (FUSED CAMPAIGN + HANGAR PROGRESSION)
 * ========================================================================== */
export interface ScifiStarshipMiniGameProps extends SharedToyThemeProps {
  activeTech: ScifiViewportRenderMode;
  career: ScifiCareerSave;
  onUpdateCareer: (updater: (prev: ScifiCareerSave) => ScifiCareerSave) => void;
  onSelectTech: (tech: ScifiViewportRenderMode) => void;
  onScoreChange?: (score: number) => void;
  externalStartTrigger?: number;
  externalHangarTrigger?: number;
  externalNovaTrigger?: number;
}

const WORLD_W = 480;
const WORLD_H = 228;
const SDF_W = 92;
const SDF_H = 56;

function buildGaussianSplatSprite(): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 48;
  c.height = 48;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const g = ctx.createRadialGradient(24, 24, 1, 24, 24, 24);
  g.addColorStop(0, 'rgba(255,255,255,0.95)');
  g.addColorStop(0.3, 'rgba(255,255,255,0.55)');
  g.addColorStop(0.7, 'rgba(255,255,255,0.14)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 48, 48);
  return c;
}

function playSynthEvent(
  audioCtxRef: React.MutableRefObject<AudioContext | null>,
  ev: SpaceGameSoundEvent,
  muted: boolean,
): void {
  if (muted || typeof window === 'undefined') return;
  try {
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    if (ev === 'shoot') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.06);
      gain.gain.setValueAtTime(0.035, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      osc.start(now);
      osc.stop(now + 0.065);
    } else if (ev === 'pickup') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(520, now);
      osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.11);
    } else if (ev === 'nova') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.exponentialRampToValueAtTime(75, now + 0.28);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
      osc.start(now);
      osc.stop(now + 0.31);
    } else if (ev === 'kill' || ev === 'boss_defeat') {
      osc.type = 'square';
      osc.frequency.setValueAtTime(ev === 'boss_defeat' ? 180 : 280, now);
      osc.frequency.exponentialRampToValueAtTime(65, now + (ev === 'boss_defeat' ? 0.34 : 0.12));
      gain.gain.setValueAtTime(ev === 'boss_defeat' ? 0.085 : 0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + (ev === 'boss_defeat' ? 0.35 : 0.13));
      osc.start(now);
      osc.stop(now + (ev === 'boss_defeat' ? 0.36 : 0.14));
    } else if (ev === 'damage') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(55, now + 0.14);
      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.start(now);
      osc.stop(now + 0.16);
    }
  } catch {
    // Ignore audio context restrictions gracefully
  }
}

export const ScifiStarshipMiniGame: React.FC<ScifiStarshipMiniGameProps> = ({
  appearanceMode,
  planetConfig,
  gravityScale,
  activeTech,
  career,
  onUpdateCareer,
  onSelectTech,
  onScoreChange,
  externalStartTrigger = 0,
  externalHangarTrigger = 0,
  externalNovaTrigger = 0,
}) => {
  const isLight = appearanceMode === 'light';
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splatSpriteRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const careerRef = useRef<ScifiCareerSave>(career);
  careerRef.current = career;

  const gameStateRef = useRef<SpaceGameState>(
    createInitialSpaceGameState(String(planetConfig.seed), WORLD_W, WORLD_H, 'title', career.upgrades),
  );
  const inputRef = useRef<SpaceGameInput>({
    turnLeft: false,
    turnRight: false,
    thrust: false,
    brake: false,
    fire: false,
    boost: false,
    nova: false,
    pointerAimActive: false,
  });

  const [phase, setPhase] = useState<SpaceGamePhase>('title');
  const [hangarOpen, setHangarOpen] = useState<boolean>(false);
  const [expandedCockpit, setExpandedCockpit] = useState<boolean>(false);
  const expandedRef = useRef(expandedCockpit);
  expandedRef.current = expandedCockpit;

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && expandedRef.current) {
        setExpandedCockpit(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expandedRef.current) {
        setExpandedCockpit(false);
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    };
    document.addEventListener('fullscreenchange', onFs);
    window.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      window.removeEventListener('keydown', onEsc);
    };
  }, []);

  const toggleCockpitFullscreen = () => {
    const next = !expandedRef.current;
    setExpandedCockpit(next);
    if (next) {
      if (sectionRef.current?.requestFullscreen && !document.fullscreenElement) {
        sectionRef.current.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };
  const [confirmResetArmed, setConfirmResetArmed] = useState<boolean>(false);
  const [hudStats, setHudStats] = useState({
    score: 0,
    highScore: career.highScore,
    sector: 1,
    wave: 1,
    shield: 100,
    maxShield: 100,
    combo: 1,
    overdrive: 40,
    creditsRun: 0,
    bossHp: 0,
    bossMaxHp: 0,
    visibleImpostors: 0,
    totalImpostors: 360,
    culledImpostors: 0,
    renderUs: 240,
  });

  const activeTechRef = useRef<ScifiViewportRenderMode>(activeTech);
  activeTechRef.current = activeTech;
  const planetConfigRef = useRef<PlanetSeedConfig>(planetConfig);
  planetConfigRef.current = planetConfig;
  const gravityRef = useRef<number>(gravityScale);
  gravityRef.current = gravityScale;

  // Cleanup Web Audio on unmount
  useEffect(() => {
    return () => {
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  // Refresh title background when planet seed changes (don't wipe active mid-sortie combat unless on title)
  useEffect(() => {
    const st = gameStateRef.current;
    if (st.phase === 'title') {
      const fresh = createInitialSpaceGameState(
        String(planetConfig.seed),
        WORLD_W,
        WORLD_H,
        'title',
        careerRef.current.upgrades,
      );
      fresh.highScore = careerRef.current.highScore;
      gameStateRef.current = fresh;
    }
  }, [planetConfig.seed]);

  const startOrResumeGame = () => {
    setHangarOpen(false);
    const st = gameStateRef.current;
    if (st.phase === 'gameover' || st.phase === 'title') {
      const fresh = createInitialSpaceGameState(
        String(planetConfigRef.current.seed),
        WORLD_W,
        WORLD_H,
        'playing',
        careerRef.current.upgrades,
      );
      fresh.highScore = careerRef.current.highScore;
      gameStateRef.current = fresh;
    } else {
      st.phase = 'playing';
    }
    setPhase('playing');
  };

  useEffect(() => {
    if (externalStartTrigger > 0) {
      startOrResumeGame();
    }
  }, [externalStartTrigger]);

  useEffect(() => {
    if (externalHangarTrigger > 0) {
      if (gameStateRef.current.phase === 'playing') {
        gameStateRef.current.phase = 'paused';
        setPhase('paused');
      }
      setHangarOpen(true);
    }
  }, [externalHangarTrigger]);

  useEffect(() => {
    if (externalNovaTrigger > 0) {
      if (gameStateRef.current.phase === 'playing') {
        triggerOverdriveNova(gameStateRef.current);
      }
    }
  }, [externalNovaTrigger]);

  const togglePause = () => {
    if (hangarOpen) {
      setHangarOpen(false);
      if (gameStateRef.current.phase === 'paused') {
        gameStateRef.current.phase = 'playing';
        setPhase('playing');
      } else if (gameStateRef.current.phase !== 'playing') {
        startOrResumeGame();
      }
      return;
    }
    const st = gameStateRef.current;
    if (st.phase === 'playing') {
      st.phase = 'paused';
      setPhase('paused');
    } else if (st.phase === 'paused') {
      st.phase = 'playing';
      setPhase('playing');
    } else {
      startOrResumeGame();
    }
  };

  const restartGame = () => {
    setHangarOpen(false);
    const fresh = createInitialSpaceGameState(
      String(planetConfigRef.current.seed),
      WORLD_W,
      WORLD_H,
      'playing',
      careerRef.current.upgrades,
    );
    fresh.highScore = careerRef.current.highScore;
    gameStateRef.current = fresh;
    setPhase('playing');
  };

  const toggleHangar = () => {
    if (!hangarOpen && gameStateRef.current.phase === 'playing') {
      gameStateRef.current.phase = 'paused';
      setPhase('paused');
    }
    setConfirmResetArmed(false);
    setHangarOpen((v) => !v);
  };

  const handleBuyUpgrade = (id: ScifiUpgradeId) => {
    onUpdateCareer((prev) => {
      const res = buyHangarUpgrade(prev, id);
      if (res.purchased) {
        playSynthEvent(audioCtxRef, 'pickup', prev.muted);
      }
      return res.next;
    });
  };

  useEffect(() => {
    if (!splatSpriteRef.current) {
      splatSpriteRef.current = buildGaussianSplatSprite();
    }
    if (!sdfCanvasRef.current && typeof document !== 'undefined') {
      const off = document.createElement('canvas');
      off.width = SDF_W;
      off.height = SDF_H;
      sdfCanvasRef.current = off;
    }

    let rafId = 0;
    let frameCounter = 0;
    let lastTs = performance.now();
    let hudSyncAccum = 0;
    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const drawHeightfieldHorizon = (
      ctx: CanvasRenderingContext2D,
      st: SpaceGameState,
      cfg: PlanetSeedConfig,
      bands: number,
      baseAlpha: number,
    ) => {
      const timeSlide = st.timeSec * 1.35;
      for (let b = 0; b < bands; b++) {
        const depthRatio = (b + 1) / bands;
        const baseLineY = WORLD_H * (0.58 + depthRatio * 0.36);
        const amplitudePx = 28 + depthRatio * 26;

        ctx.beginPath();
        ctx.moveTo(0, WORLD_H);
        const cols = 72;
        for (let c = 0; c <= cols; c++) {
          const u = (c / cols) * 8.5 + b * 1.7;
          const hSample = evalMiniTerrainRaymarchHeight(u, timeSlide * (0.35 + depthRatio * 0.65), cfg);
          const hLeft = evalMiniTerrainRaymarchHeight(u - 0.18, timeSlide * (0.35 + depthRatio * 0.65), cfg);
          const hRight = evalMiniTerrainRaymarchHeight(u + 0.18, timeSlide * (0.35 + depthRatio * 0.65), cfg);
          const coneOccl = Math.max(0, (hLeft + hRight) * 0.5 - hSample);
          const screenX = (c / cols) * WORLD_W;
          const screenY = Math.max(28, baseLineY - hSample * amplitudePx);
          ctx.lineTo(screenX, screenY);

          if (b === bands - 1 && c % 2 === 0 && coneOccl > 0.01) {
            ctx.fillStyle = `rgba(2, 6, 23, ${Math.min(0.6, coneOccl * 2.2) * baseAlpha})`;
            ctx.fillRect(screenX - 2, screenY, 4, 8);
          }
        }
        ctx.lineTo(WORLD_W, WORLD_H);
        ctx.closePath();

        const luma = Math.round(10 + depthRatio * 22);
        ctx.fillStyle = `hsla(${165 + b * 7}, 54%, ${luma}%, ${baseAlpha})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(52, 211, 153, ${(0.16 + depthRatio * 0.22) * baseAlpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      if (cfg.waterFill > 0.12) {
        const seaY = WORLD_H - Math.min(36, cfg.waterFill * 11);
        ctx.fillStyle = `rgba(14, 165, 233, ${0.14 * baseAlpha})`;
        ctx.fillRect(0, seaY, WORLD_W, WORLD_H - seaY);
      }
    };

    const updateSdfBuffer = (st: SpaceGameState) => {
      const off = sdfCanvasRef.current;
      if (!off) return;
      const sctx = off.getContext('2d');
      if (!sctx) return;
      const img = sctx.createImageData(SDF_W, SDF_H);
      const data = img.data;
      const shipTilt =
        (inputRef.current.turnLeft ? -0.35 : inputRef.current.turnRight ? 0.35 : 0) +
        Math.sin(st.timeSec * 1.9) * 0.16;
      const rockAng = st.timeSec * 0.9;
      const flash = st.ship.laserFlash;

      for (let py = 0; py < SDF_H; py++) {
        const ny = -(py / SDF_H - 0.5) * 2.1;
        for (let px = 0; px < SDF_W; px++) {
          const nx = (px / SDF_W - 0.5) * 3.4;
          const rdx = nx * 0.58;
          const rdy = ny * 0.58 - 0.06;
          const rdz = -1.0;
          const invLen = 1 / Math.hypot(rdx, rdy, rdz);
          const dx = rdx * invLen;
          const dy = rdy * invLen;
          const dz = rdz * invLen;

          let t = 0.4;
          let hitMat: 'ship' | 'shield' | 'rock' | 'laser' | 'none' = 'none';
          for (let step = 0; step < 14; step++) {
            const sx = dx * t;
            const sy = 0.22 + dy * t;
            const sz = 3.1 + dz * t;
            const ev = evalMiniSpaceSdf(sx, sy, sz, shipTilt, st.timeSec, rockAng, flash);
            if (ev.dist < 0.032) {
              hitMat = ev.material;
              break;
            }
            t += Math.max(0.07, ev.dist * 0.85);
            if (t > 6.5) break;
          }

          const idx = (py * SDF_W + px) * 4;
          if (hitMat === 'ship') {
            const shade = Math.max(0.25, 1 - t * 0.16);
            data[idx] = Math.round(45 * shade);
            data[idx + 1] = Math.round(198 * shade);
            data[idx + 2] = Math.round(248 * shade);
            data[idx + 3] = 255;
          } else if (hitMat === 'shield') {
            const pulse = 0.72 + Math.sin(st.timeSec * 5 + py * 0.2) * 0.22;
            data[idx] = Math.round(34 * pulse);
            data[idx + 1] = Math.round(230 * pulse);
            data[idx + 2] = Math.round(255 * pulse);
            data[idx + 3] = 255;
          } else if (hitMat === 'rock') {
            const shade = Math.max(0.22, 1.05 - t * 0.15);
            data[idx] = Math.round(224 * shade);
            data[idx + 1] = Math.round(138 * shade);
            data[idx + 2] = Math.round(62 * shade);
            data[idx + 3] = 255;
          } else if (hitMat === 'laser') {
            data[idx] = 240;
            data[idx + 1] = 253;
            data[idx + 2] = 255;
            data[idx + 3] = 255;
          } else {
            data[idx] = 3;
            data[idx + 1] = 11;
            data[idx + 2] = 24;
            data[idx + 3] = 255;
          }
        }
      }
      sctx.putImageData(img, 0, 0);
    };

    const drawSpriteStackedCombatLayer = (
      ctx: CanvasRenderingContext2D,
      st: SpaceGameState,
      upgrades: Record<ScifiUpgradeId, number>,
    ) => {
      // Pickups (Magnetic Star Ore, Cores, Repair Pods)
      for (const pk of st.pickups) {
        const bob = Math.sin(pk.bobPhase) * 1.5;
        ctx.save();
        ctx.translate(pk.x, pk.y + bob);
        if (pk.kind === 'repair') {
          ctx.fillStyle = '#10b981';
          ctx.fillRect(-5, -2, 10, 4);
          ctx.fillRect(-2, -5, 4, 10);
        } else if (pk.kind === 'core') {
          ctx.rotate(st.timeSec * 2.5);
          ctx.fillStyle = '#f472b6';
          ctx.fillRect(-4.5, -4.5, 9, 9);
          ctx.fillStyle = '#fdf2f8';
          ctx.fillRect(-2, -2, 4, 4);
        } else {
          ctx.rotate(st.timeSec * 3.0 + pk.id);
          ctx.fillStyle = '#22d3ee';
          ctx.beginPath();
          ctx.moveTo(0, -5);
          ctx.lineTo(4, 0);
          ctx.lineTo(0, 5);
          ctx.lineTo(-4, 0);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // Asteroids (3-slice sprite stack + billboard glow)
      for (const ast of st.asteroids) {
        ctx.save();
        ctx.translate(ast.x, ast.y);
        ctx.rotate(ast.rot);
        const g = ctx.createRadialGradient(0, 0, 1, 0, 0, ast.radius * 1.35);
        g.addColorStop(0, ast.kind === 'crystal' ? 'rgba(34,211,238,0.4)' : 'rgba(251,146,60,0.3)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, ast.radius * 1.35, 0, Math.PI * 2);
        ctx.fill();

        for (let layer = 0; layer < 3; layer++) {
          ctx.save();
          ctx.translate(0, -layer * 1.5);
          ctx.fillStyle =
            ast.kind === 'crystal'
              ? layer === 2
                ? '#67e8f9'
                : '#0891b2'
              : layer === 2
                ? '#d97706'
                : '#78350f';
          ctx.beginPath();
          const verts = 7;
          for (let v = 0; v < verts; v++) {
            const a = (v / verts) * Math.PI * 2;
            const r = ast.radius * (0.78 + ((v * 13 + ast.id) % 5) * 0.06) * (1 - layer * 0.14);
            const px = Math.cos(a) * r;
            const py = Math.sin(a) * r;
            if (v === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }

      // Hostile Ships (Scout / Interceptor / Dreadnought Boss - Sprite Stacked!)
      for (const en of st.enemies) {
        const sliceCount = en.kind === 'boss' ? 6 : 4;
        for (let s = 0; s < sliceCount; s++) {
          const sc = 1 - s * 0.13;
          ctx.save();
          ctx.translate(en.x, en.y - s * (en.kind === 'boss' ? 2.2 : 1.4));
          ctx.rotate(en.angle);
          if (en.hitFlash > 0) {
            ctx.fillStyle = '#ffffff';
          } else if (en.kind === 'boss') {
            ctx.fillStyle = s === sliceCount - 1 ? '#fde047' : s % 2 === 0 ? '#be123c' : '#f43f5e';
          } else if (en.kind === 'interceptor') {
            ctx.fillStyle = s === sliceCount - 1 ? '#f0abfc' : '#9333ea';
          } else {
            ctx.fillStyle = s === sliceCount - 1 ? '#fca5a5' : '#dc2626';
          }
          ctx.beginPath();
          if (en.kind === 'boss') {
            ctx.moveTo(26 * sc, 0);
            ctx.lineTo(6 * sc, -18 * sc);
            ctx.lineTo(-22 * sc, -14 * sc);
            ctx.lineTo(-14 * sc, 0);
            ctx.lineTo(-22 * sc, 14 * sc);
            ctx.lineTo(6 * sc, 18 * sc);
          } else if (en.kind === 'interceptor') {
            ctx.moveTo(14 * sc, 0);
            ctx.lineTo(-9 * sc, -11 * sc);
            ctx.lineTo(-4 * sc, 0);
            ctx.lineTo(-9 * sc, 11 * sc);
          } else {
            ctx.moveTo(11 * sc, 0);
            ctx.lineTo(-8 * sc, -7 * sc);
            ctx.lineTo(-5 * sc, 0);
            ctx.lineTo(-8 * sc, 7 * sc);
          }
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Enemy Bullets
      for (const eb of st.enemyBullets) {
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.arc(eb.x, eb.y, eb.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffe4e6';
        ctx.beginPath();
        ctx.arc(eb.x, eb.y, eb.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Player & Wingman Bullets
      for (const b of st.bullets) {
        ctx.fillStyle = b.isWingman ? '#34d399' : '#38bdf8';
        ctx.fillRect(b.x - 2, b.y - 2, 4, 4);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(b.x - 1, b.y - 1, 2, 2);
      }

      // Orbiting Wingman Drones
      if (st.phase === 'playing' && upgrades.wingman > 0) {
        for (let w = 0; w < upgrades.wingman; w++) {
          const orbAng = st.timeSec * 2.6 + w * Math.PI;
          const wx = st.ship.x + Math.cos(orbAng) * 22;
          const wy = st.ship.y + Math.sin(orbAng) * 22;
          ctx.save();
          ctx.translate(wx, wy);
          ctx.rotate(st.ship.angle);
          ctx.fillStyle = '#34d399';
          ctx.beginPath();
          ctx.moveTo(6, 0);
          ctx.lineTo(-4, -4);
          ctx.lineTo(-4, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // Nova Shockwave Ring
      if (st.novaShockwaveTimer > 0) {
        ctx.strokeStyle = `rgba(34, 211, 238, ${Math.min(1, st.novaShockwaveTimer * 1.5)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(st.ship.x, st.ship.y, st.novaRadius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Sprite-stacked 7-slice player starfighter
      const slices = [
        { scale: 1.08, color: '#0369a1' },
        { scale: 1.0, color: '#0284c7' },
        { scale: 0.92, color: '#0ea5e9' },
        { scale: 0.8, color: '#38bdf8' },
        { scale: 0.65, color: '#7dd3fc' },
        { scale: 0.45, color: st.rapidFireBuffTimer > 0 ? '#34d399' : '#f59e0b' },
        { scale: 0.3, color: '#fef08a' },
      ];
      for (let s = 0; s < slices.length; s++) {
        const sl = slices[s];
        ctx.save();
        ctx.translate(st.ship.x, st.ship.y - s * 1.45);
        ctx.rotate(st.ship.angle);
        ctx.fillStyle =
          st.ship.invulnTimer > 0 && Math.floor(st.timeSec * 18) % 2 === 0 ? '#fda4af' : sl.color;
        ctx.beginPath();
        ctx.moveTo(13 * sl.scale, 0);
        ctx.lineTo(-9 * sl.scale, -8 * sl.scale);
        ctx.lineTo(-5 * sl.scale, 0);
        ctx.lineTo(-9 * sl.scale, 8 * sl.scale);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    };

    const renderFrame = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;
      frameCounter++;

      const st = gameStateRef.current;
      const curCareer = careerRef.current;
      if (!reducedMotion || st.phase === 'playing') {
        stepSpaceGame(st, inputRef.current, dt, WORLD_W, WORLD_H, {
          upgrades: curCareer.upgrades,
          crystalRichness: planetConfigRef.current.crystalRichness,
          gravityScale: gravityRef.current,
        });
      }
      inputRef.current.nova = false;

      // Consume transient game events for Web Audio FX & career banking
      if (st.events.length > 0) {
        for (let i = 0; i < Math.min(3, st.events.length); i++) {
          playSynthEvent(audioCtxRef, st.events[i], curCareer.muted);
        }
      }
      if (st.unbankedCredits > 0 || st.highScore > curCareer.highScore || st.sector > curCareer.highestSector || st.bossesDefeatedRun > 0 || st.killsRun > 0) {
        const pendingCredits = st.unbankedCredits;
        const killsDelta = st.killsRun;
        const bossDelta = st.bossesDefeatedRun;
        if (pendingCredits > 0 || killsDelta > 0 || bossDelta > 0 || st.highScore > curCareer.highScore || st.sector > curCareer.highestSector) {
          st.unbankedCredits = 0;
          st.killsRun = 0;
          st.bossesDefeatedRun = 0;
          onUpdateCareer((prev) => ({
            ...prev,
            credits: prev.credits + pendingCredits,
            highScore: Math.max(prev.highScore, st.highScore),
            highestSector: Math.max(prev.highestSector, st.sector),
            totalKills: prev.totalKills + killsDelta,
            bossesDefeated: prev.bossesDefeated + bossDelta,
          }));
        }
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const t0 = performance.now();
          const tech = activeTechRef.current;
          const cfg = planetConfigRef.current;

          ctx.fillStyle = '#020813';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);

          if (tech === 'fused') {
            // FUSED LAYER 1: Heightfield Raymarching + VCT Horizon backdrop synced to Planet Seed
            drawHeightfieldHorizon(ctx, st, cfg, 3, 0.72);

            // FUSED LAYER 2: 3D Octree Spatial Frustum Culling + Deep Star Impostors
            const panX = ((st.ship.x / WORLD_W) - 0.5) * 140;
            const panY = ((st.ship.y / WORLD_H) - 0.5) * 90;
            const frustum = {
              minX: panX - 90,
              maxX: panX + 90,
              minY: panY - 65,
              maxY: panY + 65,
              minZ: -95,
              maxZ: 95,
            };
            const cullRes = cullOctreeNodes(st.octreeRoot, frustum, st.octreeItems.length);
            st.lastCullVisible = cullRes.visible.length;
            st.lastCullTotal = st.octreeItems.length;
            st.lastCullNodesTested = cullRes.testedNodes;

            const cx = WORLD_W * 0.5;
            const cy = WORLD_H * 0.5;
            for (const item of cullRes.visible) {
              const depthFactor = 220 / Math.max(85, 220 + item.z);
              const px = cx + (item.x - panX * 0.35) * 1.25 * depthFactor;
              const py = cy + (item.y - panY * 0.35) * 1.15 * depthFactor;
              const sz = Math.max(1.2, item.radius * 0.85 * depthFactor);
              ctx.fillStyle =
                item.kind === 'ship'
                  ? 'rgba(56, 189, 248, 0.45)'
                  : item.kind === 'asteroid'
                    ? 'rgba(251, 191, 36, 0.35)'
                    : 'rgba(226, 232, 240, 0.48)';
              ctx.fillRect(px, py, sz, sz);
            }

            // FUSED LAYER 3: Gaussian Point Splatting Nebula & Thruster Plumes
            const splat = splatSpriteRef.current;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const p of st.particles) {
              const lifeRatio = Math.max(0, Math.min(1, p.life / Math.max(0.05, p.maxLife)));
              const radius = p.size * (p.maxLife >= 8 ? 1.55 : 1.0 + (1 - lifeRatio) * 0.65);
              ctx.globalAlpha = p.alpha * lifeRatio * (p.maxLife >= 8 ? 0.55 : 0.85);
              if (splat) {
                ctx.drawImage(splat, p.x - radius, p.y - radius, radius * 2, radius * 2);
              }
            }
            ctx.restore();

            // FUSED LAYER 4: Sprite Stacking + Billboard Playable Combat Layer
            drawSpriteStackedCombatLayer(ctx, st, curCareer.upgrades);

            // FUSED LAYER 5: Amortized Live SDF Raymarching Forcefield PiP Analyzer (top-right corner)
            if (frameCounter % 2 === 0) {
              updateSdfBuffer(st);
            }
            const sdfCanvas = sdfCanvasRef.current;
            if (sdfCanvas) {
              const pipW = 76;
              const pipH = 46;
              const pipX = WORLD_W - pipW - 8;
              const pipY = 8;
              ctx.drawImage(sdfCanvas, pipX, pipY, pipW, pipH);
              ctx.strokeStyle = 'rgba(34, 211, 238, 0.55)';
              ctx.lineWidth = 1;
              ctx.strokeRect(pipX, pipY, pipW, pipH);
              ctx.fillStyle = 'rgba(103, 232, 249, 0.85)';
              ctx.font = '8px monospace';
              ctx.textAlign = 'left';
              ctx.fillText('SDF SHIELD', pipX + 3, pipY + 9);
            }
          } else if (tech === 'sprite_stack') {
            drawSpriteStackedCombatLayer(ctx, st, curCareer.upgrades);
          } else if (tech === 'sdf_raymarch') {
            updateSdfBuffer(st);
            if (sdfCanvasRef.current) {
              ctx.imageSmoothingEnabled = true;
              ctx.drawImage(sdfCanvasRef.current, 0, 0, WORLD_W, WORLD_H);
            }
            ctx.strokeStyle = 'rgba(34, 211, 238, 0.35)';
            ctx.lineWidth = 1;
            ctx.strokeRect(18, 16, WORLD_W - 36, WORLD_H - 32);
          } else if (tech === 'impostor_octree') {
            const panX = ((st.ship.x / WORLD_W) - 0.5) * 140;
            const panY = ((st.ship.y / WORLD_H) - 0.5) * 90;
            const frustum = {
              minX: panX - 75,
              maxX: panX + 75,
              minY: panY - 52,
              maxY: panY + 52,
              minZ: -95,
              maxZ: 95,
            };
            const cullRes = cullOctreeNodes(st.octreeRoot, frustum, st.octreeItems.length);
            st.lastCullVisible = cullRes.visible.length;
            st.lastCullTotal = st.octreeItems.length;
            st.lastCullNodesTested = cullRes.testedNodes;

            const cx = WORLD_W * 0.5;
            const cy = WORLD_H * 0.5;
            ctx.lineWidth = 1;
            for (const box of cullRes.leafBoxes) {
              const bx = cx + (box.cx - panX * 0.35) * 1.25;
              const by = cy + (box.cy - panY * 0.35) * 1.15;
              const bw = box.half * 2 * 1.25;
              const bh = box.half * 2 * 1.15;
              ctx.strokeStyle = box.visible
                ? 'rgba(56, 189, 248, 0.24)'
                : 'rgba(244, 63, 94, 0.14)';
              ctx.strokeRect(bx - bw * 0.5, by - bh * 0.5, bw, bh);
            }

            ctx.strokeStyle = 'rgba(167, 139, 250, 0.85)';
            ctx.strokeRect(
              cx + (frustum.minX - panX * 0.35) * 1.25,
              cy + (frustum.minY - panY * 0.35) * 1.15,
              (frustum.maxX - frustum.minX) * 1.25,
              (frustum.maxY - frustum.minY) * 1.15,
            );

            for (const item of cullRes.visible) {
              const depthFactor = 220 / Math.max(85, 220 + item.z);
              const px = cx + (item.x - panX * 0.35) * 1.25 * depthFactor;
              const py = cy + (item.y - panY * 0.35) * 1.15 * depthFactor;
              const sz = Math.max(1.5, item.radius * 1.1 * depthFactor);
              if (item.kind === 'ship') {
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(px - sz, py - sz * 0.45, sz * 2, sz * 0.9);
              } else if (item.kind === 'asteroid') {
                ctx.fillStyle = '#fbbf24';
                ctx.fillRect(px - sz * 0.6, py - sz * 0.6, sz * 1.2, sz * 1.2);
              } else {
                ctx.fillStyle = '#e2e8f0';
                ctx.fillRect(px, py, Math.max(1.5, sz * 0.8), Math.max(1.5, sz * 0.8));
              }
            }
          } else if (tech === 'point_splat') {
            const splat = splatSpriteRef.current;
            ctx.save();
            ctx.globalCompositeOperation = 'lighter';
            for (const p of st.particles) {
              const lifeRatio = Math.max(0, Math.min(1, p.life / Math.max(0.05, p.maxLife)));
              const radius = p.size * (p.maxLife >= 8 ? 1.5 : 1.0 + (1 - lifeRatio) * 0.7);
              ctx.globalAlpha = p.alpha * lifeRatio;
              if (splat) {
                ctx.drawImage(splat, p.x - radius, p.y - radius, radius * 2, radius * 2);
              }
              ctx.fillStyle = `hsla(${p.hue}, 90%, 66%, ${0.42 * lifeRatio})`;
              ctx.beginPath();
              ctx.arc(p.x, p.y, radius * 0.55, 0, Math.PI * 2);
              ctx.fill();
            }
            for (const ast of st.asteroids) {
              ctx.globalAlpha = 0.55;
              ctx.fillStyle = ast.kind === 'crystal' ? '#22d3ee' : '#fb923c';
              ctx.beginPath();
              ctx.arc(ast.x, ast.y, ast.radius * 1.15, 0, Math.PI * 2);
              ctx.fill();
            }
            ctx.restore();
          } else {
            drawHeightfieldHorizon(ctx, st, cfg, 5, 1.0);
            ctx.save();
            ctx.translate(st.ship.x, Math.min(WORLD_H * 0.42, st.ship.y * 0.65));
            ctx.rotate(Math.sin(st.timeSec * 2.2) * 0.08);
            ctx.fillStyle = '#34d399';
            ctx.beginPath();
            ctx.moveTo(12, 0);
            ctx.lineTo(-9, -5);
            ctx.lineTo(-9, 5);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
          }

          // Transient Sector / Boss / Buff Banner inside canvas
          if (st.bannerTimer > 0 && st.bannerNotice) {
            ctx.fillStyle = 'rgba(2, 8, 19, 0.72)';
            ctx.fillRect(WORLD_W * 0.18, 8, WORLD_W * 0.64, 20);
            ctx.fillStyle = '#fde047';
            ctx.font = 'bold 11px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(st.bannerNotice, WORLD_W * 0.5, 22);
          }

          // Active Boss Health Bar
          const boss = st.enemies.find((e) => e.kind === 'boss');
          if (boss) {
            const bw = 200;
            const bx = (WORLD_W - bw) * 0.5;
            ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
            ctx.fillRect(bx, WORLD_H - 16, bw, 8);
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(bx + 1, WORLD_H - 15, (bw - 2) * Math.max(0, boss.hp / boss.maxHp), 6);
            ctx.fillStyle = '#ffe4e6';
            ctx.font = '9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`FLAGSHIP HP ${boss.hp}/${boss.maxHp}`, WORLD_W * 0.5, WORLD_H - 19);
          }

          // Game Over Overlay
          if (st.phase === 'gameover') {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
            ctx.fillRect(0, 0, WORLD_W, WORLD_H);
            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 16px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('护盾归零 · 战机返航修理', WORLD_W * 0.5, WORLD_H * 0.42);
            ctx.fillStyle = '#e2e8f0';
            ctx.font = '12px monospace';
            ctx.fillText(
              `本次得分 ${st.score} · 已入库星晶矿 +${st.creditsEarnedRun} · 可进机库升级`,
              WORLD_W * 0.5,
              WORLD_H * 0.56,
            );
          }

          const renderUs = Math.max(40, Math.round((performance.now() - t0) * 1000));
          hudSyncAccum += dt;
          if (hudSyncAccum >= 0.14) {
            hudSyncAccum = 0;
            if (st.phase !== phase) setPhase(st.phase);
            setHudStats({
              score: st.score,
              highScore: Math.max(st.highScore, curCareer.highScore),
              sector: st.sector,
              wave: st.wave,
              shield: Math.round(st.shield),
              maxShield: st.maxShield,
              combo: Number(st.combo.toFixed(1)),
              overdrive: Math.round(st.overdriveCharge),
              creditsRun: st.creditsEarnedRun,
              bossHp: boss?.hp ?? 0,
              bossMaxHp: boss?.maxHp ?? 0,
              visibleImpostors: st.lastCullVisible || st.octreeItems.length,
              totalImpostors: st.lastCullTotal,
              culledImpostors: st.lastCullVisible ? st.lastCullTotal - st.lastCullVisible : 0,
              renderUs,
            });
            onScoreChange?.(st.score);
          }
        }
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    rafId = window.requestAnimationFrame(renderFrame);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'Space' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'KeyE'
    ) {
      e.preventDefault();
      e.stopPropagation();
      if (gameStateRef.current.phase === 'title') {
        startOrResumeGame();
      }
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.turnLeft = true;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.turnRight = true;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.thrust = true;
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.brake = true;
      if (code === 'Space') inputRef.current.fire = true;
      if (code === 'KeyE') inputRef.current.nova = true;
      if (e.shiftKey) inputRef.current.boost = true;
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.turnLeft = false;
    if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.turnRight = false;
    if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.thrust = false;
    if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.brake = false;
    if (code === 'Space') inputRef.current.fire = false;
    inputRef.current.boost = e.shiftKey;
  };

  const updatePointerAim = (e: React.PointerEvent<HTMLCanvasElement>, engage: boolean) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const rx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * WORLD_W;
    const ry = ((e.clientY - rect.top) / Math.max(1, rect.height)) * WORLD_H;
    inputRef.current.pointerAimActive = engage;
    inputRef.current.pointerTargetX = rx;
    inputRef.current.pointerTargetY = ry;
    inputRef.current.thrust = engage;
    inputRef.current.fire = engage;
  };

  const activeTechSummary =
    activeTech === 'fused'
      ? '五相融合实战：同时运行 高度场VCT地平线 + 八叉树Impostor星空 + 高斯点溅射尾焰 + 堆叠精灵多机空战 + SDF近景护盾分析仪'
      : SCIFI_RENDER_TECHS.find((t) => t.id === activeTech)?.summary ?? '';

  return (
    <section
      ref={sectionRef}
      data-testid="scifi-starship-minigame"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className={
        expandedCockpit
          ? 'fixed inset-0 z-[160] w-screen h-screen bg-[#030d19] text-cyan-50 p-3 flex flex-col justify-between gap-2 focus:outline-none'
          : `border p-3 flex flex-col justify-between gap-2 focus:outline-none ${
              isLight
                ? 'border-indigo-500/50 bg-white/95 text-slate-950 focus:border-indigo-700'
                : 'border-cyan-400/45 bg-[#030d19]/95 text-cyan-50 focus:border-cyan-300'
            }`
      }
    >
      {/* Top Bar: Game Title + Play/Pause/Hangar/Restart + Live Telemetry */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${
          isLight ? 'border-indigo-200' : 'border-cyan-500/25'
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Crosshair className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-indigo-700' : 'text-cyan-300'}`} />
          <h3 className="font-mono-tabular text-xs font-bold tracking-wide truncate">
            星域巡航：五重视觉融合低开销战机
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 font-mono-tabular text-[10px]">
          <span className={isLight ? 'text-slate-700 font-semibold' : 'text-cyan-200'}>
            SEC {String(hudStats.sector).padStart(2, '0')} · W{hudStats.wave} · 得分 {hudStats.score} · 矿晶 {career.credits}
          </span>
          <button
            type="button"
            data-testid="scifi-game-play-btn"
            onClick={togglePause}
            className={`h-6 px-2 border font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              phase === 'playing' && !hangarOpen
                ? isLight
                  ? 'border-amber-600 bg-amber-100 text-amber-950'
                  : 'border-amber-300 bg-amber-500/25 text-amber-100'
                : isLight
                  ? 'border-sky-700 bg-sky-600 text-white'
                  : 'border-cyan-300 bg-cyan-400 text-slate-950'
            }`}
          >
            {phase === 'playing' && !hangarOpen ? (
              <Pause className="w-3 h-3" />
            ) : (
              <Play className="w-3 h-3 fill-current" />
            )}
            <span>{hangarOpen ? '返回出击' : phase === 'playing' ? '暂停' : phase === 'paused' ? '继续' : '开始巡航'}</span>
          </button>
          <button
            type="button"
            data-testid="scifi-game-hangar-btn"
            onClick={toggleHangar}
            className={`h-6 px-2 border font-bold flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              hangarOpen
                ? isLight
                  ? 'border-indigo-700 bg-indigo-600 text-white'
                  : 'border-fuchsia-300 bg-fuchsia-500/30 text-white'
                : isLight
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-950 hover:bg-indigo-100'
                  : 'border-fuchsia-400/50 bg-[#170926] text-fuchsia-200 hover:border-fuchsia-300'
            }`}
          >
            <Wrench className="w-3 h-3" />
            <span>机库升级</span>
          </button>
          <button
            type="button"
            data-testid="scifi-game-restart-btn"
            onClick={restartGame}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              isLight
                ? 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'
                : 'border-cyan-500/35 bg-[#06182b] hover:border-cyan-300 text-cyan-200'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>重开</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateCareer((prev) => ({ ...prev, muted: !prev.muted }))}
            aria-label={career.muted ? '开启音效' : '静音'}
            className={`h-6 w-6 border flex items-center justify-center shrink-0 cursor-pointer ${
              isLight
                ? 'border-slate-300 bg-slate-50 text-slate-700'
                : 'border-cyan-500/35 bg-[#06182b] text-cyan-200'
            }`}
          >
            {career.muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          </button>
          <button
            type="button"
            onClick={toggleCockpitFullscreen}
            aria-label={expandedCockpit ? '退出全屏' : '完全全屏'}
            title={expandedCockpit ? '退出全屏 (Esc)' : '完全全屏'}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              isLight && !expandedCockpit
                ? 'border-slate-300 bg-slate-50 text-slate-700'
                : 'border-cyan-500/35 bg-[#06182b] text-cyan-200'
            }`}
          >
            {expandedCockpit ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{expandedCockpit ? '退出全屏' : '全屏'}</span>
          </button>
        </div>
      </div>

      {/* Render Pipeline Mode Tabs: 0 = Fused Campaign (Default) + 1..5 Layer Inspection */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-1">
        <button
          type="button"
          data-testid="scifi-tech-btn-fused"
          onClick={() => onSelectTech('fused')}
          className={`h-7 px-2 border font-mono-tabular text-[10px] flex items-center justify-center whitespace-nowrap truncate cursor-pointer transition-colors ${
            activeTech === 'fused'
              ? isLight
                ? 'border-emerald-700 bg-emerald-600 text-white font-bold'
                : 'border-emerald-300 bg-emerald-500/30 text-white font-bold'
              : isLight
                ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:border-emerald-600'
                : 'border-emerald-500/30 bg-[#051d17] text-emerald-200/80 hover:border-emerald-300/60'
          }`}
        >
          0.五相融合
        </button>
        {SCIFI_RENDER_TECHS.map((t, idx) => {
          const active = t.id === activeTech;
          return (
            <button
              key={t.id}
              type="button"
              data-testid={`scifi-tech-btn-${t.id}`}
              onClick={() => onSelectTech(t.id)}
              className={`h-7 px-2 border font-mono-tabular text-[10px] flex items-center justify-center whitespace-nowrap truncate cursor-pointer transition-colors ${
                active
                  ? isLight
                    ? 'border-sky-700 bg-sky-600 text-white font-bold'
                    : 'border-cyan-300 bg-cyan-500/30 text-white font-bold'
                  : isLight
                    ? 'border-sky-200 bg-sky-50/70 text-slate-700 hover:border-sky-500'
                    : 'border-cyan-500/25 bg-[#051424] text-cyan-200/80 hover:border-cyan-300/60'
              }`}
              title={`${t.label} · ${t.bestFor}`}
            >
              <span>{idx + 1}.{t.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main Viewport: Either Persistent Hangar Upgrade Deck OR Active Combat Canvas */}
      {hangarOpen ? (
        <div
          data-testid="scifi-hangar-panel"
          className={`border p-2.5 space-y-2 ${
            isLight ? 'border-indigo-300 bg-indigo-50/60' : 'border-fuchsia-400/35 bg-[#070b18]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[11px]">
            <div>
              <span className="font-bold">永久机库改装台</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>持有星晶矿 {career.credits}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>最高扇区 {career.highestSector}</span>
              <span className="mx-1.5 opacity-50">·</span>
              <span>击破旗舰 {career.bossesDefeated}</span>
            </div>
            {confirmResetArmed ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const fresh = getDefaultScifiCareerSave();
                    saveScifiCareerSave(fresh);
                    onUpdateCareer(() => fresh);
                    setConfirmResetArmed(false);
                  }}
                  className="h-6 px-2 border border-rose-500 bg-rose-600 text-white text-[10px] font-bold whitespace-nowrap cursor-pointer"
                >
                  确认清空存档
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetArmed(false)}
                  className="h-6 px-2 border border-slate-500 text-[10px] whitespace-nowrap cursor-pointer"
                >
                  取消
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmResetArmed(true)}
                className={`h-6 px-2 border text-[10px] whitespace-nowrap cursor-pointer ${
                  isLight
                    ? 'border-slate-300 text-slate-600 hover:text-rose-700'
                    : 'border-slate-700 text-slate-300 hover:border-rose-400'
                }`}
              >
                重置生涯
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {HANGAR_UPGRADES.map((up) => {
              const lv = career.upgrades[up.id] ?? 0;
              const isMax = lv >= up.maxLevel;
              const cost = getUpgradeCost(up.id, lv);
              const canAfford = !isMax && career.credits >= cost;
              return (
                <div
                  key={up.id}
                  className={`border p-2 flex items-center justify-between gap-2 ${
                    isLight ? 'border-indigo-200 bg-white' : 'border-cyan-500/25 bg-[#04101f]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-mono-tabular text-[11px] font-bold flex items-center gap-1.5">
                      <span>{up.label}</span>
                      <span className={isLight ? 'text-indigo-700' : 'text-cyan-300'}>
                        Lv {lv}/{up.maxLevel}
                      </span>
                    </div>
                    <p className={`text-[10px] truncate ${isLight ? 'text-slate-600' : 'text-cyan-200/70'}`}>
                      {up.shortDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    data-testid={`scifi-upgrade-${up.id}`}
                    onClick={() => handleBuyUpgrade(up.id)}
                    className={`h-7 px-2.5 border font-mono-tabular text-[10px] font-bold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      isMax
                        ? 'border-emerald-500/40 text-emerald-400'
                        : canAfford
                          ? isLight
                            ? 'border-indigo-700 bg-indigo-600 text-white'
                            : 'border-cyan-300 bg-cyan-400 text-slate-950'
                          : isLight
                            ? 'border-slate-300 bg-slate-100 text-slate-500'
                            : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    {isMax ? '已满级' : `升级 ${cost}矿`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className={`relative border border-cyan-500/35 bg-[#020813] overflow-hidden ${expandedCockpit ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
          <canvas
            ref={canvasRef}
            width={WORLD_W}
            height={WORLD_H}
            onPointerDown={(e) => {
              if (gameStateRef.current.phase !== 'playing') startOrResumeGame();
              updatePointerAim(e, true);
            }}
            onPointerMove={(e) => {
              if (e.buttons === 1) updatePointerAim(e, true);
            }}
            onPointerUp={(e) => updatePointerAim(e, false)}
            onPointerLeave={(e) => updatePointerAim(e, false)}
            className={`w-full block cursor-crosshair touch-none ${
              expandedCockpit ? 'flex-1 min-h-0' : 'h-[190px] sm:h-[214px]'
            }`}
          />

          {/* Compact Combat Status Bar */}
          <div className="px-2 py-1 border-t border-cyan-500/25 bg-[#030d19]/95 text-cyan-100 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="flex items-center gap-1 text-emerald-300 font-bold whitespace-nowrap">
                <Shield className="w-3 h-3" />
                护盾 {hudStats.shield}/{hudStats.maxShield}
              </span>
              <span className="text-amber-300 whitespace-nowrap">
                连击 {hudStats.combo}×
              </span>
              <span className="text-cyan-300 whitespace-nowrap">
                最高 {hudStats.highScore}
              </span>
              {activeTech === 'impostor_octree' && (
                <span className="text-violet-300 whitespace-nowrap">
                  八叉树可见 {hudStats.visibleImpostors}/{hudStats.totalImpostors} (剔除 {hudStats.culledImpostors})
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="text-cyan-200/75 whitespace-nowrap">~{hudStats.renderUs}µs</span>
              <button
                type="button"
                disabled={hudStats.overdrive < 100 || phase !== 'playing'}
                onClick={() => triggerOverdriveNova(gameStateRef.current)}
                className={`h-5 px-2 border font-bold whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                  hudStats.overdrive >= 100
                    ? 'border-amber-300 bg-amber-400 text-slate-950'
                    : 'border-cyan-500/35 bg-[#06182b] text-cyan-200'
                }`}
              >
                {hudStats.overdrive >= 100 ? 'E 释放超载脉冲' : `脉冲充能 ${hudStats.overdrive}%`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Touch / Click Flight Pads + Fused Technique Note */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className={`text-[11px] leading-snug flex-1 min-w-[200px] ${isLight ? 'text-slate-600' : 'text-cyan-200/75'}`}>
          <Cpu className="w-3 h-3 inline mr-1 -mt-0.5 text-cyan-400" />
          {activeTechSummary}
        </p>
        <div className="flex items-center gap-1 shrink-0 font-mono-tabular text-[10px]">
          {[
            { label: '左转', key: 'turnLeft' as const },
            { label: '推进', key: 'thrust' as const },
            { label: '右转', key: 'turnRight' as const },
            { label: '开火', key: 'fire' as const },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              onPointerDown={() => {
                if (gameStateRef.current.phase !== 'playing') startOrResumeGame();
                inputRef.current[btn.key] = true;
              }}
              onPointerUp={() => {
                inputRef.current[btn.key] = false;
              }}
              onPointerLeave={() => {
                inputRef.current[btn.key] = false;
              }}
              className={`h-6 px-2 border whitespace-nowrap shrink-0 cursor-pointer select-none ${
                btn.key === 'fire'
                  ? isLight
                    ? 'border-amber-600 bg-amber-100 text-amber-950 font-bold'
                    : 'border-amber-400/60 bg-amber-500/20 text-amber-200 font-bold'
                  : isLight
                    ? 'border-sky-300 bg-sky-50 text-sky-900'
                    : 'border-cyan-500/35 bg-[#06182b] text-cyan-100'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
};

/* ============================================================================
 * 4. 多游戏卡带总控舱 (MULTI-CARTRIDGE LOW-OVERHEAD ARCADE DECK)
 * ========================================================================== */
export interface ScifiArcadeDeckProps extends ScifiStarshipMiniGameProps {
  activeGame: ScifiArcadeGameId;
  onSelectGame: (game: ScifiArcadeGameId) => void;
  onLaunchGeodynamicPlanet?: (cfg: PlanetSeedConfig) => void;
}

const CARTRIDGE_SPECS: ReadonlyArray<{
  id: ScifiArcadeGameId;
  label: string;
  tag: string;
}> = [
  { id: 'fused_2d', label: '01. 五相融合战机', tag: '2D多管线融合 · 机库Boss' },
  { id: 'wgsl_wire3d', label: '02. WGSL 三维线框', tag: '跃迁 · 降落 · 3D战斗' },
  { id: 'orbital_grid', label: '03. 轨道防御矩阵', tag: '塔防电网 · 无尽波次' },
  { id: 'fractal_planet', label: '04. 无限分形行星', tag: '球面FBM光追 · 6DoF降落' },
];

export const ScifiArcadeDeck: React.FC<ScifiArcadeDeckProps> = ({
  activeGame,
  onSelectGame,
  onLaunchGeodynamicPlanet,
  ...rest
}) => {
  const isLight = rest.appearanceMode === 'light';

  return (
    <div data-testid="scifi-arcade-deck" className="flex flex-col gap-1.5">
      {/* Game Cartridge Switcher Bar */}
      <div
        className={`border px-2 py-1.5 flex flex-wrap items-center justify-between gap-1.5 ${
          isLight
            ? 'border-sky-400/60 bg-sky-50/90 text-slate-950'
            : 'border-cyan-400/45 bg-[#041222]/95 text-cyan-50'
        }`}
      >
        <span className={`font-mono-tabular text-[10px] font-bold shrink-0 ${isLight ? 'text-sky-800' : 'text-cyan-300'}`}>
          低开销游戏卡带
        </span>
        <div className="flex flex-wrap items-center gap-1 flex-1 justify-end">
          {CARTRIDGE_SPECS.map((cart) => {
            const selected = cart.id === activeGame;
            return (
              <button
                key={cart.id}
                type="button"
                data-testid={`scifi-cart-${cart.id}`}
                onClick={() => onSelectGame(cart.id)}
                title={cart.tag}
                className={`h-6 px-2.5 border font-mono-tabular text-[10px] whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                  selected
                    ? isLight
                      ? 'border-sky-700 bg-sky-600 text-white font-bold'
                      : 'border-cyan-300 bg-cyan-400 text-slate-950 font-bold'
                    : isLight
                      ? 'border-sky-300 bg-white text-slate-700 hover:border-sky-600'
                      : 'border-cyan-500/30 bg-[#06182c] text-cyan-200 hover:border-cyan-300'
                }`}
              >
                {cart.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Cartridge Viewport */}
      {activeGame === 'fused_2d' ? (
        <ScifiStarshipMiniGame {...rest} />
      ) : activeGame === 'wgsl_wire3d' ? (
        <section
          className={`border p-3 ${
            isLight
              ? 'border-indigo-500/50 bg-white/95 text-slate-950'
              : 'border-cyan-400/45 bg-[#030d19]/95 text-cyan-50'
          }`}
        >
          <ScifiWireframe3dGame
            appearanceMode={rest.appearanceMode}
            planetConfig={rest.planetConfig}
          />
        </section>
      ) : activeGame === 'orbital_grid' ? (
        <section
          className={`border p-3 ${
            isLight
              ? 'border-indigo-500/50 bg-white/95 text-slate-950'
              : 'border-cyan-400/45 bg-[#030d19]/95 text-cyan-50'
          }`}
        >
          <ScifiOrbitalDefenseGame
            appearanceMode={rest.appearanceMode}
            planetConfig={rest.planetConfig}
          />
        </section>
      ) : (
        <section
          className={`border p-2.5 ${
            isLight
              ? 'border-sky-400/50 bg-white/95 text-slate-950'
              : 'border-cyan-400/40 bg-[#030d19]/95 text-cyan-50'
          }`}
        >
          <ScifiFractalPlanetViewer
            appearanceMode={rest.appearanceMode}
            planetConfig={rest.planetConfig}
            onLaunchGeodynamicPlanet={onLaunchGeodynamicPlanet}
          />
        </section>
      )}
    </div>
  );
};

