import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
} from 'lucide-react';
import {
  computeTilePlanetPreview,
  PLANET_PREVIEW_ALGORITHMS,
  PLANET_SEED_PARAM_LIMITS,
  PlanetPreviewAlgorithmId,
  PlanetSeedConfig,
} from '../engine/voxelPlanet';
import { NumericCadInput } from './NumericCadInput';

export interface InteractivePlanetGlobeModelProps {
  config: PlanetSeedConfig;
  size?: number;
  width?: number;
  height?: number;
  interactive?: boolean;
  onUpdateConfig?: (newCfg: Partial<PlanetSeedConfig>) => void;
  className?: string;
  showLiveSliders?: boolean;
  /** Optional center bias in [0..1] for asymmetric hero framing (e.g. 0.62, 0.54 for 70% view) */
  planetCenterBiasX?: number;
  planetCenterBiasY?: number;
  /** Base globe radius as fraction of min(width, height) at 1.0x zoom */
  baseRadiusFraction?: number;
  /** Render deep-space starfield & orbiting moon behind the globe */
  showSpaceBackdrop?: boolean;
  /** Expanded 70% view toggle support */
  isExpanded70?: boolean;
  onToggleExpand70?: () => void;
  /** Hide default canvas card border/shadow for seamless full-bleed hero embedding */
  seamlessCanvas?: boolean;
  /** Controlled or uncontrolled preview rendering algorithm */
  previewAlgorithm?: PlanetPreviewAlgorithmId;
  onChangePreviewAlgorithm?: (alg: PlanetPreviewAlgorithmId) => void;
  /** Appearance mode for control chrome */
  appearanceMode?: 'light' | 'dark';
  /** Show compact preview algorithm switcher bar inside viewport */
  showAlgorithmSwitcher?: boolean;
}

function mulberry32(a: number): () => number {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 64,
      parseInt(clean[1] + clean[1], 16) || 128,
      parseInt(clean[2] + clean[2], 16) || 96,
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 64,
      parseInt(clean.slice(2, 4), 16) || 128,
      parseInt(clean.slice(4, 6), 16) || 96,
    ];
  }
  return [64, 140, 96];
}

function shadeRgb(
  rgb: [number, number, number],
  light: number,
  rimTint: number,
  rimColor: [number, number, number] = [56, 175, 245],
): string {
  const r = Math.min(255, Math.max(0, Math.round(rgb[0] * light + rimTint * rimColor[0] * 0.48)));
  const g = Math.min(255, Math.max(0, Math.round(rgb[1] * light + rimTint * rimColor[1] * 0.48)));
  const b = Math.min(255, Math.max(0, Math.round(rgb[2] * light + rimTint * rimColor[2] * 0.52)));
  return `rgb(${r},${g},${b})`;
}

interface TerrainSampleResult {
  h: number;
  craterHeat: number;
  caveVoid: number;
  ridgeSignal: number;
  crystalSignal: number;
}

/** Complex 3D domain-warped multi-octave terrain field on unit sphere direction (no UV seam) */
function evalSphereTerrainDetail(
  nx: number,
  ny: number,
  nz: number,
  offsets: number[],
  ridgeAmp: number,
  ridgeFreq: number,
  continentAmp: number,
  craterCenters: Array<{ dx: number; dy: number; dz: number; r: number }>,
  craterDepth: number,
  caveDensity: number,
  crystalRichness: number,
): TerrainSampleResult {
  // Compress huge slider ranges gracefully into stable geometric visual amplitude while keeping clear differentiation
  const contScale = 0.25 + Math.tanh(continentAmp / 6.0) * 1.15 + Math.min(0.45, continentAmp * 0.02);
  const ridgeScale = 0.14 + Math.tanh(ridgeAmp / 5.5) * 1.1 + Math.min(0.45, ridgeAmp * 0.02);
  const freqScale = Math.max(0.4, Math.min(5.2, 0.7 + ridgeFreq * 0.34));

  // Domain warp coordinates for organic swirling continents & mountain chains
  const wx = nx + Math.sin(ny * 2.6 + offsets[0]) * 0.22 + Math.cos(nz * 2.9 + offsets[1]) * 0.15;
  const wy = ny + Math.cos(nz * 2.5 - offsets[2]) * 0.22 + Math.sin(nx * 2.8 + offsets[3]) * 0.15;
  const wz = nz + Math.sin(nx * 2.7 + offsets[4]) * 0.22 + Math.cos(ny * 2.4 - offsets[5]) * 0.15;

  // Macro tectonic continental plates
  const c1 =
    Math.sin(wx * 2.2 + offsets[0]) *
    Math.cos(wy * 2.0 + offsets[1]) *
    Math.sin(wz * 2.3 + offsets[2]);
  const c2 =
    Math.cos(wx * 4.1 - offsets[3] + wy * 2.9) *
    Math.sin(wz * 4.2 + offsets[4]) *
    0.58;
  const c3 =
    Math.sin((wx - wz) * 5.8 + offsets[6]) *
    Math.cos((wy + wx) * 5.4 - offsets[7]) *
    0.26;

  // Multi-octave ridged mountain belts driven by ridgeFreq
  const rf1 = 5.4 * freqScale;
  const rf2 = 10.6 * freqScale;
  const rRaw1 =
    Math.sin(wx * rf1 + offsets[5]) * Math.cos(wy * rf1 * 0.92 + offsets[6]) +
    Math.sin(wz * rf1 * 1.12 - offsets[7]) * 0.65;
  const ridge1 = Math.pow(Math.max(0, 1 - Math.abs(rRaw1) * 0.85), 2.15) - 0.3;

  const rRaw2 =
    Math.cos(wx * rf2 - wz * rf2 * 0.6 + offsets[8]) *
    Math.sin(wy * rf2 + offsets[9]);
  const ridge2 = (Math.pow(Math.max(0, 1 - Math.abs(rRaw2) * 0.9), 2.0) - 0.25) * 0.45;

  const ridgeSignal = ridge1 * 0.72 + ridge2 * 0.48;

  // Fine erosion detail
  const detail =
    Math.sin((nx * 14.5 + ny * 11.2) + offsets[8]) *
    Math.cos((nz * 13.7 - nx * 9.4) + offsets[9]) *
    0.22;

  let h = (c1 + c2 + c3) * contScale + (ridgeSignal * 0.48 + detail * 0.35) * ridgeScale;

  // Crater depressions, ejecta rims & residual thermal heat
  const depthFactor = Math.min(2.6, Math.max(0, craterDepth / 4.2));
  let craterHeat = 0;
  for (let i = 0; i < craterCenters.length; i++) {
    const cr = craterCenters[i];
    const dot = nx * cr.dx + ny * cr.dy + nz * cr.dz;
    if (dot > 1 - cr.r * 2.6) {
      const ang = Math.acos(Math.min(1, Math.max(-1, dot)));
      const normDist = ang / cr.r;
      if (normDist < 1.28) {
        if (normDist < 0.78) {
          const bowl = 1 - (normDist / 0.78) ** 2;
          h -= bowl * 0.24 * depthFactor;
          craterHeat = Math.max(craterHeat, bowl * Math.min(1.4, depthFactor * 0.75));
        } else {
          const rim = Math.sin(((normDist - 0.78) / 0.5) * Math.PI);
          h += rim * 0.13 * (0.4 + depthFactor * 0.55);
        }
      }
    }
  }

  // Karst caves / subterranean fissures driven by caveDensity
  const caveAmt = Math.min(2.2, Math.max(0, caveDensity / 1.8));
  let caveVoid = 0;
  if (caveAmt > 0.05) {
    const cNoiseA = Math.sin(nx * 11.2 + ny * 8.7 + offsets[10]);
    const cNoiseB = Math.cos(nz * 10.4 - nx * 9.1 + offsets[11]);
    const pitRaw = Math.abs(cNoiseA + cNoiseB) * 0.5;
    const threshold = Math.max(0.06, 0.21 * caveAmt);
    if (pitRaw < threshold && h > -0.15) {
      caveVoid = Math.min(1, (threshold - pitRaw) / threshold);
      h -= caveVoid * 0.28 * caveAmt;
    }
  }

  // Mineral / crystal cluster density signal driven by crystalRichness
  const crysRich = Math.min(2.6, Math.max(0, crystalRichness));
  const crysWave =
    Math.sin(nx * 19.3 + nz * 17.1 + offsets[3]) *
    Math.cos(ny * 21.7 - nx * 13.4 + offsets[7]);
  const crystalSignal =
    crysRich > 0.04 && crysWave > Math.max(0.18, 0.86 - crysRich * 0.22)
      ? Math.min(1, (crysWave - (0.86 - crysRich * 0.22)) * 2.2)
      : 0;

  return { h, craterHeat, caveVoid, ridgeSignal, crystalSignal };
}

export const InteractivePlanetGlobeModel: React.FC<InteractivePlanetGlobeModelProps> = ({
  config,
  size = 320,
  width,
  height,
  interactive = true,
  onUpdateConfig,
  className = '',
  showLiveSliders = false,
  planetCenterBiasX = 0.5,
  planetCenterBiasY = 0.5,
  baseRadiusFraction = 0.38,
  showSpaceBackdrop = false,
  isExpanded70 = false,
  onToggleExpand70,
  seamlessCanvas = false,
  previewAlgorithm,
  onChangePreviewAlgorithm,
  appearanceMode = 'dark',
  showAlgorithmSwitcher = true,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);

  const canvasW = width ?? size;
  const canvasH = height ?? size;

  // Controlled/uncontrolled algorithm selection
  const [internalAlg, setInternalAlg] = useState<PlanetPreviewAlgorithmId>('tectonic_pbr');
  const activeAlgorithm = previewAlgorithm ?? internalAlg;
  const selectAlgorithm = (alg: PlanetPreviewAlgorithmId) => {
    setInternalAlg(alg);
    onChangePreviewAlgorithm?.(alg);
  };

  // Rotation angles & zoom scale
  const [rotationY, setRotationY] = useState<number>(0.45);
  const [rotationX, setRotationX] = useState<number>(0.22);
  const [zoomScale, setZoomScale] = useState<number>(1.0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; rotY: number; rotX: number } | null>(null);
  const [isAutoSpin, setIsAutoSpin] = useState<boolean>(true);

  const preview = useMemo(() => computeTilePlanetPreview(config), [config]);
  const activeAlgMeta = useMemo(
    () =>
      PLANET_PREVIEW_ALGORITHMS.find((a) => a.id === activeAlgorithm) ??
      PLANET_PREVIEW_ALGORITHMS[0],
    [activeAlgorithm],
  );

  // Reset zoom gracefully when switching between compact and 70% expanded mode
  useEffect(() => {
    setZoomScale(1.0);
  }, [isExpanded70]);

  // Non-passive native wheel listener: completely isolates planet zooming from page scrolling
  useEffect(() => {
    const el = viewportRef.current;
    if (!el || !interactive) return;

    const handleNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const step = e.deltaY < 0 ? 0.12 : -0.12;
      setZoomScale((prev) =>
        Number(Math.max(0.55, Math.min(2.6, prev + step)).toFixed(2)),
      );
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [interactive]);

  // Animation loop for smooth auto-rotation
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isAutoSpin && !isDragging) {
        setRotationY((prev) => (prev + dt * 0.24) % (Math.PI * 2));
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isAutoSpin, isDragging]);

  // Precompute deterministic noise offsets, stars, craters, arch coordinates
  const proceduralSeedData = useMemo(() => {
    const rnd = mulberry32(config.seed + 101);
    const offsets = Array.from({ length: 12 }, () => rnd() * Math.PI * 2);

    const craterCount = Math.min(36, Math.max(0, Math.round(config.craterCount)));
    const craters: Array<{ dx: number; dy: number; dz: number; r: number }> = [];
    for (let i = 0; i < craterCount; i++) {
      const u = rnd() * 2 - 1;
      const theta = rnd() * Math.PI * 2;
      const s = Math.sqrt(Math.max(0, 1 - u * u));
      craters.push({
        dx: s * Math.cos(theta),
        dy: u,
        dz: s * Math.sin(theta),
        r: 0.1 + rnd() * 0.16,
      });
    }

    const stars = Array.from({ length: 150 }, () => ({
      rx: rnd(),
      ry: rnd(),
      r: 0.5 + rnd() * 1.35,
      a: 0.22 + rnd() * 0.72,
    }));

    // Deterministic arch azimuth
    const archTheta = rnd() * Math.PI * 2;
    const archPhi = (rnd() - 0.5) * 0.7;

    return { offsets, craters, stars, archTheta, archPhi };
  }, [config.seed, config.craterCount]);

  // Render 3D simplified planet model onto Canvas using chosen algorithm
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(120, canvasW);
    const h = Math.max(120, canvasH);

    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const cx = w * planetCenterBiasX;
    const cy = h * planetCenterBiasY;
    // Slight logarithmic scale boost from physical radius R0 so enormous vs tiny worlds subtly feel distinct
    const radiusBias = Math.max(0.88, Math.min(1.08, 0.95 + Math.log10(Math.max(1, config.radius)) * 0.028));
    const baseFrac = activeAlgorithm === 'ringed_cavern' ? baseRadiusFraction * 0.9 : baseRadiusFraction;
    const globeRadius = Math.min(w, h) * baseFrac * radiusBias * zoomScale;

    // 0. Optional deep-space stars & orbiting moon (70% expanded mode)
    if (showSpaceBackdrop) {
      const bgGrad = ctx.createRadialGradient(
        cx,
        cy,
        globeRadius * 0.3,
        cx,
        cy,
        Math.max(w, h) * 0.95,
      );
      bgGrad.addColorStop(0, activeAlgorithm === 'magma_caldera' ? '#1c0b07' : '#071429');
      bgGrad.addColorStop(0.55, '#030815');
      bgGrad.addColorStop(1, '#010308');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, w, h);

      for (const st of proceduralSeedData.stars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${st.a})`;
        ctx.beginPath();
        ctx.arc(st.rx * w, st.ry * h, st.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Orbiting moon near upper rim
      const moonAngle = rotationY * 0.35 + 1.15;
      const moonDist = globeRadius * 1.12;
      const moonX = cx - Math.cos(moonAngle) * moonDist * 0.38 - globeRadius * 0.14;
      const moonY = cy - globeRadius * 1.04;
      const moonR = Math.max(8, globeRadius * 0.068);
      const moonGrad = ctx.createRadialGradient(
        moonX - moonR * 0.35,
        moonY - moonR * 0.35,
        moonR * 0.1,
        moonX,
        moonY,
        moonR,
      );
      moonGrad.addColorStop(0, '#cbd5e1');
      moonGrad.addColorStop(0.55, '#64748b');
      moonGrad.addColorStop(1, '#0f172a');
      ctx.fillStyle = moonGrad;
      ctx.beginPath();
      ctx.arc(moonX, moonY, moonR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Ring helper for 'ringed_cavern' (Back-arc before planet sphere, front-arc after planet sphere)
    const drawPlanetaryRingHalf = (frontHalf: boolean) => {
      if (activeAlgorithm !== 'ringed_cavern') return;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(-0.26);
      const bands = [
        { rx: globeRadius * 1.68, ry: globeRadius * 0.44, lw: Math.max(3, globeRadius * 0.07), col: 'rgba(103, 232, 249, 0.24)' },
        { rx: globeRadius * 1.5, ry: globeRadius * 0.39, lw: Math.max(2.5, globeRadius * 0.055), col: 'rgba(56, 189, 248, 0.36)' },
        { rx: globeRadius * 1.32, ry: globeRadius * 0.34, lw: Math.max(1.8, globeRadius * 0.032), col: 'rgba(186, 230, 253, 0.28)' },
      ];
      for (const b of bands) {
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          b.rx,
          b.ry,
          0,
          frontHalf ? 0 : Math.PI,
          frontHalf ? Math.PI : Math.PI * 2,
        );
        ctx.strokeStyle = b.col;
        ctx.lineWidth = b.lw;
        ctx.stroke();
      }
      ctx.restore();
    };

    // Draw back half of ring BEFORE sphere
    drawPlanetaryRingHalf(false);

    // 1. Atmospheric outer glow halo
    const haloRadius = globeRadius * 1.24;
    const atmoHex =
      activeAlgorithm === 'magma_caldera'
        ? 'rgba(249, 115, 22, 0.5)'
        : activeAlgorithm === 'cryo_crystal'
          ? 'rgba(167, 139, 250, 0.46)'
          : activeAlgorithm === 'cyclone_aurora'
            ? 'rgba(52, 211, 153, 0.48)'
            : activeAlgorithm === 'voxel_contour'
              ? 'rgba(251, 191, 36, 0.36)'
              : preview.atmoColor;
    const atmoGrad = ctx.createRadialGradient(
      cx,
      cy,
      globeRadius * 0.88,
      cx,
      cy,
      haloRadius,
    );
    atmoGrad.addColorStop(0, atmoHex);
    atmoGrad.addColorStop(0.45, atmoHex.replace(/[\d.]+\)$/, '0.2)'));
    atmoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atmoGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // 2. Dark night-side planet base silhouette
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius * 1.03, 0, Math.PI * 2);
    ctx.clip();

    ctx.fillStyle = activeAlgorithm === 'magma_caldera' ? '#120504' : '#040914';
    ctx.fillRect(
      cx - globeRadius * 1.08,
      cy - globeRadius * 1.08,
      globeRadius * 2.16,
      globeRadius * 2.16,
    );

    // 3. Procedural 3D Sphere Sampling across all 6 algorithms
    const isVoxelQuantized =
      activeAlgorithm === 'voxel_contour' || config.voxelRadius <= 36;
    const latSteps = isExpanded70
      ? Math.min(76, Math.max(24, Math.round(Math.log2(Math.max(8, config.voxelRadius)) * 9.2)))
      : Math.min(56, Math.max(18, Math.round(Math.log2(Math.max(8, config.voxelRadius)) * 7.2)));

    const landRgb = parseHexRgb(preview.landColor);
    const oceanRgb = parseHexRgb(preview.oceanColor);
    const ridgeRgb = parseHexRgb(preview.ridgeColor);
    const highlandRgb: [number, number, number] = [
      Math.round(landRgb[0] * 0.62 + ridgeRgb[0] * 0.38),
      Math.round(landRgb[1] * 0.62 + ridgeRgb[1] * 0.38),
      Math.round(landRgb[2] * 0.62 + ridgeRgb[2] * 0.38),
    ];
    const crystalRgb: [number, number, number] =
      activeAlgorithm === 'cryo_crystal' ? [196, 181, 253] : [125, 211, 252];
    const iceRgb: [number, number, number] = [235, 244, 252];
    const rimTintColor: [number, number, number] =
      activeAlgorithm === 'magma_caldera'
        ? [251, 146, 60]
        : activeAlgorithm === 'cyclone_aurora'
          ? [52, 211, 153]
          : activeAlgorithm === 'cryo_crystal'
            ? [167, 139, 250]
            : activeAlgorithm === 'voxel_contour'
              ? [251, 191, 36]
              : [56, 175, 245];

    // Expanded waterFill range 0..5.0 maps smoothly around sea threshold
    const waterThreshold = (config.waterFill - 1.0) * 0.32;
    const ridgeAmp = config.ridgeAmp;
    const ridgeFreq = config.ridgeFreq;
    const continentAmp = config.continentAmp;

    const cosRotX = Math.cos(rotationX);
    const sinRotX = Math.sin(rotationX);

    // Key directional sunlight (upper-left-front)
    const lx = -0.45;
    const ly = 0.52;
    const lz = 0.72;
    // Half-vector for ocean/ice specular glint (view direction is (0,0,1))
    const hx = lx * 0.5;
    const hy = ly * 0.5;
    const hz = (lz + 1.0) * 0.5;
    const hLen = Math.hypot(hx, hy, hz) || 1;
    const nhx = hx / hLen;
    const nhy = hy / hLen;
    const nhz = hz / hLen;

    const cells: Array<{
      z3d: number;
      screenX: number;
      screenY: number;
      cellW: number;
      cellH: number;
      color: string;
      isSpire?: boolean;
      spireColor?: string;
    }> = [];

    const quantFactor = Math.max(
      4,
      Math.min(18, Math.round(Math.log2(Math.max(8, config.voxelRadius)) * 1.4)),
    );

    for (let latIdx = 0; latIdx < latSteps; latIdx++) {
      const phi = ((latIdx + 0.5) / latSteps) * Math.PI - Math.PI / 2;
      const cosPhi = Math.cos(phi);
      const sinPhi = Math.sin(phi);

      const lonSteps = Math.max(8, Math.round(latSteps * 2 * Math.max(0.18, cosPhi)));

      for (let lonIdx = 0; lonIdx < lonSteps; lonIdx++) {
        const theta = ((lonIdx + 0.5) / lonSteps) * Math.PI * 2;
        const cosTh = Math.cos(theta);
        const sinTh = Math.sin(theta);

        // Object-space sphere unit normal
        const objX = cosPhi * cosTh;
        const objY = sinPhi;
        const objZ = cosPhi * sinTh;

        // Rotated view-space sphere normal
        const cosSpin = Math.cos(theta + rotationY);
        const sinSpin = Math.sin(theta + rotationY);
        const x0 = cosPhi * cosSpin;
        const y0 = sinPhi;
        const z0 = cosPhi * sinSpin;

        const y3d = y0 * cosRotX - z0 * sinRotX;
        const z3d = y0 * sinRotX + z0 * cosRotX;
        const x3d = x0;

        if (z3d < -0.04) continue;

        const sample = evalSphereTerrainDetail(
          objX,
          objY,
          objZ,
          proceduralSeedData.offsets,
          ridgeAmp,
          ridgeFreq,
          continentAmp,
          proceduralSeedData.craters,
          config.craterDepth,
          config.caveDensity,
          config.crystalRichness,
        );

        const rawH = sample.h;
        const elev = isVoxelQuantized
          ? Math.round(rawH * quantFactor) / quantFactor
          : rawH;

        const isWater = elev < waterThreshold;
        const latAbs = Math.abs(objY);
        const iceNoise = Math.sin(objX * 8 + proceduralSeedData.offsets[2]) * 0.08;
        const isPolarIce = !isWater && latAbs + iceNoise > 0.85;
        const isCrystalVein = !isWater && sample.crystalSignal > 0.25;

        // Slope lighting
        const nSample = evalSphereTerrainDetail(
          objX + 0.045,
          objY + 0.045,
          objZ,
          proceduralSeedData.offsets,
          ridgeAmp,
          ridgeFreq,
          continentAmp,
          proceduralSeedData.craters,
          config.craterDepth,
          config.caveDensity,
          config.crystalRichness,
        );
        const slopeShade = isWater
          ? 0
          : Math.max(-0.34, Math.min(0.34, (nSample.h - rawH) * 2.4));

        const nDotL = Math.max(0, x3d * lx + y3d * ly + z3d * lz);
        const rim = Math.pow(Math.max(0, 1 - z3d), 2.35);
        const specDot = Math.max(0, x3d * nhx + y3d * nhy + z3d * nhz);
        const oceanSpec = isWater ? Math.pow(specDot, 28) * 0.55 : 0;

        let diffuse = 0.19 + nDotL * 0.92 + (isWater ? 0.05 : slopeShade);
        let baseRgb: [number, number, number] = landRgb;
        let emRim = rim * (0.35 + nDotL * 0.65);

        if (activeAlgorithm === 'magma_caldera') {
          // Basalt crust split by incandescent magma fissures & crater calderas
          const lavaCrack = Math.abs(sample.ridgeSignal) < 0.08 + config.caveDensity * 0.015;
          const isMolten =
            sample.craterHeat > 0.25 ||
            lavaCrack ||
            (isWater && config.waterFill < 0.8);
          if (isMolten) {
            const heat = Math.min(1, 0.55 + sample.craterHeat * 0.55);
            baseRgb = [255, Math.round(90 + heat * 115), 24];
            diffuse = Math.max(diffuse, 1.08);
          } else {
            baseRgb = [38 + Math.round(elev * 18), 32, 36];
            diffuse = Math.max(0.24, diffuse * 0.85);
          }
        } else if (activeAlgorithm === 'cryo_crystal') {
          if (sample.caveVoid > 0.28) {
            baseRgb = [15, 32, 72];
          } else if (isCrystalVein) {
            baseRgb = crystalRgb;
            diffuse += 0.22;
          } else if (isWater) {
            baseRgb = [34, 145, 200];
          } else {
            baseRgb = [185, 224, 248];
          }
        } else if (activeAlgorithm === 'voxel_contour') {
          const bandFrac = Math.abs(((elev * quantFactor) % 1 + 1) % 1);
          const isContourLine = !isWater && (bandFrac < 0.14 || bandFrac > 0.86);
          const isGraticule =
            Math.abs(Math.sin(phi * 12)) < 0.07 || Math.abs(Math.sin(theta * 12)) < 0.055;
          if (isWater) {
            baseRgb = [14, 96, 152];
          } else if (isContourLine) {
            baseRgb = [251, 191, 36];
            diffuse = Math.max(diffuse, 0.92);
          } else if (isGraticule) {
            baseRgb = [56, 189, 248];
          } else if (elev > waterThreshold + 0.22) {
            baseRgb = ridgeRgb;
          } else {
            baseRgb = landRgb;
          }
        } else if (activeAlgorithm === 'ringed_cavern') {
          if (sample.caveVoid > 0.16 && !isWater) {
            baseRgb = [5, 10, 22];
            diffuse = 0.35;
          } else if (isCrystalVein) {
            baseRgb = [56, 228, 212];
            diffuse += 0.25;
          } else if (isWater) {
            baseRgb = oceanRgb;
          } else if (elev > waterThreshold + 0.24) {
            baseRgb = ridgeRgb;
          } else {
            baseRgb = landRgb;
          }
        } else {
          // 'tectonic_pbr' & 'cyclone_aurora' base terrain
          if (sample.caveVoid > 0.32 && !isWater) {
            baseRgb = [18, 24, 34];
            diffuse *= 0.72;
          } else if (isPolarIce) {
            baseRgb = iceRgb;
          } else if (isCrystalVein) {
            baseRgb = crystalRgb;
          } else if (isWater) {
            const depth = Math.min(1, Math.max(0, (waterThreshold - elev) * 2.5));
            baseRgb = [
              Math.round(oceanRgb[0] * (1.18 - depth * 0.48) + oceanSpec * 190),
              Math.round(oceanRgb[1] * (1.18 - depth * 0.36) + oceanSpec * 215),
              Math.round(oceanRgb[2] * (1.12 - depth * 0.18) + oceanSpec * 235),
            ];
          } else if (elev > waterThreshold + 0.24 + Math.min(0.4, ridgeAmp * 0.02)) {
            baseRgb = ridgeRgb;
          } else if (elev > waterThreshold + 0.12) {
            baseRgb = highlandRgb;
          }
        }

        // 'cyclone_aurora' swirling clouds + polar auroras + night bio-luminescence
        if (activeAlgorithm === 'cyclone_aurora') {
          const swirlPhase = theta * 3.0 + Math.sin(phi * 5.0) * 1.8 - rotationY * 0.4;
          const cloudBand = Math.sin(phi * 9.0 + Math.cos(swirlPhase) * 2.2) * Math.cos(swirlPhase * 0.8);
          if (cloudBand > 0.35) {
            const cw = Math.min(0.85, (cloudBand - 0.35) * 1.5);
            baseRgb = [
              Math.round(baseRgb[0] * (1 - cw) + 238 * cw),
              Math.round(baseRgb[1] * (1 - cw) + 247 * cw),
              Math.round(baseRgb[2] * (1 - cw) + 255 * cw),
            ];
          }
          // Aurora ovals near poles
          if (latAbs > 0.74 && Math.sin(theta * 5 + rotationY * 2) > -0.1) {
            baseRgb = [52, 245, 168];
            diffuse = Math.max(diffuse, 1.05);
            emRim = Math.max(emRim, 0.6);
          }
          // Subtle night-side bio-luminescence on non-water terrain
          if (nDotL < 0.1 && !isWater && sample.crystalSignal > 0.05) {
            baseRgb = [45, 220, 195];
            diffuse = Math.max(diffuse, 0.85);
          }
        }

        const clampedLight = Math.max(0.14, Math.min(1.28, diffuse));

        // Physical elevation radial displacement
        const heightDisp = isWater
          ? 0
          : Math.max(0, elev - waterThreshold) * (0.024 + Math.min(0.14, ridgeAmp * 0.008));
        const rProj = globeRadius * (1 + heightDisp);

        const screenX = cx + x3d * rProj;
        const screenY = cy - y3d * rProj;

        const baseStepPx = (globeRadius * Math.PI) / latSteps;
        const cellR = Math.max(1.4, baseStepPx * (isVoxelQuantized ? 0.72 : 0.85));

        const showSpire =
          activeAlgorithm === 'cryo_crystal' &&
          isCrystalVein &&
          config.crystalRichness > 0.25 &&
          (latIdx + lonIdx) % 3 === 0;

        cells.push({
          z3d: z3d + heightDisp * 0.5,
          screenX,
          screenY,
          cellW: cellR * 2,
          cellH: cellR * 2,
          color: shadeRgb(baseRgb, clampedLight, emRim, rimTintColor),
          isSpire: showSpire,
          spireColor: `rgba(${crystalRgb[0]}, ${crystalRgb[1]}, ${crystalRgb[2]}, 0.9)`,
        });
      }
    }

    // Painter's algorithm sort: back to front
    cells.sort((a, b) => a.z3d - b.z3d);

    for (let i = 0; i < cells.length; i++) {
      const c = cells[i];
      ctx.fillStyle = c.color;
      if (isVoxelQuantized) {
        ctx.fillRect(
          c.screenX - c.cellW * 0.5,
          c.screenY - c.cellH * 0.5,
          c.cellW,
          c.cellH,
        );
      } else {
        ctx.beginPath();
        ctx.arc(c.screenX, c.screenY, c.cellW * 0.54, 0, Math.PI * 2);
        ctx.fill();
      }
      if (c.isSpire && c.spireColor) {
        const sx = c.screenX;
        const sy = c.screenY;
        const dx = sx - cx;
        const dy = sy - cy;
        const d = Math.hypot(dx, dy) || 1;
        const tipX = sx + (dx / d) * Math.max(4, c.cellW * 1.45);
        const tipY = sy + (dy / d) * Math.max(4, c.cellW * 1.45);
        ctx.strokeStyle = c.spireColor;
        ctx.lineWidth = Math.max(1.2, c.cellW * 0.34);
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();
      }
    }

    // Optional Scenic Natural Rock Arch Landmark projecting above visible surface
    if (config.hasArch) {
      const aPhi = proceduralSeedData.archPhi;
      const aTheta = proceduralSeedData.archTheta + rotationY;
      const ax0 = Math.cos(aPhi) * Math.cos(aTheta);
      const ay0 = Math.sin(aPhi);
      const az0 = Math.cos(aPhi) * Math.sin(aTheta);
      const ay3 = ay0 * cosRotX - az0 * sinRotX;
      const az3 = ay0 * sinRotX + az0 * cosRotX;
      const ax3 = ax0;
      if (az3 > 0.08) {
        const baseX = cx + ax3 * globeRadius;
        const baseY = cy - ay3 * globeRadius;
        const normLen = Math.hypot(ax3, -ay3) || 1;
        const ux = ax3 / normLen;
        const uy = -ay3 / normLen;
        const tx = -uy;
        const ty = ux;
        const archSpan = Math.max(6, globeRadius * 0.085);
        const archRise = Math.max(5, globeRadius * 0.09);
        ctx.save();
        ctx.strokeStyle = activeAlgorithm === 'magma_caldera' ? '#fb923c' : '#d6d3d1';
        ctx.lineWidth = Math.max(2, globeRadius * 0.028);
        ctx.beginPath();
        ctx.moveTo(baseX - tx * archSpan, baseY - ty * archSpan);
        ctx.quadraticCurveTo(
          baseX + ux * archRise * 1.6,
          baseY + uy * archRise * 1.6,
          baseX + tx * archSpan,
          baseY + ty * archSpan,
        );
        ctx.stroke();
        ctx.restore();
      }
    }

    // 4. Crisp 3D Terminator & Atmospheric Scattering Limb
    const termGrad = ctx.createRadialGradient(
      cx - globeRadius * 0.34,
      cy - globeRadius * 0.34,
      globeRadius * 0.15,
      cx + globeRadius * 0.15,
      cy + globeRadius * 0.15,
      globeRadius * 1.28,
    );
    termGrad.addColorStop(0, 'rgba(255, 255, 255, 0.12)');
    termGrad.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
    termGrad.addColorStop(0.86, 'rgba(2, 6, 20, 0.55)');
    termGrad.addColorStop(1, activeAlgorithm === 'magma_caldera' ? 'rgba(20, 5, 4, 0.65)' : 'rgba(2, 6, 20, 0.82)');
    ctx.fillStyle = termGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius * 1.03, 0, Math.PI * 2);
    ctx.fill();

    // Inner atmosphere Fresnel rim
    const fresnelGrad = ctx.createRadialGradient(
      cx,
      cy,
      globeRadius * 0.78,
      cx,
      cy,
      globeRadius * 1.02,
    );
    fresnelGrad.addColorStop(0, 'rgba(56, 189, 248, 0)');
    fresnelGrad.addColorStop(
      0.82,
      `rgba(${rimTintColor[0]}, ${rimTintColor[1]}, ${rimTintColor[2]}, 0.16)`,
    );
    fresnelGrad.addColorStop(
      1,
      `rgba(${rimTintColor[0]}, ${rimTintColor[1]}, ${rimTintColor[2]}, 0.44)`,
    );
    ctx.fillStyle = fresnelGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, globeRadius * 1.02, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore(); // End planet sphere clip

    // Draw front half of planetary ring AFTER sphere (clean 3D Z-order with zero glitches!)
    drawPlanetaryRingHalf(true);

    ctx.restore();
  }, [
    config.radius,
    config.ridgeAmp,
    config.ridgeFreq,
    config.continentAmp,
    config.waterFill,
    config.voxelRadius,
    config.craterDepth,
    config.caveDensity,
    config.crystalRichness,
    config.hasArch,
    config.seed,
    canvasW,
    canvasH,
    rotationY,
    rotationX,
    zoomScale,
    preview,
    proceduralSeedData,
    planetCenterBiasX,
    planetCenterBiasY,
    baseRadiusFraction,
    showSpaceBackdrop,
    isExpanded70,
    activeAlgorithm,
  ]);

  // Pointer drag handlers for 3D rotation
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
    setRotationY(dragStartRef.current.rotY + dx * 0.012);
    setRotationX(
      Math.max(-1.15, Math.min(1.15, dragStartRef.current.rotX - dy * 0.012)),
    );
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!interactive || e.touches.length !== 1) return;
    const t = e.touches[0];
    setIsDragging(true);
    setIsAutoSpin(false);
    dragStartRef.current = {
      x: t.clientX,
      y: t.clientY,
      rotY: rotationY,
      rotX: rotationX,
    };
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !dragStartRef.current || !interactive || e.touches.length !== 1)
      return;
    const t = e.touches[0];
    const dx = t.clientX - dragStartRef.current.x;
    const dy = t.clientY - dragStartRef.current.y;
    setRotationY(dragStartRef.current.rotY + dx * 0.012);
    setRotationX(
      Math.max(-1.15, Math.min(1.15, dragStartRef.current.rotX - dy * 0.012)),
    );
  };

  const isLight = appearanceMode === 'light';

  return (
    <div className={`relative flex flex-col items-center gap-2 ${className}`}>
      {/* Interactive 3D Canvas Viewport (Wheel & Touch Isolated) */}
      <div
        ref={viewportRef}
        data-testid="planet-globe-viewport"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUp}
        className={`relative overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing overscroll-contain touch-none ${
          seamlessCanvas
            ? ''
            : `rounded-2xl transition-shadow ${
                isDragging ? 'shadow-2xl ring-2 ring-cyan-400/50' : 'shadow-lg'
              }`
        }`}
        style={{ width: canvasW, height: canvasH }}
        title="按住左键拖拽可三维旋转星球，滚动鼠标滚轮独立缩放视角（已隔离页面滚动）"
      >
        <canvas
          ref={canvasRef}
          style={{ width: canvasW, height: canvasH }}
          className="block"
        />

        {/* Compact Preview Algorithm Selector (6 Complex Algorithms) */}
        {interactive && showAlgorithmSwitcher && (
          <div
            data-testid="planet-algorithm-switcher"
            className={`absolute left-2 top-2 z-20 flex flex-wrap gap-1 max-w-[calc(100%-16px)] ${
              seamlessCanvas ? 'left-6 top-5' : ''
            }`}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            {PLANET_PREVIEW_ALGORITHMS.map((alg) => {
              const selected = activeAlgorithm === alg.id;
              return (
                <button
                  key={alg.id}
                  type="button"
                  data-testid={`planet-alg-${alg.id}`}
                  onClick={() => selectAlgorithm(alg.id)}
                  title={`${alg.label}：${alg.desc}`}
                  className={`h-6 px-2 rounded-xs border text-[10px] font-mono-tabular cursor-pointer transition-colors backdrop-blur-sm ${
                    selected
                      ? 'border-cyan-300 bg-slate-950/90 text-cyan-200 font-bold shadow-sm'
                      : isLight && !seamlessCanvas
                        ? 'border-sky-300/80 bg-white/80 hover:bg-sky-50 text-slate-800'
                        : 'border-white/15 bg-slate-950/65 hover:border-cyan-400/60 text-slate-300'
                  }`}
                >
                  {alg.shortLabel}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Algorithm Subtle Caption */}
        {interactive && (
          <div
            className={`absolute left-2.5 bottom-2.5 z-20 pointer-events-none px-1.5 py-0.5 rounded-xs text-[10px] font-mono-tabular backdrop-blur-sm ${
              seamlessCanvas
                ? 'left-6 bottom-6 bg-slate-950/75 text-sky-200 border border-white/10'
                : isLight
                  ? 'bg-white/80 text-slate-800 border border-sky-300/70'
                  : 'bg-slate-950/75 text-sky-200 border border-white/10'
            }`}
          >
            {activeAlgMeta.label} · #{config.seed}
          </div>
        )}

        {/* Viewport Controls & 70% Expand Overlay Buttons */}
        {interactive && (
          <div
            className={`absolute flex items-center gap-1 z-30 ${
              seamlessCanvas ? 'right-6 bottom-6' : 'right-2.5 bottom-2.5'
            }`}
            onMouseDown={(e) => e.stopPropagation()}
            onTouchStart={(e) => e.stopPropagation()}
          >
            <span className="px-1.5 h-7 rounded-lg bg-slate-950/75 border border-white/15 text-[10px] font-mono-tabular text-sky-200 flex items-center backdrop-blur-sm">
              {Math.round(zoomScale * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.min(2.6, Number((s + 0.25).toFixed(2))))}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm text-xs font-bold"
              title="放大星球视角"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomScale((s) => Math.max(0.55, Number((s - 0.25).toFixed(2))))}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm text-xs font-bold"
              title="缩小星球视角"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => setIsAutoSpin((v) => !v)}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm"
              title={isAutoSpin ? '暂停自转' : '开启自转'}
            >
              {isAutoSpin ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setRotationY(0.45);
                setRotationX(0.22);
                setZoomScale(1.0);
              }}
              className="w-7 h-7 rounded-lg bg-slate-950/80 hover:bg-slate-900 border border-white/20 text-cyan-300 flex items-center justify-center cursor-pointer shadow-md backdrop-blur-sm"
              title="重置星球视角"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            {onToggleExpand70 && (
              <button
                type="button"
                data-testid="planet-expand-70-btn"
                onClick={onToggleExpand70}
                className="h-7 px-2 rounded-lg bg-sky-500/90 hover:bg-sky-400 border border-sky-200/50 text-slate-950 font-bold flex items-center gap-1 cursor-pointer shadow-md text-[10.5px]"
                title="放大星球至70%视口巨幕预览"
              >
                {isExpanded70 ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
                <span>{isExpanded70 ? '收起' : '70%放大'}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Unified Smart Touch-Strip Live Sliders (No raw <input type="range">) */}
      {showLiveSliders && interactive && onUpdateConfig && (
        <div
          className={`w-full max-w-[340px] rounded-xl border p-2.5 flex flex-col gap-2 text-xs shadow-xl backdrop-blur-md ${
            isLight
              ? 'border-sky-300 bg-white/90 text-slate-900'
              : 'border-white/15 bg-[#070b18]/90 text-slate-100'
          }`}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <div
            className={`flex items-center justify-between font-bold text-[11px] border-b pb-1 ${
              isLight ? 'text-sky-700 border-sky-200' : 'text-cyan-300 border-white/10'
            }`}
          >
            <span className="flex items-center gap-1">
              <Sliders className="w-3.5 h-3.5" />
              <span>实时行星形态触摸调参</span>
            </span>
            <span className="font-mono-tabular">#{config.seed}</span>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <div className="text-[10px] mb-0.5 opacity-80">山脊崎岖</div>
              <NumericCadInput
                value={config.ridgeAmp}
                minValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                maxValid={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeAmp.min}
                sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeAmp.max}
                sliderStep={0.1}
                ariaLabel="山脊崎岖"
                accentColor="#f59e0b"
                theme={appearanceMode}
                onChangeValue={(v) => onUpdateConfig({ ridgeAmp: v })}
              />
            </div>

            <div>
              <div className="text-[10px] mb-0.5 opacity-80">山脊褶皱频率</div>
              <NumericCadInput
                value={config.ridgeFreq}
                minValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                maxValid={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                sliderMin={PLANET_SEED_PARAM_LIMITS.ridgeFreq.min}
                sliderMax={PLANET_SEED_PARAM_LIMITS.ridgeFreq.max}
                sliderStep={0.1}
                ariaLabel="山脊褶皱频率"
                accentColor="#fb7185"
                theme={appearanceMode}
                onChangeValue={(v) => onUpdateConfig({ ridgeFreq: v })}
              />
            </div>

            <div>
              <div className="text-[10px] mb-0.5 opacity-80">体素分辨率</div>
              <NumericCadInput
                value={config.voxelRadius}
                integer
                unit="块"
                minValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                maxValid={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                sliderScale="log"
                sliderMin={PLANET_SEED_PARAM_LIMITS.voxelRadius.min}
                sliderMax={PLANET_SEED_PARAM_LIMITS.voxelRadius.max}
                ariaLabel="体素分辨率"
                accentColor="#22d3ee"
                theme={appearanceMode}
                onChangeValue={(v) => onUpdateConfig({ voxelRadius: v })}
              />
            </div>

            <div>
              <div className="text-[10px] mb-0.5 opacity-80">海洋水圈液位</div>
              <NumericCadInput
                value={config.waterFill}
                unit="×"
                minValid={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                maxValid={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                sliderMin={PLANET_SEED_PARAM_LIMITS.waterFill.min}
                sliderMax={PLANET_SEED_PARAM_LIMITS.waterFill.max}
                sliderStep={0.05}
                ariaLabel="海洋水圈液位"
                accentColor="#38bdf8"
                theme={appearanceMode}
                onChangeValue={(v) => onUpdateConfig({ waterFill: v })}
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
