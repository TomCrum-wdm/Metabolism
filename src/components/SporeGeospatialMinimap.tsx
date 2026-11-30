import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Globe2, Grid, Navigation } from 'lucide-react';
import {
  buildPlanetarySurfaceAtlas,
  MapMode,
  MapProjection,
  PlanetarySurfaceAtlas,
  projectLonLatToUV,
  renderPlanarMapImageData,
  unprojectUVToLonLat,
} from '../engine/cartography';
import { SurveyBenchmark } from '../engine/geologySurvey';
import { PlanetarySandboxEngine, SandboxConfig, SandboxTelemetry } from '../engine/webgpuScene';

export type MinimapViewShape = 'equirectangular' | 'orthographic';

interface SporeGeospatialMinimapProps {
  engine: PlanetarySandboxEngine | null;
  telemetry: SandboxTelemetry;
  config: SandboxConfig;
  benchmarks: ReadonlyArray<SurveyBenchmark>;
  projection: MinimapViewShape;
  gridStepDeg: 15 | 30 | 45;
  showGraticule: boolean;
  onChangeProjection: (p: MinimapViewShape) => void;
  onTeleport: (latDeg: number, lonDeg: number) => void;
}

const RASTER_W = 224;
const RASTER_H = 128;

export const SporeGeospatialMinimap: React.FC<SporeGeospatialMinimapProps> = ({
  engine,
  telemetry,
  config,
  benchmarks,
  projection,
  gridStepDeg,
  showGraticule,
  onChangeProjection,
  onTeleport,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenRef = useRef<HTMLCanvasElement | null>(null);
  const atlasCacheRef = useRef<{
    key: string;
    atlas: PlanetarySurfaceAtlas;
  } | null>(null);
  const rasterKeyRef = useRef<string>('');
  const [hoverCoord, setHoverCoord] = useState<{ latDeg: number; lonDeg: number } | null>(null);

  const mapMode: Exclude<MapMode, 'crossSection'> = useMemo(() => {
    if (projection === 'orthographic') return 'globe3d';
    if (config.terrainOverlay === 'temperature') return 'thermal';
    if (config.terrainOverlay === 'material') return 'geology';
    return 'topographic';
  }, [config.terrainOverlay, projection]);

  const orthoCenterLon = useMemo(
    () => (projection === 'orthographic' ? Math.round(telemetry.playerLonDeg / 4) * 4 : 0),
    [projection, telemetry.playerLonDeg],
  );
  const orthoCenterLat = useMemo(
    () => (projection === 'orthographic' ? Math.round(telemetry.playerLatDeg / 4) * 4 : 0),
    [projection, telemetry.playerLatDeg],
  );

  // Build / refresh planetary raster image buffer when world voxels, overlay mode, or ortho view changes
  useEffect(() => {
    if (!engine || !engine.hasWorld) return;
    const atlasKey = `${telemetry.seed}:${telemetry.voxelRevision}`;
    let atlas = atlasCacheRef.current?.key === atlasKey ? atlasCacheRef.current.atlas : null;
    if (!atlas) {
      atlas = buildPlanetarySurfaceAtlas(engine.planet, engine.fluid, 120, 60);
      atlasCacheRef.current = { key: atlasKey, atlas };
    }

    const rKey = `${atlasKey}:${mapMode}:${projection}:${orthoCenterLon}:${orthoCenterLat}:${gridStepDeg}`;
    if (rasterKeyRef.current !== rKey) {
      rasterKeyRef.current = rKey;
      const rgba = renderPlanarMapImageData(RASTER_W, RASTER_H, {
        mode: mapMode,
        projection: projection === 'orthographic' ? 'orthographic' : 'equirectangular',
        atlas,
        sunDir: telemetry.sunDir,
        atmosCfg: config.atmosphere,
        thermalCfg: config.thermal,
        simTimeSec: telemetry.simTimeSec,
        centerLonDeg: orthoCenterLon,
        centerLatDeg: orthoCenterLat,
        gridStepDeg,
      });

      if (!offscreenRef.current) {
        const c = document.createElement('canvas');
        c.width = RASTER_W;
        c.height = RASTER_H;
        offscreenRef.current = c;
      }
      const octx = offscreenRef.current.getContext('2d');
      if (octx) {
        const img = octx.createImageData(RASTER_W, RASTER_H);
        img.data.set(rgba);
        octx.putImageData(img, 0, 0);
      }
    }
  }, [
    config.atmosphere,
    config.thermal,
    engine,
    gridStepDeg,
    mapMode,
    orthoCenterLat,
    orthoCenterLon,
    projection,
    telemetry.seed,
    telemetry.simTimeSec,
    telemetry.sunDir,
    telemetry.voxelRevision,
  ]);

  // Composite raster + crisp Canvas2D lat/lon graticule + live player heading/velocity vector + benchmarks
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = '#050811';
    ctx.fillRect(0, 0, w, h);

    if (offscreenRef.current) {
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(offscreenRef.current, 0, 0, w, h);
    }

    const effProj: MapProjection =
      projection === 'orthographic' ? 'orthographic' : 'equirectangular';
    const cLonRad = (orthoCenterLon * Math.PI) / 180;
    const cLatRad = (orthoCenterLat * Math.PI) / 180;

    // Draw geographic graticule (Lat/Lon grid + Equator + Prime Meridian)
    if (showGraticule) {
      ctx.save();
      for (let lonDeg = -180; lonDeg <= 180; lonDeg += gridStepDeg) {
        const isPrime = lonDeg === 0;
        ctx.beginPath();
        ctx.strokeStyle = isPrime
          ? 'rgba(245, 158, 11, 0.55)'
          : 'rgba(56, 189, 248, 0.30)';
        ctx.lineWidth = isPrime ? 1.15 : 0.7;
        let started = false;
        let prevU = 0;
        for (let latDeg = -88; latDeg <= 88; latDeg += 4) {
          const p = projectLonLatToUV(
            (lonDeg * Math.PI) / 180,
            (latDeg * Math.PI) / 180,
            effProj,
            cLonRad,
            cLatRad,
          );
          if (!p) {
            started = false;
            continue;
          }
          if (!started || Math.abs(p.u - prevU) > 0.4) {
            ctx.moveTo(p.u * w, p.v * h);
            started = true;
          } else {
            ctx.lineTo(p.u * w, p.v * h);
          }
          prevU = p.u;
        }
        ctx.stroke();
      }

      for (let latDeg = -90 + gridStepDeg; latDeg < 90; latDeg += gridStepDeg) {
        const isEq = latDeg === 0;
        ctx.beginPath();
        ctx.strokeStyle = isEq
          ? 'rgba(34, 211, 238, 0.65)'
          : 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = isEq ? 1.2 : 0.7;
        let started = false;
        let prevU = 0;
        for (let lonDeg = -180; lonDeg <= 180; lonDeg += 5) {
          const p = projectLonLatToUV(
            (lonDeg * Math.PI) / 180,
            (latDeg * Math.PI) / 180,
            effProj,
            cLonRad,
            cLatRad,
          );
          if (!p) {
            started = false;
            continue;
          }
          if (!started || Math.abs(p.u - prevU) > 0.4) {
            ctx.moveTo(p.u * w, p.v * h);
            started = true;
          } else {
            ctx.lineTo(p.u * w, p.v * h);
          }
          prevU = p.u;
        }
        ctx.stroke();
      }

      // Edge degree ticks in equirectangular mode
      if (effProj === 'equirectangular') {
        ctx.font = '8px monospace';
        ctx.fillStyle = 'rgba(148, 163, 184, 0.8)';
        ctx.fillText('0°', w * 0.5 + 2, h - 3);
        ctx.fillText('0°N', 3, h * 0.5 - 2);
      }
      ctx.restore();
    }

    // Subsolar zenith point indicator
    const sLen = Math.hypot(telemetry.sunDir[0], telemetry.sunDir[1], telemetry.sunDir[2]) || 1;
    const sunLat = Math.asin(Math.max(-1, Math.min(1, telemetry.sunDir[1] / sLen)));
    const sunLon = Math.atan2(telemetry.sunDir[2] / sLen, telemetry.sunDir[0] / sLen);
    const sunUV = projectLonLatToUV(sunLon, sunLat, effProj, cLonRad, cLatRad);
    if (sunUV) {
      const sx = sunUV.u * w;
      const sy = sunUV.v * h;
      ctx.beginPath();
      ctx.arc(sx, sy, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(254, 243, 199, 0.9)';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }

    // Survey Benchmarks
    for (const bm of benchmarks) {
      const bLen = Math.hypot(bm.worldPos[0], bm.worldPos[1], bm.worldPos[2]) || 1;
      const bLat = Math.asin(Math.max(-1, Math.min(1, bm.worldPos[1] / bLen)));
      const bLon = Math.atan2(bm.worldPos[2] / bLen, bm.worldPos[0] / bLen);
      const bUV = projectLonLatToUV(bLon, bLat, effProj, cLonRad, cLatRad);
      if (bUV) {
        const bx = bUV.u * w;
        const by = bUV.v * h;
        ctx.beginPath();
        ctx.moveTo(bx, by - 4);
        ctx.lineTo(bx - 3.5, by + 3);
        ctx.lineTo(bx + 3.5, by + 3);
        ctx.closePath();
        ctx.fillStyle = '#2dd4bf';
        ctx.fill();
      }
    }

    // Live Player Marker + Heading Arrow
    const pUV = projectLonLatToUV(
      (telemetry.playerLonDeg * Math.PI) / 180,
      (telemetry.playerLatDeg * Math.PI) / 180,
      effProj,
      cLonRad,
      cLatRad,
    );
    if (pUV) {
      const px = pUV.u * w;
      const py = pUV.v * h;
      const headRad = ((telemetry.playerHeadingDeg - 90) * Math.PI) / 180;

      // Subtle radar halo
      ctx.beginPath();
      ctx.arc(px, py, 9, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Heading direction arrow
      ctx.save();
      ctx.translate(px, py);
      ctx.rotate(headRad + Math.PI / 2);
      ctx.beginPath();
      ctx.moveTo(0, -7.5);
      ctx.lineTo(4.2, 4.5);
      ctx.lineTo(0, 2.2);
      ctx.lineTo(-4.2, 4.5);
      ctx.closePath();
      ctx.fillStyle = '#22d3ee';
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }, [
    benchmarks,
    gridStepDeg,
    orthoCenterLat,
    orthoCenterLon,
    projection,
    showGraticule,
    telemetry.playerHeadingDeg,
    telemetry.playerLatDeg,
    telemetry.playerLonDeg,
    telemetry.sunDir,
    telemetry.voxelRevision,
  ]);

  const resolveCanvasLonLat = (
    clientX: number,
    clientY: number,
  ): { latDeg: number; lonDeg: number } | null => {
    const c = canvasRef.current;
    if (!c) return null;
    const rect = c.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const u = (clientX - rect.left) / rect.width;
    const v = (clientY - rect.top) / rect.height;
    const effProj: MapProjection =
      projection === 'orthographic' ? 'orthographic' : 'equirectangular';
    const res = unprojectUVToLonLat(
      u,
      v,
      effProj,
      (orthoCenterLon * Math.PI) / 180,
      (orthoCenterLat * Math.PI) / 180,
    );
    if (!res) return null;
    return {
      latDeg: (res.latRad * 180) / Math.PI,
      lonDeg: (res.lonRad * 180) / Math.PI,
    };
  };

  return (
    <div className="relative w-[224px] h-[126px] rounded-[18px] border-2 border-cyan-500/45 bg-[#050811] overflow-hidden shadow-[inset_0_0_16px_rgba(8,145,178,0.28)] shrink-0">
      <canvas
        ref={canvasRef}
        width={RASTER_W}
        height={RASTER_H}
        data-testid="spore-minimap-canvas"
        onPointerMove={(e) => setHoverCoord(resolveCanvasLonLat(e.clientX, e.clientY))}
        onPointerLeave={() => setHoverCoord(null)}
        onClick={(e) => {
          const hit = resolveCanvasLonLat(e.clientX, e.clientY);
          if (hit) onTeleport(hit.latDeg, hit.lonDeg);
        }}
        title="点击星球缩略图可直接跃迁传送至该经纬度坐标"
        className="w-full h-full block cursor-crosshair"
      />

      {/* Top-Left Projection Mode Toggle */}
      <button
        type="button"
        tabIndex={-1}
        data-testid="spore-minimap-proj-btn"
        onClick={(e) => {
          e.currentTarget.blur();
          onChangeProjection(
            projection === 'equirectangular' ? 'orthographic' : 'equirectangular',
          );
        }}
        title="切换全行星等距展开图 / 玩家居中三维正射球仪"
        className="absolute top-1.5 left-1.5 h-5 px-1.5 rounded-sm border border-slate-600/80 bg-[#070b14]/85 hover:border-cyan-400 text-[9px] font-mono-tabular text-cyan-200 flex items-center gap-1 cursor-pointer backdrop-blur-xs"
      >
        {projection === 'orthographic' ? (
          <>
            <Globe2 className="w-2.5 h-2.5 text-cyan-400" />
            <span>球仪</span>
          </>
        ) : (
          <>
            <Grid className="w-2.5 h-2.5 text-cyan-400" />
            <span>全球</span>
          </>
        )}
      </button>

      {/* Top-Right Heading Readout */}
      <div className="absolute top-1.5 right-1.5 px-1.5 h-5 rounded-sm border border-slate-700/80 bg-[#070b14]/85 text-[9px] font-mono-tabular text-slate-200 flex items-center gap-1 pointer-events-none">
        <Navigation className="w-2.5 h-2.5 text-sky-400" />
        <span>{Math.round(telemetry.playerHeadingDeg)}°</span>
      </div>

      {/* Bottom Hover Coordinates or Active Target */}
      <div className="absolute bottom-1 left-1.5 right-1.5 flex items-center justify-between text-[9px] font-mono-tabular pointer-events-none">
        {hoverCoord ? (
          <span className="px-1.5 py-0.5 rounded-xs bg-[#070b14]/85 border border-cyan-500/40 text-cyan-200">
            跃迁 {hoverCoord.latDeg.toFixed(1)}°, {hoverCoord.lonDeg.toFixed(1)}°
          </span>
        ) : (
          <span className="px-1.5 py-0.5 rounded-xs bg-[#070b14]/75 text-slate-300">
            {telemetry.playerLatDeg >= 0 ? 'N' : 'S'}
            {Math.abs(telemetry.playerLatDeg).toFixed(1)}° ·{' '}
            {telemetry.playerLonDeg >= 0 ? 'E' : 'W'}
            {Math.abs(telemetry.playerLonDeg).toFixed(1)}°
          </span>
        )}
      </div>
    </div>
  );
};
