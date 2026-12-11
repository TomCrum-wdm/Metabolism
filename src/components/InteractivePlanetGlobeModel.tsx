import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Compass, RotateCcw, Sliders, Sparkles } from 'lucide-react';
import { computeTilePlanetPreview, PlanetSeedConfig } from '../engine/voxelPlanet';

export interface InteractivePlanetGlobeModelProps {
  config: PlanetSeedConfig;
  size?: number; // Canvas display size (default 220px or responsive)
  interactive?: boolean;
  onUpdateConfig?: (newCfg: Partial<PlanetSeedConfig>) => void;
  className?: string;
  showLiveSliders?: boolean;
}

// PRNG for deterministic surface noise on preview globe
function mulberry32(a: number): () => number {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const InteractivePlanetGlobeModel: React.FC<InteractivePlanetGlobeModelProps> = ({
  config,
  size = 220,
  interactive = true,
  onUpdateConfig,
  className = '',
  showLiveSliders = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Rotation angles for 3D globe inspection & zoom scale
  const [rotationY, setRotationY] = useState<number>(0.3);
  const [rotationX, setRotationX] = useState<number>(0.2);
  const [zoomScale, setZoomScale] = useState<number>(1.25);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; rotY: number; rotX: number } | null>(null);

  // Auto spin toggle
  const [isAutoSpin, setIsAutoSpin] = useState<boolean>(true);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.15 : -0.15;
    setZoomScale((prev) => Math.max(0.6, Math.min(2.8, prev + delta)));
  };

  // Computed preview colors & features
  const preview = useMemo(() => computeTilePlanetPreview(config), [config]);

  // Animation loop for auto-spin
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (isAutoSpin && !isDragging) {
        setRotationY((prev) => (prev + dt * 0.35) % (Math.PI * 2));
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isAutoSpin, isDragging]);

  // Render 3D simplified globe model onto Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = size;
    const height = size;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);

    const cx = width / 2;
    const cy = height / 2;
    const globeRadius = Math.min(width, height) * 0.42 * zoomScale;

    // 1. Clear background
    ctx.clearRect(0, 0, width, height);

    // 2. Atmospheric glow halo
    const atmoGrad = ctx.createRadialGradient(cx, cy, globeRadius * 0.9, cx, cy, globeRadius * 1.35);
    atmoGrad.addColorStop(0, preview.atmoColor);
    atmoGrad.addColorStop(0.5, preview.atmoColor);
    atmoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atmoGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius * 1.35, 0, Math.PI * 2);
    ctx.fill();

    // 3. Globe base sphere clipping path
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
    ctx.clip();

    // Deep ocean/land background fill
    ctx.fillStyle = preview.oceanColor;
    ctx.fillRect(0, 0, width, height);

    // 4. Procedural Voxelated / Topographic Surface Sampling
    // Voxel quantization resolution derived from config.voxelRadius (e.g. 18 to 200+)
    const voxelSteps = Math.min(96, Math.max(16, Math.round(config.voxelRadius * 1.2)));
    const rnd = mulberry32(config.seed);
    const noiseOffsets = Array.from({ length: 12 }, () => rnd() * 100);

    const roughness = config.ridgeAmp; // Terrain ruggedness
    const continentAmp = config.continentAmp;
    const waterLevel = config.waterFill;

    // Rasterize latitude/longitude grid cells on the 3D sphere with depth sorting (Painter's Algorithm)
    const latSteps = voxelSteps;
    const lonSteps = voxelSteps * 2;

    const cells: Array<{
      x3d: number;
      y3d: number;
      z3d: number;
      screenX: number;
      screenY: number;
      cellRadius: number;
      cellColor: string;
      isWater: boolean;
    }> = [];

    const cosRotX = Math.cos(rotationX);
    const sinRotX = Math.sin(rotationX);

    for (let latIdx = 0; latIdx < latSteps; latIdx++) {
      const phi1 = (latIdx / latSteps) * Math.PI - Math.PI / 2;
      const cosPhi = Math.cos(phi1);
      const sinPhi = Math.sin(phi1);

      for (let lonIdx = 0; lonIdx < lonSteps; lonIdx++) {
        const theta1 = (lonIdx / lonSteps) * Math.PI * 2;
        const thetaMid = theta1 + Math.PI / lonSteps;

        // Base 3D coordinates on sphere
        const cosY = Math.cos(thetaMid + rotationY);
        const sinY = Math.sin(thetaMid + rotationY);

        const x0 = cosPhi * cosY;
        const y0 = sinPhi;
        const z0 = cosPhi * sinY;

        // Apply rotation around X axis (rotationX) and Y axis (rotationY)
        const y3d = y0 * cosRotX - z0 * sinRotX;
        const z3d = y0 * sinRotX + z0 * cosRotX;
        const x3d = x0;

        // Backface culling: discard points facing away from camera (z3d < 0)
        if (z3d < 0.0) continue;

        // Simple procedural elevation noise
        const n1 = Math.sin(thetaMid * 3 + noiseOffsets[0]) * Math.cos(phi1 * 2 + noiseOffsets[1]);
        const n2 = Math.sin(thetaMid * 7 - noiseOffsets[2]) * Math.sin(phi1 * 5 + noiseOffsets[3]) * 0.4;
        const elevation = (n1 + n2) * (roughness * 0.35) + (continentAmp * 0.2);

        const voxelQuant = config.voxelRadius < 40 ? Math.round(elevation * 5) / 5 : elevation;
        const isWater = voxelQuant < (waterLevel * 0.35 - 0.1);
        const isIce = Math.abs(phi1) > 1.15;

        let cellColor = preview.landColor;
        if (isIce) {
          cellColor = '#f8fafc';
        } else if (isWater) {
          cellColor = preview.oceanColor;
        } else if (voxelQuant > 0.45 * roughness) {
          cellColor = preview.ridgeColor;
        }

        const screenX = cx + x3d * globeRadius;
        const screenY = cy - y3d * globeRadius;
        const cellRadius = Math.max(1.3, (globeRadius / latSteps) * 1.9);

        cells.push({
          x3d,
          y3d,
          z3d,
          screenX,
          screenY,
          cellRadius,
          cellColor,
          isWater,
        });
      }
    }

    // Sort cells by depth (z3d ascending: background rendered first, foreground rendered last)
    cells.sort((a, b) => a.z3d - b.z3d);

    for (const cell of cells) {
      ctx.fillStyle = cell.cellColor;
      ctx.globalAlpha = cell.isWater ? 0.88 : 1.0;

      if (config.voxelRadius <= 24) {
        ctx.fillRect(cell.screenX - cell.cellRadius, cell.screenY - cell.cellRadius, cell.cellRadius * 2, cell.cellRadius * 2);
      } else {
        ctx.beginPath();
        ctx.arc(cell.screenX, cell.screenY, cell.cellRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore(); // End clipping path

    // 5. Globe Terminator Shadow & Specular Highlight Overlay
    const termGrad = ctx.createLinearGradient(cx - globeRadius, cy - globeRadius, cx + globeRadius, cy + globeRadius);
    termGrad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
    termGrad.addColorStop(0.45, 'rgba(0, 0, 0, 0)');
    termGrad.addColorStop(0.85, 'rgba(2, 6, 23, 0.75)');
    termGrad.addColorStop(1, 'rgba(2, 6, 23, 0.92)');
    ctx.fillStyle = termGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
    ctx.fill();

    // Specular light sheen
    const specGrad = ctx.createRadialGradient(cx - globeRadius * 0.35, cy - globeRadius * 0.35, 2, cx - globeRadius * 0.35, cy - globeRadius * 0.35, globeRadius * 0.6);
    specGrad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
    specGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
    ctx.fill();

    // 6. Crisp Outer Rim Stroke
    ctx.strokeStyle = preview.atmoColor;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }, [config, size, rotationY, rotationX, preview]);

  // Mouse drag handling for 3D globe rotation
  const handleMouseDown = (e: React.MouseEvent) => {
    if (!interactive) return;
    setIsDragging(true);
    setIsAutoSpin(false);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      rotY: rotationY,
      rotX: rotationX,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current || !interactive) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setRotationY(dragStartRef.current.rotY + dx * 0.015);
    setRotationX(Math.max(-1.0, Math.min(1.0, dragStartRef.current.rotX - dy * 0.015)));
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col items-center gap-2 ${className}`}
    >
      {/* Interactive 3D Canvas Globe */}
      <div
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        className={`relative rounded-2xl p-2 flex items-center justify-center cursor-grab active:cursor-grabbing transition-shadow ${
          isDragging ? 'shadow-2xl ring-2 ring-cyan-400/50' : 'shadow-lg'
        }`}
        title="按住鼠标左键三维旋转，滚动鼠标滚轮可平滑缩放星球视角"
      >
        <canvas ref={canvasRef} style={{ width: size, height: size }} className="block" />

        {/* Viewport Controls & Zoom overlay buttons */}
        {interactive && (
          <div className="absolute right-3 bottom-3 flex items-center gap-1.5 z-10">
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.min(2.8, s + 0.25))}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm text-xs font-bold"
              title="放大星球视角"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.max(0.6, s - 0.25))}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm text-xs font-bold"
              title="缩小星球视角"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => {
                setRotationY(0.3);
                setRotationX(0.2);
                setZoomScale(1.25);
                setIsAutoSpin((v) => !v);
              }}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm"
              title={isAutoSpin ? '暂停自动旋转' : '开启自动旋转'}
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Real-time Parameter Interactive Sliders (if requested) */}
      {showLiveSliders && interactive && onUpdateConfig && (
        <div className="w-full max-w-[280px] rounded-xl border border-white/15 bg-[#070b18]/90 p-3 flex flex-col gap-2 text-xs text-slate-100 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between font-bold text-[11px] text-cyan-300 border-b border-white/10 pb-1.5">
            <span className="flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>实时生成参数交互</span>
            </span>
            <span className="font-mono-tabular">#{config.seed}</span>
          </div>

          {/* 1. Terrain Roughness (ridgeAmp) */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px]">
              <span>地形崎岖度 (Roughness)</span>
              <span className="font-mono-tabular font-bold text-amber-300">{config.ridgeAmp.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="0.5"
              max="5.0"
              step="0.1"
              value={config.ridgeAmp}
              onChange={(e) => onUpdateConfig({ ridgeAmp: parseFloat(e.target.value) })}
              className="w-full accent-amber-400 cursor-pointer h-1 bg-slate-700 rounded"
            />
          </div>

          {/* 2. Voxel Radius (voxelResolution) */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px]">
              <span>体素精度网格 (Voxel Resolution)</span>
              <span className="font-mono-tabular font-bold text-cyan-300">{Math.round(config.voxelRadius)}块</span>
            </div>
            <input
              type="range"
              min="12"
              max="120"
              step="2"
              value={config.voxelRadius}
              onChange={(e) => onUpdateConfig({ voxelRadius: parseInt(e.target.value, 10) })}
              className="w-full accent-cyan-400 cursor-pointer h-1 bg-slate-700 rounded"
            />
          </div>

          {/* 3. Water Fill (Ocean Level) */}
          <div className="space-y-1">
            <div className="flex justify-between text-[10.5px]">
              <span>水圈液位 (Water Fill)</span>
              <span className="font-mono-tabular font-bold text-blue-300">{Math.round(config.waterFill * 100)}%</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.5"
              step="0.05"
              value={config.waterFill}
              onChange={(e) => onUpdateConfig({ waterFill: parseFloat(e.target.value) })}
              className="w-full accent-blue-400 cursor-pointer h-1 bg-slate-700 rounded"
            />
          </div>
        </div>
      )}
    </div>
  );
};
