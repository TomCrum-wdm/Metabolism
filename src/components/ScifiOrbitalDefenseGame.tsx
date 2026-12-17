import React, { useEffect, useRef, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, RotateCcw, Shield } from 'lucide-react';
import type { TitleAppearanceMode } from '../engine/seedTiles';
import type { PlanetSeedConfig } from '../engine/voxelPlanet';
import {
  createInitialOrbitalDefenseState,
  interactOrbitalGridCell,
  loadOrbitalGridSave,
  ORBITAL_UNIT_SPECS,
  OrbitalDefenseState,
  OrbitalGridSave,
  saveOrbitalGridSave,
  stepOrbitalDefense,
} from '../engine/scifiOrbitalDefense';

interface ScifiOrbitalDefenseGameProps {
  appearanceMode: TitleAppearanceMode;
  planetConfig: PlanetSeedConfig;
}

const GRID_W = 480;
const GRID_H = 228;

export const ScifiOrbitalDefenseGame: React.FC<ScifiOrbitalDefenseGameProps> = ({
  appearanceMode,
  planetConfig,
}) => {
  const isLight = appearanceMode === 'light';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const isFsRef = useRef(isFullscreen);
  isFsRef.current = isFullscreen;

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && isFsRef.current) {
        setIsFullscreen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFsRef.current) {
        setIsFullscreen(false);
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

  const toggleGridFullscreen = () => {
    const next = !isFsRef.current;
    setIsFullscreen(next);
    if (next) {
      if (rootRef.current?.requestFullscreen && !document.fullscreenElement) {
        rootRef.current.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const [save, setSave] = useState<OrbitalGridSave>(() => loadOrbitalGridSave());
  const saveRef = useRef(save);
  saveRef.current = save;

  const stateRef = useRef<OrbitalDefenseState>(
    createInitialOrbitalDefenseState(planetConfig.seed),
  );
  const [tool, setTool] = useState<OrbitalDefenseState['selectedTool']>('laser');
  const [hud, setHud] = useState({
    phase: stateRef.current.phase,
    wave: 1,
    score: 0,
    energy: 120,
    coreHp: 100,
    maxCoreHp: 100,
  });

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let syncAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const st = stateRef.current;
      stepOrbitalDefense(st, dt);

      if (
        st.killsRun > 0 ||
        st.wave > saveRef.current.bestWave ||
        st.score > saveRef.current.highScore
      ) {
        const dk = st.killsRun;
        st.killsRun = 0;
        setSave((prev) => {
          const next: OrbitalGridSave = {
            bestWave: Math.max(prev.bestWave, st.wave),
            totalKills: prev.totalKills + dk,
            highScore: Math.max(prev.highScore, st.score),
          };
          saveOrbitalGridSave(next);
          return next;
        });
      }

      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#030916';
          ctx.fillRect(0, 0, GRID_W, GRID_H);

          const padLeft = 22;
          const padTop = 12;
          const cellW = (GRID_W - padLeft - 10) / st.cols;
          const cellH = (GRID_H - padTop - 12) / st.rows;

          // Planet Core shield arc on left edge
          ctx.fillStyle = 'rgba(14, 165, 233, 0.22)';
          ctx.fillRect(0, padTop, padLeft - 2, GRID_H - padTop - 12);
          ctx.fillStyle = st.coreHp > 35 ? '#38bdf8' : '#f43f5e';
          ctx.fillRect(padLeft - 5, padTop, 3, (GRID_H - padTop - 12) * (st.coreHp / st.maxCoreHp));

          // Grid cells
          ctx.lineWidth = 1;
          for (let r = 0; r < st.rows; r++) {
            for (let c = 0; c < st.cols; c++) {
              const x = padLeft + c * cellW;
              const y = padTop + r * cellH;
              ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
              ctx.strokeRect(x + 1, y + 1, cellW - 2, cellH - 2);
            }
          }

          // Placed Units
          for (const u of st.units) {
            const cx = padLeft + (u.col + 0.5) * cellW;
            const cy = padTop + (u.row + 0.5) * cellH;
            if (u.kind === 'solar') {
              ctx.fillStyle = '#eab308';
              ctx.beginPath();
              ctx.arc(cx, cy, 10, 0, Math.PI * 2);
              ctx.fill();
              ctx.strokeStyle = '#fef08a';
              ctx.strokeRect(cx - 12, cy - 12, 24, 24);
            } else if (u.kind === 'laser') {
              ctx.fillStyle = '#0284c7';
              ctx.fillRect(cx - 11, cy - 9, 22, 18);
              ctx.fillStyle = '#7dd3fc';
              ctx.fillRect(cx + 4, cy - 3, 12, 6);
            } else {
              ctx.fillStyle = '#10b981';
              ctx.fillRect(cx - 8, cy - 13, 16, 26);
              ctx.strokeStyle = '#6ee7b7';
              ctx.strokeRect(cx - 10, cy - 15, 20, 30);
            }
            // Level & HP indicator bar
            ctx.fillStyle = '#0f172a';
            ctx.fillRect(cx - 11, cy + 12, 22, 3);
            ctx.fillStyle = '#34d399';
            ctx.fillRect(cx - 11, cy + 12, 22 * Math.max(0, u.hp / u.maxHp), 3);
            ctx.fillStyle = '#f8fafc';
            ctx.font = 'bold 9px monospace';
            ctx.textAlign = 'center';
            ctx.fillText(`${u.level}`, cx, cy + 3);
          }

          // Shots
          for (const s of st.shots) {
            const sx = padLeft + s.x * cellW;
            const sy = padTop + (s.row + 0.5) * cellH;
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(sx - 6, sy - 2, 12, 4);
          }

          // Hostiles
          for (const h of st.hostiles) {
            const hx = padLeft + h.x * cellW;
            const hy = padTop + (h.row + 0.5) * cellH;
            const rad = h.kind === 'mothership' ? 14 : h.kind === 'cruiser' ? 10 : 7.5;
            ctx.fillStyle =
              h.hitFlash > 0
                ? '#ffffff'
                : h.kind === 'mothership'
                  ? '#be123c'
                  : h.kind === 'cruiser'
                    ? '#9333ea'
                    : '#f43f5e';
            ctx.beginPath();
            ctx.moveTo(hx - rad, hy);
            ctx.lineTo(hx + rad, hy - rad * 0.8);
            ctx.lineTo(hx + rad * 0.6, hy);
            ctx.lineTo(hx + rad, hy + rad * 0.8);
            ctx.closePath();
            ctx.fill();

            ctx.fillStyle = '#0f172a';
            ctx.fillRect(hx - 10, hy - rad - 5, 20, 3);
            ctx.fillStyle = '#fb7185';
            ctx.fillRect(hx - 10, hy - rad - 5, 20 * Math.max(0, h.hp / h.maxHp), 3);
          }

          if (st.phase === 'gameover') {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
            ctx.fillRect(0, 0, GRID_W, GRID_H);
            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 15px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('行星护盾核心突破 · 点击重开再战', GRID_W * 0.5, GRID_H * 0.45);
          }
        }
      }

      syncAccum += dt;
      if (syncAccum >= 0.14) {
        syncAccum = 0;
        setHud({
          phase: st.phase,
          wave: st.wave,
          score: st.score,
          energy: Math.floor(st.energy),
          coreHp: Math.round(st.coreHp),
          maxCoreHp: st.maxCoreHp,
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / Math.max(1, rect.width)) * GRID_W;
    const py = ((e.clientY - rect.top) / Math.max(1, rect.height)) * GRID_H;
    const st = stateRef.current;
    const padLeft = 22;
    const padTop = 12;
    const cellW = (GRID_W - padLeft - 10) / st.cols;
    const cellH = (GRID_H - padTop - 12) / st.rows;
    const col = Math.floor((px - padLeft) / cellW);
    const row = Math.floor((py - padTop) / cellH);
    interactOrbitalGridCell(st, col, row);
  };

  return (
    <div
      ref={rootRef}
      data-testid="scifi-orbital-defense-game"
      className={
        isFullscreen
          ? 'fixed inset-0 z-[160] w-screen h-screen bg-[#030916] text-cyan-50 p-3 flex flex-col gap-2'
          : 'space-y-2'
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-amber-300">波次 W{hud.wave}</span>
          <span className="opacity-50">·</span>
          <span className="text-cyan-300 font-bold">轨道能量 {hud.energy}</span>
          <span className="opacity-50">·</span>
          <span className="text-emerald-300 font-bold">核心 {hud.coreHp}/{hud.maxCoreHp}</span>
          <span className="opacity-50">·</span>
          <span>得分 {hud.score} · 最高波次 W{save.bestWave}</span>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              stateRef.current.phase = stateRef.current.phase === 'playing' ? 'paused' : 'playing';
              setHud((h) => ({ ...h, phase: stateRef.current.phase }));
            }}
            className="h-6 px-2 border border-cyan-400/50 bg-cyan-500/20 text-cyan-100 font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            {hud.phase === 'playing' ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            <span>{hud.phase === 'playing' ? '暂停' : '继续'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current = createInitialOrbitalDefenseState(planetConfig.seed);
              stateRef.current.selectedTool = tool;
            }}
            className="h-6 px-2 border border-cyan-500/35 bg-[#06182b] text-cyan-200 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>重开</span>
          </button>
          <button
            type="button"
            onClick={toggleGridFullscreen}
            className="h-6 px-2 border border-cyan-500/35 bg-[#06182b] text-cyan-200 flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{isFullscreen ? '退出全屏' : '全屏'}</span>
          </button>
        </div>
      </div>

      <div className={`border border-cyan-500/35 bg-[#030916] ${isFullscreen ? 'flex-1 min-h-0 flex' : ''}`}>
        <canvas
          ref={canvasRef}
          width={GRID_W}
          height={GRID_H}
          onClick={handleCanvasClick}
          className={`w-full block cursor-pointer ${isFullscreen ? 'h-full' : 'h-[196px] sm:h-[220px]'}`}
        />
      </div>

      {/* Placement Tool Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 font-mono-tabular text-[10px]">
          {ORBITAL_UNIT_SPECS.map((spec) => (
            <button
              key={spec.kind}
              type="button"
              onClick={() => {
                setTool(spec.kind);
                stateRef.current.selectedTool = spec.kind;
              }}
              className={`h-6 px-2 border whitespace-nowrap cursor-pointer ${
                tool === spec.kind
                  ? 'border-cyan-300 bg-cyan-500/30 text-white font-bold'
                  : isLight
                    ? 'border-slate-300 bg-slate-100 text-slate-800'
                    : 'border-cyan-500/25 bg-[#051424] text-cyan-200/80'
              }`}
              title={spec.desc}
            >
              {spec.label} ({spec.cost})
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setTool('sell');
              stateRef.current.selectedTool = 'sell';
            }}
            className={`h-6 px-2 border whitespace-nowrap cursor-pointer ${
              tool === 'sell'
                ? 'border-rose-400 bg-rose-500/30 text-white font-bold'
                : isLight
                  ? 'border-slate-300 bg-slate-100 text-slate-800'
                  : 'border-cyan-500/25 bg-[#051424] text-cyan-200/80'
            }`}
          >
            拆解回收
          </button>
        </div>
        <span className={`text-[10px] flex items-center gap-1 ${isLight ? 'text-slate-600' : 'text-cyan-200/70'}`}>
          <Shield className="w-3 h-3 text-emerald-400" />
          点击网格部署炮台/阵列，再次点击同型单位升至 Lv3
        </span>
      </div>
    </div>
  );
};
