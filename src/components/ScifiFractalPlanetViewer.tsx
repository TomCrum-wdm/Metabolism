import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Compass,
  Crosshair,
  Gauge,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  StepForward,
  Volume2,
  VolumeX,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { TitleAppearanceMode } from '../engine/seedTiles';
import type { PlanetSeedConfig } from '../engine/voxelPlanet';
import {
  applyCameraLookDelta6DoF,
  computeCascadeUniformParams,
  computeDynamicFovScale,
  computeDynamicScaleBar,
  computeFractalFlightTelemetry,
  computeOrbitalWorldPos,
  computePlanetLocalEnuBasis,
  computeShipSpeedNorm,
  computeWarpFieldStrength,
  createInitialFractalFlightState,
  DynamicScaleReadout,
  expandObserverStep,
  FRACTAL_PLANET_WGSL,
  FRACTAL_WARP_POST_WGSL,
  FractalCelestialBodyId,
  FractalFlightInput,
  FractalPlanet6DoFState,
  FractalShipTelemetry,
  getFractalCelestialBody,
  PLANET_PHYSICAL_RADIUS_M,
  projectVectorToLocalEnu,
  renderFractalPlanetSoftware,
  shrinkObserverStep,
  slewShipTowardCelestialBody,
  stepFractalFlight6DoF,
  triggerFractalLaser,
  triggerFractalWarpPulse,
  warpShipToCelestialBody,
} from '../engine/fractalPlanetRaymarch';
import {
  evaluateStellarAstrophysics,
  FRACTAL_BODY_ASTROPHYSICS,
  HZ_STATUS_META,
} from '../engine/stellarAstrophysics';
import {
  CockpitHudDensity,
  FractalStarshipCockpitHud,
} from './FractalStarshipCockpitHud';

interface ScifiFractalPlanetViewerProps {
  appearanceMode: TitleAppearanceMode;
  planetConfig: PlanetSeedConfig;
  onLaunchGeodynamicPlanet?: (cfg: PlanetSeedConfig) => void;
}

// Low-overhead buffer sizes for software CPU fallback
const SW_W = 128;
const SW_H = 68;
const SW_FS_W = 176;
const SW_FS_H = 99;

interface FractalGpuHandles {
  device: GPUDevice;
  context: GPUCanvasContext;
  scenePipeline: GPURenderPipeline;
  postPipeline: GPURenderPipeline;
  uniformBuffer: GPUBuffer;
  sceneBindGroup: GPUBindGroup;
  postSampler: GPUSampler;
  sceneTexture: GPUTexture;
  sceneTextureView: GPUTextureView;
  postBindGroup: GPUBindGroup;
  texW: number;
  texH: number;
}

export const ScifiFractalPlanetViewer: React.FC<ScifiFractalPlanetViewerProps> = ({
  appearanceMode,
  planetConfig,
  onLaunchGeodynamicPlanet,
}) => {
  const isLight = appearanceMode === 'light';

  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvas2dRef = useRef<HTMLCanvasElement | null>(null);
  const canvasGpuRef = useRef<HTMLCanvasElement | null>(null);
  const gpuHandlesRef = useRef<FractalGpuHandles | null>(null);
  const swCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const swImgRef = useRef<ImageData | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const stepHoldTimerRef = useRef<number | null>(null);
  const gpuBootGenRef = useRef<number>(0);

  // 10 * vec4<f32> = 40 floats = 160 bytes
  const uboScratchRef = useRef<Float32Array>(new Float32Array(40));

  const stateRef = useRef<FractalPlanet6DoFState>(createInitialFractalFlightState());
  const inputRef = useRef<FractalFlightInput>({
    yawLeft: false,
    yawRight: false,
    pitchUp: false,
    pitchDown: false,
    rollLeft: false,
    rollRight: false,
    throttleForward: false,
    throttleReverse: false,
    boost: false,
    fireLaser: false,
  });

  const dragLookRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const planetConfigRef = useRef(planetConfig);
  planetConfigRef.current = planetConfig;

  const [wgslStatus, setWgslStatus] = useState<'software' | 'active' | 'unsupported' | 'booting'>('booting');
  const wgslStatusRef = useRef(wgslStatus);
  wgslStatusRef.current = wgslStatus;

  const [isStepMode, setIsStepMode] = useState<boolean>(false);
  const isStepModeRef = useRef(isStepMode);
  isStepModeRef.current = isStepMode;

  const [stepCount, setStepCount] = useState<number>(0);
  const [muted, setMuted] = useState<boolean>(false);
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  // Default autoOrbit to false so the starship spawns completely stationary (zero speed)
  const [autoOrbit, setAutoOrbit] = useState<boolean>(false);
  const autoOrbitRef = useRef(autoOrbit);
  autoOrbitRef.current = autoOrbit;

  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const isFullscreenRef = useRef(isFullscreen);
  isFullscreenRef.current = isFullscreen;

  const [hudDensity, setHudDensity] = useState<CockpitHudDensity>('full');
  const [lockedBodyId, setLockedBodyId] = useState<FractalCelestialBodyId>('kronos');
  const lockedBodyIdRef = useRef(lockedBodyId);
  lockedBodyIdRef.current = lockedBodyId;

  const [scaleReadout, setScaleReadout] = useState<DynamicScaleReadout>(() =>
    computeDynamicScaleBar(stateRef.current.altitudeMeters),
  );
  const [telemetry, setTelemetry] = useState<FractalShipTelemetry>(() =>
    computeFractalFlightTelemetry(stateRef.current, inputRef.current, 'kronos'),
  );

  const playRetroProbeTick = useCallback(() => {
    if (mutedRef.current || typeof window === 'undefined') return;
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
      osc.type = 'square';
      osc.frequency.setValueAtTime(780, now);
      osc.frequency.exponentialRampToValueAtTime(320, now + 0.024);
      gain.gain.setValueAtTime(0.028, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.028);
    } catch {
      // Ignore audio sandbox errors
    }
  }, []);

  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && isFullscreenRef.current) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = () => {
    const next = !isFullscreenRef.current;
    setIsFullscreen(next);
    if (next) {
      containerRef.current?.focus();
      if (containerRef.current?.requestFullscreen && !document.fullscreenElement) {
        containerRef.current.requestFullscreen().catch(() => {});
      }
    } else if (document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  };

  const cycleHudDensity = useCallback(() => {
    setHudDensity((prev) => (prev === 'full' ? 'minimal' : prev === 'minimal' ? 'off' : 'full'));
  }, []);

  const destroyGpuHandles = useCallback(() => {
    if (gpuHandlesRef.current) {
      try {
        gpuHandlesRef.current.sceneTexture.destroy();
        gpuHandlesRef.current.uniformBuffer.destroy();
        gpuHandlesRef.current.device.destroy();
      } catch {
        // Ignore teardown errors
      }
      gpuHandlesRef.current = null;
    }
  }, []);

  const activateWgslGpu = async (forceStart = false) => {
    if (!forceStart && wgslStatusRef.current === 'active') {
      gpuBootGenRef.current += 1;
      destroyGpuHandles();
      setWgslStatus('software');
      return;
    }

    if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) {
      setWgslStatus('unsupported');
      return;
    }

    const myGen = ++gpuBootGenRef.current;

    try {
      setWgslStatus('booting');
      const adapter = await navigator.gpu.requestAdapter();
      if (myGen !== gpuBootGenRef.current) return;
      if (!adapter) {
        setWgslStatus('unsupported');
        return;
      }

      const device = await adapter.requestDevice();
      if (myGen !== gpuBootGenRef.current) {
        try {
          device.destroy();
        } catch {
          // Ignore teardown errors
        }
        return;
      }

      const canvas = canvasGpuRef.current;
      if (!canvas) {
        try {
          device.destroy();
        } catch {
          // Ignore teardown errors
        }
        setWgslStatus('unsupported');
        return;
      }

      const context = canvas.getContext('webgpu') as unknown as GPUCanvasContext | null;
      if (!context) {
        try {
          device.destroy();
        } catch {
          // Ignore teardown errors
        }
        setWgslStatus('unsupported');
        return;
      }

      const format = navigator.gpu.getPreferredCanvasFormat();
      context.configure({ device, format, alphaMode: 'opaque' });
      const sceneRtFormat: GPUTextureFormat = 'rgba8unorm';

      const sceneShaderModule = device.createShaderModule({ code: FRACTAL_PLANET_WGSL });
      const postShaderModule = device.createShaderModule({ code: FRACTAL_WARP_POST_WGSL });
      if (typeof sceneShaderModule.getCompilationInfo === 'function') {
        const [sceneCompInfo, postCompInfo] = await Promise.all([
          sceneShaderModule.getCompilationInfo(),
          typeof postShaderModule.getCompilationInfo === 'function'
            ? postShaderModule.getCompilationInfo()
            : Promise.resolve({ messages: [] }),
        ]);
        if (myGen !== gpuBootGenRef.current) {
          try {
            device.destroy();
          } catch {
            // Ignore teardown errors
          }
          return;
        }
        const hasCompileErr =
          sceneCompInfo.messages.some((m) => m.type === 'error') ||
          postCompInfo.messages.some((m) => m.type === 'error');
        if (hasCompileErr) {
          try {
            device.destroy();
          } catch {
            // Ignore teardown errors
          }
          setWgslStatus('software');
          return;
        }
      }

      device.pushErrorScope('validation');
      const scenePipeline =
        typeof device.createRenderPipelineAsync === 'function'
          ? await device.createRenderPipelineAsync({
              layout: 'auto',
              vertex: {
                module: sceneShaderModule,
                entryPoint: 'vsMain',
              },
              fragment: {
                module: sceneShaderModule,
                entryPoint: 'fsMain',
                targets: [{ format: sceneRtFormat }],
              },
              primitive: {
                topology: 'triangle-list',
              },
            })
          : device.createRenderPipeline({
              layout: 'auto',
              vertex: {
                module: sceneShaderModule,
                entryPoint: 'vsMain',
              },
              fragment: {
                module: sceneShaderModule,
                entryPoint: 'fsMain',
                targets: [{ format: sceneRtFormat }],
              },
              primitive: {
                topology: 'triangle-list',
              },
            });

      const postPipeline =
        typeof device.createRenderPipelineAsync === 'function'
          ? await device.createRenderPipelineAsync({
              layout: 'auto',
              vertex: {
                module: postShaderModule,
                entryPoint: 'vsMain',
              },
              fragment: {
                module: postShaderModule,
                entryPoint: 'fsPostMain',
                targets: [{ format }],
              },
              primitive: {
                topology: 'triangle-list',
              },
            })
          : device.createRenderPipeline({
              layout: 'auto',
              vertex: {
                module: postShaderModule,
                entryPoint: 'vsMain',
              },
              fragment: {
                module: postShaderModule,
                entryPoint: 'fsPostMain',
                targets: [{ format }],
              },
              primitive: {
                topology: 'triangle-list',
              },
            });

      const validationErr = await device.popErrorScope();
      if (myGen !== gpuBootGenRef.current || validationErr) {
        try {
          device.destroy();
        } catch {
          // Ignore teardown errors
        }
        if (myGen === gpuBootGenRef.current) {
          setWgslStatus('software');
        }
        return;
      }

      const gpuUsage = (
        globalThis as unknown as {
          GPUBufferUsage?: { UNIFORM: number; COPY_DST: number };
        }
      ).GPUBufferUsage ?? { UNIFORM: 0x0040, COPY_DST: 0x0008 };

      const gpuTexUsage = (
        globalThis as unknown as {
          GPUTextureUsage?: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number };
        }
      ).GPUTextureUsage ?? { TEXTURE_BINDING: 0x04, RENDER_ATTACHMENT: 0x10 };

      // 10 * vec4<f32> = 160 bytes
      const uniformBuffer = device.createBuffer({
        size: 160,
        usage: gpuUsage.UNIFORM | gpuUsage.COPY_DST,
      });

      const sceneBindGroup = device.createBindGroup({
        layout: scenePipeline.getBindGroupLayout(0),
        entries: [{ binding: 0, resource: { buffer: uniformBuffer } }],
      });

      const postSampler = device.createSampler({
        magFilter: 'linear',
        minFilter: 'linear',
        addressModeU: 'clamp-to-edge',
        addressModeV: 'clamp-to-edge',
      });

      const initW = Math.max(64, canvas.width || 640);
      const initH = Math.max(64, canvas.height || 304);
      const sceneTexture = device.createTexture({
        size: [initW, initH],
        format: sceneRtFormat,
        usage: gpuTexUsage.RENDER_ATTACHMENT | gpuTexUsage.TEXTURE_BINDING,
      });
      const sceneTextureView = sceneTexture.createView();
      const postBindGroup = device.createBindGroup({
        layout: postPipeline.getBindGroupLayout(0),
        entries: [
          { binding: 0, resource: { buffer: uniformBuffer } },
          { binding: 1, resource: sceneTextureView },
          { binding: 2, resource: postSampler },
        ],
      });

      destroyGpuHandles();
      gpuHandlesRef.current = {
        device,
        context,
        scenePipeline,
        postPipeline,
        uniformBuffer,
        sceneBindGroup,
        postSampler,
        sceneTexture,
        sceneTextureView,
        postBindGroup,
        texW: initW,
        texH: initH,
      };
      wgslStatusRef.current = 'active';
      setWgslStatus('active');

      if (device.lost) {
        void device.lost.then(() => {
          if (myGen === gpuBootGenRef.current && gpuHandlesRef.current?.device === device) {
            gpuHandlesRef.current = null;
            wgslStatusRef.current = 'software';
            setWgslStatus('software');
          }
        });
      }
    } catch {
      if (myGen === gpuBootGenRef.current) {
        setWgslStatus('software');
      }
    }
  };

  useEffect(() => {
    void activateWgslGpu(true);
    return () => {
      gpuBootGenRef.current += 1;
      destroyGpuHandles();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close().catch(() => {});
      }
      if (stepHoldTimerRef.current !== null) {
        window.clearInterval(stepHoldTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderFrameOnce = useCallback((scaleInfoOverride?: DynamicScaleReadout) => {
    const st = stateRef.current;
    const cfg = planetConfigRef.current;
    const fsActive = isFullscreenRef.current;
    const scaleInfo = scaleInfoOverride ?? computeDynamicScaleBar(st.altitudeMeters);

    const gpuCanvas = canvasGpuRef.current;
    const rectW = gpuCanvas?.clientWidth || (fsActive ? window.innerWidth || 1280 : 640);
    const rectH = gpuCanvas?.clientHeight || (fsActive ? window.innerHeight || 720 : 304);
    const targetGpuW = fsActive ? Math.min(1600, Math.max(720, Math.round(rectW))) : 640;
    const targetGpuH = fsActive
      ? Math.max(360, Math.min(900, Math.round(targetGpuW * (rectH / Math.max(1, rectW)))))
      : 304;

    if (wgslStatusRef.current === 'active' && gpuHandlesRef.current && gpuCanvas) {
      if (gpuCanvas.width !== targetGpuW || gpuCanvas.height !== targetGpuH) {
        gpuCanvas.width = targetGpuW;
        gpuCanvas.height = targetGpuH;
      }

      const gh = gpuHandlesRef.current;
      if (gh.texW !== targetGpuW || gh.texH !== targetGpuH) {
        const gpuTexUsage = (
          globalThis as unknown as {
            GPUTextureUsage?: { TEXTURE_BINDING: number; RENDER_ATTACHMENT: number };
          }
        ).GPUTextureUsage ?? { TEXTURE_BINDING: 0x04, RENDER_ATTACHMENT: 0x10 };
        try {
          gh.sceneTexture.destroy();
        } catch {
          // Ignore texture teardown errors
        }
        gh.sceneTexture = gh.device.createTexture({
          size: [targetGpuW, targetGpuH],
          format: 'rgba8unorm',
          usage: gpuTexUsage.RENDER_ATTACHMENT | gpuTexUsage.TEXTURE_BINDING,
        });
        gh.sceneTextureView = gh.sceneTexture.createView();
        gh.postBindGroup = gh.device.createBindGroup({
          layout: gh.postPipeline.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: gh.uniformBuffer } },
            { binding: 1, resource: gh.sceneTextureView },
            { binding: 2, resource: gh.postSampler },
          ],
        });
        gh.texW = targetGpuW;
        gh.texH = targetGpuH;
      }

      const ubo = uboScratchRef.current;
      const alt = st.altitudeMeters;
      const isOrbital = alt >= 18_000;
      const worldRo = computeOrbitalWorldPos(st);
      const focusedBody = getFractalCelestialBody(st.focusedBodyId ?? 'terra');

      const enu = computePlanetLocalEnuBasis(st.dir);
      const fwdUse = isOrbital ? st.forward : projectVectorToLocalEnu(st.forward, enu);
      const rightUse = isOrbital ? st.right : projectVectorToLocalEnu(st.right, enu);
      const upUse = isOrbital ? st.up : projectVectorToLocalEnu(st.up, enu);
      const sunUse = isOrbital ? st.sunDir : projectVectorToLocalEnu(st.sunDir, enu);
      const cascade = computeCascadeUniformParams(st);
      const fovScale = computeDynamicFovScale(st);
      const speedNorm = computeShipSpeedNorm(st.shipSpeedMps ?? 0);
      const warpIntensity = computeWarpFieldStrength(st);

      // 0: camPos
      ubo[0] = isOrbital ? worldRo[0] : st.dir[0];
      ubo[1] = isOrbital ? worldRo[1] : st.dir[1];
      ubo[2] = isOrbital ? worldRo[2] : st.dir[2];
      ubo[3] = alt;

      // 1: camFwd
      ubo[4] = fwdUse[0];
      ubo[5] = fwdUse[1];
      ubo[6] = fwdUse[2];
      ubo[7] = st.timeSec;

      // 2: camRight
      ubo[8] = rightUse[0] * fovScale;
      ubo[9] = rightUse[1] * fovScale;
      ubo[10] = rightUse[2] * fovScale;
      ubo[11] = targetGpuW / Math.max(1, targetGpuH);

      // 3: camUp
      ubo[12] = upUse[0] * fovScale;
      ubo[13] = upUse[1] * fovScale;
      ubo[14] = upUse[2] * fovScale;
      ubo[15] = scaleInfo.octaves;

      // 4: sunAndSeed
      ubo[16] = sunUse[0];
      ubo[17] = sunUse[1];
      ubo[18] = sunUse[2];
      ubo[19] = (cfg.seed ?? 101) % 1000;

      // 5: laserInfo
      ubo[20] = st.laserTimer;
      ubo[21] = Math.min(2.5, Math.max(0.4, (cfg.ridgeAmp ?? 1.2) * 0.45));
      ubo[22] = (cfg.waterFill ?? 0.55) - 0.8;
      ubo[23] = cascade.localScale;

      // 6: cascadeAnchor
      ubo[24] = cascade.relXHi;
      ubo[25] = cascade.relXLo;
      ubo[26] = cascade.relZHi;
      ubo[27] = cascade.relZLo;

      // 7: cascadeMeta
      ubo[28] = cascade.baseToLocal;
      ubo[29] = cascade.fracLog;
      ubo[30] = alt;
      ubo[31] = ((cfg.seed ?? 101) % 1000) * 0.17;

      // 8: cosmosMeta
      ubo[32] = st.dir[0];
      ubo[33] = st.dir[1];
      ubo[34] = st.dir[2];
      ubo[35] = focusedBody.shaderIndex;

      // 9: flightMeta
      ubo[36] = focusedBody.radius;
      ubo[37] = speedNorm;
      ubo[38] = fovScale;
      ubo[39] = warpIntensity;

      gh.device.queue.writeBuffer(gh.uniformBuffer, 0, ubo.buffer, 0, 160);

      const encoder = gh.device.createCommandEncoder();

      // Pass 1: Fractal cosmos, planets, star & lasers into offscreen texture
      const scenePass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: gh.sceneTextureView,
            clearValue: { r: 0.015, g: 0.022, b: 0.038, a: 1 },
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
      });
      scenePass.setPipeline(gh.scenePipeline);
      scenePass.setBindGroup(0, gh.sceneBindGroup);
      scenePass.draw(6);
      scenePass.end();

      // Pass 2: Gravitational lensing Einstein halo, FTL streaks & FOV distortion post-process
      const swapView = gh.context.getCurrentTexture().createView();
      const postPass = encoder.beginRenderPass({
        colorAttachments: [
          {
            view: swapView,
            clearValue: { r: 0.015, g: 0.022, b: 0.038, a: 1 },
            loadOp: 'clear',
            storeOp: 'store',
          },
        ],
      });
      postPass.setPipeline(gh.postPipeline);
      postPass.setBindGroup(0, gh.postBindGroup);
      postPass.draw(6);
      postPass.end();

      gh.device.queue.submit([encoder.finish()]);
    } else if (canvas2dRef.current) {
      if (
        canvas2dRef.current.width !== targetGpuW ||
        canvas2dRef.current.height !== targetGpuH
      ) {
        canvas2dRef.current.width = targetGpuW;
        canvas2dRef.current.height = targetGpuH;
      }
      const swW = fsActive ? SW_FS_W : SW_W;
      const swH = fsActive ? SW_FS_H : SW_H;
      if (!swCanvasRef.current) {
        swCanvasRef.current = document.createElement('canvas');
      }
      if (swCanvasRef.current.width !== swW || swCanvasRef.current.height !== swH) {
        swCanvasRef.current.width = swW;
        swCanvasRef.current.height = swH;
        swImgRef.current = null;
      }
      const displayCtx = canvas2dRef.current.getContext('2d');
      const offCtx = swCanvasRef.current.getContext('2d');
      if (displayCtx && offCtx) {
        if (!swImgRef.current) {
          swImgRef.current = offCtx.createImageData(swW, swH);
        }
        renderFractalPlanetSoftware(swImgRef.current, st, cfg);
        offCtx.putImageData(swImgRef.current, 0, 0);
        displayCtx.imageSmoothingEnabled = true;
        displayCtx.drawImage(
          swCanvasRef.current,
          0,
          0,
          canvas2dRef.current.width,
          canvas2dRef.current.height,
        );
      }
    }
  }, []);

  useEffect(() => {
    renderFrameOnce();
  }, [wgslStatus, renderFrameOnce]);

  const syncUiTelemetry = useCallback((customScale?: DynamicScaleReadout) => {
    const st = stateRef.current;
    setScaleReadout(customScale ?? computeDynamicScaleBar(st.altitudeMeters));
    setTelemetry(computeFractalFlightTelemetry(st, inputRef.current, lockedBodyIdRef.current));
  }, []);

  const advanceStep = useCallback((customDt = 0.05) => {
    const st = stateRef.current;
    stepFractalFlight6DoF(st, inputRef.current, customDt, false);
    setStepCount((c) => c + 1);
    const scaleInfo = computeDynamicScaleBar(st.altitudeMeters);
    syncUiTelemetry(scaleInfo);
    renderFrameOnce(scaleInfo);
    playRetroProbeTick();
  }, [playRetroProbeTick, renderFrameOnce, syncUiTelemetry]);

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let syncAccum = 0;
    let softwareThrottleAccum = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTs) / 1000));
      lastTs = now;

      if (isStepModeRef.current) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      const st = stateRef.current;
      stepFractalFlight6DoF(st, inputRef.current, dt, autoOrbitRef.current);

      const isSoftware = wgslStatusRef.current !== 'active';
      softwareThrottleAccum += dt;

      if (!isSoftware || softwareThrottleAccum >= 0.045) {
        softwareThrottleAccum = 0;
        renderFrameOnce();
      }

      syncAccum += dt;
      if (syncAccum >= 0.08) {
        syncAccum = 0;
        syncUiTelemetry();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [renderFrameOnce, syncUiTelemetry]);

  const handleSelectTarget = (id: FractalCelestialBodyId) => {
    setLockedBodyId(id);
    lockedBodyIdRef.current = id;
    syncUiTelemetry();
  };

  const handleSlewToTarget = (id: FractalCelestialBodyId) => {
    setAutoOrbit(false);
    slewShipTowardCelestialBody(stateRef.current, id, 1.0);
    syncUiTelemetry();
    renderFrameOnce();
  };

  const handleWarpToTarget = (id: FractalCelestialBodyId) => {
    setAutoOrbit(false);
    setLockedBodyId(id);
    lockedBodyIdRef.current = id;
    warpShipToCelestialBody(stateRef.current, id);
    const nextReadout = computeDynamicScaleBar(stateRef.current.altitudeMeters);
    syncUiTelemetry(nextReadout);
    renderFrameOnce(nextReadout);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const targetTag = (e.target as HTMLElement | null)?.tagName;
    if (targetTag === 'INPUT' || targetTag === 'TEXTAREA' || targetTag === 'SELECT') return;

    const code = e.code;
    if (code === 'Escape' && isFullscreenRef.current) {
      e.preventDefault();
      e.stopPropagation();
      toggleFullscreen();
      return;
    }
    if (code === 'KeyF') {
      e.preventDefault();
      e.stopPropagation();
      toggleFullscreen();
      return;
    }
    if (code === 'KeyH') {
      e.preventDefault();
      e.stopPropagation();
      cycleHudDensity();
      return;
    }
    if (code === 'KeyM') {
      e.preventDefault();
      e.stopPropagation();
      setIsStepMode((v) => !v);
      return;
    }

    if (isStepModeRef.current && (code === 'Space' || code === 'Enter' || code === 'KeyN' || code === 'KeyT')) {
      e.preventDefault();
      e.stopPropagation();
      advanceStep(0.05);
      return;
    }

    if (code === 'KeyV') {
      e.preventDefault();
      e.stopPropagation();
      setAutoOrbit(false);
      triggerFractalWarpPulse(stateRef.current);
      syncUiTelemetry();
      if (isStepModeRef.current) {
        advanceStep(0.05);
      } else {
        renderFrameOnce();
      }
      return;
    }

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
      code === 'KeyZ' ||
      code === 'Space' ||
      code === 'ShiftLeft' ||
      code === 'ShiftRight'
    ) {
      e.preventDefault();
      e.stopPropagation();
      setAutoOrbit(false);
      if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.yawLeft = true;
      if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.yawRight = true;
      if (code === 'KeyW') inputRef.current.pitchUp = true;
      if (code === 'KeyS') inputRef.current.pitchDown = true;
      if (code === 'KeyQ') inputRef.current.rollLeft = true;
      if (code === 'KeyE') inputRef.current.rollRight = true;
      if (code === 'ArrowUp') {
        inputRef.current.throttleForward = true;
      }
      if (code === 'ShiftLeft' || code === 'ShiftRight') {
        inputRef.current.throttleForward = true;
        inputRef.current.boost = true;
      }
      if (code === 'ArrowDown' || code === 'KeyZ') {
        inputRef.current.throttleReverse = true;
      }
      if (code === 'Space') {
        inputRef.current.fireLaser = true;
        triggerFractalLaser(stateRef.current);
      }

      if (isStepModeRef.current) {
        advanceStep(0.05);
      }
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const code = e.code;
    if (code === 'KeyA' || code === 'ArrowLeft') inputRef.current.yawLeft = false;
    if (code === 'KeyD' || code === 'ArrowRight') inputRef.current.yawRight = false;
    if (code === 'KeyW') inputRef.current.pitchUp = false;
    if (code === 'KeyS') inputRef.current.pitchDown = false;
    if (code === 'KeyQ') inputRef.current.rollLeft = false;
    if (code === 'KeyE') inputRef.current.rollRight = false;
    if (code === 'ArrowUp') {
      inputRef.current.throttleForward = false;
    }
    if (code === 'ShiftLeft' || code === 'ShiftRight') {
      inputRef.current.throttleForward = false;
      inputRef.current.boost = false;
    }
    if (code === 'ArrowDown' || code === 'KeyZ') inputRef.current.throttleReverse = false;
    if (code === 'Space') inputRef.current.fireLaser = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setAutoOrbit(false);
    if (e.deltaY < 0) {
      shrinkObserverStep(stateRef.current, 0.72);
    } else if (e.deltaY > 0) {
      expandObserverStep(stateRef.current, 1.38);
    }
    const nextReadout = computeDynamicScaleBar(stateRef.current.altitudeMeters);
    syncUiTelemetry(nextReadout);
    if (isStepModeRef.current) {
      advanceStep(0.02);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    containerRef.current?.focus();
    setAutoOrbit(false);
    dragLookRef.current = {
      active: true,
      lastX: e.clientX,
      lastY: e.clientY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragLookRef.current.active) return;
    const rect = containerRef.current?.getBoundingClientRect();
    const w = rect?.width || 480;
    const h = rect?.height || 228;
    const dx = (e.clientX - dragLookRef.current.lastX) / w;
    const dy = (e.clientY - dragLookRef.current.lastY) / h;
    dragLookRef.current.lastX = e.clientX;
    dragLookRef.current.lastY = e.clientY;
    applyCameraLookDelta6DoF(stateRef.current, dx, dy);
    syncUiTelemetry();
    if (isStepModeRef.current) {
      renderFrameOnce();
    }
  };

  const handlePointerUp = () => {
    dragLookRef.current.active = false;
  };

  const handleResetOrbit = () => {
    stateRef.current = createInitialFractalFlightState();
    setAutoOrbit(false);
    setLockedBodyId('kronos');
    lockedBodyIdRef.current = 'kronos';
    const nextReadout = computeDynamicScaleBar(stateRef.current.altitudeMeters);
    syncUiTelemetry(nextReadout);
    renderFrameOnce(nextReadout);
  };

  const startHoldStepping = () => {
    advanceStep(0.04);
    if (stepHoldTimerRef.current !== null) window.clearInterval(stepHoldTimerRef.current);
    stepHoldTimerRef.current = window.setInterval(() => {
      advanceStep(0.04);
    }, 110);
  };

  const stopHoldStepping = () => {
    if (stepHoldTimerRef.current !== null) {
      window.clearInterval(stepHoldTimerRef.current);
      stepHoldTimerRef.current = null;
    }
  };

  const hudDensityLabel =
    hudDensity === 'full' ? '全仪' : hudDensity === 'minimal' ? '简仪' : '隐蔽';

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      data-testid="scifi-fractal-planet-viewer"
      onKeyDown={handleKeyDown}
      onKeyUp={handleKeyUp}
      className={
        isFullscreen
          ? 'fixed inset-0 z-[160] w-screen h-screen bg-[#02050c] flex flex-col focus:outline-none'
          : 'flex flex-col gap-1.5 focus:outline-none'
      }
    >
      {/* Fractal Raymarch Viewport */}
      <div
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative overflow-hidden cursor-grab active:cursor-grabbing select-none touch-none ${
          isFullscreen
            ? 'flex-1 min-h-0 w-full h-full bg-[#02050c]'
            : `border ${isLight ? 'border-slate-300 bg-[#050810]' : 'border-cyan-500/35 bg-[#03060c]'}`
        }`}
      >
        <canvas
          ref={canvas2dRef}
          width={640}
          height={304}
          className={`w-full ${isFullscreen ? 'h-full' : 'h-[212px] sm:h-[236px]'} ${
            wgslStatus === 'active' ? 'hidden' : 'block'
          }`}
        />
        <canvas
          ref={canvasGpuRef}
          width={640}
          height={304}
          className={`w-full ${isFullscreen ? 'h-full' : 'h-[212px] sm:h-[236px]'} ${
            wgslStatus === 'active' ? 'block' : 'hidden'
          }`}
        />

        {/* Collimated Starship Glass-Cockpit PFD & MFD Overlay */}
        <FractalStarshipCockpitHud
          telemetry={telemetry}
          scaleReadout={scaleReadout}
          hudDensity={hudDensity}
          isFullscreen={isFullscreen}
          onSelectTarget={handleSelectTarget}
          onSlewToTarget={handleSlewToTarget}
          onWarpToTarget={handleWarpToTarget}
        />

        {/* Top-left crisp aerospace status & fractal LOD readout */}
        <div className="pointer-events-none absolute top-2 left-2.5 text-[10px] font-mono-tabular text-slate-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] flex items-center gap-2">
          <span>
            分形 {scaleReadout.octaves} 层 · {scaleReadout.formattedAltitude} · {scaleReadout.tierLabel}
          </span>
          {isStepMode && (
            <span className="text-amber-300 font-bold bg-amber-950/85 px-1.5 border border-amber-500/60">
              单步 #{stepCount}
            </span>
          )}
        </div>

        {/* Dynamic caliper scale bar positioned cleanly away from HUD bezels */}
        <div
          data-testid="fractal-scale-bar"
          className={`pointer-events-none absolute left-2.5 flex flex-col gap-0.5 text-[9.5px] font-mono-tabular text-slate-200/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] ${
            isFullscreen && hudDensity === 'full'
              ? 'top-7'
              : !isFullscreen && hudDensity === 'full'
                ? 'bottom-8'
                : 'bottom-2.5'
          }`}
        >
          <span>比例尺 {scaleReadout.scaleBarLabel}</span>
          <div
            className="h-1.5 border-l border-r border-b border-sky-200/85 transition-[width] duration-100"
            style={{ width: `${Math.max(46, Math.round(scaleReadout.scaleBarWidthPct * 1.25))}px` }}
          />
        </div>

        {/* Top-right compact Hardware / HUD / Step / Fullscreen bezel controls */}
        <div className="absolute top-2 right-2.5 flex items-center gap-1 font-mono-tabular text-[10px]">
          <button
            type="button"
            data-testid="fractal-hud-density-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={cycleHudDensity}
            title="切换飞船仪表盘显示模式 (H)"
            className="h-6 px-2 border border-slate-600/80 bg-[#06090f]/85 hover:border-sky-400 text-slate-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Gauge className="w-3 h-3 text-sky-300" />
            <span>仪表:{hudDensityLabel}</span>
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => void activateWgslGpu()}
            className={`h-6 px-2 border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              wgslStatus === 'active'
                ? 'border-emerald-400/75 bg-emerald-950/80 text-emerald-200'
                : wgslStatus === 'booting'
                  ? 'border-sky-400/75 bg-sky-950/80 text-sky-200'
                  : wgslStatus === 'unsupported'
                    ? 'border-amber-400/60 bg-slate-900/85 text-amber-200'
                    : 'border-slate-600 bg-[#06090f]/85 text-slate-200 hover:border-sky-300'
            }`}
          >
            {wgslStatus === 'active'
              ? 'WebGPU'
              : wgslStatus === 'booting'
                ? '启动GPU...'
                : wgslStatus === 'unsupported'
                  ? '软光追'
                  : '启用GPU'}
          </button>

          <button
            type="button"
            data-testid="fractal-step-mode-toggle"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => {
              const next = !isStepMode;
              setIsStepMode(next);
              if (next) {
                setAutoOrbit(false);
                renderFrameOnce();
              }
            }}
            title="切换复古单步按键推进模式 (M)"
            className={`h-6 px-2 border whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
              isStepMode
                ? 'border-amber-400 bg-amber-500/25 text-amber-200 font-bold'
                : 'border-slate-600/80 bg-[#06090f]/85 text-slate-200 hover:border-sky-300'
            }`}
          >
            {isStepMode ? (
              <span className="flex items-center gap-1">
                <Pause className="w-3 h-3 text-amber-300" />
                单步
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Play className="w-3 h-3 text-emerald-400" />
                实时
              </span>
            )}
          </button>

          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => setMuted((v) => !v)}
            title={muted ? '开启声效' : '静音'}
            className="h-6 w-6 border border-slate-600/80 bg-[#06090f]/85 text-slate-200 flex items-center justify-center cursor-pointer"
          >
            {muted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
          </button>

          <button
            type="button"
            data-testid="fractal-fullscreen-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={toggleFullscreen}
            title={isFullscreen ? '退出全屏 (Esc / F)' : '完全全屏 (F)'}
            className="h-6 px-2 border border-slate-600/80 bg-[#06090f]/85 hover:border-sky-300 text-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{isFullscreen ? '退出全屏' : '完全全屏'}</span>
          </button>
        </div>
      </div>

      {/* Compact Action Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-1.5 font-mono-tabular text-[10px] ${
          isFullscreen
            ? 'px-3 py-1.5 border-t border-slate-800 bg-[#04070e] text-slate-200 shrink-0'
            : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-1">
          {isStepMode && (
            <>
              <button
                type="button"
                data-testid="fractal-step-once-btn"
                onClick={() => advanceStep(0.05)}
                className="h-6 px-2.5 border border-amber-400 bg-amber-400 text-slate-950 font-black flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <StepForward className="w-3.5 h-3.5" />
                <span>推进 +1 帧 (空格)</span>
              </button>
              <button
                type="button"
                onPointerDown={startHoldStepping}
                onPointerUp={stopHoldStepping}
                onPointerLeave={stopHoldStepping}
                className="h-6 px-2 border border-amber-500/60 bg-amber-950/60 text-amber-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer select-none"
              >
                <Zap className="w-3 h-3" />
                <span>按住连推</span>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={() => {
              setAutoOrbit(false);
              shrinkObserverStep(stateRef.current, 0.25);
              const nr = computeDynamicScaleBar(stateRef.current.altitudeMeters);
              syncUiTelemetry(nr);
              if (isStepModeRef.current) advanceStep(0.02);
            }}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              isLight && !isFullscreen
                ? 'border-sky-400 bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold'
                : 'border-slate-700 bg-[#08101c] hover:border-sky-400 text-slate-100'
            }`}
          >
            <ZoomIn className="w-3 h-3" />
            <span>无限缩小</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoOrbit(false);
              expandObserverStep(stateRef.current, 4.0);
              const nr = computeDynamicScaleBar(stateRef.current.altitudeMeters);
              syncUiTelemetry(nr);
              if (isStepModeRef.current) advanceStep(0.02);
            }}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              isLight && !isFullscreen
                ? 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-800'
                : 'border-slate-700 bg-[#08101c] hover:border-sky-400 text-slate-100'
            }`}
          >
            <ZoomOut className="w-3 h-3" />
            <span>拉远</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoOrbit(false);
              triggerFractalLaser(stateRef.current);
              syncUiTelemetry();
              if (isStepModeRef.current) advanceStep(0.04);
            }}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              isLight && !isFullscreen
                ? 'border-cyan-600 bg-cyan-50 hover:bg-cyan-100 text-cyan-950 font-semibold'
                : 'border-sky-500/60 bg-[#091c2e] hover:border-sky-300 text-sky-100'
            }`}
          >
            <Crosshair className="w-3 h-3" />
            <span>双翼激光</span>
          </button>
          <button
            type="button"
            data-testid="fractal-warp-pulse-btn"
            onClick={() => {
              setAutoOrbit(false);
              triggerFractalWarpPulse(stateRef.current);
              syncUiTelemetry();
              if (isStepModeRef.current) advanceStep(0.04);
              else renderFrameOnce();
            }}
            title="触发引力透镜光速跃迁脉冲 (V)"
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              telemetry.isWarping
                ? 'border-violet-400 bg-violet-950/80 text-violet-100 font-semibold'
                : isLight && !isFullscreen
                  ? 'border-indigo-500 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 font-semibold'
                  : 'border-indigo-500/60 bg-[#12102b] hover:border-indigo-300 text-indigo-100'
            }`}
          >
            <Zap className="w-3 h-3" />
            <span>引力跃迁</span>
          </button>
          <button
            type="button"
            onClick={() => setAutoOrbit((v) => !v)}
            title="切换自动环绕巡航（默认静止零航速）"
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              autoOrbit
                ? 'border-emerald-500/70 bg-emerald-950/60 text-emerald-200'
                : isLight && !isFullscreen
                  ? 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                  : 'border-slate-700 bg-[#08101c] hover:border-slate-500 text-slate-300'
            }`}
          >
            <Compass className="w-3 h-3" />
            <span>{autoOrbit ? '巡航中' : '悬停'}</span>
          </button>
          <button
            type="button"
            onClick={handleResetOrbit}
            className={`h-6 px-2 border flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer ${
              isLight && !isFullscreen
                ? 'border-slate-300 bg-white hover:bg-slate-100 text-slate-700'
                : 'border-slate-700 bg-[#050911] hover:border-slate-500 text-slate-300'
            }`}
          >
            <RotateCcw className="w-3 h-3" />
            <span>归位</span>
          </button>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {(() => {
            const bodyAstro = FRACTAL_BODY_ASTROPHYSICS[lockedBodyId];
            const snap = evaluateStellarAstrophysics(bodyAstro, 2.8, 1.0, 1.0);
            const hzBadge = HZ_STATUS_META[snap.hzStatus];
            return (
              <>
                <span
                  data-testid="fractal-body-astro-badge"
                  title={bodyAstro.desc}
                  className={`h-6 px-1.5 border flex items-center gap-1 text-[9.5px] whitespace-nowrap ${hzBadge.toneClass}`}
                >
                  <span>{hzBadge.glyph}</span>
                  <span>
                    {snap.orbitAu.toFixed(2)}AU · 潮汐{snap.tidalHeatTw.toFixed(0)}TW
                  </span>
                </span>
                {onLaunchGeodynamicPlanet && (
                  <button
                    type="button"
                    data-testid="fractal-launch-geodynamic-btn"
                    onClick={() => {
                      const targetBody = getFractalCelestialBody(lockedBodyId);
                      const bodySeed =
                        (planetConfig.seed ^
                          Math.imul(targetBody.shaderIndex + 1, 2654435761)) >>>
                        0 || 101;
                      onLaunchGeodynamicPlanet({
                        ...planetConfig,
                        seed: bodySeed,
                        generatorMode: planetConfig.generatorMode ?? 'geodynamic',
                        initialEpoch: bodyAstro.targetEpoch,
                        mantleConvection: Math.min(2.6, Math.max(0.4, 0.9 + snap.tidalHeatTw / 45)),
                        waterFill:
                          snap.hzStatus === 'too_hot_inner'
                            ? 0.2
                            : snap.hzStatus === 'cold_outer'
                              ? 1.25
                              : planetConfig.waterFill,
                        starMassSolar: bodyAstro.starMassSolar,
                        orbitAu: bodyAstro.orbitAu,
                        eccentricity: bodyAstro.eccentricity,
                        binaryEnabled: bodyAstro.binaryEnabled,
                        binaryMassRatio: bodyAstro.binaryMassRatio,
                        binarySepAu: bodyAstro.binarySepAu,
                        giantResonanceStrength: bodyAstro.giantResonanceStrength,
                      });
                    }}
                    title={`基于目标天体「${getFractalCelestialBody(lockedBodyId).name}」物理轨道生成真实体素星球`}
                    className="h-6 px-2 border border-emerald-400/75 bg-emerald-950/75 hover:bg-emerald-900/80 text-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    生成该天体
                  </button>
                )}
              </>
            );
          })()}
          {[
            { label: '俯冲推进', key: 'throttleForward' as const },
            { label: '拉升后退', key: 'throttleReverse' as const },
          ].map((btn) => (
            <button
              key={btn.key}
              type="button"
              onPointerDown={() => {
                setAutoOrbit(false);
                inputRef.current[btn.key] = true;
                if (isStepModeRef.current) advanceStep(0.04);
              }}
              onPointerUp={() => {
                inputRef.current[btn.key] = false;
              }}
              onPointerLeave={() => {
                inputRef.current[btn.key] = false;
              }}
              className={`h-6 px-2 border whitespace-nowrap shrink-0 cursor-pointer select-none ${
                isLight && !isFullscreen
                  ? 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
                  : 'border-slate-700 bg-[#08101c] hover:border-sky-400 text-slate-100'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
