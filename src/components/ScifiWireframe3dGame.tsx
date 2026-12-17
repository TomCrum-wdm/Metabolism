import React, { useEffect, useRef, useState } from 'react';
import {
  Compass,
  Cpu,
  Flame,
  Maximize2,
  Minimize2,
  Navigation,
  Rocket,
  RotateCcw,
  Wrench,
} from 'lucide-react';
import type { TitleAppearanceMode } from '../engine/seedTiles';
import type { PlanetSeedConfig } from '../engine/voxelPlanet';
import {
  buildWire3dFrameVertices,
  buyWire3dUpgrade,
  createInitialWire3dState,
  engageWire3dWarp,
  getWire3dUpgradeCost,
  liftoffWire3dFromPlanet,
  loadWire3dCareer,
  renderWire3dToCanvas2D,
  saveWire3dCareer,
  startWire3dLanding,
  stepWire3dSpaceGame,
  WIREFRAME_SPACE_WGSL,
  Wire3dCareerSave,
  Wire3dFlightMode,
  Wire3dInput,
  Wire3dSpaceState,
  Wire3dUpgradeId,
} from '../engine/scifiWireframe3d';

interface ScifiWireframe3dGameProps {
  appearanceMode: TitleAppearanceMode;
  planetConfig: PlanetSeedConfig;
}

const W3D_W = 480;
const W3D_H = 228;
const MAX_VERTS = 12000;

interface WgslGpuHandles {
  device: GPUDevice;
  context: GPUCanvasContext;
  pipeline: GPURenderPipeline;
  uniformBuffer: GPUBuffer;
  vertexBuffer: GPUBuffer;
  bindGroup: GPUBindGroup;
}

export const ScifiWireframe3dGame: React.FC<ScifiWireframe3dGameProps> = ({
  appearanceMode,
  planetConfig,
}) => {
  const isLight = appearanceMode === 'light';
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const canvasGpuRef = useRef<HTMLCanvasElement | null>(null);
  const gpuHandlesRef = useRef<WgslGpuHandles | null>(null);
  const vertexScratchRef = useRef<Float32Array>(new Float32Array(MAX_VERTS * 7));
  const uniformScratchRef = useRef<Float32Array>(new Float32Array(20));

  const [career, setCareer] = useState<Wire3dCareerSave>(() => loadWire3dCareer());
  const careerRef = useRef(career);
  careerRef.current = career;

  const updateCareer = (updater: (prev: Wire3dCareerSave) => Wire3dCareerSave) => {
    setCareer((prev) => {
      const next = updater(prev);
      saveWire3dCareer(next);
      return next;
    });
  };

  const stateRef = useRef<Wire3dSpaceState>(
    createInitialWire3dState(planetConfig.seed, career.upgrades),
  );
  const inputRef = useRef<Wire3dInput>({
    yawLeft: false,
    yawRight: false,
    pitchUp: false,
    pitchDown: false,
    thrustForward: false,
    brake: false,
    fire: false,
  });

  const [wgslStatus, setWgslStatus] = useState<'software' | 'active' | 'unsupported'>('software');
  const [showWgslCode, setShowWgslCode] = useState<boolean>(false);
  const [shopOpen, setShopOpen] = useState<boolean>(false);
  const [expanded, setExpanded] = useState<boolean>(false);
  const expandedRef = useRef(expanded);
  expandedRef.current = expanded;

  useEffect(() => {
    const onFs = () => {
      if (!document.fullscreenElement && expandedRef.current) {
        setExpanded(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && expandedRef.current) {
        setExpanded(false);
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

  const toggleWireFullscreen = () => {
    const next = !expandedRef.current;
    setExpanded(next);
    if (next) {
      if (rootRef.current?.requestFullscreen && !document.fullscreenElement) {
        rootRef.current.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };
  const [hud, setHud] = useState<{
    mode: Wire3dFlightMode;
    systemName: string;
    score: number;
    hull: number;
    maxHull: number;
    fuel: number;
    speed: number;
    altitude: number;
    vSpeed: number;
    enemiesLeft: number;
    vertexCount: number;
    statusMessage: string;
    selectedDestIdx: number;
    destinations: Wire3dSpaceState['destinations'];
  }>(() => ({
    mode: stateRef.current.mode,
    systemName: stateRef.current.systemName,
    score: 0,
    hull: stateRef.current.ship.hull,
    maxHull: stateRef.current.ship.maxHull,
    fuel: 100,
    speed: 14,
    altitude: 56,
    vSpeed: 0,
    enemiesLeft: stateRef.current.enemies.length,
    vertexCount: 0,
    statusMessage: stateRef.current.statusMessage,
    selectedDestIdx: 0,
    destinations: stateRef.current.destinations,
  }));

  const planetConfigRef = useRef(planetConfig);
  planetConfigRef.current = planetConfig;

  const wgslStatusRef = useRef(wgslStatus);
  wgslStatusRef.current = wgslStatus;

  const activateWgslGpu = async () => {
    if (wgslStatus === 'active') {
      // Switch back cleanly to software wireframe projection
      if (gpuHandlesRef.current) {
        try {
          gpuHandlesRef.current.vertexBuffer.destroy();
          gpuHandlesRef.current.uniformBuffer.destroy();
          gpuHandlesRef.current.device.destroy();
        } catch {
          // Ignore cleanup errors
        }
        gpuHandlesRef.current = null;
      }
      setWgslStatus('software');
      return;
    }

    if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
      setWgslStatus('unsupported');
      return;
    }
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) {
        setWgslStatus('unsupported');
        return;
      }
      const device = await adapter.requestDevice();
      const canvas = canvasGpuRef.current;
      if (!canvas) {
        setWgslStatus('unsupported');
        return;
      }
      const context = canvas.getContext('webgpu') as unknown as GPUCanvasContext | null;
      if (!context) {
        setWgslStatus('unsupported');
        return;
      }
      const format = navigator.gpu.getPreferredCanvasFormat();
      context.configure({ device, format, alphaMode: 'opaque' });

      const shaderModule = device.createShaderModule({ code: WIREFRAME_SPACE_WGSL });
      const pipeline = device.createRenderPipeline({
        layout: 'auto',
        vertex: {
          module: shaderModule,
          entryPoint: 'vsMain',
          buffers: [
            {
              arrayStride: 28, // 7 floats * 4 bytes
              attributes: [
                { shaderLocation: 0, offset: 0, format: 'float32x3' },
                { shaderLocation: 1, offset: 12, format: 'float32x4' },
              ],
            },
          ],
        },
        fragment: {
          module: shaderModule,
          entryPoint: 'fsMain',
          targets: [{ format }],
        },
        primitive: {
          topology: 'line-list',
        },
      });

      const gpuUsage = (
        globalThis as unknown as {
          GPUBufferUsage?: { UNIFORM: number; VERTEX: number; COPY_DST: number };
        }
      ).GPUBufferUsage ?? { UNIFORM: 0x0040, VERTEX: 0x0020, COPY_DST: 0x0008 };

      const uniformBuffer = device.createBuffer({
        size: 80, // mat4x4 (64) + vec4 (16)
        usage: gpuUsage.UNIFORM | gpuUsage.COPY_DST,
      });
      const vertexBuffer = device.createBuffer({
        size: MAX_VERTS * 28,
        usage: gpuUsage.VERTEX | gpuUsage.COPY_DST,
      });
      const bindGroup = device.createBindGroup({
        layout: pipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
      });

      gpuHandlesRef.current = {
        device,
        context,
        pipeline,
        uniformBuffer,
        vertexBuffer,
        bindGroup,
      };
      setWgslStatus('active');
    } catch {
      setWgslStatus('unsupported');
    }
  };

  useEffect(() => {
    if (typeof navigator !== 'undefined' && 'gpu' in navigator && navigator.gpu) {
      void activateWgslGpu();
    }
    return () => {
      if (gpuHandlesRef.current) {
        try {
          gpuHandlesRef.current.vertexBuffer.destroy();
          gpuHandlesRef.current.uniformBuffer.destroy();
          gpuHandlesRef.current.device.destroy();
        } catch {
          // Ignore cleanup errors
        }
        gpuHandlesRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let syncAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      const st = stateRef.current;
      const cfg = planetConfigRef.current;
      stepWire3dSpaceGame(st, inputRef.current, dt, cfg.seed, careerRef.current.upgrades);

      // Bank career rewards immediately
      if (
        st.unbankedCredits > 0 ||
        st.unbankedKills > 0 ||
        st.unbankedLandings > 0 ||
        st.unbankedSystems > 0 ||
        st.score > careerRef.current.bestScore
      ) {
        const dc = st.unbankedCredits;
        const dk = st.unbankedKills;
        const dl = st.unbankedLandings;
        const ds = st.unbankedSystems;
        st.unbankedCredits = 0;
        st.unbankedKills = 0;
        st.unbankedLandings = 0;
        st.unbankedSystems = 0;
        updateCareer((prev) => ({
          ...prev,
          credits: prev.credits + dc,
          enemiesDestroyed: prev.enemiesDestroyed + dk,
          successfulLandings: prev.successfulLandings + dl,
          systemsVisited: prev.systemsVisited + ds,
          bestScore: Math.max(prev.bestScore, st.score),
        }));
      }

      const frame = buildWire3dFrameVertices(st, cfg, W3D_W / W3D_H, vertexScratchRef.current);

      if (wgslStatusRef.current === 'active' && gpuHandlesRef.current) {
        const gh = gpuHandlesRef.current;
        const ubo = uniformScratchRef.current;
        ubo.set(frame.mvp, 0);
        ubo[16] = st.mode === 'warp' ? 1.0 : 0.0;
        ubo[17] = st.timeSec;
        ubo[18] = st.ship.hull < st.ship.maxHull * 0.35 ? 1.0 : 0.0;
        ubo[19] = W3D_W / W3D_H;

        gh.device.queue.writeBuffer(gh.uniformBuffer, 0, ubo.buffer, 0, 80);
        if (frame.vertexCount > 0) {
          gh.device.queue.writeBuffer(
            gh.vertexBuffer,
            0,
            frame.vertexData.buffer,
            0,
            frame.vertexCount * 28,
          );
        }

        const encoder = gh.device.createCommandEncoder();
        const view = gh.context.getCurrentTexture().createView();
        const pass = encoder.beginRenderPass({
          colorAttachments: [
            {
              view,
              clearValue: { r: 0.008, g: 0.025, b: 0.06, a: 1 },
              loadOp: 'clear',
              storeOp: 'store',
            },
          ],
        });
        pass.setPipeline(gh.pipeline);
        pass.setBindGroup(0, gh.bindGroup);
        pass.setVertexBuffer(0, gh.vertexBuffer);
        if (frame.vertexCount > 0) {
          pass.draw(frame.vertexCount);
        }
        pass.end();
        gh.device.queue.submit([encoder.finish()]);
      } else if (canvas2dRef.current) {
        const ctx = canvas2dRef.current.getContext('2d');
        if (ctx) {
          ctx.fillStyle = '#020712';
          ctx.fillRect(0, 0, W3D_W, W3D_H);
          renderWire3dToCanvas2D(ctx, W3D_W, W3D_H, frame);

          // Crisp vector HUD reticle overlay
          ctx.strokeStyle =
            st.mode === 'landing' ? 'rgba(52, 211, 153, 0.7)' : 'rgba(56, 189, 248, 0.55)';
          ctx.lineWidth = 1;
          const cx = W3D_W * 0.5;
          const cy = W3D_H * 0.5;
          ctx.beginPath();
          ctx.moveTo(cx - 14, cy);
          ctx.lineTo(cx - 5, cy);
          ctx.moveTo(cx + 5, cy);
          ctx.lineTo(cx + 14, cy);
          ctx.moveTo(cx, cy - 10);
          ctx.lineTo(cx, cy - 4);
          ctx.moveTo(cx, cy + 4);
          ctx.lineTo(cx, cy + 10);
          ctx.stroke();

          if (st.mode === 'gameover') {
            ctx.fillStyle = 'rgba(2, 6, 23, 0.78)';
            ctx.fillRect(0, 0, W3D_W, W3D_H);
            ctx.fillStyle = '#f43f5e';
            ctx.font = 'bold 15px monospace';
            ctx.textAlign = 'center';
            ctx.fillText('船体解体 · 点击重开重置航程', cx, cy - 6);
          }
        }
      }

      syncAccum += dt;
      if (syncAccum >= 0.14) {
        syncAccum = 0;
        setHud({
          mode: st.mode,
          systemName: st.systemName,
          score: st.score,
          hull: Math.round(st.ship.hull),
          maxHull: st.ship.maxHull,
          fuel: Math.round(st.ship.fuel),
          speed: Math.round(st.ship.speed),
          altitude: Math.round(st.lander.altitude),
          vSpeed: Number(st.lander.vy.toFixed(1)),
          enemiesLeft: st.enemies.length,
          vertexCount: frame.vertexCount,
          statusMessage: st.statusMessage,
          selectedDestIdx: st.selectedDestIdx,
          destinations: st.destinations,
        });
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const code = e.code;
    if (
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'KeyW' ||
      code === 'KeyA' ||
      code === 'KeyS' ||
      code === 'KeyD' ||
      code === 'KeyQ' ||
      code === 'KeyE' ||
      code === 'KeyL' ||
      code === 'KeyJ' ||
      code === 'Space'
    ) {
      e.preventDefault();
      e.stopPropagation();
      if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.yawLeft = true;
      if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.yawRight = true;
      if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.pitchUp = true;
      if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.pitchDown = true;
      if (code === 'KeyQ') inputRef.current.thrustForward = true;
      if (code === 'KeyE') inputRef.current.brake = true;
      if (code === 'Space') inputRef.current.fire = true;
      if (code === 'KeyL') {
        if (stateRef.current.mode === 'cruise') startWire3dLanding(stateRef.current);
        else liftoffWire3dFromPlanet(stateRef.current);
      }
      if (code === 'KeyJ') {
        engageWire3dWarp(stateRef.current);
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const code = e.code;
    if (code === 'ArrowLeft' || code === 'KeyA') inputRef.current.yawLeft = false;
    if (code === 'ArrowRight' || code === 'KeyD') inputRef.current.yawRight = false;
    if (code === 'ArrowUp' || code === 'KeyW') inputRef.current.pitchUp = false;
    if (code === 'ArrowDown' || code === 'KeyS') inputRef.current.pitchDown = false;
    if (code === 'KeyQ') inputRef.current.thrustForward = false;
    if (code === 'KeyE') inputRef.current.brake = false;
    if (code === 'Space') inputRef.current.fire = false;
  };

  const resetRun = () => {
    setShopOpen(false);
    stateRef.current = createInitialWire3dState(planetConfig.seed, career.upgrades);
  };

  const modeLabel: Record<Wire3dFlightMode, string> = {
    cruise: '深空三维巡航',
    warp: '星际曲速跃迁',
    landing: '行星垂直降落',
    landed: '地表停泊补给',
    gameover: '航程中断',
  };

  return (
    <div
      ref={rootRef}
      data-testid="scifi-wireframe-3d-game"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className={
        expanded
          ? 'fixed inset-0 z-[160] w-screen h-screen bg-[#020712] text-cyan-50 p-3 flex flex-col gap-2 focus:outline-none'
          : 'space-y-2 focus:outline-none'
      }
    >
      {/* Flight Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-bold text-cyan-300">{hud.systemName}</span>
          <span className="opacity-60">·</span>
          <span className="text-emerald-300 font-bold">{modeLabel[hud.mode]}</span>
          <span className="opacity-60">·</span>
          <span>装甲 {hud.hull}/{hud.maxHull}</span>
          <span className="opacity-60">·</span>
          <span>燃料 {hud.fuel}%</span>
          <span className="opacity-60">·</span>
          <span>晶矿 {career.credits}</span>
          <span className="opacity-60">·</span>
          <span>顶点 {hud.vertexCount}</span>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            data-testid="wire3d-wgsl-toggle-btn"
            onClick={activateWgslGpu}
            className={`h-6 px-2 border font-bold whitespace-nowrap cursor-pointer ${
              wgslStatus === 'active'
                ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                : wgslStatus === 'unsupported'
                  ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                  : 'border-cyan-400/60 bg-cyan-500/20 text-cyan-100 hover:border-cyan-300'
            }`}
          >
            {wgslStatus === 'active'
              ? 'WGSL 硬件管线运行中'
              : wgslStatus === 'unsupported'
                ? '软件三维线框 (无GPU)'
                : '启动 WGSL 硬件管线'}
          </button>
          <button
            type="button"
            onClick={() => setShowWgslCode((v) => !v)}
            className={`h-6 px-2 border whitespace-nowrap cursor-pointer ${
              isLight ? 'border-slate-300 bg-slate-100 text-slate-800' : 'border-cyan-500/35 bg-[#06182b] text-cyan-200'
            }`}
          >
            {showWgslCode ? '隐藏WGSL' : 'WGSL源码'}
          </button>
          <button
            type="button"
            onClick={() => setShopOpen((v) => !v)}
            className={`h-6 px-2 border font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              shopOpen
                ? 'border-fuchsia-300 bg-fuchsia-500/30 text-white'
                : 'border-fuchsia-400/50 bg-[#170926] text-fuchsia-200'
            }`}
          >
            <Wrench className="w-3 h-3" />
            <span>舰体改装</span>
          </button>
          <button
            type="button"
            onClick={resetRun}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              isLight ? 'border-slate-300 bg-slate-100 text-slate-800' : 'border-cyan-500/35 bg-[#06182b] text-cyan-200'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>重置</span>
          </button>
          <button
            type="button"
            onClick={toggleWireFullscreen}
            aria-label={expanded ? '退出全屏' : '完全全屏'}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap cursor-pointer ${
              isLight && !expanded ? 'border-slate-300 bg-slate-100 text-slate-800' : 'border-cyan-500/35 bg-[#06182b] text-cyan-200'
            }`}
          >
            {expanded ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{expanded ? '退出全屏' : '全屏'}</span>
          </button>
        </div>
      </div>

      {/* Optional WGSL Shader Source Viewer */}
      {showWgslCode && (
        <pre className="p-2 border border-cyan-500/30 bg-[#01060e] text-cyan-200 font-mono-tabular text-[10px] overflow-x-auto max-h-28 leading-snug">
          {WIREFRAME_SPACE_WGSL.trim()}
        </pre>
      )}

      {/* Upgrades Drawer OR 3D Viewport */}
      {shopOpen ? (
        <div className={`border p-2.5 space-y-2 ${isLight ? 'border-indigo-300 bg-indigo-50/70' : 'border-cyan-500/35 bg-[#051120]'}`}>
          <div className="flex flex-wrap items-center justify-between font-mono-tabular text-[11px]">
            <span>三维探索舰永久改装 · 晶矿 {career.credits}</span>
            <span>访问星系 {career.systemsVisited} · 降落 {career.successfulLandings} 次 · 击落 {career.enemiesDestroyed}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {(
              [
                { id: 'laser' as Wire3dUpgradeId, name: '双联线框光炮', desc: '提升炮口数量与穿甲伤害' },
                { id: 'thruster' as Wire3dUpgradeId, name: '矢量反推引擎', desc: '加快深空航速与降落反推力' },
                { id: 'hull' as Wire3dUpgradeId, name: '钛晶装甲框架', desc: '提升船体上限与防撞缓冲' },
              ] as const
            ).map((item) => {
              const lv = career.upgrades[item.id] ?? 1;
              const isMax = lv >= 4;
              const cost = getWire3dUpgradeCost(item.id, lv);
              const canBuy = !isMax && career.credits >= cost;
              return (
                <div
                  key={item.id}
                  className={`border p-2 flex flex-col justify-between gap-1.5 ${
                    isLight ? 'border-indigo-200 bg-white' : 'border-cyan-500/25 bg-[#030b16]'
                  }`}
                >
                  <div>
                    <div className="font-mono-tabular text-[11px] font-bold">
                      {item.name} · Lv {lv}/4
                    </div>
                    <p className="text-[10px] opacity-75">{item.desc}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canBuy}
                    onClick={() => updateCareer((prev) => buyWire3dUpgrade(prev, item.id).next)}
                    className="h-6 px-2 border border-cyan-400/50 bg-cyan-500/20 text-cyan-100 font-mono-tabular text-[10px] font-bold disabled:opacity-45 cursor-pointer"
                  >
                    {isMax ? '已满级' : `升级 ${cost}矿`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className={`relative border border-cyan-500/35 bg-[#020712] overflow-hidden ${expanded ? 'flex-1 min-h-0 flex flex-col' : ''}`}>
          <canvas
            ref={canvas2dRef}
            width={W3D_W}
            height={W3D_H}
            className={`w-full ${wgslStatus === 'active' ? 'hidden' : 'block'} ${
              expanded ? 'flex-1 min-h-0' : 'h-[190px] sm:h-[214px]'
            }`}
          />
          <canvas
            ref={canvasGpuRef}
            width={W3D_W}
            height={W3D_H}
            className={`w-full ${wgslStatus === 'active' ? 'block' : 'hidden'} ${
              expanded ? 'flex-1 min-h-0' : 'h-[190px] sm:h-[214px]'
            }`}
          />
          {/* Telemetry overlay bar inside viewport */}
          <div className="px-2 py-1 border-t border-cyan-500/25 bg-[#030d19]/95 text-cyan-100 flex flex-wrap items-center justify-between gap-2 font-mono-tabular text-[10px]">
            <span className="truncate text-amber-200">{hud.statusMessage}</span>
            {hud.mode === 'landing' || hud.mode === 'landed' ? (
              <span className="text-emerald-300 shrink-0">
                高度 {hud.altitude}m · 垂速 {hud.vSpeed} m/s (安全 &le; 9.2)
              </span>
            ) : (
              <span className="text-cyan-300 shrink-0">
                航速 {hud.speed} · 敌机 {hud.enemiesLeft} 架 · 得分 {hud.score}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Interstellar Travel + Planetary Landing + Cockpit Touch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 font-mono-tabular text-[10px]">
          {hud.destinations.map((d, idx) => (
            <button
              key={d.index}
              type="button"
              onClick={() => {
                stateRef.current.selectedDestIdx = idx;
                setHud((h) => ({ ...h, selectedDestIdx: idx }));
              }}
              className={`h-6 px-2 border whitespace-nowrap cursor-pointer ${
                hud.selectedDestIdx === idx
                  ? 'border-violet-300 bg-violet-500/30 text-white font-bold'
                  : isLight
                    ? 'border-slate-300 bg-slate-50 text-slate-700'
                    : 'border-cyan-500/25 bg-[#051424] text-cyan-200/80'
              }`}
              title={`危险等级 ${d.dangerTier} · 矿产 ${d.richness}×`}
            >
              星系{d.index} ({d.distanceLy}ly)
            </button>
          ))}
          <button
            type="button"
            data-testid="wire3d-warp-btn"
            onClick={() => engageWire3dWarp(stateRef.current)}
            className="h-6 px-2 border border-violet-300 bg-violet-500/25 hover:bg-violet-500/40 text-violet-100 font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <Navigation className="w-3 h-3" />
            <span>曲速跃迁(J)</span>
          </button>
          <button
            type="button"
            data-testid="wire3d-land-btn"
            onClick={() => {
              if (stateRef.current.mode === 'cruise') startWire3dLanding(stateRef.current);
              else liftoffWire3dFromPlanet(stateRef.current);
            }}
            className="h-6 px-2 border border-emerald-400 bg-emerald-500/25 hover:bg-emerald-500/40 text-emerald-100 font-bold flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            {hud.mode === 'landing' || hud.mode === 'landed' ? (
              <>
                <Rocket className="w-3 h-3" />
                <span>升空入轨(L)</span>
              </>
            ) : (
              <>
                <Compass className="w-3 h-3" />
                <span>切入降落(L)</span>
              </>
            )}
          </button>
        </div>

        {/* Touch/Mouse Cockpit Controls */}
        <div className="flex flex-wrap items-center gap-1 font-mono-tabular text-[10px]">
          {[
            { label: '左偏航', key: 'yawLeft' as const },
            { label: '右偏航', key: 'yawRight' as const },
            { label: '抬头', key: 'pitchUp' as const },
            { label: '俯冲', key: 'pitchDown' as const },
            { label: hud.mode === 'landing' ? '反推' : '加速', key: 'thrustForward' as const },
            { label: '开火', key: 'fire' as const },
          ].map((ctl) => (
            <button
              key={ctl.key}
              type="button"
              onPointerDown={() => {
                inputRef.current[ctl.key] = true;
              }}
              onPointerUp={() => {
                inputRef.current[ctl.key] = false;
              }}
              onPointerLeave={() => {
                inputRef.current[ctl.key] = false;
              }}
              className={`h-6 px-2 border whitespace-nowrap select-none cursor-pointer ${
                ctl.key === 'fire'
                  ? 'border-amber-400/60 bg-amber-500/20 text-amber-200 font-bold'
                  : ctl.key === 'thrustForward'
                    ? 'border-emerald-400/50 bg-emerald-500/20 text-emerald-200 font-bold'
                    : isLight
                      ? 'border-slate-300 bg-slate-100 text-slate-800'
                      : 'border-cyan-500/35 bg-[#06182b] text-cyan-100'
              }`}
            >
              {ctl.key === 'thrustForward' && <Flame className="w-3 h-3 inline mr-0.5 -mt-0.5" />}
              {ctl.label}
            </button>
          ))}
        </div>
      </div>

      <p className={`text-[10px] leading-snug ${isLight ? 'text-slate-600' : 'text-cyan-200/70'}`}>
        <Cpu className="w-3 h-3 inline mr-1 -mt-0.5 text-cyan-400" />
        极简三维线框太空游戏：支持真 WGSL line-list 着色器硬件渲染与 2D 投影自动兼容。WASD/方向键控制姿态，Q/E 加减速，Space 三维射击，L 切入行星网格降落，J 星际跃迁。
      </p>
    </div>
  );
};
