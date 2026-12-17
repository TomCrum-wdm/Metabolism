import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  Maximize2,
  Minimize2,
  Move,
  Orbit,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Shuffle,
  SlidersHorizontal,
  Sparkles,
  Target,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { NumericCadInput } from './NumericCadInput';
import {
  clamp3DOrientation,
  clampArmParameters,
  clampGalaxyZoom,
  computeFocusSystemPan,
  computeZoomToCursorPan,
  DEFAULT_3D_ORIENTATION,
  GALAXY_3D_VIEW_PRESETS,
  GALAXY_PRESETS,
  GALAXY_ZOOM_DEFAULT,
  GALAXY_ZOOM_MAX,
  GALAXY_ZOOM_MIN,
  GALAXY_ZOOM_PRESETS,
  Galaxy3DOrientation,
  Galaxy3DViewPreset,
  GalaxyPreset,
  project3DPointToScreen,
} from '../engine/galaxyArmMath';
import {
  GalaxyMorphologyMode,
  GALAXY_MORPHOLOGY_SPECS,
  getMorphologySpec,
} from '../engine/galaxyMorphology';
import { PlanetSaveSummary } from '../engine/persistence';
import { PlanetTileItem, TitleAppearanceMode } from '../engine/seedTiles';
import {
  deriveAstrophysicsFromGalaxySlot,
  deriveSeedConfigFromGalaxyBody,
  evaluateStellarAstrophysics,
  HZ_STATUS_META,
} from '../engine/stellarAstrophysics';
import { hashSeedString, PlanetSeedConfig } from '../engine/voxelPlanet';
import { PlanetPreviewDisc } from './DesktopLiveTileCard';

export type GalaxyLayerFilter = 'all_arms' | 'habitable' | 'lanes';
export type DragInteractionMode = 'orbit_3d' | 'pan';

export interface ProceduralGalaxyCanvasProps {
  seed: number | string;
  appearanceMode: TitleAppearanceMode;
  planetTiles: PlanetTileItem[];
  activePlanetTile: PlanetTileItem | null;
  planetConfigForLaunch: PlanetSeedConfig;
  latestSave: PlanetSaveSummary | null;
  saves: PlanetSaveSummary[];
  isGenerating: boolean;
  galaxyFilter: GalaxyLayerFilter;
  onChangeGalaxyFilter: (filter: GalaxyLayerFilter) => void;
  onSelectPlanetTile: (id: string) => void;
  onRandomSeed: () => void;
  onChangeSeedText: (v: string) => void;
  onGenerateAndEnter: (cfg: PlanetSeedConfig) => void;
  onLoadSaveSlot: (slotId: string) => void;
}

interface StarParticle {
  x: number; // 3D normalized -1 to 1 in galactic plane
  y: number; // 3D normalized -1 to 1 in galactic plane
  z: number; // 3D vertical scale height -0.5 to 0.5
  r: number;
  alpha: number;
  color: string;
  isBokeh: boolean;
  isGiant: boolean;
  twinklePhase: number;
}

interface SystemNodeSlot {
  id: string;
  planetTile: PlanetTileItem;
  normX: number;
  normY: number;
  normZ: number;
  armLabel: string;
  spectralClass: string;
  starColor: string;
  orbitR: number;
}

// PRNG: Mulberry32 for deterministic, consistent generation
function mulberry32(a: number): () => number {
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Box-Muller normal distribution
function normalRandom(rnd: () => number): number {
  let u = 0;
  let v = 0;
  while (u === 0) u = rnd();
  while (v === 0) v = rnd();
  return Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

// Star color palettes matching astrophysical spectra
const DARK_STAR_COLORS = {
  core: ['#ffffff', '#fffbeb', '#fef08a', '#fde047', '#fed7aa', '#fcd34d', '#f59e0b'],
  innerArm: ['#e0f2fe', '#bae6fd', '#7dd3fc', '#38bdf8', '#fef08a', '#fbcfe8', '#67e8f9'],
  midArm: ['#38bdf8', '#60a5fa', '#93c5fd', '#818cf8', '#a78bfa', '#f472b6', '#fde047'],
  outerArm: ['#1d4ed8', '#2563eb', '#3b82f6', '#60a5fa', '#94a3b8', '#cbd5e1'],
  starburst: ['#93c5fd', '#60a5fa', '#38bdf8', '#22d3ee', '#34d399', '#f472b6'],
  bokeh: [
    'rgba(56, 189, 248, 0.18)',
    'rgba(96, 165, 250, 0.16)',
    'rgba(253, 224, 71, 0.18)',
    'rgba(244, 114, 182, 0.15)',
    'rgba(167, 139, 250, 0.14)',
    'rgba(147, 197, 253, 0.20)',
    'rgba(254, 215, 170, 0.17)',
  ],
};

const LIGHT_STAR_COLORS = {
  core: ['#78350f', '#92400e', '#b45309', '#d97706', '#451a03', '#1e1b4b'],
  innerArm: ['#0369a1', '#0284c7', '#0f766e', '#4338ca', '#9a3412', '#0284c7'],
  midArm: ['#1d4ed8', '#2563eb', '#0284c7', '#6d28d9', '#be185d', '#047857'],
  outerArm: ['#1e3a8a', '#312e81', '#374151', '#4b5563', '#1e293b'],
  starburst: ['#0284c7', '#0369a1', '#0f766e', '#4338ca', '#7c3aed'],
  bokeh: [
    'rgba(2, 132, 199, 0.14)',
    'rgba(37, 99, 235, 0.12)',
    'rgba(180, 83, 9, 0.14)',
    'rgba(190, 24, 93, 0.11)',
    'rgba(109, 40, 217, 0.12)',
    'rgba(15, 118, 110, 0.13)',
  ],
};

const ARM_TITLES = [
  '英仙代谢臂',
  '猎户深海臂',
  '人马晶脉臂',
  '盾牌熔岩臂',
  '银心生态环',
  '外环冰原臂',
  '南十字晶核臂',
  '船底流体臂',
];

const SPECTRAL_CLASSES = [
  'G2V 黄矮星 (类日星)',
  'A5V 蓝白炽热巨星',
  'K1V 橙红高密度星',
  'M2V 炽热红矮星',
  'F4V 双星共振系统',
  'B8V 青耀超巨星',
];

export const ProceduralGalaxyCanvas: React.FC<ProceduralGalaxyCanvasProps> = ({
  seed,
  appearanceMode,
  planetTiles,
  activePlanetTile,
  planetConfigForLaunch,
  latestSave,
  saves,
  isGenerating,
  galaxyFilter,
  onChangeGalaxyFilter,
  onSelectPlanetTile,
  onRandomSeed,
  onChangeSeedText,
  onGenerateAndEnter,
  onLoadSaveSlot,
}) => {
  const isLight = appearanceMode === 'light';
  const rootCardRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Viewport dimensions
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 760,
    height: 420,
  });

  // Fullscreen / Full-window Immersion state
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  // User interactive tuning parameters (Star count & Animation)
  const [starCountPreset, setStarCountPreset] = useState<number>(24000);
  const [isRotating, setIsRotating] = useState<boolean>(true);
  const [rotationAngle, setRotationAngle] = useState<number>(0);
  const [hoveredSystemId, setHoveredSystemId] = useState<string | null>(null);

  // Wide-range Zoom (0.1x to 20.0x) and Pan states
  const [zoom, setZoom] = useState<number>(GALAXY_ZOOM_DEFAULT);
  const [panOffset, setPanOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // 3D Spatial Attitude & Orientation
  const [pitchDeg, setPitchDeg] = useState<number>(DEFAULT_3D_ORIENTATION.pitchDeg);
  const [yawDeg, setYawDeg] = useState<number>(DEFAULT_3D_ORIENTATION.yawDeg);
  const [rollDeg, setRollDeg] = useState<number>(DEFAULT_3D_ORIENTATION.rollDeg);
  const [diskThickness, setDiskThickness] = useState<number>(DEFAULT_3D_ORIENTATION.diskThickness);
  const [coreHeight, setCoreHeight] = useState<number>(DEFAULT_3D_ORIENTATION.coreHeight);
  const [fovFactor, setFovFactor] = useState<number>(DEFAULT_3D_ORIENTATION.fov);

  // Interactive Drag Mode: 'orbit_3d' vs 'pan'
  const [dragMode, setDragMode] = useState<DragInteractionMode>('orbit_3d');
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const dragStartRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startPitch: number;
    startYaw: number;
    mode: DragInteractionMode;
  } | null>(null);

  const touchStartRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startPitch: number;
    startYaw: number;
    startDist?: number;
    startZoom?: number;
  } | null>(null);

  // Advanced Galaxy Morphology Mode
  const [morphologyMode, setMorphologyMode] = useState<GalaxyMorphologyMode>('barred_ngc1300');

  // Spiral arm interactive parameters
  const [armCount, setArmCount] = useState<number>(2);
  const [armTwist, setArmTwist] = useState<number>(3.2);
  const [armSpread, setArmSpread] = useState<number>(0.11);
  const [coreRadius, setCoreRadius] = useState<number>(0.35);
  const [showArmTuning, setShowArmTuning] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'morphology' | '3d' | 'arms'>('morphology');

  // Handle switching morphology mode preset
  const handleSelectMorphology = (modeId: GalaxyMorphologyMode) => {
    setMorphologyMode(modeId);
    const spec = getMorphologySpec(modeId);
    setArmCount(spec.defaultArmCount);
    setArmTwist(spec.defaultTwist);
    setArmSpread(spec.defaultSpread);
    setCoreRadius(spec.defaultCoreRadius);

    if (modeId === 'elliptical_giant') {
      setPitchDeg(-32);
      setDiskThickness(0.28);
      setCoreHeight(0.50);
    } else if (modeId === 'ring_collisional') {
      setPitchDeg(0);
      setDiskThickness(0.06);
    } else if (modeId === 'spiral_sc') {
      setPitchDeg(-15);
      setDiskThickness(0.08);
    }
  };

  // ResizeObserver for responsive canvas & SVG coordinate synchronization
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      setViewportSize({
        width: Math.max(el.clientWidth, 320),
        height: Math.max(el.clientHeight, 240),
      });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [isFullscreen]);

  // Fullscreen keyboard shortcut handler (ESC / F)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      } else if ((e.key === 'f' || e.key === 'F') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;
        setIsFullscreen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Native fullscreenchange synchronization
  useEffect(() => {
    const handleFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [isFullscreen]);

  const toggleFullscreenMode = () => {
    const nextState = !isFullscreen;
    setIsFullscreen(nextState);

    try {
      if (nextState) {
        if (!document.fullscreenElement && rootCardRef.current?.requestFullscreen) {
          rootCardRef.current.requestFullscreen().catch(() => {});
        }
      } else {
        if (document.fullscreenElement && document.exitFullscreen) {
          document.exitFullscreen().catch(() => {});
        }
      }
    } catch {
      // Fallback to CSS full-window immersion
    }
  };

  const numSeed = useMemo(() => {
    if (typeof seed === 'number' && Number.isFinite(seed)) return Math.floor(seed);
    return hashSeedString(String(seed || '1'));
  }, [seed]);

  // Generate 3D star systems along galaxy arms based on morphology
  const systemSlots: SystemNodeSlot[] = useMemo(() => {
    const rnd = mulberry32(numSeed + 777);
    const count = Math.min(planetTiles.length, 6);
    const slots: SystemNodeSlot[] = [];

    for (let i = 0; i < count; i += 1) {
      const pt = planetTiles[i];
      let lx = 0;
      let ly = 0;
      let lz = 0;

      if (morphologyMode === 'elliptical_giant') {
        const u = rnd();
        const r = Math.pow(u, 0.7) * 0.75;
        const theta = rnd() * Math.PI * 2;
        const aspect = 0.65;
        lx = Math.cos(theta) * r;
        ly = Math.sin(theta) * r * aspect;
        lz = normalRandom(rnd) * (diskThickness * 0.5);
      } else if (morphologyMode === 'ring_collisional') {
        if (i === 0) {
          lx = 0;
          ly = 0;
          lz = 0;
        } else {
          const ringR = 0.72 + (i % 2) * 0.15;
          const theta = (i / (count - 1)) * Math.PI * 2;
          lx = Math.cos(theta) * ringR;
          ly = Math.sin(theta) * ringR;
          lz = normalRandom(rnd) * 0.04;
        }
      } else {
        const activeArmCount = Math.max(1, armCount);
        const armIdx = i % activeArmCount;
        const baseAngle = (armIdx / activeArmCount) * Math.PI * 2;
        const progress = 0.28 + (i / count) * 0.58 + (rnd() - 0.5) * 0.1;
        const r = progress;
        const theta = baseAngle + Math.pow(progress, 0.82) * armTwist;

        const spread = (rnd() - 0.5) * (armSpread * 0.85);
        lx = Math.cos(theta) * r + Math.sin(theta) * spread;
        ly = Math.sin(theta) * r - Math.cos(theta) * spread;
        lz = normalRandom(rnd) * (diskThickness * 0.4);
      }

      const colors = isLight
        ? ['#0284c7', '#2563eb', '#7c3aed', '#b45309', '#059669', '#dc2626']
        : ['#38bdf8', '#e879f9', '#34d399', '#fbbf24', '#f472b6', '#22d3ee'];

      slots.push({
        id: pt.id,
        planetTile: pt,
        normX: lx,
        normY: ly,
        normZ: lz,
        armLabel: ARM_TITLES[i % ARM_TITLES.length],
        spectralClass: SPECTRAL_CLASSES[i % SPECTRAL_CLASSES.length],
        starColor: colors[i % colors.length],
        orbitR: 22 + (i % 3) * 3,
      });
    }

    return slots;
  }, [numSeed, planetTiles, morphologyMode, armCount, armTwist, armSpread, diskThickness, isLight]);

  // Pre-generate procedural 3D stardust particles tailored to the selected morphology
  const galaxyParticles = useMemo(() => {
    const rnd = mulberry32(numSeed);
    const particles: StarParticle[] = [];
    const colors = isLight ? LIGHT_STAR_COLORS : DARK_STAR_COLORS;

    if (morphologyMode === 'elliptical_giant') {
      // Elliptical E0-E7: Smooth ellipsoidal De Vaucouleurs stellar distribution
      const totalStars = starCountPreset;
      for (let i = 0; i < totalStars; i += 1) {
        const u = rnd();
        const r = Math.pow(u, 1.4) * 0.95; // De Vaucouleurs radial falloff approximation
        const theta = rnd() * Math.PI * 2;
        const phi = (rnd() - 0.5) * Math.PI * 0.72;

        const x = Math.cos(phi) * Math.cos(theta) * r;
        const y = Math.cos(phi) * Math.sin(theta) * r * 0.72; // Ellipsoidal flattening E3
        const z = Math.sin(phi) * r * 0.55;

        const isGiant = i % 70 === 0;
        const rSize = isGiant ? 1.7 + rnd() * 1.2 : 0.45 + rnd() * 0.85;
        const alpha = isGiant ? 0.95 : 0.25 + rnd() * 0.65;
        const color = colors.core[Math.floor(rnd() * colors.core.length)];

        particles.push({
          x,
          y,
          z,
          r: rSize,
          alpha,
          color,
          isBokeh: false,
          isGiant,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }

      // Soft amber bokeh haloes
      for (let i = 0; i < 48; i += 1) {
        const u = rnd();
        const r = Math.pow(u, 0.8) * 0.85;
        const theta = rnd() * Math.PI * 2;
        const x = Math.cos(theta) * r;
        const y = Math.sin(theta) * r * 0.72;
        const z = (rnd() - 0.5) * 0.25;

        particles.push({
          x,
          y,
          z,
          r: 12 + rnd() * 26,
          alpha: isLight ? 0.08 + rnd() * 0.08 : 0.12 + rnd() * 0.14,
          color: colors.bokeh[Math.floor(rnd() * colors.bokeh.length)],
          isBokeh: true,
          isGiant: false,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }
    } else if (morphologyMode === 'ring_collisional') {
      // Ring & Collisional Cartwheel: Bright core + Expanding starburst ring
      const coreCount = Math.floor(starCountPreset * 0.35);
      for (let i = 0; i < coreCount; i += 1) {
        const r = Math.pow(rnd(), 1.5) * 0.28;
        const theta = rnd() * Math.PI * 2;
        const x = Math.cos(theta) * r;
        const y = Math.sin(theta) * r;
        const z = normalRandom(rnd) * 0.06;

        particles.push({
          x,
          y,
          z,
          r: 0.5 + rnd() * 0.9,
          alpha: 0.4 + rnd() * 0.5,
          color: colors.core[Math.floor(rnd() * colors.core.length)],
          isBokeh: false,
          isGiant: i % 50 === 0,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }

      const ringCount = Math.floor(starCountPreset * 0.65);
      for (let i = 0; i < ringCount; i += 1) {
        const ringR = 0.68 + normalRandom(rnd) * 0.08;
        const theta = rnd() * Math.PI * 2;
        const x = Math.cos(theta) * ringR;
        const y = Math.sin(theta) * ringR;
        const z = normalRandom(rnd) * 0.05;

        const isStarburst = i % 5 === 0;
        particles.push({
          x,
          y,
          z,
          r: isStarburst ? 1.8 + rnd() * 1.2 : 0.6 + rnd() * 0.8,
          alpha: isStarburst ? 0.95 : 0.45 + rnd() * 0.45,
          color: isStarburst
            ? colors.starburst[Math.floor(rnd() * colors.starburst.length)]
            : colors.innerArm[Math.floor(rnd() * colors.innerArm.length)],
          isBokeh: false,
          isGiant: isStarburst,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }
    } else {
      // Spiral Sc / Barred NGC 1300 / Irregular Starburst
      const isIrregular = morphologyMode === 'irregular_starburst';
      const isBarred = morphologyMode === 'barred_ngc1300';

      // 1. Core Bulge or Bar (~25% of stars)
      const coreCount = Math.floor(starCountPreset * 0.25);
      for (let i = 0; i < coreCount; i += 1) {
        const u = rnd();
        const r = Math.pow(u, 1.8) * coreRadius;
        const angle = rnd() * Math.PI * 2;

        let bx = Math.cos(angle) * r * (isBarred ? 1.75 : 1.2);
        let by = Math.sin(angle) * r * (isBarred ? 0.55 : 0.9);
        const bz = normalRandom(rnd) * (coreHeight * 0.35);

        if (isBarred) {
          const barRot = 0.42;
          const cA = Math.cos(barRot);
          const sA = Math.sin(barRot);
          const tx = bx * cA - by * sA;
          const ty = bx * sA + by * cA;
          bx = tx;
          by = ty;
        }

        const isGiant = i % 45 === 0;
        particles.push({
          x: bx,
          y: by,
          z: bz,
          r: isGiant ? 1.8 + rnd() * 1.2 : 0.5 + rnd() * 0.9,
          alpha: isGiant ? 0.95 : 0.35 + rnd() * 0.65,
          color: colors.core[Math.floor(rnd() * colors.core.length)],
          isBokeh: false,
          isGiant,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }

      // 2. Spiral Arms or Chaotic Starburst Clouds (~65%)
      const armStarsCount = Math.floor(starCountPreset * 0.65);
      const activeArmCount = Math.max(1, armCount);

      for (let i = 0; i < armStarsCount; i += 1) {
        const armIdx = i % activeArmCount;
        const baseArmAngle = (armIdx / activeArmCount) * Math.PI * 2;

        const distUnit = Math.pow(rnd(), isIrregular ? 0.5 : 0.75);
        const r = (coreRadius * 0.45) + distUnit * (1.0 - coreRadius * 0.45);

        const theta = baseArmAngle + Math.pow(distUnit, isIrregular ? 0.6 : 0.88) * armTwist + (isIrregular ? (rnd() - 0.5) * 0.6 : 0);
        const armWidth = (isIrregular ? 0.08 : 0.02) + distUnit * armSpread;
        const scatter = normalRandom(rnd) * armWidth;

        const unitX = Math.cos(theta);
        const unitY = Math.sin(theta);
        const x = unitX * r - unitY * scatter;
        const y = unitY * r + unitX * scatter;
        const z = normalRandom(rnd) * (diskThickness * (0.35 + distUnit * 0.65));

        const isStarburstNode = isIrregular && i % 8 === 0;
        let colorList = colors.midArm;
        if (r < 0.35) colorList = colors.innerArm;
        else if (r > 0.75) colorList = colors.outerArm;
        if (isStarburstNode) colorList = colors.starburst;

        const color = colorList[Math.floor(rnd() * colorList.length)];
        const isGiant = i % 80 === 0 || isStarburstNode;

        particles.push({
          x,
          y,
          z,
          r: isGiant ? 1.7 + rnd() * 1.4 : 0.45 + rnd() * 0.85,
          alpha: isGiant ? 0.94 : 0.28 + rnd() * 0.68,
          color,
          isBokeh: false,
          isGiant,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }

      // 3. Soft Nebular Bokeh Discs
      const bokehCount = isLight ? 36 : 64;
      for (let i = 0; i < bokehCount; i += 1) {
        const armIdx = i % activeArmCount;
        const baseArmAngle = (armIdx / activeArmCount) * Math.PI * 2;
        const distUnit = 0.2 + rnd() * 0.68;
        const theta = baseArmAngle + Math.pow(distUnit, 0.88) * armTwist;
        const scatter = (rnd() - 0.5) * (armSpread * 1.1);

        const x = Math.cos(theta) * distUnit - Math.sin(theta) * scatter;
        const y = Math.sin(theta) * distUnit + Math.cos(theta) * scatter;
        const z = (rnd() - 0.5) * (diskThickness * 0.9);

        particles.push({
          x,
          y,
          z,
          r: 9 + rnd() * 22,
          alpha: isLight ? 0.08 + rnd() * 0.08 : 0.12 + rnd() * 0.14,
          color: colors.bokeh[Math.floor(rnd() * colors.bokeh.length)],
          isBokeh: true,
          isGiant: false,
          twinklePhase: rnd() * Math.PI * 2,
        });
      }
    }

    return particles;
  }, [numSeed, starCountPreset, morphologyMode, armCount, armTwist, armSpread, coreRadius, diskThickness, coreHeight, isLight]);

  // Non-passive native mouse wheel listener for wide-range zoom
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const onWheelHandler = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();

      const rect = el.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const mouseY = e.clientY - rect.top;

      const zoomFactor = e.deltaY < 0 ? 1.18 : 0.85;
      setZoom((prevZoom) => {
        const nextZoom = clampGalaxyZoom(prevZoom * zoomFactor);
        if (nextZoom === prevZoom) return prevZoom;

        setPanOffset((prevPan) =>
          computeZoomToCursorPan(
            prevZoom,
            nextZoom,
            prevPan,
            { x: mouseX, y: mouseY },
            { width: el.clientWidth, height: el.clientHeight },
          ),
        );

        return nextZoom;
      });
    };

    el.addEventListener('wheel', onWheelHandler, { passive: false });
    return () => {
      el.removeEventListener('wheel', onWheelHandler);
    };
  }, []);

  // Animation loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const loop = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      if (isRotating) {
        setRotationAngle((prev) => (prev + dt * 0.035) % (Math.PI * 2));
      }

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [isRotating]);

  const pitchRad = (pitchDeg * Math.PI) / 180;
  const yawRad = (yawDeg * Math.PI) / 180;
  const rollRad = (rollDeg * Math.PI) / 180;

  // Render 3D procedural galaxy on Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = viewportSize.width;
    const height = viewportSize.height;

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);

    ctx.save();
    ctx.scale(dpr, dpr);

    const cx = width / 2 + panOffset.x;
    const cy = height / 2 + panOffset.y;
    const baseScale = Math.min(width * 0.46, height * 0.72);
    const scale = baseScale * zoom;

    // 1. Clear background
    if (isLight) {
      ctx.fillStyle = '#f4f6fd';
      ctx.fillRect(0, 0, width, height);

      const bgGrad = ctx.createRadialGradient(cx, cy, 10, cx, cy, scale * 1.35);
      bgGrad.addColorStop(0, 'rgba(219, 234, 254, 0.75)');
      bgGrad.addColorStop(0.45, 'rgba(238, 242, 255, 0.55)');
      bgGrad.addColorStop(1, 'rgba(244, 246, 253, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = '#02030a';
      ctx.fillRect(0, 0, width, height);

      const bgGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, scale * 1.45);
      bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.65)');
      bgGrad.addColorStop(0.35, 'rgba(7, 10, 28, 0.52)');
      bgGrad.addColorStop(0.7, 'rgba(3, 4, 16, 0.35)');
      bgGrad.addColorStop(1, 'rgba(2, 3, 10, 0)');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);
    }

    // 2. Project Galactic Core / Nucleus in 3D
    const coreCenterProj = project3DPointToScreen(0, 0, 0, pitchRad, yawRad, rollRad, fovFactor, cx, cy, scale);
    const coreGradRadius = scale * Math.max(0.22, coreRadius * 1.25) * coreCenterProj.persp;
    const coreGrad = ctx.createRadialGradient(
      coreCenterProj.screenX,
      coreCenterProj.screenY,
      0,
      coreCenterProj.screenX,
      coreCenterProj.screenY,
      coreGradRadius,
    );

    if (isLight) {
      coreGrad.addColorStop(0, 'rgba(217, 119, 6, 0.52)');
      coreGrad.addColorStop(0.2, 'rgba(245, 158, 11, 0.32)');
      coreGrad.addColorStop(0.5, 'rgba(99, 102, 241, 0.15)');
      coreGrad.addColorStop(1, 'rgba(219, 234, 254, 0)');
    } else {
      coreGrad.addColorStop(0, 'rgba(255, 253, 235, 0.98)');
      coreGrad.addColorStop(0.08, 'rgba(254, 240, 138, 0.84)');
      coreGrad.addColorStop(0.22, 'rgba(253, 224, 71, 0.55)');
      coreGrad.addColorStop(0.42, 'rgba(56, 189, 248, 0.28)');
      coreGrad.addColorStop(0.72, 'rgba(99, 102, 241, 0.09)');
      coreGrad.addColorStop(1, 'rgba(2, 3, 10, 0)');
    }
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.ellipse(
      coreCenterProj.screenX,
      coreCenterProj.screenY,
      coreGradRadius,
      coreGradRadius * Math.max(0.2, Math.abs(Math.sin(pitchRad)) * 0.4 + (coreHeight / 0.5) * 0.5),
      rollRad,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // 3. Draw Soft Nebular 3D Bokeh Discs
    ctx.save();
    if (!isLight) {
      ctx.globalCompositeOperation = 'screen';
    }
    const cosSpin = Math.cos(rotationAngle);
    const sinSpin = Math.sin(rotationAngle);

    for (let i = 0; i < galaxyParticles.length; i += 1) {
      const p = galaxyParticles[i];
      if (!p.isBokeh) continue;

      const rx = p.x * cosSpin - p.y * sinSpin;
      const ry = p.x * sinSpin + p.y * cosSpin;
      const rz = p.z;

      const proj = project3DPointToScreen(rx, ry, rz, pitchRad, yawRad, rollRad, fovFactor, cx, cy, scale);
      if (!proj.visible) continue;

      const currentR = p.r * proj.persp * Math.min(2.0, Math.sqrt(zoom));
      if (
        proj.screenX < -currentR ||
        proj.screenX > width + currentR ||
        proj.screenY < -currentR ||
        proj.screenY > height + currentR
      )
        continue;

      const radGrad = ctx.createRadialGradient(
        proj.screenX,
        proj.screenY,
        0,
        proj.screenX,
        proj.screenY,
        currentR,
      );
      radGrad.addColorStop(0, p.color);
      radGrad.addColorStop(1, isLight ? 'rgba(255, 255, 255, 0)' : 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = radGrad;
      ctx.beginPath();
      ctx.arc(proj.screenX, proj.screenY, currentR, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 4. Draw Dense 3D Stardust Particles
    ctx.save();
    if (!isLight) {
      ctx.globalCompositeOperation = 'lighter';
    }

    for (let i = 0; i < galaxyParticles.length; i += 1) {
      const p = galaxyParticles[i];
      if (p.isBokeh) continue;

      const rx = p.x * cosSpin - p.y * sinSpin;
      const ry = p.x * sinSpin + p.y * cosSpin;
      const rz = p.z;

      const proj = project3DPointToScreen(rx, ry, rz, pitchRad, yawRad, rollRad, fovFactor, cx, cy, scale);
      if (!proj.visible) continue;

      if (proj.screenX < -15 || proj.screenX > width + 15 || proj.screenY < -15 || proj.screenY > height + 15) {
        continue;
      }

      ctx.fillStyle = p.color;
      ctx.globalAlpha = Math.min(1.0, p.alpha * (0.35 + proj.persp * 0.65));

      const currentR = Math.max(0.35, p.r * proj.persp * Math.min(1.45, Math.sqrt(zoom)));

      if (currentR <= 1.15) {
        ctx.fillRect(proj.screenX - currentR, proj.screenY - currentR, currentR * 2, currentR * 2);
      } else {
        ctx.beginPath();
        ctx.arc(proj.screenX, proj.screenY, currentR, 0, Math.PI * 2);
        ctx.fill();

        if (p.isGiant && currentR >= 1.4) {
          const spikeLen = Math.min(14, Math.round(5 * proj.persp * Math.sqrt(zoom)));
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 0.7;
          ctx.beginPath();
          ctx.moveTo(proj.screenX - spikeLen, proj.screenY);
          ctx.lineTo(proj.screenX + spikeLen, proj.screenY);
          ctx.moveTo(proj.screenX, proj.screenY - spikeLen);
          ctx.lineTo(proj.screenX, proj.screenY + spikeLen);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // 5. Draw Galactic Core Singularity Needle
    ctx.save();
    ctx.fillStyle = isLight ? '#f59e0b' : '#ffffff';
    ctx.beginPath();
    ctx.arc(
      coreCenterProj.screenX,
      coreCenterProj.screenY,
      (isLight ? 3.5 : 4.5) * Math.min(1.5, Math.sqrt(zoom)) * coreCenterProj.persp,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    ctx.strokeStyle = isLight ? 'rgba(180, 83, 9, 0.45)' : 'rgba(254, 240, 138, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.arc(
      coreCenterProj.screenX,
      coreCenterProj.screenY,
      (isLight ? 14 : 18) * Math.min(1.6, Math.sqrt(zoom)) * coreCenterProj.persp,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
    ctx.restore();

    // 6. Draw 3D Habitable Metabolic Ring if enabled
    if (galaxyFilter === 'habitable') {
      ctx.save();
      ctx.strokeStyle = isLight ? 'rgba(5, 150, 105, 0.55)' : 'rgba(52, 211, 153, 0.65)';
      ctx.lineWidth = Math.max(6, Math.min(28, 14 * Math.sqrt(zoom) * coreCenterProj.persp));
      ctx.setLineDash([12, 6]);

      ctx.beginPath();
      const ringSteps = 48;
      for (let s = 0; s <= ringSteps; s += 1) {
        const ringAngle = (s / ringSteps) * Math.PI * 2 + rotationAngle;
        const ringR = 0.62;
        const rx = Math.cos(ringAngle) * ringR;
        const ry = Math.sin(ringAngle) * ringR;
        const rz = 0;
        const rp = project3DPointToScreen(rx, ry, rz, pitchRad, yawRad, rollRad, fovFactor, cx, cy, scale);
        if (s === 0) {
          ctx.moveTo(rp.screenX, rp.screenY);
        } else {
          ctx.lineTo(rp.screenX, rp.screenY);
        }
      }
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [
    galaxyParticles,
    isLight,
    rotationAngle,
    galaxyFilter,
    viewportSize,
    panOffset,
    zoom,
    coreRadius,
    pitchRad,
    yawRad,
    rollRad,
    fovFactor,
    coreHeight,
  ]);

  // Compute current screen pixel coordinates for 3D star system nodes
  const projectedSystems = useMemo(() => {
    const { width, height } = viewportSize;
    const cx = width / 2 + panOffset.x;
    const cy = height / 2 + panOffset.y;
    const baseScale = Math.min(width * 0.46, height * 0.72);
    const scale = baseScale * zoom;

    const cosSpin = Math.cos(rotationAngle);
    const sinSpin = Math.sin(rotationAngle);

    return systemSlots.map((slot) => {
      const rx = slot.normX * cosSpin - slot.normY * sinSpin;
      const ry = slot.normX * sinSpin + slot.normY * cosSpin;
      const rz = slot.normZ;

      const proj = project3DPointToScreen(rx, ry, rz, pitchRad, yawRad, rollRad, fovFactor, cx, cy, scale);

      return {
        ...slot,
        screenX: proj.screenX,
        screenY: proj.screenY,
        depth: proj.depth,
        persp: proj.persp,
        visible: proj.visible,
      };
    });
  }, [systemSlots, rotationAngle, viewportSize, panOffset, zoom, pitchRad, yawRad, rollRad, fovFactor]);

  const activeSlot =
    projectedSystems.find((s) => s.id === activePlanetTile?.id) ?? projectedSystems[0];

  const [galaxyPreviewAgeGa, setGalaxyPreviewAgeGa] = useState<number | null>(null);
  useEffect(() => {
    setGalaxyPreviewAgeGa(null);
  }, [activeSlot?.id]);

  const activeAstroContext = useMemo(() => {
    const slot = activeSlot;
    if (!slot) {
      return {
        spectralClass: 'G2V 黄矮星 (类日星)',
        armLabel: '猎户旋臂',
        radialNorm: 0.55,
        seed: planetConfigForLaunch.seed,
      };
    }
    return {
      spectralClass: slot.spectralClass,
      armLabel: slot.armLabel,
      radialNorm: Math.min(1, Math.hypot(slot.normX, slot.normY)),
      seed: slot.planetTile.config.seed,
    };
  }, [activeSlot, planetConfigForLaunch.seed]);

  const activeAstroDerived = useMemo(
    () => deriveAstrophysicsFromGalaxySlot(activeAstroContext),
    [activeAstroContext],
  );

  const effectivePreviewAgeGa = galaxyPreviewAgeGa ?? activeAstroDerived.recommendedAgeGa;

  const activeAstroSnap = useMemo(
    () => evaluateStellarAstrophysics(activeAstroDerived, effectivePreviewAgeGa, 1.0, 1.0),
    [activeAstroDerived, effectivePreviewAgeGa],
  );

  const mappedLaunchConfig = useMemo(
    () => deriveSeedConfigFromGalaxyBody(planetConfigForLaunch, activeAstroContext),
    [planetConfigForLaunch, activeAstroContext],
  );

  const activeHzBadge = HZ_STATUS_META[activeAstroSnap.hzStatus];

  // Zoom helpers
  const handleZoomIn = () => {
    setZoom((z) => clampGalaxyZoom(z * 1.3));
  };

  const handleZoomOut = () => {
    setZoom((z) => clampGalaxyZoom(z / 1.3));
  };

  const handleSetZoomPreset = (targetZ: number) => {
    setZoom(clampGalaxyZoom(targetZ));
  };

  const handleResetView = () => {
    setZoom(GALAXY_ZOOM_DEFAULT);
    setPanOffset({ x: 0, y: 0 });
    setPitchDeg(DEFAULT_3D_ORIENTATION.pitchDeg);
    setYawDeg(DEFAULT_3D_ORIENTATION.yawDeg);
    setRollDeg(DEFAULT_3D_ORIENTATION.rollDeg);
  };

  const handleFocusOnSystem = (sysId: string) => {
    const sys = projectedSystems.find((s) => s.id === sysId);
    if (!sys) return;
    setPanOffset(
      computeFocusSystemPan(
        { x: sys.screenX, y: sys.screenY },
        panOffset,
        viewportSize,
      ),
    );
    setZoom((z) => Math.max(z, 2.5));
  };

  // Mouse drag handling
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0 && e.button !== 2) return;
    const effectiveMode = e.button === 2 || e.shiftKey ? (dragMode === 'orbit_3d' ? 'pan' : 'orbit_3d') : dragMode;

    setIsDragging(true);
    dragStartRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPanX: panOffset.x,
      startPanY: panOffset.y,
      startPitch: pitchDeg,
      startYaw: yawDeg,
      mode: effectiveMode,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.startX;
    const dy = e.clientY - dragStartRef.current.startY;

    if (dragStartRef.current.mode === 'orbit_3d') {
      const nextYaw = ((dragStartRef.current.startYaw + dx * 0.45) % 360 + 360) % 360;
      const nextPitch = Math.min(90, Math.max(-90, dragStartRef.current.startPitch - dy * 0.45));
      setYawDeg(Math.round(nextYaw));
      setPitchDeg(Math.round(nextPitch));
    } else {
      setPanOffset({
        x: dragStartRef.current.startPanX + dx,
        y: dragStartRef.current.startPanY + dy,
      });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  // Touch drag & pinch
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const t = e.touches[0];
      touchStartRef.current = {
        startX: t.clientX,
        startY: t.clientY,
        startPanX: panOffset.x,
        startPanY: panOffset.y,
        startPitch: pitchDeg,
        startYaw: yawDeg,
      };
    } else if (e.touches.length === 2) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      touchStartRef.current = {
        startX: (t1.clientX + t2.clientX) / 2,
        startY: (t1.clientY + t2.clientY) / 2,
        startPanX: panOffset.x,
        startPanY: panOffset.y,
        startPitch: pitchDeg,
        startYaw: yawDeg,
        startDist: dist,
        startZoom: zoom,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartRef.current) return;
    if (e.touches.length === 1) {
      const t = e.touches[0];
      const dx = t.clientX - touchStartRef.current.startX;
      const dy = t.clientY - touchStartRef.current.startY;

      if (dragMode === 'orbit_3d') {
        const nextYaw = ((touchStartRef.current.startYaw + dx * 0.55) % 360 + 360) % 360;
        const nextPitch = Math.min(90, Math.max(-90, touchStartRef.current.startPitch - dy * 0.55));
        setYawDeg(Math.round(nextYaw));
        setPitchDeg(Math.round(nextPitch));
      } else {
        setPanOffset({
          x: touchStartRef.current.startPanX + dx,
          y: touchStartRef.current.startPanY + dy,
        });
      }
    } else if (e.touches.length === 2 && touchStartRef.current.startDist && touchStartRef.current.startZoom) {
      const t1 = e.touches[0];
      const t2 = e.touches[1];
      const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
      const ratio = dist / touchStartRef.current.startDist;
      const nextZoom = clampGalaxyZoom(touchStartRef.current.startZoom * ratio);
      setZoom(nextZoom);
    }
  };

  const handleTouchEnd = () => {
    touchStartRef.current = null;
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
    if (zoom > 1.8 || panOffset.x !== 0 || panOffset.y !== 0) {
      handleResetView();
    } else {
      const rect = containerRef.current?.getBoundingClientRect();
      const mouseX = rect ? e.clientX - rect.left : viewportSize.width / 2;
      const mouseY = rect ? e.clientY - rect.top : viewportSize.height / 2;
      const targetZoom = 2.5;
      const currentCx = viewportSize.width / 2;
      const currentCy = viewportSize.height / 2;
      const ratio = targetZoom / 1.0;
      const newPanX = mouseX - (mouseX - currentCx) * ratio - viewportSize.width / 2;
      const newPanY = mouseY - (mouseY - currentCy) * ratio - viewportSize.height / 2;
      setZoom(targetZoom);
      setPanOffset({ x: Math.round(newPanX), y: Math.round(newPanY) });
    }
  };

  const handleApplyPreset = (p: GalaxyPreset) => {
    setArmCount(p.armCount);
    setArmTwist(p.armTwist);
    setArmSpread(p.armSpread);
    setCoreRadius(p.coreRadius);
    setPitchDeg(p.galaxyTiltDeg);
  };

  const handleApply3DPreset = (p: Galaxy3DViewPreset) => {
    setPitchDeg(p.pitchDeg);
    setYawDeg(p.yawDeg);
    setRollDeg(p.rollDeg);
  };

  const handleResetArmParams = () => {
    const def = GALAXY_PRESETS[0];
    handleApplyPreset(def);
  };

  const handleReset3DAttitude = () => {
    setPitchDeg(DEFAULT_3D_ORIENTATION.pitchDeg);
    setYawDeg(DEFAULT_3D_ORIENTATION.yawDeg);
    setRollDeg(DEFAULT_3D_ORIENTATION.rollDeg);
    setDiskThickness(DEFAULT_3D_ORIENTATION.diskThickness);
    setCoreHeight(DEFAULT_3D_ORIENTATION.coreHeight);
    setFovFactor(DEFAULT_3D_ORIENTATION.fov);
  };

  const currentMorphSpec = getMorphologySpec(morphologyMode);

  return (
    <div
      ref={rootCardRef}
      className={`w-full flex flex-col gap-2 relative transition-all ${
        isFullscreen
          ? 'fixed inset-0 z-50 w-screen h-screen bg-[#02030a] p-3 sm:p-5 flex flex-col justify-between overflow-hidden shadow-2xl'
          : ''
      }`}
    >
      {/* Top Bar: Title + Controls + Galaxy Layer Filter Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-2 relative z-10 px-1 shrink-0">
        <div className="min-w-0">
          <div
            className={`text-[11px] font-mono-tabular flex items-center gap-1.5 ${
              isLight ? 'text-indigo-700 font-semibold' : 'text-fuchsia-300'
            }`}
          >
            <Sparkles className={`w-3.5 h-3.5 shrink-0 ${isLight ? 'text-amber-600' : 'text-yellow-300'}`} />
            <span>
              {currentMorphSpec.name} ({currentMorphSpec.astrophysicalCode}) // {starCountPreset.toLocaleString()} 粒子 · 俯仰{pitchDeg}° ·{' '}
              {activeSlot?.armLabel} · {activeSlot?.spectralClass}
            </span>
          </div>
          <h2 className={`font-display text-xl sm:text-2xl font-bold mt-0.5 truncate ${isLight ? 'text-slate-950' : 'text-white'}`}>
            {activePlanetTile?.title ?? '银河系天体档案'}
          </h2>
        </div>

        {/* Action Controls & Layer Filter Switcher */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          {/* Rotation Toggle */}
          <button
            type="button"
            data-testid="galaxy-rotation-toggle-btn"
            onClick={() => setIsRotating((v) => !v)}
            title={isRotating ? '暂停银河自转' : '开启银河动态自转'}
            className={`h-7 px-2.5 rounded-lg border flex items-center gap-1 cursor-pointer transition-colors ${
              isRotating
                ? isLight
                  ? 'border-indigo-400 bg-indigo-50 text-indigo-900 font-medium'
                  : 'border-fuchsia-400/50 bg-fuchsia-950/60 text-fuchsia-200'
                : isLight
                  ? 'border-slate-300 bg-white text-slate-700'
                  : 'border-slate-700 bg-[#070b14] text-slate-300'
            }`}
          >
            {isRotating ? (
              <Pause className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Play className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{isRotating ? '自转中' : '静止'}</span>
          </button>

          {/* Star Density Preset Switcher */}
          <div
            className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
              isLight ? 'border-indigo-300 bg-white/90' : 'border-indigo-400/30 bg-[#08051c]/90'
            }`}
          >
            {[
              { count: 12000, label: '1.2万星' },
              { count: 24000, label: '2.4万星' },
              { count: 36000, label: '3.6万极密' },
            ].map((p) => (
              <button
                key={p.count}
                type="button"
                onClick={() => setStarCountPreset(p.count)}
                className={`h-6 px-2 rounded-md text-[10.5px] cursor-pointer font-mono-tabular transition-colors ${
                  starCountPreset === p.count
                    ? isLight
                      ? 'bg-indigo-600 text-white font-semibold'
                      : 'bg-fuchsia-500/40 text-white border border-fuchsia-300/60 font-semibold'
                    : isLight
                      ? 'text-indigo-800 hover:bg-indigo-100'
                      : 'text-indigo-200/80 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Galaxy Layer Filter Switcher */}
          <div
            className={`flex items-center gap-0.5 p-0.5 rounded-lg border ${
              isLight ? 'border-indigo-300 bg-white/90' : 'border-indigo-400/30 bg-[#08051c]/90'
            }`}
          >
            {(
              [
                { id: 'all_arms', label: '全景星海' },
                { id: 'habitable', label: '宜居环' },
                { id: 'lanes', label: '航线网' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => onChangeGalaxyFilter(f.id)}
                className={`h-6 px-2 rounded-md text-[11px] cursor-pointer font-medium transition-colors ${
                  galaxyFilter === f.id
                    ? isLight
                      ? 'bg-indigo-600 text-white'
                      : 'bg-fuchsia-500/40 text-white border border-fuchsia-300/60'
                    : isLight
                      ? 'text-indigo-800 hover:bg-indigo-100'
                      : 'text-indigo-200/80 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* Morphology & 3D Tuning Toggle Button */}
          <button
            type="button"
            data-testid="galaxy-arm-tuning-toggle-btn"
            onClick={() => setShowArmTuning((v) => !v)}
            title="选择真实天体物理银河生成模式与三维姿态调谐"
            className={`h-7 px-2.5 rounded-lg border flex items-center gap-1.5 cursor-pointer transition-colors ${
              showArmTuning
                ? isLight
                  ? 'border-indigo-500 bg-indigo-100 text-indigo-950 font-bold'
                  : 'border-fuchsia-400 bg-fuchsia-900/60 text-fuchsia-100 font-bold shadow-[0_0_12px_rgba(232,121,249,0.35)]'
                : isLight
                  ? 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
                  : 'border-slate-700 bg-[#070b14] text-slate-300 hover:text-white'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0 text-fuchsia-400" />
            <span>银河生成模式 ({currentMorphSpec.name})</span>
            {showArmTuning ? (
              <ChevronUp className="w-3 h-3 shrink-0" />
            ) : (
              <ChevronDown className="w-3 h-3 shrink-0" />
            )}
          </button>

          {/* Fullscreen Immersion Button */}
          <button
            type="button"
            data-testid="galaxy-fullscreen-toggle-btn"
            onClick={toggleFullscreenMode}
            title={isFullscreen ? '退出全屏观测模式 (ESC / F)' : '进入沉浸式全屏银河观测 (F)'}
            className={`h-7 px-2.5 rounded-lg border flex items-center gap-1 cursor-pointer transition-colors ${
              isFullscreen
                ? 'border-amber-400 bg-amber-400 text-slate-950 font-extrabold shadow-md'
                : isLight
                  ? 'border-indigo-300 bg-white text-indigo-900 hover:bg-indigo-50'
                  : 'border-fuchsia-400/40 bg-[#0c0926] text-fuchsia-100 hover:bg-fuchsia-900/60'
            }`}
          >
            {isFullscreen ? (
              <Minimize2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5 shrink-0 text-amber-400" />
            )}
            <span>{isFullscreen ? '退出全屏' : '全屏观测'}</span>
          </button>
        </div>
      </div>

      {/* Expandable Morphology & 3D Tuning Drawer */}
      {showArmTuning && (
        <div
          data-testid="galaxy-arm-tuning-panel"
          className={`rounded-xl border p-3 flex flex-col gap-2.5 backdrop-blur-md shadow-2xl transition-all shrink-0 max-h-[420px] overflow-y-auto ${
            isLight
              ? 'border-indigo-300/80 bg-white/95 text-slate-900'
              : 'border-fuchsia-400/40 bg-[#07051f]/95 text-slate-100'
          }`}
        >
          {/* Header & Tabs */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2 ${
              isLight ? 'border-indigo-100' : 'border-fuchsia-500/25'
            }`}
          >
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setActiveTab('morphology')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === 'morphology'
                    ? isLight
                      ? 'bg-indigo-600 text-white'
                      : 'bg-fuchsia-600 text-white shadow-[0_0_10px_rgba(232,121,249,0.4)]'
                    : isLight
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-[#0f0b2e] text-slate-300 hover:text-white'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>银河生成模式分类 (Morphology)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('3d')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === '3d'
                    ? isLight
                      ? 'bg-indigo-600 text-white'
                      : 'bg-fuchsia-600 text-white shadow-[0_0_10px_rgba(232,121,249,0.4)]'
                    : isLight
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-[#0f0b2e] text-slate-300 hover:text-white'
                }`}
              >
                <Orbit className="w-3.5 h-3.5" />
                <span>三维空间姿态 (3D Attitude)</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('arms')}
                className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition-colors flex items-center gap-1.5 ${
                  activeTab === 'arms'
                    ? isLight
                      ? 'bg-indigo-600 text-white'
                      : 'bg-fuchsia-600 text-white shadow-[0_0_10px_rgba(232,121,249,0.4)]'
                    : isLight
                      ? 'bg-slate-100 text-slate-700'
                      : 'bg-[#0f0b2e] text-slate-300 hover:text-white'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>旋臂拓扑微调 (Arms/Twist)</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={
                  activeTab === 'morphology'
                    ? () => handleSelectMorphology('barred_ngc1300')
                    : activeTab === '3d'
                      ? handleReset3DAttitude
                      : handleResetArmParams
                }
                className={`text-[10px] px-2.5 py-1 rounded-md border flex items-center gap-1 cursor-pointer transition-colors ${
                  isLight
                    ? 'border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'
                    : 'border-fuchsia-400/30 bg-fuchsia-950/40 hover:bg-fuchsia-900/50 text-fuchsia-200'
                }`}
              >
                <RotateCcw className="w-3 h-3" />
                <span>恢复默认</span>
              </button>
            </div>
          </div>

          {activeTab === 'morphology' ? (
            <div className="flex flex-col gap-2.5">
              <div className="text-[11px] font-mono-tabular opacity-75">
                当前选择: <span className="text-fuchsia-400 font-bold">{currentMorphSpec.name}</span> — {currentMorphSpec.desc}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {GALAXY_MORPHOLOGY_SPECS.map((spec) => {
                  const isSelected = morphologyMode === spec.id;
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      onClick={() => handleSelectMorphology(spec.id)}
                      className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                        isSelected
                          ? isLight
                            ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-bold shadow-md ring-2 ring-indigo-400/40'
                            : 'border-fuchsia-400 bg-fuchsia-950/75 text-white font-bold shadow-[0_0_16px_rgba(232,121,249,0.35)] ring-2 ring-fuchsia-400/50'
                          : isLight
                            ? 'border-indigo-200 bg-white hover:border-indigo-400 text-slate-800'
                            : 'border-white/10 bg-[#0e092b]/70 hover:border-fuchsia-400/40 text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-display font-bold text-xs">{spec.name}</span>
                        <span className="text-[9.5px] font-mono-tabular opacity-75">{spec.astrophysicalCode}</span>
                      </div>
                      <p className="text-[10px] opacity-80 mt-1 line-clamp-2 leading-relaxed">{spec.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : activeTab === '3d' ? (
            <div className="flex flex-col gap-2.5">
              {/* 3D View Presets */}
              <div className="space-y-1">
                <div className="text-[10.5px] font-mono-tabular opacity-75">3D 航向态势预设:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
                  {GALAXY_3D_VIEW_PRESETS.map((preset) => {
                    const isActive = pitchDeg === preset.pitchDeg && yawDeg === preset.yawDeg;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApply3DPreset(preset)}
                        className={`px-2 py-1.5 rounded-lg border text-left text-[11px] transition-colors cursor-pointer ${
                          isActive
                            ? isLight
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-bold shadow-sm'
                              : 'border-fuchsia-400 bg-fuchsia-950/70 text-white font-bold shadow-[0_0_8px_rgba(232,121,249,0.3)]'
                            : isLight
                              ? 'border-indigo-200/70 bg-white hover:border-indigo-400 text-slate-800'
                              : 'border-white/10 bg-[#0e092b]/60 hover:border-fuchsia-400/40 text-slate-200'
                        }`}
                      >
                        <div className="font-bold truncate">{preset.name}</div>
                        <div className="text-[9.5px] opacity-75 mt-0.5 truncate">{preset.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3D Attitude Sliders (Unified Advanced Touch-Strips) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>3D 俯仰角度 (Pitch Tilt)</span>
                    <span className="font-mono-tabular font-bold text-amber-400">{pitchDeg}°</span>
                  </div>
                  <NumericCadInput
                    value={pitchDeg}
                    minValid={-90}
                    maxValid={90}
                    integer
                    unit="°"
                    ariaLabel="3D俯仰角度"
                    sliderMin={-90}
                    sliderMax={90}
                    sliderStep={1}
                    accentColor="#f59e0b"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '-90°', value: -90 },
                      { label: '-22°', value: -22 },
                      { label: '0°', value: 0 },
                      { label: '45°', value: 45 },
                    ]}
                    onChangeValue={(v) => setPitchDeg(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>3D 偏航航向 (Yaw Azimuth)</span>
                    <span className="font-mono-tabular font-bold text-cyan-400">{yawDeg}°</span>
                  </div>
                  <NumericCadInput
                    value={yawDeg}
                    minValid={0}
                    maxValid={360}
                    integer
                    unit="°"
                    ariaLabel="3D偏航航向"
                    sliderMin={0}
                    sliderMax={360}
                    sliderStep={1}
                    accentColor="#22d3ee"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '0°', value: 0 },
                      { label: '90°', value: 90 },
                      { label: '180°', value: 180 },
                      { label: '270°', value: 270 },
                    ]}
                    onChangeValue={(v) => setYawDeg(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>3D 滚转倾斜 (Roll Bank)</span>
                    <span className="font-mono-tabular font-bold text-fuchsia-400">{rollDeg}°</span>
                  </div>
                  <NumericCadInput
                    value={rollDeg}
                    minValid={-180}
                    maxValid={180}
                    integer
                    unit="°"
                    ariaLabel="3D滚转倾斜"
                    sliderMin={-180}
                    sliderMax={180}
                    sliderStep={2}
                    accentColor="#e879f9"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '-90°', value: -90 },
                      { label: '0°', value: 0 },
                      { label: '90°', value: 90 },
                    ]}
                    onChangeValue={(v) => setRollDeg(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>星盘立体厚度 (Scale Height)</span>
                    <span className="font-mono-tabular font-bold text-emerald-400">{(diskThickness * 100).toFixed(0)}%</span>
                  </div>
                  <NumericCadInput
                    value={diskThickness}
                    minValid={0.01}
                    maxValid={0.4}
                    ariaLabel="星盘立体厚度"
                    sliderMin={0.01}
                    sliderMax={0.4}
                    sliderStep={0.01}
                    accentColor="#34d399"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '0.02', value: 0.02 },
                      { label: '0.10', value: 0.1 },
                      { label: '0.25', value: 0.25 },
                    ]}
                    onChangeValue={(v) => setDiskThickness(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>银心核球立体突起高度</span>
                    <span className="font-mono-tabular font-bold text-yellow-400">{(coreHeight * 100).toFixed(0)}%</span>
                  </div>
                  <NumericCadInput
                    value={coreHeight}
                    minValid={0.1}
                    maxValid={0.6}
                    ariaLabel="银心核球高度"
                    sliderMin={0.1}
                    sliderMax={0.6}
                    sliderStep={0.02}
                    accentColor="#eab308"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '0.15', value: 0.15 },
                      { label: '0.32', value: 0.32 },
                      { label: '0.55', value: 0.55 },
                    ]}
                    onChangeValue={(v) => setCoreHeight(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>广角透视系数 (Perspective FOV)</span>
                    <span className="font-mono-tabular font-bold text-sky-400">{fovFactor.toFixed(2)}x</span>
                  </div>
                  <NumericCadInput
                    value={fovFactor}
                    minValid={0.3}
                    maxValid={1.8}
                    unit="x"
                    ariaLabel="广角透视系数"
                    sliderMin={0.3}
                    sliderMax={1.8}
                    sliderStep={0.05}
                    accentColor="#38bdf8"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '0.35', value: 0.35 },
                      { label: '0.85', value: 0.85 },
                      { label: '1.5', value: 1.5 },
                    ]}
                    onChangeValue={(v) => setFovFactor(v)}
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="space-y-1">
                <div className="text-[10.5px] font-mono-tabular opacity-75">快速旋臂形态模板:</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-1.5">
                  {GALAXY_PRESETS.map((preset) => {
                    const isActive =
                      armCount === preset.armCount &&
                      armTwist === preset.armTwist &&
                      armSpread === preset.armSpread &&
                      coreRadius === preset.coreRadius;

                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => handleApplyPreset(preset)}
                        className={`px-2 py-1.5 rounded-lg border text-left text-[11px] transition-colors cursor-pointer ${
                          isActive
                            ? isLight
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-950 font-bold shadow-sm'
                              : 'border-fuchsia-400 bg-fuchsia-950/70 text-white font-bold shadow-[0_0_8px_rgba(232,121,249,0.3)]'
                            : isLight
                              ? 'border-indigo-200/70 bg-white hover:border-indigo-400 text-slate-800'
                              : 'border-white/10 bg-[#0e092b]/60 hover:border-fuchsia-400/40 text-slate-200'
                        }`}
                      >
                        <div className="font-bold truncate">{preset.name}</div>
                        <div className="text-[9.5px] opacity-75 mt-0.5 truncate">
                          {preset.armCount}臂 · {preset.armTwist}紧度
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>旋臂主支数量</span>
                    <span className="font-mono-tabular font-bold text-sky-400">{armCount} 旋臂</span>
                  </div>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5, 6].map((cnt) => (
                      <button
                        key={cnt}
                        type="button"
                        onClick={() => setArmCount(cnt)}
                        className={`flex-1 h-6 rounded text-xs font-mono-tabular font-bold cursor-pointer transition-colors ${
                          armCount === cnt
                            ? 'bg-indigo-600 text-white shadow-sm'
                            : isLight
                              ? 'border border-slate-300 bg-slate-50 hover:bg-slate-100 text-slate-700'
                              : 'border border-white/10 bg-[#0e0a29] hover:border-white/30 text-slate-300'
                        }`}
                      >
                        {cnt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>旋臂对数紧度 (Twist)</span>
                    <span className="font-mono-tabular font-bold text-amber-400">{armTwist.toFixed(1)} rad</span>
                  </div>
                  <NumericCadInput
                    value={armTwist}
                    minValid={1.0}
                    maxValid={5.5}
                    unit="rad"
                    ariaLabel="旋臂对数紧度"
                    sliderMin={1.0}
                    sliderMax={5.5}
                    sliderStep={0.1}
                    accentColor="#f59e0b"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '1.2', value: 1.2 },
                      { label: '3.2', value: 3.2 },
                      { label: '5.0', value: 5.0 },
                    ]}
                    onChangeValue={(v) => setArmTwist(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>旋臂星尘宽度 (Spread)</span>
                    <span className="font-mono-tabular font-bold text-emerald-400">{(armSpread * 100).toFixed(0)}%</span>
                  </div>
                  <NumericCadInput
                    value={armSpread}
                    minValid={0.04}
                    maxValid={0.22}
                    ariaLabel="旋臂星尘宽度"
                    sliderMin={0.04}
                    sliderMax={0.22}
                    sliderStep={0.01}
                    accentColor="#10b981"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '0.05', value: 0.05 },
                      { label: '0.11', value: 0.11 },
                      { label: '0.20', value: 0.2 },
                    ]}
                    onChangeValue={(v) => setArmSpread(v)}
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-medium">
                    <span>银心核球半径 (Core Radius)</span>
                    <span className="font-mono-tabular font-bold text-fuchsia-400">{(coreRadius * 100).toFixed(0)}%</span>
                  </div>
                  <NumericCadInput
                    value={coreRadius}
                    minValid={0.18}
                    maxValid={0.5}
                    ariaLabel="银心核球半径"
                    sliderMin={0.18}
                    sliderMax={0.5}
                    sliderStep={0.02}
                    accentColor="#e879f9"
                    theme={isLight ? 'light' : 'dark'}
                    presets={[
                      { label: '0.20', value: 0.2 },
                      { label: '0.35', value: 0.35 },
                      { label: '0.48', value: 0.48 },
                    ]}
                    onChangeValue={(v) => setCoreRadius(v)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main Procedural 3D Spiral Galaxy Canvas Container with Wide-Range Zoom, 3D Orbit & Pan */}
      <div
        ref={containerRef}
        data-testid="procedural-galaxy-viewport"
        onContextMenu={(e) => e.preventDefault()}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        onDoubleClick={handleDoubleClick}
        className={`relative rounded-2xl border overflow-hidden shadow-2xl transition-all select-none ${
          isFullscreen ? 'flex-1 min-h-[460px]' : 'h-72 sm:h-80 md:h-[420px]'
        } ${isDragging ? (dragMode === 'orbit_3d' ? 'cursor-move' : 'cursor-grabbing') : (dragMode === 'orbit_3d' ? 'cursor-grab' : 'cursor-crosshair')} ${
          isLight
            ? 'border-indigo-300/90 bg-[#f4f6fd]'
            : 'border-fuchsia-400/35 bg-[#02030a] shadow-[0_12px_48px_rgba(88,28,135,0.32)]'
        }`}
      >
        <canvas
          ref={canvasRef}
          className="w-full h-full block pointer-events-none"
          style={{ width: '100%', height: '100%' }}
        />

        <svg
          viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {galaxyFilter === 'lanes' && (
            <g fill="none">
              {projectedSystems.map((sys, idx) => {
                const nextSys = projectedSystems[(idx + 1) % projectedSystems.length];
                if (!sys.visible || !nextSys.visible) return null;
                return (
                  <line
                    key={`lane-${sys.id}`}
                    x1={sys.screenX}
                    y1={sys.screenY}
                    x2={nextSys.screenX}
                    y2={nextSys.screenY}
                    stroke={isLight ? '#2563eb' : '#38bdf8'}
                    strokeOpacity={0.55}
                    strokeWidth={1.4 * sys.persp}
                    strokeDasharray="6 4"
                  />
                );
              })}
            </g>
          )}

          {projectedSystems.map((sys) => {
            if (!sys.visible) return null;
            const isSelected = sys.id === activePlanetTile?.id;
            const isHovered = sys.id === hoveredSystemId;
            const hasSave = saves.some((s) => s.seed === sys.planetTile.config.seed);
            const nodeScale = Math.max(0.45, Math.min(2.2, sys.persp * Math.min(1.5, Math.sqrt(zoom))));

            return (
              <g
                key={sys.id}
                className="pointer-events-auto cursor-pointer"
                onMouseEnter={() => setHoveredSystemId(sys.id)}
                onMouseLeave={() => setHoveredSystemId(null)}
                onClick={(e) => {
                  e.stopPropagation();
                  onSelectPlanetTile(sys.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  onSelectPlanetTile(sys.id);
                  handleFocusOnSystem(sys.id);
                }}
              >
                <circle
                  cx={sys.screenX}
                  cy={sys.screenY}
                  r={(isSelected ? sys.orbitR + 4 : sys.orbitR - 4) * nodeScale}
                  fill="none"
                  stroke={isSelected ? (isLight ? '#b45309' : '#fde047') : sys.starColor}
                  strokeOpacity={isSelected ? 0.95 : 0.45}
                  strokeWidth={(isSelected ? 1.8 : 1) * nodeScale}
                  strokeDasharray={isSelected ? '5 3' : '2 3'}
                />

                {isSelected && (
                  <g
                    stroke={isLight ? '#b45309' : '#fde047'}
                    strokeWidth={2 * nodeScale}
                    fill="none"
                    transform={`translate(${sys.screenX}, ${sys.screenY}) scale(${nodeScale}) translate(${-sys.screenX}, ${-sys.screenY})`}
                  >
                    <path
                      d={`M${sys.screenX - 22} ${sys.screenY - 12} L${sys.screenX - 22} ${sys.screenY - 22} L${sys.screenX - 12} ${sys.screenY - 22}`}
                    />
                    <path
                      d={`M${sys.screenX + 12} ${sys.screenY - 22} L${sys.screenX + 22} ${sys.screenY - 22} L${sys.screenX + 22} ${sys.screenY - 12}`}
                    />
                    <path
                      d={`M${sys.screenX - 22} ${sys.screenY + 12} L${sys.screenX - 22} ${sys.screenY + 22} L${sys.screenX - 12} ${sys.screenY + 22}`}
                    />
                    <path
                      d={`M${sys.screenX + 12} ${sys.screenY + 22} L${sys.screenX + 22} ${sys.screenY + 22} L${sys.screenX + 22} ${sys.screenY + 12}`}
                    />
                  </g>
                )}

                <circle
                  cx={sys.screenX}
                  cy={sys.screenY}
                  r={(isSelected || isHovered ? 11 : 7.5) * nodeScale}
                  fill={sys.starColor}
                  fillOpacity="0.32"
                />
                <circle
                  cx={sys.screenX}
                  cy={sys.screenY}
                  r={(isSelected ? 6.5 : 4.8) * nodeScale}
                  fill={sys.starColor}
                  stroke="#ffffff"
                  strokeWidth={(isSelected ? 1.8 : 1.1) * nodeScale}
                />

                <circle
                  cx={sys.screenX + sys.orbitR * 0.72 * nodeScale}
                  cy={sys.screenY - sys.orbitR * 0.42 * nodeScale}
                  r={(isSelected ? 4.2 : 3) * nodeScale}
                  fill={sys.planetTile.config.waterFill >= 1.0 ? '#38bdf8' : '#34d399'}
                  stroke="#ffffff"
                  strokeWidth="1"
                />

                <g transform={`translate(${sys.screenX}, ${sys.screenY + (isSelected ? 26 : 18) * nodeScale})`}>
                  <rect
                    x="-44"
                    y="0"
                    width="88"
                    height="17"
                    rx="4"
                    fill={
                      isSelected
                        ? isLight
                          ? '#1e1b4b'
                          : '#0f172a'
                        : isLight
                          ? '#ffffff'
                          : '#09061d'
                    }
                    fillOpacity="0.9"
                    stroke={isSelected ? (isLight ? '#b45309' : '#fde047') : sys.starColor}
                    strokeOpacity="0.65"
                    strokeWidth="1"
                  />
                  <text
                    x="0"
                    y="12"
                    textAnchor="middle"
                    fontSize="10"
                    fontWeight={isSelected ? '700' : '600'}
                    fill={
                      isSelected
                        ? '#fef08a'
                        : isLight
                          ? '#1e1b4b'
                          : '#e2e8f0'
                    }
                  >
                    {hasSave ? `★ ${sys.planetTile.title}` : sys.planetTile.title}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Floating Viewport Wide-Range Zoom & Attitude Toolbar (Top Right) */}
        <div
          data-testid="galaxy-zoom-toolbar"
          className={`absolute right-3 top-3 z-20 flex flex-wrap items-center gap-1 p-1 rounded-xl border backdrop-blur-md shadow-xl transition-colors pointer-events-auto max-w-[95%] ${
            isLight
              ? 'border-indigo-200 bg-white/95 text-indigo-950'
              : 'border-fuchsia-400/35 bg-[#06041a]/90 text-fuchsia-100 shadow-[0_4px_24px_rgba(0,0,0,0.55)]'
          }`}
        >
          <div
            className={`flex items-center p-0.5 rounded-lg border text-[11px] font-bold ${
              isLight ? 'border-indigo-200 bg-slate-50' : 'border-white/10 bg-[#0d0926]'
            }`}
          >
            <button
              type="button"
              data-testid="galaxy-drag-mode-orbit-btn"
              onClick={() => setDragMode('orbit_3d')}
              title="切换为：鼠标左键三维旋转观测星系"
              className={`px-2 h-6 rounded flex items-center gap-1 cursor-pointer transition-colors ${
                dragMode === 'orbit_3d'
                  ? isLight
                    ? 'bg-indigo-600 text-white'
                    : 'bg-fuchsia-600 text-white shadow-sm'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Orbit className="w-3 h-3" />
              <span>3D旋转</span>
            </button>
            <button
              type="button"
              data-testid="galaxy-drag-mode-pan-btn"
              onClick={() => setDragMode('pan')}
              title="切换为：鼠标左键平移视口"
              className={`px-2 h-6 rounded flex items-center gap-1 cursor-pointer transition-colors ${
                dragMode === 'pan'
                  ? isLight
                    ? 'bg-indigo-600 text-white'
                    : 'bg-fuchsia-600 text-white shadow-sm'
                  : 'opacity-70 hover:opacity-100'
              }`}
            >
              <Move className="w-3 h-3" />
              <span>平移</span>
            </button>
          </div>

          <div className={`w-px h-4 mx-0.5 ${isLight ? 'bg-indigo-200' : 'bg-fuchsia-400/20'}`} />

          <button
            type="button"
            data-testid="galaxy-zoom-out-btn"
            onClick={handleZoomOut}
            disabled={zoom <= GALAXY_ZOOM_MIN}
            title="广角缩小星系视口"
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              zoom <= GALAXY_ZOOM_MIN
                ? 'opacity-40 cursor-not-allowed'
                : isLight
                  ? 'hover:bg-indigo-100 text-indigo-800'
                  : 'hover:bg-fuchsia-900/50 text-fuchsia-200'
            }`}
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>

          <div className="hidden sm:flex items-center gap-0.5">
            {GALAXY_ZOOM_PRESETS.map((p) => {
              const isMatch = Math.abs(zoom - p.zoom) < 0.08;
              return (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => handleSetZoomPreset(p.zoom)}
                  className={`h-6 px-1.5 rounded text-[10px] font-mono-tabular font-bold cursor-pointer transition-colors ${
                    isMatch
                      ? isLight
                        ? 'bg-indigo-600 text-white'
                        : 'bg-fuchsia-500/40 text-white border border-fuchsia-300/60'
                      : isLight
                        ? 'hover:bg-indigo-100 text-indigo-900'
                        : 'hover:bg-white/10 text-slate-300'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="galaxy-zoom-reset-btn"
            onClick={handleResetView}
            title="点击恢复 100% 原始比例并重置视角"
            className={`px-2 h-7 rounded-lg text-xs font-mono-tabular font-bold flex items-center justify-center cursor-pointer transition-colors ${
              zoom !== 1.0 || panOffset.x !== 0 || panOffset.y !== 0
                ? isLight
                  ? 'bg-indigo-600 text-white'
                  : 'bg-fuchsia-500/40 text-white border border-fuchsia-300/60'
                : isLight
                  ? 'hover:bg-indigo-100 text-indigo-900'
                  : 'hover:bg-fuchsia-900/50 text-fuchsia-200'
            }`}
          >
            {(zoom * 100).toFixed(0)}%
          </button>

          <button
            type="button"
            data-testid="galaxy-zoom-in-btn"
            onClick={handleZoomIn}
            disabled={zoom >= GALAXY_ZOOM_MAX}
            title="大范围放大星系视口"
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              zoom >= GALAXY_ZOOM_MAX
                ? 'opacity-40 cursor-not-allowed'
                : isLight
                  ? 'hover:bg-indigo-100 text-indigo-800'
                  : 'hover:bg-fuchsia-900/50 text-fuchsia-200'
            }`}
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>

          <div className={`w-px h-4 mx-0.5 ${isLight ? 'bg-indigo-200' : 'bg-fuchsia-400/20'}`} />

          <button
            type="button"
            data-testid="galaxy-center-view-btn"
            onClick={handleResetView}
            title="复位 3D 姿态与视口中心"
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              isLight ? 'hover:bg-indigo-100 text-indigo-800' : 'hover:bg-fuchsia-900/50 text-fuchsia-200'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          {activePlanetTile && (
            <button
              type="button"
              data-testid="galaxy-focus-active-btn"
              onClick={() => handleFocusOnSystem(activePlanetTile.id)}
              title={`对准选定恒星系「${activePlanetTile.title}」`}
              className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                isLight ? 'hover:bg-indigo-100 text-amber-700' : 'hover:bg-fuchsia-900/50 text-amber-300'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
            </button>
          )}

          <button
            type="button"
            onClick={toggleFullscreenMode}
            title={isFullscreen ? '退出全屏 (ESC / F)' : '全屏观测 (F)'}
            className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
              isFullscreen
                ? 'bg-amber-400 text-slate-950 font-bold'
                : isLight
                  ? 'hover:bg-indigo-100 text-indigo-800'
                  : 'hover:bg-fuchsia-900/50 text-fuchsia-200'
            }`}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* 3D Attitude & Gestures Helper Badge (Top Left) */}
        <div
          className={`absolute left-3 top-3 z-10 text-[10px] font-mono-tabular px-2.5 py-1 rounded-md border backdrop-blur-md flex items-center gap-2 pointer-events-none ${
            isLight
              ? 'border-indigo-300/80 bg-white/90 text-indigo-900'
              : 'border-fuchsia-400/30 bg-[#06041a]/90 text-fuchsia-200'
          }`}
        >
          <Compass className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span>
            {currentMorphSpec.name} · {dragMode === 'orbit_3d' ? '按住左键旋转 3D 星系' : '按住左键平移'} · 缩放{(zoom * 100).toFixed(0)}%
          </span>
        </div>

        {isFullscreen && (
          <div className="absolute right-4 bottom-4 z-30 flex items-center gap-2 pointer-events-auto">
            <button
              type="button"
              onClick={toggleFullscreenMode}
              className="h-9 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-2xl transition-transform active:scale-95"
            >
              <Minimize2 className="w-4 h-4 shrink-0" />
              <span>退出全屏观测 (ESC)</span>
            </button>
          </div>
        )}

        {/* Selected Star System Telemetry Card (Lower Left Overlay) */}
        <div
          data-testid="galaxy-selected-astro-card"
          className={`absolute left-3 bottom-3 flex items-center gap-3 rounded-sm border px-3 py-2 backdrop-blur-md shadow-lg pointer-events-auto z-10 ${
            isLight
              ? 'border-indigo-300 bg-white/95 text-slate-900'
              : 'border-white/20 bg-[#09061d]/92 text-slate-100'
          }`}
        >
          <PlanetPreviewDisc config={mappedLaunchConfig} size={44} />
          <div className="text-[11px] leading-snug space-y-0.5">
            <div className="font-bold flex items-center gap-1.5 flex-wrap">
              <span className="text-sm">{activePlanetTile?.title ?? '选定天体'}</span>
              <span className={`font-mono-tabular text-[10.5px] ${isLight ? 'text-indigo-700 font-semibold' : 'text-yellow-300'}`}>
                #{mappedLaunchConfig.seed}
              </span>
              <span
                className={`px-1 py-0.5 rounded-xs border text-[9px] font-mono-tabular ${activeHzBadge.toneClass}`}
                title={`宜居带 ${activeAstroSnap.conservativeInnerAu.toFixed(2)}–${activeAstroSnap.conservativeOuterAu.toFixed(2)} AU`}
              >
                {activeHzBadge.glyph} {activeHzBadge.label}
              </span>
            </div>
            <div className={`font-mono-tabular text-[10px] ${isLight ? 'text-sky-700' : 'text-cyan-300'}`}>
              M★={activeAstroSnap.starMassSolar.toFixed(2)}M☉ · 轨道 {activeAstroSnap.orbitAu.toFixed(2)}AU · HZ {activeAstroSnap.conservativeInnerAu.toFixed(2)}–{activeAstroSnap.conservativeOuterAu.toFixed(2)}AU
              {activeAstroSnap.binaryEnabled ? ' · 双星摄动' : ''}
            </div>
            <div className={`font-mono-tabular text-[9.5px] flex items-center gap-2 ${isLight ? 'text-slate-600' : 'text-slate-300'}`}>
              <span>
                L={activeAstroSnap.stellarLuminositySolar.toFixed(2)}L☉ · 潮汐热 {activeAstroSnap.tidalHeatTw.toFixed(0)}TW · 锁定 {(activeAstroSnap.tidalLockFraction * 100).toFixed(0)}%
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setGalaxyPreviewAgeGa(Math.max(0.1, Number((effectivePreviewAgeGa - 0.8).toFixed(2))))}
                  className="px-1 rounded-xs border border-slate-600/70 hover:border-cyan-400 cursor-pointer"
                  title="向早年演化拨回星龄 (-0.8 Ga)"
                >
                  -Ga
                </button>
                <span>{effectivePreviewAgeGa.toFixed(1)}Ga</span>
                <button
                  type="button"
                  onClick={() => setGalaxyPreviewAgeGa(Math.min(11.5, Number((effectivePreviewAgeGa + 0.8).toFixed(2))))}
                  className="px-1 rounded-xs border border-slate-600/70 hover:border-cyan-400 cursor-pointer"
                  title="向深时推进星龄观察宜居带漂移 (+0.8 Ga)"
                >
                  +Ga
                </button>
              </span>
            </div>
            {/* Inline Kopparapu Habitable Zone Drift Bar */}
            {(() => {
              const mapAu = (au: number) => {
                const lo = Math.log10(0.05);
                const hi = Math.log10(6.5);
                return Math.max(0, Math.min(100, ((Math.log10(Math.max(0.05, au)) - lo) / (hi - lo)) * 100));
              };
              const hzStartPct = mapAu(activeAstroSnap.conservativeInnerAu);
              const hzEndPct = Math.max(hzStartPct + 3, mapAu(activeAstroSnap.conservativeOuterAu));
              const orbPct = mapAu(activeAstroSnap.orbitAu);
              return (
                <div
                  data-testid="galaxy-hz-mini-bar"
                  className="relative h-2 w-full rounded-xs border border-slate-700/70 bg-[#050810] overflow-hidden mt-0.5"
                  title={`行星 ${activeAstroSnap.orbitAu.toFixed(2)} AU · HZ ${activeAstroSnap.conservativeInnerAu.toFixed(2)}–${activeAstroSnap.conservativeOuterAu.toFixed(2)} AU`}
                >
                  <div
                    className="absolute inset-y-0 bg-emerald-500/45 border-x border-emerald-400/75"
                    style={{ left: `${hzStartPct}%`, width: `${hzEndPct - hzStartPct}%` }}
                  />
                  <div
                    className="absolute top-0 bottom-0 w-1 bg-amber-300"
                    style={{ left: `calc(${orbPct}% - 2px)` }}
                  />
                </div>
              );
            })()}
          </div>
        </div>

        {/* Procedural Badge (Lower Right Overlay) */}
        <div
          className={`absolute right-3 bottom-3 text-[10px] font-mono-tabular px-2.5 py-1 rounded-xs border backdrop-blur-md pointer-events-none z-10 ${
            isLight
              ? 'border-indigo-200 bg-white/80 text-indigo-900'
              : 'border-indigo-400/25 bg-[#030210]/80 text-indigo-200'
          }`}
        >
          {currentMorphSpec.astrophysicalCode} · {starCountPreset.toLocaleString()}粒子 · 零显卡负载
        </div>
      </div>

      {/* Bottom Galaxy Seed & Hyperspace Planetary Launch Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 shrink-0">
        <div className="flex items-center gap-1.5 flex-1 min-w-[220px]">
          <input
            type="text"
            aria-label="银河主种子"
            value={typeof seed === 'string' ? seed : String(seed)}
            onChange={(e) => onChangeSeedText(e.target.value)}
            className={`flex-1 min-w-0 h-8 rounded-xs border px-3 text-xs font-mono-tabular focus:outline-none ${
              isLight
                ? 'border-indigo-300 bg-white text-slate-950 focus:border-indigo-600'
                : 'border-indigo-400/35 bg-[#040314] text-indigo-100 focus:border-fuchsia-400'
            }`}
            placeholder="输入星系种子..."
          />
          <button
            type="button"
            onClick={onRandomSeed}
            className={`h-8 px-3 rounded-xs border text-xs flex items-center gap-1 cursor-pointer shrink-0 transition-colors ${
              isLight
                ? 'border-fuchsia-400 bg-fuchsia-100 hover:bg-fuchsia-200 text-fuchsia-950 font-semibold'
                : 'border-fuchsia-400/45 bg-fuchsia-950/60 hover:bg-fuchsia-900/70 text-fuchsia-100'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>随机新星系</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="galaxy-launch-mapped-planet-btn"
            disabled={isGenerating}
            onClick={() => onGenerateAndEnter(mappedLaunchConfig)}
            className="h-9 px-4 rounded-xs bg-gradient-to-r from-amber-300 via-fuchsia-400 to-cyan-300 hover:brightness-105 text-slate-950 font-extrabold text-xs flex items-center gap-1.5 cursor-pointer shadow-md transition-transform active:scale-95"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>立即降落至星球 #{mappedLaunchConfig.seed}</span>
          </button>
          {latestSave && (
            <button
              type="button"
              data-testid="main-quick-continue-btn"
              disabled={isGenerating}
              onClick={() => onLoadSaveSlot(latestSave.id)}
              className="h-9 px-3.5 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer transition-colors shadow-sm"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span>续玩「{latestSave.name}」</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
